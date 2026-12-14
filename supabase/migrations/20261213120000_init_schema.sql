-- Core schema: types and tasks, RLS deny-by-default with authenticated-only access.
-- Source: 01-RESEARCH.md Pattern 3 (supabase.com/docs/guides/storage/security/access-control),
-- adapted for Postgres tables instead of storage.objects.

create table public.types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null,
  created_at timestamptz not null default now(),
  constraint types_name_length check (char_length(btrim(name)) between 1 and 50),
  constraint types_color_format check (color ~ '^#[0-9a-fA-F]{6}$')
);

create unique index types_name_lower_key on public.types (lower(name));

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type_id uuid not null references public.types (id) on delete restrict,
  description text not null default '',
  occurred_at timestamptz not null default now(),
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_length check (char_length(btrim(title)) between 1 and 200)
);

create index tasks_occurred_at_idx on public.tasks (occurred_at desc);
create index tasks_type_id_idx on public.tasks (type_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

alter table public.types enable row level security;

create policy "types: authenticated full access"
on public.types for all
to authenticated
using (true)
with check (true);

alter table public.tasks enable row level security;

create policy "tasks: authenticated full access"
on public.tasks for all
to authenticated
using (true)
with check (true);

revoke all on table public.types, public.tasks from anon;
