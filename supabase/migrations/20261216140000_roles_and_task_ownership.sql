-- Roles (admin/tecnico) + relate tasks to their owner.
-- profiles.role drives who can see every tecnico's tasks (admin) vs only
-- their own (tecnico, the default for self-registered users). tasks.user_id
-- is the actual ownership column RLS scopes writes by.

create type public.user_role as enum ('admin', 'tecnico');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role public.user_role not null default 'tecnico',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- security definer: lets a policy check "is the caller an admin" by reading
-- profiles without that read itself being gated by a profiles RLS policy
-- (which would recurse into this same check).
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where user_id = auth.uid() and role = 'admin'
  );
$$;

-- security definer: runs as the function owner so it can insert into
-- public.profiles regardless of the new user's own (nonexistent yet) RLS
-- grants -- there is no session to satisfy a normal policy against at the
-- moment a signup row is first created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email) values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create policy "profiles: self read"
on public.profiles for select
to authenticated
using (user_id = auth.uid());

create policy "profiles: admin read all"
on public.profiles for select
to authenticated
using (public.is_admin());

create policy "profiles: admin update role"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on table public.profiles from anon;

-- Backfill: the one pre-existing account (the fixed login this POC was
-- built around) becomes admin; the trigger only fires for rows inserted
-- from here on, so this account has no profile row yet.
insert into public.profiles (user_id, email, role)
select id, email, 'admin' from auth.users where email = 'rodrigo.coragem9@gmail.com'
on conflict (user_id) do update set role = 'admin';

alter table public.tasks add column user_id uuid references auth.users (id) on delete cascade;

update public.tasks
set user_id = (select id from auth.users where email = 'rodrigo.coragem9@gmail.com')
where user_id is null;

alter table public.tasks alter column user_id set not null;
alter table public.tasks alter column user_id set default auth.uid();

create index tasks_user_id_idx on public.tasks (user_id);

drop policy "tasks: authenticated full access" on public.tasks;

create policy "tasks: owner full access"
on public.tasks for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "tasks: admin read all"
on public.tasks for select
to authenticated
using (public.is_admin());
