create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check(char_length(display_name) between 1 and 80),
 codename text unique check(codename is null or char_length(codename) between 2 and 40),
 avatar_path text,
 bio text not null default '' check(char_length(bio)<=1200),
 personality text not null default '' check(char_length(personality)<=800),
 quote text not null default '' check(char_length(quote)<=240),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.memberships (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete restrict,
 role text not null default 'member' check(role in ('leader','member')),
 status text not null default 'active' check(status in ('active','inactive')),
 joined_at timestamptz not null default now(),
 deactivated_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check((status='active' and deactivated_at is null) or (status='inactive' and deactivated_at is not null))
);
create table public.applications (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check(char_length(full_name) between 2 and 120),
 email text not null check(email=lower(trim(email)) and char_length(email)<=254),
 reason text not null check(char_length(reason) between 20 and 2000),
 personality text not null check(char_length(personality) between 10 and 1200),
 contribution text not null check(char_length(contribution) between 10 and 1200),
 additional_notes text not null default '' check(char_length(additional_notes)<=2000),
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 check((status='pending' and reviewed_by is null and reviewed_at is null) or (status in ('accepted','rejected') and reviewed_by is not null and reviewed_at is not null))
);
create index applications_status_created_idx on public.applications(status,created_at desc);
create index applications_email_created_idx on public.applications(email,created_at desc);
create unique index applications_one_pending_per_email on public.applications(email) where status='pending';
create table public.invitations (
 id uuid primary key default gen_random_uuid(),
 email text not null check(email=lower(trim(email)) and char_length(email)<=254),
 invited_by uuid not null references auth.users(id) on delete restrict,
 application_id uuid unique references public.applications(id) on delete set null,
 auth_invitation_id text unique,
 status text not null default 'pending' check(status in ('pending','accepted','expired','revoked','delivery_failed')),
 expires_at timestamptz not null,
 created_at timestamptz not null default now(),
 accepted_at timestamptz,
 updated_at timestamptz not null default now()
);
create index invitations_email_status_idx on public.invitations(email,status);
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references auth.users(id) on delete restrict,
 content text not null check(char_length(trim(content)) between 1 and 4000),
 created_at timestamptz not null default now(), edited_at timestamptz, deleted_at timestamptz
);
create index messages_created_idx on public.messages(created_at desc,id desc);
create table public.attachments (
 id uuid primary key default gen_random_uuid(),
 uploaded_by uuid not null references auth.users(id) on delete restrict,
 message_id uuid references public.messages(id) on delete set null,
 storage_path text not null unique check(storage_path !~ '(^/|\.\.|//)'),
 file_name text not null check(char_length(file_name) between 1 and 255),
 mime_type text not null check(mime_type in ('image/png','image/jpeg','image/webp','application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
 size_bytes bigint not null check(size_bytes between 1 and 10485760),
 created_at timestamptz not null default now()
);
create index attachments_message_idx on public.attachments(message_id);
create table public.announcements (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(title) between 1 and 160),
 content text not null check(char_length(content) between 1 and 8000),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index announcements_created_idx on public.announcements(created_at desc);
create table public.admin_audit_log (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 action text not null check(char_length(action) between 1 and 100),
 target_type text not null check(char_length(target_type) between 1 and 80),
 target_id text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index admin_audit_created_idx on public.admin_audit_log(created_at desc);
create index admin_audit_actor_idx on public.admin_audit_log(actor_id,created_at desc);

create or replace function app_private.touch_updated_at()
returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end; $$;
create or replace function app_private.is_active_member()
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.status='active'); $$;
create or replace function app_private.is_leader()
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.status='active' and m.role='leader'); $$;
revoke all on function app_private.is_active_member() from public,anon;
revoke all on function app_private.is_leader() from public,anon;
grant execute on function app_private.is_active_member() to authenticated;
grant execute on function app_private.is_leader() to authenticated;
create trigger profiles_touch before update on public.profiles for each row execute function app_private.touch_updated_at();
create trigger memberships_touch before update on public.memberships for each row execute function app_private.touch_updated_at();
create trigger invitations_touch before update on public.invitations for each row execute function app_private.touch_updated_at();
create trigger announcements_touch before update on public.announcements for each row execute function app_private.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.applications enable row level security;
alter table public.invitations enable row level security;
alter table public.messages enable row level security;
alter table public.attachments enable row level security;
alter table public.announcements enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.profiles,public.memberships,public.applications,public.invitations,public.messages,public.attachments,public.announcements,public.admin_audit_log from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(display_name,codename,avatar_path,bio,personality,quote) on public.profiles to authenticated;
grant select on public.memberships to authenticated;
grant insert(full_name,email,reason,personality,contribution,additional_notes) on public.applications to anon,authenticated;
grant select,update(status,reviewed_by,reviewed_at) on public.applications to authenticated;
grant select on public.invitations to authenticated;
grant select,insert,update,delete on public.messages to authenticated;
grant select,insert on public.attachments to authenticated;
grant select,insert,update,delete on public.announcements to authenticated;
grant select on public.admin_audit_log to authenticated;

create policy profiles_active_read on public.profiles for select to authenticated using((select app_private.is_active_member()));
create policy profiles_own_update on public.profiles for update to authenticated using(id=(select auth.uid()) and (select app_private.is_active_member())) with check(id=(select auth.uid()) and (select app_private.is_active_member()));
create policy memberships_directory_read on public.memberships for select to authenticated using((select app_private.is_active_member()) and (status='active' or (select app_private.is_leader()) or user_id=(select auth.uid())));
create policy applications_public_submit on public.applications for insert to anon,authenticated with check(status='pending' and reviewed_by is null and reviewed_at is null);
create policy applications_leader_read on public.applications for select to authenticated using((select app_private.is_leader()));
create policy applications_leader_review on public.applications for update to authenticated using((select app_private.is_leader())) with check((select app_private.is_leader()));
create policy invitations_leader_read on public.invitations for select to authenticated using((select app_private.is_leader()));
create policy messages_active_read on public.messages for select to authenticated using((select app_private.is_active_member()));
create policy messages_active_insert on public.messages for insert to authenticated with check(sender_id=(select auth.uid()) and (select app_private.is_active_member()));
create policy messages_owner_leader_update on public.messages for update to authenticated using((select app_private.is_active_member()) and (sender_id=(select auth.uid()) or (select app_private.is_leader()))) with check((select app_private.is_active_member()) and (sender_id=(select auth.uid()) or (select app_private.is_leader())));
create policy messages_owner_leader_delete on public.messages for delete to authenticated using((select app_private.is_active_member()) and (sender_id=(select auth.uid()) or (select app_private.is_leader())));
create policy attachments_active_read on public.attachments for select to authenticated using((select app_private.is_active_member()));
create policy attachments_active_insert on public.attachments for insert to authenticated with check(uploaded_by=(select auth.uid()) and (select app_private.is_active_member()));
create policy announcements_active_read on public.announcements for select to authenticated using((select app_private.is_active_member()));
create policy announcements_leader_insert on public.announcements for insert to authenticated with check(created_by=(select auth.uid()) and (select app_private.is_leader()));
create policy announcements_leader_update on public.announcements for update to authenticated using((select app_private.is_leader())) with check((select app_private.is_leader()));
create policy announcements_leader_delete on public.announcements for delete to authenticated using((select app_private.is_leader()));
create policy audit_leader_read on public.admin_audit_log for select to authenticated using((select app_private.is_leader()));