-- 20261216140000 only backfilled a profiles row for the one account named
-- by email (the fixed login this POC was built around); any other
-- auth.users row that already existed before that migration -- and so
-- never fired the new on_auth_user_created trigger -- has no profiles row
-- and is invisible to the admin page. Give every such row one, as tecnico.
insert into public.profiles (user_id, email, role)
select id, email, 'tecnico' from auth.users
on conflict (user_id) do nothing;
