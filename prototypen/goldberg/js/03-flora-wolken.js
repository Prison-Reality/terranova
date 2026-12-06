// ---------- Gras: instanzierte Halme nur nah an der Kamera ----------
// Halme liegen auf einem festen Raster in der (ebenen) Facette -> beim Verschieben springt nichts.
const G_R=.014,G_S=.00011,G_MAX=56000,G_ALT=.026, // LOD großzügiger (06.12.): Gras bis 0,026 Höhe, Radius 0,014
 G_H=.00042;
let grass=null,gCenter=new THREE.Vector3(9,9,9),gTime=0;
const grassMat=new THREE.ShaderMaterial({
  uniforms:{grow:{value:1},time:{value:0},camp:{value:new THREE.Vector4(0,0,0,0)},sunL:tMatS.uniforms.sunL,camL:tMatS.uniforms.camL,cenL:{value:new THREE.Vector3()},R:{value:G_R},haze:tMatS.uniforms.haze,...SHU},
  vertexShader:`attribute vec3 iPos;attribute vec4 iP;uniform float time,R,grow;uniform vec3 cenL,camL;uniform vec4 camp;varying float vY,vDist;varying vec3 vUp,vW;varying vec4 vI;
    void main(){vec3 up=normalize(iPos);vUp=up;vec3 t0=normalize(cross(abs(up.y)>.98?vec3(1,0,0):vec3(0,1,0),up)),t1=cross(up,t0);
      float c=cos(iP.x),s=sin(iP.x);vec3 bx=t0*c+t1*s,bz=-t0*s+t1*c;
      float fade=1.0-smoothstep(R*.5,R,length(iPos-cenL));float h=iP.y*fade*grow,y=position.y;if(camp.w>0.0)h*=mix(.18,1.0,smoothstep(camp.w*.55,camp.w,distance(normalize(iPos),camp.xyz))); // Lagerplatz: Gras niedergetreten
      float w=sin(time*1.8+dot(iPos,vec3(9000.,7000.,8000.)))*.3+sin(time*.7+dot(iPos,vec3(2500.,-1800.,1200.)))*.45;
      vec3 p=iPos+bx*position.x*h*.11+up*y*h+(t0*.8+t1*.6)*w*y*y*h*.55+bz*y*y*h*.22;
      vY=y;vUp=up;vI=iP;vDist=length(camL-p);vW=(modelMatrix*vec4(iPos,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
  fragmentShader:`uniform vec3 sunL,haze;varying float vY,vDist;varying vec3 vUp,vW;varying vec4 vI;
    ${SH_GLSL}
    void main(){if(exploredAt(vUp)<.45)discard;vec3 base=mix(vec3(.16,.30,.09),vec3(.42,.58,.20),vY);
      vec3 dry=mix(vec3(.38,.34,.18),vec3(.74,.66,.40),vY);base=mix(base,dry,vI.z)*(.85+.3*vI.w);
      float dif=max(dot(vUp,sunL),0.0)*shadowAt(vW,normalize(vW)*2.0);vec3 col=base*(.42+.85*dif);
      col=mix(col,haze,(1.0-exp(-vDist*3.2))*.55);gl_FragColor=vec4(col,1.0);}`,
  side:THREE.DoubleSide
});
function bladeGeo(){ // 3 Segmente, spitz zulaufend
  const P=[-.5,0,0,.5,0,0,-.4,.35,0,.4,.35,0,-.25,.7,0,.25,.7,0,0,1,0],I=[0,1,2,1,3,2,2,3,4,3,5,4,4,5,6];
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);return g;
}
function buildGrass(C){
  const t0=performance.now(),pos=[],prm=[],e=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Vector3(),d=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
  // Facetten im Umkreis
  const near=faces.filter(f=>f.center.distanceTo(C)<G_R+kR);
  for(const f of near){
    if(f.water)continue;
    e.crossVectors(Math.abs(f.center.y)>.98?X:Y,f.center).normalize();n.crossVectors(f.center,e);
    // C auf die Facettenebene projizieren
    const cp=C.clone().multiplyScalar(1/C.dot(f.center)),cu=cp.clone().sub(f.center).dot(e),cv=cp.clone().sub(f.center).dot(n);
    const i0=Math.floor((cu-G_R)/G_S),i1=Math.ceil((cu+G_R)/G_S),j0=Math.floor((cv-G_R)/G_S),j1=Math.ceil((cv+G_R)/G_S);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      let hsh=Math.imul(i*73856093^j*19349663^f.id*83492791,2654435761)>>>0;const rnd=()=>(hsh=Math.imul(hsh^hsh>>>15,2246822507)>>>0,hsh/4294967296);
      const u=(i+rnd())*G_S,v=(j+rnd())*G_S;if((u-cu)**2+(v-cv)**2>G_R*G_R)continue;
      q.copy(f.center).addScaledVector(e,u).addScaledVector(n,v);d.copy(q).normalize();
      let own=true;const df=d.dot(f.center);for(const k of f.neighbors)if(d.dot(faces[k].center)>df){own=false;break}if(!own)continue;
      const s=sample(f.id,d),gw=s.gw,sw=s.sw,kb=Math.min(1,Math.max(0,(s.e-25)/50))*(s.t>-6?1:0);
      if(s.ft>.2&&Math.abs(s.rvf)<.075)continue;
      const kbs=Math.min(1,Math.max(0,(s.e-2)/10)),reed=s.sm*kbs*(s.pf>.36?0:s.pf>.2?1:.35);
      const p=(gw+sw)*kb+reed;if(p<=0||rnd()>p)continue;
      const dryness=reed>0?.35:sw/(gw+sw);q.multiplyScalar(scaleOf(s.e)-.000015);
      pos.push(q.x,q.y,q.z);prm.push(rnd()*6.283,reed>0?G_H*(1.5+.9*rnd()):G_H*(.55+.6*rnd())*(1-.4*dryness)*(1+.9*s.sv/(gw+sw)),dryness,rnd());
      if(pos.length/3>=G_MAX)break;
    }
  }
  if(grass){planet.remove(grass);grass.geometry.dispose()}
  const g=bladeGeo();g.setAttribute('iPos',new THREE.InstancedBufferAttribute(new Float32Array(pos),3));g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(prm),4));
  g.instanceCount=pos.length/3;grass=new THREE.Mesh(g,grassMat);grass.frustumCulled=false;planet.add(grass);
  gCenter.copy(C);grassInfo={blades:pos.length/3,ms:Math.round(performance.now()-t0)};
}
let grassInfo={blades:0,ms:0};
function grassTick(dt){
  const on=terrainOn&&coarse&&(dist-1)<G_ALT&&view==='biome';
  if(!on){if(grass)grass.visible=false;return}
  if(gCenter.angleTo(gDir)>G_R*.3)buildGrass(gDir.clone());
  grass.visible=true;gTime+=dt;grassMat.uniforms.grow.value=Math.min(1,Math.max(0,(G_ALT-(dist-1))/(G_ALT*.4)));grassMat.uniforms.time.value=gTime;grassMat.uniforms.cenL.value.copy(gDir).multiplyScalar(gS);
}

// ---------- Bäume: instanziert nur nah an der Kamera, weiter weg übernimmt das Kronendach im Terrain-Shader ----------
const T_R=.024,T_S=.00042,T_ALT=.05,T_H=.0011,T_MAX=20000; // Bäume bis 0,05 Höhe, Radius 0,024; Detailbäume bleiben im alten Nahbereich (T_HI)
let trees=[],tCenter=new THREE.Vector3(9,9,9),treeInfo={n:0,ms:0};
const treeMat=new THREE.ShaderMaterial({
  uniforms:{grow:{value:1},time:{value:0},sunL:tMatS.uniforms.sunL,camL:tMatS.uniforms.camL,cenL:{value:new THREE.Vector3()},R:{value:T_R},haze:tMatS.uniforms.haze,...SHU},
  vertexShader:`attribute vec3 iPos;attribute vec4 iP;attribute float part;uniform float time,R,grow;uniform vec3 cenL,camL;varying vec3 vNw,vUp,vL,vW,vD;varying float vDist,vPart,vY,vSn;varying vec4 vI;
    void main(){vD=normalize(iPos);vL=position+fract(iP.z)*10.0;vec3 up=normalize(iPos);vec3 t0=normalize(cross(abs(up.y)>.98?vec3(1,0,0):vec3(0,1,0),up)),t1=cross(up,t0);
      float c=cos(iP.x),s=sin(iP.x);vec3 bx=t0*c+t1*s,bz=t0*s-t1*c; // rechtshändig, sonst Kronen innen nach außen
      float fade=1.0-smoothstep(R*.55,R*.95,length(iPos-cenL));float h=iP.y*fade*grow;
      float w=sin(time*.9+dot(iPos,vec3(3000.,2000.,2500.)))*.025*position.y*position.y;
      vec3 p=iPos+(bx*position.x+bz*position.z)*h*abs(iP.w)+up*position.y*h+t0*w*h;vSn=step(iP.w,0.0);
      vNw=normalize(bx*normal.x+bz*normal.z+up*normal.y);vUp=up;vPart=part;vY=position.y;vI=iP;vDist=length(camL-p);vW=(modelMatrix*vec4(p,1.0)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
  fragmentShader:`uniform vec3 sunL,haze;varying vec3 vNw,vUp,vL,vW,vD;varying float vDist,vPart,vY,vSn;varying vec4 vI;
    ${NOISE_GLSL}
    ${SH_GLSL}
    void main(){if(exploredAt(vD)<.45)discard;float k=floor(vI.z),v=fract(fract(vI.z)*13.7),ln=vnoise(vL*22.0)*.6+vnoise(vL*55.0)*.4;
      vec3 leaf=k<.5?mix(vec3(.22,.34,.12),vec3(.38,.47,.17),v):k<1.5?mix(vec3(.10,.20,.11),vec3(.16,.27,.15),v):k<2.5?(v>.965?vec3(.72,.64,.20):mix(mix(vec3(.17,.36,.10),vec3(.42,.56,.16),v),vec3(.30,.42,.10),step(.7,v)*.5)):k<3.5?mix(vec3(.24,.38,.12),vec3(.36,.48,.16),v):k<4.5?mix(vec3(.28,.33,.13),vec3(.40,.43,.18),v):k<5.5?mix(vec3(.08,.16,.11),vec3(.13,.22,.15),v):k<6.5?mix(vec3(.12,.27,.13),vec3(.22,.38,.15),v):mix(vec3(.19,.32,.11),vec3(.33,.45,.15),v);
      vec3 base=mix(vec3(.25,.19,.13),leaf*(.75+.35*vY)*(.86+.3*ln),vPart);
      vec3 N=normalize(vNw);float dif=max(dot(N,sunL),0.0)*mix(.35,1.0,shadowAt(vW,shSun*7.0)),sky=dot(N,vUp)*.5+.5;
      base=mix(base,vec3(.86,.89,.94),vSn*vPart*smoothstep(.5,.85,dot(N,vUp)+ln*.35)*.8);
      float ao=mix(.55,1.0,smoothstep(.2,1.0,vY));
      vec3 col=base*(mix(vec3(.20,.19,.17),vec3(.40,.45,.54),sky)*ao+dif*vec3(1.0,.95,.85)*.9);
      col=mix(col,haze,(1.0-exp(-vDist*3.2))*.55);gl_FragColor=vec4(col,1.0);}`
});
function treeGeo(kind){const conifer=kind===1; // Stamm (Sechseck-Prisma) + Krone (Laub: unregelmäßige Kugel, Nadel: zwei Kegel)
  const P=[],N=[],A=[],I=[];
  const add=(g,part,c)=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const o=P.length/3,p=g.attributes.position.array,n=g.attributes.normal.array,r=new THREE.Vector3(),m=new THREE.Vector3();
    for(let i=0;i<p.length;i+=3){m.set(n[i],n[i+1],n[i+2]);if(c){r.set(p[i]-c[0],p[i+1]-c[1],p[i+2]-c[2]).normalize();m.lerp(r,.75).normalize()}
      P.push(p[i],p[i+1],p[i+2]);N.push(m.x,m.y,m.z);A.push(part);I.push(o+i/3)}g.dispose()};
  if(kind===6){ // Mangrove: Stelzwurzeln aus dem Wasser, kurzer Stamm, dichte runde Krone
    for(let a=0;a<7;a++){const an=a*.9,b=new THREE.CylinderGeometry(.008,.012,.26,4,1,true);b.translate(0,.13,0);b.rotateZ(.55);b.rotateY(an);b.translate(Math.cos(an)*.16,0,-Math.sin(an)*.16);add(b,0)}
    const tr=new THREE.CylinderGeometry(.025,.035,.25,5,1,true);tr.translate(0,.3,0);add(tr,0);
    for(const [x,y,z,r] of [[0,.55,0,.3],[.17,.5,.1,.2],[-.15,.52,-.08,.21],[.05,.62,-.14,.18]]){const c=new THREE.IcosahedronGeometry(r,1);c.scale(1,.65,1);c.translate(x,y,z);add(c,1,[x,y-.05,z])}
  }else if(kind===7){ // Busch (fern): drei Ballen
    for(const [x,y,z,r] of [[0,.42,0,.3],[.22,.28,.08,.22],[-.2,.3,-.1,.22]]){const c=new THREE.IcosahedronGeometry(r,1);c.scale(1,.75,1);c.translate(x,y,z);add(c,1,[x,y-.1,z])}
  }else if(kind===5){ // Fichte (Taiga): schlank, vier gestufte Kegel
    const tr=new THREE.CylinderGeometry(.02,.035,.25,5,1,true);tr.translate(0,.12,0);add(tr,0);
    for(const [r,h,y] of [[.17,.36,.32],[.14,.32,.5],[.105,.28,.67],[.07,.24,.83]]){const c=new THREE.ConeGeometry(r,h,7,1);c.translate(0,y,0);add(c,1,[0,y-h*.6,0])}
  }else if(kind===4){ // Schirmakazie: dünner Stamm, gegabelt, flache breite Krone
    const tr=new THREE.CylinderGeometry(.018,.03,.4,5,1,true);tr.translate(0,.2,0);add(tr,0);
    for(const [ax,az] of [[.1,.04],[-.08,-.06]]){const b=new THREE.CylinderGeometry(.01,.016,.24,4,1,true);b.translate(0,.12,0);b.rotateZ(-ax*3.2);b.rotateX(az*3.2);b.translate(0,.36,0);add(b,0)}
    for(const [x,y,z,r] of [[0,.6,0,.36],[.2,.57,.08,.22],[-.18,.58,-.1,.22]]){const c=new THREE.IcosahedronGeometry(r,1);c.scale(1,.17,1);c.translate(x,y,z);add(c,1,[x,y-.12,z])}
  }else if(kind===2){ // tropischer Laubbaum: hoher Stamm, breite flache Krone aus mehreren Ballen
    const tr=new THREE.CylinderGeometry(.03,.055,.62,6,1,true);tr.translate(0,.31,0);add(tr,0);
    for(const [x,y,z,r] of [[0,.7,0,.27],[.2,.64,.05,.19],[-.17,.65,.1,.2],[.04,.66,-.2,.19],[-.08,.76,-.06,.16]]){const c=new THREE.IcosahedronGeometry(r,1);c.scale(1,.55,1);c.translate(x,y,z);add(c,1,[x,y-.05,z])}
  }else if(kind===3){ // Palme: schlanker gebogener Stamm, hängende Wedel
    const tr=new THREE.CylinderGeometry(.018,.03,.7,5,6,true),q=tr.attributes.position.array;for(let i=0;i<q.length;i+=3){const t=q[i+1]/.7+.5;q[i]+=.12*t*t;q[i+1]+=.35}add(tr,0);
    const P2=[],tip=[.12,.7,0];for(let a=0;a<8;a++){const an=a*.785+.3,ca=Math.cos(an),sa=Math.sin(an),px=-sa*.05,pz=ca*.05;
      const pts=[[0,0],[.16,.05],[.32,-.04],[.42,-.16]];for(let k=0;k<3;k++){const [r0,h0]=pts[k],[r1,h1]=pts[k+1],w0=k===0?.02:1,w1=k===2?.2:1;
        const A=[tip[0]+ca*r0-px*w0,tip[1]+h0,tip[2]+sa*r0-pz*w0],B=[tip[0]+ca*r0+px*w0,tip[1]+h0,tip[2]+sa*r0+pz*w0],C=[tip[0]+ca*r1-px*w1,tip[1]+h1,tip[2]+sa*r1-pz*w1],D=[tip[0]+ca*r1+px*w1,tip[1]+h1,tip[2]+sa*r1+pz*w1];
        P2.push(...A,...B,...C,...B,...D,...C)}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));add(fg,1,[.12,.5,0]);
  }else{
  const tr=new THREE.CylinderGeometry(.035,.05,conifer?.3:.42,6,1,true);tr.translate(0,conifer?.15:.21,0);add(tr,0);
  if(conifer){const a=new THREE.ConeGeometry(.2,.62,7,1);a.translate(0,.48,0);add(a,1,[0,.3,0]);const b=new THREE.ConeGeometry(.14,.42,7,1);b.translate(0,.8,0);add(b,1,[0,.65,0])}
  else{const c=new THREE.IcosahedronGeometry(.3,1),q=c.attributes.position.array;
    for(let i=0;i<q.length;i+=3){const k=1+.16*Math.sin(q[i]*17+q[i+1]*11)*Math.cos(q[i+2]*13+q[i]*5);q[i]*=k;q[i+1]*=k*.9;q[i+2]*=k}
    c.translate(0,.66,0);add(c,1,[0,.66,0]);
    const d=new THREE.IcosahedronGeometry(.19,1);d.translate(.12,.5,.08);add(d,1,[.12,.5,.08])}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('part',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);return g;
}
// Detailgeometrie für Bäume nahe der Kamera (Radius T_HI um die Kameramitte); weiter weg die einfache Variante
const T_HI=.0072,TG={};
function treeGeoHi(kind){
  const P=[],N=[],A=[],I=[];let hs=(kind*7919+13)>>>0;const r=()=>(hs=Math.imul(hs^hs>>>15,2246822507)>>>0,hs/4294967296);
  const add=(g,part,c,keep)=>{g=g.index?g.toNonIndexed():g;if(!keep)g.computeVertexNormals();const o=P.length/3,p=g.attributes.position.array,n=g.attributes.normal.array,rv=new THREE.Vector3(),m=new THREE.Vector3();
    for(let i=0;i<p.length;i+=3){m.set(n[i],n[i+1],n[i+2]);if(c){rv.set(p[i]-c[0],p[i+1]-c[1],p[i+2]-c[2]).normalize();m.lerp(rv,.7).normalize()}
      P.push(p[i],p[i+1],p[i+2]);N.push(m.x,m.y,m.z);A.push(part);I.push(o+i/3)}g.dispose()};
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // Ast/Stamm: sich verjüngender Zylinder entlang einer quadratischen Bézierkurve, glatte Normalen, optional Ringe (Palme)
  const limb=(p0,p1,p2,r0,r1,sides,segs,rings)=>{const g=new THREE.CylinderGeometry(1,1,1,sides,segs,true),q=g.attributes.position.array,nn=g.attributes.normal.array;
    const B=new THREE.Vector3(),T=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3();
    for(let i=0;i<q.length;i+=3){const t=q[i+1]+.5,x=q[i],z=q[i+2],a=1-t;
      B.set(0,0,0).addScaledVector(p0,a*a).addScaledVector(p1,2*a*t).addScaledVector(p2,t*t);
      T.copy(p1).sub(p0).multiplyScalar(2*a).addScaledVector(p2.clone().sub(p1),2*t).normalize();
      u.crossVectors(T,Math.abs(T.y)>.9?V(1,0,0):V(0,1,0)).normalize();w.crossVectors(T,u);
      let rad=r0+(r1-r0)*t;if(rings)rad*=1+.18*Math.max(0,Math.sin(t*rings*6.283));
      if(t<.12&&r0>.04)rad*=1+.6*(1-t/.12)*(1-t/.12)*(.6+.4*Math.cos(Math.atan2(z,x)*5)); // Wurzelanlauf
      const nx=u.x*x+w.x*z,ny=u.y*x+w.y*z,nz=u.z*x+w.z*z;q[i]=B.x+nx*rad;q[i+1]=B.y+ny*rad;q[i+2]=B.z+nz*rad;nn[i]=nx;nn[i+1]=ny;nn[i+2]=nz}
    add(g,0,null,true)};
  // Laubballen: Ikosaeder mit Rauschverformung (Beulen und Löcher), gestaucht
  const clump=(x,y,z,R,sy,det)=>{const g=new THREE.IcosahedronGeometry(R,det),q=g.attributes.position.array,ph=r()*6.283,f=r()*4+9;
    for(let i=0;i<q.length;i+=3){const a=q[i]/R,b=q[i+1]/R,c=q[i+2]/R,k=1+.2*Math.sin(a*f*.6+b*7+ph)*Math.cos(c*f*.7-a*5+ph)+.09*Math.sin(a*f*1.9-c*13+b*11);
      q[i]*=k;q[i+1]*=k*sy;q[i+2]*=k}
    g.translate(x,y,z);add(g,1,[x,y-R*sy*.35,z])};
  // Nadelstufe: Kegel mit gezackter, hängender Unterkante (Astspitzen)
  const tier=(y,R,H,n)=>{const g=new THREE.ConeGeometry(R,H,n*2,3,true),q=g.attributes.position.array,ph=r()*6.283;
    for(let i=0;i<q.length;i+=3){const rr=Math.hypot(q[i],q[i+2])/R,an=Math.atan2(q[i+2],q[i]),sp=Math.pow(.5+.5*Math.cos(an*n+ph),2);
      const k=1+.38*sp*rr*rr-.1*rr*(1-sp);q[i]*=k;q[i+2]*=k;q[i+1]-=H*.22*sp*rr*rr}
    g.translate(0,y,0);add(g,1,[0,y-H*.5,0])};
  if(kind===0){ // Laubbaum: geschwungener Stamm mit Wurzelanlauf, Hauptäste, viele Ballen
    limb(V(0,0,0),V(.02,.24,-.01),V(.04,.48,.02),.055,.03,8,7);
    const cr=[[.05,.72,.02,.25,2]];
    for(let b=0;b<5;b++){const an=b*1.2566+r()*.5,L=.2+r()*.08,y0=.3+b*.04,ex=Math.cos(an)*L,ez=-Math.sin(an)*L;
      limb(V(.03,y0,0),V(.03+ex*.5,y0+.12,ez*.5),V(.03+ex,y0+.2+r()*.06,ez),.022,.008,5,3);cr.push([.03+ex*1.05,y0+.26,ez*1.05,.15+r()*.05,1])}
    cr.push([-.05,.6,-.1,.17,1],[.12,.6,.1,.16,1]);
    for(const [x,y,z,R,d] of cr)clump(x,y,z,R,.8,d);
  }else if(kind===1){ // Kiefer/Tanne: gerader Stamm, sechs gezackte Stufen
    limb(V(0,0,0),V(0,.3,0),V(.01,.6,0),.04,.02,7,4);
    for(let k=0;k<6;k++){const t=k/5;tier(.3+t*.58,.22-t*.15,.3-t*.08,7)}
  }else if(kind===5){ // Fichte: schlank, acht hängende Stufen
    limb(V(0,0,0),V(0,.3,0),V(0,.55,0),.032,.016,6,4);
    for(let k=0;k<8;k++){const t=k/7;tier(.22+t*.68,.17-t*.12,.22-t*.06,6)}
  }else if(kind===2){ // tropischer Riese: Brettwurzeln, hoher Stamm, Äste oben, flache Ballen
    limb(V(0,0,0),V(.01,.3,0),V(0,.6,.01),.07,.035,9,8);
    for(let b=0;b<6;b++){const an=b*1.047+r()*.4,L=.2+r()*.08,ex=Math.cos(an)*L,ez=-Math.sin(an)*L;
      limb(V(0,.55,0),V(ex*.5,.62,ez*.5),V(ex,.68+r()*.05,ez),.022,.01,5,3);clump(ex,.74,ez,.17+r()*.04,.5,1)}
    clump(0,.78,0,.24,.5,2);clump(.08,.86,-.05,.15,.55,1);
  }else if(kind===3){ // Palme: gebogener, geringelter Stamm, gefiederte Wedel, Kokosnüsse
    limb(V(0,0,0),V(.02,.4,0),V(.12,.7,0),.032,.02,7,12,9);
    const tip=V(.12,.7,0),P2=[];
    for(let a=0;a<11;a++){const an=a*.571+.2+r()*.2,ca=Math.cos(an),sa=-Math.sin(an),up=a%2?.06:.12,len=.42+r()*.08;
      const pt=t=>V(tip.x+ca*len*t,tip.y+up*t*2-(up+.1)*t*t*1.4+.02,tip.z+sa*len*t);
      for(let k=0;k<7;k++){const t0=k/7,t1=(k+1)/7,A=pt(t0),Bq=pt(t1),wl=.15*Math.sin(Math.PI*Math.min(1,t1*1.05)),px=-sa*wl,pz=ca*wl,dr=-.05*wl/.15;
        // Fiederblättchen links/rechts, leicht hängend
        const L1=[Bq.x+px,Bq.y+dr,Bq.z+pz],R1=[Bq.x-px,Bq.y+dr,Bq.z-pz];P2.push(A.x,A.y,A.z, Bq.x,Bq.y,Bq.z, ...L1, A.x,A.y,A.z, ...L1, Bq.x,Bq.y,Bq.z, A.x,A.y,A.z, ...R1, Bq.x,Bq.y,Bq.z, A.x,A.y,A.z, Bq.x,Bq.y,Bq.z, ...R1)}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));add(fg,1,[.12,.5,0]);
    for(let c=0;c<4;c++){const an=c*1.57+.4,n=new THREE.IcosahedronGeometry(.025,0);n.translate(.12+Math.cos(an)*.035,.665,Math.sin(an)*.035);add(n,0)}
  }else if(kind===4){ // Schirmakazie: Stamm gabelt sich in drei Leitäste, flache Schirmkrone aus Lagen
    limb(V(0,0,0),V(.01,.18,0),V(0,.32,0),.03,.022,7,4);
    for(let b=0;b<3;b++){const an=b*2.094+r()*.3,ex=Math.cos(an)*.22,ez=-Math.sin(an)*.22;limb(V(0,.3,0),V(ex*.3,.45,ez*.3),V(ex,.56,ez),.018,.009,5,4);clump(ex,.6,ez,.2,.2,1)}
    clump(0,.63,0,.34,.16,2);clump(.05,.68,.03,.22,.18,1);
  }else if(kind===6){ // Mangrove: gebogene Stelzwurzeln, kurzer Stamm, dichte Krone
    for(let a=0;a<9;a++){const an=a*.698+r()*.3,ca=Math.cos(an),sa=-Math.sin(an),R=.17+r()*.06;limb(V(ca*R,-.02,sa*R),V(ca*R*.8,.3,sa*R*.8),V(0,.3,0),.012,.016,4,4)}
    limb(V(0,.28,0),V(0,.4,0),V(.02,.5,0),.035,.025,6,3);
    for(const [x,y,z,R] of [[0,.58,0,.28],[.17,.52,.1,.19],[-.15,.54,-.08,.2],[.05,.64,-.14,.17],[-.06,.62,.15,.16]])clump(x,y,z,R,.65,R>.25?2:1);
  }else{ // Busch: mehrere bodennahe Ballen um ein paar Zweige
    for(let b=0;b<5;b++){const an=b*1.257+r()*.5,ex=Math.cos(an)*.25,ez=-Math.sin(an)*.25;limb(V(0,0,0),V(ex*.4,.2,ez*.4),V(ex,.35,ez),.02,.008,4,2)}
    clump(0,.5,0,.3,.75,2);for(let b=0;b<6;b++){const an=b*1.047+r()*.4,d=.25+r()*.1;clump(Math.cos(an)*d,.3+r()*.12,-Math.sin(an)*d,.2+r()*.06,.7,1)}
  }
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('part',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);return g;
}
function treeTemplate(j){if(!TG[j])TG[j]=j<8?treeGeo(j):treeGeoHi(j-8);return new THREE.InstancedBufferGeometry().copy(TG[j])}
function buildTrees(C){
  const t0=performance.now(),L=Array.from({length:16},()=>[]),M=Array.from({length:16},()=>[]),e=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Vector3(),d=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
  const near=faces.filter(f=>f.center.distanceTo(C)<T_R+kR);let cnt=0;
  const put=(k,q,m)=>{const j=k+(q.distanceTo(C)<T_HI?8:0);L[j].push(q.x,q.y,q.z);M[j].push(...m)};
  for(const f of near){
    if(f.water&&!f.neighbors.some(j=>faces[j].biome==='mangrove'))continue;
    e.crossVectors(Math.abs(f.center.y)>.98?X:Y,f.center).normalize();n.crossVectors(f.center,e);
    const cp=C.clone().multiplyScalar(1/C.dot(f.center)),cu=cp.clone().sub(f.center).dot(e),cv=cp.clone().sub(f.center).dot(n);
    const i0=Math.floor((cu-T_R)/T_S),i1=Math.ceil((cu+T_R)/T_S),j0=Math.floor((cv-T_R)/T_S),j1=Math.ceil((cv+T_R)/T_S);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      let hsh=Math.imul(i*19349663^j*83492791^f.id*73856093,2654435761)>>>0;const rnd=()=>(hsh=Math.imul(hsh^hsh>>>15,2246822507)>>>0,hsh/4294967296);
      const u=(i+.15+.7*rnd())*T_S,v=(j+.15+.7*rnd())*T_S;if((u-cu)**2+(v-cv)**2>T_R*T_R)continue;
      q.copy(f.center).addScaledVector(e,u).addScaledVector(n,v);d.copy(q).normalize();
      let own=true;const df=d.dot(f.center);for(const k of f.neighbors)if(d.dot(faces[k].center)>df){own=false;break}if(!own)continue;
      const s=sample(f.id,d);if(s.ft>.05&&Math.abs(s.rvf)<.1)continue; // keine Bäume im Flussbett
      if(s.ma>.3&&s.e>-4&&rnd()<s.ma*.85){q.multiplyScalar(scaleOf(Math.max(0,s.e))-.00002);put(6,q,[rnd()*6.283,T_H*(.55+.3*rnd()),6+rnd()*.99,.9+.4*rnd()]);if(++cnt>=T_MAX)break;continue}
      const fo=s.fw*Math.min(1,Math.max(0,(s.e-6)/20)),p=Math.min(1,Math.max(0,(fo-.25)/.4));
      const r0=rnd(),r1=rnd(),r2=rnd(),r3=rnd();let con=-1;
      if(p>0&&r0<=p*(.92+.08*s.rn))con=r3<s.rn?(r1<.68?2:3):r3<s.rn+s.tg?(r1<.9?5:1):(r1>=.65?1:0);
      else if(s.sm>0&&s.pf<.3&&r0<s.sm*.035)con=0;
      else if(s.ft>.3&&Math.abs(s.rvf)>.085&&Math.abs(s.rvf)<.16&&r0<s.ft*.55)con=0;
      else if(s.sv>0&&r0<s.sv*Math.min(1,Math.max(0,(s.e-25)/50))*.05*(1+nD(d,2,300)))con=4;
      if(con<0)continue;q.multiplyScalar(scaleOf(s.e)-.00002);
      const hm=con===1?1.1:con===2?(r2>.85?1.9:1.3):con===3?1.55:con===4?.85:con===5?1.35:1;
      put(con,q,[rnd()*6.283,T_H*(.7+.55*rnd())*hm,con+r2*.99,con===2?(.9+.5*rnd()):con===4?(1.2+.5*rnd()):con===5?(.75+.25*rnd())*(s.t<-1-rnd()*5?-1:1):(.8+.4*rnd())]);
      if(++cnt>=T_MAX)break;
    }
  }
  if(startProps)for(const o of startProps.trees)if(o.d.distanceTo(C)<T_R){const q=o.d.clone().multiplyScalar(scaleOf(o.e)-.00002);put(o.k,q,o.m)}
  for(const t of trees){planet.remove(t);t.geometry.dispose()}trees=[];
  for(let k=0;k<16;k++){if(!L[k].length)continue;const g=treeTemplate(k);g.setAttribute('iPos',new THREE.InstancedBufferAttribute(new Float32Array(L[k]),3));g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(M[k]),4));
    g.instanceCount=L[k].length/3;const m=new THREE.Mesh(g,treeMat);m.frustumCulled=false;planet.add(m);trees.push(m)}
  tCenter.copy(C);treeInfo={n:cnt,ms:Math.round(performance.now()-t0)};
}
function treeTick(t){
  if(!startProps&&coarse){ensureProps();if(startProps)tCenter.set(9,9,9)} // Bäume neu bauen, damit die Startgebiet-Bäume dabei sind
  if(rocks){const a=dist-1;rocks.visible=a<.07&&view==='biome';flowers.visible=a<G_ALT&&view==='biome'}
  const on=terrainOn&&coarse&&(dist-1)<T_ALT&&view==='biome';
  const gr=on?Math.min(1,Math.max(0,(T_ALT-(dist-1))/(T_ALT*.35))):0;tMatS.uniforms.tGrow.value=gr;
  if(!on){for(const m of trees)m.visible=false;return}
  if(tCenter.angleTo(gDir)>T_R*.3)buildTrees(gDir.clone());
  for(const m of trees)m.visible=true;treeMat.uniforms.grow.value=gr;treeMat.uniforms.time.value=t;
  treeMat.uniforms.cenL.value.copy(tCenter).multiplyScalar(gS);tMatS.uniforms.tCen.value.copy(tCenter).multiplyScalar(gS);
}
// ---------- Wolken: Bedeckung aus dem Klima (Breitengürtel × Feuchte), Muster zieht mit dem Wind ----------
const CL_R=1.03;let clouds=null;
const cloudMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{sunL:tMatS.uniforms.sunL,time:tMatS.uniforms.time,alt:{value:1}},
  vertexShader:`attribute float cover;varying float vC;varying vec3 vP,vWn,vV;
    void main(){vC=cover;vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.0);vWn=normalize(w.xyz);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 sunL;uniform float time,alt;varying float vC;varying vec3 vP,vWn,vV;
    ${NOISE_GLSL}
    vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
    float smpC(vec3 p,float a){vec3 q=rotY(p,a);q+=vec3(fbm3(q*3.0),fbm3(q*3.0+5.2),fbm3(q*3.0+9.7))*.12;
      return fbm3(q*5.0)*.55+fbm3(q*16.0)*.3+vnoise(q*55.0)*.1+vnoise(q*140.0)*.05;}
    // Zonalwind: Passat (Ost) in den Tropen, Westwind in mittleren Breiten, polarer Ostwind.
    // Jede Zone dreht das Muster als Ganzes; an den Zonengrenzen werden die Muster überblendet statt geschert (keine Ringe)
    float cl(vec3 p,float t){float la=abs(p.y),k=t*.004;
      float wm=smoothstep(.38,.55,la)*(1.0-smoothstep(.82,.95,la)),wp=smoothstep(.82,.95,la),wt=1.0-wm-wp;float n=0.0;
      if(wt>.001)n+=wt*smpC(p,-.6*k);if(wm>.001)n+=wm*smpC(p+vec3(1.3,0.0,2.1),1.0*k);if(wp>.001)n+=wp*smpC(p+vec3(2.7,0.0,.4),-.25*k);
      return n;}
    void main(){float P=120.0,t0=mod(time,P),w=abs(t0/P*2.0-1.0); // zwei Phasen überblenden, damit die Scherung nicht endlos streift
      float n=mix(cl(vP,t0),cl(vP+vec3(3.1,0.0,1.7),mod(time+P*.5,P)),w);
      float th=mix(.55,-.45,vC);float a=smoothstep(th,th+.3,n)*.93;
      float l=dot(vP,sunL);vec3 c=mix(vec3(.30,.33,.40),vec3(1.0,.99,.97),smoothstep(-.15,.45,l));c*=.9+.1*smoothstep(th,th+.6,n);
      float lim=1.0-max(dot(vWn,vV),0.0);a=min(1.0,a*(1.0+lim*.6));
      gl_FragColor=vec4(c,a*smoothstep(.3,.75,alt)*smoothstep(-.35,.05,l+.2));}`});
function buildClouds(){
  if(clouds){planet.remove(clouds);clouds.geometry.dispose()}
  const fcv=faces.map(f=>{const a=Math.abs(f.lat);
    const zone=a<10?.8:a<20?.45:a<35?.12:a<42?.4:a<65?.85:a<75?.55:.4; // ITCZ, Passat, Subtropenhoch, Sturmgürtel, polar
    const m=f.water?.7:f.moist,bi=f.biome==='rain'?.25:f.biome==='desert'?-.3:0;
    return Math.max(0,Math.min(1,zone*(.35+.75*m)+bi))});
  const g=new THREE.SphereGeometry(CL_R,160,100),P=g.attributes.position,cv=new Float32Array(P.count),v=new THREE.Vector3();
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();let best=-2,bi=0;for(const f of faces){const d=f.center.dot(v);if(d>best){best=d;bi=f.id}}
    let s=fcv[bi]*2,ws=2;for(const j of faces[bi].neighbors){const w=Math.max(0,faces[j].center.dot(v)-best+.004)/.004;s+=fcv[j]*w;ws+=w}cv[i]=s/ws}
  g.setAttribute('cover',new THREE.BufferAttribute(cv,1));clouds=new THREE.Mesh(g,cloudMat);clouds.renderOrder=1;planet.add(clouds);
}
