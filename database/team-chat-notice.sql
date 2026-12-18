begin;
create table public.team_chat_notice (
 id smallint primary key default 1 check (id=1),
 title text not null default 'Annonce du club' check(char_length(title) between 1 and 100),
 body_html text not null default '' check(char_length(body_html)<=12000),
 background_color text not null default '#252a19' check(background_color ~ '^#[0-9a-fA-F]{6}$'),
 text_color text not null default '#f5f5f1' check(text_color ~ '^#[0-9a-fA-F]{6}$'),
 accent_color text not null default '#d9ff32' check(accent_color ~ '^#[0-9a-fA-F]{6}$'),
 is_active boolean not null default false,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check (not is_active or char_length(trim(body_html))>0)
);
alter table public.team_chat_notice enable row level security;
insert into public.team_chat_notice(id) values(1);
revoke all on public.team_chat_notice from public,anon,authenticated;
grant select on public.team_chat_notice to authenticated;
grant update(title,body_html,background_color,text_color,accent_color,is_active) on public.team_chat_notice to authenticated;
create policy "Club members read chat notice" on public.team_chat_notice for select to authenticated using ((select auth.uid()) is not null);
create policy "Club admins update chat notice" on public.team_chat_notice for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()) and id=1);
create function private.stamp_chat_notice() returns trigger language plpgsql set search_path='' as $$
begin
 new.updated_at=now();
 new.updated_by=auth.uid();
 return new;
end;
$$;
revoke all on function private.stamp_chat_notice() from public,anon,authenticated;
create trigger stamp_chat_notice before update of title,body_html,background_color,text_color,accent_color,is_active on public.team_chat_notice for each row execute function private.stamp_chat_notice();
alter publication supabase_realtime add table public.team_chat_notice;
commit;