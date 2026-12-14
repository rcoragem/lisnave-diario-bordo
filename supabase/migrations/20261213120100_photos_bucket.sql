-- Private photos bucket: only the authenticated role may read/write; never public.
-- Source: 01-RESEARCH.md Pattern 3 / Anti-Patterns (supabase.com/docs/guides/storage/security/access-control).
-- storage.objects already has RLS enabled and is owned by supabase_storage_admin — do not alter it here.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

create policy "photos: authenticated select"
on storage.objects for select
to authenticated
using (bucket_id = 'photos');

create policy "photos: authenticated insert"
on storage.objects for insert
to authenticated
with check (bucket_id = 'photos');

create policy "photos: authenticated update"
on storage.objects for update
to authenticated
using (bucket_id = 'photos')
with check (bucket_id = 'photos');

create policy "photos: authenticated delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'photos');
