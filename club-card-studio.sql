-- FIVE CARD STUDIO — additive; legacy cards remain untouched.
begin;
create function public.club_card_ratings(p_base integer[],p_details integer[],p_bonus integer)
returns integer[] language plpgsql immutable set search_path='' as $$
declare result integer[]:='{}'; i int; j int; v int;
begin
 if p_base is null or array_ndims(p_base)<>1 or array_lower(p_base,1)<>1 or cardinality(p_base)<>6 or exists(select 1 from unnest(p_base) x where x is null or x<0 or x>99) or p_bonus is null or p_bonus not between 0 and 10 then raise exception 'Notes invalides';end if;
 if p_details is not null and (array_ndims(p_details)<>1 or array_lower(p_details,1)<>1 or cardinality(p_details)<>18 or exists(select 1 from unnest(p_details) x where x is null or x<0 or x>99)) then raise exception 'Sous-notes invalides';end if;
 for i in 1..6 loop
  j:=(i-1)*3+1;
  v:=case when p_details is null then p_base[i] else (p_details[j]*40+p_details[j+1]*35+p_details[j+2]*25+50)/100 end;
  result:=array_append(result,least(99,v+p_bonus));
 end loop;
 return result;
end $$;
create function public.club_card_gen(p_position text,p_base integer[],p_details integer[],p_bonus integer)
returns integer language plpgsql immutable set search_path='' as $$
declare w integer[]; r integer[]; total int:=0; i int;
begin
 w:=case p_position
 when 'BU' then array[20,30,10,22,3,15] when 'AG' then array[27,19,15,28,2,9] when 'AD' then array[27,19,15,28,2,9]
 when 'MOC' then array[12,19,27,30,3,9] when 'MC' then array[10,13,31,24,10,12] when 'MDC' then array[8,5,24,13,29,21]
 when 'DC' then array[12,3,12,8,40,25] when 'DG' then array[23,4,19,14,26,14] when 'DD' then array[23,4,19,14,26,14] when 'GB' then array[25,25,15,20,5,10]
 else null end;
 if w is null then raise exception 'Poste invalide';end if;
 r:=public.club_card_ratings(p_base,p_details,p_bonus);
 for i in 1..6 loop total:=total+w[i]*r[i];end loop;
 return (total+50)/100;
end $$;
revoke all on function public.club_card_ratings(integer[],integer[],integer),public.club_card_gen(text,integer[],integer[],integer) from public,anon;
grant execute on function public.club_card_ratings(integer[],integer[],integer),public.club_card_gen(text,integer[],integer[],integer) to authenticated;

create table public.club_card_editions(
 id uuid primary key default gen_random_uuid(), player_id uuid references public.players(id) on delete set null,
 member_id uuid references public.profiles(id) on delete set null, player_name text not null check(length(player_name) between 1 and 80),
 collection text not null check(length(collection) between 1 and 60), preset text not null check(preset in ('standard','month','top','evolution','form','watch','legend','keeper','finisher','maestro','team','revelation','rock','birthday','mystery','founder','custom')),
 position text not null check(position in ('BU','AG','AD','MOC','MC','MDC','DC','DG','DD','GB')),
 base_stats integer[] not null, detail_stats integer[], bonus integer not null default 0 check(bonus between 0 and 10),
 ratings integer[] generated always as (public.club_card_ratings(base_stats,detail_stats,bonus)) stored,
 overall integer generated always as (public.club_card_gen(position,base_stats,detail_stats,bonus)) stored,
 primary_color text not null check(primary_color~'^#[0-9A-Fa-f]{6}$'), secondary_color text not null check(secondary_color~'^#[0-9A-Fa-f]{6}$'),
 effect text not null default 'glow' check(effect in ('glow','prism','flame','cosmic','steel','clean')),
 shape text not null default 'angular' check(shape in ('angular','shield','rounded')),
 photo_path text check(photo_path is null or photo_path~'^[0-9a-f-]{36}/[0-9a-f-]{36}$'),
 background_path text check(background_path is null or background_path~'^[0-9a-f-]{36}/[0-9a-f-]{36}$'),
 photo_x integer not null default 50 check(photo_x between 0 and 100),photo_y integer not null default 50 check(photo_y between 0 and 100),
 photo_zoom integer not null default 100 check(photo_zoom between 70 and 200),
 supersedes uuid references public.club_card_editions(id) on delete set null,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 published_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(status<>'published' or published_at is not null)
);
create index club_card_editions_player on public.club_card_editions(player_id,published_at desc);
create index club_card_editions_member on public.club_card_editions(member_id,published_at desc);
create index club_card_editions_published on public.club_card_editions(published_at desc) where status='published';
alter table public.club_card_editions enable row level security;
revoke all on public.club_card_editions from public,anon,authenticated;
grant select,insert,update,delete on public.club_card_editions to authenticated;
create policy club_cards_read on public.club_card_editions for select to authenticated using((select public.current_user_is_admin()) or ((select private.club_member_exists()) and status='published' and published_at<=now()));
-- Member-mode collection always uses server time, even for an actual admin.
create function public.club_card_collection() returns setof public.club_card_editions language sql stable security invoker set search_path='' as $$
 select * from public.club_card_editions where private.club_member_exists() and status='published' and published_at<=now()
$$;
revoke all on function public.club_card_collection() from public,anon;
grant execute on function public.club_card_collection() to authenticated;
create policy club_cards_insert on public.club_card_editions for insert to authenticated with check((select public.current_user_is_admin()));
create policy club_cards_update on public.club_card_editions for update to authenticated using((select public.current_user_is_admin())) with check((select public.current_user_is_admin()));
create policy club_cards_delete_draft on public.club_card_editions for delete to authenticated using((select public.current_user_is_admin()) and published_at is null);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('club-card-studio','club-card-studio',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy club_card_media_select on storage.objects for select to authenticated using(bucket_id='club-card-studio' and ((select public.current_user_is_admin()) or exists(select 1 from public.club_card_editions c where c.status='published' and c.published_at<=now() and (c.photo_path=name or c.background_path=name))));
create policy club_card_media_insert on storage.objects for insert to authenticated with check(bucket_id='club-card-studio' and (select public.current_user_is_admin()) and name~('^'||(select auth.uid())::text||'/[0-9a-f-]{36}$'));
create policy club_card_media_remove_unused on storage.objects for delete to authenticated using(bucket_id='club-card-studio' and (select public.current_user_is_admin()) and not exists(select 1 from public.club_card_editions c where c.photo_path=name or c.background_path=name));

create function private.club_card_set_snapshot() returns trigger language plpgsql security definer set search_path='' as $$
declare p record;
begin
 if tg_op='UPDATE' and old.published_at is not null then
  -- Issued and scheduled editions are immutable except archive/publication timing.
  -- FK cascades can null a deleted player/member or parent without losing history.
  if (to_jsonb(new)-array['status','published_at','updated_at','ratings','overall','player_id','member_id','supersedes']) <> (to_jsonb(old)-array['status','published_at','updated_at','ratings','overall','player_id','member_id','supersedes'])
   or (new.player_id is distinct from old.player_id and new.player_id is not null)
   or (new.member_id is distinct from old.member_id and new.member_id is not null)
   or (new.supersedes is distinct from old.supersedes and new.supersedes is not null)
   or new.published_at is null then raise exception 'Edition publiée : crée une nouvelle version.';end if;
  new.updated_at:=now();return new;
 end if;
 if tg_op='UPDATE' and new.player_id is null and old.player_id is not null then new.status:='archived';new.updated_at:=now();return new;end if;
 if new.player_id is null then raise exception 'Joueur requis';end if;
 select display_name,account_id into p from public.players where id=new.player_id;
 if not found then raise exception 'Joueur introuvable';end if;
 new.player_name:=left(p.display_name,80);
 if tg_op='INSERT' or new.player_id is distinct from old.player_id then new.member_id:=p.account_id;end if;
 if new.photo_path is not null and not exists(select 1 from storage.objects where bucket_id='club-card-studio' and name=new.photo_path) then raise exception 'Portrait introuvable';end if;
 if new.background_path is not null and not exists(select 1 from storage.objects where bucket_id='club-card-studio' and name=new.background_path) then raise exception 'Fond introuvable';end if;
 if tg_op='INSERT' then new.created_at:=now();end if;
 new.updated_at:=now();return new;
end $$;
revoke all on function private.club_card_set_snapshot() from public,anon,authenticated;
create trigger club_card_snapshot before insert or update on public.club_card_editions for each row execute function private.club_card_set_snapshot();

create table public.club_card_favorites(user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade, card_id uuid not null references public.club_card_editions(id) on delete cascade);
alter table public.club_card_favorites enable row level security;
revoke all on public.club_card_favorites from public,anon,authenticated;
grant select,insert,update,delete on public.club_card_favorites to authenticated;
create policy club_card_favorite_select on public.club_card_favorites for select to authenticated using(user_id=(select auth.uid()) or ((select private.club_member_exists()) and exists(select 1 from public.club_card_editions c where c.id=card_id and c.status='published' and c.published_at<=now())));
create policy club_card_favorite_insert on public.club_card_favorites for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.club_card_editions c left join public.players p on p.id=c.player_id where c.id=card_id and c.status='published' and c.published_at<=now() and coalesce(p.account_id,c.member_id)=(select auth.uid())));
create policy club_card_favorite_update on public.club_card_favorites for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.club_card_editions c left join public.players p on p.id=c.player_id where c.id=card_id and c.status='published' and c.published_at<=now() and coalesce(p.account_id,c.member_id)=(select auth.uid())));
create policy club_card_favorite_delete on public.club_card_favorites for delete to authenticated using(user_id=(select auth.uid()));

create table public.club_card_templates(
 id uuid primary key default gen_random_uuid(),name text not null unique check(length(name) between 1 and 60),
 primary_color text not null check(primary_color~'^#[0-9A-Fa-f]{6}$'),secondary_color text not null check(secondary_color~'^#[0-9A-Fa-f]{6}$'),
 effect text not null check(effect in ('glow','prism','flame','cosmic','steel','clean')),
 shape text not null check(shape in ('angular','shield','rounded')),created_at timestamptz not null default now()
);
alter table public.club_card_templates enable row level security;
revoke all on public.club_card_templates from public,anon,authenticated;
grant select,insert,update,delete on public.club_card_templates to authenticated;
create policy club_card_template_admin on public.club_card_templates for all to authenticated using((select public.current_user_is_admin())) with check((select public.current_user_is_admin()));

-- New card notifications are unique even when archived/re-published. Future editions
-- become visible on time without cron; notification is materialized by the recipient's login/poll.
alter table public.club_member_notifications drop constraint club_member_notifications_kind_check;
alter table public.club_member_notifications add constraint club_member_notifications_kind_check check(kind in ('pc','xp','badge','level','challenge','card'));
create function private.club_card_notify(p_card uuid) returns void language plpgsql security definer set search_path='' as $$
declare c record;
begin
 select e.id,e.collection,e.overall,coalesce(p.account_id,e.member_id) uid into c from public.club_card_editions e left join public.players p on p.id=e.player_id where e.id=p_card and e.status='published' and e.published_at<=now();
 if found and c.uid is not null then perform private.club_member_notify(c.uid,'card','Nouvelle carte : '||c.collection,'Ton édition '||c.collection||' · '||c.overall||' GEN est disponible dans ton album.','card:'||c.id);end if;
end $$;
revoke all on function private.club_card_notify(uuid) from public,anon,authenticated;
create function private.club_card_publish_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin perform private.club_card_notify(new.id);return new;end $$;
revoke all on function private.club_card_publish_notify() from public,anon,authenticated;
create trigger club_card_publish after insert or update of status,published_at on public.club_card_editions for each row execute function private.club_card_publish_notify();

create function private.club_card_sync_notifications() returns void language plpgsql security definer set search_path='' as $$
declare c record; uid uuid:=auth.uid();
begin
 if uid is null or not private.club_member_exists() then raise exception 'Connexion requise';end if;
 for c in select e.id from public.club_card_editions e left join public.players p on p.id=e.player_id where e.status='published' and e.published_at<=now() and coalesce(p.account_id,e.member_id)=uid and not exists(select 1 from public.club_member_notifications n where n.user_id=uid and n.source_key='card:'||e.id) loop perform private.club_card_notify(c.id);end loop;
end $$;
revoke all on function private.club_card_sync_notifications() from public,anon,authenticated;
grant execute on function private.club_card_sync_notifications() to authenticated;
create function public.club_card_sync_notifications() returns void language sql security invoker set search_path='' as $$select private.club_card_sync_notifications()$$;
revoke all on function public.club_card_sync_notifications() from public,anon,authenticated;
grant execute on function public.club_card_sync_notifications() to authenticated;

-- Optional explicit update of legacy player ratings (not the imported artwork).
create function public.club_card_apply_standard(p_card uuid) returns void language plpgsql security invoker set search_path='' as $$
declare c public.club_card_editions%rowtype;
begin
 if not public.current_user_is_admin() then raise exception 'Administrateur requis';end if;
 select * into c from public.club_card_editions where id=p_card and status='published' and published_at<=now() and player_id is not null;
 if not found then raise exception 'Carte publiée requise';end if;
 update public.players set overall=c.overall,pace=c.ratings[1],shooting=c.ratings[2],passing=c.ratings[3],dribbling=c.ratings[4],defending=c.ratings[5],physical=c.ratings[6] where id=c.player_id;
 if not found then raise exception 'Joueur introuvable';end if;
end $$;
revoke all on function public.club_card_apply_standard(uuid) from public,anon,authenticated;
grant execute on function public.club_card_apply_standard(uuid) to authenticated;
commit;
