create table public.five_bet_markets(
 id uuid primary key default gen_random_uuid(), title text not null check(length(btrim(title)) between 1 and 150),
 description text not null default '' check(length(description)<=2000), ends_at timestamptz not null,
 min_stake integer not null check(min_stake between 1 and 1000), max_stake integer not null check(max_stake between min_stake and 1000),
 status text not null default 'open' check(status in ('open','closed','settled','cancelled')),
 created_at timestamptz not null default now(), resolved_at timestamptz
);
create table public.five_bet_options(
 id uuid primary key default gen_random_uuid(), market_id uuid not null references public.five_bet_markets(id),
 label text not null check(length(btrim(label)) between 1 and 100),
 odds numeric(5,2) not null check(odds between 1.01 and 100), winner boolean, unique(market_id,label),unique(market_id,id)
);
create table public.five_bet_tickets(
 id uuid primary key, user_id uuid not null references public.profiles(id) on delete cascade,
 market_id uuid not null references public.five_bet_markets(id), option_id uuid not null,
 stake integer not null check(stake between 1 and 1000), odds numeric(5,2) not null check(odds between 1.01 and 100),
 status text not null default 'pending' check(status in ('pending','accepted','won','lost','refused','refunded')),
 payout integer not null default 0 check(payout between 0 and 100000), created_at timestamptz default now(), resolved_at timestamptz,
 foreign key(market_id,option_id) references public.five_bet_options(market_id,id)
);
create index five_bet_tickets_user_idx on public.five_bet_tickets(user_id,created_at desc);
create index five_bet_tickets_market_idx on public.five_bet_tickets(market_id,status,user_id);
alter table public.five_bet_markets enable row level security;
alter table public.five_bet_options enable row level security;
alter table public.five_bet_tickets enable row level security;
revoke all on public.five_bet_markets,public.five_bet_options,public.five_bet_tickets from public,anon,authenticated;
grant select on public.five_bet_markets,public.five_bet_options,public.five_bet_tickets to authenticated;
create policy five_bet_markets_read on public.five_bet_markets for select to authenticated using ((select auth.uid()) is not null);
create policy five_bet_options_read on public.five_bet_options for select to authenticated using ((select auth.uid()) is not null);
create policy five_bet_tickets_read on public.five_bet_tickets for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
alter table public.club_class_points add column bet_ticket_id uuid references public.five_bet_tickets(id) on delete cascade, add column bet_kind text;
alter table public.club_class_points add constraint five_bet_points_kind check((bet_ticket_id is null and bet_kind is null) or (bet_ticket_id is not null and bet_kind in ('stake','return') and entry_id is null and ((bet_kind='stake' and delta<0) or (bet_kind='return' and delta>0))));
create unique index five_bet_points_once on public.club_class_points(bet_ticket_id,bet_kind) where bet_ticket_id is not null;
-- Serialize debits against every insertion into the existing points ledger.
create function private.five_bet_lock_points() returns trigger language plpgsql set search_path='' as $$
begin perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,51733));return new;end;$$;
revoke all on function private.five_bet_lock_points() from public,anon,authenticated;
create trigger five_bet_lock_points before insert on public.club_class_points for each row execute function private.five_bet_lock_points();
create function private.five_bet_place(p_id uuid,p_market uuid,p_option uuid,p_stake integer,p_odds numeric) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); m public.five_bet_markets%rowtype; o public.five_bet_options%rowtype; old public.five_bet_tickets%rowtype; balance bigint;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Connexion membre requise.';end if;
 if p_id is null or p_stake is null then raise exception 'Mise invalide.';end if;
 select * into m from public.five_bet_markets where id=p_market for update;
 if not found then raise exception 'Pari introuvable.';end if;
 select * into old from public.five_bet_tickets where id=p_id;
 if found then
  if old.user_id=u and old.market_id=p_market and old.option_id=p_option and old.stake=p_stake and old.odds=p_odds then return old.id;end if;
  raise exception 'Ticket déjà utilisé.';
 end if;
 if m.status<>'open' or m.ends_at<=clock_timestamp() then raise exception 'Pari fermé.';end if;
 if p_stake<m.min_stake or p_stake>m.max_stake then raise exception 'Mise hors limites.';end if;
 select * into o from public.five_bet_options where id=p_option and market_id=m.id;
 if not found or p_odds is distinct from o.odds then raise exception 'Cote modifiée : actualise le pari.';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
 select coalesce(sum(delta),0) into balance from public.club_class_points where user_id=u;
 if balance<p_stake then raise exception 'Solde de points insuffisant.';end if;
 if p_stake+(select coalesce(sum(stake),0) from public.five_bet_tickets where user_id=u and market_id=m.id and status in ('pending','accepted'))>m.max_stake then raise exception 'Plafond de mise atteint pour ce pari.';end if;
 insert into public.five_bet_tickets(id,user_id,market_id,option_id,stake,odds) values(p_id,u,m.id,o.id,p_stake,o.odds);
 insert into public.club_class_points(user_id,delta,reason,bet_ticket_id,bet_kind) values(u,-p_stake,'FIVE BET · Mise : '||m.title,p_id,'stake');
 return p_id;
end;$$;
create function private.five_bet_admin(p_action text,p_market uuid,p_ticket uuid,p_payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); m public.five_bet_markets%rowtype; t public.five_bet_tickets%rowtype; item jsonb; mid uuid; winners uuid[]; amount integer; new_odds numeric;
begin
 if a is null or not private.is_admin() then raise exception 'Action réservée aux administrateurs.';end if;
 if p_action='create' then
  if jsonb_typeof(p_payload->'options') is distinct from 'array' or jsonb_array_length(p_payload->'options') not between 2 and 24 then raise exception '2 à 24 choix requis.';end if;
  if (p_payload->>'ends_at')::timestamptz<=clock_timestamp() then raise exception 'Date de fermeture passée.';end if;
  insert into public.five_bet_markets(title,description,ends_at,min_stake,max_stake)
  values(btrim(p_payload->>'title'),coalesce(p_payload->>'description',''),(p_payload->>'ends_at')::timestamptz,(p_payload->>'min_stake')::integer,(p_payload->>'max_stake')::integer) returning id into mid;
  for item in select value from jsonb_array_elements(p_payload->'options') loop
   insert into public.five_bet_options(market_id,label,odds) values(mid,btrim(item->>'label'),(item->>'odds')::numeric);
  end loop;
  return mid;
 end if;
 select * into m from public.five_bet_markets where id=p_market for update;
 if not found or m.status in ('settled','cancelled') then raise exception 'Pari terminé ou introuvable.';end if;
 if p_action='close' then
  update public.five_bet_markets set status='closed' where id=m.id;
 elsif p_action='odds' then
  if m.status<>'open' or m.ends_at<=clock_timestamp() then raise exception 'Pari fermé.';end if;
  new_odds:=(p_payload->>'odds')::numeric;
  update public.five_bet_options set odds=new_odds where market_id=m.id and id=(p_payload->>'option_id')::uuid;
  if not found then raise exception 'Choix introuvable.';end if;
 elsif p_action in ('accept','refuse') then
  select * into t from public.five_bet_tickets where id=p_ticket and market_id=m.id for update;
  if not found or t.status<>'pending' then raise exception 'Ticket déjà traité.';end if;
  if p_action='accept' then update public.five_bet_tickets set status='accepted' where id=t.id;
  else
   update public.five_bet_tickets set status='refused',payout=t.stake,resolved_at=now() where id=t.id;
   insert into public.club_class_points(user_id,delta,reason,bet_ticket_id,bet_kind) values(t.user_id,t.stake,'FIVE BET · Mise refusée : '||m.title,t.id,'return');
  end if;
 elsif p_action in ('settle','cancel') then
  if p_action='settle' then
   if m.status='open' and m.ends_at>clock_timestamp() then raise exception 'Ferme le pari avant de publier le résultat.';end if;
   if jsonb_typeof(p_payload->'winners') is distinct from 'array' then raise exception 'Choix gagnants requis.';end if;
   select coalesce(array_agg(distinct value::uuid),array[]::uuid[]) into winners from jsonb_array_elements_text(p_payload->'winners');
   if cardinality(winners)=0 or exists(select 1 from unnest(winners) w where not exists(select 1 from public.five_bet_options o where o.market_id=m.id and o.id=w)) then raise exception 'Choix gagnant invalide.';end if;
   update public.five_bet_options set winner=(id=any(winners)) where market_id=m.id;
  end if;
  for t in select * from public.five_bet_tickets where market_id=m.id and status in ('pending','accepted') order by user_id,id for update loop
   if p_action='cancel' or t.status='pending' then
    amount:=t.stake; update public.five_bet_tickets set status='refunded',payout=amount,resolved_at=now() where id=t.id;
   elsif t.option_id=any(winners) then
    amount:=floor(t.stake*t.odds)::integer; update public.five_bet_tickets set status='won',payout=amount,resolved_at=now() where id=t.id;
   else
    amount:=0; update public.five_bet_tickets set status='lost',payout=0,resolved_at=now() where id=t.id;
   end if;
   if amount>0 then insert into public.club_class_points(user_id,delta,reason,bet_ticket_id,bet_kind) values(t.user_id,amount,case when p_action='settle' and t.status='accepted' then 'FIVE BET · Gain : ' else 'FIVE BET · Remboursement : ' end||m.title,t.id,'return');end if;
  end loop;
  update public.five_bet_markets set status=case when p_action='settle' then 'settled' else 'cancelled' end,resolved_at=now() where id=m.id;
 else raise exception 'Action inconnue.';end if;
 return m.id;
end;$$;
revoke all on function private.five_bet_place(uuid,uuid,uuid,integer,numeric),private.five_bet_admin(text,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function private.five_bet_place(uuid,uuid,uuid,integer,numeric),private.five_bet_admin(text,uuid,uuid,jsonb) to authenticated;
create function public.five_bet_place(p_id uuid,p_market uuid,p_option uuid,p_stake integer,p_odds numeric) returns uuid language sql security invoker set search_path='' as $$select private.five_bet_place(p_id,p_market,p_option,p_stake,p_odds);$$;
create function public.five_bet_admin(p_action text,p_market uuid default null,p_ticket uuid default null,p_payload jsonb default '{}'::jsonb) returns uuid language sql security invoker set search_path='' as $$select private.five_bet_admin(p_action,p_market,p_ticket,p_payload);$$;
revoke all on function public.five_bet_place(uuid,uuid,uuid,integer,numeric),public.five_bet_admin(text,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.five_bet_place(uuid,uuid,uuid,integer,numeric),public.five_bet_admin(text,uuid,uuid,jsonb) to authenticated;
