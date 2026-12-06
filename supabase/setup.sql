-- Al-Masfah admin storage setup
-- Run in Supabase SQL Editor if the bucket / policies are missing.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'al-masfah-media',
  'al-masfah-media',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read for storefront image URLs
drop policy if exists "al_masfah_media_public_read" on storage.objects;
create policy "al_masfah_media_public_read"
on storage.objects for select
using (bucket_id = 'al-masfah-media');

-- Allow publishable/anon uploads from the admin dashboard
drop policy if exists "al_masfah_media_public_insert" on storage.objects;
create policy "al_masfah_media_public_insert"
on storage.objects for insert
with check (bucket_id = 'al-masfah-media');

drop policy if exists "al_masfah_media_public_update" on storage.objects;
create policy "al_masfah_media_public_update"
on storage.objects for update
using (bucket_id = 'al-masfah-media')
with check (bucket_id = 'al-masfah-media');

drop policy if exists "al_masfah_media_public_delete" on storage.objects;
create policy "al_masfah_media_public_delete"
on storage.objects for delete
using (bucket_id = 'al-masfah-media');
