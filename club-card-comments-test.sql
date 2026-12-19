do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid(); p uuid; c uuid; d uuid; f uuid; m1 uuid; m2 uuid; n bigint; denied bool;
begin
 insert into auth.users(id,aud,role,email,raw_user_meta_data) values(a,'authenticated','authenticated','comment-test-'||a||'@example.invalid','{"display_name":"Recette A"}'),(b,'authenticated','authenticated','comment-test-'||b||'@example.invalid','{"display_name":"Recette B"}'),(ad,'authenticated','authenticated','comment-test-'||ad||'@example.invalid','{"display_name":"Recette Admin"}');
 insert into private.admin_users(user_id) values(ad);
 insert into public.players(display_name,position,account_id) values('Recette Commentaires','ATT',a) returning id into p;
 insert into public.club_card_editions(player_id,player_name,collection,preset,position,base_stats,primary_color,secondary_color,status,published_at)
 values(p,'x','Recette published','top','BU',array[85,88,75,82,40,78],'#000000','#ffffff','published',now()) returning id into c;
 insert into public.club_card_editions(player_id,player_name,collection,preset,position,base_stats,primary_color,secondary_color)
 values(p,'x','Recette draft','top','BU',array[85,88,75,82,40,78],'#000000','#ffffff') returning id into d;
 insert into public.club_card_editions(player_id,player_name,collection,preset,position,base_stats,primary_color,secondary_color,status,published_at)
 values(p,'x','Recette scheduled','top','BU',array[85,88,75,82,40,78],'#000000','#ffffff','published',now()+interval '1 day') returning id into f;
 execute 'set local role authenticated';perform set_config('request.jwt.claim.sub',a::text,true);
 insert into public.club_card_comments(card_id,body) values(c,'Bravo !') returning id into m1;
 if not exists(select 1 from public.club_card_comments where id=m1 and user_id=a) then raise exception 'FAIL trusted author';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body,user_id) values(c,'Fake',b);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL spoof';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body) values(d,'Draft');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL draft';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body) values(f,'Scheduled');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL future';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body) values(c,'  ');exception when check_violation then denied:=true;end;if not denied then raise exception 'FAIL blank';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body) values(c,repeat('a',1001));exception when check_violation then denied:=true;end;if not denied then raise exception 'FAIL length';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if not exists(select 1 from public.club_card_comments where id=m1) then raise exception 'FAIL other member read';end if;
 insert into public.club_card_comments(card_id,body) values(c,'Bien joué') returning id into m2;
 delete from public.club_card_comments where id=m1;get diagnostics n=row_count;if n<>0 then raise exception 'FAIL unauthorized deletion';end if;
 denied:=false;begin update public.club_card_comments set body='bad' where id=m1;exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL unauthorized update';end if;
 delete from public.club_card_comments where id=m2;get diagnostics n=row_count;if n<>1 then raise exception 'FAIL own deletion';end if;
 insert into public.club_card_comments(card_id,body) values(c,'Test modération') returning id into m2;
 perform set_config('request.jwt.claim.sub',ad::text,true);
 delete from public.club_card_comments where id=m2;get diagnostics n=row_count;if n<>1 then raise exception 'FAIL admin moderation';end if;
 update public.club_card_editions set status='archived' where id=c;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.club_card_comments where id=m1) then raise exception 'FAIL archived read';end if;
 denied:=false;begin insert into public.club_card_comments(card_id,body) values(c,'Archived');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL archived write';end if;
 execute 'reset role';execute 'set local role anon';perform set_config('request.jwt.claim.sub','',true);
 denied:=false;begin perform * from public.club_card_comments;exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'FAIL anonymous read';end if;
 execute 'reset role';
end $test$;
select 'PASS: connected-member comments, authorship, own removal, admin moderation, unpublished/archived privacy, anonymous blocked, validation' as verification;
