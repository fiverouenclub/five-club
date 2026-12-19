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
 get isConnected(){return true}
 get value(){return this._value??this.children[0]?.value??''}
 set value(v){this._value=v}
}
function walk(e){return [e,...e.children.flatMap(x=>typeof x==='object'?walk(x):[])]}
const text=e=>walk(e).filter(x=>!x.hidden).map(x=>x.textContent).join(' ');
const body=new E('body'),main=new E('main'),mode=new E('button');body.append(main,mode);
const doc={body,head:new E('head'),querySelector:s=>s==='main'?main:null,getElementById:s=>s==='demoMode'?mode:null,createElement:t=>new E(t),createTextNode:t=>{const e=new E('text');e.textContent=t;return e},addEventListener(){}};

const state={user:{id:'u'},profile:{display_name:'Test'},isAdmin:false,players:[],comments:[]};
let inventory=[],calls=[],balance=100;
const contents=[{id:'one',kind:'shop',active:true,title:'Pseudo coloré',body:'Couleur',payload:{cost:50,stock:1,effect:'color',rarity:'rare'}},{id:'two',kind:'shop',active:true,title:'Trop cher',body:'Test',payload:{cost:500,effect:'xp'}}];
const db={rpc:async (n,p)=>{calls.push([n,p]);if(n==='club_shop_catalog')return{data:[{content_id:'one',sold:inventory.length,price:25},{content_id:'two',sold:0,price:500}]};if(n==='club_shop_buy'){inventory.push({id:'i',user_id:'u',content_id:'one',title:'Pseudo coloré',effect:'color',rarity:'rare',price:25});balance-=25;return{data:'i'}}if(n==='club_shop_use'){inventory[0].equipped=true;return{data:null}}return{data:[]}},from:t=>({select(){return this},eq(){return this},order(){return this},range:async()=>({data:inventory})})};

let source=fs.readFileSync(__dirname+'/club-v2.js','utf8').replace('paint();queueRefresh();initializeCommunity()',`shopCosmeticUid='u';shopCosmetics=[{user_id:'u',effect:'animated'},{user_id:'other',effect:'animated'}];window.testGlow={name:glowName,set:(items)=>shopCosmetics=items}`);
const window={scrollTo(){}};
vm.runInNewContext(source,{state,db,document:doc,window,console,setTimeout,clearTimeout,Intl,Date,crypto,confirm:()=>true});
const node=new E('span');let classes=new Set();node.classList={contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)};
window.testGlow.name(node,'u');assert(classes.has('shop-animated'));window.testGlow.name(node,'no');assert(!classes.has('shop-animated'));window.testGlow.name(node,'other');assert(classes.has('shop-animated'));node.dataset.shopAdmin='true';window.testGlow.name(node,'other');assert(!classes.has('shop-animated'));node.dataset.shopAdmin='false';window.testGlow.set([]);window.testGlow.name(node,'other');assert(!classes.has('shop-animated'));console.log('PASS glow identity, equipped-only, admin protection, unequip');
