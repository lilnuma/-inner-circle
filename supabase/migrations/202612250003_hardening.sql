-- Additional hardening for the Inner Circle Supabase project.
-- Applied after the initial core schema and storage/realtime migrations.

begin;

-- Membership rows can only exist for users with a corresponding profile.
do $$
begin
 if not exists(select 1 from pg_constraint where conname='memberships_profile_fkey') then
  alter table public.memberships add constraint memberships_profile_fkey
    foreign key(user_id) references public.profiles(id) on delete restrict;
 end if;
end $$;

-- Rate-limit public proposal submissions. Only the Edge Function service role can call this.
create table if not exists app_private.application_rate_limits (
 fingerprint text primary key,
 window_started_at timestamptz not null,
 attempts integer not null default 0,
 updated_at timestamptz not null default now()
);
revoke all on app_private.application_rate_limits from public,anon,authenticated;
grant usage on schema app_private to service_role;

create or replace function app_private.consume_application_rate_limit(p_fingerprint text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare current_row app_private.application_rate_limits%rowtype;
begin
 insert into app_private.application_rate_limits(fingerprint,window_started_at,attempts)
 values(p_fingerprint,now(),1)
 on conflict(fingerprint) do update
 set attempts=case when app_private.application_rate_limits.window_started_at < now()-interval '1 hour' then 1 else app_private.application_rate_limits.attempts+1 end,
     window_started_at=case when app_private.application_rate_limits.window_started_at < now()-interval '1 hour' then now() else app_private.application_rate_limits.window_started_at end,
     updated_at=now()
 returning * into current_row;
 return current_row.attempts<=5;
end;
$$;
revoke all on function app_private.consume_application_rate_limit(text) from public,anon,authenticated;
grant execute on function app_private.consume_application_rate_limit(text) to service_role;

-- Public application inserts and client-side application review are disabled.
revoke insert on public.applications from anon,authenticated;
revoke update on public.applications from authenticated;
drop policy if exists applications_public_submit on public.applications;
drop policy if exists applications_leader_review on public.applications;
create policy applications_leader_review on public.applications for update to authenticated
 using((select app_private.is_leader())) with check((select app_private.is_leader()));

-- All account creation must be tied to a live, matching invitation.
create or replace function app_private.require_valid_invitation()
returns trigger language plpgsql security definer set search_path=''
as $$
declare invitation_id text;
begin
 invitation_id:=new.raw_user_meta_data->>'inner_circle_invitation_id';
 if invitation_id is null or not exists(
  select 1 from public.invitations i
  where i.id::text=invitation_id and lower(i.email)=lower(new.email)
   and i.status='pending' and i.expires_at>now()
 ) then
  raise exception 'Registration is invitation-only';
 end if;
 return new;
end;
$$;
revoke all on function app_private.require_valid_invitation() from public,anon,authenticated;
drop trigger if exists inner_circle_invitation_only on auth.users;
create trigger inner_circle_invitation_only before insert on auth.users
 for each row execute function app_private.require_valid_invitation();

create or replace function app_private.record_audit(
 p_actor uuid,p_action text,p_target_type text,p_target_id text,p_metadata jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path=''
as $$
begin
 insert into public.admin_audit_log(actor_id,action,target_type,target_id,metadata)
 values(p_actor,left(p_action,100),left(p_target_type,80),p_target_id,coalesce(p_metadata,'{}'::jsonb));
end;
$$;
revoke all on function app_private.record_audit(uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function app_private.record_audit(uuid,text,text,text,jsonb) to service_role;

create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists applications_reviewed_by_idx on public.applications(reviewed_by);
create index if not exists attachments_uploaded_by_idx on public.attachments(uploaded_by);
create index if not exists invitations_invited_by_idx on public.invitations(invited_by);
create index if not exists messages_sender_id_idx on public.messages(sender_id);

commit;
