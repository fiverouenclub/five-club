/* V2 uses existing authenticated club state. Demo mode is available only in v2-demo.html. */
(() => {
'use strict';
const demo=document.body.dataset.v2Demo==='true';
const src=()=>demo?demoState:state;
const demoState={user:{id:'demo'},profile:{display_name:'Membre démo'},isAdmin:true,realAdmin:true,players:[{id:'p1',account_id:'demo',display_name:'Membre démo',overall:82,goals:8,assists:5,pace:80,shooting:82,passing:83,dribbling:78,defending:62,physical:81},{id:'p2',display_name:'Joueur exemple',overall:79,goals:6,assists:8,pace:85,shooting:75,passing:89,dribbling:84,defending:58,physical:71}],matches:[]};
const kinds={news:'Actualités',notification:'Notifications',gallery:'Galerie',poll:'Sondages',shop:'Boutique PC',objective:'Objectifs quotidiens',badge:'Badges',season:'Saisons',hall:'Hall of Fame'};
const menus={home:['⌂','Accueil'],club:['⚽','Club'],social:['☏','Social'],play:['✦','Défis & PC'],shop:['◇','FIVE SHOP'],profile:['◎','Profil'],admin:['⚙','Gestion']};
const groups={club:[['awards','TOP 6 & votes'],['matchs','Matchs'],['resultats','Résultats'],['equipe','Équipes'],['collections','Cartes du club'],['classement','Classement'],['compare','Comparateur'],['season','Saisons'],['hall','Hall of Fame']],social:[['chat','Chat'],['news','Actualités'],['gallery','Galerie'],['poll','Sondages'],['notification','Notifications']],play:[['defis','Défis'],['five-bet','FIVE BET'],['wheel','Roue de la chance'],['shop','Boutique PC'],['objective','Objectifs']],shop:[['shop','Boutique PC']],profile:[['me','Mon profil'],['directory','Les membres'],['album','Mon album'],['badge','Badges'],['install','Installer l’appli']]};
const titles={home:'Vestiaire',admin:'Centre de gestion','card-studio':'FIVE CARD STUDIO','player-links':'Rattacher les cartes',collections:'Collections du club',album:'Mon album',chat:'Chat du club',me:'Mon profil',directory:'Les membres',member:'Profil joueur',compare:'Comparateur de joueurs',install:'Installer Five Rouen Club',awards:'Player Awards'};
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
let model={uid:null,admin:false,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false}, route='home', tab='home', gen=0, refreshTimer=0, adminKind='news', editId=null, adminSection='overview';
const nav=el('nav','v2-nav');nav.setAttribute('aria-label','Navigation du club');
const heading=el('div','v2-heading'), title=el('h1'), subtitle=el('p'), titleBlock=el('div'), tag=el('span','v2-version','FIVE ROUEN CLUB · V3.1');
titleBlock.append(title,subtitle);const homeChatAction=button('Chat du club →',()=>goto('social','chat'),'v4-chat-action');homeChatAction.hidden=true;heading.append(titleBlock,homeChatAction,tag);
const tabs=el('div','v2-tabs');tabs.setAttribute('aria-label','Rubriques');
const host=el('div','v2-content');host.id='v2Content';
const dash=el('div','v2-content');dash.id='v2Dashboard';
const bar=el('div','v2-notice');bar.hidden=true;bar.setAttribute('role','status');
const main=q('main');document.body.classList.add('v2','v3','v4');document.body.append(nav);
const homeChat=q('.club-chat-wrap'), homeFold=id('homeFold'), overview=el('div','v3-overview'), homeLayout=el('div','v3-home-layout'), univers=el('section','v4-univers');
overview.hidden=true;homeLayout.append(dash);if(homeChat){homeChat.hidden=true;homeLayout.prepend(homeChat)}
if(homeFold)main.prepend(heading,tabs,bar,homeFold,overview,univers,homeLayout);else main.prepend(heading,tabs,bar,overview,univers,homeLayout);main.append(host);
function message(t){bar.textContent=t;bar.hidden=false;clearTimeout(message.timer);message.timer=setTimeout(()=>bar.hidden=true,7000)}
function goto(a,b){if(a==='play'&&b==='shop')a='shop';if(a==='club'&&b==='cartes')b='collections';if(a==='admin'&&!src().isAdmin)a='home';route=a;tab=b||(groups[a]?.[0][0]||a);if(['club','social','play','profile'].includes(a)&&!b)tab='hub';paint();window.scrollTo({top:0,behavior:'auto'});if(!demo&&src().user){try{sessionStorage.setItem('five-v2-route:'+src().user.id,JSON.stringify([route,tab==='member'?'directory':tab]))}catch{}}}
function link(txt,a,b){return button(txt,()=>goto(a,b))}
function menuPreference(key,value){const k='five-menu:'+src().user?.id+':'+key;try{if(value!==undefined)localStorage.setItem(k,value?'1':'0');return localStorage.getItem(k)}catch{return null}}
const legacy={'chat':'clubChat','defis':'fold-defis','five-bet':'fold-five-bet','matchs':'fold-matchs','resultats':'fold-resultats','equipe':'fold-equipe','cartes':'fold-cartes','classement':'fold-classement'};
function paint(){
 const s=src(), member=!!s.user;document.body.dataset.profileTheme=model.profile?.theme||'vert';
 document.body.classList.toggle('v2-member',member);
 if(!member){route='home';tab='home'}
 if(route==='admin'&&!s.isAdmin){route='home';tab='home';editId=null;adminSection='overview'}
 if(route==='play'&&tab==='shop')route='shop';
 document.body.classList.toggle('v3-nav-collapsed',member&&menuPreference('collapsed')==='1');
 const collapse=el('button','v3-collapse','☰');collapse.type='button';collapse.setAttribute('aria-label','Réduire ou agrandir le menu');collapse.setAttribute('aria-expanded',menuPreference('collapsed')!=='1'?'true':'false');collapse.onclick=()=>{const next=menuPreference('collapsed')!=='1';menuPreference('collapsed',next);document.body.classList.toggle('v3-nav-collapsed',next);collapse.setAttribute('aria-expanded',next?'false':'true')};
 nav.replaceChildren(el('div','v2-nav-title','Navigation'),collapse);
 for(const [key,[icon,label]] of Object.entries(menus)){if(key==='admin'&&!s.isAdmin)continue;const b=el('button');b.type='button';b.dataset.menu=key;b.setAttribute('aria-label',label);b.title=label;b.setAttribute('aria-current',key===route?'page':'false');b.dataset.mobileActive=key==='play'&&route==='shop'?'true':'false';b.append(el('span','v2-icon',icon),el('span','',label));b.onclick=()=>goto(key);nav.append(b);}
 const sb=el('div','v2-side-bottom');sb.append(el('div','v2-nav-title','Application'),link('Installer sur mobile','profile','install'));nav.append(sb);
 title.textContent=tab==='hub'?(hubNames[route]||'Rubriques'):titles[tab]||kinds[tab]||groups[route]?.find(x=>x[0]===tab)?.[1]||titles[route]||'Five Rouen Club';
 subtitle.dataset.shopUser=route==='home'&&member?s.user.id:'';subtitle.textContent=route==='home'?(member?'Salut '+(s.profile?.display_name||'joueur')+' !':'Le club, sur ton téléphone et ton ordinateur.'):route==='admin'?'Pilote le club en un seul endroit.':'';
 homeChatAction.hidden=!member||route!=='home';tabs.replaceChildren();tabs.hidden=!member||!groups[route]||tab==='hub';
 if(!tabs.hidden){if(route==='shop')tabs.append(link('← FIVE PLAY','play','hub'));else tabs.append(link('← '+hubNames[route],route,'hub'));}
 const home=id('homeFold');if(home){home.hidden=route!=='home';home.open=route==='home'}
 const wrap=q('.club-chat-wrap');if(wrap){const wasHidden=wrap.hidden;wrap.hidden=!(member&&(tab==='chat'||route==='home'));wrap.classList.toggle('v2-home-chat',member&&route==='home');if(wasHidden&&!wrap.hidden&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const list=id('commentList');if(list&&!wrap.hidden)list.scrollTop=list.scrollHeight})}
 for(const [key,elementId] of Object.entries(legacy)){if(key==='chat')continue;const a=id(elementId);if(a){a.hidden=!(member&&tab===key);a.open=!a.hidden}}
 const foldlist=q('.club-fold-list');if(foldlist)foldlist.hidden=!member||!legacy[tab]||tab==='chat';
 univers.hidden=!member||route!=='home';if(univers.hidden)univers.replaceChildren();else renderUnivers();overview.hidden=!member||route!=='home';homeLayout.hidden=!member||!(route==='home'||tab==='chat');homeLayout.classList.toggle('v3-home-active',route==='home');dash.hidden=!member||route!=='home';host.hidden=!member||route==='home'||(!demo&&!!legacy[tab]);if(host.hidden)host.replaceChildren();
 if(!member){overview.replaceChildren();dash.replaceChildren();host.replaceChildren();scheduleGlow();return}
 if(route==='home'){host.replaceChildren();dashboard()}else if(!host.hidden){host.replaceChildren();if(tab==='hub')renderHub();else if(demo&&legacy[tab]){const g=grid(),c=card('Module existant','full');c.append(el('p','','Cet écran sera connecté aux fonctionnalités déjà en production dans la version du dépôt. La démonstration ne modifie aucune donnée.'),link('Retour au vestiaire','home'));g.append(c);host.append(g)}else if(route==='admin'&&tab==='card-studio')cardStudio();else if(route==='admin'&&tab==='player-links')adminPlayerLinks();else if(route==='admin')admin();else if(tab==='collections')cardAlbum(host);else if(tab==='album')cardAlbum(host,src().user.id);else if(tab==='me')profile();else if(tab==='directory')directory();else if(tab==='member')publicMember();else if(tab==='compare')compare();else if(tab==='install')install();else if(tab==='awards')awards();else if(tab==='wheel')wheelView();else contentView(tab)}
 scheduleGlow();
}
const hubNames={club:'FIVE CLUB',social:'FIVE COMMUNITY',play:'FIVE PLAY',profile:'Mon espace',shop:'FIVE SHOP'};
const assets={club:'club',collection:'collection',challenge:'challenge',play:'play',shop:'shop',community:'community'};
const tileInfo={
 awards:['Le TOP 6 des meilleurs joueurs et les votes','club'],matchs:['Les prochains rendez-vous','club'],resultats:['Les scores des matchs joués','club'],equipe:['Les joueurs et les compositions','club'],collections:['Explore les cartes et leurs statistiques','collection'],classement:['Le classement du club','collection'],compare:['Compare les statistiques des joueurs','collection'],season:['Les saisons du club','club'],hall:['Les joueurs qui marquent l’histoire','challenge'],
 chat:['Discute avec les joueurs en direct','community'],news:['Les dernières annonces','community'],gallery:['Les photos et vidéos du club','community'],poll:['Participe aux sondages','community'],notification:['Tes récompenses et tes annonces','community'],
 defis:['Relève les défis et gagne des PC','challenge'],'five-bet':['Tes pronostics en points virtuels','play'],wheel:['Roue et récompenses virtuelles','play'],shop:['Récompenses et personnalisation','shop'],objective:['Tes objectifs et ta progression','challenge'],
 me:['Ton niveau, tes statistiques et ton mur','community'],directory:['Découvre les profils des joueurs','community'],album:['Tes cartes de joueur','collection'],badge:['Tes badges et récompenses','shop'],install:['Accède au club sur ton téléphone','community']
};
function universeTile(label,desc,art,action){const b=el('button','v4-tile');b.type='button';b.dataset.art=assets[art]||'club';b.setAttribute('aria-label',label);const img=el('img','v4-art');img.src='./five-univers-'+b.dataset.art+'.webp';img.alt='';img.loading='lazy';img.decoding='async';b.append(img,el('span','v4-shade'));const body=el('span','v4-tile-content');body.append(el('strong','v4-tile-title',label),el('span','v4-tile-desc',desc));b.append(body,el('span','v4-arrow','→'));b.onclick=action;return b}
function renderUnivers(){
 univers.replaceChildren();univers.append(el('h2','v4-section-title','Explorer le club'));const grid=el('div','v4-tiles v4-home-tiles');
 for(const [label,desc,art,a,b] of [['FIVE CLUB','Équipes, votes et classements','club','club','hub'],['FIVE COLLECTION','Les cartes de tous les joueurs','collection','club','collections'],['FIVE CHALLENGE','Défis et objectifs','challenge','play','defis'],['FIVE PLAY','Paris fictifs et roue de la chance','play','play','hub'],['FIVE SHOP','Boutique PC et accessoires','shop','shop','shop'],['FIVE COMMUNITY','Chat, membres et actualités','community','social','hub']])grid.append(universeTile(label,desc,art,()=>goto(a,b)));univers.append(grid)
}
function renderHub(){
 const section=el('section','v4-hub'),list=el('div','v4-tiles');for(const [k,l] of groups[route]||[]){const [desc,art]=tileInfo[k]||['','club'];const a=route;list.append(universeTile(l,desc,art,()=>goto(a,k)))}
 if(route==='social')list.append(universeTile('Les membres',tileInfo.directory[0],'community',()=>goto('profile','directory')),universeTile('Mon profil',tileInfo.me[0],'community',()=>goto('profile','me')));
 if(route==='profile'&&src().isAdmin)list.append(universeTile('Gestion','Centre de gestion du club','club',()=>goto('admin')));
 section.append(list);host.append(section)
}
function dashboard(){
 overview.replaceChildren();dash.replaceChildren();const g=grid(),s=src();
 const pc=card('Mes Points de classe','metric'),balanceLabel=el('strong','v2-number',model.balance===null?'—':money(model.balance)+' PC');balanceLabel.id='v2HomeBalance';pc.append(balanceLabel,link('Boutique PC','shop','shop'));overview.append(pc);
 const prog=card('Progression','metric');prog.append(el('strong','v2-number','Niv. '+level()),progress(xp()%100),el('small','',money(xp())+' XP · '+(100-xp()%100)+' XP restants'));overview.append(prog);
 const player=s.players.find(p=>p.account_id===s.user.id),personal=card('Ma carte joueur','metric');personal.append(el('strong','v2-number',player?.overall!=null?player.overall+' GEN':'—'),link('Mon album','profile','album'));overview.append(personal);
 const notices=card('Notifications','metric'),unread=demo?[]:social.notifications.filter(n=>!n.read_at),count=el('strong','v2-number',demo||social.ready?String(unread.length):'—');count.dataset.homeNotices='true';notices.append(count,link('Voir les notifications','social','notification'));overview.append(notices);
 const quick=card('Mon espace','full v3-quick');quick.append(link('Mon profil','profile','me'),link('Chat en plein écran','social','chat'));g.append(quick);
 const n=card('À la une','full');const latest=active('news')[0]||active('notification')[0];n.append(el('h3','',latest?.title||'Actualités du club'),el('p','',latest?.body||'Les annonces du club apparaîtront ici.'),link('Voir les actualités','social','news'));g.append(n);
 const next=card('Prochain rendez-vous','full');const m=s.matches.filter(m=>m.status!=='completed'&&new Date(m.starts_at)>=new Date()).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at))[0];next.append(el('h3','',m?.title||'À confirmer'),el('p','',m?formatDate(m.starts_at)+' · '+(m.venue||'Lieu à confirmer'):'Aucun prochain match annoncé.'),link('Calendrier','club','matchs'));g.append(next);
 const obj=card('Objectifs du jour','full');const list=active('objective');for(const c of list.slice(0,3))row(obj,c.title,el('span','v2-chip',own().some(a=>a.content_id===c.id&&a.period===today())?'✓ Terminé':'+'+(c.payload?.xp||0)+' XP'));if(!list.length)obj.append(el('p','','Aucun objectif publié.'));obj.append(link('Voir les objectifs','play','objective'));g.append(obj);
 if(!homeChat)g.append(card('Chat du club · aperçu','full'));
 if(!model.ready&&!demo)g.append(statusCard('Nouveaux modules'));shopFeatured(g);dash.append(g);
}
function progress(n){const p=el('div','v2-progress'),i=el('i');i.style.width=Math.max(0,Math.min(100,n))+'%';p.append(i);return p}
function statusCard(t){const c=card(t,'full');c.append(el('p','',model.loading?'Chargement…':model.error||'Les nouveaux modules seront disponibles après activation de la migration V2.'));return c}
function awards(){const g=grid(),c=card('Les six meilleurs joueurs','full');c.append(el('p','','Vote pour les meilleurs joueurs du match, consulte le podium et les résultats des votes.'));const a=el('a','v2-btn primary','Accéder aux Player Awards');a.href='./awards.html';a.target='_top';c.append(a,link('Voir la une du club','home'));g.append(c);host.append(g)}
function profile(){
 const g=grid(),s=src(),p=s.players.find(x=>x.account_id===s.user.id),c=card(s.profile?.display_name||'Mon profil','wide v3-player-hero');if(p?.photo_path&&!demo){const img=el('img','v2-profile-face');img.src=photoUrl(p.photo_path);img.alt='Photo du joueur';c.append(img)}
 c.append(el('span','v2-chip','Niveau '+level()),el('strong','v2-number',money(xp())+' XP'),progress(xp()%100));if(p)row(c,'Note générale',el('b','',p.overall+' GEN'));if(p)row(c,'Buts / passes',el('b','',(p.goals||0)+' / '+(p.assists||0)));else c.append(el('p','','Demande à un admin de relier ta carte joueur à ton compte.'));shopProfile(c,s.user.id);c.append(link('Mon album','profile','album'),button('Mon inventaire',()=>{shopTab='inventory';goto('shop','shop')}));g.append(c);addOwnCommunity(g,c);
 const b=card('Mes PC','metric');b.append(el('strong','v2-number',model.balance===null?'—':money(model.balance)),link('Boutique','play','shop'));g.append(b);
 if(model.ready){const f=card('Personnaliser mon profil','half'),form=el('form','v2-form'),bio=field(form,'Bio','textarea',model.profile?.bio||'',false),style=field(form,'Style de profil','select',model.profile?.theme||'vert',true,[['vert','Vert club'],['argent','Argent'],['or','Or']]);bio.maxLength=280;form.append(submit('Enregistrer',async()=>{if(!demo)err(await db.from('club_v2_profiles').upsert({user_id:s.user.id,bio:bio.value,theme:style.value},{onConflict:'user_id'}));else model.profile={bio:bio.value,theme:style.value};message('Profil enregistré.');await refresh(true)}));f.append(form);g.append(f)}else g.append(statusCard('Personnalisation'));
 const badges=card('Mes badges et récompenses','half');const owned=own().filter(a=>['badge','purchase'].includes(a.action));for(const a of owned){const item=model.content.find(c=>c.id===a.content_id);row(badges,item?.title||'Récompense',el('span','v2-chip',a.action==='badge'?'Badge':'Possédé'))}if(!owned.length)badges.append(el('p','','Aucun badge ou article acquis.'));g.append(badges);host.append(g);memberExtras(g,s.user.id,true)
}
function compare(){const g=grid(),c=card('Comparaison des performances','full'),players=src().players;if(players.length<2){c.append(el('p','','Il faut au moins deux joueurs pour comparer leurs statistiques.'));g.append(c);host.append(g);return}
 const a=el('select','v2-compare-select'),b=el('select','v2-compare-select'),box=el('div');a.setAttribute('aria-label','Premier joueur');b.setAttribute('aria-label','Deuxième joueur');for(const p of players){for(const select of [a,b]){const o=el('option','',p.display_name);o.value=p.id;select.append(o)}}b.selectedIndex=1;c.append(a,b,box);const draw=()=>{box.replaceChildren();const pa=players.find(p=>p.id===a.value),pb=players.find(p=>p.id===b.value);for(const [key,label] of [['overall','GEN'],['pace','Vitesse'],['shooting','Tir'],['passing','Passe'],['dribbling','Dribble'],['defending','Défense'],['physical','Physique'],['goals','Buts'],['assists','Passes D.']]){const x=Number(pa[key]||0),y=Number(pb[key]||0),max=Math.max(key==='goals'||key==='assists'?1:100,x,y),r=el('div','v2-stat-bar'),i=el('i'),j=el('i'),ib=el('b'),jb=el('b');ib.style.width=x/max*100+'%';jb.style.width=y/max*100+'%';i.append(ib);j.append(jb);r.append(el('span','',x),i,el('strong','',label),j,el('span','',y));box.append(r)}};a.onchange=b.onchange=draw;draw();g.append(c);host.append(g)}
function install(){const g=grid(),c=card('Sur ton téléphone','full');c.append(el('h3','','iPhone (Safari)'),el('p','','Ouvre le site dans Safari → Partager → Sur l’écran d’accueil → Ajouter.'),el('h3','','Android (Chrome)'),el('p','','Ouvre le site → menu ⋮ → Installer l’application / Ajouter à l’écran d’accueil.'),el('p','','Les notifications du club sont consultables dans Social → Notifications.'));if(!demo){const a=el('a','v2-btn','APK Android');a.href='https://betadrop.app/i/eC5xKJ';a.target='_blank';a.rel='noopener noreferrer';c.append(a)}g.append(c);host.append(g)}
const shopStyle=el('style');shopStyle.textContent='\n.shop-root{display:grid;gap:14px}.shop-root .v2-grid{grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}.shop-hero{background:linear-gradient(115deg,#182b1a,#11161a)!important;border-color:#789f38!important}.shop-hero .v2-btn{margin:4px}.shop-item{position:relative;display:flex;flex-direction:column;gap:10px;border-top:3px solid var(--rarity,#bbc3c9)!important}.shop-item[data-rarity=rare]{--rarity:#67b8ff}.shop-item[data-rarity=epic]{--rarity:#b88bff}.shop-item[data-rarity=legendary]{--rarity:#ffd56a}.shop-item[data-rarity=mythic]{--rarity:#ff7676}.shop-icon{height:115px;display:grid;place-items:center;font-size:56px;background:radial-gradient(ellipse,#344230,#111813);border-radius:12px;overflow:hidden}.shop-icon img{width:100%;height:100%;object-fit:contain}.shop-rarity{color:var(--rarity,#c9d1da);font-weight:800;text-transform:uppercase;font-size:12px;letter-spacing:.08em}.shop-price{display:flex;gap:9px;align-items:center;margin-top:auto}.shop-price strong{font-size:23px;color:#dcff36}.shop-price s{color:#aaa}.shop-sale{color:#10140a;background:#dcff36;padding:3px 7px;border-radius:4px;font-size:11px;font-weight:bold}.shop-banner{background:linear-gradient(135deg,#10251a,#214331,#12161a)!important;border:1px solid #a6e34d!important}.shop-avatar-frame{outline:3px solid #f6cc58!important;box-shadow:0 0 15px #f6cc58!important}.shop-title,.shop-chat-title{color:#ffdc76;font-size:12px;font-weight:bold}.shop-color{color:var(--shop-color)!important}.shop-animated{color:#fff!important;text-shadow:0 0 5px #fff,0 0 12px #ffffff90;animation:shop-glow 2.4s ease-in-out infinite alternate}@keyframes shop-glow{from{text-shadow:0 0 3px #fff,0 0 7px #ffffff90}to{text-shadow:0 0 6px #fff,0 0 13px #fff,0 0 22px #ffffff9e}}.shop-card-holo .fcs-card-frame{position:relative;overflow:hidden;filter:drop-shadow(0 0 9px #8edcff)}.shop-card-holo .fcs-card-frame:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 30%,#84efff55 45%,#eac1ff55 52%,transparent 68%);background-size:230% 100%;animation:shop-holo 3s linear infinite}@keyframes shop-holo{to{background-position:-230% 0}}.shop-card-prestige .fcs-card-frame{outline:2px solid #f4d276;box-shadow:0 0 18px #f4d27666;border-radius:15px}@media(prefers-reduced-motion:reduce){.shop-animated,.shop-card-holo .fcs-card-frame:after{animation:none}}\n';document.head?.append(shopStyle);
const shopEffects={legacy:'Récompense',color:'Pseudo coloré',animated:'Pseudo animé',banner:'Bannière',frame:'Cadre avatar',title:'Titre',card_design:'Design carte (demande)',holographic:'Carte holographique',photo:'Photo carte (demande)',prestige:'Carte Prestige',xp:'Double XP · 24 h',announcement:'Annonce (demande)',emojis:'Pack emojis',featured:'Profil à la une · 48 h',challenge:'Proposition de défi'};
const shopRarities={common:'Commun',rare:'Rare',epic:'Épique',legendary:'Légendaire',mythic:'Mythique'};
const shopIcons={legacy:'🎁',color:'🌈',animated:'🔥',banner:'🖼️',frame:'👑',title:'💎',card_design:'🎨',holographic:'✨',photo:'📸',prestige:'🏆',xp:'🚀',announcement:'📢',emojis:'😎',featured:'📌',challenge:'🎯'};
const shopColors={lime:'#dcff36',cyan:'#66eaff',violet:'#d3a9ff',white:'#ffffff',pink:'#ffb6df'};
let shopCosmetics=[],shopCosmeticUid=null;
const shopEffect=(uid,type)=>shopCosmeticUid===src().user?.id&&shopCosmetics.find(x=>x.user_id===uid&&x.effect===type&&(!x.expires_at||Date.parse(x.expires_at)>Date.now()));
function glowName(node,uid){if(!node)return node;if(uid)node.dataset.shopUser=uid;const admin=node.classList.contains?.('admin')||node.dataset.shopAdmin==='true'||(uid===src().user?.id&&src().realAdmin===true);node.classList.toggle('shop-animated',!!uid&&!admin&&!!shopEffect(uid,'animated'));return node}
function glowAll(){const own=id('accountStatus');if(own){own.dataset.shopUser=src().user?.id||'';own.dataset.shopAdmin=String(!!src().realAdmin);glowName(own,src().user?.id)}for(const node of document.querySelectorAll?.('[data-shop-user],[data-shop-player]')||[]){const uid=node.dataset.shopPlayer?src().players.find(p=>p.id===node.dataset.shopPlayer)?.account_id:node.dataset.shopUser;glowName(node,uid)}}
let glowQueued=false;function scheduleGlow(){if(glowQueued)return;glowQueued=true;const run=()=>{glowQueued=false;glowAll()};if(typeof requestAnimationFrame==='function')requestAnimationFrame(run);else setTimeout(run,0)}
window.FiveClubShop={has:(uid,effect)=>!!shopEffect(uid,effect),name:glowName};
async function loadShopCosmetics(){const uid=src().user?.id;if(!uid||demo){shopCosmetics=[];shopCosmeticUid=null;return}try{const rows=err(await db.rpc('club_shop_cosmetics'));if(src().user?.id!==uid)return;shopCosmeticUid=uid;shopCosmetics=rows||[];shopEmoji();scheduleGlow()}catch(e){console.warn('Cosmétiques:',e.message)}}
function shopEmoji(){const panel=id('chatEmojiPanel');if(!panel)return;panel.querySelectorAll('.shop-emoji').forEach(x=>x.remove());if(!shopEffect(src().user?.id,'emojis'))return;for(const emoji of ['🦁','💎','👑','🪄','⚡','🧊','🥇','🦅']){const b=el('button','shop-emoji',emoji);b.type='button';b.setAttribute('aria-label','Insérer '+emoji);b.onclick=()=>{const i=id('commentBody');if(i&&i.value.length-(i.selectionEnd-i.selectionStart)+emoji.length<=1200){i.setRangeText(emoji,i.selectionStart,i.selectionEnd,'end');i.focus()}};panel.append(b)}}
function shopProfile(c,uid){glowName(c.querySelector('h2'),uid);if(shopEffect(uid,'banner'))c.classList.add('shop-banner');const title=shopEffect(uid,'title');if(title)c.append(el('span','shop-title',title.title));if(shopEffect(uid,'featured'))c.append(el('span','shop-title','📌 À la une'))}
function shopChat(author,av,uid){if(author){const color=shopEffect(uid,'color'),isAdmin=author.textContent.includes('Admin')||author.classList.contains('admin');author.style.removeProperty('--shop-color');author.classList.toggle('shop-color',!!color&&!isAdmin);author.dataset.shopAdmin=String(isAdmin);glowName(author,uid);if(color&&!isAdmin&&!shopEffect(uid,'animated'))author.style.setProperty('--shop-color',shopColors[color.title]||shopColors.lime);const t=shopEffect(uid,'title');let label=author.parentNode?.querySelector('.shop-chat-title');if(t){if(!label){label=el('span','shop-chat-title');author.after(label)}label.textContent=t.title}else label?.remove();}if(av)av.classList.toggle('shop-avatar-frame',!!shopEffect(uid,'frame'))}
function shopFeatured(g){if(shopCosmeticUid!==src().user?.id)return;for(const old of g.querySelectorAll?.('.shop-featured')||[])old.remove();for(const x of shopCosmetics.filter(x=>x.effect==='featured'&&Date.parse(x.expires_at)>Date.now()).slice(0,6)){const m=memberBy(x.user_id);if(m){const c=card('📌 Profil à la une','half shop-featured');c.append(avatarFrame(m),glowName(el('strong','',m.display_name),m.user_id),button('Voir le profil',()=>showMember(m.user_id)));g.append(c)}}}
let shopTab='catalog',shopFilter='all';
function shopView(){
 const root=el('section','shop-root');host.append(root);
 const uid=src().user.id,valid=()=>root.isConnected&&src().user?.id===uid;
 const top=card('FIVE SHOP','full shop-hero');top.append(el('strong','v2-number',model.balance===null?'—':money(model.balance)+' PC'),el('p','','Récompenses exclusivement virtuelles. Aucune valeur monétaire.'),button('Boutique',()=>{shopTab='catalog';paint()}),button('Mon inventaire',()=>{shopTab='inventory';paint()}));if(src().isAdmin)top.append(button('Gérer la boutique',()=>{adminKind='shop';editId=null;adminSection='content';goto('admin')}));root.append(top);
 const body=grid();root.append(body);body.append(el('p','','Chargement de la boutique…'));
 if(demo){body.replaceChildren(el('p','','La boutique nécessite un compte connecté.'));return}
 Promise.all([db.rpc('club_shop_catalog'),pages('club_shop_inventory',q=>q.eq('user_id',uid).order('created_at',{ascending:false}).order('id'))]).then(([catalog,inventory])=>{
 if(!valid())return;const stats=new Map((err(catalog)||[]).map(x=>[x.content_id,x]));const by=new Map(inventory.map(x=>[x.content_id,x]));
 const reload=async()=>{await loadShopCosmetics();await refresh(true);refreshCommunity(true)};
 if(shopTab==='inventory'){
 body.replaceChildren();if(!inventory.length)body.append(el('p','','Aucun article acheté.'));for(const i of inventory){const c=card(i.title,'shop-item');c.dataset.rarity=i.rarity;c.append(el('div','shop-icon',shopIcons[i.effect]||'🎁'),el('span','shop-rarity',shopRarities[i.rarity]||i.rarity),el('p','',(i.price===0?'Gagné à la roue':money(i.price)+' PC')+' · '+(shopEffects[i.effect]||'Article')));
 const action=async(a,t=null)=>{err(await db.rpc('club_shop_use',{p_id:i.id,p_action:a,p_text:t}));message('Inventaire mis à jour.');await reload()};
 if(['color','animated','banner','frame','title','holographic','prestige','emojis'].includes(i.effect)){
 let choice=null;if(i.effect==='color'||i.effect==='title'){choice=el('select','v2-compare-select');const opts=i.effect==='color'?Object.entries({lime:'Vert Five',cyan:'Cyan',violet:'Violet',white:'Blanc',pink:'Rose'}):['Le Maestro','Le Patron','Le Phénomène','Le Stratège','Le Renard'].map(x=>[x,x]);for(const [v,l] of opts){const o=el('option','',l);o.value=v;choice.append(o)}if(i.variant)choice.value=i.variant;c.append(choice)}
 c.append(button(i.equipped?'Déséquiper':'Équiper',()=>action(i.equipped?'unequip':'equip',choice?.value||null),'primary'));if(i.equipped&&choice)c.append(button('Modifier',()=>action('equip',choice.value)));
 }else if(['xp','featured'].includes(i.effect)){if(i.activated_at)c.append(el('p','',Date.parse(i.expires_at)>Date.now()?'Actif jusqu’au '+new Date(i.expires_at).toLocaleString('fr-FR'):'Bonus terminé'));else c.append(button('Activer '+(i.effect==='xp'?'24 h':'48 h'),()=>action('activate'),'primary'))}
 else if(['card_design','photo','announcement','challenge'].includes(i.effect)){if(i.request_status)c.append(el('p','',({pending:'En attente',approved:'Acceptée',rejected:'Refusée · PC remboursés'})[i.request_status]+(i.review_note?' — '+i.review_note:'')));else{const f=el('form','v2-form'),t=field(f,'Ta demande','textarea','');t.maxLength=1000;f.append(submit('Envoyer à l’administration',()=>action('request',t.value)));c.append(f)}}
 else c.append(el('p','','Possédé'));body.append(c)}return}
 const filter=el('select','v2-compare-select');for(const [v,l] of [['all','Toutes les catégories'],['profile','Profil & chat'],['cards','Cartes'],['bonus','Bonus & privilèges']]){const o=el('option','',l);o.value=v;filter.append(o)}filter.value=shopFilter;filter.onchange=()=>{shopFilter=filter.value;draw()};top.append(filter);
 const categories={color:'profile',animated:'profile',banner:'profile',frame:'profile',title:'profile',emojis:'profile',card_design:'cards',holographic:'cards',photo:'cards',prestige:'cards',xp:'bonus',announcement:'bonus',featured:'bonus',challenge:'bonus',legacy:'bonus'};
 function draw(){body.replaceChildren();for(const item of active('shop')){const p=item.payload||{},type=p.effect||'legacy';if(shopFilter!=='all'&&categories[type]!==shopFilter)continue;const s=stats.get(item.id);if(!s)continue;const c=card(item.title,'shop-item');c.dataset.rarity=p.rarity||'common';const visual=el('div','shop-icon',shopIcons[type]||'🎁');c.append(visual,el('span','shop-rarity',shopRarities[p.rarity||'common']),el('p','',item.body||''));if(p.image)db.storage.from('club-shop-images').createSignedUrl(p.image,300).then(r=>{if(!r.error&&visual.isConnected){const img=el('img');img.src=r.data.signedUrl;img.alt=item.title;visual.replaceChildren(img)}});const left=p.stock?Math.max(0,p.stock-Number(s.sold)):null;if(left!==null)c.append(el('small','',left+' exemplaire(s) restant(s)'));const price=el('div','shop-price');if(Number(s.price)<Number(p.cost)){const old=el('s','',money(p.cost)+' PC');price.append(old,el('span','shop-sale','PROMO'))}price.append(el('strong','',money(s.price)+' PC'));c.append(price);const owned=by.has(item.id)||own().some(a=>a.content_id===item.id&&a.action==='purchase');const b=button(owned?'✓ Possédé':left===0?'Épuisé':'Acheter',async()=>{if(!confirm('Acheter '+item.title+' pour '+s.price+' PC ?'))return;err(await db.rpc('club_shop_buy',{p_item:item.id,p_price:s.price}));message('Achat enregistré dans ton inventaire.');await reload()},'primary');b.disabled=owned||left===0||model.balance===null||model.balance<Number(s.price);c.append(b);body.append(c)}if(!body.children.length)body.append(el('p','','Aucun article dans cette catégorie.'))}draw();
 }).catch(e=>{if(valid())body.replaceChildren(el('p','','Boutique indisponible : '+e.message),button('Réessayer',()=>paint()))})
}
function shopAdminRequests(g){if(demo||!src().isAdmin)return;const c=card('Commandes & demandes boutique','full');g.append(c);const uid=src().user.id;pages('club_shop_inventory',q=>q.order('created_at',{ascending:false}).order('id')).then(items=>{if(!c.isConnected||!src().isAdmin||src().user?.id!==uid)return;const sum=items.reduce((a,x)=>a+(x.request_status==='rejected'?0:x.price),0);c.append(el('p','',items.length+' achat(s) · '+money(sum)+' PC nets'));const names=new Map(model.members.map(m=>[m.id,m.display_name]));for(const i of items.slice(0,100)){const line=el('article','member-post');line.append(el('strong','',(names.get(i.user_id)||'Membre')+' · '+i.title),el('small','',money(i.price)+' PC · '+formatDate(i.created_at)));if(i.request_text)line.append(el('p','',i.request_text),el('small','',i.request_status));if(i.request_status==='pending'){const f=el('form','v2-form'),note=field(f,'Commentaire admin (facultatif)','text','',false);note.maxLength=300;const review=async approved=>{if(!src().isAdmin||!confirm(approved?'Confirmer la demande (effectuer la prestation manuelle si nécessaire) ?':'Refuser et rembourser les PC ?'))return;err(await db.rpc('club_shop_review',{p_id:i.id,p_approved:approved,p_note:note.value}));await refresh(true)};f.append(button('Valider / prestation effectuée',()=>review(true),'primary'),button('Refuser et rembourser',()=>review(false),'danger'));line.append(f)}c.append(line)}}).catch(e=>{if(c.isConnected)c.append(el('p','',e.message))})}

function contentView(kind){
 if(kind==='shop'&&model.ready&&!demo){shopView();return}
 const g=grid();if(kind==='notification')personalNotifications(g);if(!model.ready){g.append(statusCard(kinds[kind]||'Module'));host.append(g);return}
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
 message('Action enregistrée.');await refresh(true);if(!demo)refreshCommunity(true)
}
function field(form,label,type,value='',required=true,options=[]){const l=el('label','',label),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='select'){for(const [key,name] of options){const o=el('option','',name);o.value=key;input.append(o)}}else if(type!=='textarea')input.type=type;if(type!=='file')input.value=value;input.required=required;l.append(input);form.append(l);return input}
function submit(txt,fn){const b=el('button','v2-btn primary',txt);b.type='submit';b.addEventListener('click',async(e)=>{e.preventDefault();const f=b.closest('form');if(!f.reportValidity()||b.disabled)return;b.disabled=true;try{await fn()}catch(e){message(e.message||'Erreur.')}finally{b.disabled=false}});return b}
function admin(){
 if(!src().isAdmin)return;
 const g=grid(),navCard=card('','full v3-admin-tabs');
 for(const [k,l] of [['overview','Vue d’ensemble'],['content','Contenus & boutique'],['rewards','XP & badges'],['history','Historique']]){const b=button(l,()=>{adminSection=k;paint()});b.setAttribute('aria-current',adminSection===k?'page':'false');navCard.append(b)}g.append(navCard);
 if(adminSection==='overview'){
 const quick=card('Gérer le club','full'),links=el('div','v2-admin-links'),search=el('input','v3-search');search.type='search';search.placeholder='Rechercher une fonction…';search.setAttribute('aria-label','Rechercher une fonction de gestion');quick.append(search);
 const entries=[];
 for(const [ico,l,a,b] of [['⌂','Une & Top 6','home','home'],['☏','Modérer le chat / notice','social','chat'],['⚽','Équipes & joueurs','club','equipe'],['▣','FIVE CARD STUDIO','admin','card-studio'],['🔗','Rattacher les cartes','admin','player-links'],['▦','Matchs & résultats','club','matchs'],['★','Votes et Awards','club','awards'],['✦','Défis & points','play','defis'],['↗','Paris et tickets','play','five-bet'],['◉','Roue de la chance','play','wheel'],['◇','Boutique PC','admin','shop'],['◎','Membres et profils','profile','directory'],['✉','Actualités et annonces','admin','news'],['★','Créer des badges','admin','badge']]){
 const x=el('button','v2-admin-link');x.dataset.art=tileInfo[b]?.[1]||(['card-studio','player-links'].includes(b)?'collection':'club');x.append(el('span','',ico),document.createTextNode(l));x.onclick=()=>{if(a==='admin'&&kinds[b]){adminSection='content';adminKind=b;editId=null;goto('admin')}else goto(a,b)};links.append(x);entries.push([x,l]);
 if(!demo&&src().isAdmin){const pending={defis:['club_challenge_entries','status'], 'five-bet':['five_bet_tickets','status'], shop:['club_shop_inventory','request_status']}[b];if(pending){const uid=src().user.id;Promise.resolve(db.from(pending[0]).select('id',{count:'exact',head:true}).eq(pending[1],'pending')).then(r=>{if(!r.error&&src().isAdmin&&src().user?.id===uid&&x.isConnected&&r.count>0)x.append(el('small','v3-pending',r.count+' en attente'))}).catch(()=>{})}}
 }
 search.addEventListener('input',()=>{const t=search.value.toLocaleLowerCase('fr');for(const [x,l] of entries)x.hidden=!l.toLocaleLowerCase('fr').includes(t)});
 quick.append(links);g.append(quick);host.append(g);return}
 if(!model.ready){g.append(statusCard('Gestion des nouveaux modules'));host.append(g);return}
 if(adminSection==='content'){
 const selector=card('Publications et récompenses','full'),select=el('div','v2-tabs');for(const [k,l] of Object.entries(kinds)){const b=button(l,()=>{adminKind=k;editId=null;paint()});b.setAttribute('aria-current',adminKind===k?'page':'false');select.append(b)}selector.append(select);g.append(selector);
 const editor=card(editId?'Modifier '+kinds[adminKind]:'Créer · '+kinds[adminKind],'half'),form=el('form','v2-form'),old=model.content.find(c=>c.id===editId),payload=old?.payload||{};
 const title=field(form,'Titre','text',old?.title||'');title.maxLength=120;const body=field(form,'Description','textarea',old?.body||'',false);body.maxLength=3000;
 let special=null,extra=null,shopFields=null;
 if(adminKind==='poll')special=field(form,'Choix (un par ligne, 2 à 8)','textarea',(payload.options||[]).join('\n'));
 if(adminKind==='shop'){special=field(form,'Prix en PC','number',payload.cost||10);special.min=1;special.max=100000;const effect=field(form,'Type d’article','select',payload.effect||'legacy',true,Object.entries(shopEffects)),rarity=field(form,'Rareté','select',payload.rarity||'common',true,Object.entries(shopRarities)),stock=field(form,'Stock total (vide = illimité)','number',payload.stock||'',false),promo=field(form,'Prix promotionnel (facultatif)','number',payload.promo||'',false),end=field(form,'Fin de promotion','datetime-local',payload.promo_until?new Date(Date.parse(payload.promo_until)-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'',false),image=field(form,'Image article (PNG, JPEG, WebP · 5 Mo)','file','',false);stock.min=1;stock.max=999999;promo.min=1;image.accept='image/png,image/jpeg,image/webp';shopFields={effect,rarity,stock,promo,end,image}}
 if(adminKind==='objective'){special=field(form,'XP attribués','number',payload.xp||10);special.min=1;special.max=100;extra=field(form,'Condition vérifiée','select',payload.rule||'checkin',true,[['checkin','Connexion / présence quotidienne'],['reward','Collecter ses 5 PC aujourd’hui'],['challenge','Défi validé aujourd’hui']])}
 if(adminKind==='season'){special=field(form,'Début','date',payload.starts||'');extra=field(form,'Fin','date',payload.ends||'')}
 if(adminKind==='gallery'){special=field(form,'Photo ou vidéo privée (50 Mo max)','file','',!payload.path&&!demo);special.accept='image/jpeg,image/png,image/webp,video/mp4,video/webm';}
 form.append(submit(editId?'Enregistrer les modifications':'Publier',async()=>{
   if(!src().isAdmin)throw Error('Mode admin requis.');
   let data={kind:adminKind,title:title.value.trim(),body:body.value.trim(),payload:{},active:old?.active??true},uploaded=null;
   if(adminKind==='poll'){const options=special.value.split('\n').map(x=>x.trim()).filter(Boolean);if(options.length<2||options.length>8||new Set(options).size!==options.length||options.some(x=>x.length>100))throw Error('Entre 2 et 8 choix uniques de 100 caractères max.');data.payload={options}}
   if(adminKind==='shop'){const {effect,rarity,stock,promo,end,image}=shopFields;data.payload={cost:Number(special.value),effect:effect.value,rarity:rarity.value};if(stock.value)data.payload.stock=Number(stock.value);if(promo.value){if(!end.value)throw Error('Indique la fin de promotion.');data.payload.promo=Number(promo.value);data.payload.promo_until=new Date(end.value).toISOString()}if(payload.image)data.payload.image=payload.image;const f=image.files?.[0];if(f&&!demo){if(f.size>5*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Image non acceptée.');uploaded=crypto.randomUUID();err(await db.storage.from('club-shop-images').upload(uploaded,f,{contentType:f.type,upsert:false}));data.payload.image=uploaded}}
   if(adminKind==='objective')data.payload={xp:Number(special.value),rule:extra.value};
   if(adminKind==='season'){if(extra.value<special.value)throw Error('Dates invalides.');data.payload={starts:special.value,ends:extra.value}}
   if(adminKind==='gallery'){data.payload=payload;const f=special.files[0];if(f&&!demo){if(f.size>50*1024*1024||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(f.type))throw Error('Fichier non accepté.');uploaded=src().user.id+'/'+crypto.randomUUID();err(await db.storage.from('club-v2-gallery').upload(uploaded,f,{contentType:f.type,upsert:false}));data.payload={path:uploaded,mime:f.type}}}
   try{if(demo){if(old)Object.assign(old,data);else model.content.unshift({...data,id:crypto.randomUUID(),created_at:new Date().toISOString()})}else if(old)err(await db.from('club_v2_content').update({title:data.title,body:data.body,payload:data.payload,active:data.active}).eq('id',old.id).select('id').single());else err(await db.from('club_v2_content').insert(data).select('id').single())}catch(e){if(uploaded)await db.storage.from(adminKind==='shop'?'club-shop-images':'club-v2-gallery').remove([uploaded]);throw e}
   if(!demo&&uploaded&&payload.path)await db.storage.from('club-v2-gallery').remove([payload.path]);if(!demo&&uploaded&&adminKind==='shop'&&payload.image)await db.storage.from('club-shop-images').remove([payload.image]);
   editId=null;message('Publication enregistrée.');await refresh(true)
 }));if(editId)form.append(button('Annuler',()=>{editId=null;paint()}));editor.append(form);g.append(editor);
 const list=card('Publications existantes','half');for(const item of model.content.filter(c=>c.kind===adminKind)){const r=row(list,item.title+' · '+(item.active?'Publié':'Archivé'));r.append(button('Modifier',()=>{editId=item.id;paint()}),button(item.active?'Archiver':'Republier',async()=>{if(demo)item.active=!item.active;else err(await db.from('club_v2_content').update({active:!item.active}).eq('id',item.id).select('id').single());await refresh(true)}))}g.append(list);if(adminKind==='shop')shopAdminRequests(g);host.append(g);return}
 if(adminSection==='rewards'){
 const awards=card('Attribuer de l’XP ou un badge','full'),af=el('form','v2-form');const members=model.members.map(m=>[m.id,m.display_name||m.username||m.id]);if(members.length){const who=field(af,'Membre','select',members[0][0],true,members),kind=field(af,'Type','select','xp',true,[['xp','XP'],['badge','Badge']]),amount=field(af,'XP (1 à 1000)','number',10),badge=field(af,'Badge','select',active('badge')[0]?.id||'',false,active('badge').map(x=>[x.id,x.title])),reason=field(af,'Motif','text','',true);amount.min=1;amount.max=1000;reason.maxLength=120;af.append(submit('Attribuer',async()=>{if(kind.value==='badge'&&!badge.value)throw Error('Crée d’abord un badge.');if(demo){model.activity.push({user_id:who.value,content_id:kind.value==='badge'?badge.value:null,action:kind.value,xp:kind.value==='xp'?Number(amount.value):0,period:'manual'})}else err(await db.rpc('club_v2_grant',{p_user:who.value,p_badge:kind.value==='badge'?badge.value:null,p_xp:kind.value==='xp'?Number(amount.value):0,p_reason:reason.value,p_request:crypto.randomUUID()}));message('Attribution enregistrée.');await refresh(true)}));awards.append(af)}else awards.append(el('p','','Aucun membre chargé.'));g.append(awards);host.append(g);return}
 const audit=card('Historique des récompenses','full');const records=(demo?model.activity:model.adminActivity).filter(x=>['purchase','badge','xp','objective'].includes(x.action));
 const memberNames=Object.fromEntries(model.members.map(m=>[m.id,m.display_name||m.username||'Membre']));const itemNames=Object.fromEntries(model.content.map(c=>[c.id,c.title]));
 audit.append(el('p','','Achats PC, objectifs et attributions. Les votes individuels ne sont pas affichés ici.'));
 if(!records.length)audit.append(el('p','','Aucune activité enregistrée.'));
 for(const a of records.slice(0,100)){const l=(memberNames[a.user_id]||'Membre')+' · '+({purchase:'Achat',badge:'Badge',xp:'XP',objective:'Objectif'}[a.action]);row(audit,l,el('small','',(itemNames[a.content_id]||a.reason||'')+(a.xp?' · +'+a.xp+' XP':'')+(a.created_at?' · '+formatDate(a.created_at):'')))}
 g.append(audit);host.append(g)
}
async function pages(table,build){const result=[];for(let start=0;;start+=500){const batch=err(await build(db.from(table).select('*')).range(start,start+499));result.push(...batch);if(batch.length<500)return result}}
async function refresh(force=false){
 if(demo){paint();return}const s=src(),u=s.user?.id,admin=s.isAdmin===true;if(s.sessionInitializing&&u)return;if(!u){gen++;model={uid:null,admin:false,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false};paint();return}
 if(model.loading&&!force&&model.uid===u&&model.admin===admin)return;
 if(model.uid!==u||model.admin!==admin){adminSection='overview';model={uid:u,admin,content:[],activity:[],adminActivity:[],profile:null,balance:null,validated:0,polls:{},members:[],ready:false,error:'',loading:false};editId=null;try{const r=JSON.parse(sessionStorage.getItem('five-v2-route:'+u)||'null');if(r&&menus[r[0]]&&(r[0]!=='admin'||admin)){route=r[0];tab=r[0]==='club'&&r[1]==='cartes'?'collections':r[1]}}catch{}}
 const token=++gen;model.loading=true;if(!model.ready)paint();
 try{
  const [points,validated]=await Promise.all([pages('club_class_points',q=>q.eq('user_id',u).order('id')),db.from('club_challenge_entries').select('id',{count:'exact',head:true}).eq('user_id',u).eq('status','approved')]);
  if(token!==gen)return;model.balance=points.reduce((n,r)=>n+Number(r.delta),0);model.validated=validated.error?0:validated.count||0;
  const [content,activity,prefs,polls,members,adminActivity]=await Promise.all([pages('club_v2_content',q=>q.order('created_at',{ascending:false}).order('id')),pages('club_v2_activity',q=>q.eq('user_id',u).order('id')),db.from('club_v2_profiles').select('bio,theme,avatar_path').eq('user_id',u).maybeSingle(),db.rpc('club_v2_poll_totals'),admin?pages('profiles',q=>q.order('id')):Promise.resolve([]),admin?pages('club_v2_activity',q=>q.order('created_at',{ascending:false}).order('id')):Promise.resolve([])]);
  if(token!==gen)return;model.content=content;model.activity=activity;model.profile=err(prefs);model.polls={};for(const r of err(polls)||[]){(model.polls[r.content_id]||={})[r.choice]=Number(r.total)}model.members=members;model.adminActivity=adminActivity;model.ready=true;await loadShopCosmetics();if(token!==gen)return;model.error=''
 }catch(e){if(token!==gen)return;model.ready=false;model.error='Nouveaux modules non activés ou indisponibles. Les fonctions existantes restent accessibles.';console.warn('V2:',e.message)}
 finally{if(token===gen){model.loading=false;const independent=['card-studio','player-links','collections','album'].includes(tab);if(!independent&&!['chat'].includes(tab))paint();else if(tab==='chat')document.body.dataset.profileTheme=model.profile?.theme||'vert'}}
}
function queueRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refresh(),70)}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const hash=a.getAttribute('href').slice(1);const map={accueil:['home'],clubChat:['social','chat'],matchs:['club','matchs'],resultats:['club','resultats'],equipe:['club','equipe'],cartes:['club','collections'],classement:['club','classement'],defis:['play','defis'],'five-bet':['play','five-bet']};if(map[hash]&&src().user){e.preventDefault();e.stopImmediatePropagation();goto(...map[hash])}},true);
if(demo){
 const seed=(kind,title,body,payload={})=>({id:'demo-'+kind,kind,title,body,payload,active:true,created_at:new Date().toISOString()});
 model={...model,uid:'demo',admin:true,ready:true,balance:125,validated:1,content:[seed('news','Le club passe à la V2','Bienvenue dans ton nouveau vestiaire !'),seed('poll','Quel maillot pour la prochaine session ?','Choisis ton préféré.',{options:['Noir','Vert','Blanc']}),seed('shop','Badge Supporter','Récompense virtuelle.',{cost:25}),seed('objective','Passer au vestiaire','Objectif de présence.',{xp:10,rule:'checkin'}),seed('season','Saison de démonstration','Les résultats restent dans l’historique.',{starts:'2026-12-01',ends:'2027-06-30'}),seed('badge','Esprit d’équipe','Récompense attribuée par l’admin.')],members:[{id:'demo',display_name:'Membre démo'}]};
 id('demoMode')?.addEventListener('click',()=>{demoState.isAdmin=!demoState.isAdmin;id('demoMode').textContent=demoState.isAdmin?'Mode utilisateur':'Mode admin';paint()});
}else{document.addEventListener('five-v2-state',()=>{const s=src();if(s.sessionInitializing&&s.user)return;if((s.user?.id||null)!==model.uid||s.isAdmin!==model.admin)queueRefresh();else if(route==='home'&&!model.loading)dashboard()})}
/* Community UI: only narrow member projections; sensitive ledger and votes remain private. */
let social={uid:null,members:[],notifications:[],ready:false,last:0,version:0};
let selectedMember=null,noticeSeen=new Set(),avatarCache=new Map(),communityTimer=0;
const tiers=[['Recrue','◉','#9baaa0'],['Bronze','⬟','#c48b5e'],['Argent','✦','#c6d5e0'],['Or','★','#ffd56b'],['Platine','✧','#70e2da'],['Diamant','◆','#79b6ff'],['Élite','⚡','#dd9fff'],['Champion','♜','#ff9c59'],['Légende','♛','#ffdc6b'],['Mythique','✺','#ff8a9c'],['Immortel','✵','#b6ff60']];
const tierOf=lv=>{const t=Math.max(0,Math.floor((Number(lv)||1)/5));if(t<=10)return tiers[t];const colors=['#b6ff60','#7ee5ff','#e1b4ff','#ffdb70','#ff96b6'];const icons=['✵','✶','✷','✸','✹'];return ['Immortel '+(t-9),icons[(t-10)%5],colors[(t-10)%5]]};
function rankBadge(lv){const [name,icon,color]=tierOf(lv),b=el('span','member-level',icon+' Niv. '+(Number(lv)||1));b.style.setProperty?.('--member-rank',color);b.style.color=color;b.title=name+' · Palier '+(Math.floor((Number(lv)||1)/5)*5);return b}
const memberBy=id=>social.members.find(m=>m.user_id===id);
const demoMembers=()=>[{user_id:'demo',display_name:'Membre démo',bio:'Bienvenue sur mon mur.',avatar_path:null,xp:xp(),level:level(),badges:0,validated:model.validated},{user_id:'demo-other',display_name:'Joueur exemple',bio:'Passionné de foot !',avatar_path:null,xp:920,level:10,badges:2,validated:4}];
const getMembers=()=>demo?demoMembers():social.members;
const initials2=name=>String(name||'Membre').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
async function avatarUrl(path){if(!path||demo)return null;const uid=src().user?.id,key=uid+':'+path,old=avatarCache.get(key);if(old&&old.expires>Date.now())return old.promise;const promise=db.storage.from('club-member-avatars').createSignedUrl(path,300).then(r=>r.error?null:r.data?.signedUrl).catch(()=>null);avatarCache.set(key,{promise,expires:Date.now()+240000});return promise}
function avatarFrame(m,cls=''){const a=el('div','member-avatar '+cls,initials2(m?.display_name));if(shopEffect(m?.user_id,'frame'))a.classList.add('shop-avatar-frame');if(m?.avatar_path){const uid=src().user?.id;avatarUrl(m.avatar_path).then(url=>{if(url&&a.isConnected&&src().user?.id===uid){const img=el('img');img.src=url;img.alt='Photo de '+m.display_name;img.loading='lazy';a.replaceChildren(img)}})}return a}
function showMember(id){if(!src().user)return;selectedMember=id;goto('profile',id===src().user.id?'me':'member')}
window.FiveClubCommunity={openProfile:showMember,rankFor:user=>{const m=memberBy(user);return m?rankBadge(m.level):null}};
function memberItem(m){const c=card('','member-tile');const top=el('div','member-top');top.append(avatarFrame(m),glowName(el('h3','',m.display_name),m.user_id),rankBadge(m.level));shopProfile(c,m.user_id);c.append(top,el('p','',m.bio||'Membre du Five Rouen Club'),el('small','',m.badges+' badge(s) · '+m.validated+' défi(s) validé(s)'),button('Voir le profil',()=>showMember(m.user_id),'primary'));return c}
function directory(){const g=grid(),c=card('Les membres du club','full');const input=el('input','v2-compare-select');input.type='search';input.placeholder='Rechercher un joueur';input.setAttribute('aria-label','Rechercher un joueur');const body=grid();const draw=()=>{body.replaceChildren();const members=getMembers().filter(m=>m.display_name.toLocaleLowerCase('fr').includes(input.value.toLocaleLowerCase('fr')));for(const m of members)body.append(memberItem(m));if(!members.length)body.append(el('p','v2-muted',social.ready||demo?'Aucun joueur trouvé.':'Chargement des profils…'))};input.addEventListener('input',draw);c.append(input,button('Actualiser',async()=>{if(!demo)await refreshCommunity(true);draw()}));g.append(c);host.append(g,body);draw();if(!demo&&!social.ready)refreshCommunity(true).then(()=>{if(body.isConnected)draw()})}
function memberMedia(parent,e){const area=el('div','member-proof');parent.append(area);area.append(button('Voir la preuve',async()=>{const r=err(await db.storage.from('club-challenge-proofs').createSignedUrl(e.media_path,300));const media=el(e.mime_type.startsWith('video/')?'video':'img');media.src=r.signedUrl;if(media.tagName==='VIDEO'){media.controls=true;media.preload='metadata';media.playsInline=true}else{media.alt=e.title;media.loading='lazy'}area.replaceChildren(media,button('Renouveler le lien',()=>{area.remove();memberMedia(parent,e)}))}))}
async function memberExtras(parent,userId,ownProfile){const uid=src().user?.id,valid=()=>parent.isConnected&&src().user?.id===uid;
 const wall=card('Mur du joueur','full'),badges=card('Badges obtenus','half'),proofs=card('Défis validés partagés','half');parent.append(wall);addCardAlbum(parent,userId);if(!ownProfile)parent.append(badges);parent.append(proofs);
 if(demo){wall.append(el('p','','Bienvenue sur le mur du joueur.'));badges.append(el('p','','Les badges apparaîtront ici.'));proofs.append(el('p','','Les preuves validées seront visibles ici.'));return}
 const wallList=el('div','member-wall-list');if(ownProfile){const f=el('form','v2-form'),body=field(f,'Publier sur mon mur','textarea','');body.maxLength=2000;body.placeholder='Quoi de neuf au club ?';f.append(submit('Publier',async()=>{err(await db.from('club_member_wall').insert({body:body.value.trim()}));body.value='';message('Publication ajoutée.');await loadWall()}));wall.append(f)}wall.append(wallList);
 async function loadWall(){try{const data=err(await db.from('club_member_wall').select('id,user_id,body,created_at').eq('user_id',userId).order('created_at',{ascending:false}).order('id').limit(100));if(!valid())return;wallList.replaceChildren();if(!data.length)wallList.append(el('p','','Aucune publication pour le moment.'));for(const post of data){const box=el('article','member-post');box.append(el('small','',formatDate(post.created_at)),el('p','',post.body));if(ownProfile||src().isAdmin){const ctl=el('div','member-actions');if(ownProfile)ctl.append(button('Modifier',()=>{const f=el('form','v2-form'),t=field(f,'Modifier le message','textarea',post.body);t.maxLength=2000;f.append(submit('Enregistrer',async()=>{err(await db.from('club_member_wall').update({body:t.value.trim()}).eq('id',post.id).select('id').single());await loadWall()}));box.replaceChildren(f)}));ctl.append(button('Supprimer',async()=>{if(confirm('Supprimer cette publication ?')){err(await db.from('club_member_wall').delete().eq('id',post.id).select('id').single());await loadWall()}},'danger'));box.append(ctl)}wallList.append(box)}}catch(e){if(valid())wallList.replaceChildren(el('p','','Mur indisponible : '+e.message))}}
 await Promise.all([loadWall(),(async()=>{if(ownProfile)return;try{const data=err(await db.rpc('club_member_badges',{p_user:userId}));if(!valid())return;for(const b of data||[]){const tile=el('div','member-earned');tile.append(el('span','member-medal','🏅'),el('strong','',b.title),el('small','',b.description||formatDate(b.earned_at)));badges.append(tile)}if(!data?.length)badges.append(el('p','','Aucun badge attribué.'))}catch{if(valid())badges.append(el('p','','Badges indisponibles.'))}})(),(async()=>{try{const data=err(await db.rpc('club_shared_challenges',{p_user:userId,p_challenge:null}));if(!valid())return;for(const e of data||[]){const r=el('article','member-post');r.append(el('strong','',e.title),el('small','',formatDate(e.reviewed_at)));memberMedia(r,e);proofs.append(r)}if(!data?.length)proofs.append(el('p','','Aucune preuve partagée.'))}catch{if(valid())proofs.append(el('p','','Défis indisponibles.'))}})()])
}
function publicMember(){const g=grid(),m=getMembers().find(x=>x.user_id===selectedMember);if(!m){const c=card('Profil','full');c.append(el('p','',social.ready?'Membre introuvable.':'Chargement…'),link('Tous les membres','profile','directory'));g.append(c);host.append(g);if(!demo&&!social.ready)refreshCommunity(true).then(()=>{if(route==='profile'&&tab==='member')paint()});return}
 const c=card('','full member-profile v3-player-hero');shopProfile(c,m.user_id);const hd=el('div','member-top');hd.append(avatarFrame(m,'large'),glowName(el('h2','',m.display_name),m.user_id),rankBadge(m.level));c.append(hd,el('p','',m.bio||'Membre du Five Rouen Club'),el('strong','v2-number',money(m.xp)+' XP'),progress(Number(m.xp)%100),el('p','',m.badges+' badge(s) · '+m.validated+' défi(s) validé(s)'),link('Tous les membres','profile','directory'));
 const p=src().players.find(x=>x.account_id===m.user_id);if(p){row(c,'Note générale',el('b','',p.overall+' GEN'));row(c,'Buts / passes',el('b','',(p.goals||0)+' / '+(p.assists||0)))}g.append(c);host.append(g);memberExtras(g,m.user_id,false)
}
async function saveAvatar(file){const uid=src().user?.id;if(!uid||!file)throw Error('Choisis une photo.');if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>3145728)throw Error('Image JPG, PNG ou WEBP, 3 Mo max.');const old=memberBy(uid)?.avatar_path||model.profile?.avatar_path||null,path=uid+'/'+crypto.randomUUID(),bucket=db.storage.from('club-member-avatars');err(await bucket.upload(path,file,{contentType:file.type,upsert:false,cacheControl:'0'}));try{if(src().user?.id!==uid)throw Error('Session modifiée.');err(await db.from('club_v2_profiles').upsert({user_id:uid,avatar_path:path},{onConflict:'user_id'}))}catch(e){await bucket.remove([path]);throw e}if(old){const r=await bucket.remove([old]);if(r.error)console.warn('Ancienne photo :',r.error.message)}message('Photo de profil enregistrée.');await refreshCommunity(true);await refresh(true)}
function addOwnCommunity(g,c){const uid=src().user.id,m=demo?demoMembers()[0]:memberBy(uid)||{user_id:uid,display_name:src().profile?.display_name||'Membre',avatar_path:model.profile?.avatar_path,level:level()};const top=el('div','member-top');top.append(avatarFrame(m,'large'),rankBadge(level()));c.prepend(top);const [tier]=tierOf(level());c.append(el('small','',tier+' · prochain emblème au niveau '+((Math.floor(level()/5)+1)*5)),link('Voir les membres','profile','directory'));if(!demo){const a=card('Photo de profil','half'),f=el('form','v2-form'),file=field(f,'JPG, PNG ou WEBP · 3 Mo max','file','',true);file.accept='image/jpeg,image/png,image/webp';f.append(submit('Changer ma photo',()=>saveAvatar(file.files[0])));a.append(f);if(m.avatar_path)a.append(button('Retirer ma photo',async()=>{if(!confirm('Retirer ta photo de profil ?'))return;err(await db.from('club_v2_profiles').update({avatar_path:null}).eq('user_id',uid).select('user_id').single());await db.storage.from('club-member-avatars').remove([m.avatar_path]);await refreshCommunity(true);await refresh(true)},'danger'));g.append(a)}
}
const bell=button('🔔',()=>goto('social','notification'));bell.className='member-bell';bell.setAttribute('aria-label','Notifications personnelles');bell.hidden=true;const account=q('.account');if(account)account.prepend(bell);
const popup=el('aside','member-notify-popup');popup.hidden=true;popup.setAttribute('role','status');document.body.append(popup);
function notificationIcon(kind){return ({pc:'🪙',xp:'⚡',badge:'🏅',level:'⭐',challenge:'📋',card:'🃏'})[kind]||'🔔'}
function updateBell(){const status=id('accountStatus');if(status){const old=id('accountMemberRank'),m=memberBy(src().user?.id);if(!m){old?.remove()}else if(!old||old.dataset.lv!==String(m.level)){const b=rankBadge(m.level);b.id='accountMemberRank';b.dataset.lv=String(m.level);if(old)old.replaceWith(b);else status.after(b)}}
const unread=social.notifications.filter(n=>!n.read_at);bell.hidden=!src().user;bell.textContent='🔔'+(unread.length?' '+Math.min(unread.length,99):'');if(!src().user){popup.hidden=true;return}const fresh=unread.filter(n=>!noticeSeen.has(n.id));if(fresh.length){for(const n of fresh)noticeSeen.add(n.id);popup.replaceChildren(el('strong','',fresh.length===1?notificationIcon(fresh[0].kind)+' '+fresh[0].title:'🔔 '+fresh.length+' nouvelles notifications'),el('p','',fresh.length===1?fresh[0].body:'Tu as reçu de nouvelles récompenses.'),button('Voir mes notifications',()=>{popup.hidden=true;goto('social','notification')}),button('Fermer',()=>{popup.hidden=true}));popup.hidden=false}}
function personalNotifications(parent){const c=card('Mes notifications','full');parent.append(c);const list=el('div');c.append(list);const render=()=>{if(!list.isConnected)return;list.replaceChildren();if(!social.ready&&!demo){list.append(el('p','','Chargement…'));return}if(!social.notifications.length){list.append(el('p','','Aucune notification personnelle.'));return}for(const n of social.notifications){const p=el('article','member-notification'+(n.read_at?'':' unread'));p.append(el('strong','',notificationIcon(n.kind)+' '+n.title),el('p','',n.body),el('small','',formatDate(n.created_at)));if(!n.read_at)p.append(button('Marquer comme lu',async()=>{if(!demo)err(await db.from('club_member_notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('user_id',src().user.id));n.read_at=new Date().toISOString();render();updateBell()}));list.append(p)}};c.append(button('Tout marquer comme lu',async()=>{if(!demo)err(await db.from('club_member_notifications').update({read_at:new Date().toISOString()}).eq('user_id',src().user.id).is('read_at',null));for(const n of social.notifications)n.read_at=new Date().toISOString();render();updateBell();popup.hidden=true}));Promise.resolve().then(render);if(!demo)refreshCommunity(true).then(render)}
async function refreshCommunity(force=false){if(demo)return;const uid=src().user?.id||null;if(social.uid!==uid){social={uid,members:[],notifications:[],ready:false,last:0,version:social.version+1};noticeSeen.clear();avatarCache.clear();popup.hidden=true;selectedMember=null;updateBell()}
 if(!uid)return;if(!force&&Date.now()-social.last<20000)return;if(social.loading&&!force)return;
 const token=++social.version;social.loading=true;try{await loadShopCosmetics();if(window.FiveCardStudio)await db.rpc('club_card_sync_notifications');const [members,notifications]=await Promise.all([db.rpc('club_member_directory'),db.from('club_member_notifications').select('id,kind,title,body,created_at,read_at').eq('user_id',uid).order('created_at',{ascending:false}).order('id').limit(100)]);if(token!==social.version||src().user?.id!==uid)return;social.members=err(members)||[];social.notifications=err(notifications)||[];social.ready=true;social.last=Date.now();updateBell();decorateChat();if(route==='home'){const g=dash.querySelector('.v2-grid');if(g){shopFeatured(g);const n=overview.querySelector?.('[data-home-notices]');if(n)n.textContent=String(social.notifications.filter(x=>!x.read_at).length)}}}catch(e){if(token===social.version)console.warn('Communauté:',e.message)}finally{if(token===social.version)social.loading=false}
}
function decorateChat(){if(demo||!social.ready||!src().user)return;const hostChat=id('commentList');if(!hostChat)return;const by=new Map(src().comments.map(c=>[c.id,c]));for(const r of hostChat.querySelectorAll('[data-chat-id]')){const msg=by.get(r.dataset.chatId),m=msg&&memberBy(msg.author_id);if(!m)continue;const author=r.querySelector('.chat-author'),av=r.querySelector('.chat-avatar');shopChat(author,av,m.user_id);if(author){author.tabIndex=0;author.setAttribute('role','button');author.title='Voir le profil de '+m.display_name;author.onclick=()=>showMember(m.user_id);author.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showMember(m.user_id)}};const old=r.querySelector('.member-level');if(!old||old.dataset.lv!==String(m.level)){const b=rankBadge(m.level);b.dataset.lv=String(m.level);if(old)old.replaceWith(b);else author.after(b)}}if(av){const path=m.avatar_path||'';if(av.dataset.memberAvatar!==path){av.dataset.memberAvatar=path;av.textContent=initials2(m.display_name);if(path){const uid=src().user.id;avatarUrl(path).then(url=>{if(url&&av.isConnected&&av.dataset.memberAvatar===path&&src().user?.id===uid){const img=el('img');img.src=url;img.alt='';av.replaceChildren(img)}})}}}}
}
let balanceRequest=0;
async function refreshOwnBalance(){if(demo||!src().user)return;const uid=src().user.id,req=++balanceRequest;try{const points=await pages('club_class_points',q=>q.eq('user_id',uid).order('id'));if(req!==balanceRequest||src().user?.id!==uid)return;model.balance=points.reduce((n,r)=>n+Number(r.delta),0);const label=id('v2HomeBalance');if(label)label.textContent=money(model.balance)+' PC'}catch(e){console.warn('Solde:',e.message)}}
function initializeCommunity(){if(demo)return;if(typeof MutationObserver!=='undefined')new MutationObserver(scheduleGlow).observe(document.body,{childList:true,subtree:true});scheduleGlow();const chat=id('commentList');if(chat&&typeof MutationObserver!=='undefined')new MutationObserver(()=>decorateChat()).observe(chat,{childList:true});
 document.addEventListener('five-v2-state',()=>{clearTimeout(communityTimer);communityTimer=setTimeout(()=>refreshCommunity(),100)});
 for(const evt of ['club-challenge-points-changed','five-bet-points-changed','club-community-changed'])document.addEventListener(evt,()=>{refreshCommunity(true);if(evt!=='club-community-changed')refreshOwnBalance()});
 setInterval(()=>{if(!document.hidden)refreshCommunity()},30000);refreshCommunity()
}



/* Admin-only association of player records to member accounts. */
function adminPlayerLinks(){
 if(!src().isAdmin)return;
 const uid=src().user?.id;
 const root=el('section','v2-grid'),top=card('Rattacher les cartes aux comptes','full');
 top.append(link('← Gestion du club','admin'),link('FIVE CARD STUDIO','admin','card-studio'),
  el('p','','Associe un joueur à un compte membre. Toutes les éditions publiées de ce joueur apparaîtront automatiquement dans son album. Les anciennes cartes sont conservées.'));
 root.append(top);host.append(root);
 const filters=el('div','v2-form'),search=field(filters,'Rechercher un joueur','search','',false),filter=field(filters,'Afficher','select','all',true,[['all','Tous les joueurs'],['unlinked','Non rattachés'],['linked','Rattachés']]);
 const summary=el('p','','Chargement…'),status=el('p','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 top.append(filters,summary,status,button('Actualiser',()=>load()));
 const result=grid();result.className='v2-grid v2-player-links-results';result.style.gridColumn='1 / -1';result.style.minWidth='0';result.style.width='100%';root.append(result);
 let players=[],accounts=[],cards=[],loadId=0,busy=false;
 const valid=()=>root.isConnected&&src().isAdmin&&src().user?.id===uid;
 const ensure=()=>{if(!valid())throw Error('Mode Administrateur requis.')};
 const name=p=>p?.display_name||p?.username||'Membre';
 const count=p=>cards.filter(c=>c.player_id===p.id&&c.status==='published'&&c.published_at&&Date.parse(c.published_at)<=Date.now()).length;
 async function read(table,columns){
  const out=[];for(let i=0;;i+=250){const rows=err(await db.from(table).select(columns).order('id').range(i,i+249));out.push(...rows);if(rows.length<250)return out}
 }
 function label(a){
  const display=name(a),user=a.username&&a.username!==display?' · @'+a.username:'';
  const dup=accounts.filter(x=>name(x)===display&&x.username===a.username).length>1?' · '+a.id.slice(-6):'';
  return display+user+dup;
 }
 function linkedElsewhere(account,player){return players.find(p=>p.id!==player.id&&p.account_id===account)}
 function draw(){
  if(!valid())return;result.replaceChildren();
  summary.textContent=players.length+' joueurs · '+players.filter(p=>p.account_id).length+' rattachés · '+players.filter(p=>!p.account_id).length+' à rattacher';
  const query=search.value.trim().toLocaleLowerCase('fr');
  const list=players.filter(p=>(filter.value==='all'||(filter.value==='linked'?!!p.account_id:!p.account_id))&&(!query||name(p).toLocaleLowerCase('fr').includes(query)||name(accounts.find(a=>a.id===p.account_id)).toLocaleLowerCase('fr').includes(query))).sort((a,b)=>Number(!!a.account_id)-Number(!!b.account_id)||name(a).localeCompare(name(b),'fr'));
  if(!list.length){const empty=card('Aucun joueur correspondant','full');result.append(empty);return}
  for(const p of list){
   const c=card(name(p),'half'),form=el('div','v2-form'),opts=[['','Sélectionner un compte']];
   const current=accounts.find(a=>a.id===p.account_id);
   c.append(el('span','v2-chip',p.account_id?'✓ Rattaché à '+(current?label(current):'un compte'):'À rattacher'),el('p','',count(p)+' édition(s) publiée(s)'));
   for(const a of accounts){const other=linkedElsewhere(a.id,p);opts.push([a.id,label(a)+(other?' — déjà rattaché à '+name(other):'')])}
   const select=field(form,'Compte utilisateur','select',p.account_id||'',true,opts);
   for(const o of select.options){if(o.value&&o.value!==p.account_id&&linkedElsewhere(o.value,p))o.disabled=true}
   const save=button('Enregistrer le rattachement',async()=>{
    ensure();if(busy)return;
    const target=select.value,account=accounts.find(a=>a.id===target);
    if(!account||target===p.account_id)return;
    if(linkedElsewhere(target,p))throw Error('Ce compte est déjà rattaché à un autre joueur.');
    if(!confirm((p.account_id?'Modifier le rattachement de ':'Rattacher ')+name(p)+' au compte '+label(account)+' ? Toutes ses éditions publiées seront associées à ce compte.'))return;
    if(demo){p.account_id=target;draw();status.textContent='Rattachement de démonstration enregistré.';return}
    busy=true;status.textContent='Enregistrement…';
    try{
     // Recheck target against latest data; conditional update prevents overwriting a changed association.
     ensure();
     const occupied=err(await db.from('players').select('id').eq('account_id',target).neq('id',p.id).limit(1));
     if(occupied.length)throw Error('Ce compte vient d’être rattaché à un autre joueur.');
     ensure();
     let update=db.from('players').update({account_id:target}).eq('id',p.id);
     update=p.account_id?update.eq('account_id',p.account_id):update.is('account_id',null);
     const updated=err(await update.select('id,account_id').maybeSingle());
     if(!updated||updated.account_id!==target)throw Error('Rattachement modifié ailleurs. Actualise la liste.');
     if(!valid())return;
     p.account_id=target;
     status.textContent=name(p)+' est désormais rattaché à '+label(account)+'.';
     draw();
     // Refresh shared player state so albums and profiles use the new links without a full reload.
     await loadClubData();if(valid()){refreshCommunity(true);await load(false)}
    }catch(e){if(valid())status.textContent=e.message||'Rattachement impossible.';throw e}
    finally{busy=false}
   },'primary');
   const change=()=>{save.disabled=!select.value||select.value===p.account_id||!!linkedElsewhere(select.value,p)};
   select.onchange=change;change();form.append(save);c.append(form);result.append(c);
  }
 }
 async function load(clear=true){
  if(!valid())return;const token=++loadId;if(clear){summary.textContent='Chargement…';status.textContent=''}
  try{
   if(demo){players=src().players.map(p=>({...p}));accounts=model.members.map(p=>({...p}));cards=[];draw();return}
   const [ps,as,cs]=await Promise.all([read('players','id,display_name,account_id'),read('profiles','id,display_name,username'),read('club_card_editions','player_id,status,published_at,id')]);
   if(!valid()||token!==loadId)return;players=ps;accounts=as.sort((a,b)=>name(a).localeCompare(name(b),'fr'));cards=cs;draw();
  }catch(e){if(valid()&&token===loadId){summary.textContent='Impossible de charger les rattachements.';status.textContent=e.message}}
 }
 search.oninput=draw;filter.onchange=draw;load();
}

function cardApi(){return {state:src,db:demo?null:db,goto,demo,photoUrl:p=>demo?'':photoUrl(p),reloadPlayers:()=>demo?Promise.resolve():loadClubData()}}
function cardStudio(){if(!src().isAdmin)return;if(window.FiveCardStudio){host.append(link('← Gestion du club','admin'),link('Rattacher les cartes','admin','player-links'));window.FiveCardStudio.mountStudio(cardApi(),host)}else host.append(statusCard('Studio de cartes'))}
function cardAlbum(parent,userId=null){if(window.FiveCardStudio)window.FiveCardStudio.mountAlbum(cardApi(),parent,userId);else parent.append(statusCard('Album de cartes'))}
function addCardAlbum(parent,userId){if(!window.FiveCardStudio)return;const d=el('details','fcs-album-details'),summary=el('summary','','🃏 Album de cartes');d.append(summary);parent.append(d);d.addEventListener('toggle',()=>{if(d.open&&!d.dataset.loaded){d.dataset.loaded='true';cardAlbum(d,userId)}})}


/* FIVE WHEEL — original visual design, server-authoritative virtual rewards. */
const wheelPrizes=[
 ['pc50','50 PC',5,'#b99435'],['xp50','50 XP',8,'#6852b8'],['xp20','20 XP',12,'#40568c'],
 ['badge','Badge',1,'#9368ba'],['accessory','Accessoire',1,'#1b7c82'],['pc15','15 PC',8,'#468246'],
 ['pc8','8 PC',15,'#526926'],['pc3','3 PC',20,'#31715d'],['none','Aucun gain',30,'#444850']
];
const wheelBusy=new Set(),wheelPending=new Map();
function wheelView(){
 if(demo){host.append(card('La roue est disponible avec un compte réel.','full'));return}
 const uid=src().user?.id;if(!uid)return;
 if(!id('fiveWheelStyles')){const style=el('style');style.id='fiveWheelStyles';style.textContent=wheelCss;document.head.append(style)}
 const root=el('section','fw-root'),main=el('div','fw-main'),aside=el('div','fw-aside');
 const head=el('header','fw-head');head.append(el('div','fw-kicker','FIVE ROUEN CLUB'),el('h2','','La roue de la chance'),el('p','','Un tour gratuit chaque jour, puis jusqu’à 5 tours à 8 PC.'));root.append(head,main);host.append(root);
 const panel=el('article','fw-panel fw-play'),stats=el('div','fw-stats'),balance=el('strong','','— PC'),free=el('strong','','—'),paid=el('strong','','—');
 for(const [name,value] of [['Mon solde',balance],['Tour gratuit',free],['Tours à 8 PC',paid]]){const box=el('div','fw-stat');box.append(el('small','',name),value);stats.append(box)}
 panel.append(stats);
 const stage=el('div','fw-stage'),wheel=el('div','fw-wheel'),pointer=el('div','fw-pointer'),hub=el('div','fw-hub','FIVE');
 wheel.setAttribute('aria-hidden','true');pointer.setAttribute('aria-hidden','true');hub.setAttribute('aria-hidden','true');
 const step=360/wheelPrizes.length;wheel.style.background='conic-gradient(from '+(-step/2)+'deg,'+wheelPrizes.map((p,i)=>p[3]+' '+i*step+'deg '+(i+1)*step+'deg').join(',')+')';
 wheelPrizes.forEach((p,i)=>{const a=i*step*Math.PI/180,t=el('span','fw-wheel-label',p[1]);t.style.left=(50+35*Math.sin(a))+'%';t.style.top=(50-35*Math.cos(a))+'%';wheel.append(t)});
 stage.append(wheel,hub,pointer);panel.append(stage);
 const btn=el('button','fw-spin','Chargement…');btn.type='button';btn.disabled=true;
 const status=el('p','fw-status','Vérification du solde…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const reset=el('small','fw-reset','Les tours sont renouvelés à minuit (heure de Paris).');panel.append(btn,status,reset);
 const odds=el('article','fw-panel fw-odds');odds.append(el('h3','','Lots et probabilités'),el('p','','La taille des cases est illustrative ; les probabilités réelles sont indiquées ci-dessous.'));
 for(const p of wheelPrizes){const line=el('div','fw-odds-row'),dot=el('span','fw-dot');dot.style.background=p[3];line.append(dot,el('span','',p[1]),el('strong','',p[2]+' %'));odds.append(line)}
 odds.append(el('small','fw-note','Badge : Chance du FIVE. Accessoire : un cosmétique non possédé, ajouté à ton inventaire. Si le lot est indisponible ou déjà possédé, tu reçois 8 PC à la place.'),el('small','fw-note','PC fictifs, sans valeur monétaire. Aucun achat en euros.'));
 const hist=el('article','fw-panel fw-history');hist.append(el('h3','','Mes derniers tours'));const history=el('div','fw-history-list');hist.append(history);aside.append(odds,hist);main.append(panel,aside);
 const valid=()=>root.isConnected&&src().user?.id===uid;
 let data=null,rotation=0;
 const pendingKey='five-wheel-pending:'+uid;
 function getPending(){if(wheelPending.has(uid))return wheelPending.get(uid);try{const p=JSON.parse(sessionStorage.getItem(pendingKey)||'null');if(p&&typeof p.id==='string'&&typeof p.free==='boolean'){wheelPending.set(uid,p);return p}}catch{}return null}
 function savePending(p){if(p)wheelPending.set(uid,p);else wheelPending.delete(uid);try{if(p)sessionStorage.setItem(pendingKey,JSON.stringify(p));else sessionStorage.removeItem(pendingKey)}catch{}}
 function draw(s){
  if(!valid())return;data=s;balance.textContent=money(s.balance)+' PC';free.textContent=s.free_available?'Disponible':'Utilisé';paid.textContent=s.paid_remaining+' / 5';model.balance=Number(s.balance);
  history.replaceChildren();if(!s.history?.length)history.append(el('p','','Aucun tour pour le moment.'));
  for(const entry of s.history||[]){const row=el('div','fw-history-row');const info=el('div');info.append(el('strong','',entry.label),el('small','',new Date(entry.created_at).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})));row.append(info,el('span','',entry.cost===0?'Gratuit':'−8 PC'));history.append(row)}
  const busy=wheelBusy.has(uid),pending=getPending();btn.disabled=busy||(!pending&&!s.free_available&&(s.paid_remaining<=0||Number(s.balance)<8));
  btn.textContent=busy?'Tour en cours…':pending?'Vérifier mon dernier tour':s.free_available?'Lancer mon tour gratuit':s.paid_remaining<=0?'Limite du jour atteinte':Number(s.balance)<8?'Solde insuffisant':'Tourner · 8 PC';
 }
 async function load(){try{const s=err(await db.rpc('club_wheel_status'));if(!valid())return;draw(s);status.textContent=getPending()?'Un tour précédent doit être vérifié.':s.free_available?'Ton tour gratuit est disponible.':s.paid_remaining<=0?'Reviens demain pour ton prochain tour gratuit.':'Chaque tour supplémentaire coûte 8 PC.'}catch(e){if(valid()){status.textContent='Roue indisponible : '+e.message;btn.textContent='Réessayer';btn.disabled=false}}}
 btn.addEventListener('click',async()=>{
  if(wheelBusy.has(uid)||!valid())return;
  if(!data){await load();return}
  let pending=getPending();
  if(!pending){
   if(!data.free_available&&(data.paid_remaining<=0||Number(data.balance)<8))return;
   pending={id:crypto.randomUUID(),free:!!data.free_available};savePending(pending);
  }
  wheelBusy.add(uid);btn.disabled=true;btn.textContent='Tour en cours…';status.textContent='Tirage en cours…';
  try{
   const response=await db.rpc('club_wheel_spin',{p_request:pending.id,p_free:pending.free});
   if(response.error){
    if(response.error.code==='P0001'||response.status===400||response.status===401||response.status===403)savePending(null);
    throw Error(response.error.message);
   }
   const result=response.data;savePending(null);
   if(!result||!wheelPrizes.some(p=>p[0]===result.prize))throw Error('Résultat indisponible. Consulte l’historique.');
   if(valid()){
    const index=wheelPrizes.findIndex(p=>p[0]===result.prize),target=(360-index*step)%360;
    rotation+=4*360+(target-(rotation%360)+360)%360;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced)wheel.style.transition='none';
    wheel.style.transform='rotate('+rotation+'deg)';
    if(!reduced)await new Promise(resolve=>setTimeout(resolve,2400));
   }
   if(src().user?.id===uid){
    model.balance=Number(result.status.balance);
    pages('club_v2_activity',q=>q.eq('user_id',uid).order('id')).then(rows=>{if(src().user?.id===uid)model.activity=rows}).catch(console.warn);
    document.dispatchEvent(new Event('club-challenge-points-changed'));document.dispatchEvent(new Event('five-bet-points-changed'));document.dispatchEvent(new Event('club-community-changed'));
   }
   if(valid()){status.textContent=result.prize==='none'?'Aucun gain pour ce tour.':'Gain : '+result.label+' !';status.dataset.gain=result.prize==='none'?'no':'yes';draw(result.status)}
  }catch(e){if(valid()){await load();status.textContent='Tour non confirmé : '+e.message;delete status.dataset.gain}}
  finally{wheelBusy.delete(uid);if(valid()&&data)draw(data);else if(src().user?.id===uid&&tab==='wheel')paint()}
 });
 load();
}
const wheelCss=String.raw`
.fw-root{color:#f4f6f2;width:100%;margin:0 auto 28px}.fw-root *{box-sizing:border-box}.fw-head{margin:0 0 18px;padding:24px;border:1px solid #3e4a39;background:linear-gradient(120deg,#202c20,#101612);border-radius:16px}.fw-kicker{color:#d9ff32;letter-spacing:2px;font:800 11px/1.2 Arial,sans-serif}.fw-head h2{margin:8px 0;font-size:clamp(25px,4vw,43px);line-height:1.04}.fw-head p,.fw-odds>p{color:#bfc8bf;margin:8px 0;font-size:13px;line-height:1.5}.fw-main{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;align-items:start}.fw-panel{min-width:0;background:#171c18;border:1px solid #38433a;border-radius:16px;padding:18px}.fw-aside{display:grid;gap:14px}.fw-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.fw-stat{background:#111713;border:1px solid #354135;border-radius:10px;padding:12px 6px;text-align:center}.fw-stat small{display:block;color:#aab8a9;font-size:10px;margin-bottom:5px}.fw-stat strong{font-size:clamp(12px,2vw,18px);color:#e2ff85}.fw-stage{position:relative;width:min(100%,390px);aspect-ratio:1;margin:24px auto}.fw-wheel{border:6px solid #d5decc;border-radius:50%;width:100%;height:100%;position:relative;box-shadow:0 0 0 5px #374537,0 12px 32px #0008;overflow:hidden;transition:transform 2.4s cubic-bezier(.12,.72,.16,1)}.fw-wheel-label{position:absolute;transform:translate(-50%,-50%);font-size:clamp(9px,1.4vw,14px);font-weight:900;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap;pointer-events:none}.fw-hub{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:22%;aspect-ratio:1;border:3px solid #c9ef49;background:#121b13;border-radius:50%;display:grid;place-items:center;font-size:clamp(13px,3vw,25px);font-weight:950;letter-spacing:-1px;color:#d9ff32;box-shadow:0 2px 12px #0009}.fw-pointer{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:13px solid transparent;border-right:13px solid transparent;border-top:27px solid #f6f9ed;filter:drop-shadow(0 2px 3px #000)}.fw-spin{display:block;width:100%;border:0;border-radius:10px;background:#d9ff32;color:#142015;font-size:15px;font-weight:900;padding:15px;cursor:pointer}.fw-spin:disabled{background:#3a4639;color:#b5c3b4;cursor:not-allowed}.fw-spin:focus-visible{outline:2px solid white;outline-offset:3px}.fw-status{text-align:center;font-size:15px;line-height:1.4;min-height:44px;margin:12px 0 4px;color:#e0e9df}.fw-status[data-gain=yes]{font-weight:900;color:#d9ff32}.fw-reset{display:block;font-size:11px;text-align:center;color:#a7b3a5}.fw-panel h3{margin:0 0 14px;font-size:18px}.fw-odds-row,.fw-history-row{display:flex;align-items:center;gap:10px;border-bottom:1px solid #303c31;padding:10px 0;font-size:13px}.fw-odds-row strong,.fw-history-row>span{margin-left:auto;white-space:nowrap}.fw-dot{flex:none;width:12px;height:12px;border-radius:3px;border:1px solid #b5c6ac66}.fw-note{display:block;font-size:11px;line-height:1.55;color:#b5c2b4;margin-top:12px}.fw-history-row>div{min-width:0;display:grid;gap:5px}.fw-history-row small{color:#aab7a8;font-size:11px}.fw-history-list>p{font-size:13px;color:#aab7a8}.fw-history-row:last-child,.fw-odds-row:last-of-type{border-bottom:0}@media(max-width:850px){.fw-main{grid-template-columns:1fr}.fw-stage{width:min(86%,390px)}}@media(max-width:400px){.fw-panel{padding:12px}.fw-stage{width:95%}.fw-wheel-label{font-size:10px}.fw-stats{gap:4px}.fw-head{padding:16px}}@media(prefers-reduced-motion:reduce){.fw-wheel{transition:none}}
`;

paint();queueRefresh();initializeCommunity()
})();
