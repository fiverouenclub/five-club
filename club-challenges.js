/* Five Rouen Club — Défis & Points de classe. Uses the existing authenticated client. */
(() => {
  'use strict';
  const root=document.getElementById('clubChallenges'), fold=document.getElementById('fold-defis'), badge=document.getElementById('clubPointsBadge');
  if(!root || !fold) return;
  const bucket=db.storage.from('club-challenge-proofs');
  const types=['video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp'];
  const labels={pending:'En attente',approved:'Validé',rejected:'Refusé'};
  let epoch=0, model=null, busy=false;
  const expandedShared=new Set();
  const h=(tag,cls,txt)=>{const e=document.createElement(tag); if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
  const add=(parent,...children)=>{parent.append(...children);return parent};
  const msg=h('p','cc-status'); msg.setAttribute('role','status');
  const main=h('div','cc-main'); root.append(msg,main);
  const number=(v)=>Number(v).toLocaleString('fr-FR');
  const signed=(v)=>(v>0?'+':'')+number(v)+' PC';
  const date=(v)=>v?new Date(v).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'';
  const throwErr=r=>{if(r.error)throw new Error(r.error.message);return r.data};
  async function all(table,query){
    const rows=[]; for(let start=0;;start+=500){
      const r=throwErr(await query(db.from(table).select('*')).range(start,start+499));rows.push(...r);if(r.length<500)return rows;
    }
  }
  async function session(){const r=await db.auth.getSession();return throwErr(r)?.session?.user||null}
  const action=(parent,text,fn,style='')=>{
    const b=h('button','cc-btn '+style,text);b.type='button';
    b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;msg.textContent='Opération en cours…';try{await fn();msg.textContent='';if(text==='Appliquer'||text==='Valider'||text.startsWith('Refuser'))document.dispatchEvent(new Event('club-challenge-points-changed'));}catch(e){msg.textContent=e.message||String(e);if(typeof notify==='function')notify(msg.textContent);}finally{busy=false;b.disabled=false;}};
    parent.append(b);return b;
  };
  function field(parent,label,type,value='',opts={}){
    const l=h('label','cc-field',label),i=h(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;
    i.value=value;Object.assign(i,opts);l.append(i);parent.append(l);return i;
  }
  function select(parent,label,options,value){
    const l=h('label','cc-field',label),i=h('select');for(const [v,t] of options){const o=h('option','',t);o.value=v;i.append(o)}i.value=value;l.append(i);parent.append(l);return i;
  }
  function panel(parent,title){const p=h('div','cc-panel');p.append(h('h3','',title));parent.append(p);return p}
  const getName=id=>model?.people?.get(id)||'Membre';
  const challengeName=id=>model?.challenges.find(c=>c.id===id)?.title||'Défi';
  const total=id=>model.points.filter(p=>p.user_id===id).reduce((a,p)=>a+p.delta,0);
  function history(parent,rows,admin=false){
    if(!rows.length){parent.append(h('p','cc-muted','Aucun mouvement de points.'));return;}
    const list=h('div','cc-history');
    for(const p of rows){const row=h('div','cc-history-row');const left=h('div');left.append(h('strong','',p.reason==='Récompense gratuite · 12 h'?'Récompense gratuite':p.bet_ticket_id?'FIVE BET':p.entry_id?('Défi : '+(model.entries.find(x=>x.id===p.entry_id)?challengeName(model.entries.find(x=>x.id===p.entry_id).challenge_id):'participation')):'Ajustement manuel'),h('small','cc-muted',(admin?getName(p.user_id)+' · ':'')+date(p.created_at)+' · '+p.reason));row.append(left,h('strong',p.delta<0?'cc-negative':'cc-positive',signed(p.delta)));list.append(row)}
    parent.append(list);
  }
  function showProof(parent,e){
    if(e.media_deleted_at){parent.append(h('p','cc-muted','Preuve supprimée.'));return;}
    const area=h('div','cc-proof');parent.append(area);
    action(area,'Voir la preuve',async()=>{
      const signedData=throwErr(await bucket.createSignedUrl(e.media_path,300));
      const media=h(e.mime_type.startsWith('video/')?'video':'img','cc-media');
      if(media.tagName==='VIDEO'){media.controls=true;media.preload='metadata';media.playsInline=true;}else{media.alt='Preuve du défi';}
      media.src=signedData.signedUrl;area.replaceChildren(media);
      action(area,'Renouveler le lien',async()=>{area.remove();showProof(parent,e);},'secondary');
    },'secondary');
  }
  function challengeForm(parent,c){
    const box=panel(parent,c?'Modifier le défi':'Créer un défi');
    const title=field(box,'Titre','text',c?.title||'',{maxLength:120,required:true});
    const desc=field(box,'Consigne','textarea',c?.description||'',{maxLength:3000,required:true,rows:4});
    const reward=field(box,'Récompense (PC)','number',c?.reward??10,{min:0,max:100000,step:1,required:true});
    const kind=select(box,'Preuve acceptée',[['either','Photo ou vidéo'],['video','Vidéo uniquement'],['image','Photo uniquement']],c?.media_kind||'either');
    const localDate=c?.deadline?new Date(new Date(c.deadline).getTime()-new Date(c.deadline).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
    const deadline=field(box,'Date limite (facultative)','datetime-local',localDate);
    const buttons=h('div','cc-actions');box.append(buttons);
    action(buttons,c?'Enregistrer':'Publier le défi',async()=>{
      if(!title.value.trim()||!desc.value.trim()||!reward.value||!reward.checkValidity())throw Error('Complète les champs avec une récompense valide.');
      const data={title:title.value.trim(),description:desc.value.trim(),reward:Number(reward.value),media_kind:kind.value,deadline:deadline.value?new Date(deadline.value).toISOString():null};
      throwErr(await (c?db.from('club_challenges').update(data).eq('id',c.id):db.from('club_challenges').insert(data)));await refresh();
    });
    if(c)action(buttons,'Annuler',async()=>{box.remove()},'secondary');
  }
  async function submit(c,file){
    const user=await session();if(!user||user.id!==model.uid)throw Error('Reconnecte-toi.');
    if(!file)throw Error('Sélectionne un fichier.');
    let mime=file.type; if(!mime){const ext=file.name.split('.').pop().toLowerCase();mime=({mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'})[ext];}
    if(!types.includes(mime)||!(c.media_kind==='either'||mime.startsWith(c.media_kind+'/')))throw Error('Format non accepté pour ce défi.');
    if(file.size<1||file.size>(mime.startsWith('image/')?10:50)*1024*1024)throw Error('Fichier trop volumineux : 10 Mo par photo, 50 Mo par vidéo.');
    const path=user.id+'/'+c.id+'/proof';
    throwErr(await bucket.upload(path,file,{contentType:mime,upsert:false,cacheControl:'0'}));
    try{throwErr(await db.from('club_challenge_entries').insert({challenge_id:c.id,media_path:path,mime_type:mime,share_with_club:true}));}
    catch(e){await bucket.remove([path]);throw e;}
    await refresh();
  }
  function renderChallenge(parent,c){
    const e=model.entries.find(e=>e.challenge_id===c.id&&e.user_id===model.uid);
    const closed=c.archived||Boolean(c.deadline&&new Date(c.deadline)<=new Date());
    const p=h('article','cc-challenge');const head=h('div','cc-line');
    head.append(h('h3','',c.title),h('strong','cc-reward','+'+number(c.reward)+' PC'));p.append(head,h('p','cc-description',c.description));
    p.append(h('p','cc-muted',(c.media_kind==='video'?'Vidéo uniquement':c.media_kind==='image'?'Photo uniquement':'Photo ou vidéo')+(c.deadline?' · Jusqu’au '+date(c.deadline):'')+(c.archived?' · Archivé':closed?' · Terminé':'')));
    if(e){
      p.append(h('div','cc-state '+e.status,labels[e.status]+(e.status!=='pending'?' · '+signed(e.awarded):'')));
      if(e.reason)p.append(h('p','cc-description',e.reason));showProof(p,e);
      if(!e.media_deleted_at&&!c.archived){p.append(h('small','cc-muted',e.share_with_club?(e.status==='approved'?'Preuve partagée avec les membres.':'Partage après validation par un admin.'):'Preuve privée.'));action(p,e.share_with_club?'Retirer le partage':'Partager après validation',async()=>{if(!e.share_with_club&&!confirm('Cette preuve sera visible par les membres après validation. Continuer ?'))return;throwErr(await db.rpc('club_set_proof_sharing',{p_entry:e.id,p_share:!e.share_with_club}));await refresh()},'secondary');}
    }else if(!closed){
      const file=h('input','cc-file');file.type='file';file.accept=types.filter(t=>c.media_kind==='either'||t.startsWith(c.media_kind+'/')).join(',');
      file.setAttribute('aria-label','Preuve pour '+c.title);p.append(file);
      const consent=h('label','cc-share-consent'),check=h('input');check.type='checkbox';consent.append(check,h('span','','J’accepte que ma photo ou vidéo soit visible par les membres du club après validation par un administrateur.'));p.append(consent);
      const buttons=h('div','cc-actions');p.append(buttons);
      action(buttons,'Envoyer ma participation',async()=>{if(!check.checked)throw Error('Confirme le partage après validation.');if(!confirm('Une seule participation par joueur. Envoyer cette preuve ?'))return;await submit(c,file.files[0]);});
      action(buttons,'Réinitialiser un envoi interrompu',async()=>{if(!confirm('Supprimer un fichier non soumis pour ce défi ?'))return;throwErr(await bucket.remove([model.uid+'/'+c.id+'/proof']));},'secondary');
      p.append(h('small','cc-muted','Photo : 10 Mo max. Vidéo : 50 Mo max. Une participation par joueur ; tous les membres peuvent tenter le défi.'));
    }else p.append(h('p','cc-muted','Les participations sont closes.'));
    if(!c.archived){
      const shared=(model.shared||[]).filter(x=>x.challenge_id===c.id);
      const area=h('details','cc-shared-proofs cc-shared-fold');
      const key=model.uid+':'+c.id;
      area.open=expandedShared.has(key);
      const summary=h('summary','cc-shared-summary');
      summary.append(h('span','cc-shared-title','Participations validées · '+shared.length));
      const body=h('div','cc-shared-body');
      area.append(summary,body);
      area.addEventListener('toggle',()=>{
        if(!area.isConnected)return;
        if(area.open)expandedShared.add(key);
        else{expandedShared.delete(key);area.querySelectorAll('video').forEach(video=>video.pause());}
      });
      if(!shared.length)body.append(h('p','cc-muted','Les preuves validées et partagées apparaîtront ici.'));
      for(const x of shared){
        const tile=h('div','cc-shared-card');const name=h('strong','',x.display_name||'Membre');window.FiveClubShop?.name(name,x.user_id);
        tile.append(name,h('small','cc-muted',' · '+date(x.reviewed_at)));
        if(window.FiveClubCommunity){const rank=window.FiveClubCommunity.rankFor(x.user_id);if(rank)tile.append(rank);action(tile,'Profil',async()=>window.FiveClubCommunity.openProfile(x.user_id),'secondary');}
        showProof(tile,x);body.append(tile);
      }
      p.append(area);
    }
    if(model.admin){
      const ctl=h('div','cc-actions');p.append(ctl);
      action(ctl,'Modifier',async()=>{if(!p.querySelector('.cc-panel'))challengeForm(p,c);},'secondary');
      action(ctl,c.archived?'Réactiver':'Supprimer le défi',async()=>{if(!c.archived&&!confirm('Retirer ce défi des défis actifs ? Les participations et points déjà acquis restent dans l’historique.'))return;throwErr(await db.from('club_challenges').update({archived:!c.archived}).eq('id',c.id));await refresh()},'danger');
    }
    parent.append(p);
  }
  function review(parent,e){
    const p=h('article','cc-challenge');const name=h('h3','',getName(e.user_id)+' · '+challengeName(e.challenge_id));window.FiveClubShop?.name(name,e.user_id);p.append(name,h('p','cc-muted',date(e.created_at)+' · '+labels[e.status]+(e.status==='pending'?'':' · '+signed(e.awarded))));
    showProof(p,e);
    if(e.status==='pending'){
      const points=field(p,'Points à attribuer / retirer (négatif = retrait)','number',model.challenges.find(c=>c.id===e.challenge_id)?.reward??0,{step:1,min:-100000,max:100000});
      const reason=field(p,'Motif facultatif','text','',{maxLength:1000});
      const controls=h('div','cc-actions');p.append(controls);
      const reviewWith=async(approved,amount)=>{if(!Number.isInteger(amount)||amount<-100000||amount>100000)throw Error('Nombre de points invalide.');if(!confirm((approved?'Valider':'Refuser')+' avec '+signed(amount)+' ?'))return;throwErr(await db.rpc('club_review_challenge',{p_entry:e.id,p_approved:approved,p_points:amount,p_reason:reason.value.trim()}));await refresh()};
      if(!e.media_deleted_at)action(controls,'Valider',()=>reviewWith(true,Number(points.value)));
      action(controls,'Refuser (0 PC)',()=>reviewWith(false,0),'danger');
      action(controls,'Refuser avec les points saisis',()=>reviewWith(false,Number(points.value)),'secondary');
    }else if(e.reason)p.append(h('p','cc-description',e.reason));
    if(!e.media_deleted_at)action(p,'Supprimer la preuve',async()=>{if(!confirm('Supprimer définitivement la photo ou vidéo ? L’historique et les points sont conservés.'))return;throwErr(await bucket.remove([e.media_path]));throwErr(await db.from('club_challenge_entries').update({media_deleted_at:new Date().toISOString()}).eq('id',e.id));await refresh()},'danger');
    parent.append(p);
  }
  function render(){
    main.replaceChildren();if(!model){main.append(h('p','cc-muted','Connecte-toi pour accéder aux défis.'));return;}
    badge.textContent=number(total(model.uid))+' PC';
    const hero=h('div','cc-balance');hero.append(h('span','','MES POINTS DE CLASSE'),h('strong','',number(total(model.uid))+' PC'));main.append(hero);
    const active=model.challenges.filter(c=>!c.archived||model.entries.some(e=>e.challenge_id===c.id&&e.user_id===model.uid));
    const list=panel(main,'Défis du club');action(list,'Actualiser les défis et mes points',async()=>{await refresh()},'secondary');
    if(!active.length)list.append(h('p','cc-muted','Aucun défi disponible pour le moment.'));
    for(const c of active)renderChallenge(list,c);
    const own=panel(main,'Mon historique');history(own,model.points.filter(p=>p.user_id===model.uid));
    if(!model.admin)return;
    const admin=panel(main,'Administration des défis');
    challengeForm(admin);
    const archived=model.challenges.filter(c=>c.archived&&!active.includes(c));if(archived.length){const a=panel(admin,'Défis archivés');archived.forEach(c=>renderChallenge(a,c));}
    const submissions=panel(admin,'Participations des membres');
    const selectStatus=select(submissions,'Filtrer',[['all','Toutes'],['pending','En attente'],['approved','Validées'],['rejected','Refusées']],'pending');
    const output=h('div');submissions.append(output);
    function paint(){output.replaceChildren();const list=model.entries.filter(e=>selectStatus.value==='all'||e.status===selectStatus.value);if(!list.length)output.append(h('p','cc-muted','Aucune participation.'));list.forEach(e=>review(output,e));}
    selectStatus.onchange=paint;paint();
    const balances=panel(admin,'Points de tous les membres');
    for(const [id,name] of [...model.people].sort((a,b)=>a[1].localeCompare(b[1],'fr'))){
      const line=h('div','cc-member');const label=h('strong','',name);window.FiveClubShop?.name(label,id);line.append(label,h('strong','cc-reward',number(total(id))+' PC'));
      const delta=field(line,'Variation (+ ou −)','number','',{min:-100000,max:100000,step:1});
      const reason=field(line,'Motif','text','',{maxLength:1000});
      action(line,'Appliquer',async()=>{const v=Number(delta.value);if(!Number.isInteger(v)||v===0||Math.abs(v)>100000||!reason.value.trim())throw Error('Saisis une variation non nulle et un motif.');if(!confirm('Appliquer '+signed(v)+' à '+name+' ?'))return;throwErr(await db.from('club_class_points').insert({user_id:id,delta:v,reason:reason.value.trim()}));await refresh()});
      balances.append(line);
    }
    const hist=panel(admin,'Historique général');history(hist,model.points,true);
  }
  async function refresh(){
    const token=++epoch;
    try{
      const user=await session();if(token!==epoch)return;
      if(!user){model=null;badge.textContent='';render();return;}
      const admin=ClubView.effective(throwErr(await db.rpc('current_user_is_admin'))===true,user.id);
      const [challenges,entries,points,profiles,sharedResult]=await Promise.all([
        all('club_challenges',q=>q.order('created_at',{ascending:false}).order('id')),
        all('club_challenge_entries',q=>(admin?q:q.eq('user_id',user.id)).order('created_at',{ascending:false}).order('id')),
        all('club_class_points',q=>(admin?q:q.eq('user_id',user.id)).order('created_at',{ascending:false}).order('id')),
        admin?all('profiles',q=>q.order('id')):Promise.resolve([]),db.rpc('club_shared_challenges',{p_user:null,p_challenge:null})
      ]);
      if(token!==epoch)return;
      const current=await session();if(token!==epoch||current?.id!==user.id)return;
      model={uid:user.id,admin,challenges,entries,points,shared:sharedResult.error||!Array.isArray(sharedResult.data)?[]:sharedResult.data,people:new Map(profiles.map(p=>[p.id,p.display_name||p.username||'Membre']))};render();
    }catch(e){if(token!==epoch)return;model=null;badge.textContent='';main.replaceChildren(h('p','cc-muted','Défis indisponibles.'));msg.textContent=e.message||String(e);}
  }
  fold.addEventListener('toggle',()=>{if(fold.open)refresh()});
  let authUid;db.auth.onAuthStateChange((event,s)=>{if(event==='TOKEN_REFRESHED'||event==='USER_UPDATED')return;const next=s?.user?.id||null;if(authUid===next)return;authUid=next;expandedShared.clear();epoch++;model=null;badge.textContent='';main.replaceChildren();msg.textContent='';setTimeout(refresh,0)});
  refresh();
})();
