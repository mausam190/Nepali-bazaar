-- Run in the Supabase SQL Editor after all migrations. Rolls back every fixture.
begin;
select set_config('test.admin_id', gen_random_uuid()::text, true);
select set_config('test.customer_id', gen_random_uuid()::text, true);
select set_config('test.product_id', gen_random_uuid()::text, true);
select set_config('test.order_id', gen_random_uuid()::text, true);
select set_config('test.object_name', gen_random_uuid()::text || '.png', true);

insert into auth.users (id, email, raw_user_meta_data)
values (current_setting('test.admin_id')::uuid, 'admin-' || current_setting('test.admin_id') || '@example.com', '{"is_admin":true}'),
       (current_setting('test.customer_id')::uuid, 'customer-' || current_setting('test.customer_id') || '@example.com', '{"is_admin":true}');
update public.profiles set is_admin = true where id = current_setting('test.admin_id')::uuid;
insert into public.products (id, category_id, name, slug, price_npr, stock)
values (current_setting('test.product_id')::uuid, (select id from public.categories limit 1), 'Admin policy test', 'policy-' || current_setting('test.product_id'), 500, 10);
insert into public.orders (id, user_id, customer_name, phone, address, district, total_npr)
values (current_setting('test.order_id')::uuid, current_setting('test.customer_id')::uuid, 'Policy test', '9812345678', 'Test address only', 'Kathmandu', 500);
insert into public.order_items (order_id, product_id, product_name, unit_price_npr, quantity)
values (current_setting('test.order_id')::uuid, current_setting('test.product_id')::uuid, 'Admin policy test', 500, 1);

select set_config('request.jwt.claim.sub', current_setting('test.admin_id'), true);
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$
declare affected integer;
begin
  update public.products set name = 'Edited by admin', is_active = false where id = current_setting('test.product_id')::uuid;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin could not edit/deactivate product'; end if;
  update public.orders set status = 'shipped' where id = current_setting('test.order_id')::uuid;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin could not update order status'; end if;
  begin
    update public.orders set total_npr = 1 where id = current_setting('test.order_id')::uuid;
    raise exception 'Admin unexpectedly changed order total';
  exception when insufficient_privilege then null; end;
  begin
    update public.orders set status = 'invalid' where id = current_setting('test.order_id')::uuid;
    raise exception 'Invalid order status accepted';
  exception when check_violation then null; end;
  insert into storage.objects (bucket_id, name) values ('product-images', current_setting('test.object_name'));
end;
$$;
reset role;

select set_config('request.jwt.claim.sub', current_setting('test.customer_id'), true);
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('test.customer_id'), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$
declare affected integer;
begin
  if private.is_admin() then raise exception 'Editable metadata granted admin access'; end if;
  if exists (select 1 from public.products where id = current_setting('test.product_id')::uuid) then raise exception 'Customer read inactive product'; end if;
  update public.orders set status = 'cancelled' where id = current_setting('test.order_id')::uuid;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Customer changed own order status'; end if;
  begin
    insert into public.products (category_id, name, slug, price_npr) values ((select id from public.categories limit 1), 'Forbidden', 'forbidden-' || gen_random_uuid(), 1);
    raise exception 'Customer inserted product';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('product-images', gen_random_uuid()::text || '.png');
    raise exception 'Customer uploaded image';
  exception when insufficient_privilege then null; end;
  update storage.objects set name = 'forbidden.png' where bucket_id = 'product-images' and name = current_setting('test.object_name');
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Customer replaced image'; end if;
  if not exists (select 1 from public.order_items where order_id = current_setting('test.order_id')::uuid) then raise exception 'Customer lost access to own items'; end if;
end;
$$;
reset role;

set local role anon;
do $$
begin
  if not exists (select 1 from storage.objects where bucket_id = 'product-images' and name = current_setting('test.object_name')) then raise exception 'Public image read failed'; end if;
  if exists (select 1 from public.products where id = current_setting('test.product_id')::uuid) then raise exception 'Guest read inactive product'; end if;
end;
$$;
reset role;
rollback;
select 'Admin database and Storage policies passed; fixtures rolled back.' as result;
