-- Run in a transaction and roll back all fixture writes.
do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid(); ch uuid; e1 uuid; e2 uuid; post uuid; badge uuid; avatar text; proof1 text;proof2 text; n bigint; denied boolean;
begin
 insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 (a,'authenticated','authenticated','social-test-'||a||'@example.invalid','{"display_name":"Recette A"}'),
 (b,'authenticated','authenticated','social-test-'||b||'@example.invalid','{"display_name":"Recette B"}'),
 (ad,'authenticated','authenticated','social-test-'||ad||'@example.invalid','{"display_name":"Recette Admin"}');
 insert into private.admin_users(user_id) values(ad);
 insert into public.club_challenges(title,description,reward,media_kind) values('Recette sociale','Preuve test',10,'image') returning id into ch;
 insert into public.club_v2_content(kind,title,body) values('badge','Recette badge','Test') returning id into badge;
 avatar:=a::text||'/'||gen_random_uuid()::text;proof1:=a::text||'/'||ch::text||'/proof';proof2:=b::text||'/'||ch::text||'/proof';
 -- Transaction-only storage metadata fixtures; no physical files or data survive.
 insert into storage.objects(bucket_id,name,metadata) values('club-member-avatars',avatar,'{"size":100,"mimetype":"image/png"}'),('club-challenge-proofs',proof1,'{"size":100,"mimetype":"image/png"}'),('club-challenge-proofs',proof2,'{"size":100,"mimetype":"image/png"}');
 execute 'set local role authenticated';perform set_config('request.jwt.claim.sub',a::text,true);
 insert into public.club_v2_profiles(user_id,bio,avatar_path) values(a,'test bio',avatar);
 insert into public.club_member_wall(body) values('Recette mur') returning id into post;
 insert into public.club_challenge_entries(challenge_id,media_path,mime_type,share_with_club) values(ch,proof1,'image/png',true) returning id into e1;
 if exists(select 1 from public.club_shared_challenges(null,ch)) then raise exception 'FAIL pending exposed';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if not exists(select 1 from public.club_member_directory() where user_id=a and avatar_path=avatar) then raise exception 'FAIL public member profile';end if;
 if not exists(select 1 from storage.objects where bucket_id='club-member-avatars' and name=avatar) then raise exception 'FAIL current avatar read';end if;
 if not exists(select 1 from public.club_member_wall where id=post) then raise exception 'FAIL wall read';end if;
 update public.club_member_wall set body='bad' where id=post;get diagnostics n=row_count;if n<>0 then raise exception 'FAIL wall edit';end if;
 delete from public.club_member_wall where id=post;get diagnostics n=row_count;if n<>0 then raise exception 'FAIL wall delete';end if;
 if exists(select 1 from storage.objects where bucket_id='club-challenge-proofs' and name=proof1) then raise exception 'FAIL pending media';end if;
 if exists(select 1 from public.club_challenge_entries where id=e1) then raise exception 'FAIL pending record';end if;
 denied:=false;begin insert into public.club_v2_profiles(user_id,bio,avatar_path) values(b,'attack',avatar);exception when check_violation then denied:=true;end;if not denied then raise exception 'FAIL other avatar reference';end if;
 insert into public.club_challenge_entries(challenge_id,media_path,mime_type,share_with_club) values(ch,proof2,'image/png',true) returning id into e2;
 if e1=e2 then raise exception 'FAIL multiple members';end if;
 denied:=false;begin perform public.club_set_proof_sharing(e1,false);exception when raise_exception then denied:=true;end;if not denied then raise exception 'FAIL other proof settings';end if;
 perform set_config('request.jwt.claim.sub',ad::text,true);
 perform public.club_v2_grant(a,badge,0,'Badge test',gen_random_uuid());
 perform public.club_v2_grant(a,null,400,'XP test',gen_random_uuid());
 perform public.club_review_challenge(e1,true,10,'Motif privé');
 perform public.club_review_challenge(e2,false,0,'Refus privé');
 perform set_config('request.jwt.claim.sub',b::text,true);
 if not exists(select 1 from public.club_shared_challenges(a,ch) where entry_id=e1) then raise exception 'FAIL approved proof projection';end if;
 if exists(select 1 from public.club_shared_challenges(b,ch) where entry_id=e2) then raise exception 'FAIL rejected proof projection';end if;
 if not exists(select 1 from storage.objects where bucket_id='club-challenge-proofs' and name=proof1) then raise exception 'FAIL approved proof storage';end if;
 if exists(select 1 from public.club_challenge_entries where id=e1) then raise exception 'FAIL private approved record';end if;
 if not exists(select 1 from public.club_member_badges(a) where badge_id=badge) then raise exception 'FAIL public badge';end if;
 if not exists(select 1 from public.club_member_directory() where user_id=a and level=5 and xp=450) then raise exception 'FAIL level';end if;
 if exists(select 1 from public.club_member_notifications where user_id=a) then raise exception 'FAIL notification privacy';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if (select count(*) from public.club_member_notifications where user_id=a and kind in ('pc','xp','badge','level'))<>5 then raise exception 'FAIL notifications or milestone count: %',(select count(*) from public.club_member_notifications where user_id=a);end if;
 if not exists(select 1 from public.club_member_notifications where user_id=a and kind='level' and source_key='level:5') then raise exception 'FAIL milestone';end if;
 update public.club_member_notifications set read_at=now() where user_id=a;
 if exists(select 1 from public.club_member_notifications where user_id=a and read_at is null) then raise exception 'FAIL notifications read';end if;
 perform public.club_set_proof_sharing(e1,false);
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.club_shared_challenges(a,ch)) or exists(select 1 from storage.objects where bucket_id='club-challenge-proofs' and name=proof1) then raise exception 'FAIL withdraw share';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);perform public.club_set_proof_sharing(e1,true);
 perform set_config('request.jwt.claim.sub',ad::text,true);
 update public.club_challenges set archived=true where id=ch;
 delete from public.club_member_wall where id=post;get diagnostics n=row_count;if n<>1 then raise exception 'FAIL admin moderation';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.club_shared_challenges(a,ch)) or exists(select 1 from storage.objects where bucket_id='club-challenge-proofs' and name=proof1) then raise exception 'FAIL archived proof';end if;
 execute 'reset role';execute 'set local role anon';perform set_config('request.jwt.claim.sub','',true);
 denied:=false;begin perform * from public.club_member_directory();exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL anonymous directory';end if;
 denied:=false;begin perform * from public.club_member_wall limit 1;exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL anonymous wall';end if;
 execute 'reset role';
end;$test$;
select 'PASS: profiles, avatar ownership, wall moderation, two submissions, approved proof sharing, withdrawal, archive, notification privacy, XP milestone, anonymous denied' as verification;
