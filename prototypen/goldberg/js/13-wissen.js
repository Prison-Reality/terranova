// ---------- Wissen am Feuer: Antippen des Lagerfeuers öffnet das Wissensbuch der Gruppe (Entwurf Wissenssystem, Kap. 2a/3) ----------
// Zeigt nur, was die Gruppe weiß oder gesehen hat. Unentdecktes erscheint nie; Ahnungen nur als vager Satz ohne Ergebnis.
// Gewissheit immer als Symbol + Wort (nie nur Farbe). Gebiete haben feste IDs, der Anzeigename gehört zur Epoche.
function learn(k){const S=settlers;if(S&&S.wk)S.wk.add(k)}
const GEBIET=[ // id, Symbol (Form), Name in Ära I
  ['leben','blatt','Pflanzen- und Tierkunde'],['nahrung','schale','Nahrungskunde'],['koerper','heil','Heilkunde'],['stoffe','kristall','Stein- und Feuerkunde'],
  ['technik','hammer','Handwerk'],['land','kompass','Spuren- und Wegkunde'],['gemeinschaft','zwei','Brauchtum'],['zeichen','auge','Erzählkunst']];
const WSV=(p)=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const GIC={blatt:WSV('<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z"/><path d="M5 19l8-8"/>'),schale:WSV('<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>'),
  heil:WSV('<path d="M12 6v10M7 11h10"/><circle cx="12" cy="11" r="8"/>'),kristall:WSV('<path d="M12 2l6 7-6 13-6-13z"/><path d="M6 9h12"/>'),
  hammer:WSV('<path d="M4 20l10-10"/><path d="M11 5l4-2 6 6-2 4-3-1-4-4z"/>'),kompass:WSV('<circle cx="12" cy="12" r="9"/><path d="M12 5l2.5 7L12 19l-2.5-7z"/>'),
  zwei:WSV('<circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><path d="M3 20c0-4 2.2-7 5-7s5 3 5 7M11 20c0-4 2.2-7 5-7s5 3 5 7"/>'),
  auge:WSV('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')};
// Gewissheit: 0 Unbekannt (Fragezeichen im Kreis), 1 Vermutet (Fragezeichen, halber Rahmen), 2 Erprobt (Haken), 3 Gesichert (Doppelhaken)
const GEW=[['Unbekannt',WSV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>')],
  ['Vermutet',WSV('<path d="M12 3a9 9 0 0 0 0 18"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>')],
  ['Erprobt',WSV('<path d="M5 12.5l4.5 4.5L19 7"/>')],['Gesichert',WSV('<path d="M2 12.5l4.5 4.5L16 7"/><path d="M9 15l2 2 11-10"/>')]];
// Alle Einträge aus dem Spielzustand ableiten: [gebiet, Satz, Gewissheit]
function wbEntries(){const S=settlers,E=[],add=(g,t,s)=>E.push([g,t,s]),wk=S.wk||new Set(),seen=DISC.seen,has=k=>seen.has(k);
  // Seit jeher bekannt
  add('stoffe','Trockenes Totholz brennt und hält das Feuer am Leben',3);add('gemeinschaft','Am Feuer schlafen wir sicher und warm',3);
  add('zeichen','Am Feuer erzählen wir einander, was wir erlebt haben',3);add('land','Tümpel und Bach geben uns Trinkwasser',3);
  const fb=BIOMES[faces[faceOf(S.fire,S.ff)].biome];if(fb)add('land','Unser Lager liegt im '+fb.n,3);
  // Nahrung
  const FN={beeren:'Beeren vom Busch sind essbar',obst:'Obst von Laubbäumen ist essbar',pilze:'Pilze am Baumfuß sind essbar',wurzeln:'Die Wurzel der Pflanze mit weißer Dolde ist essbar'};
  for(const k in FN){const ate=wk.has('iss:'+k),start=k!=='pilze';if(start)add('nahrung',FN[k],3);else if(ate)add('nahrung',FN[k],2);else if(has('f:'+k))add('nahrung',FN[k].replace('sind essbar','sind wohl essbar'),1)}
  if(wk.has('verdorben'))add('nahrung','Vorrat verdirbt nach ein paar Tagen, Fliegen zeigen es an',2);
  if(wk.has('verdorben')&&invN('deckel')<1&&!S.rez.has('fasern+holz+schnur'))add('nahrung','Vermutung: Die Fliegen kommen an offenen Vorrat. Vielleicht hält er länger, wenn man ihn abdeckt',1);
  if(invN('deckel')>0)add('nahrung','Abgedeckter Vorrat bleibt länger gut',2);
  if(wk.has('fackel'))add('gemeinschaft','Mit einer Fackel ist man im Dunkeln sicherer vor Wölfen',2);
  // Gift und Körper
  for(const [k,u,g] of [['pilze','Pilze mit Punkten auf dem Hut','Pilze mit Punkten auf dem Hut sind giftig'],['beeren','Busch mit großen Einzelbeeren','Große Einzelbeeren sind giftig']]){
    if(S.known[k])add('koerper',g,2);else if(has('f:'+k+'g'))add('koerper',u+': essbar oder nicht? Noch nie probiert',0)}
  if(wk.has('wunde'))add('koerper','Äste und Dornen reißen Wunden',2);if(wk.has('sturz'))add('koerper','Im steilen Gelände kann man stürzen',2);
  if(wk.has('entzuendet'))add('koerper','Wunden können sich entzünden',2);if(wk.has('heilt'))add('koerper','Ruhe lässt Wunden heilen',1);
  // Tiere
  const TN={deer:['Hirsche ziehen in Herden und fliehen vor uns',1],rabbit:['Kaninchen sind flink und schlagen Haken',1],duck:['Enten leben auf dem Tümpel',2],bird:['Vögel fliegen im Schwarm und landen auf der Wiese',1],wolf:['Wölfe schleichen nachts ums Lager',1]};
  for(const k in TN)if(has('t:'+k))add('leben',TN[k][0],TN[k][1]);
  if(wk.has('jagd'))add('nahrung','Erlegtes Wild gibt viel Fleisch',2);if(wk.has('jagd_wurf'))add('technik','Speerwurf: anschleichen, geduckt, dann werfen. Braucht Übung',2);if(wk.has('jagd_stich'))add('technik','Auflauern: im Versteck warten und zustechen. Braucht Übung',2);
  if(wk.has('zerlegen'))add('technik','Großwild wird mit dem Faustkeil vor Ort zerlegt',2);else if(wk.has('zerlegen_fehlt'))add('technik','Großwild lässt sich ohne scharfen Stein nicht zerlegen',1);
  if(wk.has('wolf_angriff'))add('leben','Ohne Feuer greifen Wölfe an und rauben Vorrat',2);
  if(wk.has('feuer_aus'))add('stoffe','Ohne Nachlegen geht das Feuer aus, dann kommen die Wölfe näher',2);
  if(wk.has('m:stein'))add('stoffe','Am Bachufer liegen brauchbare Kiesel',2);if(wk.has('m:fasern'))add('stoffe','Schilf am Wasser gibt zähe Fasern',2);
  // Handwerk: gefundene Kombinationen; dreimal gemacht = gesichert
  for(const key of S.rez||[]){const R=REZ[key],n=(S.rezN&&S.rezN[key])||1,g=['brei'].includes(R.r)?'nahrung':R.bau||R.r==='schmuck'?'gemeinschaft':'technik';
    add(g,key.split('+').map(k=>ITEM[k]).join(' + ')+' ergibt '+R.t+(n>1?' ('+n+'× gemacht)':''),n>=3?3:2)}
  for(const k in S.hints||{}){const H=S.hints[k];if(H.ahn&&!S.rez.has(k))add('technik','Ahnung: '+(H.who||'Jemand')+' grübelt über etwas mit '+ITEM[k.split('+')[0]],1)}
  if(wk.has('kind'))add('gemeinschaft','Unsere Gruppe wächst',2);
  // Land: entdeckte Biome und Orte
  for(const k of seen){if(k.startsWith('b:')){const B=BIOMES[k.slice(2)];if(B&&B!==fb)add('land','Jenseits des Lagers liegt '+B.n,2)}}
  if(has('meer'))add('land','In der Ferne liegt offenes Wasser',1);const hi=[...seen].filter(k=>k.startsWith('hoch')).length;if(hi)add('land','Von Anhöhen sieht man weit ins Land'+(hi>1?' ('+hi+' gefunden)':''),2);
  if(has('fels'))add('land','Riesige Felsbrocken liegen in der Gegend',2);
  return E}
// Kompendium: alles, was die Gruppe schon hatte oder kennt, mit Nutzen und (falls bekannt) Herstellung
const KOMP_X={windschirm:['Windschirm','Hält am Feuer den Wind ab: es bleibt warm, auch wenn es herunterbrennt; nachts weniger Angst'],holz:['Holz','Brennholz für das Lagerfeuer; auch zum Kombinieren'],
  brei:['Brei','Sättigt gut, verdirbt aber schnell'],beeren:['Beeren','Nahrung, verderben nach etwa 2 Tagen'],obst:['Obst','Nahrung, hält etwa 4 Tage'],pilze:['Pilze','Nahrung, verderben schon nach einem Tag'],wurzeln:['Wurzeln','Nahrung, halten am längsten (etwa 6 Tage)'],fleisch:['Fleisch','Macht sehr satt, verdirbt nach etwa 2 Tagen']};
function kompEntries(){const S=settlers,wk=S.wk||new Set(),E=[],how=r=>Object.keys(REZ).filter(k=>REZ[k].r===r&&S.rez.has(k)).map(k=>k.split('+').map(x=>ITEM[x]).join(' + '));
  const push=(k,name,txt)=>{const h=how(k);E.push([name,txt,h.length?'Herstellung: '+h.join(' oder '):''])};
  push('holz',...KOMP_X.holz);for(const k of ['beeren','obst','wurzeln','pilze','brei','fleisch'])if(!['pilze','brei','fleisch'].includes(k)||wk.has('iss:'+k)||(S.food[k]||0)>0)push(k,...KOMP_X[k]);
  for(const k in WIRK)if(wk.has('m:'+k)||invN(k)>0)push(k,ITEM[k],WIRK[k][0]);if(S.wsN)push('windschirm',...KOMP_X.windschirm);return E}
// Reiter: oben eine Leiste mit Karten (Symbol + Name + Anzahl), darunter nur die gewählte Karte – kein langes Scrollen
const WB={tab:'dinge'};
function wbRender(){const S=settlers,E=wbEntries(),b=$('wbBody');b.innerHTML='';const tabs=[],secs=[];
  {const K=kompEntries(),sec=document.createElement('section'),h=document.createElement('h3');h.innerHTML=IC.vorrat||'';const hn=document.createElement('span');hn.textContent='Dinge und ihr Nutzen';const hc=document.createElement('small');hc.textContent=K.length+' bekannt';h.append(hn,hc);sec.append(h);
    for(const [n,t,hw] of K){const r=document.createElement('div');r.className='wbRow wbDing';const tx=document.createElement('span');const bb=document.createElement('b');bb.textContent=n;const sm=document.createElement('small');sm.textContent=t+(hw?' · '+hw:'');tx.append(bb,sm);r.append(tx);sec.append(r)}secs.push(['dinge',sec]);tabs.push(['dinge',IC.vorrat||'','Dinge',K.length])}
  const st=$('wbFire');st.textContent=S.fl>.03?'Das Feuer brennt, Glut für etwa '+Math.round(S.fuel)+' Stunden':'Das Feuer ist aus';
  for(const [id,ic,name] of GEBIET){const L=E.filter(e=>e[0]===id);const sec=document.createElement('section');const h=document.createElement('h3');h.innerHTML=GIC[ic];
    const hn=document.createElement('span');hn.textContent=name;const hc=document.createElement('small');hc.textContent=L.length?L.length+(L.length>1?' Erkenntnisse':' Erkenntnis'):'noch nichts';h.append(hn,hc);sec.append(h);
    for(const [,t,g] of L){const r=document.createElement('div');r.className='wbRow g'+g;const tx=document.createElement('span');tx.textContent=t;const gw=document.createElement('span');gw.className='gew';gw.innerHTML=GEW[g][1];gw.append(GEW[g][0]);r.append(tx,gw);sec.append(r)}
    if(L.length){secs.push([id,sec]);tabs.push([id,GIC[ic],name,L.length])}}
  if(!tabs.some(x=>x[0]===WB.tab))WB.tab=tabs[0]?tabs[0][0]:'dinge';
  const bar=$('wbTabs');bar.innerHTML='';for(const [id,ic,name,n] of tabs){const bt=document.createElement('button');bt.className='wbTab'+(id===WB.tab?' on':'');bt.setAttribute('role','tab');bt.setAttribute('aria-selected',id===WB.tab);bt.innerHTML=ic;const sp=document.createElement('span');sp.textContent=name;const sm=document.createElement('small');sm.textContent=n;bt.append(sp,sm);
    bt.onclick=()=>{WB.tab=id;wbRender();b.scrollTop=0;if(AU.ctx)auSfx('rustle',settlers.fire)};bar.append(bt)}
  for(const [id,sec] of secs)if(id===WB.tab)b.append(sec)}
function wbToggle(){const e=$('wb');if(!e.hidden){e.hidden=true;return}wbRender();e.hidden=false;$('wbBody').scrollTop=0;if(AU.ctx)SFX.crackle(.3,0,AU.ctx.currentTime)}
$('wbX').onclick=()=>{$('wb').hidden=true};
for(const ev of ['pointerdown','pointerup','touchstart','touchend','wheel'])$('wb').addEventListener(ev,e=>e.stopPropagation(),{passive:true});
