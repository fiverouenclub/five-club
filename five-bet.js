(() => {
'use strict';
const root=document.getElementById('fiveBet'),fold=document.getElementById('fold-five-bet'),badge=document.getElementById('fiveBetBalance');
if(!root||!fold)return;
const status=h('p','fb-status'), content=h('div');status.setAttribute('role','status');root.append(status,content);
let model=null, epoch=0, busy=false;
function h(tag,cls='',text){const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n}
function el(p,tag,cls,text){const n=h(tag,cls,text);p.append(n);return n}
function check(r){if(r.error)throw Error(r.error.message);return r.data}
function fmt(v){return Number(v).toLocaleString('fr-FR')}
function date(v){return new Date(v).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}
function odds(v){return Number(v).toFixed(2)}
const statuses={pending:'En attente',accepted:'Accepté',won:'Gagnant',lost:'Perdu',refused:'Refusé · remboursé',refunded:'Remboursé',open:'Ouvert',closed:'Fermé',settled:'Terminé',cancelled:'Annulé'};
const isOpen=m=>m.status==='open'&&new Date(m.ends_at)>new Date();
const getMarket=id=>model.markets.find(m=>m.id===id);
const getOption=id=>model.options.find(o=>o.id===id);
function button(p,text,fn,cls=''){const b=el(p,'button','fb-btn '+cls,text);b.type='button';b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;status.textContent='Opération en cours…';try{await fn();status.textContent='';if(!text.startsWith('Actualiser'))document.dispatchEvent(new Event('five-bet-points-changed'));}catch(e){status.textContent=e.message||String(e);if(typeof notify==='function')notify(status.textContent);}finally{busy=false;b.disabled=false;}};return b;}
function field(p,label,type,value='',opts={}){const l=el(p,'label','fb-field',label);const i=el(l,type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;i.value=value;Object.assign(i,opts);return i}
function pane(p,title){const a=el(p,'section','fb-panel');el(a,'h3','',title);return a}
async function rpc(action,market=null,ticket=null,payload={}){return check(await db.rpc('five_bet_admin',{p_action:action,p_market:market,p_ticket:ticket,p_payload:payload}))}
async function all(table,query){let rows=[];for(let i=0;;i+=500){let a=check(await query(db.from(table).select('*')).range(i,i+499));rows.push(...a);if(a.length<500)return rows}}
async function session(){return check(await db.auth.getSession())?.session?.user||null;}
async function refresh(){const token=++epoch;try{
 const u=await session();if(token!==epoch)return;
 if(!u){model=null;badge.textContent='';content.replaceChildren(h('p','fb-muted','Connecte-toi pour accéder à FIVE BET.'));return;}
 const admin=ClubView.effective(check(await db.rpc('current_user_is_admin'))===true,u.id);
 const [markets,options,tickets,points,profiles]=await Promise.all([
 all('five_bet_markets',q=>q.order('created_at',{ascending:false}).order('id')),
 all('five_bet_options',q=>q.order('label').order('id')),
 all('five_bet_tickets',q=>(admin?q:q.eq('user_id',u.id)).order('created_at',{ascending:false}).order('id')),
 all('club_class_points',q=>q.eq('user_id',u.id).order('id')),
 admin?all('profiles',q=>q.order('id')):Promise.resolve([])
 ]);
 if(token!==epoch||(await session())?.id!==u.id||token!==epoch)return;
 model={uid:u.id,admin,markets,options,tickets,balance:points.reduce((s,p)=>s+p.delta,0),people:new Map(profiles.map(p=>[p.id,p.display_name||p.username||'Membre']))};
 render();
 }catch(e){if(token!==epoch)return;model=null;badge.textContent='';content.replaceChildren(h('p','fb-muted','FIVE BET indisponible.'));status.textContent=e.message||String(e);}
}
function marketCard(p,m){const a=el(p,'article','fb-market'), head=el(a,'div','fb-line');el(head,'h3','',m.title);el(head,'span','fb-chip '+(isOpen(m)?'live':''),isOpen(m)?'OUVERT':statuses[m.status==='open'?'closed':m.status]);if(m.description)el(a,'p','fb-description',m.description);el(a,'p','fb-muted','Clôture : '+date(m.ends_at)+' · '+m.min_stake+'–'+m.max_stake+' PC par pari');
 const options=model.options.filter(o=>o.market_id===m.id);const grid=el(a,'div','fb-odds');
 let selected=null, request=null;const choices=[];
 const slip=el(a,'div','fb-slip');slip.hidden=true;
 const selection=el(slip,'strong','','');const stake=field(slip,'Mise (PC)','number',m.min_stake,{min:m.min_stake,max:m.max_stake,step:1});const estimate=el(slip,'p','fb-estimate','');
 function calc(){const v=Number(stake.value);estimate.textContent='Retour potentiel : '+fmt(selected&&Number.isInteger(v)&&v>0?Math.floor(v*Math.round(Number(selected.odds)*100)/100):0)+' PC (mise comprise)';}
 function resetRequest(){request=null;calc()}
 stake.oninput=resetRequest;
 for(const o of options){const b=el(grid,'button','fb-odd');b.type='button';el(b,'span','',o.label);el(b,'strong','',odds(o.odds));if(o.winner===true)el(b,'small','fb-win','Gagnant');b.disabled=!isOpen(m);b.setAttribute('aria-pressed','false');choices.push(b);b.onclick=()=>{selected=o;request=null;slip.hidden=false;selection.textContent=o.label+' · Cote '+odds(o.odds);choices.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));calc()};}
 button(slip,'Confirmer mon ticket',async()=>{if(!selected||!isOpen(m)||!stake.checkValidity()||!Number.isInteger(Number(stake.value)))throw Error('Mise ou choix invalide.');const v=Number(stake.value);if(v>model.balance)throw Error('Solde de points insuffisant.');if(!confirm('Envoyer ce ticket de '+v+' PC pour '+selected.label+' ? La mise sera débitée.'))return;if(!request)request=crypto.randomUUID();check(await db.rpc('five_bet_place',{p_id:request,p_market:m.id,p_option:selected.id,p_stake:v,p_odds:Number(selected.odds)}));request=null;await refresh();if(typeof notify==='function')notify('Ticket envoyé : en attente de validation.');});
 if(model.admin&&['open','closed'].includes(m.status)){
 const ctl=el(a,'details','fb-admin');el(ctl,'summary','','Gérer ce pari');
 if(isOpen(m)){
  button(ctl,'Fermer les mises',async()=>{if(!confirm('Fermer définitivement les mises ?'))return;await rpc('close',m.id);await refresh()},'secondary');
  for(const o of options){const row=el(ctl,'div','fb-edit-odds');const v=field(row,o.label+' – Cote','number',o.odds,{min:1.01,max:100,step:.01});button(row,'Modifier',async()=>{if(!v.checkValidity())throw Error('Cote invalide.');await rpc('odds',m.id,null,{option_id:o.id,odds:Number(v.value)});await refresh()},'secondary');}
 }else{
  el(ctl,'p','fb-muted','Sélectionne les choix gagnants. Les tickets encore en attente seront remboursés.');
  const winners=[];for(const o of options){const l=el(ctl,'label','fb-check');const c=el(l,'input');c.type='checkbox';el(l,'span','',o.label);winners.push([c,o.id]);}
  button(ctl,'Publier le résultat',async()=>{const ids=winners.filter(([c])=>c.checked).map(([,id])=>id);if(!ids.length)throw Error('Sélectionne au moins un gagnant.');if(!confirm('Publier le résultat et créditer les tickets gagnants ? Cette décision est définitive.'))return;await rpc('settle',m.id,null,{winners:ids});await refresh();});
 }
 button(ctl,'Annuler et rembourser',async()=>{if(!confirm('Annuler le pari et rembourser les mises en cours ?'))return;await rpc('cancel',m.id);await refresh()},'danger');
 }
}
function ticketCard(p,t,admin=false){const m=getMarket(t.market_id),o=getOption(t.option_id);const a=el(p,'article','fb-ticket');const line=el(a,'div','fb-line');el(line,'strong','',m?.title||'Pari');el(line,'span','fb-chip '+t.status,statuses[t.status]);const desc=el(a,'p','');if(admin){const name=h('span','',model.people.get(t.user_id)||'Membre');window.FiveClubShop?.name(name,t.user_id);desc.append(name,document.createTextNode(' · '))}desc.append(document.createTextNode((o?.label||'Choix')+' · Cote '+odds(t.odds)));el(a,'small','fb-muted',date(t.created_at)+' · Mise : '+fmt(t.stake)+' PC');el(a,'p','fb-estimate',['pending','accepted'].includes(t.status)?'Retour potentiel : '+fmt(Math.floor(t.stake*Math.round(Number(t.odds)*100)/100))+' PC':'Retour : '+fmt(t.payout)+' PC');
 if(admin&&t.status==='pending'){const buttons=el(a,'div','fb-actions');button(buttons,'Accepter',async()=>{await rpc('accept',t.market_id,t.id);await refresh()});button(buttons,'Refuser et rembourser',async()=>{if(!confirm('Refuser et rembourser ce ticket ?'))return;await rpc('refuse',t.market_id,t.id);await refresh()},'danger');}
}
function adminForm(p){const a=pane(p,'Créer un pari');const title=field(a,'Question / intitulé','text','',{maxLength:150,required:true});const desc=field(a,'Description (facultative)','textarea','',{maxLength:2000,rows:3});const close=field(a,'Date et heure de clôture','datetime-local','',{required:true});const limits=el(a,'div','fb-two');const min=field(limits,'Mise minimale (PC)','number',5,{min:1,max:1000,step:1,required:true}),max=field(limits,'Plafond total par membre (PC)','number',100,{min:1,max:1000,step:1,required:true});const rows=el(a,'div','fb-option-rows'),entries=[];
 function add(){if(entries.length>=24)return;const row=el(rows,'div','fb-edit-odds');const name=field(row,'Choix','text','',{maxLength:100,required:true}),price=field(row,'Cote','number','2.00',{min:1.01,max:100,step:.01,required:true});const entry={row,name,price};entries.push(entry);const del=el(row,'button','fb-btn secondary','Retirer');del.type='button';del.onclick=()=>{if(entries.length<=2)return;entries.splice(entries.indexOf(entry),1);row.remove()};}
 add();add();const more=el(a,'button','fb-btn secondary','+ Ajouter un choix');more.type='button';more.onclick=add;
 button(a,'Publier le pari',async()=>{if(!title.value.trim()||!close.value||!min.checkValidity()||!max.checkValidity()||Number(min.value)>Number(max.value)||entries.some(e=>!e.name.value.trim()||!e.price.checkValidity()))throw Error('Vérifie les champs et les cotes.');await rpc('create',null,null,{title:title.value.trim(),description:desc.value.trim(),ends_at:new Date(close.value).toISOString(),min_stake:Number(min.value),max_stake:Number(max.value),options:entries.map(e=>({label:e.name.value.trim(),odds:Number(e.price.value)}))});await refresh()});
}
function render(){content.replaceChildren();if(!model)return;badge.textContent=fmt(model.balance)+' PC';const hero=el(content,'div','fb-hero');el(hero,'div','fb-brand','FIVE BET');el(hero,'span','fb-balance',fmt(model.balance)+' PC');el(content,'p','fb-muted','Jeu de pronostics du club · Points fictifs uniquement, sans achat, conversion, retrait ni récompense monétaire.');button(content,'Actualiser les paris et mon solde',refresh,'secondary');
 const active=pane(content,'Paris disponibles');const markets=model.markets.filter(m=>['open','closed'].includes(m.status));if(!markets.length)el(active,'p','fb-muted','Aucun pari disponible.');markets.forEach(m=>marketCard(active,m));
 const mine=pane(content,'Mes tickets');const own=model.tickets.filter(t=>t.user_id===model.uid);if(!own.length)el(mine,'p','fb-muted','Aucun ticket.');own.forEach(t=>ticketCard(mine,t));
 const done=model.markets.filter(m=>['settled','cancelled'].includes(m.status));if(done.length){const history=el(content,'details','fb-panel');el(history,'summary','','Résultats et paris terminés');done.forEach(m=>marketCard(history,m))}
 if(model.admin){const admin=pane(content,'Administration FIVE BET');adminForm(admin);const tickets=pane(admin,'Tickets des membres');const controls=el(tickets,'div','fb-actions');const s=el(controls,'select','fb-select');for(const [v,label] of [['pending','En attente'],['all','Tous les tickets'],['accepted','Acceptés'],['won','Gagnants'],['lost','Perdus'],['refused','Refusés'],['refunded','Remboursés']]){const opt=el(s,'option','',label);opt.value=v}const list=el(tickets,'div');function paint(){list.replaceChildren();const a=model.tickets.filter(t=>s.value==='all'||s.value===t.status);if(!a.length)el(list,'p','fb-muted','Aucun ticket.');a.forEach(t=>ticketCard(list,t,true))}s.onchange=paint;paint();}
}
fold.addEventListener('toggle',()=>{if(fold.open)refresh()});
let authUid;db.auth.onAuthStateChange((event,s)=>{if(event==='TOKEN_REFRESHED'||event==='USER_UPDATED')return;const next=s?.user?.id||null;if(authUid===next)return;authUid=next;epoch++;model=null;badge.textContent='';content.replaceChildren();status.textContent='';setTimeout(refresh,0)});
refresh();
})();
