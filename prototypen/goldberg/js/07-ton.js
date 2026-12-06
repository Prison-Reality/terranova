// ---------- Ton: Web Audio mit Bussen (Ambiente, Welt, UI), alles synthetisiert; startet beim ersten Tippen ----------
const AU={ctx:null,on:true,voices:0,L:{},lv:{},fireBoost:0,bw:{},bwT:0,stepT:0,night:0};
// iOS: Ton nur nach einer Geste (touchend/click), im selben Aufruf entsperren; Lautlos-Schalter: Audio-Sitzung "playback" bzw. stilles <audio>-Element
function auUnlock(){const c=AU.ctx;if(!c)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!AU.el){try{const n=4410,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
    w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,44100,true);v.setUint32(28,88200,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
    const el=AU.el=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));el.loop=true;el.setAttribute('playsinline','');el.volume=.01;const pr=el.play();if(pr&&pr.catch)pr.catch(()=>{})}catch(e){}}
  else if(AU.el.paused){const pr=AU.el.play();if(pr&&pr.catch)pr.catch(()=>{})}
  try{const sb=c.createBuffer(1,1,22050),src=c.createBufferSource();src.buffer=sb;src.connect(c.destination);src.start(0)}catch(e){}
  if(c.state!=='running'){const pr=c.resume();if(pr&&pr.then)pr.then(auBtn,auBtn)}auBtn()}
function auInit(){if(AU.ctx){auUnlock();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;let c;try{c=AU.ctx=new AC()}catch(e){return}c.onstatechange=auBtn;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;comp.connect(c.destination);
  AU.master=c.createGain();AU.master.gain.value=AU.on?.8:0;AU.master.connect(comp);AU.ana=c.createAnalyser();AU.ana.fftSize=2048;AU.master.connect(AU.ana);
  for(const k of ['amb','world','ui']){AU[k]=c.createGain();AU[k].connect(AU.master)}AU.amb.gain.value=.75;
  const n=c.sampleRate*2,wb=c.createBuffer(1,n,c.sampleRate),wd=wb.getChannelData(0),bb=c.createBuffer(1,n,c.sampleRate),bd=bb.getChannelData(0);let last=0;
  for(let i=0;i<n;i++){wd[i]=Math.random()*2-1;last=(last+.02*(Math.random()*2-1))/1.02;bd[i]=last*3.5}
  // weicher Loop-Übergang: Anfang und Ende überblenden
  for(const d of [wd,bd]){const m=2000;for(let i=0;i<m;i++){const k=i/m;d[n-m+i]=d[n-m+i]*(1-k)+d[i]*k}}AU.noise=wb;AU.brown=bb;
  const loop=(buf,type,f,q,bus)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
    const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);let p=null;if(c.createStereoPanner){p=c.createStereoPanner();g.connect(p);p.connect(bus)}else g.connect(bus);s.start(0,Math.random()*1.9);return {s,f:fl,g,p}};
  AU.L.wind=loop(wb,'lowpass',420,.7,AU.amb);AU.L.whistle=loop(wb,'bandpass',950,22,AU.amb);AU.L.leaves=loop(wb,'bandpass',3200,.7,AU.amb);
  AU.L.surf=loop(bb,'lowpass',900,.5,AU.amb);AU.L.deep=loop(bb,'lowpass',150,.8,AU.amb);AU.L.water=loop(wb,'bandpass',1150,.9,AU.amb);
  AU.L.insects=loop(wb,'bandpass',6400,7,AU.amb);AU.L.fire=loop(bb,'lowpass',240,.7,AU.world);
  auUnlock();auLoad();
}
// Echte Aufnahmen (CC0, Freesound; Quellen in sounds/QUELLEN.md) für Feuer, Bach und Vögel; bis sie geladen sind oder falls das Laden scheitert: Synthese
const SMP={feuer:'sounds/feuer.mp3',bach:'sounds/bach.mp3',voegel:'sounds/voegel.mp3'};AU.S={};
// Einzelgeräusche (CC0) fürs Kombinieren: Stein auf Stein, Holz auf Stein, Fasern; ohne Laden: Synthese als Ersatz
const SHOT={stein:'sounds/stein.mp3',holzstein:'sounds/holzstein.mp3',fasern:'sounds/fasern.mp3'};AU.B={};
function auLoadShots(){const c=AU.ctx;for(const [k,url] of Object.entries(SHOT))fetch(url).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const pr=c.decodeAudioData(b,ok,no);if(pr&&pr.then)pr.then(ok,no)})).then(buf=>{AU.B[k]=buf}).catch(()=>{})}
function auShot(k,g,p,t,off,dur,rate){const c=AU.ctx,buf=AU.B[k];if(!buf)return false;const s=c.createBufferSource();s.buffer=buf;s.playbackRate.value=rate||1;const G=c.createGain();G.gain.value=g;s.connect(G);
  if(c.createStereoPanner){const P=c.createStereoPanner();P.pan.value=p||0;G.connect(P);P.connect(AU.world)}else G.connect(AU.world);s.start(t,off||0,dur||buf.duration);return true}
function auLoad(){auLoadShots();const c=AU.ctx;for(const [k,url] of Object.entries(SMP)){fetch(url).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const pr=c.decodeAudioData(b,ok,no);if(pr&&pr.then)pr.then(ok,no)})).then(buf=>{
    const s=c.createBufferSource();s.buffer=buf;s.loop=true;const g=c.createGain();g.gain.value=0;s.connect(g);let p=null;if(c.createStereoPanner){p=c.createStereoPanner();g.connect(p);p.connect(k==='feuer'?AU.world:AU.amb)}else g.connect(k==='feuer'?AU.world:AU.amb);
    s.start(0,Math.random()*buf.duration);AU.S[k]={g,p}}).catch(()=>{})}}
function auToggle(){AU.on=!AU.on;if(AU.master)AU.master.gain.setTargetAtTime(AU.on?.8:0,AU.ctx.currentTime,.05);auBtn()}
// Ton-Knopf (immer sichtbar): Lautsprecher-Symbol mit Text, Zustand auch als Text (nicht nur Farbe)
function auBtn(){const b=document.getElementById('snd');if(!b)return;const run=AU.ctx&&AU.ctx.state==='running',on=run&&AU.on;
  b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=!run?'Ton einschalten':AU.on?'Ton an':'Ton aus';b.querySelector('.wv').style.display=on?'':'none';b.querySelector('.x').style.display=on?'none':''}
document.getElementById('snd').addEventListener('click',e=>{e.stopPropagation();const run=AU.ctx&&AU.ctx.state==='running';if(!AU.ctx||!run){AU.on=true;auInit();if(AU.master)AU.master.gain.value=.8}else auToggle();auBtn()});
for(const ev of ['pointerdown','touchend'])document.getElementById('snd').addEventListener(ev,e=>e.stopPropagation(),{passive:true}); // Knopf entscheidet selbst
for(const ev of ['touchend','click','pointerdown','keydown'])addEventListener(ev,auInit,{passive:true});
addEventListener('keydown',e=>{if(e.key==='m'||e.key==='M')auToggle()});
// Ort -> Lautstärke und Stereo-Position (Abstand zur Kamera, Lage im Bild)
const AV=new THREE.Vector3();
function auAt(d){AV.copy(d).multiplyScalar(gS);planet.localToWorld(AV);const dd=camera.position.distanceTo(AV);AV.project(camera);
  let g=Math.min(1,Math.pow(.008/dd,1.6));const off=Math.max(Math.abs(AV.x),Math.abs(AV.y));if(AV.z>1)g*=.3;if(off>1.2)g*=Math.max(0,1-(off-1.2)*1.5);return [g,Math.max(-.8,Math.min(.8,AV.x*.8))]}
function auOut(gain,pan,bus){const c=AU.ctx,g=c.createGain();g.gain.value=gain;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan||0;g.connect(p);p.connect(bus)}else g.connect(bus);return g}
function auEnv(t,att,dur){const e=AU.ctx.createGain();e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(1,t+att);e.gain.exponentialRampToValueAtTime(.0001,t+dur);return e}
// Bausteine: gefiltertes Rauschen und gleitender Ton, je mit Hüllkurve; Stimmenbudget 18
function auNoise(t,dur,type,f,q,gain,pan,bus,att){if(AU.voices>18||gain<.004)return;const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const e=auEnv(t,att||.003,dur);s.connect(fl);fl.connect(e);e.connect(auOut(gain,pan,bus));s.start(t,Math.random()*1.5,dur+.05);AU.voices++;s.onended=()=>AU.voices--}
function auTone(t,dur,type,f0,f1,gain,pan,bus,att,lp){if(AU.voices>18||gain<.004)return;const c=AU.ctx,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const e=auEnv(t,att||.005,dur);let n=o;if(lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;o.connect(fl);n=fl}n.connect(e);e.connect(auOut(gain,pan,bus));o.start(t);o.stop(t+dur+.05);AU.voices++;o.onended=()=>AU.voices--}
const rv=(a,k)=>a*(1+(Math.random()*2-1)*k); // Zufallsabweichung, damit nichts mechanisch klingt
// Einzelklänge (Ton-Hooks der Aktionen und Ambiente-Ereignisse)
const SFX={
  crack(g,p,t){auNoise(t,.06,'bandpass',rv(1900,.15),3,g*.9,p,AU.world);auNoise(t+.012,.03,'highpass',3200,.7,g*.5,p,AU.world);auTone(t,.08,'triangle',rv(160,.1),60,g*.5,p,AU.world)},
  rustle(g,p,t){auNoise(t,rv(.2,.2),'highpass',rv(2600,.2),.5,g*.35,p,AU.world,.05);auNoise(t+.1,.15,'bandpass',4200,.8,g*.2,p,AU.world,.04)},
  thud(g,p,t){auTone(t,.18,'sine',rv(110,.1),48,g*.9,p,AU.world);auNoise(t,.14,'lowpass',420,.7,g*.7,p,AU.world);for(let i=0;i<3;i++)auNoise(t+.05+i*.04*Math.random(),.05,'bandpass',rv(1400,.3),3,g*.25,p,AU.world)},
  step(g,p,t,heavy){auNoise(t,rv(.055,.2),'lowpass',rv(heavy?520:750,.2),.8,g*(heavy?.32:.24),p,AU.world,.004);auNoise(t+.01,.04,'highpass',2800,.5,g*.05,p,AU.world)},
  crackle(g,p,t){auNoise(t,rv(.008,.6),'highpass',rv(2600,.4),.7,g*rv(.5,.5),p,AU.world,.001)},
  blub(g,p,t){auTone(t,rv(.045,.3),'sine',rv(260,.3),rv(700,.3),g*.18,p,AU.amb,.004)},
  bird(g,p,t){const f=rv(3300,.25),n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++)auTone(t+i*rv(.13,.3),rv(.08,.3),'sine',f*rv(1,.12),f*rv(1.25,.15),g*.11,p,AU.amb,.01)},
  cricket(g,p,t){const f=rv(4500,.06);for(let i=0;i<4;i++)auTone(t+i*.05,.025,'sine',f,f*1.01,g*.07,p,AU.amb,.003)},
  frog(g,p,t){const f=rv(170,.2),n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++)auTone(t+i*.22,.13,'sawtooth',f,f*.7,g*.12,p,AU.amb,.01,700)},
  owl(g,p,t){auTone(t,.35,'sine',rv(390,.05),360,g*.13,p,AU.amb,.06);auTone(t+.6,.18,'sine',380,350,g*.1,p,AU.amb,.04);auTone(t+.85,.4,'sine',385,340,g*.12,p,AU.amb,.06)},
  howl(g,p,t){const c=AU.ctx,o=c.createOscillator(),lf=c.createOscillator(),lg=c.createGain(),fl=c.createBiquadFilter(),e=c.createGain(),f0=rv(330,.12);o.type='sawtooth';fl.type='lowpass';fl.frequency.value=1100;
    o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*1.65,t+.6);o.frequency.exponentialRampToValueAtTime(f0*1.5,t+1.8);o.frequency.exponentialRampToValueAtTime(f0*1.05,t+2.6);
    lf.frequency.value=5.5;lg.gain.value=f0*.02;lf.connect(lg);lg.connect(o.frequency);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(1,t+.35);e.gain.setValueAtTime(1,t+1.9);e.gain.exponentialRampToValueAtTime(.0001,t+2.7);
    o.connect(fl);fl.connect(e);e.connect(auOut(Math.max(.05,g)*.09,p,AU.amb));o.start(t);lf.start(t);o.stop(t+2.8);lf.stop(t+2.8)},
  whisper(g,p,t){const n=3+Math.floor(Math.random()*5);let u=t;for(let i=0;i<n;i++){const d=rv(.11,.4);auNoise(u,d,'bandpass',rv(2300,.3),2.5,g*.09,p,AU.world,.02);auNoise(u,d*.8,'bandpass',rv(900,.2),3,g*.05,p,AU.world,.02);u+=d+rv(.05,.6)}},
  giggle(g,p,t){const f=rv(520,.15),n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++)auTone(t+i*.11,.07,'sine',f*(1-.04*i),f*(.9-.04*i),g*.07,p,AU.world,.01)},
  pluck(g,p,t){auTone(t,.035,'sine',rv(1500,.2),rv(700,.2),g*.2,p,AU.world,.002);auNoise(t,.09,'highpass',rv(3000,.2),.6,g*.12,p,AU.world,.02)},
  snap(g,p,t){auNoise(t,.035,'bandpass',rv(2400,.2),4,g*.5,p,AU.world);auNoise(t+.04,.2,'highpass',2500,.5,g*.2,p,AU.world,.05);auTone(t+.02,.05,'sine',rv(900,.2),500,g*.12,p,AU.world)},
  pop(g,p,t){auTone(t,.05,'sine',rv(380,.15),rv(190,.1),g*.32,p,AU.world,.003);auNoise(t,.04,'lowpass',900,.7,g*.15,p,AU.world)},
  dig(g,p,t){auNoise(t,rv(.16,.2),'lowpass',rv(700,.2),.8,g*.55,p,AU.world,.01);for(let i=0;i<4;i++)auNoise(t+.03+i*rv(.03,.4),.025,'bandpass',rv(1600,.3),2,g*.22,p,AU.world)},
  summen(g,p,t){const n=6+Math.floor(Math.random()*5),f=rv(215,.12);for(let i=0;i<n;i++)auTone(t+i*.09,.12,'sawtooth',f*(1+.06*Math.sin(i*1.7)),f*(1+.06*Math.sin(i*1.7+1)),g*.06*Math.sin(Math.PI*(i+.5)/n),p,AU.world,.02)},
  plop(g,p,t){auTone(t,.12,'sine',rv(180,.1),90,g*.5,p,AU.world);auNoise(t,.08,'lowpass',600,.7,g*.35,p,AU.world)},
  munch(g,p,t){for(let i=0;i<4;i++)auNoise(t+i*rv(.15,.2),.05,'bandpass',rv(1800,.3),1.5,g*.18,p,AU.world,.004)},
  slurp(g,p,t){for(let i=0;i<2;i++){auNoise(t+i*.45,.14,'bandpass',rv(900,.2),3,g*.35,p,AU.world,.01);auTone(t+i*.45+.16,.08,'sine',rv(260,.15),170,g*.25,p,AU.world,.01)}},
  murmur(g,p,t){const n=3+Math.floor(Math.random()*4);let u=t;for(let i=0;i<n;i++){const d=rv(.14,.4);auTone(u,d,'triangle',rv(170,.25),rv(150,.25),g*.1,p,AU.world,.03,700);auNoise(u,d*.7,'bandpass',rv(600,.2),3,g*.05,p,AU.world,.03);u+=d+rv(.06,.6)}},
  ouch(g,p,t){auTone(t,.2,'sawtooth',rv(430,.15),rv(290,.1),Math.max(g,.2)*.12,p,AU.world,.01,1400);auTone(t+.05,.15,'sine',rv(860,.15),560,Math.max(g,.2)*.05,p,AU.world,.01)},
  found(g,p,t){auTone(t,2.6,'sine',55,52,.16,0,AU.ui,.05);for(const [f,d,k] of [[110,0,'sawtooth'],[164.8,.07,'sawtooth'],[261.6,.15,'triangle'],[329.6,.22,'triangle'],[493.9,.32,'sine']])auTone(t+d,3.2-d,k,f*rv(1,.003),f*.995,k==='sine'?.05:.06,0,AU.ui,.55,k==='sawtooth'?900:2200)}, // Entdeckung: dunkler Mehrklang (a-Moll mit None), langsam anschwellend, kein Fanfarenstoß
  none(){},
  mixStein(g,p,t){if(!auShot('stein',g*.9,p,t,Math.floor(Math.random()*4)*.5,.45,rv(1,.06)))SFX.knap(g,p,t)},
  mixHolz(g,p,t){if(!auShot('holzstein',g*.9,p,t,0,0,rv(1,.12)))SFX.mix(g,p,t)},
  mixFaser(g,p,t){if(!auShot('fasern',g*.6,p,t,Math.random()*2,.7,rv(1,.08)))SFX.rustle(g,p,t)},
  mixWeich(g,p,t){if(!auShot('fasern',g*.45,p,t,Math.random()*2,.6,.55))SFX.munch(g,p,t)},
  mix(g,p,t){if(Math.random()<.5){auNoise(t,rv(.35,.2),'bandpass',rv(1800,.3),2.5,g*.4,p,AU.world,.08);auNoise(t+.18,.25,'bandpass',rv(1200,.3),3,g*.3,p,AU.world,.06)}else{auTone(t,.09,'triangle',rv(520,.15),rv(380,.1),g*.35,p,AU.world,.003);auNoise(t,.05,'bandpass',rv(2400,.2),4,g*.35,p,AU.world)}}, // Kombinieren: Drehen, Reiben, leises Klopfen
  gelingt(g,p,t){for(const [f,d] of [[392,0],[523.3,.11],[659.3,.22]])auTone(t+d,.55,'triangle',f*rv(1,.004),f,g*.22,p,AU.world,.004,2600);auNoise(t,.06,'bandpass',3000,4,g*.25,p,AU.world)}, // Ergebnis: drei helle Holztöne aufwärts
  misslingt(g,p,t){auTone(t,.35,'triangle',330,300,g*.2,p,AU.world,.01,1400);auTone(t+.18,.5,'triangle',262,233,g*.2,p,AU.world,.01,1200);auNoise(t+.12,.3,'lowpass',500,.7,g*.35,p,AU.world,.03)}, // nichts draus geworden: zwei Töne abwärts, Bröseln
  knap(g,p,t){auNoise(t,.03,'bandpass',rv(3200,.2),5,g*.6,p,AU.world);auTone(t,.06,'triangle',rv(1400,.15),rv(900,.1),g*.25,p,AU.world,.002);auNoise(t+.02,.08,'lowpass',700,.7,g*.2,p,AU.world)},
  rip(g,p,t){const c=AU.ctx;auNoise(t,rv(.25,.2),'bandpass',rv(1800,.2),1.2,g*.35,p,AU.world,.04);auNoise(t+.05,.15,'highpass',3500,.6,g*.15,p,AU.world,.03)},
  chime(g,p,t){for(const [f,d] of [[660,0],[880,.18],[990,.36]])auTone(t+d,.9,'sine',f,f,.14,p,AU.ui,.01)},
  gull(g,p,t){const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++)auTone(t+i*.28,.24,'sawtooth',rv(1500,.1),rv(950,.1),g*.06,p,AU.amb,.02,2400)}
};
function auSfx(k,d,heavy){if(!AU.ctx||!AU.on||AU.ctx.state!=='running')return;let [g,p]=auAt(d);if(k==='howl'||k==='chime'||k==='found')g=Math.max(g,.4);if(k==='whisper'||k==='giggle')g=Math.max(g,.25);if(k==='murmur')g=Math.max(g*1.2,.0);if(g<.02)return;SFX[k](g,p,AU.ctx.currentTime+.01,heavy)}
// Ambiente je Biom: Dauer-Ebenen (Pegel 0..1) und Ereignisse [pro Sekunde Tag, Nacht]; Mischung nach Biomen rund um die Bildmitte
const AMB={
  grass:{wind:.35,leaves:.05,ev:{bird:[.5,0],cricket:[.3,3]}},steppe:{wind:.55,ev:{bird:[.2,0],cricket:[.2,2.5]}},
  savanna:{wind:.4,insects:.25,ev:{bird:[.4,0],cricket:[.2,3]}},desert:{wind:.6,ev:{cricket:[0,.6]}},
  forest:{wind:.2,leaves:.45,ev:{bird:[1.2,0],owl:[0,.12],cricket:[0,1]}},rain:{wind:.1,leaves:.4,insects:.45,ev:{bird:[1.5,.2],frog:[.3,1.5]}},
  taiga:{wind:.35,leaves:.25,whistle:.1,ev:{bird:[.4,0],owl:[0,.15]}},tundra:{wind:.7,whistle:.35,ev:{bird:[.08,0]}},
  glacier:{wind:.8,whistle:.6,ev:{}},mount:{wind:.75,whistle:.4,ev:{bird:[.05,0]}},plateau:{wind:.6,whistle:.2,ev:{bird:[.1,0],cricket:[0,.8]}},
  volcanic:{wind:.4,deep:.6,ev:{}},karst:{wind:.4,leaves:.15,water:.15,ev:{bird:[.3,0],cricket:[0,1]}},
  swamp:{wind:.15,leaves:.1,insects:.2,water:.1,ev:{frog:[.6,2.5],bird:[.3,0]}},mangrove:{wind:.2,surf:.3,insects:.25,ev:{frog:[.3,1.5],bird:[.6,0]}},
  river:{wind:.3,water:.5,leaves:.1,ev:{bird:[.6,0],frog:[.1,1],cricket:[0,1.5]}},fjord:{wind:.5,surf:.4,whistle:.15,ev:{gull:[.3,0]}},
  coast:{wind:.4,surf:.8,ev:{gull:[.5,0]}},reef:{wind:.3,surf:.6,ev:{gull:[.3,0]}},ocean:{wind:.5,deep:.5,surf:.3,ev:{gull:[.05,0]}}};
const AMB_L=['wind','whistle','leaves','surf','deep','water','insects'],AC=new THREE.Vector3();
function auBiomes(c,alt){const r=Math.max(.035,alt*.5),cr=Math.cos(Math.min(1.5,3*r)),w={};let s=0; // Biome um die Bildmitte, weich gewichtet -> weiche Übergänge an Grenzen
  for(const f of faces){const dt=f.center.dot(c);if(dt<cr)continue;const a=Math.acos(Math.min(1,dt)),k=Math.exp(-(a/r)*(a/r));w[f.biome]=(w[f.biome]||0)+k;s+=k}
  for(const b in w)w[b]/=s||1;return w}
function auTick(dt,t){
  if(!AU.ctx||AU.ctx.state!=='running'||!faces.length)return;const c=AU.ctx,now=c.currentTime,alt=dist-1;
  qInv.copy(planet.quaternion).invert();AC.set(0,0,1).applyQuaternion(qInv);
  if(t-AU.bwT>.3){AU.bwT=t;const nw=auBiomes(AC,alt);for(const b in AU.bw)if(!(b in nw))nw[b]=0;AU.bwN=nw}
  for(const b in AU.bwN)AU.bw[b]=(AU.bw[b]||0)+(AU.bwN[b]-(AU.bw[b]||0))*Math.min(1,dt*1.5); // weiches Überblenden
  // Tag/Nacht aus der Siedler-Uhr (ohne Siedler: Tag)
  const tod=settlers?((settlers.clock/DAY+.08)%1):.3,nightT=tod>.6?Math.min(1,Math.max(0,(tod-.62)/.14))*(1-Math.min(1,Math.max(0,(tod-.95)/.05))):0;AU.night+=(nightT-AU.night)*Math.min(1,dt);
  const nearK=Math.max(0,Math.min(1,1-(alt-.03)/.4)),hi=Math.min(1,Math.max(0,Math.log(alt/.012)/Math.log(300))); // nah: Tiere hörbar; hoch: Höhenwind
  const lv={};for(const k of AMB_L)lv[k]=0;
  for(const b in AU.bw){const A=AMB[b];if(!A)continue;for(const k of AMB_L)if(A[k])lv[k]+=A[k]*AU.bw[b]}
  lv.wind=lv.wind*(.55+.45*hi)+.35*hi;lv.whistle*=.6+.6*hi;for(const k of ['leaves','insects','water'])lv[k]*=nearK;lv.insects*=1-.7*AU.night;lv.leaves*=1-.4*AU.night;
  // Bach und Tümpel im Startgebiet
  let wl=0;if(startFx&&alt<.1){const dS=Math.max(0,Math.min(Math.abs(streamDist(AC)),AC.distanceTo(startFx.pond)-startFx.pr));wl=Math.min(1,Math.pow(.0016/Math.hypot(dS,alt*.35),1.3))*.7;lv.water+=wl}
  // Böen und Brandungswellen
  AU.gust=(AU.gust||.5)+(Math.random()-.5)*dt*1.2;AU.gust=Math.max(.2,Math.min(1,AU.gust+(.55-AU.gust)*dt*.2));
  const swell=Math.pow(.5+.5*Math.sin(t*6.283/7.5),2)*.8+.2;
  const set=(k,v,f)=>{const L=AU.L[k];L.g.gain.setTargetAtTime(v,now,.25);if(f)L.f.frequency.setTargetAtTime(f,now,.3)};
  set('wind',.22*lv.wind*(.5+.7*AU.gust),280+520*AU.gust+300*hi);set('whistle',.05*lv.whistle*AU.gust,700+500*AU.gust);set('leaves',.1*lv.leaves*(.5+.6*AU.gust));
  set('surf',.35*lv.surf*swell,500+900*swell);set('deep',.4*lv.deep);set('water',AU.S.bach?0:.16*lv.water);if(AU.S.bach)AU.S.bach.g.gain.setTargetAtTime(Math.min(1,.55*lv.water),now,.3);
  AU.L.insects.g.gain.setTargetAtTime(.025*lv.insects*(.7+.3*Math.sin(t*23)),now,.05);
  // Ereignisse: Vögel, Grillen, Frösche, Eule, Möwen (zufällig, Stereo zufällig)
  let bird=0;for(const b in AU.bw){const A=AMB[b];if(A&&A.ev.bird)bird+=A.ev.bird[0]*AU.bw[b]}
  if(AU.S.voegel)AU.S.voegel.g.gain.setTargetAtTime(Math.min(1,bird*.7)*(1-AU.night)*nearK,now,.5);
  for(const b in AU.bw){const A=AMB[b];if(!A||AU.bw[b]<.02)continue;for(const k in A.ev){const [d,n]=A.ev[k],rate=(d*(1-AU.night)+n*AU.night)*AU.bw[b]*nearK*(k==='bird'&&AU.S.voegel?.1:1);
    if(Math.random()<rate*dt)SFX[k](.5+.5*Math.random(),Math.random()*1.4-.7,now+Math.random()*.05)}}
  if(wl>.05&&!AU.S.bach&&Math.random()<wl*6*dt)SFX.blub(wl,Math.random()*.8-.4,now);
  // Feuer: Rumpeln und Knistern nach Feuergröße, beim Nachlegen kurz stärker
  if(settlers&&settlers.G.visible){const [g,p]=auAt(settlers.fire),fl=settlers.fl;AU.fireBoost=Math.max(0,AU.fireBoost-dt);
    const F=AU.S.feuer;AU.L.fire.g.gain.setTargetAtTime((F?.15:.5)*g*fl,now,.1);if(AU.L.fire.p)AU.L.fire.p.pan.setTargetAtTime(p,now,.1);
    if(F){F.g.gain.setTargetAtTime(Math.min(2.5,2.2*g*Math.min(1,fl)*(1+.4*AU.fireBoost)),now,.15);if(F.p)F.p.pan.setTargetAtTime(p,now,.1)}
    if(Math.random()<((F?0:fl*(5+8*fl))+AU.fireBoost*25)*dt)SFX.crackle(g*Math.min(1,fl+AU.fireBoost),p,now)}
  else{AU.L.fire.g.gain.setTargetAtTime(0,now,.1);if(AU.S.feuer)AU.S.feuer.g.gain.setTargetAtTime(0,now,.1)}
  AU.lv=lv;
}
