const KEY="fiveRouenClub";
let db=JSON.parse(localStorage.getItem(KEY)||'{"matches":[],"players":[],"cards":[]}');
const $=s=>document.querySelector(s);
const save=()=>{localStorage.setItem(KEY,JSON.stringify(db));render()};
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
function openModal(title,fields,onSave){
  $("#modalTitle").textContent=title; $("#modalEyebrow").textContent="FIVE ROUEN CLUB"; $("#modal").classList.add("open");
  const f=$("#form"); f.innerHTML=fields.map(x=>`<div class="field"><label>${x.label}</label>${x.type==="select"?`<select name="${x.name}">${x.options.map(o=>`<option>${o}</option>`).join("")}</select>`:`<input name="${x.name}" type="${x.type||"text"}" ${x.required===false?"":"required"}>`}</div>`).join("")+`<button class="modal-submit">ENREGISTRER</button>`;
  f.onsubmit=e=>{e.preventDefault();onSave(Object.fromEntries(new FormData(f)));$("#modal").classList.remove("open");save()};
}
$("#close").onclick=()=>$("#modal").classList.remove("open");
$("#modal").onclick=e=>{if(e.target.id==="modal")$("#modal").classList.remove("open")};
$("#addMatch").onclick=()=>openModal("Créer un match",[
 {name:"name",label:"Nom du match"},
 {name:"date",label:"Date",type:"date"},
 {name:"time",label:"Heure",type:"time"},
 {name:"place",label:"Lieu",required:false},
 {name:"format",label:"Format",type:"select",options:["5v5","6v6","7v7"]},
 {name:"a",label:"Équipe A"},
 {name:"b",label:"Équipe B"}
],v=>db.matches.push({...v,id:Date.now()}));
$("#addPlayer").onclick=()=>openModal("Ajouter un joueur",[
 {name:"name",label:"Prénom / pseudo"},
 {name:"position",label:"Poste",type:"select",options:["GK","DEF","MIL","ATT"]},
 {name:"gen",label:"GEN",type:"number"},
 {name:"goals",label:"Buts",type:"number",required:false}
],v=>db.players.push({...v,id:Date.now(),gen:+v.gen||70,goals:+v.goals||0,assists:0}));
$("#addCard").onclick=()=>openModal("Créer une carte FUT",[
 {name:"player",label:"Joueur"},
 {name:"style",label:"Style",type:"select",options:["Gold","Ice","Fire","Elite"]},
 {name:"gen",label:"GEN",type:"number"},
 {name:"pac",label:"PAC",type:"number"},
 {name:"sho",label:"SHO",type:"number"},
 {name:"pas",label:"PAS",type:"number"},
 {name:"dri",label:"DRI",type:"number"}
],v=>db.cards.push({...v,id:Date.now(),gen:+v.gen||75,pac:+v.pac||75,sho:+v.sho||70,pas:+v.pas||70,dri:+v.dri||75}));
function render(){
  $("#statMatches").textContent=db.matches.length;
  $("#statPlayers").textContent=db.players.length;
  $("#statGoals").textContent=db.players.reduce((a,p)=>a+(+p.goals||0),0);
  $("#statMvp").textContent=db.players.length?Math.max(...db.players.map(p=>+p.gen||0)):"—";
  $("#matchList").innerHTML=db.matches.length?db.matches.map(m=>`<div class="match"><div><small>${esc(m.date)} · ${esc(m.time)} · ${esc(m.place)}</small><div class="team">${esc(m.name)}</div></div><div class="mid">${esc(m.format)}</div><div class="team">${esc(m.a)} <span style="color:#777">VS</span> ${esc(m.b)}</div></div>`).join(""):`<div class="match"><div>Pas encore de match.</div><div class="mid">+</div><div>Crée le premier match</div></div>`;
  $("#playerList").innerHTML=db.players.length?db.players.map(p=>`<div class="player"><div class="avatar"></div><div><div class="player-name">${esc(p.name)}</div><div class="player-meta">${esc(p.position)} · GEN ${p.gen} · ⚽ ${p.goals||0} · 🎯 ${p.assists||0}</div></div><div class="player-actions"><button onclick="bump(${p.id},'goals')">+BUT</button><button onclick="bump(${p.id},'assists')">+PD</button></div></div>`).join(""):`<div class="player"><div></div><div><div class="player-name">Ajoute tes joueurs</div><div class="player-meta">Ils apparaîtront ici.</div></div></div>`;
  const positions=[[50,84],[25,65],[75,65],[50,45],[50,15],[20,38],[80,38]];
  $("#pitch").innerHTML=db.players.slice(0,7).map((p,i)=>`<div class="dot" style="left:${positions[i][0]}%;top:${positions[i][1]}%">${esc(p.name).slice(0,7)}</div>`).join("");
  $("#cardGrid").innerHTML=db.cards.length?db.cards.map(c=>`<div class="fut ${c.style.toLowerCase()}"><div class="rating">${c.gen}</div><div class="position">${esc(c.player)}</div><div style="height:120px"></div><div class="card-player">${esc(c.player)}</div><div class="attrs"><div><b>${c.pac}</b>PAC</div><div><b>${c.sho}</b>SHO</div><div><b>${c.pas}</b>PAS</div><div><b>${c.dri}</b>DRI</div></div></div>`).join(""):`<div class="fut elite"><div class="rating">85</div><div class="position">EXEMPLE</div><div style="height:120px"></div><div class="card-player">TON JOUEUR</div><div class="attrs"><div><b>88</b>PAC</div><div><b>82</b>SHO</div><div><b>80</b>PAS</div><div><b>86</b>DRI</div></div></div>`;
  const ranking=[...db.players].sort((a,b)=>(b.goals||0)-(a.goals||0));
  $("#ranking").innerHTML=ranking.length?ranking.map((p,i)=>`<div class="rank"><strong>#${i+1}</strong><div><b>${esc(p.name)}</b><small style="display:block;color:#777">${esc(p.position)}</small></div><div>⚽ ${p.goals||0}</div><div>GEN ${p.gen}</div></div>`).join(""):`<div class="rank"><strong>#1</strong><div>Ajoute des joueurs pour créer le classement.</div></div>`;
}
function bump(id,key){const p=db.players.find(x=>x.id===id);if(p){p[key]=(p[key]||0)+1;save()}}
render();
