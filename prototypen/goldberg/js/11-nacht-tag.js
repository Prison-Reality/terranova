// ---------- Nacht: Wache, Schlafplätze, Wölfe, Glühwürmchen, Nachwuchs (Entwurf Kap. 9.3/9.4) ----------
const KIDN=['Ayo','Nuri','Esa','Tilo','Mara','Ivo','Lena','Oki','Sami','Runa','Edo','Pia'];
const EVT={d:null};
function evt(txt,ic,d){const e=document.getElementById('evt');if(!e)return;if(!d&&settlers){const q=settlers.list.find(q=>txt.includes(q.name));d=q?q.d:null}EVT.d=d?d.clone():null;e.style.cursor=EVT.d?'pointer':'';e.innerHTML=(IC[ic]||'')+'<span></span>';e.querySelector('span').textContent=txt;e.hidden=false;clearTimeout(evt.t);evt.t=setTimeout(()=>e.hidden=true,9000)}
function nightSetup(S){const B=S.B,fire=S.fire,mk=(geo,p,mat)=>{const m=new THREE.Mesh(geo,mat||animMat);m.frustumCulled=false;p.add(m);return m};
  S.pileSpot={pos:S.pile,stand:S.pile.clone().lerp(fire,.3).normalize(),resv:null,bad:-99};S.fireStand=fire.clone().lerp(S.pile,.0006/fire.distanceTo(S.pile)).normalize();
  // Wölfe: grau, buschiger Schwanz; Augen leuchten im Dunkeln (eigenes Material, wird nicht abgedunkelt)
  const body=partsGeo([[.36,.4,1.0,0,.75,0,'#6e6a64'],[.3,.32,.4,0,.82,.55,'#7a766e'],[.2,.2,.36,0,.92,.88,'#6e6a64'],[.08,.14,.06,.08,1.08,.78,'#5a5650'],[.08,.14,.06,-.08,1.08,.78,'#5a5650'],[.14,.14,.5,0,.72,-.68,'#8a857c',.7]]);
  const leg=partsGeo([[.09,.62,.09,0,-.31,0,'#5e5a54']]),eyeM=new THREE.MeshBasicMaterial({color:0xfff0a8,transparent:true,depthWrite:false});S.wolves=[];
  for(let k=0;k<3;k++){const g=new THREE.Group();S.G.add(g);mk(body,g);const legs=[];for(const [x,z] of [[.13,.36],[-.13,.36],[.13,-.36],[-.13,-.36]]){const p=new THREE.Group();p.position.set(x,.62,z);g.add(p);mk(leg,p);legs.push(p)}
    const eyes=[];for(const x of [.06,-.06]){const e=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),eyeM);e.position.set(x,.97,1.04);e.renderOrder=901;e.frustumCulled=false;g.add(e);eyes.push(e)}
    g.scale.setScalar(.0005/1.6*1.05);g.visible=false;S.wolves.push({g,legs,a:k*2.1+S.rnd(),r:.012,k,dir:k%2?1:-1,ph:0})}
  // Glühwürmchen: kleine blinkende Punkte, nur nachts
  const P=[],Q=[];for(let i=0;i<46;i++){const a=S.rnd()*6.283,r=.0015+.006*Math.sqrt(S.rnd()),d=offsetDir(fire,B,Math.cos(a)*r,Math.sin(a)*r),e=sample(nearFace(d),d).e;if(e<1)continue;
    const q=d.multiplyScalar(scaleOf(Math.max(0,e))+.00012+.0002*S.rnd());P.push(q.x,q.y,q.z);Q.push(S.rnd()*6.283)}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));fg.setAttribute('ph',new THREE.Float32BufferAttribute(Q,1));
  S.flies=new THREE.Points(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:tMatS.uniforms.time,k:{value:0}},
    vertexShader:`attribute float ph;uniform float time;varying float vB;void main(){vec3 p=position+normalize(position)*.00005*sin(time*.7+ph)+vec3(sin(time*.31+ph*3.),cos(time*.27+ph*2.),sin(time*.23+ph))*.00012;
      vB=pow(max(0.,sin(time*1.3+ph*5.)),6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=5.*vB+1.;}`,
    fragmentShader:`uniform float k;varying float vB;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.85,1.,.45)*vB*k*smoothstep(.5,.1,d),1.);}`}));
  S.flies.renderOrder=901;S.flies.frustumCulled=false;S.G.add(S.flies);
  for(const m of S.flames)m.renderOrder=901; // Flammen leuchten über der Nacht
  S.danger=false;S.fireOut=false;S.nightOf=-1}
// Schlafplatz: Paare (Mann und Frau) liegen nebeneinander, Kinder neben der Mutter
function bedOf(o,S){const T=S.tryst;if(T&&T.ph!=='back'&&(o===T.m||o===T.w))return o===T.m?T.a:T.b;if(!S.beds||!S.beds.has(o))bedsPlan(S);return S.beds.get(o)||S.fire}
// Zweisamkeit (dezent): ein Paar zieht sich nachts etwas vom Feuer zurück, liegt eng unter einem Fell, Flüstern und Kichern, das Fell bewegt sich kurz; danach zurück an den Schlafplatz
function trystTick(S,dt,t,tod,day,night){const T=S.tryst;
  if(!T){if(!night||tod>.93||S.trystN===day||S.danger||S.fl<.05||!S.pairs||!S.pairs.length||Math.random()>dt*.15)return;
    const cand=S.pairs.filter(([m,w])=>m.st==='sleep'&&w.st==='sleep'&&needOk(m)&&needOk(w)&&m.nahe+w.nahe>90).sort((a,b)=>b[0].nahe+b[1].nahe-a[0].nahe-a[1].nahe);if(!cand.length)return;const [m,w]=cand[0]; // Paar mit größter Sehnsucht, nur wenn die Grundbedürfnisse erfüllt sind
    let spot=null;for(let k=0;k<12&&!spot;k++){const a=Math.random()*6.283,d=offsetDir(S.fire,S.B,Math.cos(a)*.0021,Math.sin(a)*.0021);if(walkable(d,faceOf(d,S.ff),null,1)&&d.distanceTo(S.pile)>.0008)spot=d}
    if(!spot)return;const h=S.fire.clone().sub(spot).normalize(),side=new THREE.Vector3().crossVectors(spot,h).normalize();
    if(!S.fur){S.fur=new THREE.Group();const f=new THREE.Mesh(partsGeo([[1.25,.32,1.7,0,.2,0,'#7a5a3c'],[.5,.2,.5,.45,.25,.7,'#6a4c32'],[.45,.2,.45,-.5,.24,-.65,'#856446']]),animMat);f.frustumCulled=false;S.fur.add(f);S.fur.userData.m=f;S.G.add(S.fur);S.fur.scale.setScalar(.0005)}
    S.tryst={m,w,ph:'go',t:0,spot,h,a:spot.clone().addScaledVector(side,.00007).normalize(),b:spot.clone().addScaledVector(side,-.00007).normalize()};S.trystN=day;S.beds=null;return}
  T.t+=dt;const both=T.m.st==='sleep'&&T.w.st==='sleep'&&T.m.d.distanceTo(T.a)<.0002&&T.w.d.distanceTo(T.b)<.0002;
  if(T.ph==='go'&&both){T.ph='lie';T.t=0}
  if(T.ph==='go'&&T.t>25){T.ph='back'} // kommen nicht hin: abbrechen
  S.fur.visible=T.ph==='lie'&&S.G.visible;
  if(T.ph==='lie'){placeAnimal({g:S.fur},T.spot,T.h.clone(),.00004);const bob=T.t>3&&T.t<9?Math.abs(Math.sin(T.t*4.2)):0;S.fur.userData.m.scale.set(1,1+.35*bob,1);S.fur.userData.m.position.y=.06*bob;
    if(T.t<12&&Math.random()<dt*1.6)auSfx(Math.random()<.25?'giggle':'whisper',T.spot);
    if(T.t>16){T.ph='back';T.done=true;T.m.nahe=0;T.w.nahe=0;T.m.lover=T.w;T.w.lover=T.m;S.trystDone=(S.trystDone||[]).concat([[T.m,T.w]])}}
  if(T.ph==='back'){S.fur.visible=false;S.tryst=null;S.beds=null}
  if(!night&&S.tryst){S.fur.visible=false;S.tryst=null}}
function bedsPlan(S){const B=S.B,fire=S.fire,ad=S.list.filter(q=>q.kind!=='kind'&&q!==S.guard),men=ad.filter(q=>q.sex==='m'),wo=ad.filter(q=>q.sex==='w'),groups=[];
  for(const m of men){let w=m.partner&&wo.includes(m.partner)?m.partner:wo.find(q=>!q.partner||!ad.includes(q.partner));if(w){m.partner=w;w.partner=m;wo.splice(wo.indexOf(w),1);groups.push([m,w])}else groups.push([m])}
  for(const w of wo)groups.push([w]);S.pairs=groups.filter(g=>g.length===2);S.beds=new Map();
  // Schlafplätze: jeder für sich (Paare nebeneinander, aber mit Abstand), nie auf Steinen, Holzstapel, Vorrat oder Ablage
  const used=[],blk=[[S.pile,.00045],[S.foodSpot,.0005],[S.mgStand,.0005]];if(S.mgG){const v=offsetDir(S.pile,B,0,.00055);blk.push([v,.0005])}
  for(const r of startProps.obst||[])blk.push([r.d,r.r+.00035]);for(const q of S.mats||[])blk.push([q.pos,.00035]);for(const q of S.srcs||[])blk.push([q.pos,.0003]);
  const free=d=>walkable(d,faceOf(d,S.ff),null,1)&&blk.every(([p,r])=>!p||p.distanceTo(d)>r)&&used.every(u=>u.distanceTo(d)>.00042);
  const place=(a0,kid)=>{for(const r of kid?[.0009,.0012,.0015,.0018]:[.00108,.00135,.0016,.0019])for(let k=0;k<24;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.13,d=offsetDir(fire,B,Math.cos(a)*r,Math.sin(a)*r);if(free(d)){used.push(d);return d}}const d=offsetDir(fire,B,Math.cos(a0)*.0021,Math.sin(a0)*.0021);used.push(d);return d};
  groups.forEach((g,k)=>{const a=k/groups.length*6.283+.35;const kids=S.list.filter(q=>q.kind==='kind'&&g.includes(q.mother));
    [...g,...kids].forEach((q,i)=>S.beds.set(q,place(a+(i-(g.length+kids.length-1)/2)*.42,q.kind==='kind')))})
  S.list.filter(q=>q.kind==='kind'&&!S.beds.has(q)).forEach((q,i)=>S.beds.set(q,place(2+i*.5,true)))}
function spawnChild(S,mother,father){const sex=S.rnd()<.5?'m':'w',name=KIDN[(S.kidN=(S.kidN||0)+1)%KIDN.length];
  const o=S.build(sex,mother.hairC||'#4a3020',S.tun[S.list.indexOf(mother)%5]||'#8a5a3a',true);o.g.scale.setScalar(.0005*.5);
  Object.assign(o,{d:offsetDir(mother.d,S.B,.0002,0),st:'idle',tm:1,seat:S.rnd()*6.283,sex,name,kind:'kind',mother,father,born:S.day,hun:20});S.list.push(o);S.beds=null;
  evt('Ein Kind wird geboren: '+name+' ('+(sex==='w'?'Mädchen':'Junge')+'), Kind von '+mother.name+' und '+father.name,'kind');auSfx('chime',mother.d);learn('kind')}
function growUp(S,o){const n=S.build(o.sex,'#4a3020',S.tun[S.list.indexOf(o.mother)%5]||'#8a5a3a',false);S.G.remove(o.g);
  Object.assign(o,{g:n.g,body:n.body,limbs:n.limbs,bundle:n.bundle,bag:n.bag,kind:'adult'});o.hm=null;o.thM=null;o.smM=null;o.g.scale.setScalar(.0005*.95);S.beds=null;evt(o.name+' ist erwachsen und hilft jetzt mit','alle')}
function nightTick(S,dt,t,tod,day,night,evening){if(!S.wolves)nightSetup(S);
  // Wache: jede Nacht ein anderer Erwachsener
  const ad=S.list.filter(q=>q.kind!=='kind');if(S.guardDay!==day){S.guardDay=day;S.guard=ad[day%ad.length];S.beds=null}
  if(night&&S.nightOf!==day){S.nightOf=day;S.danger=false;S.fireOut=false;S.beds=null}
  if(night&&S.fuel<=0&&!S.fireOut){S.fireOut=true;S.danger=true;S.wolfT=12;learn('feuer_aus');evt('Das Feuer ist aus. Wölfe kommen näher!','holz')}
  if(S.fireOut&&S.fuel>0){S.fireOut=false;evt('Das Feuer brennt wieder. Die Wölfe weichen zurück','feuer')}
  if(night&&S.fireOut)wolfAttack(S,dt);
  // Morgen: Nachwuchs nur bei Mann und Frau, die nebeneinander geschlafen haben, und wenn alle Bedürfnisse erfüllt waren (Feuer brannte, keine Gefahr)
  if(S.dawnOf!==day&&!night&&S.nightOf===day-1){S.dawnOf=day;if(!S.danger&&S.list.length<12)for(const [m,w] of S.trystDone||[]){if(!w.due&&S.rnd()<.6)w.due=day+4+Math.floor(S.rnd()*2),w.dueS=day,w.dueF=m}S.trystDone=[]}
  if(!night&&!evening)for(const w of S.list)if(w.due&&w.due<=day){if(S.danger){w.due=day+1;continue}spawnChild(S,w,w.dueF);w.due=0} // nach unsicherer Nacht keine Geburt
  for(const o of S.list)if(o.kind==='kind'){const age=day-o.born;o.g.scale.setScalar(.0005*(.5+.4*Math.min(1,age/6)));if(age>=6&&!night)growUp(S,o)}
  // Wölfe: nachts am Rand des Lichtkreises; ohne Feuer kommen sie nah heran; am Morgen ziehen sie ab
  const wolfT=tod>.74||tod<.03,Rl=lightR(S),Rw=wolfT?(S.fl>.05?Math.max(.0019,Rl*1.15):.00095)+(invN('speer')?.0006:0):.014;
  for(const w of S.wolves){w.r+=(Rw+.00025*Math.sin(t*.37+w.k*2)-w.r)*Math.min(1,dt*.22);w.a+=dt*(.035+.012*w.k)*w.dir;w.g.visible=w.r<.012&&S.G.visible;if(w.g.visible)discover('t:wolf','tier','Unbekanntes Tier: Wölfe','Sie streifen nachts ums Feuer',offsetDir(S.fire,S.B,Math.cos(w.a)*w.r,Math.sin(w.a)*w.r));
    if(!w.g.visible)continue;const d=offsetDir(S.fire,S.B,Math.cos(w.a)*w.r,Math.sin(w.a)*w.r),d2=offsetDir(S.fire,S.B,Math.cos(w.a+.02*w.dir)*w.r,Math.sin(w.a+.02*w.dir)*w.r);
    w.ph+=dt*6;w.legs.forEach((p,i)=>p.rotation.x=.35*Math.sin(w.ph+(i%2?Math.PI:0)+(i>1?Math.PI/2:0)));placeAnimal(w,d,d2.sub(d).normalize(),0);
    if(night&&Math.random()<.012*dt*(S.fl>.05?1:3))auSfx('howl',d)}
  trystTick(S,dt,t,tod,day,night);
  const nk=tod>.7?Math.min(1,(tod-.7)/.06):tod<.03?1-tod/.03:0;if(S.flies)S.flies.material.uniforms.k.value=nk}
function lightR(S){return .0042*S.fl}
// ---------- Tag/Nacht: Sonnenstand aus der Spieluhr, Dämmerung, Nachtdunkel mit Feuerschein, Mond ----------
let DAYK=1;const SUNL=new THREE.Vector3(),SV=new THREE.Vector3(),FV=new THREE.Vector3(),FV2=new THREE.Vector3();
const nightMat=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,
  uniforms:{col:{value:new THREE.Color(1,1,1)},fc:{value:new THREE.Vector2()},fa:{value:new THREE.Vector2(1,0)},fb:{value:new THREE.Vector2(0,1)},glow:{value:0},res:{value:new THREE.Vector2(1,1)},time:tMatS.uniforms.time},
  vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform vec3 col;uniform vec2 fc,fa,fb,res;uniform float glow,time;void main(){vec2 p=gl_FragCoord.xy/res*2.-1.-fc;
    float det=fa.x*fb.y-fa.y*fb.x;vec2 q=abs(det)>1e-9?vec2(p.x*fb.y-p.y*fb.x,fa.x*p.y-fa.y*p.x)/det:vec2(9.);float d=length(q)*(1.+.04*sin(time*13.)+.03*sin(time*7.3));
    float f=glow*pow(clamp(1.-d,0.,1.),1.6);vec3 warm=vec3(1.,.8,.58);gl_FragColor=vec4(max(col,warm*f),1.);}`});
const nightQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),nightMat);nightQuad.frustumCulled=false;nightQuad.renderOrder=900;scene.add(nightQuad);
const moon=new THREE.Mesh(new THREE.SphereGeometry(.14,32,16),new THREE.MeshBasicMaterial({color:0xd8dce4}));scene.add(moon);
function dayTick(){
  const S=settlers,tod=S?(S.clock/DAY+.08)%1:.3,hour=(5+tod*24)%24,ph=6.283*(hour-13)/24,alt=dist-1;
  const el=Math.asin(Math.max(-1,Math.min(1,.25+.65*Math.cos(ph))));
  if(startFx){const U=startFx.c,B=startFx.B,elL=Math.max(el,.09); // Licht nie unter 5° (Schatten bleiben stabil), Dunkelheit macht die Nacht-Ebene
    SV.copy(B[0]).multiplyScalar(-Math.sin(ph)).addScaledVector(B[1],.5*Math.cos(ph)).normalize();SUNL.copy(U).multiplyScalar(Math.sin(elL)).addScaledVector(SV,Math.cos(elL)).normalize();
    SUN_W.copy(SUNL).applyQuaternion(planet.quaternion);sun.position.copy(SUN_W).multiplyScalar(5);atmo.material.uniforms.sun.value.copy(SUN_W)}
  DAYK=Math.min(1,Math.max(0,(el+.1)/.25));const dusk=Math.exp(-Math.pow(el/.13,2))*(1-.0*DAYK),nearK=1-Math.min(1,Math.max(0,(alt-.04)/.4));
  const c=nightMat.uniforms.col.value;c.setRGB(.19+.81*DAYK,.22+.78*DAYK,.37+.63*DAYK);c.r*=1-.0*dusk;c.g*=1-.22*dusk;c.b*=1-.4*dusk; // Nacht bläulich, Dämmerung warm
  c.setRGB(1-(1-c.r)*nearK,1-(1-c.g)*nearK,1-(1-c.b)*nearK);
  nightMat.uniforms.res.value.set(renderer.domElement.width,renderer.domElement.height);
  // Feuerschein: Ellipse um das Feuer (Weltradius projiziert), flackert
  let g=0;if(S&&S.G.visible&&S.fl>.03){const R=lightR(S);FV.copy(S.fire).multiplyScalar(gS);planet.localToWorld(FV);const P0=FV.clone().project(camera);
    if(P0.z<1){FV2.copy(S.fire).addScaledVector(S.B[0],R).normalize().multiplyScalar(gS);planet.localToWorld(FV2);const PA=FV2.clone().project(camera);
      FV2.copy(S.fire).addScaledVector(S.B[1],R).normalize().multiplyScalar(gS);planet.localToWorld(FV2);const PB=FV2.clone().project(camera);
      nightMat.uniforms.fc.value.set(P0.x,P0.y);nightMat.uniforms.fa.value.set(PA.x-P0.x,PA.y-P0.y);nightMat.uniforms.fb.value.set(PB.x-P0.x,PB.y-P0.y);g=Math.min(1,S.fl)*(1-DAYK*.95)*nearK}}
  nightMat.uniforms.glow.value=g;nightQuad.visible=nearK>0&&(DAYK<.999||dusk>.01);
  moon.position.copy(SUN_W).multiplyScalar(-3.4).add(new THREE.Vector3(0,.9,0));SHU.shOn.value*=1}

// Ohne Feuer greifen Wölfe an: rauben Vorrat oder beißen jemanden; die Wache mit Speer vertreibt sie; Angst steigt bei allen
function wolfAttack(S,dt){S.wolfT=(S.wolfT==null?12:S.wolfT)-dt*NIGHT_FF;if(S.wolfT>0)return;S.wolfT=18+Math.random()*16;
  const w=S.wolves[Math.floor(Math.random()*S.wolves.length)];if(w)w.r=.0005;for(const q of S.list)q.angst=Math.min(100,(q.angst||0)+25);learn('wolf_angriff');
  const G=S.guard,food=FOODK.filter(k=>S.food[k]>0);
  if(G&&invN('speer')>0&&Math.random()<.7){evt(G.name+' vertreibt einen Wolf mit dem Speer','tier');auSfx('howl',S.fire);return}
  if(food.length&&Math.random()<.55){const k=food.sort((a,b)=>S.food[b]-S.food[a])[0],n=Math.min(S.food[k],2+Math.floor(Math.random()*3));invAdd(k,-n);evt('Ein Wolf hat '+n+' '+FOOD[k].t+' aus dem Vorrat geraubt','tier');auSfx('howl',S.foodSpot||S.fire);return}
  const V=S.list.filter(q=>q.kind!=='kind'||Math.random()<.3);const o=V[Math.floor(Math.random()*V.length)];if(!o)return;hurt(o,28,'biss');if(o.st==='sleep')o.st='idle';evt('Ein Wolf hat '+o.name+' gebissen!','kreuz');auSfx('howl',o.d)}
