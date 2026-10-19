begin;

-- Existing product/category policies already restrict writes to admins.
-- Orders remain server-created. Admins may change only the status column.
alter table public.orders add constraint orders_status_allowed
  check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled'));
grant update (status) on public.orders to authenticated;
create policy orders_admin_update_status
  on public.orders for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
create policy product_images_admin_insert
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy product_images_admin_update
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()))
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy product_images_admin_delete
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()));

commit;
