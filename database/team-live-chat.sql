begin;
alter table public.team_comments add column voice_path text;
alter table public.team_comments add column voice_duration smallint;
alter table public.team_comments add constraint team_comments_voice_valid check (
  (voice_path is null and voice_duration is null)
  or (voice_path is not null and split_part(voice_path,'/',1)=author_id::text
      and voice_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webm|ogg|mp4|m4a|mp3|wav|aac)$'
      and (voice_duration is null or voice_duration between 1 and 60))
);
create unique index team_comments_voice_path_unique on public.team_comments(voice_path) where voice_path is not null;
create index team_comments_chat_created_idx on public.team_comments(created_at desc,id desc);
-- No client may update the author, timestamp, or audio attachment of a message.
revoke update on public.team_comments from authenticated;
grant update(body) on public.team_comments to authenticated;
grant select,insert,delete on public.team_comments to authenticated;
revoke all on public.team_comments from anon;
create function private.chat_author_is_admin(p_author uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (select 1 from private.admin_users a where a.user_id=p_author)
$$;
revoke all on function private.chat_author_is_admin(uuid) from public,anon;
grant execute on function private.chat_author_is_admin(uuid) to authenticated;
create view public.team_chat_messages with(security_invoker=true) as
select c.id,c.author_id,c.body,c.created_at,c.updated_at,c.voice_path,c.voice_duration,
       coalesce(nullif(p.username,''),nullif(p.display_name,''),'Joueur') as author_name,
       private.chat_author_is_admin(c.author_id) as author_is_admin
from public.team_comments c join public.profiles p on p.id=c.author_id;
revoke all on public.team_chat_messages from public,anon,authenticated;
grant select on public.team_chat_messages to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('club-chat-audio','club-chat-audio',false,3145728,array['audio/webm','audio/ogg','audio/mp4','audio/m4a','audio/x-m4a','audio/mpeg','audio/wav','audio/x-wav','audio/aac']);
create policy "Club chat audio upload own folder" on storage.objects for insert to authenticated
with check (bucket_id='club-chat-audio' and (storage.foldername(name))[1]=(select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webm|ogg|mp4|m4a|mp3|wav|aac)$');
create policy "Club chat audio read published or own" on storage.objects for select to authenticated
using (bucket_id='club-chat-audio' and ((storage.foldername(name))[1]=(select auth.uid())::text
  or (select private.is_admin()) or exists(select 1 from public.team_comments c where c.voice_path=name)));
create policy "Club chat audio delete own or admin" on storage.objects for delete to authenticated
using (bucket_id='club-chat-audio' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select private.is_admin())));
commit;