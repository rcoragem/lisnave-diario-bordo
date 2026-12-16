-- Photo support for om_entries/rs_entries. Unlike the "photos" bucket
-- (owner/task-scoped, see 20261216170000), om_entries/rs_entries have no
-- ownership at all -- every authenticated user already has full read/write
-- access to every row (see 20261216180000). A separate bucket keeps that
-- same simple "any authenticated user" rule for its photos too, instead of
-- entangling it with the task-ownership logic the "photos" bucket's RLS
-- now carries.

alter table public.om_entries add column photo_paths text[] not null default '{}';
alter table public.rs_entries add column photo_paths text[] not null default '{}';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('registos-photos', 'registos-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

create policy "registos-photos: authenticated select"
on storage.objects for select
to authenticated
using (bucket_id = 'registos-photos');

create policy "registos-photos: authenticated insert"
on storage.objects for insert
to authenticated
with check (bucket_id = 'registos-photos');

create policy "registos-photos: authenticated update"
on storage.objects for update
to authenticated
using (bucket_id = 'registos-photos')
with check (bucket_id = 'registos-photos');

create policy "registos-photos: authenticated delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'registos-photos');
