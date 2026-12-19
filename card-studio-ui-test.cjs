const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let body;
const noop=()=>{},ctx=new Proxy({measureText:t=>({width:String(t).length*20}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]??noop});
class E{
 constructor(tag,txt){this.tagName=tag.toUpperCase();this.children=[];this.textContent=txt||'';this.dataset={};this.style={};this.attrs={};this.className='';this.parent=null;this.classList={add:noop,toggle:noop}}
 append(...a){for(const x of a){x.parent=this;this.children.push(x)}}prepend(...a){for(const x of a)x.parent=this;this.children.unshift(...a)}
 replaceChildren(...a){for(const x of this.children)x.parent=null;this.children=[];this.append(...a)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}
 setAttribute(k,v){this.attrs[k]=v}getContext(){return ctx}
 get value(){return this._value??this.children[0]?.value??''}set value(v){this._value=String(v)}
 get isConnected(){return this===body||!!this.parent?.isConnected}
 closest(s){for(let node=this;node;node=node.parent)if(match(node,s))return node;return null}
 querySelector(s){return walk(this).find(n=>match(n,s))}querySelectorAll(s){return walk(this).filter(n=>match(n,s))}
}
function match(e,s){if(s.startsWith('.'))return e.className.split(' ').includes(s.slice(1));if(s==='[data-rating]')return e.dataset.rating!==undefined;return e.tagName.toLowerCase()===s}
const walk=e=>[e,...e.children.flatMap(walk)];body=new E('body');const main=new E('main');body.append(main);
const doc={body,createElement:t=>new E(t),dispatchEvent:noop};const window={};
const sandbox={document:doc,window,Event:class{},console,confirm:()=>true,Date,Map,Set,Math,Number,Array,String,Object,Promise,Error,URL,crypto:require('node:crypto'),setTimeout};
vm.runInNewContext(fs.readFileSync(__dirname+'/club-card-studio.js','utf8'),sandbox);
const studio=window.FiveCardStudio, tables={club_card_editions:[],club_card_templates:[],club_card_favorites:[],club_card_comments:[]};let next=1;
function query(table){let act='select',payload,filters=[],single=false,lo=0,hi=9999;const q={select(){return q},eq(k,v){filters.push(x=>x[k]===v);return q},lte(k,v){filters.push(x=>x[k]<=v);return q},order(){return q},range(a,b){lo=a;hi=b;return q},single(){single=true;return q},maybeSingle(){single=true;return q},insert(v){act='insert';payload=v;return q},upsert(v){act='upsert';payload=v;return q},update(v){act='update';payload=v;return q},delete(){act='delete';return q},then(resolve){let data;const matched=table.filter(x=>filters.every(f=>f(x)));if(act==='insert'||act==='upsert'){const r={...payload,id:payload.id||'id'+next++};if(table===tables.club_card_comments){r.user_id=s.user.id;r.created_at=new Date().toISOString()}if(payload.base_stats){r.overall=studio.gen(r.position,r.base_stats,r.detail_stats,r.bonus);r.ratings=studio.ratings(r.base_stats,r.detail_stats,r.bonus);r.member_id='u1';r.created_at=new Date().toISOString()}table.push(r);data=[r]}else if(act==='update'){matched.forEach(r=>Object.assign(r,payload));data=matched}else if(act==='delete'){for(const r of matched)table.splice(table.indexOf(r),1);data=matched}else data=matched.slice(lo,hi+1);resolve({data:single?data[0]||null:data,error:null})}};return q}
const db={from:n=>query(tables[n]),rpc:n=>n==='club_card_collection'?query(tables.club_card_editions.filter(studio.published)):n==='club_member_directory'?Promise.resolve({data:[{user_id:'u1',display_name:'Joueur test'}]}):Promise.resolve({data:null})};
const s={user:{id:'u1'},isAdmin:true,players:[{id:'p1',display_name:'Joueur test',position:'ATT',pace:85,shooting:88,passing:75,dribbling:82,defending:40,physical:78,account_id:'u1'}]};
const api={db,state:()=>s,goto:noop,photoUrl:()=>'',reloadPlayers:async()=>{}};
const find=t=>walk(main).find(x=>x.tagName==='BUTTON'&&x.textContent===t),label=t=>{const e=walk(main).find(x=>x.tagName==='LABEL'&&x.children[0]?.textContent===t);assert(e,'label '+t);return e.children[1]};
async function click(t){const e=find(t);assert(e,'button '+t);await e.onclick()}function change(t,v,evt='onchange'){const e=label(t);e.value=v;e[evt]()}
(async()=>{
 await studio.mountStudio(api,main);assert.equal(main.querySelector('.fcs-gen').textContent,'82 GEN');
 change('Modèle','month');change('Poste','DC');assert.equal(main.querySelector('.fcs-gen').textContent,'64 GEN');change('Poste','BU');
 change('Mode de notation','detail');assert.equal(main.querySelector('.fcs-stats').querySelectorAll('input').length,18);
 change('Bonus d’édition (+0 à +10)','3','oninput');assert.equal(main.querySelector('.fcs-gen').textContent,'85 GEN');
 await click('Enregistrer comme modèle personnel');assert.equal(tables.club_card_templates.length,1);
 await click('Enregistrer le brouillon');assert.equal(tables.club_card_editions.length,1);assert.equal(tables.club_card_editions[0].status,'draft');
 await click('Publier maintenant');assert.equal(tables.club_card_editions.length,1);assert.equal(tables.club_card_editions[0].status,'published');assert.equal(tables.club_card_editions[0].overall,85);
 // Insert out-of-order editions to ensure a stable descending GEN ranking.
 const original=tables.club_card_editions[0];
 for(const [id,overall,name] of [['low',61,'Bas'],['high',96,'Haut'],['middle',79,'Milieu']])tables.club_card_editions.push({...original,id,overall,player_name:name,rating:[overall,overall,overall,overall,overall,overall]});
 s.isAdmin=false;main.replaceChildren();await studio.mountAlbum(api,main);
 const tiles=main.querySelectorAll('.fcs-tile');assert.equal(tiles.length,4);assert.deepEqual(tiles.map(t=>t.querySelector('.fcs-meta').children[0].textContent),['Haut','Joueur test','Milieu','Bas']);assert.equal(tiles[0].querySelector('.fcs-rank').textContent,'#1');
 assert(main.querySelector('.fcs-collection-info'));assert(!find('Anciennes cartes importées'));
 await click('Stats & commentaires');const modal=main.querySelector('.fcs-detail-dialog');assert(modal);assert.equal(modal.querySelector('.fcs-gen').textContent,'96 GEN');assert.equal(modal.querySelectorAll('.fcs-detail-stat').length,6);
 await new Promise(resolve=>setTimeout(resolve,0));const form=modal.querySelector('.fcs-comment-form');form.querySelector('textarea').value='Belle carte !';await form.onsubmit({preventDefault(){}});assert.equal(tables.club_card_comments[0].body,'Belle carte !');assert.equal(tables.club_card_comments[0].card_id,'high');
 assert.equal(modal.querySelector('.fcs-comment').querySelector('p').textContent,'Belle carte !');await click('Supprimer');assert.equal(tables.club_card_comments.length,0);await click('✕ Fermer');assert(!main.querySelector('.fcs-detail-dialog'));
 s.isAdmin=false;main.replaceChildren();await studio.mountAlbum(api,main,'u1');assert(!find('Ouvrir le studio'));assert(find('★ Mettre en avant'));await click('★ Mettre en avant');assert(main.querySelector('.fcs-favorite'));main.replaceChildren();await studio.mountStudio(api,main);assert.equal(main.querySelector('.fcs-feedback').textContent,'Mode Administrateur requis.');
 console.log('PASS mocked DOM: studio, descending GEN ranking, detail/comment submission and deletion, favorite and member/admin mode')
})().catch(e=>{console.error(e);process.exit(1)});
