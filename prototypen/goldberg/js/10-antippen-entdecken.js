// ---------- Antippen von Dingen: Name kurz anzeigen, dazu Nutzungs-Etiketten (Symbol + Text) ----------
IC.wasser='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6.5 6-11z" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
IC.frage='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3V16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="20" r="1.4" fill="currentColor"/></svg>';
IC.gift='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9.3" cy="9.5" r="1.6" fill="currentColor"/><circle cx="14.7" cy="9.5" r="1.6" fill="currentColor"/><path d="M9 21l6-4M15 21l-6-4" stroke="currentColor" stroke-width="2"/></svg>';
IC.feuer='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.5 3-1-3 0-6 0-9z" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
IC.vorrat='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20c0-4 3-7 7-7s7 3 7 7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="11" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="14.5" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
// Wirkung hergestellter Dinge (beim Antippen in der Ablage)
const WIRK={faustkeil:['Feuerholz geht schneller, auch beim Kombinieren in der Hand; zum Zerlegen von Großwild nötig. Wird automatisch genommen bei: Feuerholz sammeln, Kombinieren',['werkzeug']],grabstock:['Wurzeln ausgraben geht doppelt so schnell. Wird automatisch genommen bei: Nahrung sammeln → Wurzeln',['werkzeug']],schnur:['Zum Binden und Knüpfen',['rohstoff']],
  korb:['Beeren, Obst und Pilze sammeln geht schneller. Wird automatisch genommen bei: Nahrung sammeln → Beeren, Obst oder Pilze',['werkzeug']],
  beutel:['Damit holen sie Wasser, abends wird am Feuer getrunken. Wasser holen sie von selbst',['werkzeug']],wasser:['Trinkwasser im Beutel',['wasser','vorrat']],speer:['Zum Jagen, auch auf größeres Wild. Wölfe bleiben weiter weg, die Wache hat weniger Angst. Wird automatisch genommen bei: Jagen, Nachtwache',['werkzeug','schutz']],
  bogen:['Zum Jagen: schießt weiter und trifft öfter als ein geworfener Speer. Wird automatisch genommen bei: Jagen',['werkzeug']],
  deckel:['Liegt über dem Vorrat am Feuer: hält Fliegen fern, Nahrung bleibt 2 Tage länger gut',['vorrat']],
  schmuck:['Wer sie trägt, fühlt sich wohl und weniger allein',['schutz']],stein:['Rohstoff zum Kombinieren',['rohstoff']],fasern:['Rohstoff zum Kombinieren',['rohstoff']]};
IC.werkzeug='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l10-10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M11 5l4-2 6 6-2 4-3-1-4-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
IC.schutz='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const TAG={werkzeug:['werkzeug','Werkzeug'],schutz:['schutz','Schutz'],nahrung:['beere','Nahrung'],brennholz:['holz','Brennholz'],wasser:['wasser','Wasser'],giftig:['gift','Giftig'],unbekannt:['frage','Unbekannt'],rohstoff:['geo','Rohstoff'],wild:['tier','Wild'],feuer:['feuer','Feuer'],vorrat:['vorrat','Vorrat']};
function objFind(d){const S=settlers,C=[],add=(p,r,f)=>{const v=p.distanceTo(d);if(v<r)C.push([v,f])};
  add(S.fire,.0005,()=>['Lagerfeuer',['feuer'],S.fl>.03?'brennt, Glut für etwa '+Math.round(S.fuel)+' Stunden':'aus']);
  add(S.pile,.0005,()=>['Holzstapel',['brennholz','vorrat'],Math.floor(S.wood)+' Scheite']);
  if(S.foodSpot){const fresh=k=>{const a=S.store[k];if(!a.length)return '';const bad=a.filter(x=>S.day-x.d>shelf(k)).length,left=Math.max(...a.map(x=>shelf(k)-(S.day-x.d)));return bad===a.length?' (verdorben)':bad?' ('+bad+' verdorben)':left<=0?' (wird bald schlecht)':' (noch '+left+(left===1?' Tag':' Tage')+' gut)'};
    add(S.foodSpot,.0006,()=>{const bk=badKinds(S);return [bk.length?'Vorrat am Feuer · Fliegen':'Vorrat am Feuer',bk.length?['nahrung','vorrat','giftig']:['nahrung','vorrat'],FOODK.filter(k=>S.food[k]>0).map(k=>FOOD[k].t+' '+S.food[k]+fresh(k)).join(', ')+(invN('deckel')>0?' · abgedeckt mit Geflecht':bk.length?' · Wer Verdorbenes isst, bekommt Bauchweh':''),bk.length?['🗑 Verdorbenes wegwerfen',()=>tossBad(S,null)]:null]});
    if(S.buzz&&S.buzz[0].visible){const g=S.buzz[0].parent;for(const m of S.buzz)if(m.visible){const v=m.position.clone();g.localToWorld(v);planet.worldToLocal(v);add(v.normalize(),.0004,()=>['Fliegen',['giftig'],'Schwirren um Verdorbenes: '+badKinds(S).map(k=>FOOD[k].t).join(', ')+'. Wer davon isst, bekommt Bauchweh',['🗑 Verdorbenes wegwerfen',()=>tossBad(S,null)]])}}}
  for(const q of S.srcs||[])add(q.pos,q.typ==='obst'?.0007:.0005,()=>{const kn=S.known[q.typ],lft=q.n>0?q.n+' übrig, wächst nach':'leer, wächst nach';
    if(q.gift)return kn?[q.typ==='pilze'?'Giftpilze':'Giftbeeren',['giftig'],lft]:[q.typ==='pilze'?'Pilze mit Punkten':'Busch mit großen Beeren',['unbekannt'],'noch nie probiert · '+lft];
    return [{beeren:'Beerenbusch',obst:'Obstbaum',pilze:'Speisepilze',wurzeln:'Wurzelpflanze'}[q.typ],['nahrung'],lft]});
  for(const q of S.dead)add(q.tree.d,.0006,()=>['Baum mit Totholz',['brennholz'],q.n+' Äste am Boden']);
  for(const q of S.mats||[])add(q.pos,.0004,()=>[q.typ==='stein'?'Kiesel am Ufer':'Schilf',['rohstoff'],q.n>0?q.n+' übrig, kommt nach':'leer, kommt nach']);
  if(S.mg)add(offsetDir(S.pile,S.B,0,.00055),.0005,()=>['Ablage',['rohstoff','vorrat'],(Object.keys(S.mg).filter(k=>invN(k)>0).map(k=>ITEM[k]+' '+invN(k)).join(', ')||'leer')+' · Tippe ein Ding an. Mehr im Wissen am Feuer']);
  const wp=(G,x,y,z)=>{const v=new THREE.Vector3(x,y,z);G.updateMatrixWorld(true);G.localToWorld(v);planet.worldToLocal(v);return v.normalize()};
  if(S.wsN&&S.wsG)for(let i=0;i<S.wsN;i++)add(wp(S.wsG,...S.wsP[i]),.0009,()=>['Windschirm',['schutz'],S.wsN+' von 3 Abschnitten · '+(S.wsN>=2?'hält den Wind ab: am Feuer bleibt es warm, auch wenn es herunterbrennt; nachts weniger Angst':'hält etwas Wind ab, ab 2 Abschnitten bleibt es am Feuer warm')]);
  if(S.mgG)for(const k in WIRK)if(invN(k)>0&&S.mgL[k]){const [,x,z]=S.mgL[k];add(wp(S.mgG,x,.05,z),.0004,()=>[ITEM[k]+' ('+invN(k)+')',WIRK[k][1],WIRK[k][0]])}
  for(const tr of startProps.trees)add(tr.d,tr.k===7?.0004:.0005,()=>tr.k===7?['Busch',[],'']:[tr.k===1?'Nadelbaum':'Laubbaum',[],'Holz zum Bauen (später)']);
  for(const r of startProps.obst)if(r.r>.0003&&!startProps.trees.some(tr=>tr.d===r.d))add(r.d,r.r+.0002,()=>[r.r>.0008?'Riesiger Felsbrocken':'Felsbrocken',['rohstoff'],'Stein für Werkzeuge (später)']);
  if(fauna)for(const a of fauna.list)if(a.d)add(a.d,.0006,()=>[{deer:'Hirsch',rabbit:'Kaninchen',duck:'Ente',bird:'Vogel',wolf:'Wolf'}[a.type]||'Tier',['wild'],'Jagd kommt später']);
  if(!C.length){const sm=sample(faceOf(d,S.ff),d);if(d.distanceTo(startFx.pond)<startFx.pr*1.4)C.push([1,()=>['Tümpel',['wasser'],'Trinkwasser, Enten']]);else if(sm.ft>.05)C.push([1,()=>['Bach',['wasser'],'Trinkwasser']])}
  C.sort((a,b)=>a[0]-b[0]);return C.length?C[0][1]():null}
function objInfo(x,y){if(!settlers||!settlers.G.visible||!settlers.srcs)return false;const d=tapDir(x,y);if(!d)return false;const r=objFind(d);if(!r)return false;if(r[0]==='Lagerfeuer'){wbToggle();return true}
  const e=$('oinfo'),[name,tags,sub]=r;e.innerHTML='';const b=document.createElement('b');b.textContent=name;e.append(b);
  if(sub){const sm=document.createElement('small');sm.textContent=sub;e.append(sm)}
  if(tags.length){const w=document.createElement('div');w.className='tags';for(const k of tags){const [ic,t]=TAG[k],sp=document.createElement('span');sp.className='tag';sp.innerHTML=IC[ic]||'';sp.append(t);w.append(sp)}e.append(w)}
  if(r[3]){const bt=document.createElement('button');bt.className='oact';bt.textContent=r[3][0];for(const ev of ['pointerdown','touchend'])bt.addEventListener(ev,q=>q.stopPropagation(),{passive:true});bt.onclick=q=>{q.stopPropagation();r[3][1]();e.classList.add('off');setTimeout(()=>e.hidden=true,300)};e.append(bt)}
  e.style.left=x+'px';e.style.top=y+'px';e.hidden=false;e.classList.remove('off');clearTimeout(objInfo.t);objInfo.t=setTimeout(()=>{e.classList.add('off');setTimeout(()=>e.hidden=true,450)},r[3]?8000:3500);
  if(AU.ctx)SFX.crackle(.2,0,AU.ctx.currentTime);return true}
// ---------- Entdeckungen beim Erkunden: neues Terrain, neue Nahrungsquelle, unbekanntes Tier, auffällige Geländeform ----------
IC.terrain='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20l7-12 4 6 3-4 6 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
IC.tier='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><ellipse cx="12" cy="16" rx="4.5" ry="3.8"/><circle cx="6" cy="10" r="2"/><circle cx="10" cy="6.5" r="2"/><circle cx="14" cy="6.5" r="2"/><circle cx="18" cy="10" r="2"/></g></svg>';
IC.geo='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19l3-8 5-3 6 2 4 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 13l4 1" stroke="currentColor" stroke-width="2"/></svg>';
const DISC={q:[],cur:null,t:0,seen:new Set()};
// Eine Entdeckung je Schlüssel; Meldung 5 s mit „Gehe zu“ (Kamera fährt hin) und „Schließen“; mehrere warten in einer Reihe
function discover(key,ic,title,sub,d){if(DISC.seen.has(key))return;DISC.seen.add(key);DISC.q.push({ic,title,sub,d:d.clone()});if(!DISC.cur)discNext()}
function discNext(){const n=DISC.q.shift();DISC.cur=n||null;const e=$('disc');if(!n){e.hidden=true;return}
  $('discIc').innerHTML=IC[n.ic]||'';$('discT').innerHTML='';const b=document.createElement('b');b.textContent=n.title;const sm=document.createElement('small');sm.textContent=n.sub;$('discT').append(b,sm);
  e.hidden=false;DISC.t=performance.now()/1000;auSfx('found',n.d)}
function discTick(t){if(DISC.cur&&t-DISC.t>5)discNext()}
$('discX').onclick=()=>discNext();
$('discGo').onclick=()=>{const n=DISC.cur;if(!n)return;const q0=planet.quaternion.clone();planet.quaternion.setFromUnitVectors(n.d,new THREE.Vector3(0,0,1));northUp();
  CAMGO={a:q0,b:planet.quaternion.clone(),t:0};planet.quaternion.copy(q0);zoomTo(Math.min(distTarget,1.0007));discNext()};
for(const ev of ['pointerdown','touchend','wheel'])$('disc').addEventListener(ev,e=>e.stopPropagation(),{passive:true});
let CAMGO=null;function camGoTick(dt){if(!CAMGO)return;CAMGO.t=Math.min(1,CAMGO.t+dt/1.4);const u=CAMGO.t*CAMGO.t*(3-2*CAMGO.t);planet.quaternion.copy(CAMGO.a).slerp(CAMGO.b,u);if(CAMGO.t>=1)CAMGO=null}
function discSetup(S){const f=faces[faceOf(S.fire,S.ff)];DISC.seen.add('b:'+f.biome);S.fireE=sample(S.ff,S.fire).e;S.peakE=S.fireE+250;
  // Was beim Start schon sichtbar ist (nicht im Nebel), gilt als bekannt: kein Schwall von Meldungen am Anfang
  const vis=d=>exploredJS(d)||d.distanceTo(S.fire)<SET_R*2.2;
  for(const q of S.srcs)if(vis(q.pos))DISC.seen.add('f:'+q.typ+(q.gift?'g':''));
  if(fauna)for(const a of fauna.list)if(a.d&&vis(a.d))DISC.seen.add('t:'+a.type);if(vis(startFx.pond))DISC.seen.add('t:duck');
  for(const r of startProps.obst)if(r.r>.0008&&vis(r.d))DISC.seen.add('fels')}
// Prüfen, was ein Siedler in seinem Sichtkreis neu sieht (wird beim Aufdecken aufgerufen)
function discCheck(o,S){const fi=faceOf(o.d,o.f),f=faces[fi],R=SET_R*.9,who=o.name;
  const B=BIOMES[f.biome];if(B&&!f.water)discover('b:'+f.biome,'terrain','Neues Terrain: '+B.n,who+' hat es entdeckt',o.d);
  if(!DISC.seen.has('meer')&&f.neighbors.some(j=>faces[j].water)){const w=f.neighbors.find(j=>faces[j].water);const d=faces[w].center.clone().normalize();if(d.distanceTo(o.d)<.03)discover('meer','geo','Offenes Wasser: '+(BIOMES[faces[w].biome]?BIOMES[faces[w].biome].n:'Meer'),who+' sieht es am Horizont',o.d)}
  const e=sample(fi,o.d).e;if(e>S.peakE){S.peakE=e+300;discover('hoch'+Math.round(e/300),'geo','Anhöhe mit Weitblick',who+' steht '+Math.round(e-S.fireE)+' Höhenmeter über dem Lager',o.d)}
  for(const q of S.srcs)if(q.pos.distanceTo(o.d)<R){const nm={beeren:q.gift?'Busch mit großen Einzelbeeren (unbekannt)':'Beerenbusch',obst:'Obstbaum',pilze:q.gift?'Pilze mit Punkten auf dem Hut (unbekannt)':'Speisepilze',wurzeln:'Wurzelpflanzen (weiße Dolde)'}[q.typ];
    discover('f:'+q.typ+(q.gift?'g':''),'beere','Neue Nahrungsquelle: '+nm,who+' hat sie gefunden',q.pos)}
  if(fauna)for(const a of fauna.list){if(!a.d||a.d.distanceTo(o.d)>R*1.3)continue;const nm={deer:'Hirsche',rabbit:'Kaninchen',duck:'Enten',bird:'Vögel'}[a.type];if(nm)discover('t:'+a.type,'tier','Unbekanntes Tier: '+nm,who+' hat sie beobachtet',a.d)}
  if(o.d.distanceTo(startFx.pond)<startFx.pr*4)discover('t:duck','tier','Unbekanntes Tier: Enten',who+' hat sie am Tümpel gesehen',startFx.pond);
  for(const r of startProps.obst)if(r.r>.0008&&r.d.distanceTo(o.d)<R){discover('fels','geo','Riesiger Felsbrocken',who+' hat ihn entdeckt',r.d);break}}
