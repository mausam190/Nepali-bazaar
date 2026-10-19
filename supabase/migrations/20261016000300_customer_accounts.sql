-- Phase 5: profiles are created by Auth; checkout identity comes from the server.
begin;

create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Never promote users based on editable signup metadata.
  insert into public.profiles (id, full_name, is_admin)
  values (new.id, nullif(left(btrim(coalesce(new.raw_user_meta_data->>'full_name', '')), 100), ''), false)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- Preserve existing profiles, including any explicitly assigned admin role.
insert into public.profiles (id, full_name, is_admin)
select u.id, nullif(left(btrim(coalesce(u.raw_user_meta_data->>'full_name', '')), 100), ''), false
from auth.users u
on conflict (id) do nothing;

-- Replace the signature atomically, avoiding ambiguous RPC overloads.
-- The optional final argument preserves guest calls from the previous phase.
drop function if exists public.place_cod_order(uuid, text, text, text, text, jsonb);

create function public.place_cod_order(
  p_order_id uuid,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_district text,
  p_items jsonb,
  p_user_id uuid default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product record;
  v_quantity integer;
  v_count integer := 0;
  v_total bigint := 0;
  v_lines jsonb := '[]'::jsonb;
  v_requested jsonb;
  v_saved jsonb;
  v_existing public.orders%rowtype;
begin
  if p_order_id is null
     or p_customer_name is null or length(btrim(p_customer_name)) not between 2 and 100
     or p_phone is null or p_phone !~ '^9[0-9]{9}$'
     or p_address is null or length(btrim(p_address)) not between 5 and 500
     or p_district is null or length(btrim(p_district)) not between 2 and 80 then
    raise exception using errcode = '22023', message = 'INVALID_CUSTOMER';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'INVALID_CART';
  end if;
  if jsonb_array_length(p_items) not between 1 and 50 then
    raise exception using errcode = '22023', message = 'INVALID_CART';
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item->'product_id') is distinct from 'string'
       or (v_item->>'product_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
       or jsonb_typeof(v_item->'quantity') is distinct from 'number'
       or (v_item->>'quantity') !~ '^[1-9][0-9]?$' then
      raise exception using errcode = '22023', message = 'INVALID_CART';
    end if;
  end loop;
  if (select count(distinct (value->>'product_id')::uuid) from jsonb_array_elements(p_items)) <> jsonb_array_length(p_items) then
    raise exception using errcode = '22023', message = 'DUPLICATE_PRODUCT';
  end if;

  -- The existing order primary key is the retry key; no extra table is needed.
  -- Serialize identical attempts before inspecting or creating their order.
  perform pg_advisory_xact_lock(hashtextextended(p_order_id::text, 0));
  select * into v_existing from public.orders where id = p_order_id;
  if found then
    select jsonb_agg(jsonb_build_object('product_id', product_id, 'quantity', quantity) order by product_id)
      into v_saved from public.order_items where order_id = p_order_id;
    select jsonb_agg(jsonb_build_object('product_id', (value->>'product_id')::uuid, 'quantity', (value->>'quantity')::integer) order by (value->>'product_id')::uuid)
      into v_requested from jsonb_array_elements(p_items);
    if v_existing.user_id is distinct from p_user_id or v_existing.payment_method <> 'cod'
       or v_existing.customer_name <> btrim(p_customer_name) or v_existing.phone <> p_phone
       or v_existing.address <> btrim(p_address) or v_existing.district <> btrim(p_district)
       or v_saved is distinct from v_requested then
      raise exception using errcode = 'P0001', message = 'CHECKOUT_CONFLICT';
    end if;
    return jsonb_build_object('order_id', v_existing.id, 'total_npr', v_existing.total_npr);
  end if;

  -- Lock in a consistent order. Concurrent buyers cannot spend the same stock.
  -- Read names, prices, activity and stock from these locked database rows.
  for v_product in
    select p.id, p.name, p.price_npr, p.stock, p.is_active
    from public.products p
    where p.id in (select (value->>'product_id')::uuid from jsonb_array_elements(p_items))
    order by p.id
    for update of p
  loop
    select (value->>'quantity')::integer into v_quantity
      from jsonb_array_elements(p_items) where (value->>'product_id')::uuid = v_product.id;
    if not v_product.is_active then
      raise exception using errcode = 'P0001', message = 'PRODUCT_UNAVAILABLE';
    end if;
    if v_product.stock < v_quantity then
      raise exception using errcode = 'P0001', message = 'OUT_OF_STOCK';
    end if;
    v_count := v_count + 1;
    v_total := v_total + v_product.price_npr::bigint * v_quantity;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id, 'product_name', v_product.name,
      'unit_price_npr', v_product.price_npr, 'quantity', v_quantity
    ));
  end loop;
  if v_count <> jsonb_array_length(p_items) then
    raise exception using errcode = 'P0001', message = 'PRODUCT_UNAVAILABLE';
  end if;
  if v_total > 2147483647 then
    raise exception using errcode = '22023', message = 'TOTAL_TOO_LARGE';
  end if;

  insert into public.orders (id, user_id, customer_name, phone, address, district, status, payment_method, total_npr)
  values (p_order_id, p_user_id, btrim(p_customer_name), p_phone, btrim(p_address), btrim(p_district), 'pending', 'cod', v_total::integer);

  insert into public.order_items (order_id, product_id, product_name, unit_price_npr, quantity)
  select p_order_id, x.product_id, x.product_name, x.unit_price_npr, x.quantity
  from jsonb_to_recordset(v_lines) as x(product_id uuid, product_name text, unit_price_npr integer, quantity integer);

  update public.products p set stock = p.stock - x.quantity
  from jsonb_to_recordset(v_lines) as x(product_id uuid, quantity integer)
  where p.id = x.product_id;

  return jsonb_build_object('order_id', p_order_id, 'total_npr', v_total);
end;
$$;

revoke all on function public.place_cod_order(uuid, text, text, text, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.place_cod_order(uuid, text, text, text, text, jsonb, uuid) to service_role;
commit;
