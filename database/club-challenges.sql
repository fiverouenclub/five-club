create table public.club_challenges (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 120),
 description text not null check(length(btrim(description)) between 1 and 3000),
 reward integer not null check(reward between 0 and 100000),
 media_kind text not null default 'either' check(media_kind in ('either','video','image')),
 deadline timestamptz,
 archived boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.club_challenge_entries (
 id uuid primary key default gen_random_uuid(),
 challenge_id uuid not null references public.club_challenges(id) on delete restrict,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 media_path text not null unique,
 mime_type text not null check(mime_type in ('video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp')),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 awarded integer not null default 0 check(awarded between -100000 and 100000),
 reason text not null default '' check(length(reason)<=1000),
 reviewed_at timestamptz,
 media_deleted_at timestamptz,
 created_at timestamptz not null default now(),
 unique(challenge_id,user_id),
 check(media_path=user_id::text||'/'||challenge_id::text||'/proof'),
 check((status='pending' and reviewed_at is null and awarded=0) or (status<>'pending' and reviewed_at is not null))
);
create index club_entries_user_idx on public.club_challenge_entries(user_id);
create table public.club_class_points (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 entry_id uuid unique references public.club_challenge_entries(id) on delete restrict,
 delta integer not null check(delta between -100000 and 100000 and delta<>0),
 reason text not null check(length(btrim(reason)) between 1 and 1000),
 actor_id uuid default auth.uid() references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index club_class_points_user_idx on public.club_class_points(user_id,created_at desc);
alter table public.club_challenges enable row level security;
alter table public.club_challenge_entries enable row level security;
alter table public.club_class_points enable row level security;
revoke all on public.club_challenges,public.club_challenge_entries,public.club_class_points from public,anon,authenticated;
grant select on public.club_challenges,public.club_challenge_entries,public.club_class_points to authenticated;
grant insert(title,description,reward,media_kind,deadline),update(title,description,reward,media_kind,deadline,archived) on public.club_challenges to authenticated;
grant insert(challenge_id,media_path,mime_type),update(status,awarded,reason,reviewed_at,media_deleted_at) on public.club_challenge_entries to authenticated;
grant insert(user_id,entry_id,delta,reason) on public.club_class_points to authenticated;
create policy club_challenges_read on public.club_challenges for select to authenticated using (not archived or (select private.is_admin()) or exists(select 1 from public.club_challenge_entries e where e.challenge_id=club_challenges.id and e.user_id=(select auth.uid())));
create policy club_challenges_create on public.club_challenges for insert to authenticated with check ((select private.is_admin()));
create policy club_challenges_edit on public.club_challenges for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy club_entries_read on public.club_challenge_entries for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy club_entries_admin_update on public.club_challenge_entries for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy club_points_read on public.club_class_points for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy club_points_admin_insert on public.club_class_points for insert to authenticated with check ((select private.is_admin()) and actor_id=(select auth.uid()) and (entry_id is null or exists(select 1 from public.club_challenge_entries e where e.id=entry_id and e.user_id=club_class_points.user_id and e.status<>'pending' and e.awarded=club_class_points.delta)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('club-challenge-proofs','club-challenge-proofs',false,52428800,array['video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp']);
create policy club_proof_read on storage.objects for select to authenticated using(bucket_id='club-challenge-proofs' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select private.is_admin())));
create policy club_proof_upload on storage.objects for insert to authenticated with check (
 bucket_id='club-challenge-proofs' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.club_challenges c where name=(select auth.uid())::text||'/'||c.id::text||'/proof' and not c.archived and (c.deadline is null or c.deadline>now())
 and not exists(select 1 from public.club_challenge_entries e where e.challenge_id=c.id and e.user_id=(select auth.uid()))));
create policy club_proof_delete on storage.objects for delete to authenticated using(bucket_id='club-challenge-proofs' and ((select private.is_admin()) or ((storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.club_challenge_entries e where e.media_path=name))));
create policy club_entries_submit on public.club_challenge_entries for insert to authenticated with check (
 user_id=(select auth.uid()) and status='pending' and awarded=0 and reviewed_at is null and media_deleted_at is null and reason=''
 and exists(select 1 from public.club_challenges c where c.id=challenge_id and not c.archived and (c.deadline is null or c.deadline>now()) and (c.media_kind='either' or split_part(mime_type,'/',1)=c.media_kind))
 and exists(select 1 from storage.objects o where o.bucket_id='club-challenge-proofs' and o.name=media_path and o.metadata->>'mimetype'=mime_type and case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::numeric between 1 and case when mime_type like 'image/%' then 10485760 else 52428800 end else false end)
);
create function public.club_review_challenge(p_entry uuid,p_approved boolean,p_points integer,p_reason text default '') returns void
language plpgsql security invoker set search_path='' as $$
declare e public.club_challenge_entries%rowtype;
begin
 if auth.uid() is null or not public.current_user_is_admin() then raise exception 'Action réservée aux administrateurs.'; end if;
 if p_approved is null or p_points is null or p_points not between -100000 and 100000 then raise exception 'Points invalides.'; end if;
 select * into e from public.club_challenge_entries where id=p_entry for update;
 if not found or e.status<>'pending' then raise exception 'Participation déjà traitée ou introuvable.'; end if;
 if p_approved and (e.media_deleted_at is not null or not exists(select 1 from storage.objects o where o.bucket_id='club-challenge-proofs' and o.name=e.media_path)) then raise exception 'Preuve introuvable.'; end if;
 update public.club_challenge_entries set status=case when p_approved then 'approved' else 'rejected' end, awarded=p_points,reason=coalesce(p_reason,''),reviewed_at=now() where id=p_entry;
 if p_points<>0 then
 insert into public.club_class_points(user_id,entry_id,delta,reason) values(e.user_id,e.id,p_points,case when length(btrim(coalesce(p_reason,'')))>0 then p_reason else case when p_approved then 'Défi validé' else 'Défi refusé' end end);
 end if;
end;$$;
revoke all on function public.club_review_challenge(uuid,boolean,integer,text) from public,anon,authenticated;
grant execute on function public.club_review_challenge(uuid,boolean,integer,text) to authenticated;

alter policy club_challenges_read on public.club_challenges using ((select auth.uid()) is not null);
