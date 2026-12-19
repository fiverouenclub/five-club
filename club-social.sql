-- Additive community expansion. Existing challenge entries, PC and profiles remain intact.
begin;
alter table public.club_v2_profiles add column avatar_path text;
grant select(avatar_path),insert(avatar_path),update(avatar_path) on public.club_v2_profiles to authenticated;
alter table public.club_v2_profiles add constraint member_avatar_path_valid check(avatar_path is null or avatar_path ~ ('^'||user_id::text||'/[0-9a-f-]{36}$'));

create function private.club_member_exists() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.profiles where id=auth.uid())
$$;
revoke all on function private.club_member_exists() from public,anon,authenticated;
grant execute on function private.club_member_exists() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('club-member-avatars','club-member-avatars',false,3145728,array['image/jpeg','image/png','image/webp']);
create function private.club_member_avatar_visible(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select private.club_member_exists() and exists(select 1 from public.club_v2_profiles where avatar_path=p_path)
$$;
revoke all on function private.club_member_avatar_visible(text) from public,anon,authenticated;
grant execute on function private.club_member_avatar_visible(text) to authenticated;
create policy club_member_avatar_read on storage.objects for select to authenticated using(bucket_id='club-member-avatars' and (select private.club_member_exists()) and ((storage.foldername(name))[1]=(select auth.uid())::text or (select private.is_admin()) or private.club_member_avatar_visible(name)));
create policy club_member_avatar_upload on storage.objects for insert to authenticated with check(bucket_id='club-member-avatars' and (select private.club_member_exists()) and name ~ ('^'||(select auth.uid())::text||'/[0-9a-f-]{36}$'));
create policy club_member_avatar_delete on storage.objects for delete to authenticated using(bucket_id='club-member-avatars' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select private.is_admin())) and not private.club_member_avatar_visible(name));

-- Validate ownership and existence before referencing a private storage object.
create function private.club_member_check_avatar() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.avatar_path is not null and not exists(select 1 from storage.objects where bucket_id='club-member-avatars' and name=new.avatar_path) then raise exception 'Photo introuvable.'; end if;
 return new;
end;$$;
revoke all on function private.club_member_check_avatar() from public,anon,authenticated;
create trigger club_member_check_avatar before insert or update of avatar_path on public.club_v2_profiles for each row execute function private.club_member_check_avatar();

create table public.club_member_wall(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index club_member_wall_owner on public.club_member_wall(user_id,created_at desc);
alter table public.club_member_wall enable row level security;
revoke all on public.club_member_wall from public,anon,authenticated;
grant select,delete on public.club_member_wall to authenticated;
grant insert(body),update(body) on public.club_member_wall to authenticated;
create policy club_wall_read on public.club_member_wall for select to authenticated using((select private.club_member_exists()));
create policy club_wall_insert on public.club_member_wall for insert to authenticated with check(user_id=(select auth.uid()) and (select private.club_member_exists()));
create policy club_wall_edit on public.club_member_wall for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy club_wall_delete on public.club_member_wall for delete to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));

-- All new uploads must acknowledge sharing. Existing entries are private until the owner opts in.
alter table public.club_challenge_entries add column share_with_club boolean not null default false;
grant select(share_with_club),insert(share_with_club) on public.club_challenge_entries to authenticated;
create function private.club_member_proof_visible(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select private.club_member_exists() and exists(select 1 from public.club_challenge_entries e join public.club_challenges c on c.id=e.challenge_id where e.media_path=p_path and e.share_with_club and e.status='approved' and e.media_deleted_at is null and not c.archived)
$$;
revoke all on function private.club_member_proof_visible(text) from public,anon,authenticated;
grant execute on function private.club_member_proof_visible(text) to authenticated;
create policy club_proof_shared_read on storage.objects for select to authenticated using(bucket_id='club-challenge-proofs' and private.club_member_proof_visible(name));
-- Do not broaden entry RLS; expose a deliberately narrow projection, no reasons, points or pending entries.
create function private.club_shared_challenges(p_user uuid default null,p_challenge uuid default null)
returns table(entry_id uuid,user_id uuid,challenge_id uuid,title text,display_name text,media_path text,mime_type text,reviewed_at timestamptz)
language sql stable security definer set search_path='' as $$
 select e.id,e.user_id,e.challenge_id,c.title,p.display_name,e.media_path,e.mime_type,e.reviewed_at
 from public.club_challenge_entries e join public.club_challenges c on c.id=e.challenge_id join public.profiles p on p.id=e.user_id
 where private.club_member_exists() and e.share_with_club and e.status='approved' and e.media_deleted_at is null and not c.archived
 and (p_user is null or e.user_id=p_user) and (p_challenge is null or e.challenge_id=p_challenge)
 order by e.reviewed_at desc,e.id
$$;
revoke all on function private.club_shared_challenges(uuid,uuid) from public,anon,authenticated;
grant execute on function private.club_shared_challenges(uuid,uuid) to authenticated;
create function public.club_shared_challenges(p_user uuid default null,p_challenge uuid default null)
returns table(entry_id uuid,user_id uuid,challenge_id uuid,title text,display_name text,media_path text,mime_type text,reviewed_at timestamptz)
language sql stable security invoker set search_path='' as $$select * from private.club_shared_challenges(p_user,p_challenge)$$;
revoke all on function public.club_shared_challenges(uuid,uuid) from public,anon,authenticated;
grant execute on function public.club_shared_challenges(uuid,uuid) to authenticated;

create function private.club_set_proof_sharing(p_entry uuid,p_share boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.club_member_exists() or p_share is null then raise exception 'Connexion requise.';end if;
 update public.club_challenge_entries set share_with_club=p_share where id=p_entry and user_id=auth.uid() and media_deleted_at is null;
 if not found then raise exception 'Participation introuvable ou non autorisée.';end if;
end;$$;
revoke all on function private.club_set_proof_sharing(uuid,boolean) from public,anon,authenticated;
grant execute on function private.club_set_proof_sharing(uuid,boolean) to authenticated;
create function public.club_set_proof_sharing(p_entry uuid,p_share boolean) returns void language sql security invoker set search_path='' as $$select private.club_set_proof_sharing(p_entry,p_share)$$;
revoke all on function public.club_set_proof_sharing(uuid,boolean) from public,anon,authenticated;
grant execute on function public.club_set_proof_sharing(uuid,boolean) to authenticated;

-- Public-to-members profile projections. Never return private balances, individual votes or tickets.
create function private.club_member_xp(p_user uuid) returns bigint language sql stable security definer set search_path='' as $$
 select coalesce((select sum(a.xp) from public.club_v2_activity a where a.user_id=p_user),0)+50*(select count(*) from public.club_challenge_entries e where e.user_id=p_user and e.status='approved')
$$;
revoke all on function private.club_member_xp(uuid) from public,anon,authenticated;
create function private.club_member_directory()
returns table(user_id uuid,display_name text,bio text,avatar_path text,xp bigint,level bigint,badges bigint,validated bigint)
language sql stable security definer set search_path='' as $$
 with acts as (select a.user_id,sum(a.xp)::bigint as x,count(*) filter(where a.action='badge') as b from public.club_v2_activity a group by a.user_id),
 entries as (select e.user_id,count(*) as v from public.club_challenge_entries e where e.status='approved' group by e.user_id)
 select p.id,p.display_name,coalesce(vp.bio,''),vp.avatar_path,coalesce(a.x,0)+50*coalesce(e.v,0),1+(coalesce(a.x,0)+50*coalesce(e.v,0))/100,coalesce(a.b,0),coalesce(e.v,0)
 from public.profiles p left join public.club_v2_profiles vp on vp.user_id=p.id left join acts a on a.user_id=p.id left join entries e on e.user_id=p.id
 where private.club_member_exists() order by p.display_name,p.id
$$;
revoke all on function private.club_member_directory() from public,anon,authenticated;
grant execute on function private.club_member_directory() to authenticated;
create function public.club_member_directory()
returns table(user_id uuid,display_name text,bio text,avatar_path text,xp bigint,level bigint,badges bigint,validated bigint)
language sql stable security invoker set search_path='' as $$select * from private.club_member_directory()$$;
revoke all on function public.club_member_directory() from public,anon,authenticated;
grant execute on function public.club_member_directory() to authenticated;
create function private.club_member_badges(p_user uuid) returns table(badge_id uuid,title text,description text,earned_at timestamptz)
language sql stable security definer set search_path='' as $$
 select c.id,c.title,c.body,a.created_at from public.club_v2_activity a join public.club_v2_content c on c.id=a.content_id where private.club_member_exists() and a.user_id=p_user and a.action='badge' and c.kind='badge'
 order by a.created_at desc,a.id
$$;
revoke all on function private.club_member_badges(uuid) from public,anon,authenticated;
grant execute on function private.club_member_badges(uuid) to authenticated;
create function public.club_member_badges(p_user uuid) returns table(badge_id uuid,title text,description text,earned_at timestamptz)
language sql stable security invoker set search_path='' as $$select * from private.club_member_badges(p_user)$$;
revoke all on function public.club_member_badges(uuid) from public,anon,authenticated;
grant execute on function public.club_member_badges(uuid) to authenticated;

-- Persistent private inbox; trusted transaction triggers, no client insert.
create table public.club_member_notifications(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('pc','xp','badge','level','challenge')),
 title text not null check(length(title) between 1 and 200),
 body text not null default '' check(length(body)<=1000),
 source_key text not null,created_at timestamptz not null default now(),read_at timestamptz,
 unique(user_id,source_key)
);
create index club_member_notifications_user on public.club_member_notifications(user_id,created_at desc);
create index club_member_notifications_unread on public.club_member_notifications(user_id) where read_at is null;
alter table public.club_member_notifications enable row level security;
revoke all on public.club_member_notifications from public,anon,authenticated;
grant select on public.club_member_notifications to authenticated;
grant update(read_at) on public.club_member_notifications to authenticated;
create policy club_member_notification_read on public.club_member_notifications for select to authenticated using(user_id=(select auth.uid()));
create policy club_member_notification_update on public.club_member_notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function private.club_member_notify(p_user uuid,p_kind text,p_title text,p_body text,p_source text) returns void
language sql security definer set search_path='' as $$
 insert into public.club_member_notifications(user_id,kind,title,body,source_key) values(p_user,p_kind,left(p_title,200),left(coalesce(p_body,''),1000),p_source) on conflict(user_id,source_key) do nothing
$$;
revoke all on function private.club_member_notify(uuid,text,text,text,text) from public,anon,authenticated;
create function private.club_member_notify_milestone(p_user uuid,p_gain int) returns void
language plpgsql security definer set search_path='' as $$
declare after_xp bigint; old_level bigint; new_level bigint; m bigint;
begin
 if p_gain<=0 then return;end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text,51734));
 after_xp:=private.club_member_xp(p_user);
 old_level:=1+greatest(0,after_xp-p_gain)/100;new_level:=1+after_xp/100;
 for m in select generate_series((old_level/5+1)*5,new_level,5) loop
 perform private.club_member_notify(p_user,'level','Badge de niveau '||m||' débloqué !','Ton emblème évolutif est maintenant visible dans le club.','level:'||m);
 end loop;
end;$$;
revoke all on function private.club_member_notify_milestone(uuid,integer) from public,anon,authenticated;

create function private.club_member_on_points() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.delta>0 then perform private.club_member_notify(new.user_id,'pc','+'||new.delta||' PC',new.reason,'points:'||new.id);end if;
 return new;
end;$$;
revoke all on function private.club_member_on_points() from public,anon,authenticated;
create trigger club_member_on_points after insert on public.club_class_points for each row execute function private.club_member_on_points();

create function private.club_member_on_activity() returns trigger language plpgsql security definer set search_path='' as $$
declare label text;
begin
 select title into label from public.club_v2_content where id=new.content_id;
 if new.action='badge' then perform private.club_member_notify(new.user_id,'badge','Nouveau badge : '||coalesce(label,'Récompense'),new.reason,'activity:'||new.id);
 elsif new.xp>0 then
 perform private.club_member_notify(new.user_id,'xp','+'||new.xp||' XP',coalesce(label,nullif(new.reason,''),'Progression'),'activity:'||new.id);
 perform private.club_member_notify_milestone(new.user_id,new.xp);
 end if;
 return new;
end;$$;
revoke all on function private.club_member_on_activity() from public,anon,authenticated;
create trigger club_member_on_activity after insert on public.club_v2_activity for each row execute function private.club_member_on_activity();

create function private.club_member_on_review() returns trigger language plpgsql security definer set search_path='' as $$
declare label text;
begin
 if old.status='pending' and new.status='approved' then
 select title into label from public.club_challenges where id=new.challenge_id;
 perform private.club_member_notify(new.user_id,'xp','Défi validé : +50 XP',label,'challenge:'||new.id);
 perform private.club_member_notify_milestone(new.user_id,50);
 elsif old.status='pending' and new.status='rejected' then
 select title into label from public.club_challenges where id=new.challenge_id;
 perform private.club_member_notify(new.user_id,'challenge','Défi non validé',label,'challenge:'||new.id);
 end if;
 return new;
end;$$;
revoke all on function private.club_member_on_review() from public,anon,authenticated;
create trigger club_member_on_review after update of status on public.club_challenge_entries for each row execute function private.club_member_on_review();
commit;
