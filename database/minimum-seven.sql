begin;
alter table public.matches alter column format set default 7;
alter table public.matches add constraint matches_minimum_seven check (format >= 7);
commit;