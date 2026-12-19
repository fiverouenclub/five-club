-- Additive discussion per published edition. No legacy artwork or card data is deleted.
begin;
create table public.club_card_comments(
 id uuid primary key default gen_random_uuid(),
 card_id uuid not null references public.club_card_editions(id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 1000 and length(body)<=1000),
 created_at timestamptz not null default now()
);
create index club_card_comments_card_date on public.club_card_comments(card_id,created_at desc,id);
create index club_card_comments_author on public.club_card_comments(user_id);
alter table public.club_card_comments enable row level security;
revoke all on public.club_card_comments from public,anon,authenticated;
grant select,delete on public.club_card_comments to authenticated;
grant insert(card_id,body) on public.club_card_comments to authenticated;
create policy club_card_comments_read on public.club_card_comments for select to authenticated using(
 (select private.club_member_exists()) and exists(select 1 from public.club_card_editions c where c.id=card_id and c.status='published' and c.published_at<=now())
);
create policy club_card_comments_write on public.club_card_comments for insert to authenticated with check(
 (select private.club_member_exists()) and user_id=(select auth.uid()) and exists(select 1 from public.club_card_editions c where c.id=card_id and c.status='published' and c.published_at<=now())
);
create policy club_card_comments_delete on public.club_card_comments for delete to authenticated using(
 (select private.club_member_exists()) and (user_id=(select auth.uid()) or (select public.current_user_is_admin())) and exists(select 1 from public.club_card_editions c where c.id=card_id and c.status='published' and c.published_at<=now())
);
commit;
