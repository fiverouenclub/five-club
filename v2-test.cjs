const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
class E{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.textContent='';this.dataset={};this.style={};this.events={};this.attributes={};this.className='';this.classList={add:()=>{},toggle:()=>{}}}
 append(...n){for(const x of n){if(typeof x==='object')x.parent=this;this.children.push(x)}}
 prepend(...n){this.children.unshift(...n)}
 replaceChildren(...n){this.children=[];this.append(...n)}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,f){this.events[k]=f}
 querySelector(s){return walk(this).find(x=>x.tagName?.toLowerCase()===s)}
 closest(s){let x=this;while(x){if(x.tagName?.toLowerCase()===s)return x;x=x.parent}return null}
 reportValidity(){return true}
 get value(){return this._value??this.children[0]?.value??''}
 set value(v){this._value=v}
}
function walk(e){return [e,...e.children.flatMap(x=>typeof x==='object'?walk(x):[])]}
const text=e=>walk(e).filter(x=>!x.hidden).map(x=>x.textContent).join(' ');
const body=new E('body'),main=new E('main'),mode=new E('button');body.dataset.v2Demo='true';body.append(main,mode);
const doc={body,querySelector:s=>s==='main'?main:null,getElementById:s=>s==='demoMode'?mode:null,createElement:t=>new E(t),createTextNode:t=>{const e=new E('text');e.textContent=t;return e},addEventListener(){}};
vm.runInNewContext(fs.readFileSync(__dirname+'/club-v2.js','utf8'),{document:doc,window:{scrollTo(){}},console,setTimeout,clearTimeout,Intl,Date,crypto,confirm:()=>true});
const find=t=>walk(body).find(n=>n.tagName==='BUTTON'&&(n.textContent===t||n.children.some(c=>c.textContent===t)));
async function click(t){const b=find(t);assert(b,'missing button '+t);await(b.onclick?b.onclick():b.events.click?.({preventDefault(){}}));}
(async()=>{
 assert(text(body).includes('125 PC'));await click('Défis & PC');await click('Boutique PC');
 assert(text(body).includes('Badge Supporter'));await click('Acheter · 25 PC');assert(text(body).includes('100 PC'));assert(find('✓ Possédé').disabled);
 await click('Objectifs');await click('Valider mon objectif');assert(find('✓ Terminé aujourd’hui').disabled);
 await click('Social');await click('Sondages');await click('Voter');assert(text(body).includes('Ton vote est enregistré.'));
 await click('Profil');assert(text(body).includes('60 XP'));await click('Les membres');assert(text(body).includes('Joueur exemple'));assert(text(body).includes('Niv. 10'));const other=walk(body).filter(n=>n.tagName==='BUTTON'&&n.textContent==='Voir le profil')[1];await other.events.click();assert(text(body).includes('920 XP'));assert(text(body).includes('Mur du joueur'));await click('Club');await click('Comparateur');assert(text(body).includes('Vitesse'));
 await click('Gestion');assert(text(body).includes('Modérer le chat / notice'));await mode.events.click();assert(!find('Gestion'));assert(text(body).includes('Vestiaire'));await mode.events.click();assert(find('Gestion'));console.log('PASS demo purchase debit and duplicate, daily XP, vote, comparator, admin/member switch')
})().catch(e=>{console.error(e);process.exit(1)});
