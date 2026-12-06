// ---------- Startgebiet: Tümpel, Bach, Einzelbäume, Büsche, Steine, Blumen ----------
let startFx=null,startProps=null,rocks=null,flowers=null;
const SFQ=new THREE.Vector3();
function tangentBasis(c){const t0=new THREE.Vector3().crossVectors(Math.abs(c.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),c).normalize();return [t0,new THREE.Vector3().crossVectors(c,t0)]}
function offsetDir(c,B,x,y){return c.clone().addScaledVector(B[0],x).addScaledVector(B[1],y).normalize()}
function makeStartFx(fid){ // deterministisch aus dem Seed: Tümpel nordöstlich vom Startpunkt, Bach mäandert davon weg
  const c=faces[fid].center.clone(),B=tangentBasis(c);let h=(seed*2654435761+fid*97)>>>0;const rnd=()=>(h=Math.imul(h^h>>>15,2246822507)>>>0,h/4294967296);
  const pa=Math.PI*(.15+.3*rnd()),pond=offsetDir(c,B,Math.cos(pa)*.0034,Math.sin(pa)*.0034),pr=.00105;
  const pts=[];let a=pa+(rnd()-.5)*.6,p=offsetDir(pond,B,Math.cos(a)*pr*.9,Math.sin(a)*pr*.9);pts.push(p);
  for(let i=0;i<70;i++){a+=(rnd()-.5)*.9+Math.sin(i*.35)*.12;p=offsetDir(p,B,Math.cos(a)*.0005,Math.sin(a)*.0005);pts.push(p)}
  return {c,B,pond,pr,pts};
}
function streamDist(d){const P=startFx.pts;let m=1e9,sg=1;SD_S=0;
  for(let i=0;i<P.length-1;i++){const A=P[i],Bp=P[i+1],bx=Bp.x-A.x,by=Bp.y-A.y,bz=Bp.z-A.z,px=d.x-A.x,py=d.y-A.y,pz=d.z-A.z,t=Math.max(0,Math.min(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));
    const dx=px-t*bx,dy=py-t*by,dz=pz-t*bz,q=dx*dx+dy*dy+dz*dz;if(q<m){m=q;SD_S=(P.length-1-i-t)*.0005;sg=(A.y*Bp.z-A.z*Bp.y)*d.x+(A.z*Bp.x-A.x*Bp.z)*d.y+(A.x*Bp.y-A.y*Bp.x)*d.z<0?-1:1}}
  return sg*Math.sqrt(m)}
let SD_S=0;
function startLocal(d,e){const F=startFx;
  // Tümpel: flache Mulde auf Geländehöhe; Wasser über das Fluss-Abstandsfeld (|rvf|<.05 = Wasser), Rand als Kiessaum
  const dp=d.distanceTo(F.pond),rr=F.pr*(1+.28*nD(d,2,2600)+.08*nD(d,2,9000));
  if(dp<rr*2.2){const k=Math.max(0,Math.min(1,(rr*1.2-dp)/(rr*.6)));if(e>0)e-=4*k;S.rvf=.05*dp/rr;S.rfl=0;S.ft=Math.max(S.ft,Math.max(0,Math.min(1,(rr*2.1-dp)/(rr*.8))))}
  // Bach: dünne Wasserlinie über das vorzeichenbehaftete Abstandsfeld (Flussshader), schmaler Auenstreifen
  const sd=streamDist(d),a=Math.abs(sd);
  if(a<.0016){const r2=sd/.0024;if(Math.abs(r2)<Math.abs(S.rvf)||S.ft<.05){S.rvf=r2;S.rs=SD_S/.00012;S.rfl=Math.min(1,a/.0004+(d.distanceTo(F.pond)>F.pr*1.3?1:0))}S.ft=Math.max(S.ft,Math.max(0,Math.min(1,(.0016-a)/.0008)));if(e>0)e=Math.max(.5,e-4*Math.max(0,1-a/.0003))}
  return e}
function nearFace(d){let b=startFace,bd=-2;for(const j of [startFace,...faces[startFace].neighbors])if(faces[j].center.dot(d)>bd){bd=faces[j].center.dot(d);b=j}return b}
function ensureProps(){
  if(startProps||!startFx||!coarse)return;const F=startFx,B=F.B;let h=(seed*40503+startFace*7919)>>>0;const rnd=()=>(h=Math.imul(h^h>>>15,2246822507)>>>0,h/4294967296);
  const R0=.019,trees=[],rk=[],fl=[];
  const place=(x,y,minE)=>{const d=offsetDir(F.c,B,x,y),s=sample(nearFace(d),d);if(s.e<minE||Math.abs(s.rvf)<.12&&s.ft>.05||d.distanceTo(F.pond)<F.pr*1.5)return null;return {d,s}};
  const disc=r=>{const a=rnd()*6.283,q=Math.sqrt(rnd())*r;return [Math.cos(a)*q,Math.sin(a)*q]};
  // Bäume: Gruppen und Einzelbäume, dazu Büsche (eigene Geometrie, Art 7)
  for(let g=0;g<9;g++){const [cx,cy]=disc(R0),n=g<6?2+Math.floor(rnd()*4):1;
    for(let i=0;i<n;i++){const P=place(cx+(rnd()-.5)*.0016,cy+(rnd()-.5)*.0016,3);if(!P)continue;const kind=rnd()<.25?1:0;
      trees.push({d:P.d,e:P.s.e,k:kind,m:[rnd()*6.283,T_H*(.8+.6*rnd()),kind+rnd()*.99,.85+.4*rnd()]})}}
  for(let i=0;i<90;i++){const [x,y]=disc(R0),P=place(x,y,3);if(!P)continue;trees.push({d:P.d,e:P.s.e,k:7,m:[rnd()*6.283,T_H*(.32+.18*rnd()),7+rnd()*.99,1.0+.35*rnd()]})}
  // Steine: wenige Felsbrocken, viele kleine Steine, gehäuft am Bach
  for(let i=0;i<70;i++){let x,y;if(i<25){const P0=F.pts[Math.floor(rnd()*F.pts.length)],v=P0.clone().sub(F.c);x=v.dot(B[0])+(rnd()-.5)*.0007;y=v.dot(B[1])+(rnd()-.5)*.0007}else[x,y]=disc(R0);
    const P=place(x,y,1);if(!P)continue;const big=i%9===0;rk.push({d:P.d,e:P.s.e,m:[rnd()*6.283,(big?.0014:.00045)*(.6+.7*rnd()),.45+.4*rnd(),rnd()]})}
  // Blumen in Flecken
  for(let pch=0;pch<48;pch++){const [cx,cy]=disc(R0),col=Math.floor(rnd()*4),n=40+Math.floor(rnd()*60);
    for(let i=0;i<n;i++){const P=place(cx+(rnd()-.5)*.0011,cy+(rnd()-.5)*.0011,3);if(!P)continue;fl.push({d:P.d,e:P.s.e,m:[rnd()*6.283,G_H*(.7+.5*rnd()),col+.5,rnd()]})}}
  startProps={trees,occ:[...trees.map(o=>o.d),...rk.map(o=>o.d),...fl.map(o=>o.d)],
    // Hindernisse für Siedler: Steine (Radius = Größe), Baumstämme und Büsche
    obst:[...rk.filter(o=>o.m[1]>.0003).map(o=>({d:o.d,r:o.m[1]*.95+.00012})),...trees.filter(o=>o.k<=1).map(o=>({d:o.d,r:.00016})),...trees.filter(o=>o.k===7).map(o=>({d:o.d,r:o.m[1]*.35}))]};
  const mk=(list,geo,mat,lift)=>{const P=[],M=[];for(const o of list){const q=o.d.clone().multiplyScalar(scaleOf(Math.max(0,o.e))+lift);P.push(q.x,q.y,q.z);M.push(...o.m)}
    geo.setAttribute('iPos',new THREE.InstancedBufferAttribute(new Float32Array(P),3));geo.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(M),4));geo.instanceCount=list.length;
    const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;planet.add(m);return m};
  const rg=new THREE.InstancedBufferGeometry().copy(rockGeo());rocks=mk(rk,rg,rockMat,-.00003);flowers=mk(fl,flowerGeo(),flowerMat,-.000004);
}
const PROP_VS=`attribute vec3 iPos;attribute vec4 iP;uniform float time;varying vec3 vN,vUp,vW,vD;varying vec4 vI;varying float vY;
    void main(){vec3 up=normalize(iPos);vD=up;vec3 t0=normalize(cross(abs(up.y)>.98?vec3(1,0,0):vec3(0,1,0),up)),t1=cross(up,t0);
      float c=cos(iP.x),s=sin(iP.x);vec3 bx=t0*c+t1*s,bz=t0*s-t1*c;PROP_BODY // rechtshändige Basis, sonst zeigen die Dreiecke nach innen
      vUp=up;vI=iP;vW=(modelMatrix*vec4(p,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`;
const rockVS=PROP_VS.replace('PROP_BODY','vY=position.y;vec3 p=iPos+(bx*position.x+bz*position.z)*iP.y+up*position.y*iP.y*iP.z;vN=normalize(bx*normal.x+bz*normal.z+up*normal.y/max(iP.z,.2));');
const flowerVS=PROP_VS.replace('PROP_BODY','vY=position.y;float w=sin(time*1.6+dot(iPos,vec3(9000.,7000.,8000.)))*.12*position.y;vec3 p=iPos+(bx*position.x+bz*position.z)*iP.y*.35+up*position.y*iP.y+t0*w*iP.y;vN=up;');
const rockMat=new THREE.ShaderMaterial({uniforms:{sunL:tMatS.uniforms.sunL,time:tMatS.uniforms.time,...SHU},vertexShader:rockVS,
  fragmentShader:`uniform vec3 sunL;varying vec3 vN,vUp,vW,vD;varying vec4 vI;varying float vY;
    ${NOISE_GLSL}
    ${SH_GLSL}
    void main(){if(exploredAt(vD)<.45)discard;vec3 N=normalize(vN);float n=vnoise(vW*90000.0)*.5+.5;
      vec3 b=mix(vec3(.42,.41,.39),vec3(.58,.56,.52),vI.w)*(.8+.3*n);b=mix(b,vec3(.40,.44,.28),smoothstep(.55,.9,dot(N,vUp))*smoothstep(.4,.8,n)*.6); // Flechten oben
      float dif=max(dot(N,sunL),0.0)*shadowAt(vW,N*2.0),sky=dot(N,vUp)*.5+.5;
      gl_FragColor=vec4(b*(mix(vec3(.20,.19,.17),vec3(.42,.47,.56),sky)+dif*vec3(1.0,.95,.85)*.95),1.0);}`});
const flowerMat=new THREE.ShaderMaterial({uniforms:{sunL:tMatS.uniforms.sunL,time:tMatS.uniforms.time,...SHU},vertexShader:flowerVS,side:THREE.DoubleSide,
  fragmentShader:`uniform vec3 sunL;varying vec3 vN,vUp,vW,vD;varying vec4 vI;varying float vY;
    ${SH_GLSL}
    void main(){if(exploredAt(vD)<.45)discard;float k=floor(vI.z);
      vec3 head=k<.5?vec3(.95,.82,.20):k<1.5?vec3(.95,.95,.92):k<2.5?vec3(.62,.42,.85):vec3(.85,.25,.22);
      vec3 eye=k<.5?vec3(.75,.45,.10):k<1.5?vec3(.95,.80,.15):vec3(.95,.85,.30);vec3 b=mix(mix(vec3(.20,.36,.12),head,step(.83,vY)),eye,step(.885,vY));float dif=max(dot(vUp,sunL),0.0)*shadowAt(vW,vUp*2.0);
      gl_FragColor=vec4(b*(.45+.8*dif),1.0);}`});
function rockGeo(){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*Math.sin(x*4.1+y*2.7)*Math.cos(z*3.3-y*1.9)+.06*Math.sin(x*9.0-z*7.0);p.setXYZ(i,x*k,Math.max(-.25,y*k),z*k)}
  g.computeVertexNormals();return g}
function flowerGeo(){ // Stängel (Kreuzprofil), zwei Blätter, fünf Blütenblätter, gewölbte Mitte
  const P=[],tri=(a,b,c)=>P.push(...a,...b,...c);
  tri([-.04,0,0],[.04,0,0],[0,.82,0]);tri([0,0,-.04],[0,0,.04],[0,.82,0]);
  for(const s of [1,-1]){const y=.25+(s>0?0:.12);tri([0,y,0],[s*.32,y+.12,.1],[s*.5,y+.32,0]);tri([0,y,0],[s*.5,y+.32,0],[s*.28,y+.2,-.1])}
  for(let k=0;k<5;k++){const a=k*1.2566,c=Math.cos(a),sn=Math.sin(a),pc=Math.cos(a+1.5708),ps=Math.sin(a+1.5708);
    const B=[c*.08,.86,sn*.08],L=[c*.3+pc*.2,.88,sn*.3+ps*.2],R=[c*.3-pc*.2,.88,sn*.3-ps*.2],T=[c*.6,.84,sn*.6];tri(B,L,T);tri(B,T,R)}
  for(let k=0;k<5;k++){const a=k*1.2566,b=a+1.2566;tri([Math.cos(a)*.12,.89,Math.sin(a)*.12],[Math.cos(b)*.12,.89,Math.sin(b)*.12],[0,.97,0])}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((v,i)=>i%3===1?1:0),3));return g}
// ---------- Fauna im Startgebiet: Hirschherde, Kaninchen, Enten auf dem Tümpel, Vogelschwarm ----------
const animMat=new THREE.ShaderMaterial({uniforms:{...SHU},
  vertexShader:`attribute vec3 color;varying vec3 vC,vNw,vW;void main(){vC=color;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vNw=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vC,vNw,vW;
    ${SH_GLSL}
    void main(){vec3 N=normalize(vNw),up=normalize(vW);float dif=max(dot(N,shSun),0.0)*shadowAt(vW,up*2.0),sky=dot(N,up)*.5+.5;
      gl_FragColor=vec4(vC*(mix(vec3(.22,.20,.18),vec3(.44,.48,.56),sky)+dif*vec3(1.0,.95,.85)*.95),1.0);}`});
function partsGeo(parts){ // [w,h,d, x,y,z, farbe, (rotX)] -> Ellipsoide zu einer Geometrie mit Vertexfarben
  const P=[],N=[],C=[],c=new THREE.Color();
  for(const [w,h,d,x,y,z,col,rx] of parts){const g=new THREE.IcosahedronGeometry(.5,1);g.scale(w,h,d);g.computeVertexNormals();if(rx)g.rotateX(rx);g.translate(x,y,z);c.set(col);
    P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b);g.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}
let fauna=null;const FA_UP=new THREE.Vector3(),FA_R=new THREE.Vector3(),FA_M=new THREE.Matrix4();
function makeFauna(){
  const F=startFx,B=F.B;let h=(seed*1103515245+startFace*12345)>>>0;const rnd=()=>(h=Math.imul(h^h>>>15,2246822507)>>>0,h/4294967296);
  const G=new THREE.Group();planet.add(G);const list=[];
  const deerBody=partsGeo([[.45,.5,1.25,0,.95,0,'#7a5236'],[.42,.3,.25,0,.98,-.6,'#e8e0d0'],[.2,.55,.22,0,1.32,.62,'#7a5236',-.5],[.22,.24,.42,0,1.62,.82,'#6e4a30'],[.06,.16,.1,.1,1.8,.72,'#5a3a24'],[.06,.16,.1,-.1,1.8,.72,'#5a3a24'],[.08,.08,.08,0,1.6,1.05,'#1c1410']]);
  const antler=partsGeo([[.04,.35,.04,.12,1.95,.75,'#d8cbb0',.3],[.04,.35,.04,-.12,1.95,.75,'#d8cbb0',.3],[.2,.04,.04,0,2.05,.8,'#d8cbb0']]);
  const leg=partsGeo([[.1,.75,.1,0,-.375,0,'#5e3e28'],[.11,.1,.13,0,-.75,.02,'#2a1e16']]);
  const rabbit=partsGeo([[.28,.28,.42,0,.2,0,'#8a7a66'],[.2,.2,.22,0,.38,.24,'#8a7a66'],[.05,.26,.08,.05,.6,.2,'#8a7a66'],[.05,.26,.08,-.05,.6,.2,'#8a7a66'],[.12,.12,.08,0,.24,-.24,'#f2efe8']]);
  const duck=partsGeo([[.32,.22,.55,0,.08,0,'#e9e6de'],[.18,.2,.2,0,.3,.24,'#2f6b3a'],[.1,.06,.14,0,.28,.4,'#e0a020'],[.1,.12,.2,0,.16,-.3,'#3a3a3a']]);
  const birdB=partsGeo([[.12,.1,.4,0,0,0,'#3a3a40'],[.08,.08,.1,0,.03,.24,'#3a3a40'],[.05,.03,.12,0,.02,.33,'#d0a030']]);
  const wing=partsGeo([[.5,.03,.2,.25,0,0,'#46464e']]);
  const mk=(geo,parent)=>{const m=new THREE.Mesh(geo,animMat);m.frustumCulled=false;(parent||G).add(m);return m};
  const dir=(x,y)=>offsetDir(F.c,B,x,y);
  const okPos=d=>d.distanceTo(F.pond)>F.pr*1.4;
  // Hirsche: Herde mit gemeinsamem Ziel, einzelne grasen oder gehen
  let hc=dir(-.004,.002);for(let k=0;k<40&&wetAt(hc,{});k++)hc=dir((rnd()-.5)*.016,(rnd()-.5)*.016);const herd={c:hc,t:0};const DS=.0005/1.6;
  for(let i=0;i<6;i++){const g=new THREE.Group();G.add(g);mk(deerBody,g);if(i===0)mk(antler,g);const legs=[];
    for(const [x,z] of [[.16,.45],[-.16,.45],[.16,-.42],[-.16,-.42]]){const p=new THREE.Group();p.position.set(x,.78,z);g.add(p);mk(leg,p);legs.push(p)}
    g.scale.setScalar(DS*(i===0?1.1:.85+.15*rnd()));
    let d0=null;for(let k=0;k<40&&!d0;k++){const c=herd.c.clone().add(new THREE.Vector3((rnd()-.5)*.002,(rnd()-.5)*.002,(rnd()-.5)*.002)).normalize();if(okPos(c)&&!wetAt(c,{}))d0=c}
    list.push({type:'deer',g,legs,d:d0||herd.c.clone(),h:B[0].clone(),tgt:null,st:'graze',tm:rnd()*4,ph:rnd()*6,sp:.00016})}
  // Kaninchen: kurze Sprünge in Busch- und Wiesennähe
  for(let i=0;i<7;i++){const g=new THREE.Group();G.add(g);mk(rabbit,g);g.scale.setScalar(.00048/.5*.55);
    let d0=null;for(let k=0;k<40&&!d0;k++){const a=rnd()*6.283,r=.002+.009*rnd(),c=dir(Math.cos(a)*r,Math.sin(a)*r);if(okPos(c)&&!wetAt(c,{}))d0=c}if(!d0)d0=dir(.002,0);list.push({type:'rabbit',g,d:d0,h:B[1].clone(),st:'sit',tm:rnd()*3,ph:0,hop:0})}
  // Enten auf dem Tümpel
  for(let i=0;i<3;i++){const g=new THREE.Group();G.add(g);mk(duck,g);g.scale.setScalar(.0002/.5);
    list.push({type:'duck',g,a:rnd()*6.283,r:.25+.35*rnd(),w:(rnd()<.5?-1:1)*(.08+.06*rnd()),ph:rnd()*6})}
  // Vogelschwarm: fliegt mit wechselnden Zielen (Schwarmregeln), gleitet, landet ab und zu auf der Wiese
  const flock={x:.001,y:.004,tx:.001,ty:.004,mode:'fly',tm:4};
  for(let i=0;i<9;i++){const g=new THREE.Group();G.add(g);mk(birdB,g);const w1=new THREE.Group(),w2=new THREE.Group();w1.position.x=.05;w2.position.x=-.05;w2.scale.x=-1;g.add(w1,w2);mk(wing,w1);mk(wing,w2);g.scale.setScalar(.00036/.6);
    const a=rnd()*6.283;list.push({type:'bird',g,wings:[w1,w2],x:.001+Math.cos(a)*.0015,y:.004+Math.sin(a)*.0015,vx:Math.cos(a+1.6)*.0008,vy:Math.sin(a+1.6)*.0008,alt:.0008,va:0,off:rnd()*6,glide:0,bank:0,pk:rnd()*6})}
  return {G,list,herd,flock};
}
function exploredJS(d){if(SHU.fogAll.value>.5)return true;if(settlers&&fmAt(d)>.5)return true;for(const v of visited)if(d.distanceTo(v.d)<v.r*.95)return true;return false}
function placeAnimal(o,d,h,lift){o._pf=faceOf(d,o._pf!=null?o._pf:nearFace(d));const s=sample(o._pf,d); // Fläche mitführen: auch weit weg vom Start die richtige Höhe
  const r=scaleOf(Math.max(0,s.e))+(lift||0);FA_UP.copy(d);
  h.addScaledVector(FA_UP,-h.dot(FA_UP)).normalize();FA_R.crossVectors(FA_UP,h);FA_M.makeBasis(FA_R,FA_UP,h);o.g.quaternion.setFromRotationMatrix(FA_M);o.g.position.copy(d).multiplyScalar(r);return s}
function stepOn(d,h,dist){d.addScaledVector(h,dist).normalize()}
function turnTo(o,tgt,k){const want=tgt.clone().sub(o.d);want.addScaledVector(o.d,-want.dot(o.d));if(want.lengthSq()<1e-14)return;want.normalize();o.h.lerp(want,k).normalize()}
function flockTick(dt){const fl=fauna.flock,F=startFx;fl.tm-=dt;const B=fauna.list.filter(o=>o.type==='bird');
  let cx=0,cy=0;for(const o of B){cx+=o.x;cy+=o.y}cx/=B.length;cy/=B.length;fl.x=cx;fl.y=cy;
  const dT=Math.hypot(fl.tx-cx,fl.ty-cy);
  if(fl.mode==='fly'&&(fl.tm<=0||dT<.0012)){ // neues Ziel: eher über erkundetem Gebiet, ab und zu Landeplatz auf der Wiese
    for(let k=0;k<12;k++){const a=Math.random()*6.283,r=.004+Math.random()*.014,x=Math.cos(a)*r,y=Math.sin(a)*r,d=offsetDir(F.c,F.B,x,y);if(!exploredJS(d)&&k<11)continue;
      fl.tx=x;fl.ty=y;break}
    fl.tm=10+Math.random()*12;if(Math.random()<.25){const d=offsetDir(F.c,F.B,fl.tx,fl.ty);if(walkable(d,faceOf(d,startFace),null,1)&&!(settlers&&(settlers.fire.distanceTo(d)<.005||settlers.list.some(q=>q.d.distanceTo(d)<.006))))fl.mode='land'}}
  else if(fl.mode==='land'&&B.every(o=>o.alt<.00002)){fl.mode='ground';fl.tm=6+Math.random()*8}
  else if(fl.mode==='ground'&&(fl.tm<=0||settlers&&settlers.list.some(q=>q.d.distanceTo(offsetDir(F.c,F.B,fl.tx,fl.ty))<.004))){fl.mode='fly';fl.tm=0} // aufscheuchen
  if(fl.mode==='land'&&settlers&&settlers.list.some(q=>q.d.distanceTo(offsetDir(F.c,F.B,fl.tx,fl.ty))<.005)){fl.mode='fly';fl.tm=0}}
function birdTick(o,dt,t){const fl=fauna.flock,F=startFx,B=fauna.list.filter(q=>q.type==='bird');let ax=0,ay=0;
  if(fl.mode!=='ground'||o.alt>.00002){
    // Schwarmregeln: Ziel ansteuern, zusammenhalten, Abstand halten, Richtung angleichen
    let dx=fl.tx-o.x,dy=fl.ty-o.y,dd=Math.hypot(dx,dy)+1e-9;const land=fl.mode!=='fly',tx=land?fl.tx+Math.cos(o.off)*.0005:fl.tx,ty=land?fl.ty+Math.sin(o.off)*.0005:fl.ty;dx=tx-o.x;dy=ty-o.y;dd=Math.hypot(dx,dy)+1e-9;
    ax+=dx/dd*.0006;ay+=dy/dd*.0006;ax+=(fl.x-o.x)*.12;ay+=(fl.y-o.y)*.12;let mvx=0,mvy=0;
    for(const q of B){if(q===o)continue;const sx=o.x-q.x,sy=o.y-q.y,r2=sx*sx+sy*sy;if(r2<.00045*.00045){ax+=sx/(r2+1e-10)*1.2e-10*1e3;ay+=sy/(r2+1e-10)*1.2e-10*1e3}mvx+=q.vx;mvy+=q.vy}
    ax+=(mvx/(B.length-1)-o.vx)*.8;ay+=(mvy/(B.length-1)-o.vy)*.8;
    const ovx=o.vx,ovy=o.vy;o.vx+=ax*dt;o.vy+=ay*dt;let sp=Math.hypot(o.vx,o.vy);
    const vmax=land?Math.max(.00015,Math.min(.0011,dd*.9)):.0011,vmin=land&&dd<.0008?0:.00055;if(sp>vmax){o.vx*=vmax/sp;o.vy*=vmax/sp}else if(sp<vmin&&sp>0){o.vx*=vmin/sp;o.vy*=vmin/sp}sp=Math.hypot(o.vx,o.vy);
    o.x+=o.vx*dt;o.y+=o.vy*dt;
    // Höhe: Reiseflug mit Wellen, beim Landen Sinkflug; Steigen = Flügelschlag, Sinken = Gleiten
    const want=land?(dd<.0025?.0009*Math.max(0,dd-.0004)/.0021:.0007):.0008+.00025*Math.sin(t*.25+o.off);const va=Math.max(-.0002,Math.min(.00025,(want-o.alt)*.8));o.va+=(va-o.va)*Math.min(1,dt*2);o.alt=Math.max(0,o.alt+o.va*dt);
    const turn=(ovx*o.vy-ovy*o.vx)/(sp*sp+1e-12)/Math.max(dt,1e-3);o.bank+=(Math.max(-.7,Math.min(.7,-turn*.8))-o.bank)*Math.min(1,dt*3);
    o.glide+=((o.va<-.00003||(Math.sin(t*.35+o.off*2)>.4&&o.va<.00005)?1:0)-o.glide)*Math.min(1,dt*2);
    const h=F.B[0].clone().multiplyScalar(o.vx).addScaledVector(F.B[1],o.vy);if(h.lengthSq()>1e-14)o.h=h.normalize();
    const d=offsetDir(F.c,F.B,o.x,o.y);o.d=d;placeAnimal(o,d,o.h||F.B[0].clone(),o.alt+.00004);o.g.rotateZ(o.bank);
    const flap=Math.sin(t*13+o.off*3)*(o.alt<.0002?.9:.7),gl=.12+.04*Math.sin(t*2+o.off);const wz=flap*(1-o.glide)+gl*o.glide;o.wings[0].rotation.z=wz;o.wings[1].rotation.z=-wz;o.wings[0].scale.x=o.wings[1].scale.x=1} // rechter Flügel gespiegelt
  else{ // am Boden: Flügel angelegt, trippeln und picken
    o.vx=o.vy=0;o.alt=0;o.pk+=dt;const d=offsetDir(F.c,F.B,o.x,o.y);o.d=d;if(Math.sin(o.pk*.7)>.95){o.x+=(o.h?0:0)+Math.cos(o.pk)*.000002;o.y+=Math.sin(o.pk)*.000002}
    placeAnimal(o,d,o.h||F.B[0].clone(),.00004);o.g.rotateX(Math.max(0,Math.sin(o.pk*3+o.off))*.5);o.wings[0].rotation.z=-.15;o.wings[1].rotation.z=.15;o.wings[0].scale.x=o.wings[1].scale.x=.35}
  o.g.visible=exploredJS(o.d)}
// Wasser für Tiere: Meer, Fluss, Bach, Tümpel
function wetAt(d,o){o.f=faceOf(d,o.f==null?startFace:o.f);const s=sample(o.f,d);return s.e<1||(s.ft>.05&&Math.abs(s.rvf)<.075)||d.distanceTo(startFx.pond)<startFx.pr*1.25}
// Schritt mit Wasserprüfung: schmales Wasser voraus -> Sprung (o.leap), sonst seitlich ausweichen
function moveAnimal(o,len,maxJump){if(o.leap)return;const ahead=o.d.clone().addScaledVector(o.h,Math.max(len,.00012)).normalize();
  if(wetAt(ahead,o)){for(let k=2;k*.0001<=maxJump;k++){const q=o.d.clone().addScaledVector(o.h,k*.0001).normalize();if(!wetAt(q,o)){const to=o.d.clone().addScaledVector(o.h,(k+1)*.0001).normalize();if(!wetAt(to,o)){o.leap={from:o.d.clone(),to,t:0,dur:.35+k*.04,H:Math.min(.0004,.00008+k*.00003)}}return}}
    for(const da of [.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6]){const h=o.h.clone().applyAxisAngle(o.d,da*(o.side||1));if(!wetAt(o.d.clone().addScaledVector(h,.00025).normalize(),o)){o.h.copy(h);break}}o.side=-(o.side||1);return}
  const nd=o.d.clone();stepOn(nd,o.h,len);if(!wetAt(nd,o))o.d.copy(nd)}
function leapTick(o,dt){const L=o.leap;L.t+=dt;const u=Math.min(1,L.t/L.dur);o.d.copy(L.from).lerp(L.to,u).normalize();const lift=4*L.H*u*(1-u);if(u>=1)o.leap=null;return {u,lift}}
function faunaTick(dt,t){
  if(!fauna){if(startProps&&startFx)fauna=makeFauna();else return}
  const a=dist-1,on=a<.085&&view==='biome';fauna.G.visible=on;if(!on)return;const F=startFx;
  // Bedrohungen: Siedler und Lagerfeuer. threat(d) liefert Abstand zur nächsten (Feuer zählt etwas schwächer) und Fluchtrichtung
  const TH=[];if(settlers){for(const q of settlers.list)TH.push([q.d,!q.hunt||q.hunt.loudT>t?1:q.hunt.ph==='pirsch'?.25:q.hunt.ph==='lauer'||q.hunt.ph==='versteck'?.15:1]);TH.push([settlers.fire,.75])}
  const threat=d=>{let m=9,away=null;for(const [p,k] of TH){const r=d.distanceTo(p)/k;if(r<m){m=r;away=d.clone().sub(p)}}if(away){away.addScaledVector(d,-away.dot(d));if(away.lengthSq()<1e-16)away.copy(F.B[0]);away.normalize()}return {r:m,away}};
  // Herdenziel: weiter wandern, Tümpel meiden, möglichst weit weg von Siedlern und Feuer
  const pickHerd=(from,away)=>{let best=null,bs=-1;for(let k=0;k<10;k++){let c;if(away&&k<6){const a=(Math.random()-.5)*1.4,h=away.clone().applyAxisAngle(from,a);c=from.clone().addScaledVector(h,.007+.004*Math.random()).normalize()}
      else c=offsetDir(F.c,F.B,(Math.random()-.5)*.03,(Math.random()-.5)*.03);if(c.distanceTo(F.pond)<F.pr*3||wetAt(c,{}))continue;const sc=Math.min(threat(c).r,.012)+(exploredJS(c)?.002:0);if(sc>bs){bs=sc;best=c}}return best};
  const H=fauna.herd;H.t-=dt;if(H.t<=0){H.t=12+Math.random()*10;const c=pickHerd(H.c,null);if(c)H.c=c}
  if(threat(H.c).r<.008){const T=threat(H.c);const c=pickHerd(H.c,T.away);if(c)H.c=c;H.t=15}
  flockTick(dt);
  for(const o of fauna.list){
    if(o.dead){if(!huntCarcassShow(o))o.g.visible=false;if(settlers)huntRespawn(o,settlers);continue}
    if((o.type==='deer'||o.type==='rabbit')&&!o.leap&&o.d&&wetAt(o.d,o)){for(let k=0;k<30;k++){const c=offsetDir(F.c,F.B,(Math.random()-.5)*.02,(Math.random()-.5)*.02);if(c.distanceTo(F.pond)>F.pr*1.4&&!wetAt(c,o)&&!exploredJS(c)||k===29&&!wetAt(c,o)){o.d.copy(c);break}}} /* Landtiere nie im Wasser */
    if(o.type==='deer'&&o.leap){const r=leapTick(o,dt),e=Math.sin(Math.PI*r.u);o.legs[0].rotation.x=o.legs[1].rotation.x=-1.0*e;o.legs[2].rotation.x=o.legs[3].rotation.x=.9*e;
      placeAnimal(o,o.d,o.h,r.lift);o.g.rotateX(-.35*Math.cos(Math.PI*r.u));o.g.children[0].rotation.x=-.1;o.g.visible=exploredJS(o.d);continue}
    if(o.type==='deer'){o.tm-=dt;const T=threat(o.d);
      // Flucht: Siedler näher als ~0,005 -> Galopp weg, Herde zieht mit; Aufmerksamkeit: Kopf hoch, langsam weg
      if(T.r<.005&&o.st!=='flee'){o.st='flee';o.tm=4+Math.random()*2;const c=pickHerd(o.d,T.away);if(c)H.c=c}
      if(o.st==='flee'){o.h.lerp(T.r<.009?T.away:H.c.clone().sub(o.d).normalize(),Math.min(1,dt*4)).normalize();moveAnimal(o,o.sp*5.5*dt,.0012);
        if(o.tm<=0&&T.r>.008){o.st='walk';o.tgt=H.c.clone();o.tm=4}}
      else if(o.st==='graze'){if(T.r<.008){o.st='walk';o.tm=3;o.tgt=o.d.clone().addScaledVector(T.away,.003).normalize()}
        else if(o.tm<=0||o.d.distanceTo(H.c)>.0035){o.st='walk';o.tm=3+Math.random()*4;o.tgt=H.c.clone().add(new THREE.Vector3((Math.random()-.5)*.003,(Math.random()-.5)*.003,(Math.random()-.5)*.003)).normalize()}}
      else{turnTo(o,o.tgt,Math.min(1,dt*2));moveAnimal(o,o.sp*(T.r<.008?1.6:1)*dt,.0012);
        if(o.tm<=0||o.d.distanceTo(o.tgt)<.0002){o.st='graze';o.tm=3+Math.random()*6}}
      const fl=o.st==='flee';o.ph+=dt*(fl?16:o.st==='walk'?9:0);
      if(fl){const g=Math.sin(o.ph)*.9;o.legs[0].rotation.x=o.legs[1].rotation.x=g;o.legs[2].rotation.x=o.legs[3].rotation.x=-g*.9} // Galopp: Vorder- und Hinterbeine paarweise
      else{const sw=o.st==='walk'?Math.sin(o.ph)*.5:0;o.legs[0].rotation.x=o.legs[3].rotation.x=sw;o.legs[1].rotation.x=o.legs[2].rotation.x=-sw}
      placeAnimal(o,o.d,o.h,fl?Math.max(0,Math.sin(o.ph))*.00012:0);if(fl)o.g.rotateX(-.12*Math.cos(o.ph));o.g.visible=exploredJS(o.d);
      // Kopf: grasen tief, wachsam hoch
      o.g.children[0].rotation.x=o.st==='graze'&&T.r>=.008?.12+.05*Math.sin(t*2+o.ph):T.r<.01?-.06:0}
    else if(o.type==='rabbit'&&o.leap){const r=leapTick(o,dt);placeAnimal(o,o.d,o.h,r.lift);o.g.rotateX(-.4*Math.cos(Math.PI*r.u));o.g.visible=exploredJS(o.d)}
    else if(o.type==='rabbit'){o.tm-=dt;const T=threat(o.d),scared=T.r<.0028;
      if(scared&&o.st!=='flee'){o.st='flee';o.tm=.22;o.hop=0;o.h.copy(T.away).applyAxisAngle(o.d,(Math.random()-.5)*.8);o.n=6+Math.floor(Math.random()*4)}
      if(o.st==='sit'&&o.tm<=0){o.st='hop';o.tm=.32;o.hop=0;const q=o.h.clone();q.applyAxisAngle(o.d,(Math.random()-.5)*2.5);o.h.copy(q)}
      let lift=0;if(o.st==='hop'||o.st==='flee'){const fl=o.st==='flee',dur=fl?.22:.32;o.hop+=dt/dur;if(o.d.distanceTo(F.c)>.03)o.h.copy(F.c.clone().sub(o.d).normalize());moveAnimal(o,(fl?.0055:.0018)*dt,.0007);lift=Math.sin(Math.min(1,o.hop)*Math.PI)*(fl?.00024:.00016);
        if(o.tm<=0){if(fl){o.hop=0;o.tm=dur;if(--o.n<=0||!scared&&o.n<3){o.st='sit';o.tm=2+Math.random()*3}else o.h.applyAxisAngle(o.d,(Math.random()-.5)*.9)}else{o.st=Math.random()<.6?'hop':'sit';o.tm=o.st==='hop'?.32:1+Math.random()*4;o.hop=0}}}
      placeAnimal(o,o.d,o.h,lift);o.g.visible=exploredJS(o.d)}
    else if(o.type==='duck'){ // weichen auf die vom Siedler abgewandte Seite des Tümpels aus
      let w=o.w,rt=o.r;const T=threat(F.pond);if(T.r<F.pr/1+.0035&&T.away){const ta=Math.atan2(T.away.dot(F.B[1]),T.away.dot(F.B[0])),da=Math.atan2(Math.sin(ta-o.a),Math.cos(ta-o.a));w=Math.sign(da)*Math.min(.9,Math.abs(da)*1.5);rt=.6}
      o.cw=(o.cw===undefined?o.w:o.cw)+(w-(o.cw===undefined?o.w:o.cw))*Math.min(1,dt*2);o.cr=(o.cr||o.r)+(rt-(o.cr||o.r))*Math.min(1,dt*.8);o.a+=o.cw*dt;
      const r=F.pr*o.cr,d=offsetDir(F.pond,F.B,Math.cos(o.a)*r,Math.sin(o.a)*r),sg=Math.sign(o.cw)||1,h=offsetDir(F.pond,F.B,Math.cos(o.a+.05*sg)*r,Math.sin(o.a+.05*sg)*r).sub(d).normalize();
      o.d=d;placeAnimal(o,d,h,-.00003+Math.sin(t*1.3+o.ph)*.000006);o.g.visible=exploredJS(d)}
    else if(o.type==='bird')birdTick(o,dt,t);
  }
  if(a>.04)for(const o of fauna.list)if(o.type!=='deer')o.g.visible=false; /* kleine Tiere nur nah, große länger */
}
