-- 0004_storage_buckets.sql
-- Supabase Storage buckets and access policies

insert into storage.buckets (id, name, public)
values
  ('payment-receipts', 'payment-receipts', false),
  ('lesson-resources', 'lesson-resources', false),
  ('templates-files', 'templates-files', false),
  ('public-assets', 'public-assets', true)
on conflict (id) do nothing;

-- payment-receipts: users upload into their own folder (<user_id>/filename), admins read all
drop policy if exists "receipts_insert_own" on storage.objects;
create policy "receipts_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_select_own_or_admin" on storage.objects;
create policy "receipts_select_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- lesson-resources: admin manages; server API issues signed URLs after role check
drop policy if exists "lesson_resources_admin_all" on storage.objects;
create policy "lesson_resources_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'lesson-resources' and public.is_admin())
  with check (bucket_id = 'lesson-resources' and public.is_admin());

-- templates-files: admin manages; server API issues signed URLs after role check
drop policy if exists "templates_files_admin_all" on storage.objects;
create policy "templates_files_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'templates-files' and public.is_admin())
  with check (bucket_id = 'templates-files' and public.is_admin());

-- public-assets: anyone can read, admin can write
drop policy if exists "public_assets_read" on storage.objects;
create policy "public_assets_read" on storage.objects
  for select using (bucket_id = 'public-assets');

drop policy if exists "public_assets_admin_all" on storage.objects;
create policy "public_assets_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'public-assets' and public.is_admin())
  with check (bucket_id = 'public-assets' and public.is_admin());
