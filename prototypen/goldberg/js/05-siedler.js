// ---------- Siedler: Lagerfeuer am Startpunkt, 5 Siedler erkunden tagsüber, abends zurück ans Feuer; ihre Wege decken den Fog of War auf ----------
var FM_N=2048,FM_S=.2, // Nebelmaske reicht weit über das Startbiom hinaus (ca. 0,2 rad je Richtung)
  fogMask=new Uint8Array(FM_N*FM_N),fogTex=new THREE.DataTexture(fogMask,FM_N,FM_N,THREE.LuminanceFormat);
fogTex.magFilter=fogTex.minFilter=THREE.LinearFilter;SHU.fogTex.value=fogTex;
var DAY=360,NIGHT_FF=3,SEX=['m','w','m','w','w'],NAMES=['Kael','Mira','Taro','Rana','Linh'],SET_R=.0042,SET_SLOPE=45000,settlers=null,trail=[],fmDirty=0,fmLast=0,mdDirty=false,mdLast=0;
function fmUV(d){const q=d.clone().sub(SHU.fogC.value);return [q.dot(SHU.fogU.value)/(2*FM_S)+.5,q.dot(SHU.fogV.value)/(2*FM_S)+.5]}
function fmAt(d){if(d.dot(SHU.fogC.value)<.8)return 0;const [u,v]=fmUV(d);if(u<=0||u>=1||v<=0||v>=1)return 0;return fogMask[Math.floor(v*FM_N)*FM_N+Math.floor(u*FM_N)]/255}
function fmPaint(d,r){if(d.dot(SHU.fogC.value)<.8)return;const [u,v]=fmUV(d),cx=u*FM_N,cy=v*FM_N,R=r*1.15/(2*FM_S)*FM_N,r0=r*.7/(2*FM_S)*FM_N;
  for(let y=Math.max(0,Math.floor(cy-R));y<=Math.min(FM_N-1,Math.ceil(cy+R));y++)for(let x=Math.max(0,Math.floor(cx-R));x<=Math.min(FM_N-1,Math.ceil(cx+R));x++){
    const q=Math.hypot(x+.5-cx,y+.5-cy);if(q>=R)continue;const t=Math.min(1,Math.max(0,(q-r0)/(R-r0))),val=Math.round(255*(1-t*t*(3-2*t)));const i=y*FM_N+x;if(val>fogMask[i])fogMask[i]=val}
  fmDirty=1;if(!trail.some(p=>p.d.distanceTo(d)<r*.8)){trail.push({d:d.clone(),r});mdDirty=true}}
function fmReset(c,B){fogMask.fill(0);fogTex.needsUpdate=true;trail=[];SHU.fogC.value.copy(c);SHU.fogU.value.copy(B[0]);SHU.fogV.value.copy(B[1]);SHU.fogS.value=FM_S}
function faceOf(d,hint){let f=hint,best=faces[f].center.dot(d);for(let it=0;it<20;it++){let nf=f;for(const j of faces[f].neighbors){const v=faces[j].center.dot(d);if(v>best){best=v;nf=j}}if(nf===f)break;f=nf}return f}
// Rand des Nebels finden: Strahlen vom Mittelpunkt, erster unerkundeter Punkt je Richtung; nah am Siedler, nicht dort, wo andere schon hingehen
function frontier(o,ctr,S,budget,t){const B=S.B,n=20,a0=Math.random()*6.283;let best=null,bv=1e9;S.badEdges=(S.badEdges||[]).filter(q=>t-q.t<90);
  for(let k=0;k<n;k++){const a=a0+k/n*6.283,c=Math.cos(a),sn=Math.sin(a);let edge=null;
    for(let r=.0012;r<=budget;r+=.0012){const d=offsetDir(ctr,B,c*r,sn*r);if(!exploredJS(d)){for(const back of [.0004,0,-.0008,-.0016]){const e=offsetDir(ctr,B,c*(r+back),sn*(r+back));if(walkable(e,faceOf(e,o.f),null,1)){edge=e;break}}break}}
    if(!edge)continue;let v=o.d.distanceTo(edge)+.35*edge.distanceTo(S.fire);
    for(const q of S.list)if(q!==o&&q.explore&&q.st==='walk'&&q.tgt&&q.tgt.distanceTo(edge)<.008)v+=.02; // verteilen
    if(S.badEdges.some(q=>q.d.distanceTo(edge)<.002))v+=.05;if(v<bv){bv=v;best=edge}}
  return best}
function blocked(d){const O=startProps&&startProps.obst;if(O)for(const q of O)if(d.distanceTo(q.d)<q.r)return true;return false}
function walkable(d,fid,eFrom,step){if(blocked(d))return false;const s=sample(fid,d);if(s.e<1)return false;if(s.ft>.05&&Math.abs(s.rvf)<.07)return false;if(eFrom!==null&&Math.abs(s.e-eFrom)/step>SET_SLOPE)return false;return true}
function makeSettlers(){
  const F=startFx,B=F.B;fmReset(F.c,B);let h=(seed*69069+startFace*31337)>>>0;const rnd=()=>(h=Math.imul(h^h>>>15,2246822507)>>>0,h/4294967296);
  // Feuerplatz: nahe der Startmitte, trocken und flach
  // erst streng: rundum (Sitz- und Schlafplätze) trocken und begehbar, mit Abstand zu Tümpel, Bach und Meer
  const dry=(d,r)=>{const fi=faceOf(d,startFace);if(!walkable(d,fi,null,1)||wetAt(d,{}))return false;if(!r)return true;for(let i=0;i<12;i++){const q=offsetDir(d,B,Math.cos(i*.5236)*r,Math.sin(i*.5236)*r);if(!walkable(q,faceOf(q,fi),null,1)||wetAt(q,{}))return false}return true};
  let fire=null,ff=startFace;for(let k=0;k<200&&!fire;k++){const a=rnd()*6.283,r=.0006+k*.00008,d=offsetDir(F.c,B,Math.cos(a)*r,Math.sin(a)*r);
    if(d.distanceTo(F.pond)>F.pr*2.8&&Math.abs(streamDist(d))>.0016&&!startProps.occ.some(q=>q.distanceTo(d)<.0011)&&dry(d,.0012)&&dry(d,.0018)){fire=d;ff=faceOf(d,startFace)}}
  if(!fire){fire=F.c.clone();for(let k=0;k<120;k++){const a=rnd()*6.283,r=.0006+k*.0001,d=offsetDir(F.c,B,Math.cos(a)*r,Math.sin(a)*r),fi=faceOf(d,startFace);
    if(walkable(d,fi,null,1)&&d.distanceTo(F.pond)>F.pr*2.5&&Math.abs(streamDist(d))>.0012&&!startProps.occ.some(q=>q.distanceTo(d)<.0011)){fire=d;ff=fi;break}}}
  const G=new THREE.Group();planet.add(G);
  const S=.0005,mk=(geo,p,mat)=>{const m=new THREE.Mesh(geo,mat||animMat);m.frustumCulled=false;p.add(m);return m};
  // Lagerfeuer: Steinring, gekreuzte Scheite, Flammen
  const fg=new THREE.Group();G.add(fg);const ring=[];for(let i=0;i<9;i++){const a=i/9*6.283;ring.push([.2,.14,.22,Math.cos(a)*.48,.05,Math.sin(a)*.48,i%2?'#77746e':'#8d8a82'])}
  // Sitzplätze: Holzklötze tangential um das Feuer, dort wo die Siedler nachts sitzen
  for(let i=0;i<5;i++){const a=i/5*6.283,m=mk(partsGeo([[.55,.3,.24,0,.15,0,i%2?'#5a4028':'#6a4a30']]),fg);m.position.set(Math.sin(a),0,Math.cos(a));m.rotation.y=a+Math.PI/2}
  mk(partsGeo([...ring,[.12,.12,.8,0,.08,0,'#4a3220'],[.8,.12,.12,0,.12,0,'#553a24'],[.6,.1,.1,0,.16,.05,'#3e2a1a',.0]]),fg);
  const flameMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:tMatS.uniforms.time},
    vertexShader:`uniform float time;varying float vY;void main(){vY=position.y;vec3 p=position;float f=sin(time*11.0+position.x*20.0)*.06+sin(time*17.0+position.z*13.0)*.04;p.x+=f*p.y;p.y*=1.0+.15*sin(time*9.0+position.z*7.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader:`varying float vY;void main(){gl_FragColor=vec4(mix(vec3(1.0,.75,.25),vec3(.9,.25,.05),clamp(vY/.9,0.0,1.0))*1.2,1.0);}`});
  const flames=[];for(const [x,z,r,hh] of [[0,0,.22,.85],[.1,.06,.14,.6],[-.09,-.05,.13,.55]]){const c=new THREE.ConeGeometry(r,hh,7,1,true);c.translate(x,hh/2+.12,z);flames.push(mk(c,fg,flameMat))}
  const fireO={g:fg};fg.scale.setScalar(S*1.5);placeAnimal(fireO,fire,B[0].clone(),0);
  const skin='#c89a76',tun=['#8a5a3a','#6e7a4a','#7a4a4a','#5a6070','#9a7a4a'];
  const list=[];
  // Figur bauen (auch für Kinder): Becken (body) trägt Beine und Oberkörper; Oberkörper trägt Arme und Kopf
  // Geschlecht an der Form erkennbar: Frauen mit langem Haar (Zopf über den Rücken) und Rock bis zum Knie, Männer breitschultrig mit Bart und kurzem Haar
  const build=(sex,hair,tc,kid)=>{const g=new THREE.Group();G.add(g);const body=new THREE.Group();body.position.y=.95;g.add(body);
    mk(partsGeo([[.42,.2,.28,0,.02,0,'#5a4430']]),body);const torso=new THREE.Group();torso.position.y=.08;body.add(torso);
    if(sex==='w'&&!kid)mk(partsGeo([[.5,.36,.4,0,-.14,0,tc]]),body); // Rock
    mk(partsGeo(sex==='m'?[[.46,.58,.28,0,.24,0,tc],[.13,.1,.13,0,.55,0,skin]]:[[.36,.56,.25,0,.25,0,tc],[.11,.1,.11,0,.55,0,skin]]),torso);const head=new THREE.Group();head.position.y=.6;torso.add(head);
    mk(partsGeo(kid?[[.3,.34,.3,0,.14,.02,skin],[.32,.14,.32,0,.29,-.02,hair],[.07,.06,.06,0,.12,.17,'#b88a66']] // Kind: großer Kopf, kein Bart, kurzes Haar
      :sex==='m'?[[.24,.28,.24,0,.12,.02,skin],[.26,.1,.26,0,.25,-.02,hair],[.07,.06,.06,0,.1,.15,'#b88a66'],[.2,.14,.1,0,-.0,.12,hair]]
      :[[.22,.27,.22,0,.12,.02,skin],[.27,.14,.28,0,.24,-.03,hair],[.2,.4,.1,0,.02,-.12,hair],[.1,.24,.08,0,-.24,-.13,hair],[.06,.05,.05,0,.1,.14,'#b88a66']]),head);
    // Gelenkkette: Hüfte -> Knie -> Fuß, Schulter -> Ellbogen -> Hand
    const joint=(par,x,y,len,w,col,lower,lw,lcol,foot)=>{const p=new THREE.Group();p.position.set(x,y,0);par.add(p);mk(partsGeo([[w,len+.04,w*1.05,0,-len/2,0,col]]),p);
      const q=new THREE.Group();q.position.y=-len;p.add(q);mk(partsGeo([[lw,lower,lw,0,-lower/2,0,lcol]]),q);
      if(!foot){const wr=new THREE.Group();wr.position.y=-lower;q.add(wr);mk(partsGeo([[lw*1.1,.12,lw*1.25,0,-.05,0,skin]]),wr);return [p,q,wr]} /* Handgelenk */const an=new THREE.Group();an.position.y=-lower;q.add(an);mk(partsGeo([[lw*1.05,.07,.26,0,-.02,.07,'#3a2a1c']]),an);return [p,q,an]}; // Sprunggelenk: Fuß rollt ab
    const legL=joint(body,.11,0,.46,.17,'#5a4430',.45,.13,'#4e3a28',true),legR=joint(body,-.11,0,.46,.17,'#5a4430',.45,.13,'#4e3a28',true);
    const armL=joint(torso,.26,.47,.3,.12,tc,.27,.1,skin,false),armR=joint(torso,-.26,.47,.3,.12,tc,.27,.1,skin,false);
    const limbs={legL,legR,armL,armR,torso,head};
    // Lastmodell (Holzbündel unter dem linken Arm)
    const bu=mk(partsGeo([[.09,.09,.85,0,0,0,'#6a4a30'],[.08,.08,.78,.08,.05,.03,'#5a3e26'],[.09,.09,.8,-.05,.07,-.04,'#7a5a3a'],[.07,.07,.7,.02,-.06,.02,'#4e3620']]),torso);bu.position.set(.3,.22,.06);bu.visible=false;
    const bag=mk(partsGeo([[.26,.3,.2,0,0,0,'#7a5a3a'],[.2,.07,.16,0,.16,0,'#5a3e26'],[.03,.32,.03,.07,.24,0,'#4a3220']]),torso);bag.position.set(.3,-.02,.1);bag.visible=false;
    return {g,body,limbs,tunC:tc,bundle:bu,bag,stuck:0,last:null,tgt:null,h:B[0].clone(),f:ff,ph:rnd()*6,vs:.9+.22*rnd(),lean:.03+.08*rnd(),armA:.17+.1*rnd(),bob:.04+.015*rnd(),strA:.42+.12*rnd()}};
  for(let i=0;i<5;i++){const o=build(SEX[i],['#3a2a1c','#6a5030','#2a2018','#7a5a38','#4a3020'][i],tun[i]);o.g.scale.setScalar(S*(.92+.12*rnd()));const a=i/5*6.283;
    let sp=null;for(let k=0;k<60&&!sp;k++){const aa=a+(k%2?1:-1)*Math.ceil(k/2)*.21,rr=.0006+Math.floor(k/12)*.0002,c=offsetDir(fire,B,Math.cos(aa)*rr,Math.sin(aa)*rr);if(dry(c)&&list.every(q=>q.d.distanceTo(c)>.0003))sp=c} /* einzeln, trocken, mit Abstand */
    list.push(Object.assign(o,{d:sp||offsetDir(fire,B,Math.cos(a)*.0006,Math.sin(a)*.0006),st:'idle',tm:1+i*.8,seat:a,sex:SEX[i],name:NAMES[i],kind:'adult'}))}
  let pile=null;for(let k=0;k<16&&!pile;k++){const a=k/16*6.283+.4,d=offsetDir(fire,B,Math.cos(a)*.0014,Math.sin(a)*.0014);if(walkable(d,faceOf(d,ff),null,1)&&(k>=12||!startProps.occ.some(q=>q.distanceTo(d)<.0007)))pile=d}
  pile=pile||offsetDir(fire,B,.0014,0);const pg=new THREE.Group();G.add(pg);const logs=[];
  for(let l=0,n=0;l<4;l++)for(let j=0;j<4-l;j++,n++){const m=mk(partsGeo([[.17,.17,1.0,0,0,0,n%3?'#6a4a30':'#7a5636']]),pg);m.position.set((j-(3-l)/2)*.19,.09+l*.15,0);m.visible=false;logs.push(m)}
  pg.scale.setScalar(S*1.4);placeAnimal({g:pg},pile,fire.clone().sub(pile).normalize(),0);
  const dead=[];for(const tr of startProps.trees){if(tr.k>1||tr.d.distanceTo(fire)>.05)continue;
    const a=rnd()*6.283,sp=offsetDir(tr.d,B,Math.cos(a)*.0006,Math.sin(a)*.0006),stand=offsetDir(tr.d,B,Math.cos(a)*.00088,Math.sin(a)*.00088);if(!walkable(stand,faceOf(stand,ff),null,1))continue;
    const g=new THREE.Group();G.add(g);const sticks=[];for(let j=0;j<4;j++){const m=mk(partsGeo([[.07,.07,.75,0,.04,0,j%2?'#5e4430':'#6e5236']]),g);m.position.set((j-1.5)*.16,0,(rnd()-.5)*.2);m.rotation.y=(rnd()-.5)*1.2;sticks.push(m)}
    g.scale.setScalar(S);placeAnimal({g},sp,B[0].clone().applyAxisAngle(sp,a),0);const max=3+Math.floor(rnd()*3);dead.push({tree:tr,pos:sp,stand,n:max,max,sticks,resv:null,bad:-99})}
  return {G,fire,ff,fg,list,t0:performance.now()/1000,day:0,clock:0,flames,fl:1,wood:8,fuel:3,pile,logs,dead,build,B,tun,rnd};
}
function settlerTick(dt,t){
  if(!settlers){if(startProps&&startFx)settlers=makeSettlers();else return}
  const a=dist-1,vis=a<.085&&view==='biome';settlers.G.visible=vis;const F=startFx,B=F.B,fire=settlers.fire;
  // Spieluhr: Tag = 6 min, Nacht ist ein Viertel davon und läuft 3x schneller (kurze Nächte)
  const S=settlers;if(!S.food){foodSetup(S);discSetup(S)}if(typeof saveTick==='function')saveTick(t);if(S.buzz)fliesTick(S,t);fogVisTick(S,t);const tod0=(S.clock/DAY+.08)%1;S.clock+=dt*(tod0>.75?NIGHT_FF:1);
  const tod=(S.clock/DAY+.08)%1,day=Math.floor(S.clock/DAY+.08),night=tod>.75,evening=(tod>.6||tod<.05)&&!night;
  const range=Math.min(.05,.012+.007*day);
  if(day!==S.day){S.day=day;for(const q of S.dead){q.n=Math.min(q.max,q.n+2);q.sticks.forEach((m,i)=>m.visible=i<q.n)}foodDay(S);healthDay(S);matDay(S)} // Totholz und Nahrung wachsen nach, Wunden entzünden sich, Vergammeltes fliegt raus
  // Feuer verbrennt Holz (tags glimmend 0,5 je Spielstunde, nachts 2); ohne Holz geht es aus. Flammenhöhe folgt dem Vorrat
  const hr=DAY/24;S.fuel=Math.max(0,S.fuel-dt*(night?NIGHT_FF:1)*(night?1.2:.4)/hr);
  const flT=S.fuel>0?Math.min(1.15,.35+S.fuel/4):0;nightTick(S,dt,t,tod,day,night,evening);S.fl+=(flT-S.fl)*Math.min(1,dt*.8);
  S.flames.forEach((m,i)=>{m.visible=S.fl>.03;m.scale.set(.6+.4*S.fl,S.fl*(1-.1*i),.6+.4*S.fl)});
  const lc=Math.min(S.logs.length,Math.ceil(S.wood/2));S.logs.forEach((m,i)=>m.visible=i<lc);
  sepTick(S,dt);if(typeof rescueTick==='function')rescueTick(S,dt,night||evening);
  for(const o of settlers.list){o.tm-=dt;let moving=false;if(o.dur==null)needInit(o,S);
    o.hun=Math.min(100,o.hun+dt*(night?NIGHT_FF:1)*50/DAY*(o.st==='sleep'?.5:1)*(o.kind==='kind'?.7:1)); // Hunger: ca. 100 in 2 Spieltagen
    needTick(o,S,dt,night);const hf=hunF(o);
    const seat=offsetDir(fire,B,Math.cos(o.seat)*.00075,Math.sin(o.seat)*.00075);
    // Abend: laufende Aufträge enden geordnet; wer Last trägt, liefert sie noch am Stapel ab (liegt am Weg)
    const isG=o===S.guard,kid=o.kind==='kind';
    // Fackel: wer im Halbdunkel unterwegs ist, nimmt am Feuer eine mit; Nachzügler ohne Licht laufen Gefahr, von Wölfen angefallen zu werden
    {const dim=tod<.1||tod>.68,away=o.d.distanceTo(fire)>.0012;if(!dim||o.st==='sit'||o.st==='sleep')o.torch=false;else if(!o.torch&&o.torchT!==Math.floor(S.clock/DAY*4)&&!away&&!kid&&S.fl>.05&&S.wood>=1&&(o.st==='home'&&tod<.1||o.st==='idle'||o.job||o.hunt)){o.torch=true;o.torchT=Math.floor(S.clock/DAY*4);S.wood-=.05;auSfx('crackle',o.d);if(typeof learn==='function')learn('fackel')}
      if(tod>.7&&tod<.74&&!kid&&o.missN!==day&&o.d.distanceTo(fire)>.0014&&!o.carried&&!(o.res&&o.res.ph==='tragen')){o.missN=day;evt(o.name+(o.down?' liegt verletzt draußen':o.hunt?' ist noch auf der Jagd':' ist noch nicht am Feuer'),o.down?'kreuz':'gehen',o.d)} // Vermisste melden, Antippen zeigt den Ort
      if(night&&!o.down&&!o.res&&!o.carried&&!isG&&o.st!=='sleep'&&o.st!=='sit'&&o.st!=='nap'&&!(S.tryst&&(o===S.tryst.m||o===S.tryst.w))&&o.d.distanceTo(fire)>Math.max(.0016,lightR(S)*1.1)&&Math.random()<dt*(o.torch?.004:.03)){hurt(o,30,'biss');evt(o.name+' wurde im Dunkeln von einem Wolf angefallen','kreuz');S.danger=true}}if(o.st==='nap'&&(o.tm<=0||night||evening)){o.st='idle';o.tm=.5}
    if(night&&isG&&!o.job&&S.fuel<2.4&&S.wood>=1&&(o.st==='sit'||o.st==='home'))jobStart(o,'nachlegen'); // Wache legt nach
    if((night||evening)&&o.job&&o.job.a.id!=='nachlegen'){const j=o.job;if(j.load>0){if(j.ph!=='tragen'&&j.ph!=='abliefern'){jobRelease(j);j.ph='tragen';o.tgt=j.a.lager?j.a.lager(S):S.pile;o.stuck=0;j.arrived=false}}else jobEnd(o)}
    if((night||evening)&&!o.job&&!o.down&&!o.res){const want=night&&!isG?'sleep':'sit',spot=want==='sleep'?bedOf(o,S):seat; // nachts kuscheln sich alle außer der Wache aneinander
      if(o.st!==want&&!(o.st==='home'&&o.want===want)){o.st='home';o.stuck=0;o.want=want}o.tgt=spot}
    else if(o.st==='home'||o.st==='sit'||o.st==='sleep'){o.st='idle';o.tm=Math.random()*3}
    if(kid&&!night&&!evening&&o.st!=='home'){const m=o.mother; // Kinder folgen tagsüber der Mutter
      if(o.d.distanceTo(m.d)>.0005&&(o.st!=='walk'||o.tm<=0||o.tgt.distanceTo(m.d)>.0004)){o.tgt=offsetDir(m.d,B,.00022,.00012);o.st='walk';o.tm=2;o.stuck=0}else if(o.st!=='walk'){o.st='idle';o.tm=1}}
    if(night||evening)o.order=null;
    if(o.hunt&&!kid)huntTick(o,S,dt,t,night||evening);
    if(o.then&&!o.job&&o.st==='idle'&&!night&&!evening){const T=o.then;o.then=null;if(typeof huntStart==='function'&&!huntStart(o,T.a&&!T.a.dead?T.a:null,T.how))evt(o.name+': Kein Wild mehr in der Nähe','tier')} // erst Speer bauen, dann jagen
    if(o.st==='idle'&&o.tm<=0&&!night&&!evening&&!o.hunt&&!o.res){if(o.order)orderStep(o,S,t);else chooseAction(o,S,tod,t)}
    if(o.job)jobTick(o,dt*hf,S,t);
    if(o.st==='idle'&&o.tm<=0&&!kid&&!o.hunt&&!o.res){ // Erkunden: zum Rand des Nebels (Fog of War), nicht kreuz und quer durchs Bekannte
      const O=o.order,ctr=O&&O.tut==='erkunden'&&O.ziel||fire,left=Math.max(0,(.64-tod)*DAY),budget=ctr===fire?Math.min(.07,left*.00072*o.vs*.45):.012;
      const best=frontier(o,ctr,S,budget,t);if(best){o.tgt=best;o.st='walk';o.tm=10+o.d.distanceTo(best)/.0006;o.stuck=0;o.explore=true}else o.tm=2}
    const jm=o.st==='job'&&o.job&&(o.job.ph==='gehen'||o.job.ph==='tragen'||o.job.ph==='holen'),carry=o.job&&o.job.load>0?o.job.a.tempo:1;
    if(o.st==='walk'||o.st==='home'||jm){
      const dd=o.d.distanceTo(o.tgt);
      if(dd<(jm?.00022:.0003)||o.st==='walk'&&o.tm<=0||dd<.0007&&o.stuck>2){if(o.st==='home'){o.st=o.want||'sit'}else if(jm){o.job.arrived=true}else{o.st='idle';o.tm=2+Math.random()*5}}
      else if(o.jump){ // Sprung über den Bach: Absprung, Flugbahn, Landung
        const J=o.jump;J.t+=dt;const u=Math.min(1,J.t/J.dur);o.d.copy(J.from).lerp(J.to,Math.min(1,Math.max(0,(u-.18)/.64))).normalize();moving=true;
        if(u>=1){o.f=faceOf(o.d,o.f);o.jump=null;o.jcool=1.2;if(Math.random()<.02)hurt(o,28,"sturz")}}
      else{turnTo(o,o.tgt,Math.min(1,dt*3));const step=o.vs*(night?.00088:.00072)*carry*hf*dt,cur=sample(o.f,o.d).e,loose=(o.st==='home'||jm&&o.job.ph==='tragen')&&o.stuck>6||o.stuck>1.5&&!walkable(o.d,o.f,null,step);/* steht schon im Nassen oder Steilen: hinauslassen */let ok=false;
        // schmales Wasser direkt voraus: springen statt umgehen (breite Flüsse und Tümpel werden umgangen)
        if(!(o.jcool>0)){const ahead=o.d.clone().addScaledVector(o.h,.00012).normalize(),fa=faceOf(ahead,o.f),sa=sample(fa,ahead);
          if(sa.ft>.05&&Math.abs(sa.rvf)<.09){let land=null;for(let k=2;k<=9;k++){const q=o.d.clone().addScaledVector(o.h,k*.0001).normalize(),fq=faceOf(q,o.f);if(walkable(q,fq,null,1)){if(k>=3)land=o.d.clone().addScaledVector(o.h,(k+1.2)*.0001).normalize();break}}
            if(land&&walkable(land,faceOf(land,o.f),null,1)&&land.distanceTo(F.pond)>F.pr*1.6){o.jump={from:o.d.clone(),to:land,t:0,dur:.95,leg:Math.sin(o.ph)>0?0:1};moving=true}}}
        o.jcool=(o.jcool||0)-dt;if(o.jump){}else{
        for(const da of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3]){const hh=o.h.clone().applyAxisAngle(o.d,da),nd=o.d.clone().addScaledVector(hh,step).normalize(),fi=faceOf(nd,o.f);
          if(loose?walkable(nd,fi,null,step):walkable(nd,fi,cur,step)){o.d.copy(nd);o.f=fi;if(da)o.h.copy(hh);ok=true;break}}
        if(ok){moving=true;o.stuck=Math.max(0,o.stuck-dt)}else{o.stuck+=dt;o.stT=(o.stT||0)-dt;if(o.stT<=0){o.stT=.4;o.h.applyAxisAngle(o.d,o.stuck>1.2?2.5:(Math.random()<.5?1:-1)*.9)}if(o.st==='walk'&&o.stuck>3){if(o.explore)S.badEdges.push({d:o.tgt.clone(),t});o.st='idle';o.tm=.5}if(jm&&o.job.ph==='gehen'&&o.stuck>3){o.job.res.bad=t;jobRelease(o.job);o.job.ph='suchen'}}
        if(o.st==='home'&&o.stuck>40&&!exploredJS(o.d)){o.d.copy(o.tgt);o.f=faceOf(o.d,o.f)}}}}
    if(o.st!=='walk')o.explore=false;
    if(o.st==='sit'){o.d.copy(seat);o.h.copy(fire.clone().sub(seat).normalize());if(evening&&Math.random()<dt*.04)auSfx('murmur',o.d);if(evening&&!kid&&S.hints&&Math.random()<dt*.06){const ks=Object.keys(S.hints).filter(k=>mixHas(k.split('+')));if(ks.length)hint(ks[Math.floor(Math.random()*ks.length)],1,o)}/* am Feuer mit Dingen herumspielen */if(o.dur>25&&(S.inv&&S.inv.wasser>0)&&Math.random()<dt*.5){S.inv.wasser--;o.dur=Math.max(0,o.dur-40);auSfx('slurp',o.d);matShow(S)}if(o.hun>12){o.eatT=(o.eatT==null?Math.random()*2:o.eatT)-dt;if(o.eatT<=0){o.eatT=2+Math.random()*1.5;eatOne(o,S)}}} // Abendessen am Feuer
    if(o.st==='sleep'){const b=bedOf(o,S);o.d.copy(b);o.h.copy(fire.clone().sub(b).normalize())}
    // Sichtradius aufdecken
    if(!o.last||o.last.distanceTo(o.d)>SET_R*.2){fmPaint(o.d,SET_R);o.last=o.d.clone();if(o.kind!=='kind')discCheck(o,S)}
    // Gangzyklus: Phase aus der Geschwindigkeit (Schrittlänge passt zur Beinlänge), Gewicht 0..1 blendet Gehen/Stehen weich über
    // Gangzyklus (ca. 1,4 m/s): Phase aus der Geschwindigkeit, Schrittlänge passt zur Beinlänge; Gewicht w blendet Gehen/Stehen, sk Sitzen
    const v=moving?o.vs*(night?.00088:.00072)*carry*hf:0;const ph0=o.ph;o.ph+=dt*6.283*v/(.00078*(o.strA/.48)*o.g.scale.x/.0005);o.wk=(o.wk||0)+((moving?1:0)-(o.wk||0))*Math.min(1,dt*5);
    const sit=o.st==='sit',L=o.limbs,w=o.wk,ph=o.ph;o.sitK=(o.sitK||0)+((sit?1:0)-(o.sitK||0))*Math.min(1,dt*2.5);const sk=o.sitK,ns=1-sk,TP=6.283;
    const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
    const leg=(P,p)=>{const q=((p%TP)+TP)%TP; // Fersenauftritt bei q=π/2, Abstoßen bei 3π/2, dazwischen Standphase
      const hip=-o.strA*Math.sin(q)*w,knee=(.06+.85*Math.pow(Math.max(0,Math.cos(q+.35)),1.6)+.16*Math.exp(-Math.pow((q-2.05)/.35,2)))*w+.04;
      // Fußwinkel zum Boden: Ferse zuerst (Zehen hoch), flach in der Standphase, Abrollen über die Zehen, in der Schwungphase leicht angehoben
      const g=(-.3*(1-sm(1.57,2.1,q))*sm(.6,1.57,q)+.65*sm(3.6,4.7,q)*(1-sm(4.7,5.4,q))-.12*sm(5.3,6.1,q)-.12*(1-sm(.2,1.0,q))*(q<1.6?1:0))*w;
      P[0].rotation.x=hip*ns-1.5*sk;P[1].rotation.x=knee*ns+1.5*sk;P[2].rotation.x=(g-hip-knee+.0)*ns+0*sk};
    // Arm: Schulter pendelt, Ellbogen schwingt zeitversetzt nach (stark gebeugt beim Vorschwingen, fast gestreckt hinten), Handgelenk folgt noch später
    const arm=(P,p,side)=>{const sh=o.armA*Math.sin(p)*w,el=.15+(.08+.3*Math.pow(Math.max(0,-Math.sin(p-.45)),1.3))*w,wr=.14*Math.sin(p-.9)*w;
      P[0].rotation.x=sh*ns-.5*sk;P[0].rotation.z=side*(.08+.04*sk+.03*w*Math.max(0,-Math.sin(p)));P[1].rotation.x=-el*ns-.9*sk;P[2].rotation.x=(wr-.08)*ns+.3*sk;P[2].rotation.z=side*.1};
    leg(L.legL,ph);leg(L.legR,ph+Math.PI);arm(L.armL,ph+Math.PI,1);arm(L.armR,ph,-1);
    // Gewichtsverlagerung: Becken federt (tief beim Auftritt, hoch in der Standmitte), schiebt sich über das Standbein und kippt leicht; Oberkörper dreht gegen, Kopf gleicht aus
    const st=-Math.cos(ph); // >0: linkes Bein trägt
    o.body.position.y=(.97-.015*w+o.bob*w*Math.cos(2*ph))*ns+.5*sk;o.body.position.x=.035*w*st*ns;o.body.rotation.z=-.05*w*st*ns;o.body.rotation.y=-.07*w*Math.sin(ph)*ns;o.body.rotation.x=0;
    L.torso.rotation.y=.12*w*Math.sin(ph)*ns;L.torso.rotation.z=.06*w*st*ns;L.torso.rotation.x=(o.lean*(.4+w)+.02*w*Math.cos(2*ph))*ns+.12*sk;
    L.head.rotation.x=(-o.lean*(.3+w)*.8-.03*w*Math.cos(2*ph))*ns+(sit?.15:0);L.head.rotation.z=-.05*w*st*ns;
    if(o.jump){const J=o.jump,u=Math.min(1,J.t/J.dur),A=J.leg?L.legR:L.legL,Bl=J.leg?L.legL:L.legR,sm2=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
      // Phasen: 0-.18 Ausholen/Absprung (Knie beugen, dann strecken), .18-.82 Flug (Schwungbein vorn, Sprungbein hinten), .82-1 Landung (abfedern)
      const crouch=sm2(0,.12,u)*(1-sm2(.12,.2,u)),fly=sm2(.15,.25,u)*(1-sm2(.78,.86,u)),land=sm2(.8,.86,u)*(1-sm2(.9,1,u));
      // Sprungbein A drückt ab und bleibt im Flug angewinkelt hinten, Schwungbein Bl führt mit gebeugtem Knie nach vorn; Arme gegengleich
      A[0].rotation.x=.2*crouch+.45*fly-.45*land;A[1].rotation.x=.8*crouch+.95*fly+1.0*land;A[2].rotation.x=-.35*crouch+.35*fly-.5*land;
      Bl[0].rotation.x=-.35*crouch-.8*fly-.55*land;Bl[1].rotation.x=.5*crouch+.6*fly+1.05*land;Bl[2].rotation.x=-.15*crouch-.1*fly-.45*land;
      const AF=J.leg?L.armL:L.armR,AB=J.leg?L.armR:L.armL; // Arm gegenüber dem Schwungbein vorn
      AF[0].rotation.x=.25*crouch-.7*fly-.35*land;AB[0].rotation.x=-.2*crouch+.45*fly-.25*land;AF[1].rotation.x=-.3-.5*fly-.3*land;AB[1].rotation.x=-.25-.2*fly-.3*land;
      L.armL[0].rotation.z=.15*fly+.2*land;L.armR[0].rotation.z=-.15*fly-.2*land;
      L.torso.rotation.x=.25*crouch+.08*fly+.3*land;L.head.rotation.x=-.15*crouch-.05*fly-.2*land;
      o.body.position.y=.97-.16*crouch-.24*land+.02*fly;o.body.position.x=0;o.body.rotation.z=0;
      const hgt=Math.max(0,(u-.18)/.64);o.jl=hgt>0&&hgt<1?4*.00016*hgt*(1-hgt):0}else o.jl=0;
    o.slK=(o.slK||0)+((o.st==='sleep'||o.st==='nap'||o.st==='down'?1:0)-(o.slK||0))*Math.min(1,dt*2);const sl=o.slK;
    if(sl>.01){o.body.rotation.x=-1.5*sl;o.body.position.y=o.body.position.y*(1-sl)+.18*sl;o.body.position.x*=1-sl;L.torso.rotation.x*=1-sl;L.head.rotation.x=L.head.rotation.x*(1-sl)-.25*sl;
      for(const P of [L.legL,L.legR]){P[0].rotation.x=P[0].rotation.x*(1-sl)-.25*sl;P[1].rotation.x=P[1].rotation.x*(1-sl)+.45*sl;P[2].rotation.x*=1-sl}
      L.armL[0].rotation.x*=1-sl;L.armR[0].rotation.x*=1-sl;L.armL[0].rotation.z=L.armL[0].rotation.z*(1-sl)+.25*sl;L.armR[0].rotation.z=L.armR[0].rotation.z*(1-sl)-.25*sl;L.armL[1].rotation.x=-.4*sl;L.armR[1].rotation.x=-.4*sl}
    else o.body.rotation.x=0;
    // Aktions-Pose: Bücken (Aufheben, Abliefern), Holzbündel unter dem linken Arm
    o.bend=(o.bend||0)+(jobPose(o)-(o.bend||0))*Math.min(1,dt*7);const bd=o.bend;
    if(bd>.01){L.torso.rotation.x+=.95*bd;L.head.rotation.x-=.4*bd;for(const P of [L.legL,L.legR]){P[0].rotation.x-=.55*bd;P[1].rotation.x+=1.05*bd;P[2].rotation.x-=.5*bd}
      o.body.position.y-=.2*bd;L.armR[0].rotation.x-=1.15*bd;L.armR[1].rotation.x-=.15*bd;if(o.job&&o.job.ph==='abliefern'){L.armL[0].rotation.x-=1.0*bd}}
    const hold=!!(o.job&&o.job.load>0&&!o.job.a.direkt),fd=hold&&!!(o.job.a.food||o.job.a.mat);o.bundle.visible=hold&&!fd;if(o.bag)o.bag.visible=fd;
    if(hold){o.bundle.scale.set(1,1,.6+.4*o.job.load/o.job.a.kap);if(o.job.ph!=='abliefern'){L.armL[0].rotation.x=-.2;L.armL[0].rotation.z=.38;L.armL[1].rotation.x=-1.2;L.armL[2].rotation.x=.2}}
    const jw=o.job&&o.job.ph==='arbeiten'?o.job.a.haltung:null;o.armK=(o.armK||0)+((jw&&jw!=='arm'&&jw!=='bücken'?1:0)-(o.armK||0))*Math.min(1,dt*6);const ak=o.armK;if(jw)o.lastHw=jw;
    if(ak>.01){const s=Math.sin(t*7+o.seat),hw=o.lastHw,mx=(a,b)=>a*(1-ak)+b*ak; // Pflücken: Arm in den Busch; Obst: beide Arme hoch; Graben: beide Arme scharren; Essen: Hand zum Mund
      if(hw==='hoch'){L.armR[0].rotation.x=mx(L.armR[0].rotation.x,-2.6+.18*s);L.armR[1].rotation.x=mx(L.armR[1].rotation.x,-.35);L.armL[0].rotation.x=mx(L.armL[0].rotation.x,-2.3-.18*s);L.armL[1].rotation.x=mx(L.armL[1].rotation.x,-.4);L.head.rotation.x-=.4*ak}
      else if(hw==='pflücken'){L.armR[0].rotation.x=mx(L.armR[0].rotation.x,-1.3+.22*s);L.armR[1].rotation.x=mx(L.armR[1].rotation.x,-.4-.35*Math.max(0,s))}
      else if(hw==='graben'){L.armR[0].rotation.x+=(-.3+.5*s)*ak;L.armL[0].rotation.x+=(-.3+.5*Math.sin(t*7+o.seat+1.2))*ak}
      else if(hw==='klopfen'){L.armR[0].rotation.x=mx(L.armR[0].rotation.x,-.9+.45*Math.sin(t*11));L.armR[1].rotation.x=mx(L.armR[1].rotation.x,-.9);L.armL[0].rotation.x=mx(L.armL[0].rotation.x,-.8);L.armL[1].rotation.x=mx(L.armL[1].rotation.x,-1.0)}
      else if(hw==='trinken'){L.armR[0].rotation.x+=(-.2+.45*s)*ak;L.armR[1].rotation.x-=.6*ak}
      else if(hw==='reden'){L.armR[0].rotation.x=mx(L.armR[0].rotation.x,-.6+.3*s);L.armR[1].rotation.x=mx(L.armR[1].rotation.x,-.9);L.head.rotation.y+=.15*s*ak}
      else if(hw==='essen'){L.armR[0].rotation.x=mx(L.armR[0].rotation.x,-.9);L.armR[1].rotation.x=mx(L.armR[1].rotation.x,-1.9+.25*s)}}
    toolHand(o,S);if(typeof huntPose==='function'){huntPose(o,L,dt,t);rescuePose(o,L)}
    if(o.eatA>0){o.eatA-=dt;const e=Math.sin(Math.PI*Math.min(1,Math.max(0,o.eatA/.9)));L.armR[0].rotation.x-=1.0*e;L.armR[1].rotation.x-=1.4*e}
    hunMark(o,t,vis);
    // Ton-Hook Schritte: beim Fersenauftritt (Gangphase π/2), mit Last schwerer
    if(moving&&!o.jump&&vis){const H=Math.PI/2,TP2=6.283;for(const off of [0,Math.PI])if(Math.floor((ph0+off-H)/TP2)!==Math.floor((o.ph+off-H)/TP2))auSfx('step',o.d,hold)}
    if(!moving){o.idle=(o.idle||0)+dt;const look=Math.sin(o.idle*.35+o.seat*3)*Math.sin(o.idle*.13+o.seat);L.head.rotation.y=.5*look*(1-w);if(!sit){L.torso.rotation.y+=.12*look*(1-w);o.body.position.y+=.006*Math.sin(o.idle*1.7+o.seat)*(1-w)}} // Umschauen, Atmen
    else L.head.rotation.y*=.9;
    placeAnimal(o,o.d,faceTick(o,dt,moving),(o.jl||0)+(o.carried?.0001:0))}
  if(fmDirty&&t-fmLast>.25){fogTex.needsUpdate=true;fmDirty=0;fmLast=t}
  if(mdDirty&&t-mdLast>2){mdDirty=false;mdLast=t;updateMaxD()}
}

// Ausweichen: Siedler, die sich zu nahe kommen, schieben sich sanft auseinander (nicht beim Schlafen, Sitzen oder Kuscheln)
function sepTick(S,dt){const L=S.list,R=.00022,free=o=>!(o.st==='sleep'||o.st==='sit'||o.st==='nap'||o.st==='down'||o.leap||o.res&&o.res.ph==='tragen');
  for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++){const a=L[i],b=L[k];if(!free(a)&&!free(b))continue;const v=a.d.clone().sub(b.d),dd=v.length();if(dd>=R)continue;
    if(dd<1e-9)v.copy(S.B[0]).applyAxisAngle(a.d,i*1.3+k);v.addScaledVector(a.d,-v.dot(a.d)).normalize();const push=Math.min(R-dd,.0004*dt)*(free(a)&&free(b)?.5:1);
    for(const [o,sg] of [[a,1],[b,-1]]){if(!free(o))continue;const n=o.d.clone().addScaledVector(v,sg*push).normalize();if(walkable(n,faceOf(n,o.f),null,push))o.d.copy(n)}}}

// Sichtbare Blickrichtung folgt o.h gedämpft: höchstens ~200°/s, im Stehen kleine Wackler ignorieren (keine wilden Drehungen)
function faceTick(o,dt,moving){const up=o.d,h=o.h.clone().addScaledVector(up,-o.h.dot(up));if(h.lengthSq()<1e-12)return o.hv||o.h;h.normalize();
  if(!o.hv){o.hv=h.clone();return o.hv}const v=o.hv.addScaledVector(up,-o.hv.dot(up));if(v.lengthSq()<1e-12){o.hv.copy(h);return o.hv}v.normalize();
  const ang=Math.atan2(v.clone().cross(h).dot(up),Math.min(1,Math.max(-1,v.dot(h)))),still=!moving&&o.st!=='sit'&&o.st!=='sleep';
  if(still&&Math.abs(ang)<.6)return o.hv;const mx=(still?2:3.5)*dt;v.applyAxisAngle(up,Math.max(-mx,Math.min(mx,ang)));o.hv.copy(v);return o.hv}
