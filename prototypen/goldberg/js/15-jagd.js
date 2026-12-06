// ---------- Jagd (Christian 06.12.): geduckt pirschen, Speer mit beiden Händen; erlegen per Wurf (anschleichen) oder Stich (aus dem Versteck lauern) ----------
// Beides muss geübt werden (die ersten Versuche gehen immer daneben), auch danach scheitert vieles.
// Kaninchen werden ganz zum Feuer getragen; Großwild (Hirsch) muss vor Ort mit dem Faustkeil zerlegt und in Teilen getragen werden.
// o.hunt.ph: pirsch (zum Tier) | versteck (zum Busch/Baum) | lauer (still warten) | zerlegen | heim (tragen) | holen (zurück zum Kadaver)
const HUNT={WURF_R:.0016,STICH_R:.0009,BASE:{wurf:{rabbit:.32,deer:.22},stich:{rabbit:.45,deer:.38},hand:{rabbit:.1,deer:0}},PIECES:6,TRIP:2};
// Waffe: Speer (werfen/stechen) oder Bogen (schießen, weiter und treffsicherer)
function huntWeapon(){return invN('bogen')>0?'bogen':invN('speer')>0?'speer':null}
function huntPrey(o,near){if(!fauna)return null;let best=null,bd=near?.0025:.03;const sp=!!huntWeapon();
  for(const a of fauna.list){if(a.dead||!a.d||(a.type!=='deer'&&a.type!=='rabbit')||a.type==='deer'&&!sp||!exploredJS(a.d))continue;const v=a.d.distanceTo(near||o.d);if(v<bd){bd=v;best=a}}return best}
function huntSkill(o,m){o.sk=o.sk||{wurf:0,stich:0};return o.sk[m]||0}
function huntStart(o,a,how){a=a||huntPrey(o);if(!a)return false;if(o.job){if(o.job.load>0)jobRelease(o.job);jobEnd(o)}o.order=null;
  const W=huntWeapon(),sp=!!W,m=!sp?'hand':W==='bogen'&&how!=='stich'?'wurf':how==='wurf'||how==='stich'?how:(huntSkill(o,'stich')>huntSkill(o,'wurf')||Math.random()<.4?'stich':'wurf');
  o.hunt={a,m,ph:m==='stich'?'versteck':'pirsch',t:0,cd:0,tries:0,loudT:0,wait:0};if(m==='stich')huntHide(o);o.st='walk';o.tgt=(o.hunt.hide||a.d).clone();o.tm=1;return true}
// Versteck: Busch oder Baum nahe beim Tier, möglichst auf seinem Weg
function huntHide(o){const H=o.hunt,a=H.a,c=a.type==='deer'&&fauna.herd?fauna.herd.c:a.d;let best=null,bd=.0025;for(const tr of startProps.trees){const v=tr.d.distanceTo(c);if(v<bd&&v>.0003){bd=v;best=tr}}
  if(best)H.hide=best.d.clone().addScaledVector(c.clone().sub(best.d).normalize(),.00018).normalize();else{H.m='wurf';H.ph='pirsch'}}
function huntChance(o,a){const H=o.hunt,f=Math.max(0,Math.min(1,(huntSkill(o,H.m==='hand'?'wurf':H.m)-2)/6));return HUNT.BASE[H.m][a.type]*f*(H.m==='wurf'&&huntWeapon()==='bogen'?1.35:1)}
function huntTry(o,S,a,t){if(typeof hint==='function'&&invN('speer')>0)hint('holz+schnur+schnur',.5,o);const H=o.hunt,m=H.m;o.sk=o.sk||{wurf:0,stich:0};const p=huntChance(o,a);o.sk[m==='hand'?'wurf':m]=(o.sk[m==='hand'?'wurf':m]||0)+1;H.act={k:m==='stich'?'stich':'wurf',t:0};
  auSfx(m==='stich'?'thud':'snap',o.d);learn('jagd_'+(m==='hand'?'wurf':m));
  if(Math.random()<p){const deer=a.type==='deer';a.dead=true;a.respawn=S.day+2;discover('k:jagd','tier','Erste Jagdbeute',o.name+' hat '+(deer?'einen Hirsch':'ein Kaninchen')+' erlegt',a.d);
    if(deer){a.carcass=HUNT.PIECES;a.g.visible=true;if(invN('faustkeil')>0){H.ph='zerlegen';H.zt=0;evt(o.name+' hat einen Hirsch erlegt und zerlegt ihn','tier')}
      else{evt(o.name+' hat einen Hirsch erlegt, aber ohne Faustkeil lässt er sich nicht zerlegen','tier');learn('zerlegen_fehlt');o.hunt=null;o.st='idle';o.tm=2}}
    else{a.g.visible=false;H.ph='heim';H.n=2;H.load='rabbit';evt(o.name+' hat ein Kaninchen erlegt','tier')}return}
  H.tries++;H.loudT=t+3;evt(o.name+(m==='hand'?' greift ins Leere':m==='stich'?' sticht zu und verfehlt':(huntWeapon()==='bogen'?' schießt einen Pfeil und verfehlt':' wirft den Speer und verfehlt'))+(o.sk[m==='hand'?'wurf':m]<=3?' (noch ungeübt)':''),'tier');
  if(H.tries>=3||m==='stich'){if(H.tries>=3){evt('Das Tier ist entkommen','tier');o.hunt=null;return}H.m='wurf';H.ph='pirsch'}}
function huntTick(o,S,dt,t,late){const H=o.hunt;if(H.act){H.act.t+=dt;if(H.act.t>.7)H.act=null}
  if(H.ph==='heim'){if(o.d.distanceTo(S.foodSpot)<.0006){invAdd('fleisch',H.n);learn('jagd');evt(o.name+' bringt '+(H.load==='rabbit'?'das Kaninchen':'Fleisch')+' ans Feuer','beere');auSfx('plop',o.d);
      if(H.a.carcass>0&&!late){H.ph='holen';H.load=null}else{o.hunt=null;o.st='idle';o.tm=1}}
    else if(!late){o.st='walk';o.tgt=S.foodSpot.clone();o.tm=1}return}
  const a=H.a;
  if(H.ph==='holen'){if(late||!a.carcass){o.hunt=null;o.st='idle';return}if(o.d.distanceTo(a.d)<.0004){const n=Math.min(HUNT.TRIP,a.carcass);a.carcass-=n;H.n=n;H.ph='heim';H.load='teile';huntCarcass(a);auSfx('rip',o.d)}else{o.st='walk';o.tgt=a.d.clone();o.tm=1}return}
  if(H.ph==='zerlegen'){if(late){o.hunt=null;return}if(o.d.distanceTo(a.d)>.0004){o.st='walk';o.tgt=a.d.clone();o.tm=1;return}
    o.st='idle';o.tm=.4;H.zt+=dt;H.zs=(H.zs||0)-dt;if(H.zs<=0){H.zs=.55+Math.random()*.3;auSfx(Math.random()<.5?'mixStein':'rip',o.d)}
    if(H.zt>9){learn('zerlegen');const n=Math.min(HUNT.TRIP,a.carcass);a.carcass-=n;H.n=n;H.ph='heim';H.load='teile';huntCarcass(a)}return}
  if(late||!a||a.dead||!a.d){o.hunt=null;o.st='idle';o.tm=.5;return}
  H.t+=dt;if(H.t>140){evt(o.name+' gibt die Jagd auf','tier');o.hunt=null;o.st='idle';o.tm=1;return}
  const dd=o.d.distanceTo(a.d);
  if(H.ph==='versteck'){H.vt=(H.vt||0)+dt;if(o.d.distanceTo(H.hide)<.00045||o.stuck>1.5&&o.d.distanceTo(H.hide)<.001||H.vt>45){H.ph='lauer';H.wait=0}else{o.st='walk';o.tgt=H.hide.clone();o.tm=1}return}
  if(H.ph==='lauer'){o.st='idle';o.tm=.4;H.wait+=dt;/* Wild zieht grasend an Büschen vorbei: Ziel driftet langsam zum Versteck */if(a.type==='deer'&&fauna.herd)fauna.herd.c.lerp(H.hide,Math.min(1,dt*.05)).normalize();else if(Math.random()<dt*.6){const v=H.hide.clone().sub(a.d);v.addScaledVector(a.d,-v.dot(a.d));if(v.lengthSq()>1e-14)a.h.copy(v.normalize())}turnTo(o,a.d,Math.min(1,dt*2));H.cd-=dt;
    if(dd<HUNT.STICH_R&&!a.leap&&H.cd<=0){H.cd=2;huntTry(o,S,a,t);return}if(H.wait>60){H.m='wurf';H.ph='pirsch'}return}
  if(dd<HUNT.WURF_R*(H.m==='hand'?.4:huntWeapon()==='bogen'?1.6:1)&&!a.leap){o.st='idle';o.tm=.4;H.cd-=dt;turnTo(o,a.d,1);if(H.cd>0)return;H.cd=2.4;huntTry(o,S,a,t);return}
  o.st='walk';o.tgt=a.d.clone();o.tm=1;o.explore=false}
// Kadaver: liegt auf der Seite, wird mit jedem Teil kleiner; leer -> verschwindet
function huntCarcass(a){if(a.carcass<=0){a.g.visible=false;a.carcass=0}}
function huntCarcassShow(a){if(!(a.carcass>0))return false;placeAnimal(a,a.d,a.h,0);a.g.rotateZ(Math.PI/2);a.g.scale.setScalar((a.s0||(a.s0=a.g.scale.x))*(.45+.55*a.carcass/HUNT.PIECES));a.g.visible=exploredJS(a.d);return true}
// Erlegte Tiere kommen nach zwei Tagen an einer trockenen Stelle zurück
function huntRespawn(a,S){if(S.day<a.respawn)return;if(a.carcass>0){a.carcass=0}const F=startFx;for(let k=0;k<30;k++){const c=offsetDir(F.c,F.B,(Math.random()-.5)*.03,(Math.random()-.5)*.03);if(!wetAt(c,{})&&c.distanceTo(S.fire)>.006){a.d.copy(c);a.dead=false;a.leap=null;if(a.s0)a.g.scale.setScalar(a.s0);return}}}
// Haltung: geduckt, Speer waagrecht mit beiden Händen; Wurf- und Stichbewegung; Beute sichtbar tragen
const CARRY_GEO={};
function huntPose(o,L,dt,t){const H=o.hunt,sneak=!!H&&(H.ph==='pirsch'||H.ph==='versteck'||H.ph==='lauer');o.hk=(o.hk||0)+((sneak?1:0)-(o.hk||0))*Math.min(1,dt*5);const k=o.hk;
  if(k>.01){const low=H&&H.ph==='lauer'?1.5:1;L.torso.rotation.x+=.45*k*low;L.head.rotation.x-=.3*k;o.body.position.y-=.17*k*low;for(const P of [L.legL,L.legR]){P[0].rotation.x-=.35*k*low;P[1].rotation.x+=.7*k*low;P[2].rotation.x-=.3*k*low}
    const sp=invN('speer')>0&&huntWeapon()==='speer';if(sp){L.armR[0].rotation.x=-.8*k+L.armR[0].rotation.x*(1-k);L.armR[1].rotation.x=-.5*k;L.armL[0].rotation.x=-1.05*k+L.armL[0].rotation.x*(1-k);L.armL[0].rotation.z=.3*k;L.armL[1].rotation.x=-.7*k;
      if(o.thM&&o.thK==='speer')o.thM.rotation.set(1.25*k,0,0)}}
  else if(o.thM&&o.thK==='speer')o.thM.rotation.set(0,0,0);
  if(H&&H.act){const u=Math.min(1,H.act.t/.5),e=Math.sin(Math.PI*u);if(H.act.k==='wurf'){L.armR[0].rotation.x=u<.4?-2.6*(u/.4):-2.6+3.2*(u-.4)/.6;L.armR[1].rotation.x=-.3;if(o.thM)o.thM.visible=u<.55}
    else{L.armR[0].rotation.x-=.7*e;L.armL[0].rotation.x-=.7*e;L.torso.rotation.x+=.25*e}}
  if(H&&H.ph==='zerlegen'){const s=Math.sin(t*9);L.torso.rotation.x+=.9;o.body.position.y-=.25;for(const P of [L.legL,L.legR]){P[0].rotation.x-=.6;P[1].rotation.x+=1.1;P[2].rotation.x-=.5}L.armR[0].rotation.x=-1.2+.45*s;L.armR[1].rotation.x=-.6;L.armL[0].rotation.x=-1.0}
  // Tragen: Kaninchen in der Hand, Fleischteile über der Schulter (deutlich sichtbar)
  const ld=H&&H.ph==='heim'?H.load:null;if(ld!==o.carK){if(o.carM&&o.carM.parent)o.carM.parent.remove(o.carM);o.carM=null;o.carK=ld;
    if(ld==='rabbit'){o.carM=new THREE.Mesh(CARRY_GEO.r||(CARRY_GEO.r=partsGeo([[.26,.42,.26,0,-.3,0,'#8a7a66'],[.18,.2,.2,0,-.58,.02,'#8a7a66'],[.05,.24,.07,.05,-.78,0,'#8a7a66'],[.05,.24,.07,-.05,-.78,0,'#8a7a66'],[.12,.1,.12,0,-.08,0,'#f2efe8']])),animMat);L.armL[2].add(o.carM)}
    else if(ld==='teile'){o.carM=new THREE.Mesh(CARRY_GEO.t||(CARRY_GEO.t=partsGeo([[.5,.26,.32,.0,.62,-.1,'#8a3a30'],[.36,.2,.26,.02,.8,-.12,'#a85a48'],[.05,.05,.6,0,.7,-.1,'#ece4d0'],[.1,.1,.1,0,.7,.22,'#ece4d0'],[.42,.22,.3,-.04,.66,-.32,'#7a3028']])),animMat);L.torso.add(o.carM)}
    if(o.carM)o.carM.frustumCulled=false}
  if(ld==='teile'){L.armL[0].rotation.x=-2.4;L.armL[1].rotation.x=-.9;L.armR[0].rotation.x=-2.2;L.armR[1].rotation.x=-1.0} // beide Hände halten die Last auf den Schultern
  else if(ld==='rabbit'){L.armL[0].rotation.x=-.15;L.armL[0].rotation.z=.15}}
