-- Oportunidades de Melhoria (OM) and Recomendações de Segurança (RS): shared
-- registers migrated from the team's existing Excel workbook (BD_RS-OM.xlsx).
-- Unlike tasks, these are NOT owner-scoped: every authenticated user can see
-- and edit every entry (mirrors how the shared spreadsheet was used). Each
-- entry still records who registered it (created_by_user_id) separately from
-- the free-text "technician" field, since historical rows predate any login
-- account and the two don't always match even going forward (e.g. someone
-- logging an entry on a colleague's behalf).

create table public.om_entries (
  id uuid primary key default gen_random_uuid(),
  entry_number text not null,
  started_at date not null,
  technician text not null,
  created_by_user_id uuid references auth.users (id) on delete set null default auth.uid(),
  sector text not null,
  location text,
  organ text,
  equipment text,
  description text not null,
  proposed_fix text,
  status text not null,
  implemented_fix text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint om_entries_status_check check (
    status in ('Por enviar', 'Em curso', 'Em aberto', 'Resolvido', 'Anulada')
  )
);

create unique index om_entries_entry_number_key on public.om_entries (entry_number);
create index om_entries_started_at_idx on public.om_entries (started_at desc);
create index om_entries_status_idx on public.om_entries (status);
create index om_entries_sector_idx on public.om_entries (sector);

create table public.om_updates (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.om_entries (id) on delete cascade,
  position smallint not null default 1,
  note text not null,
  created_by_user_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint om_updates_entry_position_key unique (entry_id, position)
);

create index om_updates_entry_id_idx on public.om_updates (entry_id);

create table public.rs_entries (
  id uuid primary key default gen_random_uuid(),
  entry_number text not null,
  started_at date not null,
  technician text not null,
  created_by_user_id uuid references auth.users (id) on delete set null default auth.uid(),
  sector text not null,
  location text,
  organ text,
  equipment text,
  description text not null,
  proposed_fix text,
  status text not null,
  implemented_fix text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rs_entries_status_check check (
    status in ('Por enviar', 'Em curso', 'Em aberto', 'Resolvido', 'Anulada')
  )
);

create unique index rs_entries_entry_number_key on public.rs_entries (entry_number);
create index rs_entries_started_at_idx on public.rs_entries (started_at desc);
create index rs_entries_status_idx on public.rs_entries (status);
create index rs_entries_sector_idx on public.rs_entries (sector);

create table public.rs_updates (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.rs_entries (id) on delete cascade,
  position smallint not null default 1,
  note text not null,
  created_by_user_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint rs_updates_entry_position_key unique (entry_id, position)
);

create index rs_updates_entry_id_idx on public.rs_updates (entry_id);

create trigger om_entries_set_updated_at
before update on public.om_entries
for each row
execute function public.set_updated_at();

create trigger rs_entries_set_updated_at
before update on public.rs_entries
for each row
execute function public.set_updated_at();

alter table public.om_entries enable row level security;
alter table public.om_updates enable row level security;
alter table public.rs_entries enable row level security;
alter table public.rs_updates enable row level security;

create policy "om_entries: authenticated full access"
on public.om_entries for all
to authenticated
using (true)
with check (true);

create policy "om_updates: authenticated full access"
on public.om_updates for all
to authenticated
using (true)
with check (true);

create policy "rs_entries: authenticated full access"
on public.rs_entries for all
to authenticated
using (true)
with check (true);

create policy "rs_updates: authenticated full access"
on public.rs_updates for all
to authenticated
using (true)
with check (true);

revoke all on table public.om_entries, public.om_updates, public.rs_entries, public.rs_updates from anon;
