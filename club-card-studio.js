/* Original Five Rouen Club collectible card studio. No external design service. */
(function(root){
'use strict';
const WEIGHTS={BU:[20,30,10,22,3,15],AG:[27,19,15,28,2,9],AD:[27,19,15,28,2,9],MOC:[12,19,27,30,3,9],MC:[10,13,31,24,10,12],MDC:[8,5,24,13,29,21],DC:[12,3,12,8,40,25],DG:[23,4,19,14,26,14],DD:[23,4,19,14,26,14],GB:[25,25,15,20,5,10]};
const POS={BU:'Buteur',AG:'Ailier gauche',AD:'Ailier droit',MOC:'Milieu offensif',MC:'Milieu central',MDC:'Milieu défensif',DC:'Défenseur central',DG:'Latéral gauche',DD:'Latéral droit',GB:'Gardien'};
const PRESETS={
 standard:['Standard','#a5fc58','#10271c','clean','angular'],month:['Joueur du mois','#ffd36b','#292013','prism','shield'],
 top:['Joueur TOP 5','#86dfff','#132c65','steel','angular'],evolution:['Joueur en évolution','#53ffc6','#183d33','glow','angular'],
 form:['Joueur en forme','#ff852f','#4d1118','flame','shield'],watch:['Joueur à suivre','#e3b2ff','#25134b','cosmic','rounded'],
 legend:['Légende du club','#ffe693','#161a22','prism','shield'],keeper:['Muraille','#77c4ff','#061b3b','steel','shield'],
 finisher:['Finisseur','#ff525a','#411019','flame','angular'],maestro:['Maestro','#9c93ff','#221c4e','cosmic','rounded'],
 team:['Collectif','#b3dcfe','#204b57','glow','rounded'],revelation:['Révélation','#fd9ae1','#45214b','prism','angular'],
 rock:['Le Roc','#c0c6d0','#292c32','steel','shield'],birthday:['Anniversaire','#ffc0e8','#5a2c64','cosmic','rounded'],
 mystery:['Mystère','#9a8fff','#100f26','cosmic','angular'],founder:['Fondateur','#e4bc75','#352218','prism','shield'],
 custom:['Collection personnalisée','#bbfb70','#171e26','glow','angular']};
const EFFECT={clean:'Épuré',glow:'Néon',prism:'Holographique',flame:'Flammes',cosmic:'Cosmique',steel:'Métallique'};
const SHAPE={angular:'Angles sport',shield:'Écusson',rounded:'Moderne'};
const GROUPS=[['Vitesse','VIT',['Accélération','Vitesse de sprint','Explosivité']],['Tir','TIR',['Finition','Puissance de frappe','Tirs de loin']],['Passe','PAS',['Passes courtes','Vision du jeu','Passes longues']],['Dribble','DRI',['Contrôle','Dribbles','Agilité']],['Défense','DEF',['Interceptions','Tacles','Placement défensif']],['Physique','PHY',['Force','Endurance','Agressivité']]];
const GK=[['Plongeon','PLG',['Détente','Plongeon latéral','Extension']],['Réflexes','REF',['Réflexes proches','Réaction','Arrêts instinctifs']],['Jeu au pied','JAP',['Relances courtes','Relances longues','Précision']],['Placement','PLA',['Placement','Sorties','Anticipation']],['Vitesse','VIT',['Accélération','Sprint','Agilité']],['Prise de balle','PDB',['Prises de balle','Maîtrise aérienne','Sécurité']]];
const groups=p=>p==='GB'?GK:GROUPS;
const num=(n,min,max)=>Math.max(min,Math.min(max,Math.round(Number(n)||0)));
function ratings(base,detail,bonus=0){return base.map((n,i)=>num((detail?Math.floor((detail[i*3]*40+detail[i*3+1]*35+detail[i*3+2]*25+50)/100):Number(n))+Number(bonus),0,99))}
function gen(position,base,detail,bonus=0){return Math.floor((ratings(base,detail,bonus).reduce((s,n,i)=>s+n*WEIGHTS[position][i],0)+50)/100)}
const validColor=(x,f)=>/^#[0-9a-f]{6}$/i.test(x||'')?x:f;
const legacyPosition=p=>({ATT:'BU',MID:'MC',DEF:'DC',GK:'GB'}[p]|| (POS[p]?p:'MC'));
const statsFrom=p=>['pace','shooting','passing','dribbling','defending','physical'].map(k=>num(p?.[k]??p?.overall??70,0,99));
function modelFor(p){const [collection,primary_color,secondary_color,effect,shape]=PRESETS.standard;return {player_id:p.id,player_name:p.display_name,collection,preset:'standard',position:legacyPosition(p.position),base_stats:statsFrom(p),detail_stats:null,bonus:0,primary_color,secondary_color,effect,shape,photo_x:50,photo_y:50,photo_zoom:100,photo_path:null,background_path:null,status:'draft',published_at:null,supersedes:null}}
const escName=x=>String(x||'Joueur').toLocaleUpperCase('fr');
function fitText(ctx,text,x,y,max,size,color,weight=900){ctx.save();ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';let n=size;do{ctx.font=weight+' '+n+'px system-ui, sans-serif';if(ctx.measureText(text).width<=max)break;n-=2}while(n>12);ctx.fillText(text,x,y,max);ctx.restore()}
function path(ctx,shape){ctx.beginPath();if(shape==='rounded'){ctx.moveTo(90,35);ctx.arcTo(870,35,870,1165,55);ctx.arcTo(870,1165,30,1165,55);ctx.arcTo(30,1165,30,35,55);ctx.arcTo(30,35,870,35,55)}else if(shape==='shield'){ctx.moveTo(70,50);ctx.lineTo(450,20);ctx.lineTo(830,50);ctx.lineTo(870,190);ctx.lineTo(845,965);ctx.lineTo(450,1180);ctx.lineTo(55,965);ctx.lineTo(30,190)}else{ctx.moveTo(100,30);ctx.lineTo(807,30);ctx.lineTo(875,116);ctx.lineTo(875,1020);ctx.lineTo(770,1148);ctx.lineTo(98,1175);ctx.lineTo(25,1092);ctx.lineTo(25,145)}ctx.closePath()}
function imageCover(ctx,img,x,y,w,h,panX=50,panY=50,zoom=100,contain=false){if(!img)return;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return;const s=(contain?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih))*zoom/100;const dw=iw*s,dh=ih*s;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,x+(w-dw)*panX/100,y+(h-dh)*panY/100,dw,dh);ctx.restore()}
function draw(canvas,c,photo,bg){
 const scale=canvas.width/900,ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,900,1200);
 const a=validColor(c.primary_color,'#a5fc58'),b=validColor(c.secondary_color,'#10271c'),r=ratings(c.base_stats,c.detail_stats,c.bonus),g=gen(c.position,c.base_stats,c.detail_stats,c.bonus);
 ctx.save();path(ctx,c.shape);ctx.clip();const base=ctx.createLinearGradient(0,0,850,1180);base.addColorStop(0,b);base.addColorStop(.55,'#10151c');base.addColorStop(1,b);ctx.fillStyle=base;ctx.fillRect(0,0,900,1200);
 if(bg){ctx.globalAlpha=.66;imageCover(ctx,bg,0,0,900,1200);ctx.globalAlpha=1}
 const spot=ctx.createRadialGradient(560,410,40,560,410,570);spot.addColorStop(0,a+'89');spot.addColorStop(.56,a+'22');spot.addColorStop(1,a+'00');ctx.fillStyle=spot;ctx.fillRect(0,0,900,1000);
 // Diagonal pitch-light geometry: original visual language for the club.
 ctx.strokeStyle=a+'35';ctx.lineWidth=2;for(let i=-500;i<1200;i+=86){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+640,900);ctx.stroke()}
 if(c.effect==='prism'||c.effect==='steel'){for(let i=0;i<8;i++){const gr=ctx.createLinearGradient(0,i*145,850,i*145+200);gr.addColorStop(0,'#ffffff00');gr.addColorStop(.5,i%2?a+'4d':'#ffffff55');gr.addColorStop(1,'#ffffff00');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,i*145);ctx.lineTo(900,i*145-190);ctx.lineTo(900,i*145-155);ctx.lineTo(0,i*145+35);ctx.fill()}}
 if(c.effect==='cosmic'||c.effect==='glow'){for(let i=0;i<110;i++){let x=(i*173+37)%900,y=(i*311+89)%850;ctx.beginPath();ctx.arc(x,y,i%7===0?3.5:1.6,0,Math.PI*2);ctx.fillStyle=i%4===0?'#ffffffb0':a+'77';ctx.fill()}}
 if(c.effect==='flame'){for(let i=0;i<12;i++){const gr=ctx.createLinearGradient(0,660-i*6,0,50);gr.addColorStop(0,a+'a0');gr.addColorStop(1,a+'00');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(i*77-60,690);ctx.quadraticCurveTo(i*77+160,400,i*77+55,80+(i%4)*120);ctx.quadraticCurveTo(i*77-35,430,i*77+70,690);ctx.fill()}}
 const panel=ctx.createLinearGradient(0,650,0,1100);panel.addColorStop(0,'#080d1400');panel.addColorStop(.30,'#080d14dd');panel.addColorStop(1,'#080d14fa');
 if(photo){imageCover(ctx,photo,145,165,700,600,c.photo_x,c.photo_y,c.photo_zoom,true)}else{ctx.save();ctx.globalAlpha=.28;ctx.fillStyle=a;ctx.beginPath();ctx.arc(555,365,111,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(555,661,225,230,0,Math.PI,0);ctx.fill();ctx.restore();fitText(ctx,escName(c.player_name).slice(0,2),555,400,200,76,'#ffffff88')}
 ctx.fillStyle=panel;ctx.fillRect(0,630,900,565);
 // Score and identity, legible independently of the portrait.
 ctx.fillStyle='#080d14de';ctx.beginPath();ctx.moveTo(55,93);ctx.lineTo(244,93);ctx.lineTo(264,117);ctx.lineTo(264,319);ctx.lineTo(55,319);ctx.closePath();ctx.fill();
 ctx.fillStyle=a;ctx.fillRect(55,93,7,226);
 fitText(ctx,String(g),159,179,187,115,'#ffffff');fitText(ctx,c.position,159,260,170,45,a);fitText(ctx,'GEN',159,304,140,21,'#b9c3cf',700);
 ctx.save();ctx.translate(698,112);ctx.strokeStyle=a;ctx.lineWidth=4;ctx.strokeRect(-83,-31,166,64);fitText(ctx,'FRC',0,1,145,38,a);ctx.restore();
 fitText(ctx,escName(c.collection),450,755,750,31,a,800);
 fitText(ctx,escName(c.player_name),450,818,765,68,'#ffffff');
 ctx.strokeStyle=a+'8a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(90,869);ctx.lineTo(810,869);ctx.stroke();
 const labels=groups(c.position);for(let i=0;i<6;i++){const x=174+(i%3)*276,y=926+Math.floor(i/3)*91;fitText(ctx,String(r[i]),x-24,y,120,54,'#ffffff');fitText(ctx,labels[i][1],x+63,y,90,25,a,800)}
 fitText(ctx,'FIVE ROUEN CLUB',450,c.shape==='shield'?1074:1140,700,22,'#ffffffa0',700);
 ctx.restore();path(ctx,c.shape);ctx.strokeStyle=a;ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#ffffff60';ctx.lineWidth=2;ctx.stroke();
}
const published=c=>c.status==='published'&&!!c.published_at&&new Date(c.published_at).getTime()<=Date.now();
const cardStatus=c=>c.status==='archived'?'Archivée':c.status==='draft'?'Brouillon':published(c)?'Publiée':'Programmée';
const displayDate=x=>x?new Date(x).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'';
const localTime=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
function dom(tag,cls='',txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el}
const error=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const options=o=>Object.entries(o).map(([v,label])=>[v,typeof label==='string'?label:label[0]]);
function button(text,fn,cls=''){const b=dom('button','v2-btn '+cls,text);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){const area=b.closest('.fcs-root');const m=area?.querySelector('.fcs-feedback');if(m){m.textContent=e.message||'Action impossible.';m.dataset.error='true'}else console.error(e)}finally{b.disabled=false}};return b}
function field(parent,label,type,value,opts){const wrap=dom('label','fcs-field'),text=dom('span','',label),input=dom(type==='select'?'select':'input');if(type==='select'){for(const [v,l] of opts){const o=dom('option','',l);o.value=v;input.append(o)}}else input.type=type;if(type!=='file')input.value=value??'';wrap.append(text,input);parent.append(wrap);return input}
function createCanvas(cls=''){const c=dom('canvas',cls);c.width=1080;c.height=1440;c.setAttribute('role','img');return c}
function frame(canvas,c){const f=dom('div','fcs-card-frame fcs-effect-'+c.effect);f.append(canvas);return f}
function blobFromCanvas(c,type='image/png',quality=.92){return new Promise((resolve,reject)=>{try{c.toBlob(b=>b?resolve(b):reject(Error('Export impossible.')),type,quality)}catch{reject(Error('Image externe non exportable. Importe le portrait depuis ton téléphone.'))}})}
function loadImage(url){if(!url)return Promise.resolve(null);return new Promise((resolve,reject)=>{const img=new Image();if(!url.startsWith('blob:')&&!url.startsWith('data:'))img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Image inaccessible. Choisis un fichier local.'));img.src=url})}
const assetBucket='club-card-studio';
function session(api){return api.state().user?.id}
function allowed(api){return !!session(api)&&api.state().isAdmin===true}
function ensureAdmin(api,uid){if(!allowed(api)||session(api)!==uid)throw Error('Mode Administrateur requis.')}
async function rows(api,table,build){const list=[];for(let i=0;;i+=250){const batch=error(await build(api.db.from(table).select('*')).range(i,i+249));list.push(...batch);if(batch.length<250)return list}}
async function collectionRows(api){const result=[];for(let i=0;;i+=250){const batch=error(await api.db.rpc('club_card_collection').order('overall',{ascending:false}).order('player_name').order('id').range(i,i+249));result.push(...batch);if(batch.length<250)return result}}
function mediaManager(api){const cache=new Map();return async path=>{if(!path)return null;const k=session(api)+':'+path;if(!cache.has(k)){cache.set(k,(async()=>{const r=error(await api.db.storage.from(assetBucket).createSignedUrl(path,300));return loadImage(r.signedUrl)})().catch(e=>{cache.delete(k);throw e}))}return cache.get(k)}}
function download(canvas,c){return blobFromCanvas(canvas).then(b=>{const url=URL.createObjectURL(b),a=dom('a'),name=(c.player_name+'-'+c.collection).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9-]+/ig,'-');a.href=url;a.download='FIVE-'+name+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)})}
function feedback(root,text,bad=false){const status=root.querySelector('.fcs-feedback');if(status){status.textContent=text;status.dataset.error=String(bad)}}
function scaffold(parent,title){const root=dom('section','fcs-root v2-card full'),header=dom('div','fcs-head'),h=dom('h2','',title),status=dom('p','fcs-feedback','');status.setAttribute('role','status');header.append(h);root.append(header,status);parent.append(root);return {root,header,status}}
const sortCards=(a,b)=>Number(b.overall)-Number(a.overall)||String(a.player_name).localeCompare(String(b.player_name),'fr')||String(b.published_at||'').localeCompare(String(a.published_at||''))||String(a.id).localeCompare(String(b.id));
async function renderTile(api,c,parent,media,ctl,open=null){
 const tile=dom('article','fcs-tile'),canvas=createCanvas(),f=frame(canvas,c);const shopUid=api.state().players.find(p=>p.id===c.player_id)?.account_id||c.member_id;if(open&&window.FiveClubShop?.has(shopUid,'holographic'))tile.classList.add('shop-card-holo');if(open&&window.FiveClubShop?.has(shopUid,'prestige'))tile.classList.add('shop-card-prestige');canvas.setAttribute('aria-label',c.collection+' de '+c.player_name+' · '+c.overall+' GEN');draw(canvas,c,null,null);if(open){const openCard=dom('button','fcs-card-open');openCard.type='button';openCard.setAttribute('aria-label','Voir les statistiques détaillées et commentaires de '+c.player_name+' · '+c.collection);openCard.onclick=()=>open(c);openCard.append(f);tile.append(openCard)}else tile.append(f);
 const meta=dom('div','fcs-meta');const name=dom('strong','',c.player_name);window.FiveClubShop?.name(name,shopUid);meta.append(name,dom('span','',c.collection+' · '+c.overall+' GEN'));tile.append(meta);const actions=dom('div','fcs-actions');tile.append(actions);parent.append(tile);
 let loaded=Promise.all([media(c.photo_path),media(c.background_path)]).then(([p,b])=>{draw(canvas,c,p,b);return true}).catch(()=>{tile.append(dom('small','fcs-warn','Image indisponible : aperçu sans média.'));return false});
 if(open)actions.append(button('Stats & commentaires',()=>open(c),'primary'));actions.append(button('PNG HD',async()=>{if(!await loaded)throw Error('Le média de cette carte est indisponible.');await download(canvas,c)}));if(ctl)ctl(actions,tile);
 return tile;
}

// A detail is opened only on explicit click; comments never redraw the collection.
function openCardDetail(api,root,c,media){
 const uid=session(api);if(!uid||!root.isConnected)return;
 const prior=root.querySelector('.fcs-detail-dialog');if(prior){prior.close?.();prior.remove()}
 const d=dom('dialog','fcs-detail-dialog'),head=dom('header','fcs-detail-head'),title=dom('h2','',c.player_name+' · '+c.collection),close=button('✕ Fermer',()=>{d.close?.();d.remove()});d.setAttribute('aria-label','Fiche détaillée de '+c.player_name);window.FiveClubShop?.name(title,api.state().players.find(p=>p.id===c.player_id)?.account_id||c.member_id);head.append(title,close);d.append(head);
 const overview=dom('div','fcs-detail-overview'),preview=dom('div','fcs-detail-art'),canvas=createCanvas();canvas.setAttribute('aria-label',c.collection+' de '+c.player_name);draw(canvas,c,null,null);preview.append(frame(canvas,c));overview.append(preview);
 Promise.all([media(c.photo_path),media(c.background_path)]).then(([p,b])=>{if(d.isConnected)draw(canvas,c,p,b)}).catch(()=>{if(d.isConnected)preview.append(dom('small','fcs-warn','Portrait ou fond indisponible.'))});
 const summary=dom('div','fcs-detail-score');summary.append(dom('strong','fcs-gen',c.overall+' GEN'),dom('span','fcs-detail-position',(POS[c.position]||c.position)+' · '+c.position),dom('span','fcs-muted',c.published_at?'Publiée le '+displayDate(c.published_at):''));if(c.bonus>0)summary.append(dom('span','fcs-detail-bonus','+'+c.bonus+' bonus d’édition (plafond 99)'));
 const ratingsList=Array.isArray(c.ratings)?c.ratings:ratings(c.base_stats,c.detail_stats,c.bonus);
 for(const [i,[name,short]] of groups(c.position).entries()){const line=dom('div','fcs-detail-line'),bar=dom('div','fcs-detail-track'),fill=dom('i');fill.style.width=num(ratingsList[i],0,99)+'%';bar.append(fill);line.append(dom('span','',name),bar,dom('b','',String(ratingsList[i])));summary.append(line)}
 overview.append(summary);d.append(overview);
 const stats=dom('section','fcs-detail-section');stats.append(dom('h3','','Statistiques détaillées'));if(!c.detail_stats)stats.append(dom('p','fcs-muted','Cette édition utilise les six statistiques principales. Aucune sous-note n’a été enregistrée.'));
 const statGrid=dom('div','fcs-detail-stat-grid');groups(c.position).forEach(([name,short,labels],i)=>{const box=dom('article','fcs-detail-stat'),base=c.detail_stats?ratings(c.base_stats,c.detail_stats,0)[i]:c.base_stats[i];const t=dom('div','fcs-stat-head');t.append(dom('strong','',name),dom('small','',WEIGHTS[c.position][i]+' % du GEN'),dom('b','',ratingsList[i]+'/99'));box.append(t,dom('small','fcs-muted','Note de base : '+base));if(c.detail_stats)labels.forEach((label,j)=>{const line=dom('div','fcs-substat');line.append(dom('span','',label),dom('b','',String(c.detail_stats[i*3+j])));box.append(line)});statGrid.append(box)});stats.append(statGrid);d.append(stats);
 const comments=dom('section','fcs-detail-section fcs-comment-section'),commentHead=dom('div','fcs-detail-head'),commentTitle=dom('h3','','Commentaires'),commentList=dom('div','fcs-comments-list'),status=dom('p','fcs-comment-status','');status.setAttribute('role','status');
 const form=dom('form','fcs-comment-form'),text=dom('textarea');text.maxLength=1000;text.rows=3;text.placeholder='Ton avis sur cette carte…';text.setAttribute('aria-label','Écrire un commentaire');text.required=true;
 const send=dom('button','v2-btn primary','Publier');send.type='submit';form.append(text,send);
 commentHead.append(commentTitle,button('Actualiser les commentaires',()=>loadComments()));comments.append(commentHead,commentList,form,status);d.append(comments);root.append(d);
 if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
 d.addEventListener?.('close',()=>d.remove());
 let names=new Map(),sequence=0,limit=100,writing=false;
 const alive=()=>d.isConnected&&session(api)===uid;
 function commentError(e){if(alive()){status.textContent=e.message||String(e);status.dataset.error='true'}}
 async function loadComments(){
  const token=++sequence;if(!alive())return;
  try{
   const [r,people]=await Promise.all([api.db.from('club_card_comments').select('id,user_id,body,created_at').eq('card_id',c.id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(0,limit-1),names.size?Promise.resolve(null):api.db.rpc('club_member_directory')]);
   if(!alive()||token!==sequence)return;const data=error(r)||[];
   if(people&&!people.error)names=new Map((people.data||[]).map(p=>[p.user_id,p.display_name]));
   commentTitle.textContent='Commentaires';commentList.replaceChildren();
   if(!data.length)commentList.append(dom('p','fcs-muted','Aucun commentaire pour le moment. Lance la discussion !'));
   for(const post of data){const line=dom('article','fcs-comment'),meta=dom('div','fcs-comment-meta');const name=dom('strong','',names.get(post.user_id)||(post.user_id===uid?'Moi':'Membre du club'));window.FiveClubShop?.name(name,post.user_id);meta.append(name,dom('small','',displayDate(post.created_at)));line.append(meta,dom('p','',post.body));if(post.user_id===uid||allowed(api)){line.append(button('Supprimer',async()=>{if(!alive()||(!allowed(api)&&post.user_id!==uid))throw Error('Suppression non autorisée.');if(!confirm('Supprimer ce commentaire ?'))return;try{error(await api.db.from('club_card_comments').delete().eq('id',post.id).select('id').single());await loadComments();if(alive())status.textContent='Commentaire supprimé.'}catch(e){commentError(e)}}))}commentList.append(line)}
   if(data.length===limit&&limit<1000)commentList.append(button('Voir les commentaires précédents',()=>{limit+=100;return loadComments()}));
  }catch(e){if(token===sequence)commentError(e)}
 }
 form.onsubmit=async e=>{e.preventDefault();if(writing||!alive())return;const body=text.value.trim();if(!body||body.length>1000){commentError(Error('Le commentaire doit contenir 1 à 1000 caractères.'));return}writing=true;send.disabled=true;status.textContent='Publication…';status.dataset.error='false';try{error(await api.db.from('club_card_comments').insert({card_id:c.id,body}));if(!alive())return;text.value='';await loadComments();if(alive())status.textContent='Commentaire publié.'}catch(e){commentError(e)}finally{writing=false;send.disabled=false}};
 status.textContent='Chargement…';loadComments().then(()=>{if(alive()&&status.textContent==='Chargement…')status.textContent=''});return d;
}
async function mountAlbum(api,parent,userId=null){
 const {root,header}=scaffold(parent,userId?'Album de cartes':'Collections Five Rouen Club'),uid=session(api);if(!uid)return;
 if(allowed(api))header.append(button('Ouvrir le studio',()=>api.goto('admin','card-studio'),'primary'));
 if(!userId){const info=dom('aside','fcs-collection-info');info.append(dom('strong','','🏆 UP du TOP 6 de la semaine'),dom('p','','Certaines cartes ont bénéficié d’une hausse de notes grâce au TOP 6 des meilleurs joueurs de la semaine. Le classement est présenté du GEN le plus élevé au plus faible.'));root.append(info)}
 const content=dom('div','fcs-gallery-body');root.append(content);feedback(root,'Chargement des cartes…');
 try{
  if(api.demo){feedback(root,'Les éditions publiées apparaîtront ici.');return}
  const [all,fav]=await Promise.all([collectionRows(api),userId?api.db.from('club_card_favorites').select('card_id').eq('user_id',userId).maybeSingle():Promise.resolve({data:null})]);
  if(!root.isConnected||session(api)!==uid)return;
  const ids=new Set(api.state().players.filter(p=>p.account_id===userId).map(p=>p.id)),cards=all.filter(c=>(!userId||ids.has(c.player_id)||(!api.state().players.find(p=>p.id===c.player_id)?.account_id&&c.member_id===userId)));
  let favorite=error(fav)?.card_id||null;const media=mediaManager(api),search=field(content,'Rechercher','search',''),filter=field(content,'Collection','select','',[['','Toutes'],...Array.from(new Set(cards.map(c=>c.collection))).sort().map(x=>[x,x])]),grid=dom('div','fcs-gallery');content.append(grid);
  const own=userId===uid;const ordered=[...cards].sort(sortCards),ranks=new Map();let rank=0;ordered.forEach((c,i)=>{if(i===0||Number(c.overall)!==Number(ordered[i-1].overall))rank=i+1;ranks.set(c.id,rank)});
  function refresh(){grid.replaceChildren();let visible=cards.filter(c=>(!filter.value||c.collection===filter.value)&&(c.player_name+' '+c.collection).toLocaleLowerCase('fr').includes(search.value.toLocaleLowerCase('fr'))).sort((a,b)=>(userId?Number(b.id===favorite)-Number(a.id===favorite):0)||sortCards(a,b));if(!visible.length){grid.append(dom('p','',cards.length?'Aucune carte correspondante.':'Aucune édition publiée pour le moment.'));return}
   for(const c of visible)renderTile(api,c,grid,media,(actions,tile)=>{if(!userId)tile.prepend(dom('span','fcs-rank'+(ranks.get(c.id)===1?' first':''),'#'+ranks.get(c.id)));if(c.id===favorite)tile.prepend(dom('span','fcs-favorite','★ Carte favorite'));if(own){actions.append(button(c.id===favorite?'Retirer la favorite':'★ Mettre en avant',async()=>{if(session(api)!==uid)throw Error('Session modifiée.');if(c.id===favorite){error(await api.db.from('club_card_favorites').delete().eq('user_id',uid));favorite=null}else{error(await api.db.from('club_card_favorites').upsert({user_id:uid,card_id:c.id},{onConflict:'user_id'}));favorite=c.id}refresh()}))}},card=>openCardDetail(api,root,card,media));
  }
  search.oninput=refresh;filter.onchange=refresh;refresh();feedback(root,'');
 }catch(e){if(root.isConnected)feedback(root,'Album indisponible : '+e.message,true)}
}
// Import images locally. Solid-color edge-connected background removal is optional;
// no external service receives the photo.
async function removeSolidBackground(asset){
 if(!asset?.img)throw Error('Importe un portrait avant le détourage.');
 const img=asset.img,scale=Math.min(1,1200/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height)),c=dom('canvas');c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*scale));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,c.width,c.height);const im=ctx.getImageData(0,0,c.width,c.height),arr=im.data,w=c.width,h=c.height;
 const corners=[0,w-1,(h-1)*w,w*h-1].map(i=>[arr[i*4],arr[i*4+1],arr[i*4+2]]);
 const target=corners[0];if(corners.some(k=>Math.hypot(k[0]-target[0],k[1]-target[1],k[2]-target[2])>75))throw Error('Le fond n’est pas assez uni : utilise un PNG transparent pour un meilleur résultat.');
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;function add(i){if(seen[i])return;seen[i]=1;const j=i*4;if(arr[j+3]===0||Math.hypot(arr[j]-target[0],arr[j+1]-target[1],arr[j+2]-target[2])<=52){queue[tail++]=i;arr[j+3]=0}}
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(head<tail){const i=queue[head++];if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}
 ctx.putImageData(im,0,0);return await blobFromCanvas(c);
}
async function makeAsset(file){if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880||file.size<1)throw Error('Choisis un JPG, PNG ou WEBP de 5 Mo maximum.');const url=URL.createObjectURL(file);try{return {file,url,img:await loadImage(url),path:null}}catch(e){URL.revokeObjectURL(url);throw e}}
function release(asset){if(asset?.url?.startsWith('blob:'))URL.revokeObjectURL(asset.url)}
async function assetFromLegacy(api,p){if(!p.photo_path)return null;try{const url=api.photoUrl(p.photo_path);const response=await fetch(url,{mode:'cors'});if(!response.ok)throw Error('Photo inaccessible');return await makeAsset(await response.blob())}catch{return null}}
async function uploadAsset(api,asset,uid,uploaded){if(!asset)return null;if(asset.path)return asset.path;ensureAdmin(api,uid);const path=uid+'/'+crypto.randomUUID();error(await api.db.storage.from(assetBucket).upload(path,asset.file,{contentType:asset.file.type,upsert:false,cacheControl:'3600'}));uploaded.push(path);return path}
async function mountStudio(api,parent){
 const {root,header}=scaffold(parent,'FIVE CARD STUDIO'),uid=session(api);if(!allowed(api)){feedback(root,'Mode Administrateur requis.',true);return}
 header.append(button('Voir les collections',()=>api.goto('club','collections')));if(api.demo){feedback(root,'Studio disponible sur le site connecté.');return}
 let cards=[],templates=[],model=null,editing=null,photo=null,bg=null,op=0,assetVersion=0,loading=false,initialLoading=false;
 const media=mediaManager(api),players=api.state().players,workspace=dom('div','fcs-workspace'),list=dom('div','fcs-library');root.append(workspace,list);feedback(root,'Chargement du studio…');
 if(!players.length){feedback(root,'Ajoute d’abord un joueur au club.');return}
 const alive=()=>root.isConnected&&allowed(api)&&session(api)===uid;
 async function load(){[cards,templates]=await Promise.all([rows(api,'club_card_editions',q=>q.order('created_at',{ascending:false}).order('id')),rows(api,'club_card_templates',q=>q.order('name').order('id'))]);if(!alive())return;drawLibrary()}
 async function start(p,existing=null,revision=false,duplicate=false){
  const token=++assetVersion;++op;initialLoading=true;release(photo);release(bg);photo=null;bg=null;
  editing=existing&&!revision&&!duplicate&&existing.status==='draft'&&!existing.published_at?existing.id:null;
  model=existing?{...existing,base_stats:[...existing.base_stats],detail_stats:existing.detail_stats?[...existing.detail_stats]:null,player_id:p.id,player_name:p.display_name,supersedes:revision?existing.id:duplicate?null:existing.supersedes,status:'draft',published_at:null}:modelFor(p);
  build();
  try{const [pa,ba]=await Promise.all([existing?.photo_path?media(existing.photo_path).then(img=>({img,path:existing.photo_path})):assetFromLegacy(api,p),existing?.background_path?media(existing.background_path).then(img=>({img,path:existing.background_path})):null]);if(token!==assetVersion||!alive()){release(pa);return}photo=pa;bg=ba;updatePreview()}catch(e){if(alive()&&token===assetVersion){if(existing?.photo_path)photo={path:existing.photo_path,img:null};if(existing?.background_path)bg={path:existing.background_path,img:null};feedback(root,e.message,true);updatePreview()}}finally{if(token===assetVersion)initialLoading=false}
 }
 let canvas,genText,statGrid,photoLabel,bgLabel,previewFrame;
 function updatePreview(){if(!model||!canvas)return;draw(canvas,model,photo?.img,bg?.img);genText.textContent=gen(model.position,model.base_stats,model.detail_stats,model.bonus)+' GEN';previewFrame.className='fcs-card-frame fcs-effect-'+model.effect;photoLabel.textContent=photo?'Portrait chargé':'Aucun portrait';bgLabel.textContent=bg?'Fond personnalisé chargé':'Fond graphique de la collection';for(const e of statGrid.querySelectorAll('[data-rating]')){const i=Number(e.dataset.rating);e.textContent=ratings(model.base_stats,model.detail_stats,model.bonus)[i]+'/99'}}
 function addAssetControls(box,isBg){const label=dom('small','',isBg?'Fond graphique':'Portrait');if(isBg)bgLabel=label;else photoLabel=label;box.append(label);const file=field(box,isBg?'Importer un arrière-plan':'Importer un portrait','file','');file.accept='image/jpeg,image/png,image/webp';file.onchange=async()=>{try{initialLoading=false;const token=++assetVersion,a=await makeAsset(file.files[0]);if(token!==assetVersion||!alive()){release(a);return}if(isBg){release(bg);bg=a}else{release(photo);photo=a}updatePreview()}catch(e){feedback(root,e.message,true)}};
  const action=dom('div','fcs-actions');action.append(button(isBg?'Retirer le fond':'Retirer le portrait',()=>{initialLoading=false;++assetVersion;if(isBg){release(bg);bg=null}else{release(photo);photo=null}updatePreview()}));if(!isBg){action.append(button('Photo actuelle du joueur',async()=>{initialLoading=false;const token=++assetVersion,a=await assetFromLegacy(api,players.find(p=>p.id===model.player_id));if(token!==assetVersion||!alive()){release(a);return}if(!a)throw Error('Photo actuelle inaccessible. Importe un portrait.');release(photo);photo=a;updatePreview()}),button('Détourer le fond uni',async()=>{const token=++assetVersion,b=await removeSolidBackground(photo),a=await makeAsset(b);if(token!==assetVersion||!alive()){release(a);return}release(photo);photo=a;updatePreview();feedback(root,'Détourage local effectué. Vérifie le résultat avant publication.')}))}
  box.append(action)
 }
 function build(){
  workspace.replaceChildren();const left=dom('div','fcs-controls'),right=dom('div','fcs-preview'),top=dom('div','fcs-actions');workspace.append(left,right);
  const chosen=field(left,'Joueur','select',model.player_id,players.map(p=>[p.id,p.display_name]));chosen.onchange=()=>start(players.find(p=>p.id===chosen.value));left.append(top);top.append(button('Nouvelle carte',()=>start(players.find(p=>p.id===model.player_id))),dom('span','fcs-muted',editing?'Brouillon en modification':model.supersedes?'Nouvelle version · ancienne édition conservée':'Nouvelle édition'));
  const section=dom('div','fcs-panel');section.append(dom('h3','','Collection et design'));left.append(section);
  const pick=field(section,'Modèle','select',model.preset,[...options(PRESETS),...templates.map(t=>['template:'+t.id,'Mes modèles · '+t.name])]);const title=field(section,'Nom de l’édition','text',model.collection);title.maxLength=60;
  const colors=dom('div','fcs-fields2'),primary=field(colors,'Couleur principale','color',model.primary_color),secondary=field(colors,'Couleur de fond','color',model.secondary_color);section.append(colors);
  const effect=field(section,'Effet','select',model.effect,options(EFFECT)),shape=field(section,'Forme','select',model.shape,options(SHAPE));
  function designSync(){title.value=model.collection;primary.value=model.primary_color;secondary.value=model.secondary_color;effect.value=model.effect;shape.value=model.shape;updatePreview()}
  pick.onchange=()=>{const v=pick.value;if(v.startsWith('template:')){const t=templates.find(t=>'template:'+t.id===v);Object.assign(model,{preset:'custom',collection:t.name,primary_color:t.primary_color,secondary_color:t.secondary_color,effect:t.effect,shape:t.shape})}else{const [collection,primary_color,secondary_color,effect,shape]=PRESETS[v];Object.assign(model,{preset:v,collection,primary_color,secondary_color,effect,shape})}designSync()};
  for(const [input,key] of [[title,'collection'],[primary,'primary_color'],[secondary,'secondary_color'],[effect,'effect'],[shape,'shape']])input.oninput=()=>{model[key]=input.value;updatePreview()};
  section.append(button('Enregistrer comme modèle personnel',async()=>{ensureAdmin(api,uid);const name=model.collection.trim();if(!name)throw Error('Nom obligatoire.');error(await api.db.from('club_card_templates').upsert({name,primary_color:model.primary_color,secondary_color:model.secondary_color,effect:model.effect,shape:model.shape},{onConflict:'name'}));templates=await rows(api,'club_card_templates',q=>q.order('name').order('id'));if(alive()){pick.replaceChildren(...[...options(PRESETS),...templates.map(t=>['template:'+t.id,'Mes modèles · '+t.name])].map(([v,l])=>{const o=dom('option','',l);o.value=v;return o}));pick.value='template:'+templates.find(t=>t.name===name).id;feedback(root,'Modèle personnel enregistré.')}}));
  section.append(button('Supprimer le modèle personnel sélectionné',async()=>{ensureAdmin(api,uid);const t=templates.find(t=>'template:'+t.id===pick.value);if(!t)throw Error('Sélectionne un modèle personnel.');if(!confirm('Supprimer ce modèle ? Les cartes existantes restent intactes.'))return;error(await api.db.from('club_card_templates').delete().eq('id',t.id));templates=templates.filter(x=>x.id!==t.id);pick.querySelector('option[value="template:'+t.id+'"]')?.remove();pick.value=model.preset;feedback(root,'Modèle supprimé.')}));
  const images=dom('div','fcs-panel');images.append(dom('h3','','Portrait et arrière-plan'));left.append(images);addAssetControls(images,false);addAssetControls(images,true);
  for(const [k,l,min,max] of [['photo_x','Position horizontale',0,100],['photo_y','Position verticale',0,100],['photo_zoom','Zoom du portrait',70,200]]){const r=field(images,l,'range',model[k]);r.min=min;r.max=max;r.oninput=()=>{model[k]=Number(r.value);updatePreview()}}
  const stat=dom('div','fcs-panel');stat.append(dom('h3','','Statistiques et calcul du GEN'));left.append(stat);const pos=field(stat,'Poste','select',model.position,options(POS));const bonus=field(stat,'Bonus d’édition (+0 à +10)','number',model.bonus);bonus.min=0;bonus.max=10;bonus.oninput=()=>{model.bonus=num(bonus.value,0,10);updatePreview()};
  const mode=field(stat,'Mode de notation','select',model.detail_stats?'detail':'simple',[['simple','6 statistiques principales'],['detail','18 sous-statistiques']]);statGrid=dom('div','fcs-stats');stat.append(statGrid);
  function inputs(){statGrid.replaceChildren();groups(model.position).forEach(([name,short,subs],i)=>{const box=dom('div','fcs-stat'),head=dom('div','fcs-stat-head');head.append(dom('strong','',name),dom('small','',WEIGHTS[model.position][i]+' % du GEN'));const result=dom('b','');result.dataset.rating=i;head.append(result);box.append(head);
   const fields=model.detail_stats?subs:[name];fields.forEach((s,j)=>{const k=model.detail_stats?i*3+j:i,v=model.detail_stats?model.detail_stats[k]:model.base_stats[k],input=field(box,model.detail_stats?s+' · '+[40,35,25][j]+' %':'Note','number',v);input.min=0;input.max=99;input.step=1;input.oninput=()=>{const target=model.detail_stats||model.base_stats;target[k]=num(input.value,0,99);updatePreview()};input.onchange=()=>input.value=String(num(input.value,0,99))});statGrid.append(box)})}
  pos.onchange=()=>{model.position=pos.value;inputs();updatePreview()};
  mode.onchange=()=>{if(mode.value==='detail')model.detail_stats=model.base_stats.flatMap(v=>[v,v,v]);else{model.base_stats=ratings(model.base_stats,model.detail_stats,0);model.detail_stats=null}inputs();updatePreview()};
  inputs();stat.append(dom('p','fcs-muted','GEN = somme des 6 notes × poids du poste. Sous-notes : 40 % / 35 % / 25 %. Bonus plafonné à 99. Formule propre au club.'));
  const schedule=dom('div','fcs-panel');schedule.append(dom('h3','','Publication'));left.append(schedule);const when=field(schedule,'Programmer (heure locale)','datetime-local',localTime());when.min=localTime();
  const preserve=dom('p','fcs-muted','Une carte publiée est conservée dans l’album. Modifier une édition publiée crée une nouvelle version.');schedule.append(preserve);
  const commands=dom('div','fcs-actions');commands.append(button('Enregistrer le brouillon',()=>save('draft',null)),button('Publier maintenant',()=>save('published',new Date().toISOString()),'primary'),button('Programmer',()=>{const time=new Date(when.value);if(!Number.isFinite(+time)||+time<=Date.now())throw Error('Choisis une date future.');return save('published',time.toISOString())}));schedule.append(commands);
  canvas=createCanvas();genText=dom('strong','fcs-gen','');previewFrame=frame(canvas,model);right.append(dom('h3','','Aperçu en direct'),genText,previewFrame,button('Exporter en PNG HD',()=>{if(initialLoading||(photo?.path&&!photo.img)||(bg?.path&&!bg.img))throw Error('Attends le chargement des médias ou remplace l’image indisponible.');return download(canvas,model)},'primary'));
  updatePreview();
 }
 async function save(status,when){
  if(loading||initialLoading)throw Error('Chargement ou enregistrement en cours.');ensureAdmin(api,uid);if(!model.collection.trim())throw Error('Nom de collection obligatoire.');
  // Snapshot inputs and prevent racing uploads/selection changes.
  loading=true;workspace.inert=true;const token=++op, snapshot={...model,base_stats:[...model.base_stats],detail_stats:model.detail_stats?[...model.detail_stats]:null},ed=editing,pa=photo,ba=bg;const uploaded=[];feedback(root,'Enregistrement…');
  try{const photo_path=await uploadAsset(api,pa,uid,uploaded),background_path=await uploadAsset(api,ba,uid,uploaded);ensureAdmin(api,uid);if(!alive()||token!==op)throw Error('Édition ou session modifiée.');
   const payload={};for(const k of ['player_id','player_name','collection','preset','position','base_stats','detail_stats','bonus','primary_color','secondary_color','effect','shape','photo_x','photo_y','photo_zoom','supersedes'])payload[k]=snapshot[k];Object.assign(payload,{collection:snapshot.collection.trim(),photo_path,background_path,status,published_at:when});
   const saved=error(await (ed?api.db.from('club_card_editions').update(payload).eq('id',ed):api.db.from('club_card_editions').insert(payload)).select('*').single());
   uploaded.length=0;if(!alive())return;editing=status==='draft'?saved.id:null;model={...saved};if(pa&&photo_path){release(photo);photo={img:pa.img,path:photo_path}}if(ba&&background_path){release(bg);bg={img:ba.img,path:background_path}}
   await load();if(!alive())return;feedback(root,'Carte '+(status==='draft'?'enregistrée':published(saved)?'publiée':'programmée')+' · '+saved.overall+' GEN');if(status!=='draft'){await start(players.find(p=>p.id===saved.player_id),saved,true);feedback(root,'Édition enregistrée. Le studio est prêt pour une nouvelle version.')}else build();
   document.dispatchEvent(new Event('club-community-changed'));
  }catch(e){if(uploaded.length&&allowed(api)&&session(api)===uid)await api.db.storage.from(assetBucket).remove(uploaded);if(alive())feedback(root,e.message,true)}finally{loading=false;workspace.inert=false}
 }
 function drawLibrary(){list.replaceChildren();list.append(dom('h3','','Cartes enregistrées'));const search=field(list,'Rechercher dans les éditions','search',''),filter=field(list,'État','select','',[['','Toutes'],['draft','Brouillons'],['published','Publiées / programmées'],['archived','Archivées']]),gallery=dom('div','fcs-gallery');list.append(gallery);
  function drawList(){gallery.replaceChildren();const items=cards.filter(c=>(!filter.value||filter.value===c.status)&&(c.collection+' '+c.player_name).toLowerCase().includes(search.value.toLowerCase()));if(!items.length)gallery.append(dom('p','','Aucune carte enregistrée.'));
   for(const c of items)renderTile(api,c,gallery,media,(actions,tile)=>{tile.prepend(dom('span','fcs-status',cardStatus(c)+(c.published_at?' · '+displayDate(c.published_at):'')));const p=players.find(p=>p.id===c.player_id);
    if(p){actions.append(button(c.status==='draft'&&!c.published_at?'Modifier':'Créer une nouvelle version',()=>{ensureAdmin(api,uid);return start(p,c,c.status!=='draft'||!!c.published_at)}),button('Dupliquer',()=>{ensureAdmin(api,uid);return start(p,c,false,true)}))}
    if(!c.published_at)actions.append(button('Supprimer brouillon',async()=>{ensureAdmin(api,uid);if(!confirm('Supprimer ce brouillon ?'))return;error(await api.db.from('club_card_editions').delete().eq('id',c.id).select('id').single());if(editing===c.id)await start(players[0]);await load()}));
    else actions.append(button(c.status==='archived'?'Republier':'Archiver',async()=>{ensureAdmin(api,uid);error(await api.db.from('club_card_editions').update(c.status==='archived'?{status:'published',published_at:new Date().toISOString()}:{status:'archived'}).eq('id',c.id).select('id').single());await load();document.dispatchEvent(new Event('club-community-changed'))}));
    if(p&&published(c))actions.append(button('Appliquer les notes au joueur',async()=>{ensureAdmin(api,uid);if(!confirm('Mettre à jour les notes de référence du joueur ? Ses anciennes images et éditions seront conservées.'))return;error(await api.db.rpc('club_card_apply_standard',{p_card:c.id}));feedback(root,'Notes du joueur actualisées.');await api.reloadPlayers?.()}))
   })
  }search.oninput=drawList;filter.onchange=drawList;drawList()
 }
 try{await load();if(!alive())return;await start(players[0]);feedback(root,'')}catch(e){if(alive())feedback(root,'Studio indisponible : '+e.message,true)}
}
const exports={WEIGHTS,POS,PRESETS,groups,ratings,gen,modelFor,draw,mountStudio,mountAlbum,legacyPosition,published,sortCards,openCardDetail};
if(typeof module!=='undefined'&&module.exports)module.exports=exports;else root.FiveCardStudio=exports;
})(typeof window==='undefined'?globalThis:window);
