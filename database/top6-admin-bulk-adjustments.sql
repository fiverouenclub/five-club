create or replace function public.adjust_match_award_vote(p_match_id uuid, p_player_id uuid, p_delta integer)
returns void language plpgsql security definer set search_path = '' as $$
declare current_total bigint; v_status text;
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'Accès administrateur requis.';
  end if;
  if p_delta is null or p_delta = 0 or p_delta < -50 or p_delta > 50 then
    raise exception 'Ajustement invalide : entre 1 et 50 votes à ajouter ou retirer.';
  end if;
  select m.awards_status into v_status from public.matches m
    where m.id = p_match_id and m.status = 'completed' for update;
  if v_status is null or v_status not in ('open','review') then
    raise exception 'Les résultats publiés ne peuvent plus être modifiés.';
  end if;
  if not exists (select 1 from public.match_players where match_id=p_match_id and player_id=p_player_id) then
    raise exception 'Ce joueur ne fait pas partie de la feuille de match.';
  end if;
  select greatest(0,
    (select count(distinct v.id) from public.match_awards_votes v
      where v.match_id = p_match_id and p_player_id = any(v.player_ids))
    + coalesce((select sum(a.delta) from public.match_awards_adjustments a
      where a.match_id = p_match_id and a.player_id = p_player_id),0)
  ) into current_total;
  if p_delta < 0 and current_total + p_delta < 0 then
    raise exception 'Impossible de descendre sous zéro vote.';
  end if;
  insert into public.match_awards_adjustments(match_id, player_id, admin_id, delta)
    select p_match_id, p_player_id, auth.uid(), case when p_delta > 0 then 1 else -1 end
    from pg_catalog.generate_series(1, pg_catalog.abs(p_delta));
end;
$$;
revoke all on function public.adjust_match_award_vote(uuid,uuid,integer) from public, anon;
grant execute on function public.adjust_match_award_vote(uuid,uuid,integer) to authenticated, service_role;
