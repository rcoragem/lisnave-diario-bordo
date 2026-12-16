-- Generic audit trail: every insert/update/delete on tasks, types,
-- om_entries, rs_entries, om_updates, rs_updates and profiles is logged
-- (who, when, old row, new row) via one trigger function reused across
-- all of them. Readable only by the superadmin (the fixed account this
-- project was built around, rodrigo.coragem9@gmail.com -- hardcoded here
-- the same way the original admin backfill in 20261216140000 hardcodes
-- it, rather than adding a third role: this is a single-person capability,
-- not something any admin should be able to grant themselves).

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id uuid,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changed_by uuid references auth.users (id) on delete set null,
  changed_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

create index audit_log_table_record_idx on public.audit_log (table_name, record_id);
create index audit_log_changed_at_idx on public.audit_log (changed_at desc);

create function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid() and email = 'rodrigo.coragem9@gmail.com'
  );
$$;

alter table public.audit_log enable row level security;

create policy "audit_log: superadmin select"
on public.audit_log for select
to authenticated
using (public.is_superadmin());

revoke all on table public.audit_log from anon;

-- security definer: inserts into audit_log regardless of the triggering
-- statement's own caller, same reasoning as handle_new_user() -- the row
-- being audited isn't necessarily one the caller could themselves read
-- back out of audit_log. NEW/OLD are only ever touched inside the branch
-- where that operation actually binds them (PL/pgSQL doesn't bind NEW for
-- a DELETE, or OLD for an INSERT, so one function body covering all three
-- via IF/ELSIF -- never a single expression referencing both -- is what
-- keeps this from erroring). record_id is read via jsonb instead of a
-- fixed column name because profiles' primary key is user_id, not id.
create function public.audit_log_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record_id uuid;
begin
  if TG_OP = 'DELETE' then
    v_record_id := coalesce((to_jsonb(OLD) ->> 'id')::uuid, (to_jsonb(OLD) ->> 'user_id')::uuid);
    insert into public.audit_log (table_name, record_id, action, changed_by, old_data)
    values (TG_TABLE_NAME, v_record_id, TG_OP, auth.uid(), to_jsonb(OLD));
    return OLD;
  elsif TG_OP = 'UPDATE' then
    v_record_id := coalesce((to_jsonb(NEW) ->> 'id')::uuid, (to_jsonb(NEW) ->> 'user_id')::uuid);
    insert into public.audit_log (table_name, record_id, action, changed_by, old_data, new_data)
    values (TG_TABLE_NAME, v_record_id, TG_OP, auth.uid(), to_jsonb(OLD), to_jsonb(NEW));
    return NEW;
  else
    v_record_id := coalesce((to_jsonb(NEW) ->> 'id')::uuid, (to_jsonb(NEW) ->> 'user_id')::uuid);
    insert into public.audit_log (table_name, record_id, action, changed_by, new_data)
    values (TG_TABLE_NAME, v_record_id, TG_OP, auth.uid(), to_jsonb(NEW));
    return NEW;
  end if;
end;
$$;

create trigger tasks_audit after insert or update or delete on public.tasks
for each row execute function public.audit_log_row();

create trigger types_audit after insert or update or delete on public.types
for each row execute function public.audit_log_row();

create trigger om_entries_audit after insert or update or delete on public.om_entries
for each row execute function public.audit_log_row();

create trigger rs_entries_audit after insert or update or delete on public.rs_entries
for each row execute function public.audit_log_row();

create trigger om_updates_audit after insert or update or delete on public.om_updates
for each row execute function public.audit_log_row();

create trigger rs_updates_audit after insert or update or delete on public.rs_updates
for each row execute function public.audit_log_row();

create trigger profiles_audit after insert or update or delete on public.profiles
for each row execute function public.audit_log_row();
