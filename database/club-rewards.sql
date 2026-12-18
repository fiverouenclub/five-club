create table public.club_reward_claims(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 claimed_at timestamptz not null default clock_timestamp(),
 ledger_id uuid not null unique references public.club_class_points(id) on delete cascade
);
create index club_reward_claims_user_time on public.club_reward_claims(user_id,claimed_at desc);
alter table public.club_reward_claims enable row level security;
revoke all on public.club_reward_claims from public,anon,authenticated;
grant select on public.club_reward_claims to authenticated;
create policy club_reward_claims_read on public.club_reward_claims for select to authenticated using (user_id=(select auth.uid()) or (select private.is_admin()));
create function public.club_reward_status() returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid(); last_claim timestamptz; t timestamptz:=clock_timestamp(); next_claim timestamptz;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then return jsonb_build_object('available',false,'wait_ms',60000);end if;
 select max(claimed_at) into last_claim from public.club_reward_claims where user_id=u;
 next_claim:=coalesce(last_claim+interval '12 hours',t);
 return jsonb_build_object('available',next_claim<=t,'next_at',next_claim,'wait_ms',greatest(0,ceil(extract(epoch from (next_claim-t))*1000)));
end;$$;
create function private.club_reward_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); last_claim timestamptz; t timestamptz; ledger uuid;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Connexion membre requise.';end if;
 -- Same per-user lock as FIVE BET and all writes to the points register.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,51733));
 t:=clock_timestamp();
 select max(claimed_at) into last_claim from public.club_reward_claims where user_id=u;
 if last_claim is not null and last_claim+interval '12 hours'>t then
  return public.club_reward_status()||jsonb_build_object('credited',false);
 end if;
 insert into public.club_class_points(user_id,delta,reason,created_at)
 values(u,5,'Récompense gratuite · 12 h',t) returning id into ledger;
 insert into public.club_reward_claims(user_id,claimed_at,ledger_id) values(u,t,ledger);
 return public.club_reward_status()||jsonb_build_object('credited',true);
end;$$;
revoke all on function private.club_reward_claim() from public,anon,authenticated;
grant execute on function private.club_reward_claim() to authenticated;
create function public.club_reward_claim() returns jsonb language sql security invoker set search_path='' as $$select private.club_reward_claim();$$;
revoke all on function public.club_reward_status(),public.club_reward_claim() from public,anon,authenticated;
grant execute on function public.club_reward_status(),public.club_reward_claim() to authenticated;
