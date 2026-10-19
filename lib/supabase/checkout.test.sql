-- Run the whole file after checkout.sql. Every test change is rolled back.
begin;

do $$
begin
  if has_function_privilege('anon', 'public.place_cod_order(uuid,text,text,text,text,jsonb,uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.place_cod_order(uuid,text,text,text,text,jsonb,uuid)', 'execute')
     or not has_function_privilege('service_role', 'public.place_cod_order(uuid,text,text,text,text,jsonb,uuid)', 'execute') then
    raise exception 'FAIL: only service_role may execute checkout';
  end if;
end;
$$;

set local role service_role;
do $$
declare
  p1 uuid := gen_random_uuid();
  p2 uuid := gen_random_uuid();
  v_order_id uuid := gen_random_uuid();
  failure_id uuid := gen_random_uuid();
  category uuid;
  result jsonb;
  cart jsonb;
  bad_cart jsonb;
begin
  select id into category from public.categories limit 1;
  insert into public.products (id, category_id, name, slug, price_npr, stock) values
    (p1, category, 'Checkout test A', 'checkout-test-' || p1, 137, 3),
    (p2, category, 'Checkout test B', 'checkout-test-' || p2, 41, 0);
  cart := jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 2, 'unit_price_npr', 1));
  result := public.place_cod_order(v_order_id, 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', cart);
  if (result->>'total_npr')::integer <> 274
     or (select stock from public.products where id = p1) <> 1
     or not exists (select 1 from public.orders o where o.id = v_order_id and o.user_id is null and o.status = 'pending' and o.payment_method = 'cod' and o.total_npr = 274)
     or not exists (select 1 from public.order_items i where i.order_id = v_order_id and i.product_id = p1 and i.product_name = 'Checkout test A' and i.unit_price_npr = 137 and i.quantity = 2) then
    raise exception 'FAIL: server price, order, item snapshot, defaults or stock';
  end if;

  -- Repeating a completed request must not reprice it or spend stock twice.
  update public.products set price_npr = 500 where id = p1;
  result := public.place_cod_order(v_order_id, 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', cart);
  if (result->>'total_npr')::integer <> 274
     or (select stock from public.products where id = p1) <> 1
     or (select count(*) from public.order_items i where i.order_id = v_order_id) <> 1 then
    raise exception 'FAIL: duplicate checkout is not idempotent';
  end if;
  begin
    perform public.place_cod_order(v_order_id, 'Different Customer', '9800000000', 'Test address only', 'Kathmandu', cart);
    raise exception 'FAIL: reused order ID accepted different details';
  exception when raise_exception then
    if sqlerrm <> 'CHECKOUT_CONFLICT' then raise; end if;
  end;

  -- One unavailable line must prevent every order row and stock change.
  begin
    perform public.place_cod_order(failure_id, 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu',
      jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 1), jsonb_build_object('product_id', p2, 'quantity', 1)));
    raise exception 'FAIL: out-of-stock order succeeded';
  exception when raise_exception then
    if sqlerrm <> 'OUT_OF_STOCK' then raise; end if;
  end;
  if exists (select 1 from public.orders where id = failure_id)
     or exists (select 1 from public.order_items i where i.order_id = failure_id)
     or (select stock from public.products where id = p1) <> 1 then
    raise exception 'FAIL: rejected cart left partial data';
  end if;

  for bad_cart in select value from jsonb_array_elements(jsonb_build_array(
    '[]'::jsonb, 'null'::jsonb, '{}'::jsonb,
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 0)),
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', -1)),
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 1.5)),
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 100)),
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', '1')),
    jsonb_build_array(jsonb_build_object('product_id', p1)),
    jsonb_build_array(jsonb_build_object('product_id', p1, 'quantity', 1), jsonb_build_object('product_id', p1, 'quantity', 1))
  )) loop
    begin
      perform public.place_cod_order(gen_random_uuid(), 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', bad_cart);
      raise exception 'FAIL: malformed cart accepted';
    exception when sqlstate '22023' then null;
    end;
  end loop;
  begin
    perform public.place_cod_order(gen_random_uuid(), 'Checkout Test', '123', 'Test address only', 'Kathmandu', cart);
    raise exception 'FAIL: invalid phone accepted';
  exception when sqlstate '22023' then null;
  end;

  update public.products set is_active = false where id = p1;
  begin
    perform public.place_cod_order(gen_random_uuid(), 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', cart);
    raise exception 'FAIL: inactive product accepted';
  exception when raise_exception then
    if sqlerrm <> 'PRODUCT_UNAVAILABLE' then raise; end if;
  end;
  begin
    perform public.place_cod_order(gen_random_uuid(), 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', jsonb_build_array(jsonb_build_object('product_id', gen_random_uuid(), 'quantity', 1)));
    raise exception 'FAIL: missing product accepted';
  exception when raise_exception then
    if sqlerrm <> 'PRODUCT_UNAVAILABLE' then raise; end if;
  end;
  update public.products set is_active = true, stock = 3, price_npr = 2147483647 where id = p1;
  begin
    perform public.place_cod_order(gen_random_uuid(), 'Checkout Test', '9800000000', 'Test address only', 'Kathmandu', cart);
    raise exception 'FAIL: overflowing total accepted';
  exception when sqlstate '22023' then
    if sqlerrm <> 'TOTAL_TOO_LARGE' then raise; end if;
  end;
end;
$$;
reset role;
rollback;
select 'PASS: checkout transaction, authoritative prices, stock, retries, validation, RPC permissions and rollback.' as result;
