-- Five Rouen Club V2: additive migration. Run once in a test database first.
-- Existing tables, users, balances, votes and tickets are not changed.
begin;
create table public.club_v2_content (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('news','notification','gallery','poll','shop','objective','badge','season','hall')),
 title text not null check(length(btrim(title)) between 1 and 120),
 body text not null default '' check(length(body)<=3000),
 payload jsonb not null default '{}' check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=10000),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.club_v2_profiles(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 bio text not null default '' check(length(bio)<=280),
 theme text not null default 'vert' check(theme in ('vert','argent','or'))
);
create table public.club_v2_activity(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 content_id uuid references public.club_v2_content(id) on delete restrict,
 action text not null check(action in ('poll','purchase','objective','xp','badge')),
 period text not null,
 choice integer check(choice between 0 and 7),
 xp integer not null default 0 check(xp between 0 and 1000),
 reason text not null default '' check(length(reason)<=120),
 created_at timestamptz not null default now(),
 unique(user_id,content_id,period),
 check((action='poll')=(choice is not null)),
 check((action in ('poll','purchase','badge') and xp=0) or (action in ('objective','xp') and xp>0)),
 check((action='xp')=(content_id is null))
);
create index club_v2_content_kind on public.club_v2_content(kind,active,created_at desc);
create index club_v2_activity_owner on public.club_v2_activity(user_id,created_at desc);
create index club_v2_activity_content on public.club_v2_activity(content_id,action);
alter table public.club_v2_content enable row level security;
alter table public.club_v2_profiles enable row level security;
alter table public.club_v2_activity enable row level security;
revoke all on public.club_v2_content,public.club_v2_profiles,public.club_v2_activity from public,anon,authenticated;
grant select on public.club_v2_content,public.club_v2_profiles,public.club_v2_activity to authenticated;
grant insert(kind,title,body,payload,active),update(title,body,payload,active) on public.club_v2_content to authenticated;
grant insert(user_id,bio,theme),update(user_id,bio,theme) on public.club_v2_profiles to authenticated;
create policy club_v2_content_read on public.club_v2_content for select to authenticated using ((select auth.uid()) is not null and (active or (select private.is_admin()) or exists(select 1 from public.club_v2_activity a where a.user_id=(select auth.uid()) and a.content_id=club_v2_content.id)));
create policy club_v2_content_create on public.club_v2_content for insert to authenticated with check ((select private.is_admin()));
create policy club_v2_content_update on public.club_v2_content for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy club_v2_profile_read on public.club_v2_profiles for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create policy club_v2_profile_insert on public.club_v2_profiles for insert to authenticated with check(user_id=(select auth.uid()));
create policy club_v2_profile_update on public.club_v2_profiles for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy club_v2_activity_read on public.club_v2_activity for select to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));

-- Validate configuration before publishing; freeze vote choices once used.
create function private.club_v2_validate_content() returns trigger
language plpgsql security definer set search_path='' as $$
declare v jsonb; n integer;
begin
 if tg_op='UPDATE' then
  if old.kind<>new.kind then raise exception 'Le type de publication est immuable.';end if;
  if old.payload is distinct from new.payload and old.kind='poll' and exists(select 1 from public.club_v2_activity where content_id=old.id) then raise exception 'Les choix d’un sondage avec votes ne peuvent plus être modifiés.';end if;
 end if;
 if new.kind='poll' then
  v:=new.payload->'options';
  if v is null or jsonb_typeof(v)<>'array' then raise exception 'Choix du sondage invalides.';end if;
  n:=jsonb_array_length(v);
  if n<2 or n>8 or exists(select 1 from jsonb_array_elements(v) e where jsonb_typeof(e)<>'string' or length(btrim(e#>>'{}')) not between 1 and 100) or (select count(distinct btrim(x)) from jsonb_array_elements_text(v) x)<>n then raise exception 'Il faut 2 à 8 choix uniques.';end if;
 elsif new.kind='shop' then
  if coalesce(new.payload->>'cost','') !~ '^[0-9]{1,6}$' or (new.payload->>'cost')::integer not between 1 and 100000 then raise exception 'Prix PC invalide.';end if;
 elsif new.kind='objective' then
  if coalesce(new.payload->>'xp','') !~ '^[0-9]{1,3}$' or (new.payload->>'xp')::integer not between 1 and 100 or coalesce(new.payload->>'rule','') not in ('checkin','reward','challenge') then raise exception 'Objectif invalide.';end if;
 elsif new.kind='gallery' then
  if coalesce(new.payload->>'path','') !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$' or coalesce(new.payload->>'mime','') not in ('image/jpeg','image/png','image/webp','video/mp4','video/webm') or not exists(select 1 from storage.objects where bucket_id='club-v2-gallery' and name=new.payload->>'path') then raise exception 'Média de galerie invalide.';end if;
 elsif new.kind='season' then
  if coalesce(new.payload->>'starts','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(new.payload->>'ends','') !~ '^\d{4}-\d{2}-\d{2}$' or (new.payload->>'starts')::date>(new.payload->>'ends')::date then raise exception 'Dates de saison invalides.';end if;
 end if;
 return new;
end;$$;
revoke all on function private.club_v2_validate_content() from public,anon,authenticated;
create trigger club_v2_validate_content before insert or update on public.club_v2_content for each row execute function private.club_v2_validate_content();

-- Ledger reference enforces one PC debit per purchase even on retries.
alter table public.club_class_points add column v2_purchase_id uuid references public.club_v2_activity(id) on delete no action deferrable initially deferred;
alter table public.club_class_points add constraint club_v2_purchase_ledger check(v2_purchase_id is null or (delta<0 and entry_id is null and bet_ticket_id is null));
create unique index club_v2_purchase_once on public.club_class_points(v2_purchase_id) where v2_purchase_id is not null;
-- Existing INSERT column grants do not grant clients access to this new reference.
create function private.club_v2_act(p_content uuid,p_action text,p_choice integer default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); c public.club_v2_content%rowtype; a uuid; p text:='once'; earned int:=0; cost int; balance bigint; day_start timestamptz; day_end timestamptz;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Connexion membre requise.';end if;
 select * into c from public.club_v2_content where id=p_content for update;
 if not found or not c.active then raise exception 'Publication indisponible.';end if;
 if p_action='poll' and c.kind='poll' then
  if p_choice is null or p_choice<0 or p_choice>=jsonb_array_length(c.payload->'options') then raise exception 'Choix invalide.';end if;
 elsif p_action='purchase' and c.kind='shop' then
  if p_choice is not null then raise exception 'Action invalide.';end if;
  cost:=(c.payload->>'cost')::int;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
  select coalesce(sum(delta),0) into balance from public.club_class_points where user_id=u;
  if balance<cost then raise exception 'Solde insuffisant.';end if;
 elsif p_action='objective' and c.kind='objective' then
  if p_choice is not null then raise exception 'Action invalide.';end if;
  p:=(now() at time zone 'Europe/Paris')::date::text;
  day_start:=((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris';
  day_end:=(((now() at time zone 'Europe/Paris')::date)+1)::timestamp at time zone 'Europe/Paris';
  if c.payload->>'rule'='reward' and not exists(select 1 from public.club_reward_claims where user_id=u and claimed_at>=day_start and claimed_at<day_end) then raise exception 'Collecte d’abord ta récompense du jour.';end if;
  if c.payload->>'rule'='challenge' and not exists(select 1 from public.club_challenge_entries where user_id=u and status='approved' and reviewed_at>=day_start and reviewed_at<day_end) then raise exception 'Aucun défi validé aujourd’hui.';end if;
  earned:=(c.payload->>'xp')::int;
 else raise exception 'Action non autorisée.';end if;
 insert into public.club_v2_activity(user_id,content_id,action,period,choice,xp) values(u,c.id,p_action,p,p_choice,earned) on conflict(user_id,content_id,period) do nothing returning id into a;
 if a is null then raise exception 'Action déjà effectuée.';end if;
 if p_action='purchase' then
  insert into public.club_class_points(user_id,delta,reason,actor_id,v2_purchase_id) values(u,-cost,'Boutique FIVE : '||c.title,u,a);
 end if;
 return a;
end;$$;
revoke all on function private.club_v2_act(uuid,text,integer) from public,anon,authenticated;
grant execute on function private.club_v2_act(uuid,text,integer) to authenticated;
create function public.club_v2_act(p_content uuid,p_action text,p_choice integer default null) returns uuid
language sql security invoker set search_path='' as $$select private.club_v2_act(p_content,p_action,p_choice)$$;
revoke all on function public.club_v2_act(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.club_v2_act(uuid,text,integer) to authenticated;

-- Aggregate votes only; no identifiers or vote history of other members returned.
create function private.club_v2_poll_totals() returns table(content_id uuid,choice integer,total bigint)
language sql stable security definer set search_path='' as $$
 select a.content_id,a.choice,count(*) from public.club_v2_activity a join public.club_v2_content c on c.id=a.content_id
 where auth.uid() is not null and a.action='poll' and c.active
 group by a.content_id,a.choice
$$;
revoke all on function private.club_v2_poll_totals() from public,anon,authenticated;
grant execute on function private.club_v2_poll_totals() to authenticated;
create function public.club_v2_poll_totals() returns table(content_id uuid,choice integer,total bigint)
language sql stable security invoker set search_path='' as $$select * from private.club_v2_poll_totals()$$;
revoke all on function public.club_v2_poll_totals() from public,anon,authenticated;
grant execute on function public.club_v2_poll_totals() to authenticated;

create function private.club_v2_grant(p_user uuid,p_badge uuid,p_xp integer,p_reason text,p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare a uuid;
begin
 if auth.uid() is null or not private.is_admin() then raise exception 'Admin requis.';end if;
 if p_request is null or not exists(select 1 from public.profiles where id=p_user) or coalesce(length(btrim(p_reason)),0) not between 1 and 120 then raise exception 'Attribution invalide.';end if;
 if p_badge is not null then
  if p_xp is distinct from 0 or not exists(select 1 from public.club_v2_content where id=p_badge and kind='badge' and active) then raise exception 'Badge invalide.';end if;
  insert into public.club_v2_activity(id,user_id,content_id,action,period,xp,reason) values(p_request,p_user,p_badge,'badge','once',0,btrim(p_reason)) on conflict do nothing returning id into a;
 else
  if p_xp is null or p_xp not between 1 and 1000 then raise exception 'XP invalides.';end if;
  insert into public.club_v2_activity(id,user_id,action,period,xp,reason) values(p_request,p_user,'xp','manual',p_xp,btrim(p_reason)) on conflict do nothing returning id into a;
 end if;
 if a is null then raise exception 'Attribution déjà effectuée.';end if;return a;
end;$$;
revoke all on function private.club_v2_grant(uuid,uuid,integer,text,uuid) from public,anon,authenticated;
grant execute on function private.club_v2_grant(uuid,uuid,integer,text,uuid) to authenticated;
create function public.club_v2_grant(p_user uuid,p_badge uuid,p_xp integer,p_reason text,p_request uuid) returns uuid
language sql security invoker set search_path='' as $$select private.club_v2_grant(p_user,p_badge,p_xp,p_reason,p_request)$$;
revoke all on function public.club_v2_grant(uuid,uuid,integer,text,uuid) from public,anon,authenticated;
grant execute on function public.club_v2_grant(uuid,uuid,integer,text,uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('club-v2-gallery','club-v2-gallery',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create policy club_v2_gallery_read on storage.objects for select to authenticated using(bucket_id='club-v2-gallery' and ((select private.is_admin()) or exists(select 1 from public.club_v2_content c where c.kind='gallery' and c.active and c.payload->>'path'=name)));
create policy club_v2_gallery_insert on storage.objects for insert to authenticated with check(bucket_id='club-v2-gallery' and (select private.is_admin()) and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy club_v2_gallery_delete on storage.objects for delete to authenticated using(bucket_id='club-v2-gallery' and (select private.is_admin()) and not exists(select 1 from public.club_v2_content c where c.kind='gallery' and c.payload->>'path'=name));
-- Date-bounded season table, based on actual published awards, never raw votes.
create function private.club_v2_season_stats(p_season uuid)
returns table(player_id uuid,display_name text,matches_played bigint,top_six bigint,awards_votes bigint)
language plpgsql stable security definer set search_path='' as $$
declare c public.club_v2_content%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Connexion membre requise.';end if;
 select * into c from public.club_v2_content where id=p_season and kind='season' and (active or private.is_admin());
 if not found then raise exception 'Saison indisponible.';end if;
 return query
 with selected as (
  select m.id from public.matches m where m.awards_status='published'
  and (m.starts_at at time zone 'Europe/Paris')::date between (c.payload->>'starts')::date and (c.payload->>'ends')::date
 ), ranked as (
  select r.player_id,r.display_name,r.vote_count,row_number() over(partition by s.id order by r.vote_count desc,r.display_name,r.player_id) as place
  from selected s cross join lateral public.get_match_awards_results(s.id) r
 )
 select r.player_id,r.display_name,count(*),count(*) filter(where r.place<=6 and r.vote_count>0),coalesce(sum(r.vote_count),0)::bigint
 from ranked r group by r.player_id,r.display_name
 order by count(*) filter(where r.place<=6 and r.vote_count>0) desc,coalesce(sum(r.vote_count),0) desc,r.display_name;
end;$$;
revoke all on function private.club_v2_season_stats(uuid) from public,anon,authenticated;
grant execute on function private.club_v2_season_stats(uuid) to authenticated;
create function public.club_v2_season_stats(p_season uuid)
returns table(player_id uuid,display_name text,matches_played bigint,top_six bigint,awards_votes bigint)
language sql stable security invoker set search_path='' as $$select * from private.club_v2_season_stats(p_season)$$;
revoke all on function public.club_v2_season_stats(uuid) from public,anon,authenticated;
grant execute on function public.club_v2_season_stats(uuid) to authenticated;

-- Starting daily objectives (admins may edit or archive them).
insert into public.club_v2_content(kind,title,body,payload) values
 ('objective','Passer au vestiaire','Valide ta présence quotidienne.',jsonb_build_object('xp',10,'rule','checkin')),
 ('objective','Collecter mes 5 PC','Récupère ta récompense gratuite puis valide cet objectif.',jsonb_build_object('xp',10,'rule','reward')),
 ('objective','Défi du club validé','Fais valider un défi par un administrateur aujourd’hui.',jsonb_build_object('xp',25,'rule','challenge'));
commit;
