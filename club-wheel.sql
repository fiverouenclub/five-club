-- Five Wheel: virtual PC only; 1 free + 5 optional paid spins daily (Paris).
create table private.club_wheel_spins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  day date not null,
  cost integer not null check(cost in (0,8)),
  prize text not null check(prize in ('pc50','xp50','xp20','badge','accessory','pc15','pc8','pc3','none')),
  label text not null,
  pc integer not null check(pc >= 0),
  xp integer not null check(xp >= 0),
  created_at timestamptz not null default clock_timestamp(),
  unique(user_id,request_id)
);
create index club_wheel_user_day on private.club_wheel_spins(user_id,day,created_at desc);
create unique index club_wheel_one_free on private.club_wheel_spins(user_id,day) where cost=0;
alter table private.club_wheel_spins enable row level security;
revoke all on private.club_wheel_spins from public,anon,authenticated;

-- Wheel-granted cosmetic items have zero acquisition cost, never refundable requests.
alter table public.club_shop_inventory drop constraint club_shop_inventory_price_check;
alter table public.club_shop_inventory add constraint club_shop_inventory_price_check check(price>0 or (price=0 and effect in ('color','animated','banner','frame','title','holographic','prestige','emojis')));
insert into public.club_v2_content(kind,title,body,payload)
select 'badge','🍀 Chance du FIVE','Badge exclusif gagné à la roue du club.','{}'::jsonb
where not exists(select 1 from public.club_v2_content where kind='badge' and title='🍀 Chance du FIVE');

create function private.club_wheel_prize(p_roll integer) returns text language sql immutable set search_path='' as $$
 select case when p_roll between 0 and 4 then 'pc50'
 when p_roll between 5 and 12 then 'xp50'
 when p_roll between 13 and 24 then 'xp20'
 when p_roll=25 then 'badge'
 when p_roll=26 then 'accessory'
 when p_roll between 27 and 34 then 'pc15'
 when p_roll between 35 and 49 then 'pc8'
 when p_roll between 50 and 69 then 'pc3'
 when p_roll between 70 and 99 then 'none' end
$$;
revoke all on function private.club_wheel_prize(integer) from public,anon,authenticated;

create function private.club_wheel_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=(now() at time zone 'Europe/Paris')::date; free_used boolean; paid_used integer; balance bigint; history jsonb;
begin
 if not private.club_member_exists() then raise exception 'Connexion membre requise.'; end if;
 select count(*) filter(where cost=0)>0, count(*) filter(where cost=8) into free_used,paid_used
 from private.club_wheel_spins where user_id=u and day=d;
 select coalesce(sum(delta),0) into balance from public.club_class_points where user_id=u;
 select coalesce(jsonb_agg(to_jsonb(h) order by h.created_at desc),'[]'::jsonb) into history from
 (select prize,label,pc,xp,cost,created_at from private.club_wheel_spins where user_id=u order by created_at desc limit 10) h;
 return jsonb_build_object('free_available',not free_used,'paid_remaining',greatest(0,5-paid_used),'balance',balance,'history',history,'reset_at',((d+1)::timestamp at time zone 'Europe/Paris'));
end;$$;
revoke all on function private.club_wheel_status() from public,anon,authenticated;
grant execute on function private.club_wheel_status() to authenticated;
create function public.club_wheel_status() returns jsonb language sql stable security invoker set search_path='' as $$select private.club_wheel_status()$$;
revoke all on function public.club_wheel_status() from public,anon,authenticated;
grant execute on function public.club_wheel_status() to authenticated;

create function private.club_wheel_spin(p_request uuid,p_free boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date; result private.club_wheel_spins%rowtype; item public.club_v2_content%rowtype;
 a uuid; p text; label text; amount_pc integer:=0; amount_xp integer:=0; fee integer; balance bigint;
begin
 if not private.club_member_exists() then raise exception 'Connexion membre requise.'; end if;
 if p_request is null or p_free is null then raise exception 'Tour invalide.'; end if;
 -- Shared wallet lock with shop, rewards and FIVE BET.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
 select * into result from private.club_wheel_spins where user_id=u and request_id=p_request;
 if found then return jsonb_build_object('prize',result.prize,'label',result.label,'pc',result.pc,'xp',result.xp,'cost',result.cost,'status',private.club_wheel_status()); end if;
 d:=(clock_timestamp() at time zone 'Europe/Paris')::date;
 fee:=case when p_free then 0 else 8 end;
 if p_free then
  if exists(select 1 from private.club_wheel_spins where user_id=u and day=d and cost=0) then raise exception 'Tour gratuit déjà utilisé.'; end if;
 else
  if not exists(select 1 from private.club_wheel_spins where user_id=u and day=d and cost=0) then raise exception 'Utilise d’abord ton tour gratuit.'; end if;
  if (select count(*) from private.club_wheel_spins where user_id=u and day=d and cost=8)>=5 then raise exception 'Limite de cinq tours supplémentaires atteinte.'; end if;
  select coalesce(sum(delta),0) into balance from public.club_class_points where user_id=u;
  if balance<8 then raise exception 'Solde insuffisant : 8 PC nécessaires.'; end if;
  insert into public.club_class_points(user_id,delta,reason,actor_id) values(u,-8,'Roue FIVE · Tour supplémentaire',u);
 end if;
 p:=private.club_wheel_prize(floor(random()*100)::integer);
 case p
 when 'pc50' then amount_pc:=50;
 when 'pc15' then amount_pc:=15;
 when 'pc8' then amount_pc:=8;
 when 'pc3' then amount_pc:=3;
 when 'xp50' then amount_xp:=50;
 when 'xp20' then amount_xp:=20;
 when 'none' then label:='Aucun gain';
 when 'badge' then
  select * into item from public.club_v2_content c where c.kind='badge' and c.active and c.title='🍀 Chance du FIVE' and not exists(select 1 from public.club_v2_activity v where v.user_id=u and v.content_id=c.id) limit 1;
  if found then
   insert into public.club_v2_activity(user_id,content_id,action,period,xp,reason) values(u,item.id,'badge','once',0,'Roue FIVE') on conflict do nothing returning id into a;
   if a is not null then label:=item.title; else amount_pc:=8; end if;
  else amount_pc:=8; end if;
 when 'accessory' then
  select * into item from public.club_v2_content c where c.kind='shop' and c.active
   and c.payload->>'effect' in ('color','animated','banner','frame','title','holographic','prestige','emojis')
   and not (c.payload ? 'stock')
   and not exists(select 1 from public.club_shop_inventory i where i.user_id=u and i.content_id=c.id)
   and not exists(select 1 from public.club_v2_activity v where v.user_id=u and v.content_id=c.id and v.period='once')
   order by random() limit 1;
  if found then
   insert into public.club_v2_activity(user_id,content_id,action,period,xp,reason) values(u,item.id,'purchase','once',0,'Roue FIVE · Accessoire offert') on conflict do nothing returning id into a;
   if a is not null then
    insert into public.club_shop_inventory(id,user_id,content_id,title,effect,rarity,price) values(a,u,item.id,item.title,item.payload->>'effect',coalesce(item.payload->>'rarity','common'),0);
    label:=item.title;
   else amount_pc:=8; end if;
  else amount_pc:=8; end if;
 end case;
 if amount_pc>0 then
  insert into public.club_class_points(user_id,delta,reason,actor_id) values(u,amount_pc,'Roue FIVE · Gain',u);
  label:=amount_pc||' PC'||case when p in ('badge','accessory') then ' (lot déjà possédé ou indisponible)' else '' end;
 end if;
 if amount_xp>0 then
  insert into public.club_v2_activity(user_id,action,period,xp,reason) values(u,'xp','manual',amount_xp,'Roue FIVE');
  label:=amount_xp||' XP';
 end if;
 insert into private.club_wheel_spins(user_id,request_id,day,cost,prize,label,pc,xp) values(u,p_request,d,fee,p,label,amount_pc,amount_xp) returning * into result;
 return jsonb_build_object('prize',result.prize,'label',result.label,'pc',result.pc,'xp',result.xp,'cost',result.cost,'status',private.club_wheel_status());
end;$$;
revoke all on function private.club_wheel_spin(uuid,boolean) from public,anon,authenticated;
grant execute on function private.club_wheel_spin(uuid,boolean) to authenticated;
create function public.club_wheel_spin(p_request uuid,p_free boolean) returns jsonb language sql security invoker set search_path='' as $$select private.club_wheel_spin(p_request,p_free)$$;
revoke all on function public.club_wheel_spin(uuid,boolean) from public,anon,authenticated;
grant execute on function public.club_wheel_spin(uuid,boolean) to authenticated;
