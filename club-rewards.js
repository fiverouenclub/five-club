/* Five Rouen Club — 5 PC, one claim every 12 hours per member. */
(()=>{
'use strict';
const box=document.createElement('aside');
box.id='clubRewardPopup';box.className='club-reward-popup';box.hidden=true;
box.setAttribute('aria-label','Récompense de Points de classe');
box.innerHTML='<div class="club-reward-top"><span class="club-reward-gift" aria-hidden="true">🎁</span><div><strong>+5 PC GRATUITS</strong><small>Ta récompense est disponible</small></div></div><button type="button" class="club-reward-claim">Récupérer mes 5 PC</button><span class="club-reward-message" role="status"></span>';
document.body.append(box);
const btn=box.querySelector('button'),msg=box.querySelector('.club-reward-message');
let timer=0,epoch=0,busy=false,userId=null;
const check=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const session=async()=>check(await db.auth.getSession())?.session?.user||null;
function adjust(){
 let bottom=12;
 try{const a=parent.document.getElementById('awardsHomeCard');if(a&&!a.hidden){const r=a.getBoundingClientRect();if(r.height>0&&r.top<innerHeight)bottom=Math.max(bottom,innerHeight-r.top+10);}}catch{}
 box.style.bottom=Math.min(bottom,Math.max(12,innerHeight-box.offsetHeight-12))+'px';
}
function schedule(wait){clearTimeout(timer);timer=setTimeout(refresh,Math.min(60000,Math.max(1000,Number(wait)||1000)));}
function show(data){
 box.hidden=data?.available!==true;btn.disabled=false;btn.textContent='Récupérer mes 5 PC';msg.textContent='';
 if(!box.hidden)adjust();
 schedule(box.hidden?Number(data?.wait_ms)+100:30000);
}
async function refresh(){
 if(busy)return;
 const token=++epoch;clearTimeout(timer);
 try{
  const u=await session();if(token!==epoch)return;
  if(!u){userId=null;box.hidden=true;return;}
  if(userId!==u.id){box.hidden=true;userId=u.id;}
  const data=check(await db.rpc('club_reward_status'));
  if(token!==epoch||busy)return;
  show(data);
 }catch(e){if(token!==epoch)return;box.hidden=true;schedule(30000);console.warn('Récompense indisponible',e.message);}
}
btn.addEventListener('click',async()=>{
 if(busy||box.hidden||!userId)return;
 busy=true;const token=++epoch,claimUser=userId;clearTimeout(timer);btn.disabled=true;btn.textContent='Récupération…';msg.textContent='';
 try{
  const u=await session();if(token!==epoch||u?.id!==claimUser)return;
  const data=check(await db.rpc('club_reward_claim'));
  if(token!==epoch)return;
  show(data);
  document.dispatchEvent(new Event('club-challenge-points-changed'));
  document.dispatchEvent(new Event('five-bet-points-changed'));
  if(typeof notify==='function')notify(data.credited?'🎁 +5 PC ajoutés à ton solde !':'Récompense déjà récupérée. Reviens dans 12 heures.');
 }catch(e){if(token===epoch){msg.textContent='Impossible de récupérer : réessaie.';btn.disabled=false;btn.textContent='Récupérer mes 5 PC';schedule(10000);}}
 finally{busy=false;if(token!==epoch)refresh();}
});
db.auth.onAuthStateChange(event=>{
 if(event==='TOKEN_REFRESHED'||event==='USER_UPDATED')return;
 epoch++;userId=null;box.hidden=true;clearTimeout(timer);setTimeout(refresh,0);
});
window.addEventListener('focus',refresh);
window.addEventListener('resize',adjust);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
try{const a=parent.document.getElementById('awardsHomeCard');if(a)new MutationObserver(adjust).observe(a,{attributes:true,attributeFilter:['hidden','style','class']});}catch{}
refresh();
})();
