/* Presentation preference, not an authorization mechanism. Supabase roles remain unchanged. */
(() => {
 'use strict';
 const prefix='five-club-view-mode:';
 let mountedKey=null;
 function key(uid){return prefix+uid}
 function preference(uid){
  if(!uid)return 'admin';
  try{return localStorage.getItem(key(uid))==='user'?'user':'admin'}catch{return 'admin'}
 }
 function effective(realAdmin,uid){return realAdmin===true&&!!uid&&preference(uid)!=='user'}
 function reload(){try{if(window.parent!==window&&window.parent.document){window.parent.location.reload();return;}}catch{}window.location.reload()}
 function mount(select,realAdmin,uid){
  if(!select)return;
  const allowed=realAdmin===true&&!!uid;
  mountedKey=allowed?key(uid):null;
  select.hidden=!allowed;
  select.onchange=null;
  if(!allowed)return;
  select.value=preference(uid);
  select.onchange=()=>{
   const value=select.value==='user'?'user':'admin';
   try{localStorage.setItem(key(uid),value)}catch{select.value=preference(uid);alert('Impossible de mémoriser le mode. Vérifie les paramètres du navigateur.');return}
   reload();
  };
 }
 window.addEventListener('storage',e=>{if(mountedKey&&e.key===mountedKey&&e.newValue!==e.oldValue)reload()});
 window.ClubView=Object.freeze({effective,mount,preference});
})();
