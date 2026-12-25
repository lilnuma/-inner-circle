create or replace function app_private.handle_new_user()
returns trigger language plpgsql security definer set search_path='' as $$
declare chosen_name text;
begin
 chosen_name:=coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),nullif(trim(new.raw_user_meta_data->>'full_name'),''),split_part(coalesce(new.email,'member'),'@',1));
 insert into public.profiles(id,display_name) values(new.id,left(chosen_name,80)) on conflict(id) do nothing;
 return new;
end; $$;
revoke all on function app_private.handle_new_user() from public,anon,authenticated;
create trigger on_auth_user_created_inner_circle after insert on auth.users for each row execute function app_private.handle_new_user();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('inner-circle-private','inner-circle-private',false,10485760,array['image/png','image/jpeg','image/webp','application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy inner_circle_storage_member_read on storage.objects for select to authenticated using(bucket_id='inner-circle-private' and (select app_private.is_active_member()));
create policy inner_circle_storage_member_upload on storage.objects for insert to authenticated with check(bucket_id='inner-circle-private' and (select app_private.is_active_member()) and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy inner_circle_storage_owner_leader_update on storage.objects for update to authenticated using(bucket_id='inner-circle-private' and (select app_private.is_active_member()) and ((storage.foldername(name))[1]=(select auth.uid())::text or (select app_private.is_leader()))) with check(bucket_id='inner-circle-private' and (select app_private.is_active_member()) and ((storage.foldername(name))[1]=(select auth.uid())::text or (select app_private.is_leader())));
create policy inner_circle_storage_owner_leader_delete on storage.objects for delete to authenticated using(bucket_id='inner-circle-private' and (select app_private.is_active_member()) and ((storage.foldername(name))[1]=(select auth.uid())::text or (select app_private.is_leader())));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then alter publication supabase_realtime add table public.messages; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='announcements') then alter publication supabase_realtime add table public.announcements; end if;
end $$;