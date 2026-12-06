// ---------- Verletzte bergen (Christian 06.12.): Schwer Verletzte bleiben liegen. Zwei Helfer tragen sie ans Feuer ----------
// Entweder per Klappbuch („Verletzte ans Feuer tragen“: der angetippte Siedler und der nächste freie Erwachsene)
// oder von selbst: wer die Person sieht, holt einen zweiten Helfer, dann tragen beide sie zum Feuer.
// Zustände: Opfer o.down (st 'down', liegt); Helfer o.res={v,role:'a'|'b',ph:'holen'|'hin'|'warten'|'tragen'}
const RESC={SEE:.006,NEAR:.0004};
function downNow(o){if(o.down)return;o.down=true;if(o.job){if(o.job.load>0)jobRelease(o.job);jobEnd(o)}o.hunt=null;o.order=null;o.st='down';o.tm=1e9;o.res=null;
  evt(o.name+' ist schwer verletzt und kommt nicht mehr hoch','kreuz',o.d)}
const freeAdult=(S,o)=>o.kind!=='kind'&&!o.down&&!o.res&&o.st!=='sleep';
function rescueStart(S,v,a,b){a.res={v,role:'a',ph:b?'hin':'holen',b};if(b)b.res={v,role:'b',ph:'hin'};for(const q of [a,b])if(q){if(q.job){if(q.job.load>0)jobRelease(q.job);jobEnd(q)}q.hunt=null;q.order=null;q.st='walk'}
  evt(b?a.name+' und '+b.name+' holen '+v.name:a.name+' hat '+v.name+' gefunden und holt Hilfe','kreuz',v.d)}
function rescueOrder(o){const S=settlers,D=S.list.filter(q=>q.down&&!S.list.some(h=>h.res&&h.res.v===q));if(!D.length){evt('Niemand liegt verletzt am Boden','kreuz');return false}
  if(!freeAdult(S,o)&&!(o.res==null&&!o.down)){evt(o.name+' kann gerade nicht helfen','kreuz');return false}const v=D.sort((p,q)=>p.d.distanceTo(o.d)-q.d.distanceTo(o.d))[0];
  const b=S.list.filter(q=>q!==o&&freeAdult(S,q)).sort((p,q)=>p.d.distanceTo(o.d)-q.d.distanceTo(o.d))[0];if(!b){evt('Es ist niemand da, der mittragen kann','kreuz');return false}
  if(o.job)jobEnd(o);o.res=null;rescueStart(S,v,o,b);return true}
function rescueTick(S,dt,evening){
  for(const v of S.list){if(!v.down)continue;const H=S.list.filter(h=>h.res&&h.res.v===v);
    if(!H.length){const a=S.list.filter(q=>freeAdult(S,q)&&(evening||q.d.distanceTo(v.d)<RESC.SEE)).sort((p,q)=>p.d.distanceTo(v.d)-q.d.distanceTo(v.d))[0];if(a)rescueStart(S,v,a,null);continue}
    const a=H.find(h=>h.res.role==='a'),b=H.find(h=>h.res.role==='b');if(!a){for(const h of H)h.res=null;continue}
    const R=a.res;
    if(R.ph==='holen'){if(!R.b||R.b.down||R.b.res){R.b=S.list.filter(q=>q!==a&&freeAdult(S,q)).sort((p,q)=>p.d.distanceTo(a.d)-q.d.distanceTo(a.d))[0];if(!R.b){a.st='idle';continue}}
      if(a.d.distanceTo(R.b.d)<.0005){R.b.res={v,role:'b',ph:'hin'};if(R.b.job)jobEnd(R.b);R.b.hunt=null;R.b.order=null;R.ph='hin';evt(a.name+' bittet '+R.b.name+' um Hilfe für '+v.name,'kreuz',a.d)}else{a.st='walk';a.tgt=R.b.d.clone();a.tm=1}continue}
    if(R.ph==='hin'||R.ph==='warten'){let ok=true;for(const h of [a,b]){if(!h)continue;if(h.d.distanceTo(v.d)>RESC.NEAR){h.st='walk';h.tgt=v.d.clone();h.tm=1;ok=false}else{h.st='idle';h.tm=.5}}
      if(ok&&b){R.ph='tragen';b.res.ph='tragen';auSfx('thud',v.d)}continue}
    if(R.ph==='tragen'){if(!b||b.down){R.ph='hin';continue}const dst=S.fire,dd=a.d.distanceTo(dst);
      if(dd<.0009){v.down=false;v.carried=false;v.st='nap';v.tm=90;v.d.copy(offsetDir(S.fire,S.B,Math.cos(v.seat||0)*.0007,Math.sin(v.seat||0)*.0007));for(const h of [a,b]){h.res=null;h.st='idle';h.tm=1}learn('bergen');evt(v.name+' liegt jetzt am Feuer und erholt sich','kreuz',v.d);continue}
      a.st='walk';a.tgt=dst.clone();a.tm=1;const side=a.h.clone().cross(a.d).normalize();b.st='walk';b.tgt=a.d.clone().addScaledVector(a.h,-.00028).normalize();b.tm=1;
      v.carried=true;v.d.copy(a.d).add(b.d).normalize();v.f=faceOf(v.d,v.f);v.h.copy(a.h);v.jl=.00008}}}
// Haltung der Träger: Arme nach vorn unten, leicht gebeugt
function rescuePose(o,L){if(!(o.res&&o.res.ph==='tragen'))return;L.armR[0].rotation.x=-.9;L.armL[0].rotation.x=-.9;L.armR[1].rotation.x=-.4;L.armL[1].rotation.x=-.4;L.torso.rotation.x+=.2}
// Toast antippen: Kamera fährt zum Ort des Geschehens
function evtGo(){const d=EVT.d;if(!d)return;const q0=planet.quaternion.clone();planet.quaternion.setFromUnitVectors(d,new THREE.Vector3(0,0,1));northUp();CAMGO={a:q0,b:planet.quaternion.clone(),t:0};planet.quaternion.copy(q0);zoomTo(Math.min(distTarget,1.0012));$('evt').hidden=true}
$('evt').addEventListener('click',e=>{e.stopPropagation();evtGo()});for(const ev of ['pointerdown','touchend'])$('evt').addEventListener(ev,e=>e.stopPropagation(),{passive:true});
