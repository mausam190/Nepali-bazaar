begin;

-- Keep this schema outside the API's exposed schemas.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Definer access avoids recursive profiles policies. Identity always comes
-- from the caller's JWT, never from an argument or editable user metadata.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_admin = true
  );
$$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant select on public.profiles, public.orders, public.order_items to authenticated;
-- Only these columns are editable by a customer. In particular, is_admin
-- cannot be changed through the API, even on the caller's own profile.
grant update (full_name, phone) on public.profiles to authenticated;
grant all privileges on public.profiles, public.categories, public.products,
  public.orders, public.order_items to service_role;

create policy profiles_read_own_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_update_own
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Categories have no is_active column in this schema; all are public.
create policy categories_public_read
on public.categories for select to anon, authenticated
using (true);

create policy categories_admin_insert
on public.categories for insert to authenticated
with check ((select private.is_admin()));

create policy categories_admin_update
on public.categories for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy categories_admin_delete
on public.categories for delete to authenticated
using ((select private.is_admin()));

create policy products_public_read_active
on public.products for select to anon, authenticated
using (is_active = true);

create policy products_admin_read_all
on public.products for select to authenticated
using ((select private.is_admin()));

create policy products_admin_insert
on public.products for insert to authenticated
with check ((select private.is_admin()));

create policy products_admin_update
on public.products for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy products_admin_delete
on public.products for delete to authenticated
using ((select private.is_admin()));

create policy orders_read_own_or_admin
on public.orders for select to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy order_items_read_own_or_admin
on public.order_items for select to authenticated
using (
  (select private.is_admin())
  or exists (
    select 1 from public.orders
    where orders.id = order_items.order_id
      and orders.user_id = (select auth.uid())
  )
);

-- No client write grants or policies for orders/order_items. Trusted server
-- code uses service_role (which bypasses RLS), including for guest checkout.
-- Profiles are created and admin membership assigned by trusted server code
-- or SQL Editor, not by browser requests or auth user metadata.

commit;
