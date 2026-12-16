-- The photos bucket's RLS policies (20261213120100_photos_bucket.sql)
-- predate roles/task-ownership and only check bucket_id: any authenticated
-- user can read/write/delete any object in the bucket, regardless of who
-- uploaded it. Scope by storage.objects.owner_id (set automatically by
-- Supabase Storage to the uploader's auth.uid() on every upload -- no path
-- restructuring or backfill needed) so a tecnico only sees their own
-- photos; an admin can additionally read (but not modify/delete) everyone
-- else's, matching the read-only admin access already in place for tasks.

drop policy "photos: authenticated select" on storage.objects;
drop policy "photos: authenticated update" on storage.objects;
drop policy "photos: authenticated delete" on storage.objects;

create policy "photos: owner or admin select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'photos'
  and (owner_id = (select auth.uid())::text or public.is_admin())
);

create policy "photos: owner update"
on storage.objects for update
to authenticated
using (bucket_id = 'photos' and owner_id = (select auth.uid())::text)
with check (bucket_id = 'photos' and owner_id = (select auth.uid())::text);

create policy "photos: owner delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'photos' and owner_id = (select auth.uid())::text);
