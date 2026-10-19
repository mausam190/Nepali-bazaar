-- Phase 5 verification. Run the whole file; all fixtures are rolled back.
begin;
do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  product uuid := gen_random_uuid();
  order_a uuid := gen_random_uuid();
  order_b uuid := gen_random_uuid();
  guest_order uuid := gen_random_uuid();
  cart jsonb;
begin
  insert into auth.users (id, raw_user_meta_data) values
    (user_a, '{"full_name":"Account Test A","is_admin":true}'::jsonb),
    (user_b, '{"full_name":"Account Test B"}'::jsonb);
  if not exists (select 1 from public.profiles where id = user_a and full_name = 'Account Test A' and is_admin = false)
     or not exists (select 1 from public.profiles where id = user_b and full_name = 'Account Test B' and is_admin = false) then
    raise exception 'FAIL: signup trigger must create non-admin profiles';
  end if;
  insert into public.products (id, category_id, name, slug, price_npr, stock)
  select product, id, 'Phase 5 SQL test', 'phase5-sql-' || product, 321, 9 from public.categories limit 1;
  cart := jsonb_build_array(jsonb_build_object('product_id', product, 'quantity', 1));
  perform public.place_cod_order(order_a, 'Account Test A', '9800000000', 'Test address only', 'Kathmandu', cart, user_a);
  perform public.place_cod_order(order_b, 'Account Test B', '9800000000', 'Test address only', 'Kathmandu', cart, user_b);
  perform public.place_cod_order(guest_order, 'Guest Test', '9800000000', 'Test address only', 'Kathmandu', cart);
  if (select user_id from public.orders where id = order_a) is distinct from user_a
     or (select user_id from public.orders where id = order_b) is distinct from user_b
     or (select user_id from public.orders where id = guest_order) is not null then
    raise exception 'FAIL: order account assignment';
  end if;
  perform public.place_cod_order(order_a, 'Account Test A', '9800000000', 'Test address only', 'Kathmandu', cart, user_a);
  if (select stock from public.products where id = product) <> 6 then
    raise exception 'FAIL: authenticated retry spent stock again';
  end if;
  begin
    perform public.place_cod_order(order_a, 'Account Test A', '9800000000', 'Test address only', 'Kathmandu', cart, user_b);
    raise exception 'FAIL: another account reused checkout';
  exception when raise_exception then
    if sqlerrm <> 'CHECKOUT_CONFLICT' then raise; end if;
  end;
  begin
    perform public.place_cod_order(guest_order, 'Guest Test', '9800000000', 'Test address only', 'Kathmandu', cart, user_a);
    raise exception 'FAIL: guest order was claimed after login';
  exception when raise_exception then
    if sqlerrm <> 'CHECKOUT_CONFLICT' then raise; end if;
  end;
  perform set_config('phase5.user_a', user_a::text, true);
  perform set_config('phase5.user_b', user_b::text, true);
  perform set_config('phase5.order_a', order_a::text, true);
  perform set_config('phase5.order_b', order_b::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',user_a)::text, true);
end;
$$;

set local role authenticated;
do $$
begin
  if (select count(*) from public.orders) <> 1
     or not exists (select 1 from public.orders where id = current_setting('phase5.order_a')::uuid)
     or (select count(*) from public.order_items) <> 1
     or not exists (select 1 from public.order_items where order_id = current_setting('phase5.order_a')::uuid) then
    raise exception 'FAIL: customer A can read another customer or guest order';
  end if;
  begin
    update public.profiles set is_admin = true where id = auth.uid();
    raise exception 'FAIL: customer can promote their profile';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.place_cod_order(gen_random_uuid(), 'Direct browser', '9800000000', 'Test address only', 'Kathmandu', '[]'::jsonb, auth.uid());
    raise exception 'FAIL: customer can bypass the checkout server';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
select set_config('request.jwt.claim.sub', current_setting('phase5.user_b'), true);
select set_config('request.jwt.claims', json_build_object('role','authenticated','sub',current_setting('phase5.user_b'))::text, true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.orders) <> 1
     or not exists (select 1 from public.orders where id = current_setting('phase5.order_b')::uuid)
     or (select count(*) from public.order_items) <> 1
     or not exists (select 1 from public.order_items where order_id = current_setting('phase5.order_b')::uuid) then
    raise exception 'FAIL: customer B order isolation';
  end if;
end;
$$;
reset role;
rollback;
select 'PASS: profile trigger, metadata safety, account/guest checkout, retries, and customer order/item isolation.' as result;
