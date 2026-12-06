// ---------- Jagd: anschleichen, werfen, Beute zum Feuer tragen. Mit Speer deutlich besser; Hirsche nur mit Speer ----------
// Ablauf in o.hunt: ph 'pirsch' (zum Tier, geduckt, Tiere merken Jäger erst spät) -> Wurf in Reichweite -> 'heim' (Fleisch ans Feuer)
const HUNT={R:.0012,CHANCE:{rabbit:[.18,.5],deer:[0,.36]},MEAT:{rabbit:2,deer:5}};
function huntPrey(o,near){if(!fauna)return null;let best=null,bd=near?.0025:.03;const sp=invN('speer')>0;
  for(const a of fauna.list){if(a.dead||!a.d||(a.type!=='deer'&&a.type!=='rabbit')||a.type==='deer'&&!sp||!exploredJS(a.d))continue;const v=a.d.distanceTo(near||o.d);if(v<bd){bd=v;best=a}}return best}
function huntStart(o,a){a=a||huntPrey(o);if(!a)return false;if(o.job){if(o.job.load>0)jobRelease(o.job);jobEnd(o)}o.order=null;o.hunt={a,ph:'pirsch',t:0,cd:0,tries:0,loudT:0};o.st='walk';o.tgt=a.d.clone();o.tm=1;return true}
function huntTick(o,S,dt,t,late){const H=o.hunt;
  if(H.ph==='heim'){if(o.d.distanceTo(S.foodSpot)<.0006){invAdd('fleisch',H.n);learn('jagd');evt(o.name+' bringt Fleisch ans Feuer','beere');auSfx('plop',o.d);o.hunt=null;o.st='idle';o.tm=1}
    else if(!late){o.st='walk';o.tgt=S.foodSpot.clone();o.tm=1}return}
  const a=H.a;if(late||!a||a.dead||!a.d){o.hunt=null;o.st='idle';o.tm=.5;return}
  H.t+=dt;if(H.t>80){evt(o.name+' gibt die Jagd auf','tier');o.hunt=null;o.st='idle';o.tm=1;return}
  const dd=o.d.distanceTo(a.d);
  if(dd<HUNT.R&&!a.leap){o.st='idle';o.tm=.4;H.cd-=dt;if(H.cd>0)return;H.cd=2.2;turnTo(o,a.d,1);
    const sp=invN('speer')>0,p=HUNT.CHANCE[a.type][sp?1:0];auSfx(sp?'snap':'thud',o.d);
    if(Math.random()<p){a.dead=true;a.g.visible=false;a.respawn=S.day+2;H.ph='heim';H.n=HUNT.MEAT[a.type];discover('k:jagd','tier','Erste Jagdbeute',o.name+' hat '+(a.type==='deer'?'einen Hirsch':'ein Kaninchen')+' erlegt',a.d);evt(o.name+' hat '+(a.type==='deer'?'einen Hirsch':'ein Kaninchen')+' erlegt','tier');return}
    H.tries++;H.loudT=t+3;evt(o.name+(sp?' hat den Speer geworfen und verfehlt':' greift ins Leere'),'tier');if(H.tries>=3){evt('Das Tier ist entkommen','tier');o.hunt=null}return}
  o.st='walk';o.tgt=a.d.clone();o.tm=1;o.explore=false}
// Erlegte Tiere kommen nach zwei Tagen an einer trockenen Stelle zurück
function huntRespawn(a,S){if(S.day<a.respawn)return;const F=startFx;for(let k=0;k<30;k++){const c=offsetDir(F.c,F.B,(Math.random()-.5)*.03,(Math.random()-.5)*.03);if(!wetAt(c,{})&&c.distanceTo(S.fire)>.006){a.d.copy(c);a.dead=false;a.leap=null;return}}}
