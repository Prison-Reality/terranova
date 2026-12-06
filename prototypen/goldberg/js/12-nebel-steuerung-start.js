// ---------- Fog of War: erkundete Facetten, Nebelkarte, Zoomgrenze ----------
let visited=[],startFace=-1,maxD=8;const FOG_MAX=64,FOG_START_R=.016;
function pickStart(){ // gemäßigtes Land, ringsum Land, bevorzugt Grasland/Wald/Steppe
  const ok={grass:3,forest:2,steppe:2,savanna:1,taiga:1,river:2};let best=null,bs=-1e9;
  for(const f of faces){if(f.water||!ok[f.biome])continue;const nb=f.neighbors.map(j=>faces[j]);
    const sc=ok[f.biome]*2+nb.filter(g=>!g.water).length*1.5+nb.filter(g=>g.water).length*.3-Math.abs(f.temp-14)*.25-f.elev/800;if(sc>bs){bs=sc;best=f}}
  return best?best.id:faces.find(f=>!f.water).id}
// besuchte Orte: Richtung (Planetenkoordinaten) + Aufdeckradius
function fogSync(){const U=SHU.fogP.value;visited.slice(-FOG_MAX).forEach((v,i)=>U[i].set(v.d.x,v.d.y,v.d.z,v.r));SHU.fogN.value=Math.min(FOG_MAX,visited.length)}
function visit(d,r){visited.push({d:d.clone().normalize(),r});fogSync();updateMaxD()}
// Weiteste erlaubte Zoomstufe: erkundetes Gebiet (zentriert) gerade noch vollständig im Bild
function updateMaxD(){
  const q0=planet.quaternion.clone(),d0=dist,g0=gS,cp0=camera.position.clone(),cq0=camera.quaternion.clone(),th0=camera.userData.th,c=new THREE.Vector3(),P=[],w=new THREE.Vector3();
  if(SHU.fogAll.value>.5){maxD=8;return}
  const t0=new THREE.Vector3(),t1=new THREE.Vector3();
  // Siedlerwege: nur die äußeren Punkte zählen (sonst wird die Suche mit der Zeit teuer)
  let pts=visited;if(trail&&trail.length){const c0=new THREE.Vector3();for(const v of visited)c0.add(v.d);c0.normalize();let mx=0;for(const v of trail)mx=Math.max(mx,v.d.distanceTo(c0));pts=visited.concat(trail.filter(v=>v.d.distanceTo(c0)>mx*.7))}
  for(const v of pts){c.add(v.d);t0.crossVectors(Math.abs(v.d.y)>.9?X_AX:Y_AX,v.d).normalize();t1.crossVectors(v.d,t0);
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2;P.push(v.d.clone().addScaledVector(t0,Math.cos(a)*v.r*1.1).addScaledVector(t1,Math.sin(a)*v.r*1.1).normalize().multiplyScalar(1.004))}}c.normalize();
  planet.quaternion.setFromUnitVectors(c,Z_AX);northUp();planet.updateMatrixWorld(true);gS=1;
  const fits=d=>{dist=d;const t=smooth(TILT_FAR,TILT_NEAR,d);let lo=0,hi=t*TILT_MAX;if(!pose(hi,t)){for(let i=0;i<14;i++){const m=(lo+hi)/2;if(pose(m,t))lo=m;else hi=m}pose(lo,t)}
    for(const k of P){w.copy(k).applyMatrix4(planet.matrixWorld);const toC=camera.position.clone().sub(w);if(toC.dot(w)<0)return false;w.project(camera);if(Math.abs(w.x)>.96||Math.abs(w.y)>.96||w.z>1)return false}return true};
  // kleinster Abstand, bei dem alles Erkundete ins Bild passt = weiteste erlaubte Zoomstufe
  let lo=MIN_D,hi=8;if(fits(lo))hi=lo;else for(let i=0;i<22;i++){const m=(lo+hi)/2;if(fits(m))hi=m;else lo=m}
  maxD=Math.max(MIN_D+.002,hi);planet.quaternion.copy(q0);dist=d0;gS=g0;planet.updateMatrixWorld(true);
  camera.position.copy(cp0);camera.quaternion.copy(cq0);camera.userData.th=th0;camera.updateMatrixWorld(); // Kamera zurück, sonst ein Bild aus der Testpose (Flackern)
  if(distTarget>maxD)distTarget=maxD;
}
function fogInit(){
  visited=[];SHU.fogAll.value=0;startFace=pickStart();startFx=makeStartFx(startFace);
  for(const m of [rocks,flowers])if(m){planet.remove(m);m.geometry.dispose()}rocks=flowers=startProps=null;if(fauna){planet.remove(fauna.G);fauna=null}if(settlers){planet.remove(settlers.G);settlers=null}trail=[];SHU.fogS.value=0;grassMat.uniforms.camp.value.w=0;
  planet.quaternion.setFromUnitVectors(faces[startFace].center,Z_AX);northUp();
  visit(faces[startFace].center,FOG_START_R);dist=distTarget=MIN_D; // Start immer ganz nah
}
if(DEBUG){const bar=document.querySelector('.bar'),b1=document.createElement('button'),b2=document.createElement('button');
  b1.className=b2.className='btn';b1.textContent='Aufdecken';b2.textContent='Alles aufdecken';
  b1.onclick=()=>{qInv.copy(planet.quaternion).invert();visit(new THREE.Vector3(0,0,1).applyQuaternion(qInv),.03)};
  b2.onclick=()=>{SHU.fogAll.value=1;updateMaxD()};  const st=document.createElement('span');st.id='stat';st.className='btn';st.style.cssText='font:12px/1.3 system-ui;padding:6px 10px';bar.append(b1,b2,st)}
// Debug-Statuszeile (Text statt Farbe): Uhrzeit, Holzvorrat, Feuer, wer was tut
let statT=0;function statusTick(){const n=performance.now();if(n-statT<500||!settlers)return;statT=n;const S=settlers,tod=(S.clock/DAY+.08)%1,h=(5+tod*24)%24;
  const jobs=S.list.map(o=>o.name+(o.kind==='kind'?' (Kind)':o.sex==='w'?' (w)':' (m)')+': '+kbDoing(o)+' ['+hunTxt(o)+']').join(' | ');
  document.getElementById('stat').textContent='Welt '+seed+' · Tag '+(S.day+1)+', '+String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0')+' · Holz '+S.wood.toFixed(1)+' · Glut '+S.fuel.toFixed(1)+' · Feuer '+(S.fl>.03?Math.round(S.fl*100)+' %':'aus')+' · Nahrung '+(S.food?FOODK.map(k=>FOOD[k].t+' '+S.food[k]).join(', '):'-')+(S.inv?' · Ablage '+Object.entries(S.inv).filter(e=>e[1]>0).map(e=>ITEM[e[0]]+' '+e[1]).join(', ')+' · Rezepte '+S.rez.size:'')+' · Wache '+(S.guard?S.guard.name:'-')+' · '+S.list.length+' Leute · '+jobs}
// ---------- Schatten-Pass: Terrain und Bäume aus Sonnensicht in eine Tiefentextur ----------
const DEPTH_FS=`#include <packing>
    void main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`;
const shRT=new THREE.WebGLRenderTarget(SH_N,SH_N,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true});
SHU.shMap.value=shRT.texture;
const shCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const tDepth=new THREE.ShaderMaterial({vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:DEPTH_FS});
const trDepth=new THREE.ShaderMaterial({uniforms:treeMat.uniforms,vertexShader:treeMat.vertexShader,fragmentShader:DEPTH_FS});
const rkDepth=new THREE.ShaderMaterial({uniforms:rockMat.uniforms,vertexShader:rockMat.vertexShader,fragmentShader:DEPTH_FS});
const shC=new THREE.Vector3(),shTmp=new THREE.Color(),shSave=[];
function shadowPass(){
  const a=dist-1,str=!window.__noShadow&&terrainOn&&coarse&&view==='biome'?(1-smooth(SH_ALT*.6,SH_ALT,a))*fadeA*Math.max(.15,DAYK):0;
  SHU.shOn.value=str;if(str<=0)return;
  // Mitte des sichtbaren Bodens: Bildmitte auf die Kugel projizieren
  RAY.origin.copy(camera.position);RAY.direction.set(0,0,.5).unproject(camera).sub(camera.position).normalize();
  SPH.radius=gS;if(!RAY.intersectSphere(SPH,shC))shC.set(0,0,gS);SPH.radius=1;
  const R=Math.min(.4,a*1.9+.004),tx=2*R/SH_N;
  shCam.left=shCam.bottom=-R;shCam.right=shCam.top=R;shCam.near=0;shCam.far=R*8;shCam.updateProjectionMatrix();
  shCam.position.copy(shC).addScaledVector(SUN_W,R*4);shCam.up.set(0,0,1);shCam.lookAt(shC);shCam.updateMatrixWorld();
  SHU.shMat.value.multiplyMatrices(shCam.projectionMatrix,shCam.matrixWorldInverse);
  SHU.shTx.value=1/SH_N;SHU.shB.value=tx*1.5/(R*8)*2;SHU.shO.value=tx*1.5;
  // Nur Werfer sichtbar, mit Tiefenmaterial
  shSave.length=0;
  scene.traverse(o=>{if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return;shSave.push(o,o.visible,o.material);
    if(!o.visible)return;if(o.material===tMatS)o.material=tDepth;else if(o.material===treeMat)o.material=trDepth;else if(o.material===rockMat)o.material=rkDepth;else o.visible=false});
  renderer.getClearColor(shTmp);const ca=renderer.getClearAlpha();renderer.setClearColor(0xffffff,1);
  renderer.setRenderTarget(shRT);renderer.clear();renderer.render(scene,shCam);renderer.setRenderTarget(null);renderer.setClearColor(shTmp,ca);
  for(let i=0;i<shSave.length;i+=3){shSave[i].visible=shSave[i+1];shSave[i].material=shSave[i+2]}
}
// ---------- Steuerung: Arcball-Drehen, Pinch-/Rad-Zoom, Tippen = Auswahl ----------
const ptrs=new Map();let lastPinch=0,moved=0,vel=new THREE.Vector3(),lastT=0,downT=0;
const qTmp=new THREE.Quaternion();
function rotateBy(dx,dy){
  const sp=(dist-1)/innerHeight*.75; // Oberfläche folgt etwa dem Finger
  const axis=new THREE.Vector3(dy,dx,0),ang=axis.length()*sp;
  if(ang<1e-6)return 0;
  axis.normalize();qTmp.setFromAxisAngle(axis,ang);planet.quaternion.premultiply(qTmp);
  return ang;
}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;vel.set(0,0,0);downT=performance.now();
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];lastPinch=Math.hypot(a.x-b.x,a.y-b.y);lastAng=Math.atan2(b.y-a.y,b.x-a.x);
    const now=performance.now();if(now-last2Tap<350){resetView();last2Tap=0}else last2Tap=now}
  btn=e.button});
canvas.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  if(ptrs.size===1&&(btn===1||btn===2||e.shiftKey)){twist(dx*.006);return}
  if(ptrs.size===1){rotateBy(dx,dy);const now=performance.now(),dt=Math.max(now-lastT,8);lastT=now;vel.set(dx/dt*16,dy/dt*16,0)}
  else if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
    if(lastPinch>0)zoomAlt(lastPinch/d,true);lastPinch=d;moved+=99;
    const ang=Math.atan2(b.y-a.y,b.x-a.x);let da=ang-lastAng;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;lastAng=ang;twist(da);
    rotateBy(dx/2,dy/2);}
});
function up(e){
  if(!ptrs.has(e.pointerId))return;
  const single=ptrs.size===1;ptrs.delete(e.pointerId);
  if(single&&moved<8&&performance.now()-downT<500)pick(e.clientX,e.clientY);
  if(ptrs.size<2)lastPinch=0;
  if(performance.now()-lastT>80)vel.set(0,0,0);
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomAlt(Math.exp(e.deltaY*.002))},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let lastAng=0,last2Tap=0,btn=0;
// Ansicht drehen = Planet um die Blickachse (Welt-z) drehen; Inhalt folgt den Fingern
const Z_AX=new THREE.Vector3(0,0,1);
function twist(a){if(a)planet.rotateOnWorldAxis(Z_AX,-a)}
function northUp(){const n=new THREE.Vector3(0,1,0).applyQuaternion(planet.quaternion);planet.rotateOnWorldAxis(Z_AX,Math.atan2(n.x,n.y))}
addEventListener('keydown',e=>{if(e.key==='q'||e.key==='Q')twist(-.15);if(e.key==='e'||e.key==='E')twist(.15)});
// Zoom wirkt auf die Höhe über der Oberfläche -> auch ganz nah gleichmäßig
function zoomAlt(f,now){zoomTo(1+(distTarget-1)*f,now)}
function zoomTo(d,now){distTarget=Math.min(maxD,Math.max(ZOOM_MIN,d));if(now)dist=distTarget}
const MIN_D=1.012,ZOOM_MIN=1.0045; // MIN_D = Startnähe; bei Bedarf noch näher heran (ZOOM_MIN)
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function pick(x,y){
  if(orderTap(x,y))return;
  ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(ndc,camera);
  const hit=ray.intersectObjects(terrainOn&&coarse?[coarse.mesh,...tileGrp.children.filter(o=>o.isMesh)]:[mesh])[0];
  let id=-1;if(hit){const d=planet.worldToLocal(hit.point.clone()).normalize();let best=-2;for(const f of faces){const v=f.center.dot(d);if(v>best){best=v;id=f.id}}}
  if(!DEBUG)return;selected=id===selected?-1:id;
  recolor();showInfo();updateSelLine();
}

// ---------- UI ----------
const sizesEl=document.getElementById('sizes');
const LABEL={3:'92',4:'162',6:'362',8:'642',9:'812',10:'1002',11:'1212'};
sizesEl.innerHTML=SIZES.map(n=>`<button data-n="${n}" aria-pressed="${n===N}" title="GP(${n},0)">${LABEL[n]}</button>`).join('');
sizesEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;N=+b.dataset.n;
  sizesEl.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));build()});
document.getElementById('reroll').onclick=()=>{seed=(seed*48271+11)%2147483647;build(false);seedShow()};
function seedShow(){const e=document.getElementById('seedLbl');e.textContent='Welt Nr. '+seed;e.classList.remove('off');clearTimeout(seedShow.t);seedShow.t=setTimeout(()=>e.classList.add('off'),8000)}seedShow();
const viewsEl=document.getElementById('views');
viewsEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;view=b.dataset.v;viewsEl.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));recolor();renderLegend();arrows.visible=!terrainOn&&view==='plates';terrainDirty=true;clearTerrain();if(terrainOn)buildTerrain();buildLabels()});
const lblBtn=document.getElementById('lbl');const legEl=document.getElementById('legend');legEl.hidden=!showLabels;
lblBtn.onclick=()=>{showLabels=!showLabels;lblBtn.setAttribute('aria-pressed',showLabels);legEl.hidden=!showLabels;applyFade()};
const pentBtn=document.getElementById('pent');
pentBtn.onclick=()=>{showPent=!showPent;pentBtn.setAttribute('aria-pressed',showPent);pentBtn.style.background=showPent?'#e0457b':'';recolor()};
function resetView(){northUp();vel.set(0,0,0)}
document.getElementById('reset').onclick=()=>{faceLand();distTarget=HOME;vel.set(0,0,0);selected=-1;recolor();showInfo()};

function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  const half=Math.min(20,Math.atan(Math.tan(20*Math.PI/180)*camera.aspect)*180/Math.PI);const h=1.25/Math.sin(half*Math.PI/180);if(distTarget===HOME)dist=distTarget=h;HOME=h}
addEventListener('resize',resize);resize();
const TILT_MAX=42*Math.PI/180,TILT_FAR=2.1,TILT_NEAR=1.16;
function smooth(a,b,x){const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
const SPH=new THREE.Sphere(new THREE.Vector3(),1),RAY=new THREE.Ray(),CORN=[new THREE.Vector2(-1,1),new THREE.Vector2(1,1)];let tiltNow=0,gS=1;const gDir=new THREE.Vector3(),qInv=new THREE.Quaternion();
// Kamera folgt der Geländehöhe unter der Bildmitte (sonst steckt sie nah gezoomt im Gebirge)
function groundTarget(){if(!terrainOn||!coarse)return 1;qInv.copy(planet.quaternion).invert();gDir.set(0,0,1).applyQuaternion(qInv);
  let id=0,best=-2;for(const f of faces){const v=f.center.dot(gDir);if(v>best){best=v;id=f.id}}let g=scaleOf(Math.max(0,sample(id,gDir).e));
  for(let k=0;k<6;k++){const a=k*1.047,r=Math.min(.03,Math.max(.004,(dist-1)*.6));ring.copy(gDir).addScaledVector(gT0.crossVectors(gDir,Math.abs(gDir.y)<.9?Y_AX:X_AX).normalize(),Math.cos(a)*r).addScaledVector(gT1.crossVectors(gDir,gT0),Math.sin(a)*r).normalize();
    const v=scaleOf(Math.max(0,sample(id,ring).e))-r*.35;if(v>g)g=v}return g}
const Y_AX=new THREE.Vector3(0,1,0),X_AX=new THREE.Vector3(1,0,0),ring=new THREE.Vector3(),gT0=new THREE.Vector3(),gT1=new THREE.Vector3();
function pose(th,t){
  const alt=dist-1;camera.position.set(0,-alt*Math.sin(th),gS+alt*Math.cos(th));camera.lookAt(0,0,t*gS);camera.userData.th=th;
  camera.updateMatrixWorld();
  if(th===0)return true;
  for(const c of CORN){RAY.origin.copy(camera.position);RAY.direction.set(c.x,c.y,.5).unproject(camera).sub(camera.position).normalize();if(!RAY.intersectsSphere(SPH))return false}
  return true;
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ftAvg=16,lastF=performance.now(),fCount=0,pr=Math.min(devicePixelRatio,2);
function loop(){
  const near=dist<T_OFF; // nah: keine Eigendrehung, kein Nachschwung
  if(near)vel.set(0,0,0);
  if(ptrs.size===0&&vel.lengthSq()>1e-4){rotateBy(vel.x,vel.y);vel.multiplyScalar(.93)}
  else if(ptrs.size===0&&!reduce&&!near&&selected<0){planet.rotateOnWorldAxis(new THREE.Vector3(0,1,0),.0012)}
  dist+=(distTarget-dist)*.18;
  // Kamera kippt beim Hineinzoomen weich von Draufsicht (0°) in Schrägsicht (bis TILT_MAX)
  // Neigung wird so begrenzt, dass die oberen Bildecken immer die Planetenoberfläche treffen (kein Himmel)
  gS+=(groundTarget()-gS)*.12;
  dayTick();qInv.copy(planet.quaternion).invert();tMatS.uniforms.sunL.value.copy(SUN_W).applyQuaternion(qInv);
  const t=smooth(TILT_FAR,TILT_NEAR,dist);
  let lo=0,hi=t*TILT_MAX;
  if(!pose(hi,t)){lo=0;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(pose(m,t))lo=m;else hi=m}pose(lo,t)}
  tiltNow=camera.userData.th;
  camGoTick(Math.min(.05,(performance.now()-lastF)/1000));discTick(performance.now()/1000);terrainTick();labelTick();grassTick(Math.min(.05,(performance.now()-lastF)/1000));treeTick(performance.now()/1000);faunaTick(Math.min(.05,(performance.now()-lastF)/1000),performance.now()/1000);settlerTick(Math.min(.05,(performance.now()-lastF)/1000),performance.now()/1000);auTick(Math.min(.05,(performance.now()-lastF)/1000),performance.now()/1000);if(DEBUG)statusTick();orderUiTick(performance.now()/1000);
  const nr=Math.max(.0004,(dist-1)*.05);if(Math.abs(camera.near-nr)>1e-5){camera.near=nr;camera.updateProjectionMatrix()}
  tMatS.uniforms.camL.value.copy(camera.position);planet.worldToLocal(tMatS.uniforms.camL.value);tMatS.uniforms.time.value=performance.now()/1000;
  atmo.material.uniforms.alt.value=cloudMat.uniforms.alt.value=dist-1;if(clouds)clouds.visible=dist-1>.3&&view==='biome';fadeTick();shadowPass();
  // Auflösung automatisch senken, wenn das Gerät nicht hinterherkommt (Ziel ~40 fps); vor dem Rendern, da die Größenänderung den Zeichenpuffer leert
  const now=performance.now();ftAvg=ftAvg*.95+(now-lastF)*.05;lastF=now;
  if(++fCount%90===0&&fCount>180&&ftAvg>25&&pr>1){pr=Math.max(1,pr-.5);renderer.setPixelRatio(pr);resize()}
  renderer.render(scene,camera);requestAnimationFrame(loop);
}
build();loop();
window.__dbg=()=>[gS,dist,camera.position.toArray(),groundTarget()];window.__gb={fmAt,scaleOf,DAY,get sfx(){return startFx},get rk(){return rocks},get props(){return [rocks&&rocks.geometry.instanceCount,flowers&&flowers.geometry.instanceCount,startProps&&startProps.trees.length]},get grass(){return grassInfo},get trees(){return treeInfo},get fauna(){return fauna},get settlers(){return settlers},blocked,fmCount:()=>{let n=0;for(const v of fogMask)if(v>128)n++;return n},get cam(){return camera},AU,ACTIONS,auTick,auBiomes,ftick:faunaTick,stick:settlerTick,walkable,faceOf,get tris(){return trees.map(m=>[m.geometry.index.count/3,m.geometry.instanceCount])},focus:id=>{planet.quaternion.setFromUnitVectors(faces[id].center,new THREE.Vector3(0,0,1));northUp()},eAt:(id,x,y,z)=>sample(id,new THREE.Vector3(x,y,z).normalize()).e,smp:(id,x,y,z)=>({...sample(id,new THREE.Vector3(x,y,z).normalize())}),focusV:(x,y,z)=>{planet.quaternion.setFromUnitVectors(new THREE.Vector3(x,y,z).normalize(),new THREE.Vector3(0,0,1));northUp()},q:()=>planet.quaternion.toArray().map(v=>v.toFixed(6)).join(),tileMs:()=>{const t0=performance.now();for(let i=0;i<5;i++)tileData(i,32);return (performance.now()-t0)/5},dbg:()=>{let mx=0;for(const f of faces.slice(0,300))for(const g of f.neighbors){const A=f.corners[0];for(let t=0;t<=10;t++){const d=A.clone().normalize();const e1=sample(f.id,d).e,e2=sample(g,d).e;mx=Math.max(mx,Math.abs(e1-e2))}}return [mx,kR]},get terrain(){return {on:terrainOn,tiles:tiles.size}},zoomTo,get dt(){return distTarget},get tilt(){return tiltNow*180/Math.PI},get faces(){return faces},pick,get selected(){return selected}};
