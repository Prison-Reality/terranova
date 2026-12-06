// ---------- Klappbuch (erste Befehlsstufe, Entwurf Kap. 10): Siedler antippen -> WER / TUT / WAS-WO -> ggf. Ziel antippen ----------
// Ein Befehl überschreibt die Eigeninitiative, bis er erledigt ist; abends enden alle Befehle (Bedürfnisse gehen vor).
const IC={ // Symbole (Form), immer mit Text
  holz:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 15l17-6M4 19l17-6M5 11l15-5"/></g></svg>',
  erk:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor"/></svg>',
  gehen:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-3.3 0-6 2.6-6 5.9C6 13.3 12 21 12 21s6-7.7 6-12.1C18 5.6 15.3 3 12 3z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9" r="2.2" fill="currentColor"/></svg>',
  auto:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  alle:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor"/><circle cx="16" cy="8" r="3" fill="currentColor"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M10 20c0-4 3-6 6-6s6 2 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  m:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="14" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 10l6-6M15 4h5v5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  kind:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.5" fill="currentColor"/><path d="M6 21c0-5 2.5-8 6-8s6 3 6 8z" fill="currentColor"/><path d="M12 1.5l.8 1.8 1.9.2-1.4 1.3" fill="none" stroke="currentColor"/></svg>',
  w:'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 14v8M8.5 18.5h7" fill="none" stroke="currentColor" stroke-width="2"/></svg>'};
IC.kreuz='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
IC.funke='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
IC.beere='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="3.5"/><circle cx="15" cy="16" r="3.5"/><circle cx="11.5" cy="9.5" r="3.5"/><path d="M12 6c0-2 1-3 3-4"/></g></svg>';
const TUT={
  feuerholz:{t:'Feuerholz sammeln',ic:'holz',ein:'sammelt Feuerholz',mehr:'sammeln Feuerholz',wo:[['naechst','Am nächsten Baum','am nächsten Baum'],['tippen','Baum antippen','an dem Baum, den du antippst']]},
  nahrung:{t:'Nahrung sammeln',ic:'beere',ein:'sammelt',mehr:'sammeln',wo:[['beeren','Beeren','Beeren'],['obst','Obst','Obst'],['pilze','Pilze','Pilze'],['wurzeln','Wurzeln','Wurzeln'],['tippen','Fundstelle antippen','Nahrung an der Stelle, die du antippst']]},
  rohstoff:{t:'Rohstoffe sammeln',ic:'geo',ein:'sammelt',mehr:'sammeln',wo:[['stein','Steine','Steine'],['fasern','Fasern (Schilf)','Fasern']]},
  jagen:{t:'Jagen',ic:'tier',ein:'jagt',mehr:'jagen',wo:[['wurf','Anschleichen und werfen',': anschleichen und werfen'],['stich','Auflauern und zustechen',': auflauern und zustechen'],['tippen','Tier antippen','das Tier, das du antippst']]},
  tragen:{t:'Verletzte ans Feuer tragen',ic:'kreuz',ein:'trägt mit einem Helfer Verletzte ans Feuer',mehr:'tragen Verletzte ans Feuer',nacht:true,wo:[['-','Zum Feuer','']]},
  nachlegen:{t:'Holz nachlegen',ic:'feuer',ein:'legt Holz ins Feuer',mehr:'legen Holz ins Feuer',nacht:true,wo:[['-','Ins Lagerfeuer','']]},
  kombinieren:{t:'Kombinieren',ic:'funke',ein:'kombiniert',mehr:'kombinieren',nacht:true,wo:[['mix','',''] ]},
  erkunden:{t:'Erkunden',ic:'erk',ein:'erkundet',mehr:'erkunden',wo:[['frei','Wo es noch unbekannt ist',', wo es noch unbekannt ist'],['tippen','Ort antippen','rund um den Ort, den du antippst']]},
  gehen:{t:'Hierhin gehen',ic:'gehen',ein:'geht',mehr:'gehen',wo:[['tippen','Ort antippen','zu dem Ort, den du antippst']]},
  auto:{t:'Selbst entscheiden',ic:'auto',ein:'entscheidet wieder selbst',mehr:'entscheiden wieder selbst',wo:[['-','–','']]}};
const KB={mix:[],open:false,wer:null,tut:'feuerholz',wo:'naechst',wait:false,sel:null,mark:null,msgT:0};
const $=id=>document.getElementById(id);
function kbNight(){if(!settlers)return false;const tod=(settlers.clock/DAY+.08)%1;return tod>.66}
function kbAd(){return settlers.list.filter(o=>o.kind!=='kind')}
function kbWho(){if(KB.kid)return [KB.kid];return KB.wer==='alle'?kbAd():kbAd().filter(o=>o.name===KB.wer)}
function kbWerT(){const o=settlers.list.find(q=>q.name===KB.wer),e=$('kbWerT');if(!o){e.textContent='Tut';return}const p=[];  /* Name steht am Siedler; hier nur, was er gerade hält oder trägt */
  if(o.thM&&o.thM.visible&&WIRK[o.thK])p.push('hält '+ITEM[o.thK]+': '+WIRK[o.thK][0]);if(o.schmuck)p.push('trägt eine Kette: '+WIRK.schmuck[0]);e.textContent=p.length?'Tut · '+p.join(' · '):'Tut'}
function kbRender(){if(!settlers)return;const T=TUT[KB.tut];if(!T.wo.some(w=>w[0]===KB.wo))KB.wo=T.wo[0][0];
  const btn=(grp,val,html,on)=>`<button class="kb-o" data-g="${grp}" data-v="${val}" aria-pressed="${on}">${html}</button>`;
  const solo=KB.sel&&kbAd().includes(KB.sel); /* angetippte Person: nur sie zeigen */
  $('kbWer').innerHTML=(solo?[KB.sel]:kbAd()).map(o=>btn('wer',o.name,`${IC[o.sex]}<span>${o.name}<small>${o.due?'erwartet ein Kind · ':''}${kbDoing(o)} · ${hunTxt(o)}</small></span>`,KB.wer===o.name)).join('')+(solo?'':btn('wer','alle',`${IC.alle}<span>Alle</span>`,KB.wer==='alle'));
  kbWerT();kbPane();
  $('kbTut').innerHTML=Object.entries(TUT).map(([k,v])=>`<button class="kb-o kb-ic" data-g="tut" data-v="${k}" aria-pressed="${KB.tut===k}" aria-label="${v.t}" title="${v.t}">${IC[v.ic]}<span>${v.t}</span></button>`).join(''); /* nur Symbole, das gewählte zeigt seinen Namen */
  if(KB.tut==='kombinieren'){const cnt=k=>KB.mix.filter(x=>x===k).length;$('kbWo').innerHTML=MIXABLE.filter(k=>invN(k)>0).map(k=>btn('mix',k,`<span>${ITEM[k]} <small class="kb-n">${k==='feuer'?'brennt':invN(k)}${cnt(k)?' · ×'+cnt(k):''}</small></span>`,cnt(k)>0)).join('')+(KB.mix.length?btn('mixclr','-','<span>✕ Auswahl leeren</span>',false):'')||'<span class="kb-none">Noch nichts zum Kombinieren auf Lager</span>'}
  else $('kbWo').innerHTML=T.wo.map(([k,t])=>btn('wo',k,`<span>${t}</span>`,KB.wo===k)).join('');
  const alle=KB.wer==='alle',w=T.wo.find(x=>x[0]===KB.wo),night=kbNight()&&!T.nacht;
  const mixT=KB.tut==='kombinieren',wer=alle?kbAd()[0].name:KB.wer;
  $('kbSatz').textContent=night?'✗ Es wird dunkel: alle gehen ans Feuer. Aufträge erst wieder am Morgen.':mixT?(KB.mix.length?'„'+wer+' kombiniert '+KB.mix.map(k=>ITEM[k]).join(' + ')+'.“':'Wähle zwei oder drei Dinge aus der Ablage oder dem Vorrat.'):'„'+(alle?'Alle':KB.wer)+' '+(alle?T.mehr:T.ein)+(w[2]?(w[2][0]===','?'':' ')+w[2]:'')+'.“';
  const mixOk=!mixT||KB.mix.length>=2;$('kbOk').hidden=night||!mixOk;$('kbOk').disabled=night||!mixOk;$('kbOk').textContent=night?'':!mixOk?'Zwei oder drei Dinge wählen':KB.wo==='tippen'?'✓ Weiter: Ziel antippen':'✓ Auftrag erteilen'}
function kbDoing(o){const T=settlers&&settlers.tryst;if(T&&(o===T.m||o===T.w))return 'zu zweit unter dem Fell';if(o.st==='sleep')return 'schläft';if(o.st==='nap')return (o.krank||0)>35?'liegt und erholt sich':'ruht sich aus';if(o.st==='sit')return o.eatA>0?'isst am Feuer':o===settlers.guard&&kbNight()?'hält Wache':'sitzt am Feuer';if(o.st==='home')return o.torch?'geht mit Fackel zum Feuer':'geht zum Feuer';const j=o.job,O=o.order;if(j&&j.ph==='holen')return 'holt '+ITEM[j.tool];
  if(j&&j.a.id==='nachlegen')return 'legt Holz nach';if(j&&j.a.id==='essen')return 'geht essen';if(j&&j.a.id==='kombinieren')return j.ph==='arbeiten'?'probiert: '+j.mix.map(k=>ITEM[k]).join(' + '):'setzt sich ans Feuer';if(j&&j.a.mat)return j.a.doing[j.ph==='tragen'||j.ph==='abliefern'?2:j.ph==='arbeiten'?1:0]+(j.load?' ('+j.load+'/'+j.a.kap+')':'');if(j&&j.a.id==='trinken')return j.ph==='arbeiten'?'trinkt':'geht trinken';if(j&&j.a.id==='plaudern')return j.ph==='arbeiten'?'plaudert':'geht zu jemandem';if(j&&j.a.food)return j.a.doing[j.ph==='tragen'||j.ph==='abliefern'?2:j.ph==='arbeiten'?1:0]+(j.load?' ('+j.load+'/'+j.a.kap+')':'');if(j)return (j.ph==='tragen'||j.ph==='abliefern'?'bringt Holz zum Feuer':j.ph==='arbeiten'?'hebt Äste auf':'holt Feuerholz')+(j.load?' ('+j.load+'/'+j.a.kap+')':'');
  if(O&&O.tut==='gehen')return O.arr?'wartet dort':'geht zum Ziel';if(O&&O.tut==='erkunden')return 'erkundet (Auftrag)';return 'erkundet'}
function kbOpen(o){KB.open=true;KB.kid=o&&o.kind==='kind'?o:null;KB.tab=KB.kid?'zust':'akt';$('kbTabs').querySelector('[data-t=akt]').hidden=!!KB.kid;if(KB.kid){KB.sel=o;$('kb').hidden=false;$('kbHint').hidden=true;KB.wait=false;kbPane();return}KB.wer=o?o.name:KB.wer||settlers.list[0].name;KB.sel=o||KB.sel;$('kb').hidden=false;$('kbHint').hidden=true;KB.wait=false;kbRender()}
function kbClose(){KB.open=false;KB.wait=false;$('kb').hidden=true;$('kbHint').hidden=true}
function kbHint(t){$('kbHintT').textContent=t;$('kbHint').hidden=false;$('kb').hidden=true}
$('kb').addEventListener('click',e=>{const b=e.target.closest('.kb-o');if(!b)return;const g=b.dataset.g,v=b.dataset.v;
  if(g==='mix'){if(KB.mix.length<3&&KB.mix.filter(x=>x===v).length<invN(v))KB.mix.push(v);kbRender();if(AU.ctx)SFX.knap(.3,0,AU.ctx.currentTime);return}if(g==='mixclr'){KB.mix=[];kbRender();return}if(g==='tut')KB.mix=[];KB[g]=v;if(b.dataset.g==='wer'){const o=settlers.list.find(q=>q.name===b.dataset.v);if(o)KB.sel=o}kbRender();auSfx&&AU.ctx&&SFX.crackle(.25,0,AU.ctx.currentTime)});
$('kbNo').onclick=kbClose;$('kbNo2').onclick=kbClose;
// Reiter im Klappbuch: Aktionen (Auftrag geben) · Fähigkeiten & Bedürfnisse · Aufträge (was gerade läuft, abbrechen)
KB.tab='akt';for(const b of $('kbTabs').querySelectorAll('.wbTab'))b.onclick=e=>{e.stopPropagation();KB.tab=b.dataset.t;kbPane();if(AU.ctx)SFX.crackle(.25,0,AU.ctx.currentTime)};
const NEEDN={hun:'Hunger',dur:'Durst',mud:'Müdigkeit',kalt:'Kälte',angst:'Angst',allein:'Einsamkeit',nahe:'Sehnsucht',krank:'Krankheit'};
const lvl=n=>n>=8?'sicher':n>=4?'geübt':n>=1?'übt noch':'ungeübt';
function kbPane(){const akt=KB.tab==='akt';for(const b of $('kbTabs').querySelectorAll('.wbTab')){const on=b.dataset.t===KB.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}
  $('kbAkt').hidden=!akt;$('kbAct2').hidden=akt;const P=$('kbPane');P.hidden=akt;if(akt)return;const S=settlers,who=KB.kid?[KB.kid]:KB.wer==='alle'?kbAd():kbWho(),esc=s=>String(s).replace(/[<&>]/g,c=>({'<':'&lt;','&':'&amp;','>':'&gt;'})[c]);
  if(KB.tab==='zust')P.innerHTML=who.map(o=>{const sk=o.sk||{},w=(o.wounds||[]).length;
    return `<div class="kbP"><b>${IC[o.sex]} ${esc(o.name)}${o.kind==='kind'?' (Kind, wird '+(Math.max(1,6-(S.day-(o.born||0)))===1?'morgen':'in '+Math.max(1,6-(S.day-(o.born||0)))+' Tagen')+' erwachsen)':''}${o.due?' · erwartet ein Kind':''}</b>`+NEEDS.map(([k,t])=>{const v=Math.round(o[k]||0);return `<div class="kbN"><span>${NEEDN[k]}</span><span class="kbBar" aria-hidden="true"><i style="width:${v}%"></i></span><em>${v} ${v>85?'sehr hoch':v>50?'hoch':'gering'}</em></div>`}).join('')+
      `<div class="kbN"><span>Speer werfen</span><span></span><em>${lvl(sk.wurf||0)}</em></div><div class="kbN"><span>Speer stechen</span><span></span><em>${lvl(sk.stich||0)}</em></div>`+
      (o.tool?`<div class="kbN"><span>Hält</span><span>${ITEM[o.tool]}</span><em></em></div>`:'')+(o.schmuck?'<div class="kbN"><span>Trägt</span><span>Kette</span><em></em></div>':'')+(w?`<div class="kbN"><span>Wunden</span><span>${w}</span><em>${krTxt(o)}</em></div>`:'')+'</div>'}).join('');
  else{P.innerHTML=who.map(o=>{const O=o.order,ot=O&&TUT[O.tut]?TUT[O.tut].t:null;return `<div class="kbP"><b>${IC[o.sex]} ${esc(o.name)}</b><div>Jetzt: ${esc(kbDoing(o))}</div><div>Auftrag: ${ot?esc(ot):o.res?'hilft einem Verletzten':'keiner, handelt selbst'}</div>${ot||o.job&&!o.res?`<button class="kb-b kbStop" data-n="${esc(o.name)}">✗ Abbrechen</button>`:''}</div>`}).join('');
    for(const b of P.querySelectorAll('.kbStop'))b.onclick=e=>{e.stopPropagation();const o=S.list.find(q=>q.name===b.dataset.n);if(!o)return;o.order=null;if(o.job){const j=o.job;if(j.load>0&&j.ph!=='tragen'&&j.ph!=='abliefern'){jobRelease(j);j.ph='tragen';o.tgt=j.a.lager?j.a.lager(S):S.pile;o.stuck=0;j.arrived=false}else if(!(j.load>0))jobEnd(o)}if(o.hunt)o.hunt=null;kbPane()}}}$('kbHintX').onclick=()=>{KB.wait=false;$('kbHint').hidden=true;kbOpen(null)};
$('kbOk').onclick=()=>{if(kbNight()&&!TUT[KB.tut].nacht)return;if(KB.wo==='tippen'){KB.wait=true;kbHint(KB.tut==='jagen'?'Tippe auf ein Tier':KB.tut==='feuerholz'?'Tippe auf einen Baum mit Ästen am Boden':KB.tut==='nahrung'?'Tippe auf einen Beerenbusch, einen Obstbaum, Pilze oder eine Pflanze mit weißer Dolde (Wurzel)':'Tippe auf den Ort, wohin '+(KB.wer==='alle'?'alle gehen sollen':KB.wer+' gehen soll'))}else{kbGive(null,null);kbClose()}};
for(const id of ['kb','kbHint'])for(const ev of ['pointerdown','touchend','wheel'])$(id).addEventListener(ev,e=>e.stopPropagation(),{passive:true});
// Befehl an die Siedler übergeben. Wer Holz trägt, bringt es erst zum Stapel (Entwurf Kap. 8)
function kbGive(ziel,tree){const S=settlers;for(const o of kbWho()){
  if(KB.tut==='auto'){o.order=null;continue}
  if(KB.tut==='tragen'){if(o===kbWho()[0])rescueOrder(o);continue}
  if(KB.tut==='jagen'){const a0=tree&&tree.wild?tree.a:null;
    if(!huntWeapon()){const rz=['faustkeil+holz+schnur','holz+schnur+stein'].find(k=>S.rez.has(k)&&mixHas(k.split('+')));
      if(rz){mixStart(o,rz.split('+'));o.then={a:a0,how:KB.wo};evt(o.name+' baut sich erst einen Speer','werkzeug');continue}
      evt(o.name+(S.rez.has('holz+schnur+stein')||S.rez.has('faustkeil+holz+schnur')?' hat keinen Speer und es fehlt Material dafür':' hat keinen Speer und weiß nicht, wie man einen baut')+': jagt mit bloßen Händen','tier')}
    if(!huntStart(o,a0,KB.wo))evt(invN('speer')>0?'Kein Wild in der Nähe':'Kein Wild in der Nähe, das man mit bloßen Händen fangen kann','tier');continue}
  if(KB.tut==='nachlegen'){if(S.wood<1){evt('Am Holzstapel ist kein Holz mehr','holz');continue}if(o.job&&o.job.a.id==='nachlegen')continue;if(o.job){if(o.job.load>0)jobRelease(o.job);jobEnd(o)}if(o.st==='sleep'||o.st==='sit'||o.st==='walk'||o.st==='home')o.st='idle';o.order=null;jobStart(o,'nachlegen');continue}
  if(KB.tut==='kombinieren'){if(o!==kbWho()[0])continue;if(o.job)jobEnd(o);if(o.st==='walk')o.st='idle';if(!mixStart(o,KB.mix))evt('Das ist nicht mehr alles da','frage');o.order=null;KB.mix=[];continue}
  const O={tut:KB.tut,ziel:ziel&&ziel.clone(),tree,arr:false,tries:0,typ:KB.tut==='nahrung'||KB.tut==='rohstoff'?(tree?tree.typ:KB.wo):null};
  if(o.job){if(o.job.load>0&&KB.tut!=='feuerholz'){jobRelease(o.job);if(o.job.ph!=='abliefern'){o.job.ph='tragen';o.tgt=o.job.a.lager?o.job.a.lager(S):S.pile;o.stuck=0;o.job.arrived=false}}else if(KB.tut!=='feuerholz'||tree)jobEnd(o);else{o.order=O;continue}}
  if(o.st==='walk'){o.st='idle'}o.tm=0;o.order=O}
  KB.mark=ziel?ziel.clone():tree?tree.pos.clone():null;KB.markT=performance.now()/1000;if(AU.ctx)SFX.thud(.25,0,AU.ctx.currentTime)}
// Ausführung je Siedler (aus settlerTick, wenn der Siedler frei ist)
function orderStep(o,S,t){const O=o.order;
  if(O.tut==='feuerholz'){if(!o.job){jobStart(o,'feuerholz');o.job.pref=O.tree;O.tree=null}return true}
  if(O.tut==='rohstoff'){if(!o.job){jobStart(o,O.typ)}return true}
  if(O.tut==='nahrung'){if(!o.job){jobStart(o,O.typ);o.job.pref=O.tree;O.tree=null}return true}
  if(O.tut==='gehen'||O.tut==='erkunden'&&O.ziel){
    if(!O.arr){if(o.d.distanceTo(O.ziel)<(O.tut==='gehen'?.0005:.0009)){O.arr=true;if(O.tut==='gehen'){o.tm=20;return true}}
      else{if(++O.tries>6){o.order=null;return false}o.st='walk';o.tgt=O.ziel.clone();o.tm=90;o.stuck=0;return true}}
    if(O.tut==='gehen'){o.order=null;return false}}
  return false} // Erkunden: freie Erkundung (um das Ziel herum) übernimmt
// Tippen: im Zielmodus Ziel setzen, sonst Siedler wählen; true = Tipp verbraucht
function tapDir(x,y){ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(terrainOn&&coarse?[coarse.mesh,...tileGrp.children.filter(o=>o.isMesh)]:[mesh])[0];return hit?planet.worldToLocal(hit.point.clone()).normalize():null}
const KV=new THREE.Vector3();
function scr(o,up){o.g.getWorldPosition(KV);KV.addScaledVector(KV.clone().normalize(),up||0);KV.project(camera);return [(KV.x+1)/2*innerWidth,(1-KV.y)/2*innerHeight,KV.z]}
function orderTap(x,y){if(!settlers||!settlers.G.visible)return false;const S=settlers;
  if(KB.wait){const d=tapDir(x,y);if(!d)return true;
    if(KB.tut==='jagen'){const a=huntPrey(null,d);if(!a){kbHint(invN('speer')>0?'Dort ist kein Wild. Tippe auf ein Tier':'Dort ist kein Wild, das man mit bloßen Händen fangen kann. Tippe auf ein Tier');return true}kbGive(null,{wild:true,a,pos:a.d});kbClose();return true}
    if(KB.tut==='feuerholz'){let best=null,bd=.0025;for(const q of S.dead){const v=q.tree.d.distanceTo(d);if(v<bd&&q.n>0){bd=v;best=q}}
      if(!best){kbHint('Dort liegt kein Totholz. Tippe auf einen Baum mit Ästen am Boden');return true}kbGive(null,best)}
    else if(KB.tut==='nahrung'){let best=null,bd=.0025;for(const q of S.srcs){const v=q.pos.distanceTo(d);if(v<bd&&q.n>0){bd=v;best=q}}
      if(!best){kbHint('Dort gibt es nichts zu essen. Tippe auf einen Beerenbusch, einen Obstbaum, Pilze oder eine Pflanze mit weißer Dolde');return true}kbGive(null,best)}
    else{if(!walkable(d,faceOf(d,S.ff),null,1)){kbHint('Dort kann niemand hin (Wasser oder zu steil). Tippe woanders hin');return true}kbGive(d,null)}
    kbClose();return true}
  let best=null,bd=46;for(const o of settlers.list){const [sx,sy,z]=scr(o,o.kind==='kind'?.0003:.0005);if(z>1)continue;const v=Math.hypot(sx-x,sy-y);if(v<bd){bd=v;best=o}}
  if(best){KB.sel=best;kbOpen(best);return true}
  if(KB.open||KB.sel){KB.sel=null;kbClose();return true}return objInfo(x,y)}
// Anzeige: Ring unter dem gewählten Siedler, Namensschild mit Tätigkeit (Text), Zielfahne
let kbRing=null,kbFlag=null,kbLT=0;
function orderUiTick(t){if(!settlers)return;const S=settlers;
  if(!kbRing){kbRing=new THREE.Mesh(new THREE.RingGeometry(.5,.66,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true,opacity:.9,depthTest:false}));kbRing.renderOrder=5;kbRing.frustumCulled=false;
    kbFlag=new THREE.Group();const m=new THREE.Mesh(partsGeo([[.08,1.6,.08,0,.8,0,'#e8e2d6'],[.04,.42,.62,0,1.38,.3,'#f4f1ea'],[.5,.08,.5,0,.02,0,'#8a8478']]),animMat);m.frustumCulled=false;kbFlag.add(m);S.G.add(kbFlag);kbFlag.scale.setScalar(.0005)}
  const o=KB.sel;if(o&&S.G.visible){if(kbRing.parent!==o.g)o.g.add(kbRing);kbRing.visible=true;kbRing.position.y=.04;kbRing.scale.setScalar(1+.08*Math.sin(t*4))}else kbRing.visible=false;
  const mk=KB.mark&&S.list.some(q=>q.order&&(q.order.ziel||q.job&&q.job.pref));kbFlag.visible=!!(mk&&S.G.visible);if(kbFlag.visible)placeAnimal({g:kbFlag},KB.mark,S.B?S.B[0].clone():startFx.B[0].clone(),0);
  const L=$('kbLbl');if(o&&S.G.visible){const [x,y,z]=scr(o,.0013);if(z<1){L.hidden=false;L.style.left=x+'px';L.style.top=y+'px';if(t-kbLT>.25){kbLT=t;L.innerHTML=`${o.name} <span class="kbsx" aria-label="${o.sex==='w'?'weiblich':'männlich'}">${IC[o.sex]}</span><small>${o.due?'erwartet ein Kind · ':''}${kbDoing(o)} · ${hunTxt(o)}</small>`}}else L.hidden=true}else L.hidden=true;
  if(KB.open&&t-(KB.rT||0)>1){KB.rT=t;kbWerT();for(const b of $('kbWer').querySelectorAll('.kb-o')){const q=S.list.find(o=>o.name===b.dataset.v),sm=b.querySelector('small');if(q&&sm)sm.textContent=kbDoing(q)+' · '+hunTxt(q)}
    if(KB.tab!=='akt')kbPane();const n=kbNight();if(n!==KB.nightShown){KB.nightShown=n;kbRender()}}}
