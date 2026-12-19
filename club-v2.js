/* V2 uses existing authenticated club state. Demo mode is available only in v2-demo.html. */
(() => {
'use strict';
const demo=document.body.dataset.v2Demo==='true';
const src=()=>demo?demoState:state;
const demoState={user:{id:'demo'},profile:{display_name:'Membre démo'},isAdmin:true,realAdmin:true,players:[{id:'p1',account_id:'demo',display_name:'Membre démo',overall:82,goals:8,assists:5,pace:80,shooting:82,passing:83,dribbling:78,defending:62,physical:81},{id:'p2',display_name:'Joueur exemple',overall:79,goals:6,assists:8,pace:85,shooting:75,passing:89,dribbling:84,defending:58,physical:71}],matches:[]};
const kinds={news:'Actualités',notification:'Notifications',gallery:'Galerie',poll:'Sondages',shop:'Boutique PC',objective:'Objectifs quotidiens',badge:'Badges',season:'Saisons',hall:'Hall of Fame'};
const menus={home:['⌂','Accueil'],club:['⚽','Club'],social:['☏','Social'],play:['✦','Défis & PC'],profile:['◎','Profil'],admin:['⚙','Gestion']};
const groups={club:[['awards','TOP 6 & votes'],['matchs','Matchs'],['resultats','Résultats'],['equipe','Équipes'],['cartes','Cartes'],['classement','Classement'],['compare','Comparateur'],['season','Saisons'],['hall','Hall of Fame']],social:[['chat','Chat'],['news','Actualités'],['gallery','Galerie'],['poll','Sondages'],['notification','Notifications']],play:[['defis','Défis'],['five-bet','FIVE BET'],['shop','Boutique PC'],['objective','Objectifs']],profile:[['me','Mon profil'],['badge','Badges'],['install','Installer l’appli']]};
const titles={home:'Vestiaire',admin:'Centre de gestion',chat:'Chat du club',me:'Mon profil',compare:'Comparateur de joueurs',install:'Installer Five Rouen Club',awards:'Player Awards'};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const q=(s)=>document.querySelector(s), id=(s)=>document.getElementById(s);
const card=(title,style='')=>{const c=el('article','v2-card '+style);if(title)c.append(el('h2','',title));return c};
const grid=()=>el('div','v2-grid');
const button=(txt,fn,cls='')=>{const b=el('button','v2-btn '+cls,txt);b.type='button';b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){message(e.message||'Action impossible.')}finally{b.disabled=false}});return b};
const row=(c,label,extra)=>{const r=el('div','v2-row');r.append(el('strong','',label));if(extra)r.append(extra);c.append(r);return r};
const clean=x=>String(x??'');
const money=x=>new Intl.NumberFormat('fr-FR').format(Number(x)||0);
const formatDate=x=>new Date(x).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const err=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const own=()=>model.activity.filter(x=>x.user_id===src().user?.id);
const xp=()=>own().reduce((a,r)=>a+Number(r.xp||0),0)+model.validated*50;
const level=()=>1+Math.floor(xp()/100);
const active=(k)=>model.content.filter(c=>c.kind===k&&c.active);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let model={uid:null,admin:false,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false}, route='home', tab='home', gen=0, refreshTimer=0, adminKind='news', editId=null;
const nav=el('nav','v2-nav');nav.setAttribute('aria-label','Navigation du club');
const heading=el('div','v2-heading'), title=el('h1'), subtitle=el('p'), titleBlock=el('div'), tag=el('span','v2-version','FIVE ROUEN CLUB · V2');
titleBlock.append(title,subtitle);heading.append(titleBlock,tag);
const tabs=el('div','v2-tabs');tabs.setAttribute('aria-label','Rubriques');
const host=el('div','v2-content');host.id='v2Content';
const dash=el('div','v2-content');dash.id='v2Dashboard';
const bar=el('div','v2-notice');bar.hidden=true;bar.setAttribute('role','status');
const main=q('main');document.body.classList.add('v2');document.body.append(nav);main.prepend(heading,tabs,bar,dash);main.append(host);
function message(t){bar.textContent=t;bar.hidden=false;clearTimeout(message.timer);message.timer=setTimeout(()=>bar.hidden=true,7000)}
function goto(a,b){if(a==='admin'&&!src().isAdmin)a='home';route=a;tab=b||(groups[a]?.[0][0]||a);if(a==='club'&&!b)tab='equipe';if(a==='social'&&!b)tab='chat';if(a==='play'&&!b)tab='defis';paint();window.scrollTo({top:0,behavior:'auto'});if(!demo&&src().user){try{sessionStorage.setItem('five-v2-route:'+src().user.id,JSON.stringify([route,tab]))}catch{}}}
function link(txt,a,b){return button(txt,()=>goto(a,b))}
const legacy={'chat':'clubChat','defis':'fold-defis','five-bet':'fold-five-bet','matchs':'fold-matchs','resultats':'fold-resultats','equipe':'fold-equipe','cartes':'fold-cartes','classement':'fold-classement'};
function paint(){
 const s=src(), member=!!s.user;document.body.dataset.profileTheme=model.profile?.theme||'vert';
 document.body.classList.toggle('v2-member',member);
 if(!member){route='home';tab='home'}
 if(route==='admin'&&!s.isAdmin){route='home';tab='home';editId=null}
 nav.replaceChildren(el('div','v2-nav-title','Vestiaire'));
 for(const [key,[icon,label]] of Object.entries(menus)){if(key==='admin'&&!s.isAdmin)continue;const b=el('button');b.type='button';b.setAttribute('aria-current',key===route?'page':'false');b.append(el('span','v2-icon',icon),el('span','',label));b.onclick=()=>goto(key);nav.append(b)}
 const sb=el('div','v2-side-bottom');sb.append(el('div','v2-nav-title','Application'),link('Installer sur mobile','profile','install'));nav.append(sb);
 title.textContent=titles[tab]||kinds[tab]||groups[route]?.find(x=>x[0]===tab)?.[1]||titles[route]||'Five Rouen Club';
 subtitle.textContent=route==='home'?(member?'Salut '+(s.profile?.display_name||'joueur')+' !':'Le club, sur ton téléphone et ton ordinateur.'):route==='admin'?'Pilote le club en un seul endroit.':'';
 tabs.replaceChildren();tabs.hidden=!member||!groups[route];
 if(!tabs.hidden)for(const [k,l] of groups[route]){const b=link(l,route,k);b.setAttribute('aria-current',k===tab?'page':'false');tabs.append(b)}
 const home=id('homeFold');if(home){home.hidden=route!=='home';home.open=route==='home'}
 const wrap=q('.club-chat-wrap');if(wrap)wrap.hidden=!(member&&tab==='chat');
 for(const [key,elementId] of Object.entries(legacy)){if(key==='chat')continue;const a=id(elementId);if(a){a.hidden=!(member&&tab===key);a.open=!a.hidden}}
 const foldlist=q('.club-fold-list');if(foldlist)foldlist.hidden=!member||!legacy[tab]||tab==='chat';
 dash.hidden=!member||route!=='home';host.hidden=!member||route==='home'||(!demo&&!!legacy[tab]);
 if(!member){dash.replaceChildren();host.replaceChildren();return}
 if(route==='home')dashboard();else if(!host.hidden){host.replaceChildren();if(demo&&legacy[tab]){const g=grid(),c=card('Module existant','full');c.append(el('p','','Cet écran sera connecté aux fonctionnalités déjà en production dans la version du dépôt. La démonstration ne modifie aucune donnée.'),link('Retour au vestiaire','home'));g.append(c);host.append(g)}else if(route==='admin')admin();else if(tab==='me')profile();else if(tab==='compare')compare();else if(tab==='install')install();else if(tab==='awards')awards();else contentView(tab)}
}
function dashboard(){
 dash.replaceChildren();const g=grid();const s=src(), greeting=card('Bienvenue dans ton vestiaire','wide v2-hero-panel');
 greeting.append(el('span','v2-chip',active('season')[0]?.title||'FIVE ROUEN CLUB'),el('p','','Retrouve tes performances, tes défis et les dernières nouvelles.'),link('Voir les TOP 6','club','awards'));g.append(greeting);
 const pc=card('Mes Points de classe','metric');pc.append(el('strong','v2-number',model.balance===null?'—':money(model.balance)+' PC'),link('Mes défis','play','defis'));g.append(pc);
 const prog=card('Progression','metric');prog.append(el('strong','v2-number','Niv. '+level()),progress(xp()%100),el('small','',money(xp())+' XP · '+(100-xp()%100)+' XP avant le niveau suivant'),link('Mon profil','profile','me'));g.append(prog);
 const next=card('Prochain rendez-vous');const m=s.matches.filter(m=>m.status!=='completed'&&new Date(m.starts_at)>=new Date()).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at))[0];next.append(el('h3','',m?.title||'À confirmer'),el('p','',m?formatDate(m.starts_at)+' · '+(m.venue||'Lieu à confirmer'):'Aucun prochain match annoncé.'),link('Calendrier','club','matchs'));g.append(next);
 const n=card('À la une');const latest=active('news')[0]||active('notification')[0];n.append(el('h3','',latest?.title||'Actualités du club'),el('p','',latest?.body||'Les annonces du club apparaîtront ici.'),link('Voir les actualités','social','news'));g.append(n);
 const obj=card('Objectifs du jour','half');const list=active('objective');for(const c of list.slice(0,3))row(obj,c.title,el('span','v2-chip',own().some(a=>a.content_id===c.id&&a.period===today())?'✓ Terminé':'+'+(c.payload?.xp||0)+' XP'));if(!list.length)obj.append(el('p','','Aucun objectif publié.'));obj.append(link('Voir les objectifs','play','objective'));g.append(obj);
 const social=card('Le groupe','half');social.append(el('p','','Discute avec les joueurs, partage les moments du club et réponds aux sondages.'),link('Ouvrir le chat','social','chat'),link('Sondages','social','poll'));g.append(social);
 if(!model.ready&&!demo)g.append(statusCard('Nouveaux modules'));
 dash.append(g);
}
function progress(n){const p=el('div','v2-progress'),i=el('i');i.style.width=Math.max(0,Math.min(100,n))+'%';p.append(i);return p}
function statusCard(t){const c=card(t,'full');c.append(el('p','',model.loading?'Chargement…':model.error||'Les nouveaux modules seront disponibles après activation de la migration V2.'));return c}
function awards(){const g=grid(),c=card('Les six meilleurs joueurs','full');c.append(el('p','','Vote pour les meilleurs joueurs du match, consulte le podium et les résultats des votes.'));const a=el('a','v2-btn primary','Accéder aux Player Awards');a.href='./awards.html';a.target='_top';c.append(a,link('Voir la une du club','home'));g.append(c);host.append(g)}
function profile(){
 const g=grid(),s=src(),p=s.players.find(x=>x.account_id===s.user.id),c=card(s.profile?.display_name||'Mon profil','wide');if(p?.photo_path&&!demo){const img=el('img','v2-profile-face');img.src=photoUrl(p.photo_path);img.alt='Photo du joueur';c.append(img)}
 c.append(el('span','v2-chip','Niveau '+level()),el('strong','v2-number',money(xp())+' XP'),progress(xp()%100));if(p)row(c,'Note générale',el('b','',p.overall+' GEN'));if(p)row(c,'Buts / passes',el('b','',(p.goals||0)+' / '+(p.assists||0)));else c.append(el('p','','Demande à un admin de relier ta carte joueur à ton compte.'));g.append(c);
 const b=card('Mes PC','metric');b.append(el('strong','v2-number',model.balance===null?'—':money(model.balance)),link('Boutique','play','shop'));g.append(b);
 if(model.ready){const f=card('Personnaliser mon profil','half'),form=el('form','v2-form'),bio=field(form,'Bio','textarea',model.profile?.bio||'',false),style=field(form,'Style de profil','select',model.profile?.theme||'vert',true,[['vert','Vert club'],['argent','Argent'],['or','Or']]);bio.maxLength=280;form.append(submit('Enregistrer',async()=>{if(!demo)err(await db.from('club_v2_profiles').upsert({user_id:s.user.id,bio:bio.value,theme:style.value},{onConflict:'user_id'}));else model.profile={bio:bio.value,theme:style.value};message('Profil enregistré.');await refresh(true)}));f.append(form);g.append(f)}else g.append(statusCard('Personnalisation'));
 const badges=card('Mes badges et récompenses','half');const owned=own().filter(a=>['badge','purchase'].includes(a.action));for(const a of owned){const item=model.content.find(c=>c.id===a.content_id);row(badges,item?.title||'Récompense',el('span','v2-chip',a.action==='badge'?'Badge':'Possédé'))}if(!owned.length)badges.append(el('p','','Aucun badge ou article acquis.'));g.append(badges);host.append(g)
}
function compare(){const g=grid(),c=card('Comparaison des performances','full'),players=src().players;if(players.length<2){c.append(el('p','','Il faut au moins deux joueurs pour comparer leurs statistiques.'));g.append(c);host.append(g);return}
 const a=el('select','v2-compare-select'),b=el('select','v2-compare-select'),box=el('div');a.setAttribute('aria-label','Premier joueur');b.setAttribute('aria-label','Deuxième joueur');for(const p of players){for(const select of [a,b]){const o=el('option','',p.display_name);o.value=p.id;select.append(o)}}b.selectedIndex=1;c.append(a,b,box);const draw=()=>{box.replaceChildren();const pa=players.find(p=>p.id===a.value),pb=players.find(p=>p.id===b.value);for(const [key,label] of [['overall','GEN'],['pace','Vitesse'],['shooting','Tir'],['passing','Passe'],['dribbling','Dribble'],['defending','Défense'],['physical','Physique'],['goals','Buts'],['assists','Passes D.']]){const x=Number(pa[key]||0),y=Number(pb[key]||0),max=Math.max(key==='goals'||key==='assists'?1:100,x,y),r=el('div','v2-stat-bar'),i=el('i'),j=el('i'),ib=el('b'),jb=el('b');ib.style.width=x/max*100+'%';jb.style.width=y/max*100+'%';i.append(ib);j.append(jb);r.append(el('span','',x),i,el('strong','',label),j,el('span','',y));box.append(r)}};a.onchange=b.onchange=draw;draw();g.append(c);host.append(g)}
function install(){const g=grid(),c=card('Sur ton téléphone','full');c.append(el('h3','','iPhone (Safari)'),el('p','','Ouvre le site dans Safari → Partager → Sur l’écran d’accueil → Ajouter.'),el('h3','','Android (Chrome)'),el('p','','Ouvre le site → menu ⋮ → Installer l’application / Ajouter à l’écran d’accueil.'),el('p','','Les notifications du club sont consultables dans Social → Notifications.'));if(!demo){const a=el('a','v2-btn','APK Android');a.href='https://betadrop.app/i/eC5xKJ';a.target='_blank';a.rel='noopener noreferrer';c.append(a)}g.append(c);host.append(g)}
function contentView(kind){
 const g=grid();if(!model.ready){g.append(statusCard(kinds[kind]||'Module'));host.append(g);return}
 let items=kind==='badge'?model.content.filter(c=>c.kind===kind&&own().some(a=>a.content_id===c.id&&a.action==='badge')):active(kind);
 if(kind==='objective'){const c=card('Chaque jour','full');c.append(el('p','','Les objectifs vérifiés donnent de l’XP. Ils se renouvellent à minuit (heure de Paris).'));g.append(c)}
 if(kind==='shop'){const c=card('Mon solde','full');c.append(el('strong','v2-number',money(model.balance)+' PC'),el('p','','Les PC sont fictifs, sans valeur monétaire. Achats définitifs et limités à un exemplaire par article.'));g.append(c)}
 if(!items.length){const c=card(kinds[kind]||'Module','full');c.append(el('p','',kind==='badge'?'Tes badges apparaîtront ici après attribution.':'Rien de publié pour le moment.'));g.append(c)}
 for(const item of items){const c=card(item.title,kind==='news'||kind==='notification'?'half':'');c.append(el('small','',formatDate(item.created_at)));if(item.body)c.append(el('p','',item.body));
  const p=item.payload||{}, completed=own().find(a=>a.content_id===item.id&&(kind!=='objective'||a.period===today()));
  if(kind==='gallery'&&p.path&&!demo){const slot=el('div');c.append(slot);const ticket=gen;db.storage.from('club-v2-gallery').createSignedUrl(p.path,300).then(r=>{if(!r.error&&ticket===gen&&slot.isConnected){const media=el(p.mime?.startsWith('video/')?'video':'img');media.src=r.data.signedUrl;if(media.tagName==='VIDEO'){media.controls=true;media.preload='metadata'}else{media.alt=item.title;media.loading='lazy'}slot.append(media)}})}
  if(kind==='poll'){for(const [i,opt] of (p.options||[]).entries()){const count=model.polls[item.id]?.[i]||0;const r=row(c,opt,button(completed?' '+count+' vote(s)':'Voter',()=>act(item,'poll',i)));if(completed)r.querySelector('button').disabled=true}if(completed)c.append(el('small','','✓ Ton vote est enregistré.'))}
  if(kind==='shop'){const b=button(completed?'✓ Possédé':'Acheter · '+money(p.cost)+' PC',async()=>{if(confirm('Acheter cet article pour '+p.cost+' PC ?'))await act(item,'purchase')},'primary');b.disabled=!!completed||model.balance<p.cost;c.append(b)}
  if(kind==='objective'){c.append(el('span','v2-chip','+'+p.xp+' XP'));const b=button(completed?'✓ Terminé aujourd’hui':'Valider mon objectif',()=>act(item,'objective'),'primary');b.disabled=!!completed;c.append(b)}
  if(kind==='season'){
   c.append(el('small','',(p.starts||'')+' → '+(p.ends||'')));const stats=el('div','v2-season-stats');c.append(button('Classement de la saison',async()=>{
   const entries=demo?[]:err(await db.rpc('club_v2_season_stats',{p_season:item.id}));stats.replaceChildren(el('p','','Classement des TOP 6 publiés sur cette période · participations et voix.'));if(!entries.length)stats.append(el('p','','Aucun résultat publié pour cette saison.'));
    for(const [i,r] of entries.entries())row(stats,(i+1)+'. '+r.display_name,el('small','',r.top_six+' TOP 6 · '+r.awards_votes+' voix · '+r.matches_played+' matchs'));
   }),stats);
  }
  g.append(c)
 }host.append(g)
}
async function act(item,action,choice=null){
 if(!model.ready)throw Error('Module non activé.');
 if(demo){const period=action==='objective'?today():'once';if(own().some(a=>a.content_id===item.id&&a.period===period))throw Error('Action déjà effectuée.');if(action==='purchase'){if(model.balance<item.payload.cost)throw Error('Solde insuffisant.');model.balance-=item.payload.cost}if(action==='poll'){const a=model.polls[item.id]||{};a[choice]=(a[choice]||0)+1;model.polls[item.id]=a}model.activity.push({user_id:'demo',content_id:item.id,action,period,xp:action==='objective'?item.payload.xp:0,choice})}
 else err(await db.rpc('club_v2_act',{p_content:item.id,p_action:action,p_choice:choice}));
 message('Action enregistrée.');await refresh(true)
}
function field(form,label,type,value='',required=true,options=[]){const l=el('label','',label),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='select'){for(const [key,name] of options){const o=el('option','',name);o.value=key;input.append(o)}}else if(type!=='textarea')input.type=type;if(type!=='file')input.value=value;input.required=required;l.append(input);form.append(l);return input}
function submit(txt,fn){const b=el('button','v2-btn primary',txt);b.type='submit';b.addEventListener('click',async(e)=>{e.preventDefault();const f=b.closest('form');if(!f.reportValidity()||b.disabled)return;b.disabled=true;try{await fn()}catch(e){message(e.message||'Erreur.')}finally{b.disabled=false}});return b}
function admin(){
 if(!src().isAdmin)return;
 const g=grid(),quick=card('Gestion du club','full'),links=el('div','v2-admin-links');
 for(const [ico,l,a,b] of [['⌂','Une & Top 6','home','home'],['☏','Modérer le chat / notice','social','chat'],['⚽','Équipes & joueurs','club','equipe'],['▣','Cartes & photos','club','cartes'],['▦','Matchs & résultats','club','matchs'],['★','Votes et Awards','club','awards'],['✦','Défis & points','play','defis'],['↗','Paris et tickets','play','five-bet']]){const x=el('button','v2-admin-link');x.append(el('span','',ico),document.createTextNode(l));x.onclick=()=>goto(a,b);links.append(x)}quick.append(links);g.append(quick);
 if(!model.ready){g.append(statusCard('Gestion des nouveaux modules'));host.append(g);return}
 const selector=card('Publications et récompenses','full'),select=el('div','v2-tabs');for(const [k,l] of Object.entries(kinds)){const b=button(l,()=>{adminKind=k;editId=null;paint()});b.setAttribute('aria-current',adminKind===k?'page':'false');select.append(b)}selector.append(select);g.append(selector);
 const editor=card(editId?'Modifier '+kinds[adminKind]:'Créer · '+kinds[adminKind],'half'),form=el('form','v2-form'),old=model.content.find(c=>c.id===editId),payload=old?.payload||{};
 const title=field(form,'Titre','text',old?.title||'');title.maxLength=120;const body=field(form,'Description','textarea',old?.body||'',false);body.maxLength=3000;
 let special=null,extra=null;
 if(adminKind==='poll')special=field(form,'Choix (un par ligne, 2 à 8)','textarea',(payload.options||[]).join('\n'));
 if(adminKind==='shop'){special=field(form,'Prix en PC','number',payload.cost||10);special.min=1;special.max=100000}
 if(adminKind==='objective'){special=field(form,'XP attribués','number',payload.xp||10);special.min=1;special.max=100;extra=field(form,'Condition vérifiée','select',payload.rule||'checkin',true,[['checkin','Connexion / présence quotidienne'],['reward','Collecter ses 5 PC aujourd’hui'],['challenge','Défi validé aujourd’hui']])}
 if(adminKind==='season'){special=field(form,'Début','date',payload.starts||'');extra=field(form,'Fin','date',payload.ends||'')}
 if(adminKind==='gallery'){special=field(form,'Photo ou vidéo privée (50 Mo max)','file','',!payload.path&&!demo);special.accept='image/jpeg,image/png,image/webp,video/mp4,video/webm';}
 form.append(submit(editId?'Enregistrer les modifications':'Publier',async()=>{
   if(!src().isAdmin)throw Error('Mode admin requis.');
   let data={kind:adminKind,title:title.value.trim(),body:body.value.trim(),payload:{},active:old?.active??true},uploaded=null;
   if(adminKind==='poll'){const options=special.value.split('\n').map(x=>x.trim()).filter(Boolean);if(options.length<2||options.length>8||new Set(options).size!==options.length||options.some(x=>x.length>100))throw Error('Entre 2 et 8 choix uniques de 100 caractères max.');data.payload={options}}
   if(adminKind==='shop')data.payload={cost:Number(special.value)};
   if(adminKind==='objective')data.payload={xp:Number(special.value),rule:extra.value};
   if(adminKind==='season'){if(extra.value<special.value)throw Error('Dates invalides.');data.payload={starts:special.value,ends:extra.value}}
   if(adminKind==='gallery'){data.payload=payload;const f=special.files[0];if(f&&!demo){if(f.size>50*1024*1024||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(f.type))throw Error('Fichier non accepté.');uploaded=src().user.id+'/'+crypto.randomUUID();err(await db.storage.from('club-v2-gallery').upload(uploaded,f,{contentType:f.type,upsert:false}));data.payload={path:uploaded,mime:f.type}}}
   try{if(demo){if(old)Object.assign(old,data);else model.content.unshift({...data,id:crypto.randomUUID(),created_at:new Date().toISOString()})}else if(old)err(await db.from('club_v2_content').update({title:data.title,body:data.body,payload:data.payload,active:data.active}).eq('id',old.id).select('id').single());else err(await db.from('club_v2_content').insert(data).select('id').single())}catch(e){if(uploaded)await db.storage.from('club-v2-gallery').remove([uploaded]);throw e}
   if(!demo&&uploaded&&payload.path)await db.storage.from('club-v2-gallery').remove([payload.path]);
   editId=null;message('Publication enregistrée.');await refresh(true)
 }));if(editId)form.append(button('Annuler',()=>{editId=null;paint()}));editor.append(form);g.append(editor);
 const list=card('Publications existantes','half');for(const item of model.content.filter(c=>c.kind===adminKind)){const r=row(list,item.title+' · '+(item.active?'Publié':'Archivé'));r.append(button('Modifier',()=>{editId=item.id;paint()}),button(item.active?'Archiver':'Republier',async()=>{if(demo)item.active=!item.active;else err(await db.from('club_v2_content').update({active:!item.active}).eq('id',item.id).select('id').single());await refresh(true)}))}g.append(list);
 const awards=card('Attribuer de l’XP ou un badge','full'),af=el('form','v2-form');const members=model.members.map(m=>[m.id,m.display_name||m.username||m.id]);if(members.length){const who=field(af,'Membre','select',members[0][0],true,members),kind=field(af,'Type','select','xp',true,[['xp','XP'],['badge','Badge']]),amount=field(af,'XP (1 à 1000)','number',10),badge=field(af,'Badge','select',active('badge')[0]?.id||'',false,active('badge').map(x=>[x.id,x.title])),reason=field(af,'Motif','text','',true);amount.min=1;amount.max=1000;reason.maxLength=120;af.append(submit('Attribuer',async()=>{if(kind.value==='badge'&&!badge.value)throw Error('Crée d’abord un badge.');if(demo){model.activity.push({user_id:who.value,content_id:kind.value==='badge'?badge.value:null,action:kind.value,xp:kind.value==='xp'?Number(amount.value):0,period:'manual'})}else err(await db.rpc('club_v2_grant',{p_user:who.value,p_badge:kind.value==='badge'?badge.value:null,p_xp:kind.value==='xp'?Number(amount.value):0,p_reason:reason.value,p_request:crypto.randomUUID()}));message('Attribution enregistrée.');await refresh(true)}));awards.append(af)}else awards.append(el('p','','Aucun membre chargé.'));g.append(awards);
 const audit=card('Historique des récompenses','full');const records=(demo?model.activity:model.adminActivity).filter(x=>['purchase','badge','xp','objective'].includes(x.action));
 const memberNames=Object.fromEntries(model.members.map(m=>[m.id,m.display_name||m.username||'Membre']));const itemNames=Object.fromEntries(model.content.map(c=>[c.id,c.title]));
 audit.append(el('p','','Achats PC, objectifs et attributions. Les votes individuels ne sont pas affichés ici.'));
 if(!records.length)audit.append(el('p','','Aucune activité enregistrée.'));
 for(const a of records.slice(0,100)){const l=(memberNames[a.user_id]||'Membre')+' · '+({purchase:'Achat',badge:'Badge',xp:'XP',objective:'Objectif'}[a.action]);row(audit,l,el('small','',(itemNames[a.content_id]||a.reason||'')+(a.xp?' · +'+a.xp+' XP':'')+(a.created_at?' · '+formatDate(a.created_at):'')))}
 g.append(audit);host.append(g)
}
async function pages(table,build){const result=[];for(let start=0;;start+=500){const batch=err(await build(db.from(table).select('*')).range(start,start+499));result.push(...batch);if(batch.length<500)return result}}
async function refresh(force=false){
 if(demo){paint();return}const s=src(),u=s.user?.id,admin=s.isAdmin===true;if(!u){gen++;model={uid:null,admin:false,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false};paint();return}
 if(model.loading&&!force&&model.uid===u&&model.admin===admin)return;
 if(model.uid!==u||model.admin!==admin){model={uid:u,admin,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false};editId=null;try{const r=JSON.parse(sessionStorage.getItem('five-v2-route:'+u)||'null');if(r&&menus[r[0]]&&(r[0]!=='admin'||admin)){route=r[0];tab=r[1]}}catch{}}
 const token=++gen;model.loading=true;paint();
 try{
  const [points,validated]=await Promise.all([pages('club_class_points',q=>q.eq('user_id',u).order('id')),db.from('club_challenge_entries').select('id',{count:'exact',head:true}).eq('user_id',u).eq('status','approved')]);
  if(token!==gen)return;model.balance=points.reduce((n,r)=>n+Number(r.delta),0);model.validated=validated.error?0:validated.count||0;
  const [content,activity,prefs,polls,members,adminActivity]=await Promise.all([pages('club_v2_content',q=>q.order('created_at',{ascending:false}).order('id')),pages('club_v2_activity',q=>q.eq('user_id',u).order('id')),db.from('club_v2_profiles').select('bio,theme').eq('user_id',u).maybeSingle(),db.rpc('club_v2_poll_totals'),admin?pages('profiles',q=>q.order('id')):Promise.resolve([]),admin?pages('club_v2_activity',q=>q.order('created_at',{ascending:false}).order('id')):Promise.resolve([])]);
  if(token!==gen)return;model.content=content;model.activity=activity;model.profile=err(prefs);model.polls={};for(const r of err(polls)||[]){(model.polls[r.content_id]||={})[r.choice]=Number(r.total)}model.members=members;model.adminActivity=adminActivity;model.ready=true;model.error=''
 }catch(e){if(token!==gen)return;model.ready=false;model.error='Nouveaux modules non activés ou indisponibles. Les fonctions existantes restent accessibles.';console.warn('V2:',e.message)}
 finally{if(token===gen){model.loading=false;paint()}}
}
function queueRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refresh(),70)}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const hash=a.getAttribute('href').slice(1);const map={accueil:['home'],clubChat:['social','chat'],matchs:['club','matchs'],resultats:['club','resultats'],equipe:['club','equipe'],cartes:['club','cartes'],classement:['club','classement'],defis:['play','defis'],'five-bet':['play','five-bet']};if(map[hash]&&src().user){e.preventDefault();e.stopImmediatePropagation();goto(...map[hash])}},true);
if(demo){
 const seed=(kind,title,body,payload={})=>({id:'demo-'+kind,kind,title,body,payload,active:true,created_at:new Date().toISOString()});
 model={...model,uid:'demo',admin:true,ready:true,balance:125,validated:1,content:[seed('news','Le club passe à la V2','Bienvenue dans ton nouveau vestiaire !'),seed('poll','Quel maillot pour la prochaine session ?','Choisis ton préféré.',{options:['Noir','Vert','Blanc']}),seed('shop','Badge Supporter','Récompense virtuelle.',{cost:25}),seed('objective','Passer au vestiaire','Objectif de présence.',{xp:10,rule:'checkin'}),seed('season','Saison de démonstration','Les résultats restent dans l’historique.',{starts:'2026-12-01',ends:'2027-06-30'}),seed('badge','Esprit d’équipe','Récompense attribuée par l’admin.')],members:[{id:'demo',display_name:'Membre démo'}]};
 id('demoMode')?.addEventListener('click',()=>{demoState.isAdmin=!demoState.isAdmin;id('demoMode').textContent=demoState.isAdmin?'Mode utilisateur':'Mode admin';paint()});
}else{document.addEventListener('five-v2-state',()=>{const s=src();if(s.user?.id!==model.uid||s.isAdmin!==model.admin)queueRefresh();else if(route==='home')dashboard()});window.addEventListener('focus',()=>{if(route!=='admin'&&tab!=='me')queueRefresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&route!=='admin'&&tab!=='me')queueRefresh()});setInterval(()=>{if(src().user&&!document.hidden&&route!=='admin'&&tab!=='me')refresh()},60000)}
paint();queueRefresh()
})();
