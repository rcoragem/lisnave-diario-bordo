-- Display name for a user, shown in reports instead of their email.
-- Nullable: existing accounts have none until they set it; UI falls back
-- to email when name is null.
alter table public.profiles add column name text;

-- Carry the name supplied at signup (auth.signUp options.data.name) into
-- the profile row the same way email already is.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email, name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'name');
  return new;
end;
$$;
