-- Switch tasks/types/om_entries/rs_entries deletes to soft deletes: a
-- "deleted" row stays in the table (and its photos stay in storage) so it
-- can be recovered by hand via SQL if needed, but the app treats it as
-- gone -- every query the app runs filters deleted_at is null, and there
-- is no restore affordance in the UI. RLS is untouched: the existing
-- "full access" policies already permit the UPDATE a soft delete now does
-- in place of a DELETE.

alter table public.tasks add column deleted_at timestamptz;
alter table public.types add column deleted_at timestamptz;
alter table public.om_entries add column deleted_at timestamptz;
alter table public.rs_entries add column deleted_at timestamptz;

-- types.name's uniqueness should only hold among live types -- otherwise
-- deleting a type would permanently block recreating one with that name.
drop index public.types_name_lower_key;
create unique index types_name_lower_key on public.types (lower(name)) where deleted_at is null;
