begin;
alter table public.club_shop_inventory add column variant text check(length(variant)<=40);
create or replace function private.club_shop_use(p_id uuid,p_action text,p_text text default null) returns void language plpgsql security definer set search_path='' as $$
declare i public.club_shop_inventory%rowtype; u uuid:=auth.uid();
begin
 if not private.club_member_exists() then raise exception 'Connexion membre requise.';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
 select * into i from public.club_shop_inventory where id=p_id and user_id=u for update;
 if not found then raise exception 'Article non possédé.';end if;
 if i.effect in ('color','animated','banner','frame','title','holographic','prestige','emojis') and p_action in ('equip','unequip') then
  if p_action='equip' and i.effect='color' and coalesce(p_text,'') not in ('lime','cyan','violet','white','pink') then raise exception 'Couleur invalide.';end if;
  if p_action='equip' and i.effect='title' and coalesce(p_text,'') not in ('Le Maestro','Le Patron','Le Phénomène','Le Stratège','Le Renard') then raise exception 'Titre invalide.';end if;
  if p_action='equip' then update public.club_shop_inventory set equipped=false where user_id=u and effect=i.effect;end if;
  update public.club_shop_inventory set equipped=(p_action='equip'),variant=case when p_action='equip' and i.effect in ('color','title') then p_text else variant end where id=i.id;
 elsif i.effect in ('xp','featured') and p_action='activate' then
  if i.activated_at is not null or exists(select 1 from public.club_shop_inventory where user_id=u and effect=i.effect and expires_at>now()) then raise exception 'Bonus déjà utilisé ou actif.';end if;
  update public.club_shop_inventory set activated_at=now(),expires_at=now()+case when i.effect='xp' then interval '24 hours' else interval '48 hours' end where id=i.id;
 elsif i.effect in ('card_design','photo','announcement','challenge') and p_action='request' then
  if i.request_status is not null or coalesce(length(btrim(p_text)),0) not between 3 and 1000 then raise exception 'Demande déjà envoyée ou texte invalide.';end if;
  update public.club_shop_inventory set request_text=btrim(p_text),request_status='pending' where id=i.id;
 else raise exception 'Action non autorisée.';end if;
end;$$;
create or replace function private.club_shop_cosmetics() returns table(user_id uuid,effect text,title text,expires_at timestamptz) language sql stable security definer set search_path='' as $$
select i.user_id,i.effect,coalesce(i.variant,i.title),i.expires_at from public.club_shop_inventory i where private.club_member_exists() and (i.equipped or (i.effect='featured' and i.expires_at>now()))
$$;
create or replace function private.club_shop_review(p_id uuid,p_approved boolean,p_note text) returns void language plpgsql security definer set search_path='' as $$
declare i public.club_shop_inventory%rowtype;
begin
 if auth.uid() is null or not private.is_admin() then raise exception 'Admin requis.';end if;
 if p_approved is null or length(coalesce(p_note,''))>300 then raise exception 'Décision invalide.';end if;
 select * into i from public.club_shop_inventory where id=p_id for update;
 if not found or i.request_status is distinct from 'pending' then raise exception 'Demande indisponible.';end if;
 if p_approved and i.effect='announcement' then insert into public.club_v2_content(kind,title,body) values('news','Annonce du club',i.request_text);end if;
 if not p_approved then insert into public.club_class_points(user_id,delta,reason,actor_id) values(i.user_id,i.price,'Boutique FIVE · Remboursement : '||i.title,auth.uid());end if;
 update public.club_shop_inventory set request_status=case when p_approved then 'approved' else 'rejected' end,reviewed_at=now(),review_note=coalesce(p_note,'') where id=i.id;
 perform private.club_member_notify(i.user_id,'pc',case when p_approved then 'Demande boutique acceptée' else 'Demande boutique refusée' end,coalesce(p_note,i.title),'shop-review:'||i.id);
end;$$;
commit;
