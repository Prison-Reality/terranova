// ---------- Spielstand: automatisch sichern, beim Start fortsetzen, übersteht neue Versionen ----------
// Speicherorte: Artifact-Datenbank (privat je Person, überlebt neue Deployments) und localStorage (Repo-Version im Browser).
// Format versioniert (SAVE_V): neue Felder bekommen beim Laden Standardwerte, alte Stände laden weiter.
// Gespeichert wird nur, was sich ändert; die Welt selbst entsteht aus dem Startwert (seed) neu.
const SAVE={pend:null,db:null,ref:null,busy:false,last:0,dirty:false,applied:false};
const r5=x=>Math.round(x*1e6)/1e6,v3=v=>[r5(v.x),r5(v.y),r5(v.z)],V3=a=>new THREE.Vector3(a[0],a[1],a[2]);
const NEEDK=['hun','dur','mud','kalt','angst','allein','nahe','krank','gift'];
function saveGather(){const S=settlers;if(!S||!S.food)return null;
  // Nebel: aufgedeckte Spur kompakt als Text (x,y,z,r in Millionstel), bei Bedarf ausgedünnt (Dokument max. 256 KiB)
  let tr=trail;while(tr.length>6000)tr=tr.filter((_,i)=>i%2===0);
  const trs=tr.map(p=>[p.d.x,p.d.y,p.d.z,p.r].map(x=>Math.round(x*1e6)).join(',')).join(';');
  const L=S.list.map(o=>{const q={name:o.name,sex:o.sex,kind:o.kind,d:v3(o.d),seat:r5(o.seat||0)};for(const k of NEEDK)q[k]=r5(o[k]||0);
    if(o.wounds&&o.wounds.length)q.wounds=o.wounds.map(w=>({v:r5(w.v),inf:w.inf,day:w.day}));if(o.schmuck)q.schmuck=true;if(o.sk)q.sk=o.sk;if(o.down)q.down=true;
    if(o.mother){q.mother=o.mother.name;q.father=o.father&&o.father.name;q.born=o.born}if(o.due){q.due=o.due;q.dueS=o.dueS;q.dueF=o.dueF&&o.dueF.name}return q});
  const H={};for(const k in S.hints)H[k]={h:r5(S.hints[k].h),th:r5(S.hints[k].th),ahn:S.hints[k].ahn,who:S.hints[k].who||null};
  return {v:SAVE_V,seed,at:Date.now(),
    s:{clock:r5(S.clock),day:S.day,wood:r5(S.wood),fuel:r5(S.fuel),fl:r5(S.fl),danger:!!S.danger,fireOut:!!S.fireOut,nightOf:S.nightOf,dawnOf:S.dawnOf,guardDay:S.guardDay,kidN:S.kidN||0,peakE:S.peakE,
      store:S.store,known:S.known,srcs:S.srcs.map(q=>q.n),dead:S.dead.map(q=>q.n),mats:(S.mats||[]).map(q=>q.n),inv:S.inv,rez:[...(S.rez||[])],rezN:S.rezN||{},wk:[...(S.wk||[])],hints:H,wsN:S.wsN||0},
    list:L,disc:[...DISC.seen],vis:visited.map(v=>[...v3(v.d),r5(v.r)]),trail:trs}}
function saveApply(st){const S=settlers;SAVE.applied=true;if(!st||st.seed!==seed||!S)return false;const s=st.s||{};
  for(const k of ['clock','day','wood','fuel','fl','danger','fireOut','nightOf','dawnOf','guardDay','kidN','peakE'])if(s[k]!=null)S[k]=s[k];
  if(s.store)for(const k of FOODK){S.store[k]=(s.store[k]||[]).map(x=>({d:x.d,g:!!x.g}));S.food[k]=S.store[k].length}foodStore(S);
  Object.assign(S.known,s.known||{});
  const same=(a,b)=>a&&a.length===b.length;
  if(same(s.srcs,S.srcs))S.srcs.forEach((q,i)=>{q.n=s.srcs[i];foodShow(q)});
  if(same(s.dead,S.dead))S.dead.forEach((q,i)=>{q.n=s.dead[i];q.sticks.forEach((m,j)=>m.visible=j<q.n)});
  if(S.mats&&same(s.mats,S.mats))S.mats.forEach((q,i)=>{q.n=s.mats[i];q.m.geometry.setDrawRange(0,q.n*q.per)});
  if(s.inv)Object.assign(S.inv,s.inv);matShow(S);S.rez=new Set(s.rez||[]);S.rezN=s.rezN||{};S.wk=new Set(s.wk||[]);
  for(const k in s.hints||{})if(S.hints[k])Object.assign(S.hints[k],s.hints[k],{try:null});S.wsN=s.wsN||0;wsShow(S);
  // Siedler: die ersten fünf gibt es schon (gleiche Welt), Kinder neu bauen
  const byName={};for(const o of S.list)byName[o.name]=o;
  for(const q of st.list||[]){let o=byName[q.name];
    if(!o){const m=byName[q.mother]||S.list[0];o=S.build(q.sex,m.hairC||'#4a3020',S.tun[S.list.indexOf(m)%5]||'#8a5a3a',q.kind==='kind');o.g.scale.setScalar(.0005*(q.kind==='kind'?.6:.95));
      Object.assign(o,{st:'idle',tm:1,sex:q.sex,name:q.name});S.list.push(o);byName[q.name]=o}
    Object.assign(o,{d:V3(q.d).normalize(),seat:q.seat,kind:q.kind||'adult',st:'idle',tm:1,job:null,order:null,tgt:null,stuck:0});o.f=faceOf(o.d,o.f);
    for(const k of NEEDK)if(q[k]!=null)o[k]=q[k];o.wounds=(q.wounds||[]).map(w=>({...w}));if(q.schmuck)o.schmuck=true;if(q.sk)o.sk={...q.sk};if(q.down){o.down=true;o.st='down';o.tm=1e9}if(q.born!=null)o.born=q.born;if(q.due){o.due=q.due;o.dueS=q.dueS!=null?q.dueS:q.due-4}}
  for(const q of st.list||[]){const o=byName[q.name];if(q.mother){o.mother=byName[q.mother]||null;o.father=byName[q.father]||null}if(q.dueF)o.dueF=byName[q.dueF]||null}
  S.beds=null;S.guard=null;S.guardDay=-1;
  for(const k of st.disc||[])DISC.seen.add(k);
  // Nebel: besuchte Orte und Spur wieder aufdecken
  if(st.vis&&st.vis.length){visited=st.vis.map(a=>({d:V3(a).normalize(),r:a[3]}));fogSync();updateMaxD()}
  for(const p of (st.trail||'').split(';')){if(!p)continue;const a=p.split(',').map(x=>+x/1e6);fmPaint(V3(a).normalize(),a[3])}
  fogTex.needsUpdate=true;evt('Willkommen zurück: Tag '+((S.day||0)+1)+' in Welt Nr. '+seed,'feuer');return true}
// Schreiben: localStorage sofort, Datenbank höchstens alle 30 s (eine Schreibung zur Zeit)
function saveNow(force){const st=saveGather();if(!st)return;const txt=JSON.stringify(st);
  try{localStorage.setItem(SAVE_KEY,txt)}catch(e){}
  if(SAVE.ref&&!SAVE.busy&&(force||performance.now()-SAVE.last>30000)){SAVE.busy=true;SAVE.last=performance.now();
    SAVE.ref.set({v:SAVE_V,at:st.at,seed,data:txt}).catch(()=>{}).finally(()=>{SAVE.busy=false})}}
function saveTick(t){if(!settlers||!settlers.food)return;if(SAVE.pend){const p=SAVE.pend;SAVE.pend=null;saveApply(p);return}
  if(!SAVE.applied)SAVE.applied=true;if(t-(saveTick.t||0)>10){saveTick.t=t;saveNow(false)}}
addEventListener('pagehide',()=>saveNow(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)saveNow(true)});
// Start: lokaler Stand (aus 01-welt.js) sofort, Datenbank-Stand sobald erreichbar; der jüngere gewinnt
if(SAVE0&&SAVE0.seed===seed)SAVE.pend=SAVE0;
(async()=>{try{if(!window.claude||!claude.use)return;const db=await claude.use('db'),user=await claude.use('user');if(!db||!user)return;const id=await user.id();if(!id)return;
  SAVE.ref=db.collection('data/users/'+id).doc('spielstand');if(NEU_Q)return;const snap=await SAVE.ref.get();if(!snap.exists)return;const b=snap.data();
  if(!b||!b.data||(b.v||0)>SAVE_V)return;const st=JSON.parse(b.data);const loc=SAVE0&&SAVE0.seed===seed?SAVE0:null;if(loc&&loc.at>=st.at)return;
  if(SEED_Q&&+SEED_Q[1]!==st.seed)return; // ausdrücklich andere Welt gewählt
  if(st.seed!==seed){seed=st.seed;try{const u=new URL(location.href);u.searchParams.set('seed',seed);history.replaceState(null,'',u)}catch(e){}build(false);seedShow()}
  SAVE.applied=false;SAVE.pend=st}catch(e){}})();
// Neue Welt: Spielstand verwerfen, neuer Startwert
function newWorld(){seed=1+Math.floor(Math.random()*999999);try{localStorage.removeItem(SAVE_KEY);const u=new URL(location.href);u.searchParams.set('seed',seed);history.replaceState(null,'',u)}catch(e){}
  SAVE.pend=null;build(false);seedShow();setTimeout(()=>saveNow(true),3000)}
// Spielstand als Text: kopieren und einfügen (für andere Geräte)
async function saveCopy(){const st=saveGather();if(!st)return;const txt=JSON.stringify(st);try{await navigator.clipboard.writeText(txt);evt('Spielstand kopiert','vorrat')}catch(e){prompt('Spielstand (kopieren):',txt)}}
function savePaste(){const txt=prompt('Spielstand hier einfügen:');if(!txt)return;try{const st=JSON.parse(txt);if(!st||!st.seed||(st.v||0)>SAVE_V)throw 0;
  if(st.seed!==seed){seed=st.seed;build(false);seedShow()}SAVE.applied=false;SAVE.pend=st}catch(e){evt('Das ist kein gültiger Spielstand','frage')}}
$('wbNew').onclick=()=>{if(confirm('Neue Welt beginnen? Der jetzige Spielstand geht verloren.')){$('wb').hidden=true;newWorld()}};
$('wbCopy').onclick=saveCopy;$('wbPaste').onclick=()=>{$('wb').hidden=true;savePaste()};
