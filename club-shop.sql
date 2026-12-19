begin;
create table public.club_shop_inventory(
 id uuid primary key references public.club_v2_activity(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 content_id uuid not null references public.club_v2_content(id),
 title text not null, effect text not null, rarity text not null, price integer not null check(price>0),
 equipped boolean not null default false, activated_at timestamptz, expires_at timestamptz,
 request_text text check(length(request_text)<=1000), request_status text check(request_status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, review_note text check(length(review_note)<=300)
);
create index club_shop_inventory_member on public.club_shop_inventory(user_id,effect);
create index club_shop_inventory_item on public.club_shop_inventory(content_id);
create unique index club_shop_equipped_slot on public.club_shop_inventory(user_id,effect) where equipped;
alter table public.club_shop_inventory enable row level security;
revoke all on public.club_shop_inventory from public,anon,authenticated;
grant select on public.club_shop_inventory to authenticated;
create policy club_shop_owner_read on public.club_shop_inventory for select to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('club-shop-images','club-shop-images',false,5242880,array['image/png','image/jpeg','image/webp']);
create policy club_shop_image_read on storage.objects for select to authenticated using(bucket_id='club-shop-images' and (select private.club_member_exists()));
create policy club_shop_image_add on storage.objects for insert to authenticated with check(bucket_id='club-shop-images' and (select private.is_admin()) and name ~ '^[0-9a-f-]{36}$');
create policy club_shop_image_delete on storage.objects for delete to authenticated using(bucket_id='club-shop-images' and (select private.is_admin()) and not exists(select 1 from public.club_v2_content where kind='shop' and payload->>'image'=name));
create function private.club_shop_validate() returns trigger language plpgsql security definer set search_path='' as $$
declare p jsonb:=new.payload; promo int; stock int;
begin
 if new.kind<>'shop' then return new; end if;
 if coalesce(p->>'effect','legacy') not in ('legacy','color','animated','banner','frame','title','card_design','holographic','photo','prestige','xp','announcement','emojis','featured','challenge') then raise exception 'Type d’article invalide.'; end if;
 if coalesce(p->>'rarity','common') not in ('common','rare','epic','legendary','mythic') then raise exception 'Rareté invalide.'; end if;
 if p ? 'stock' then
 if p->>'stock' !~ '^[0-9]{1,6}$' then raise exception 'Stock invalide.'; end if;
 stock:=(p->>'stock')::int;
 if stock<1 or stock<(select count(*) from public.club_shop_inventory where content_id=new.id) then raise exception 'Stock inférieur aux ventes.';end if;end if;
 if p ? 'promo' then
 if p->>'promo' !~ '^[0-9]{1,6}$' then raise exception 'Promotion invalide.';end if;
 promo:=(p->>'promo')::int;
 if promo<1 or promo>=(p->>'cost')::int or p->>'promo_until' is null then raise exception 'Prix promotionnel ou date invalide.';end if;
 perform (p->>'promo_until')::timestamptz;
 end if;
 if p ? 'image' and (p->>'image' !~ '^[0-9a-f-]{36}$' or not exists(select 1 from storage.objects where bucket_id='club-shop-images' and name=p->>'image')) then raise exception 'Image invalide.';end if;
 if tg_op='UPDATE' and coalesce(old.payload->>'effect','legacy')<>coalesce(p->>'effect','legacy') and exists(select 1 from public.club_shop_inventory where content_id=new.id) then raise exception 'Type figé après un achat.';end if;
 return new;
end;$$;
revoke all on function private.club_shop_validate() from public,anon,authenticated;
create trigger club_shop_validate before insert or update on public.club_v2_content for each row execute function private.club_shop_validate();
create function private.club_shop_price(p jsonb) returns integer language sql stable set search_path='' as $$
select case when p ? 'promo' and (p->>'promo_until')::timestamptz>now() then (p->>'promo')::int else (p->>'cost')::int end
$$;
revoke all on function private.club_shop_price(jsonb) from public,anon,authenticated;
create function private.club_shop_bonus(u uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.club_shop_inventory where user_id=u and effect='xp' and expires_at>now())
$$;
revoke all on function private.club_shop_bonus(uuid) from public,anon,authenticated;
-- replace existing RPC implementation, preserving non-shop operations
create or replace function private.club_v2_act(p_content uuid,p_action text,p_choice integer default null) returns uuid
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
  cost:=private.club_shop_price(c.payload);
  if c.payload ? 'stock' and (select count(*) from public.club_shop_inventory where content_id=c.id)>=(c.payload->>'stock')::int then raise exception 'Stock épuisé.';end if;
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
  earned:=(c.payload->>'xp')::int * case when private.club_shop_bonus(u) then 2 else 1 end;
 else raise exception 'Action non autorisée.';end if;
 insert into public.club_v2_activity(user_id,content_id,action,period,choice,xp) values(u,c.id,p_action,p,p_choice,earned) on conflict(user_id,content_id,period) do nothing returning id into a;
 if a is null then raise exception 'Action déjà effectuée.';end if;
 if p_action='purchase' then
  insert into public.club_shop_inventory(id,user_id,content_id,title,effect,rarity,price) values(a,u,c.id,c.title,coalesce(c.payload->>'effect','legacy'),coalesce(c.payload->>'rarity','common'),cost);
  insert into public.club_class_points(user_id,delta,reason,actor_id,v2_purchase_id) values(u,-cost,'Boutique FIVE : '||c.title,u,a);
 end if;
 return a;
end;$$;
-- Price confirmation and idempotence are bound to item and member.
create function private.club_shop_buy(p_item uuid,p_price integer) returns uuid language plpgsql security definer set search_path='' as $$
declare c public.club_v2_content%rowtype; a uuid;
begin
 if not private.club_member_exists() then raise exception 'Connexion membre requise.';end if;
 select * into c from public.club_v2_content where id=p_item and kind='shop' for update;
 if not found or not c.active then raise exception 'Article indisponible.';end if;
 select id into a from public.club_shop_inventory where user_id=auth.uid() and content_id=p_item;
 if found then return a;end if;
 if p_price is distinct from private.club_shop_price(c.payload) then raise exception 'Prix modifié : actualise la boutique.';end if;
 return private.club_v2_act(p_item,'purchase',null);
end;$$;
create function private.club_shop_catalog() returns table(content_id uuid,sold bigint,price integer) language sql stable security definer set search_path='' as $$
select c.id,(select count(*) from public.club_shop_inventory i where i.content_id=c.id),private.club_shop_price(c.payload) from public.club_v2_content c where private.club_member_exists() and c.kind='shop' and (c.active or private.is_admin() or exists(select 1 from public.club_shop_inventory where user_id=auth.uid() and content_id=c.id))
$$;
create function private.club_shop_use(p_id uuid,p_action text,p_text text default null) returns void language plpgsql security definer set search_path='' as $$
declare i public.club_shop_inventory%rowtype; u uuid:=auth.uid();
begin
 if not private.club_member_exists() then raise exception 'Connexion membre requise.';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
 select * into i from public.club_shop_inventory where id=p_id and user_id=u for update;
 if not found then raise exception 'Article non possédé.';end if;
 if i.effect in ('color','animated','banner','frame','title','holographic','prestige','emojis') and p_action in ('equip','unequip') then
  if p_action='equip' then update public.club_shop_inventory set equipped=false where user_id=u and effect=i.effect;end if;
  update public.club_shop_inventory set equipped=(p_action='equip') where id=i.id;
 elsif i.effect in ('xp','featured') and p_action='activate' then
  if i.activated_at is not null or exists(select 1 from public.club_shop_inventory where user_id=u and effect=i.effect and expires_at>now()) then raise exception 'Bonus déjà utilisé ou actif.';end if;
  update public.club_shop_inventory set activated_at=now(),expires_at=now()+case when i.effect='xp' then interval '24 hours' else interval '48 hours' end where id=i.id;
 elsif i.effect in ('card_design','photo','announcement','challenge') and p_action='request' then
  if i.request_status is not null or coalesce(length(btrim(p_text)),0) not between 3 and 1000 then raise exception 'Demande déjà envoyée ou texte invalide.';end if;
  update public.club_shop_inventory set request_text=btrim(p_text),request_status='pending' where id=i.id;
 else raise exception 'Action non autorisée.';end if;
end;$$;
create function private.club_shop_review(p_id uuid,p_approved boolean,p_note text) returns void language plpgsql security definer set search_path='' as $$
declare i public.club_shop_inventory%rowtype;
begin
 if auth.uid() is null or not private.is_admin() then raise exception 'Admin requis.';end if;
 if p_approved is null or length(coalesce(p_note,''))>300 then raise exception 'Décision invalide.';end if;
 select * into i from public.club_shop_inventory where id=p_id for update;
 if not found or i.request_status is distinct from 'pending' then raise exception 'Demande indisponible.';end if;
 if p_approved and i.effect='announcement' then insert into public.club_v2_content(kind,title,body) values('news','Annonce du club',i.request_text);end if;
 update public.club_shop_inventory set request_status=case when p_approved then 'approved' else 'rejected' end,reviewed_at=now(),review_note=coalesce(p_note,'') where id=i.id;
 perform private.club_member_notify(i.user_id,'pc',case when p_approved then 'Demande boutique acceptée' else 'Demande boutique refusée' end,coalesce(p_note,i.title),'shop-review:'||i.id);
end;$$;
create function private.club_shop_cosmetics() returns table(user_id uuid,effect text,title text,expires_at timestamptz) language sql stable security definer set search_path='' as $$
select i.user_id,i.effect,i.title,i.expires_at from public.club_shop_inventory i where private.club_member_exists() and (i.equipped or (i.effect='featured' and i.expires_at>now()))
$$;
-- XP booster for validated challenges (base XP remains unchanged).
create function private.club_shop_challenge_bonus() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.status='pending' and new.status='approved' and private.club_shop_bonus(new.user_id) then
 insert into public.club_v2_activity(user_id,action,period,xp,reason) values(new.user_id,'xp','manual',50,'Bonus défi · Double XP');end if;return new;
end;$$;
revoke all on function private.club_shop_challenge_bonus() from public,anon,authenticated;
create trigger club_shop_challenge_bonus after update of status on public.club_challenge_entries for each row execute function private.club_shop_challenge_bonus();
revoke all on function private.club_shop_buy(uuid,integer) from public,anon,authenticated;
grant execute on function private.club_shop_buy(uuid,integer) to authenticated;
create function public.club_shop_buy(p_item uuid,p_price integer) returns uuid language sql security invoker set search_path='' as $$select private.club_shop_buy(p_item,p_price)$$;
revoke all on function public.club_shop_buy(uuid,integer) from public,anon,authenticated;
grant execute on function public.club_shop_buy(uuid,integer) to authenticated;
revoke all on function private.club_shop_catalog() from public,anon,authenticated;
grant execute on function private.club_shop_catalog() to authenticated;
create function public.club_shop_catalog() returns table(content_id uuid,sold bigint,price integer) language sql security invoker set search_path='' as $$select * from private.club_shop_catalog()$$;
revoke all on function public.club_shop_catalog() from public,anon,authenticated;
grant execute on function public.club_shop_catalog() to authenticated;
revoke all on function private.club_shop_use(uuid,text,text) from public,anon,authenticated;
grant execute on function private.club_shop_use(uuid,text,text) to authenticated;
create function public.club_shop_use(p_id uuid,p_action text,p_text text default null) returns void language sql security invoker set search_path='' as $$select private.club_shop_use(p_id,p_action,p_text)$$;
revoke all on function public.club_shop_use(uuid,text,text) from public,anon,authenticated;
grant execute on function public.club_shop_use(uuid,text,text) to authenticated;
revoke all on function private.club_shop_review(uuid,boolean,text) from public,anon,authenticated;
grant execute on function private.club_shop_review(uuid,boolean,text) to authenticated;
create function public.club_shop_review(p_id uuid,p_approved boolean,p_note text) returns void language sql security invoker set search_path='' as $$select private.club_shop_review(p_id,p_approved,p_note)$$;
revoke all on function public.club_shop_review(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.club_shop_review(uuid,boolean,text) to authenticated;
revoke all on function private.club_shop_cosmetics() from public,anon,authenticated;
grant execute on function private.club_shop_cosmetics() to authenticated;
create function public.club_shop_cosmetics() returns table(user_id uuid,effect text,title text,expires_at timestamptz) language sql security invoker set search_path='' as $$select * from private.club_shop_cosmetics()$$;
revoke all on function public.club_shop_cosmetics() from public,anon,authenticated;
grant execute on function public.club_shop_cosmetics() to authenticated;
insert into public.club_v2_content(kind,title,body,payload) values
('shop','Pseudo coloré','Choisis un pseudo aux couleurs du club.','{"cost": 50, "effect": "color", "rarity": "common"}'::jsonb),
('shop','Pseudo animé','Effet néon animé dans le chat.','{"cost": 150, "effect": "animated", "rarity": "rare"}'::jsonb),
('shop','Bannière exclusive','Bannière graphique exclusive sur ton profil.','{"cost": 100, "effect": "banner", "rarity": "rare"}'::jsonb),
('shop','Cadre de profil légendaire','Cadre doré autour de ton avatar.','{"cost": 250, "effect": "frame", "rarity": "epic"}'::jsonb),
('shop','Titre personnalisé','Titre exclusif Le Maestro à côté du pseudo.','{"cost": 200, "effect": "title", "rarity": "epic"}'::jsonb),
('shop','Design de carte personnalisé','Demande un design exclusif à l’admin.','{"cost": 200, "effect": "card_design", "rarity": "epic"}'::jsonb),
('shop','Carte holographique','Effet holographique sur les cartes de ton joueur.','{"cost": 350, "effect": "holographic", "rarity": "epic"}'::jsonb),
('shop','Changement de photo FUT','Demande une nouvelle photo de carte à l’admin.','{"cost": 50, "effect": "photo", "rarity": "common"}'::jsonb),
('shop','Carte Prestige','Habillage doré sans modifier les statistiques.','{"cost": 750, "effect": "prestige", "rarity": "legendary"}'::jsonb),
('shop','Double EXP 24 h','Double XP des objectifs et défis pendant 24 heures après activation.','{"cost": 100, "effect": "xp", "rarity": "rare"}'::jsonb),
('shop','Annonce personnelle','Annonce dans les actualités après accord admin.','{"cost": 150, "effect": "announcement", "rarity": "rare"}'::jsonb),
('shop','Pack emojis exclusifs','Raccourcis emoji exclusifs dans le chat.','{"cost": 75, "effect": "emojis", "rarity": "rare"}'::jsonb),
('shop','Profil à la une','Profil mis en avant 48 heures après activation.','{"cost": 200, "effect": "featured", "rarity": "epic"}'::jsonb),
('shop','Proposer un défi','Propose ton défi à l’administration.','{"cost": 100, "effect": "challenge", "rarity": "rare"}'::jsonb);
commit;
