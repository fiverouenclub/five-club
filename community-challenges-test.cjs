const fs=require('fs'),vm=require('vm'),assert=require('assert');
class E{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.textContent='';this.listeners={};this.isConnected=true;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(){}
 addEventListener(type,fn){this.listeners[type]=fn}
 querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tagName===tag.toUpperCase()?[n]:[]),...n.querySelectorAll(tag)])}
}
const textTree=e=>[e.textContent,...e.children.flatMap(textTree)].join(' ');
const find=(e,p)=>p(e)?e:e.children.map(c=>find(c,p)).find(Boolean);
const source=fs.readFileSync(__dirname+'/club-challenges.js','utf8');
async function run(admin,preview=false){
 const nodes=Object.fromEntries(['clubChallenges','fold-defis','clubPointsBadge'].map(x=>[x,new E('div')]));
 const data={club_challenges:[{id:'c',title:'Jongles',description:'Dix jongles',reward:10,media_kind:'video',archived:false}],club_challenge_entries:[],club_class_points:[{id:'p',user_id:'me',delta:7,reason:'Test',created_at:'2026-12-18T12:00:00Z'},{id:'p2',user_id:'other',delta:2,reason:'Test',created_at:'2026-12-18T12:00:00Z'}],profiles:[{id:'me',display_name:'Moi'},{id:'other',display_name:'Autre membre'}]};
 const db={storage:{from:()=>({})},auth:{getSession:async()=>({data:{session:{user:{id:'me'}}}}),onAuthStateChange:()=>{}},rpc:async name=>({data:name==='club_shared_challenges'?[{entry_id:'approved',challenge_id:'c',user_id:'shared-member',display_name:'Preuve publique',media_path:'path',mime_type:'video/mp4',reviewed_at:'2026-12-19T10:00:00Z'}]:admin}),from(t){return{select(){let rows=data[t];return {eq(k,v){rows=rows.filter(x=>x[k]===v);return this},order(){return this},range:async()=>({data:rows})}}}}};
 vm.runInNewContext(source,{db,ClubView:{effective:role=>role&&!preview},document:{getElementById:id=>nodes[id],createElement:tag=>new E(tag),addEventListener(){}},console,setTimeout,confirm:()=>true,window:{}});
 await new Promise(r=>setTimeout(r,20));
 const screen=textTree(nodes.clubChallenges);
 assert(screen.includes('Jongles'));assert(screen.includes('Preuve publique'));assert(screen.includes('Participations validées · 1'));assert(screen.includes('J’accepte'));assert(screen.includes('7 PC'));assert.equal(nodes.clubPointsBadge.textContent,'7 PC');
 const getFold=()=>find(nodes.clubChallenges,e=>e.className==='cc-shared-proofs cc-shared-fold');
 const first=getFold();assert.equal(first.tagName,'DETAILS');assert.equal(first.open,false);assert.equal(first.children[0].tagName,'SUMMARY');assert.equal(first.children[0].children[0].textContent,'Participations validées · 1');assert(textTree(first.children[1]).includes('Voir la preuve'));
 first.open=true;first.listeners.toggle();
 const reload=find(nodes.clubChallenges,e=>e.textContent==='Actualiser les défis et mes points');await reload.onclick();assert.equal(getFold().open,true);
 getFold().open=false;getFold().listeners.toggle();await find(nodes.clubChallenges,e=>e.textContent==='Actualiser les défis et mes points').onclick();assert.equal(getFold().open,false);
 assert.equal(screen.includes('Administration des défis'),admin&&!preview);assert.equal(screen.includes('Autre membre'),admin&&!preview);
 console.log(admin?'Admin UI rendered: creation, submissions, all member points':'Member UI rendered: challenge, balance, own history only');
}
(async()=>{await run(false);await run(true);await run(true,true)})().catch(e=>{console.error(e);process.exit(1)});
