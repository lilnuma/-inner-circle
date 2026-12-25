-- ONE-TIME LEADER BOOTSTRAP
-- Replace LEADER_EMAIL with the exact email address the owner will use.
-- Run section A, create the Auth user in Supabase Dashboard > Authentication > Users,
-- then run section B. Do not leave the allowlist row in place.

-- A) Allow only the specified email to be created during the empty-project bootstrap.
insert into app_private.leader_bootstrap_allowlist(email, expires_at)
values (lower('LEADER_EMAIL'), now() + interval '1 hour')
on conflict (email) do update set expires_at = excluded.expires_at;

-- Pause here. In Supabase Dashboard, create the owner Auth user with the exact email.
-- The database trigger allows this only while there are zero memberships and the
-- matching, unexpired email allowlist entry exists. All other sign-ups remain blocked.

-- B) Promote only that exact Auth identity to the single leader role.
insert into public.memberships(user_id, role, status, joined_at, deactivated_at)
select id, 'leader', 'active', now(), null
from auth.users
where lower(email) = lower('LEADER_EMAIL')
on conflict (user_id) do update
set role = 'leader', status = 'active', deactivated_at = null;

-- Remove the temporary allowlist immediately.
delete from app_private.leader_bootstrap_allowlist
where email = lower('LEADER_EMAIL');

-- Verify exactly one active leader exists.
select count(*) as active_leaders
from public.memberships
where role = 'leader' and status = 'active';
