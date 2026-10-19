-- Run the WHOLE file in Supabase SQL Editor as postgres after seeding.
-- These tests impersonate API roles; SQL Editor normally bypasses RLS.
-- All fixtures, auth users and helper functions are rolled back at the end.
begin;

create function pg_temp.assert_true(ok boolean, label text)
returns void language plpgsql as $$
begin
  if ok is distinct from true then
    raise exception 'FAIL: %', label;
  end if;
end;
$$;

create function pg_temp.expect_denied(statement text)
returns void language plpgsql security invoker as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'FAIL: expected permission denial: %', statement;
end;
$$;

select pg_temp.assert_true((select count(*) = 6 from public.categories), '6 seeded categories');
select pg_temp.assert_true((select count(*) = 20 from public.products), '20 seeded products');
select pg_temp.assert_true(
  (select count(*) = 5 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname in
     ('profiles', 'categories', 'products', 'orders', 'order_items') and c.relrowsecurity),
  'RLS enabled on all five tables'
);

insert into auth.users (id) values
  ('f2000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000002'),
  ('f2000000-0000-4000-8000-000000000003');
insert into public.profiles (id, full_name, is_admin) values
  ('f2000000-0000-4000-8000-000000000001', 'Test Customer A', false),
  ('f2000000-0000-4000-8000-000000000002', 'Test Customer B', false),
  ('f2000000-0000-4000-8000-000000000003', 'Test Admin', true);
insert into public.categories (name, slug) values ('Test Category', 'phase2-test-category');
insert into public.products (id, category_id, name, slug, price_npr, stock, is_active)
select 'f2100000-0000-4000-8000-000000000001', id,
  'Inactive Test Product', 'phase2-inactive-test-product', 100, 10, false
from public.categories where slug = 'groceries-pantry';
insert into public.orders
  (id, user_id, customer_name, phone, address, district, total_npr) values
  ('f2200000-0000-4000-8000-000000000001', 'f2000000-0000-4000-8000-000000000001',
   'Customer A', '9800000001', 'Test address A', 'Kathmandu', 100),
  ('f2200000-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000002',
   'Customer B', '9800000002', 'Test address B', 'Lalitpur', 100),
  ('f2200000-0000-4000-8000-000000000003', null,
   'Guest', '9800000003', 'Test address C', 'Bhaktapur', 100);
insert into public.order_items (order_id, product_id, product_name, unit_price_npr, quantity)
select id, 'f2100000-0000-4000-8000-000000000001', 'Product name at purchase', 100, 1
from public.orders where id in (
  'f2200000-0000-4000-8000-000000000001',
  'f2200000-0000-4000-8000-000000000002',
  'f2200000-0000-4000-8000-000000000003'
);

-- Anonymous visitors: active catalog only, no private data or writes.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select set_config('request.jwt.claim.sub', '', true);
select pg_temp.assert_true((select count(*) = 20 from public.products), 'public active product reads');
select pg_temp.assert_true((select count(*) = 7 from public.categories), 'public category reads');
select pg_temp.expect_denied('select * from public.profiles');
select pg_temp.expect_denied('select * from public.orders');
select pg_temp.expect_denied('select * from public.order_items');
select pg_temp.expect_denied($q$insert into public.categories (name, slug) values ('Denied', 'denied')$q$);
select pg_temp.expect_denied($q$update public.products set stock = 0$q$);
select pg_temp.expect_denied($q$insert into public.orders (customer_name, phone, address, district, total_npr)
  values ('Denied', '0', 'Test', 'Kathmandu', 0)$q$);
select pg_temp.expect_denied($q$insert into public.order_items
  (order_id, product_id, product_name, unit_price_npr, quantity) values
  ('f2200000-0000-4000-8000-000000000001', 'f2100000-0000-4000-8000-000000000001', 'Denied', 100, 1)$q$);
reset role;

-- Customer A: only their order and its item, even if the product is inactive.
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"f2000000-0000-4000-8000-000000000001"}', true);
select set_config('request.jwt.claim.sub', 'f2000000-0000-4000-8000-000000000001', true);
select pg_temp.assert_true((select count(*) = 20 from public.products), 'customer cannot see inactive products');
select pg_temp.assert_true((select count(*) = 1 from public.profiles), 'customer sees own profile only');
select pg_temp.assert_true((select count(*) = 1 from public.orders), 'customer sees own order only');
select pg_temp.assert_true((select count(*) = 1 from public.order_items), 'customer sees own order item only');
select pg_temp.assert_true((select user_id = auth.uid() from public.orders), 'visible order belongs to caller');
with changed as (
  update public.profiles set phone = '9800000011' where id = auth.uid() returning id
) select pg_temp.assert_true((select count(*) = 1 from changed), 'customer can edit own phone');
with changed as (
  update public.profiles set phone = '0' where id <> auth.uid() returning id
) select pg_temp.assert_true((select count(*) = 0 from changed), 'customer cannot edit another profile');
select pg_temp.expect_denied('update public.profiles set is_admin = true where id = auth.uid()');
select pg_temp.expect_denied($q$insert into public.profiles (id, is_admin)
  values ('f2000000-0000-4000-8000-000000000001', true)$q$);
select pg_temp.expect_denied($q$insert into public.categories (name, slug) values ('Denied', 'denied')$q$);
select pg_temp.expect_denied($q$insert into public.products (category_id, name, slug, price_npr)
  select id, 'Denied', 'denied', 10 from public.categories limit 1$q$);
with changed as (
  update public.products set stock = 0 returning id
) select pg_temp.assert_true((select count(*) = 0 from changed), 'customer cannot update products');
with changed as (
  delete from public.products returning id
) select pg_temp.assert_true((select count(*) = 0 from changed), 'customer cannot delete products');
with changed as (
  update public.categories set name = 'Denied' returning id
) select pg_temp.assert_true((select count(*) = 0 from changed), 'customer cannot update categories');
with changed as (
  delete from public.categories returning id
) select pg_temp.assert_true((select count(*) = 0 from changed), 'customer cannot delete categories');
select pg_temp.expect_denied($q$insert into public.orders (customer_name, phone, address, district, total_npr)
  values ('Denied', '0', 'Test', 'Kathmandu', 0)$q$);
select pg_temp.expect_denied($q$insert into public.order_items
  (order_id, product_id, product_name, unit_price_npr, quantity) values
  ('f2200000-0000-4000-8000-000000000001', 'f2100000-0000-4000-8000-000000000001', 'Denied', 100, 1)$q$);
select pg_temp.expect_denied('update public.orders set total_npr = 0');
select pg_temp.expect_denied('delete from public.order_items');
reset role;

-- Switching JWT identity must switch the visible order and items.
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"f2000000-0000-4000-8000-000000000002"}', true);
select set_config('request.jwt.claim.sub', 'f2000000-0000-4000-8000-000000000002', true);
select pg_temp.assert_true((select count(*) = 1 from public.orders), 'second customer sees one order');
select pg_temp.assert_true((select user_id = auth.uid() from public.orders), 'second customer owns visible order');
select pg_temp.assert_true((select order_id = 'f2200000-0000-4000-8000-000000000002'::uuid
  from public.order_items), 'second customer sees own item');
reset role;

-- Admin: full reads and catalog writes, but order writes still require server.
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"f2000000-0000-4000-8000-000000000003"}', true);
select set_config('request.jwt.claim.sub', 'f2000000-0000-4000-8000-000000000003', true);
select pg_temp.assert_true((select count(*) = 21 from public.products), 'admin sees inactive products');
select pg_temp.assert_true((select count(*) = 3 from public.profiles
  where id::text like 'f2000000-%'), 'admin sees all test profiles');
select pg_temp.assert_true((select count(*) = 3 from public.orders
  where id::text like 'f2200000-%'), 'admin sees both customers and guest');
select pg_temp.assert_true((select count(*) = 3 from public.order_items
  where order_id::text like 'f2200000-%'), 'admin sees all test items');
with changed as (
  update public.products set stock = 9 where slug = 'phase2-inactive-test-product' returning id
) select pg_temp.assert_true((select count(*) = 1 from changed), 'admin can update inactive product');
insert into public.categories (name, slug) values ('Admin Category', 'phase2-admin-category');
with changed as (
  update public.categories set name = 'Updated by admin' where slug = 'phase2-admin-category' returning id
) select pg_temp.assert_true((select count(*) = 1 from changed), 'admin can update category');
insert into public.products (category_id, name, slug, price_npr)
select id, 'Admin Product', 'phase2-admin-product', 100 from public.categories where slug = 'phase2-admin-category';
with changed as (
  delete from public.products where slug = 'phase2-admin-product' returning id
) select pg_temp.assert_true((select count(*) = 1 from changed), 'admin can delete product');
with changed as (
  delete from public.categories where slug = 'phase2-admin-category' returning id
) select pg_temp.assert_true((select count(*) = 1 from changed), 'admin can delete category');
select pg_temp.expect_denied($q$insert into public.orders (customer_name, phone, address, district, total_npr)
  values ('Denied', '0', 'Test', 'Kathmandu', 0)$q$);
select pg_temp.expect_denied($q$insert into public.order_items
  (order_id, product_id, product_name, unit_price_npr, quantity) values
  ('f2200000-0000-4000-8000-000000000001', 'f2100000-0000-4000-8000-000000000001', 'Denied', 100, 1)$q$);
reset role;

-- Trusted server: can write a guest order and its items without a user JWT.
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select set_config('request.jwt.claim.sub', '', true);
insert into public.orders (id, customer_name, phone, address, district, total_npr)
values ('f2200000-0000-4000-8000-000000000004', 'Server Guest', '9800000004', 'Test', 'Kaski', 200);
insert into public.order_items (order_id, product_id, product_name, unit_price_npr, quantity)
values ('f2200000-0000-4000-8000-000000000004', 'f2100000-0000-4000-8000-000000000001', 'Snapshot', 100, 2);
select pg_temp.assert_true((select user_id is null and status = 'pending' and payment_method = 'cod'
  from public.orders where id = 'f2200000-0000-4000-8000-000000000004'), 'guest order defaults');
select pg_temp.assert_true((select count(*) = 1 from public.order_items
  where order_id = 'f2200000-0000-4000-8000-000000000004'), 'server can insert order item');
reset role;

rollback;
select 'PASS: Phase 2 checks completed; all test fixtures rolled back.' as result;
