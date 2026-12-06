// ---------- three.js ----------
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.01,100);
let HOME=4.2,dist=HOME,distTarget=HOME;
scene.add(new THREE.HemisphereLight(0xeef2ff,0x3a4566,.8));
const sun=new THREE.DirectionalLight(0xfff3df,.55);sun.position.copy(new THREE.Vector3(-.62,.55,.56).multiplyScalar(5));scene.add(sun);
const planet=new THREE.Group();scene.add(planet);
// Atmosphärensaum: additive Fresnel-Hülle, sonnenseitig hell, blendet nah an der Oberfläche aus
const atmo=new THREE.Mesh(new THREE.SphereGeometry(1.035,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{sun:{value:new THREE.Vector3(-.62,.55,.56).normalize()},alt:{value:1}},
  vertexShader:`varying vec3 vN,vV;void main(){vec4 w=modelMatrix*vec4(position,1.0);vN=normalize(w.xyz);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 sun;uniform float alt;varying vec3 vN,vV;void main(){float f=1.0-max(dot(vN,vV),0.0);float rim=pow(f,2.6);
    float lit=smoothstep(-.35,.45,dot(vN,sun));vec3 c=mix(vec3(.30,.52,.95),vec3(.55,.75,1.0),pow(f,6.0))*rim*(.15+1.1*lit);
    gl_FragColor=vec4(c*smoothstep(.12,.5,alt),1.0);}`}));
atmo.renderOrder=2;scene.add(atmo);
{ // Sterne
  const r=rng(99),p=[];for(let i=0;i<1500;i++){const v=new THREE.Vector3(r()*2-1,r()*2-1,r()*2-1).normalize().multiplyScalar(30+r()*20);p.push(v.x,v.y,v.z)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xaab4d0,size:.08})));
}
let arrows=null,faces=[],mesh=null,lines=null,triFace=[],faceTris=[],selected=-1,view='biome';
const tmpC=new THREE.Color(),C=h=>new THREE.Color(h);
function ramp(stops,x){x=Math.max(0,Math.min(1,x));for(let i=1;i<stops.length;i++)if(x<=stops[i][0]){const [a,ca]=stops[i-1],[b,cb]=stops[i];return tmpC.copy(C(ca)).lerp(C(cb),(x-a)/(b-a))}return tmpC.set(stops[stops.length-1][1])}
const RAMPS={
  elev:f=>f.water?ramp([[0,'#0d2a55'],[1,'#4a8cc9']],1+f.elev/5000):ramp([[0,'#3d7a3a'],[.25,'#a7b35a'],[.55,'#9c7b52'],[.8,'#8a8580'],[1,'#ffffff']],f.elev/MAX_M),
  temp:f=>ramp([[0,'#2b3a8c'],[.35,'#6aa6d6'],[.55,'#e9e3c4'],[.75,'#ef9a4a'],[1,'#b5232b']],(f.temp+30)/62),
  plates:f=>{tmpC.setHSL(f.plateInfo.hue/360,f.plateInfo.cont?.45:.35,f.plateInfo.cont?.55:.38);
    if(f.bnd){const k=f.bnd.conv;tmpC.set(k>.25?'#e2413b':k<-.25?'#38d0e0':'#b48cff')}return tmpC},
  moist:f=>ramp([[0,'#c9a25b'],[.4,'#e6dfb8'],[.7,'#6fb3a0'],[1,'#1d5f8a']],f.moist)
};
const LEG={
  elev:[['#0d2a55','Tiefsee'],['#4a8cc9','Flachwasser'],['#3d7a3a','Tiefland'],['#9c7b52','Bergland'],['#ffffff','> 5000 m']],
  temp:[['#2b3a8c','−30 °C'],['#6aa6d6','−8 °C'],['#e9e3c4','+4 °C'],['#ef9a4a','+17 °C'],['#b5232b','+32 °C']],
  plates:[['#c98a5a','<b class="ab">K</b> Kontinentalplatte'],['#3d6a8a','<b class="ab">O</b> Ozeanische Platte'],['#e2413b','<b class="ab">▲</b> konvergent'],['#38d0e0','<b class="ab">▼</b> divergent'],['#b48cff','<b class="ab">≈</b> Transform']],
  moist:[['#c9a25b','trocken'],['#e6dfb8','halbtrocken'],['#6fb3a0','feucht'],['#1d5f8a','nass']]
};
function faceColor(f){
  if(view==='biome')tmpC.set(BIOMES[f.biome].c);else RAMPS[view](f);
  if(showPent&&f.corners.length===5)tmpC.set('#e0457b');
  if(f.id===selected)tmpC.lerp(C('#ffe27a'),.5);
  return tmpC;
}
const radiusOf=f=>1+(f.water?0:EXAG*f.elev/MAX_M);
function build(regen){
  if(regen!==false){faces=buildGoldberg(N)}
  generateWorld(faces,seed);selected=-1;
  if(mesh){planet.remove(mesh,lines);mesh.geometry.dispose();lines.geometry.dispose()}
  const pos=[],lp=[],side=[];triFace=[];faceTris=[];
  const push=(f,a,b,c,isSide)=>{pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);triFace.push(f.id);side.push(isSide)};
  for(const f of faces){
    const r=radiusOf(f),top=f.corners.map(c=>c.clone().multiplyScalar(r)),bot=f.corners.map(c=>c.clone().multiplyScalar(.985)),ctr=f.center.clone().multiplyScalar(r),k=top.length;
    faceTris[f.id]=[triFace.length];
    for(let i=0;i<k;i++){const j=(i+1)%k;push(f,ctr,top[i],top[j],0);lp.push(top[i].x,top[i].y,top[i].z,top[j].x,top[j].y,top[j].z)}
    if(r>1.0005)for(let i=0;i<k;i++){const j=(i+1)%k;push(f,top[i],bot[i],bot[j],1);push(f,top[i],bot[j],top[j],1)}
    faceTris[f.id].push(triFace.length);
  }
  mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,transparent:true}));
  mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3));
  mesh.geometry.computeVertexNormals();mesh.userData.side=side;
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
  lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x0b1020,transparent:true,opacity:.35}));
  planet.add(mesh,lines);
  // Bewegungspfeile der Platten (nur in der Plattenansicht)
  if(arrows){planet.remove(arrows);arrows.geometry.dispose()}
  const ap=[],st=Math.sqrt(4*Math.PI/faces.length);
  faces.forEach(f=>{if(f.id%3)return;const p=f.plateInfo,v=new THREE.Vector3().crossVectors(p.axis,f.center).multiplyScalar(p.speed);
    if(v.length()<.05)return;const a=f.center.clone().multiplyScalar(radiusOf(f)+.002),d=v.normalize().multiplyScalar(st*.8),b=a.clone().add(d);
    const side=new THREE.Vector3().crossVectors(f.center,d).multiplyScalar(.35),h1=b.clone().sub(d.clone().multiplyScalar(.4)).add(side),h2=b.clone().sub(d.clone().multiplyScalar(.4)).sub(side);
    ap.push(a.x,a.y,a.z,b.x,b.y,b.z,b.x,b.y,b.z,h1.x,h1.y,h1.z,b.x,b.y,b.z,h2.x,h2.y,h2.z)});
  const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.Float32BufferAttribute(ap,3));
  arrows=new THREE.LineSegments(ag,new THREE.LineBasicMaterial({color:0xffffff}));arrows.visible=view==='plates';planet.add(arrows);
  recolor();showInfo();renderLegend();faceLand();if(typeof buildLabels==='function')buildLabels();if(typeof buildClouds==='function')buildClouds();if(typeof fogInit==='function')fogInit();
  if(typeof clearTerrain==='function'){clearTerrain();terrainDirty=true;if(terrainOn)buildTerrain()}
}
function faceLand(){ // größte Landmasse zur Kamera drehen (Annahme: Startansicht soll Land zeigen)
  const v=new THREE.Vector3();faces.forEach(f=>{if(!f.water)v.add(f.center)});
  if(v.lengthSq()<1e-6)return;v.normalize();
  planet.quaternion.setFromUnitVectors(v,new THREE.Vector3(0,.34,.94).normalize());
}
function recolor(){
  const a=mesh.geometry.attributes.color,side=mesh.userData.side;
  for(const f of faces){const c=faceColor(f),[s,e]=faceTris[f.id];
    for(let t=s;t<e;t++){const m=side[t]?.72:1;for(let v=0;v<3;v++)a.setXYZ(t*3+v,c.r*m,c.g*m,c.b*m)}}
  a.needsUpdate=true;
}
function renderLegend(){
  const el=document.getElementById('legend');
  if(view==='biome'){const cnt={};faces.forEach(f=>cnt[f.biome]=(cnt[f.biome]||0)+1);
    el.innerHTML=Object.entries(BIOMES).map(([k,b])=>`<span class="${cnt[k]?'':'off'}"><i class="sw" style="background:${b.c}"></i><b class="ab">${ABBR[k]}</b> ${b.n}${cnt[k]?` <small>${cnt[k]}</small>`:''}</span>`).join('');}
  else el.innerHTML=`<span style="grid-column:1/-1"><b>${{elev:'Zahl = Höhe in km (− = Tiefe)',temp:'Zahl = Temperatur in °C',moist:'Zahl = Feuchte in %',plates:'Text = Typ + Plattennummer + Grenze'}[view]}</b></span>`+LEG[view].map(([c,n])=>`<span><i class="sw" style="background:${c}"></i>${n}</span>`).join('');
}
const fmt=x=>Math.round(x).toLocaleString('de-DE');
function showInfo(){
  if(selected<0){const land=faces.filter(f=>!f.water).length;
    info.innerHTML=`<b>GP(${N},0) · ${faces.length} Facetten</b><div class="m">${Math.round(land/faces.length*100)} % Land, ${faces.plates.length} Platten, ${new Set(faces.map(f=>f.biome)).size} von 20 Biomen. Ziehen verschiebt, Pinch/Mausrad zoomt, zwei Finger drehen die Ansicht (Maus: Q/E oder Rechtsklick ziehen), Tippen wählt.</div>`;return}
  const f=faces[selected],b=BIOMES[f.biome];
  info.innerHTML=`<b><i class="sw" style="background:${b.c}"></i>${b.n}</b> <span class="m">#${f.id} · ${f.corners.length===5?'Fünfeck':'Sechseck'}</span>
  <div class="kv"><span>${f.water?'Tiefe':'Höhe'}</span><b>${fmt(Math.abs(f.elev))} m</b><span>Temperatur</span><b>${f.temp.toFixed(1).replace('.',',')} °C</b><span>Feuchte</span><b>${f.water?'–':Math.round(f.moist*100)+' %'}</b><span>Breite</span><b>${Math.abs(f.lat).toFixed(0)}° ${f.lat>=0?'N':'S'}</b><span>Platte</span><b>#${f.plate} ${f.plateInfo.cont?'kontinental':'ozeanisch'}</b>${f.bnd?`<span>Grenze</span><b>${f.bnd.kind}</b>`:''}</div>`;
}

// ---------- Terrain-Shader: Detail pro Pixel statt pro Eckpunkt ----------
// Rezept je Biom: (1) Mikro-Relief per Rauschen als Bump, (2) Farbvariation in mehreren Maßstäben,
// (3) Hangneigung -> Erde/Fels, (4) schräges Licht + Himmelslicht, (5) Dunst mit Entfernung.
const SUN_W=new THREE.Vector3(-.62,.55,.56).normalize();
const NOISE_GLSL=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z)*2.0-1.0;}
float fbm3(vec3 p){return .55*vnoise(p)+.3*vnoise(p*2.03+7.1)+.15*vnoise(p*4.11+3.3);}
`;
// ---------- Schatten: Sonnen-Shadowmap um den sichtbaren Ausschnitt (nur Nahansicht) ----------
const SH_N=2048,SH_ALT=.3;
const SHU={shMap:{value:null},shMat:{value:new THREE.Matrix4()},shOn:{value:0},shTx:{value:1/SH_N},shB:{value:.002},shO:{value:.0001},shSun:{value:SUN_W},fogP:{value:Array.from({length:64},()=>new THREE.Vector4(0,0,0,0))},fogN:{value:0},fogAll:{value:0},fogTex:{value:null},fogC:{value:new THREE.Vector3()},fogU:{value:new THREE.Vector3(1,0,0)},fogV:{value:new THREE.Vector3(0,1,0)},fogS:{value:0}};
const SH_GLSL=`#include <packing>
    uniform sampler2D shMap;uniform mat4 shMat;uniform float shOn,shTx,shB,shO;uniform vec3 shSun;
    float shadowAt(vec3 w,vec3 n){if(shOn<=0.0)return 1.0;vec4 c=shMat*vec4(w+n*shO,1.0);vec3 p=c.xyz*.5+.5;
      float e=min(min(p.x,1.0-p.x),min(p.y,1.0-p.y));if(e<=0.0||p.z>=1.0)return 1.0;float s=0.0;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(p.z-shB,unpackRGBAToDepth(texture2D(shMap,p.xy+vec2(float(i),float(j))*shTx)));
      return mix(1.0,s/9.0,shOn*smoothstep(0.0,.08,e));}
    // Fog of War: aufgedeckt nur im Radius um besuchte Orte (xyz = Richtung, w = Radius), unabhängig von Facetten
    uniform vec4 fogP[64];uniform float fogN,fogAll,fogS;uniform sampler2D fogTex;uniform vec3 fogC,fogU,fogV;
    float exploredAt(vec3 d){if(fogAll>.5)return 1.0;float e=0.0;
      for(int i=0;i<64;i++){if(float(i)>=fogN)break;vec4 p=fogP[i];e=max(e,1.0-smoothstep(p.w*.7,p.w*1.15,length(d-p.xyz)));}
      if(fogS>0.0&&dot(d,fogC)>.8){vec3 q=d-fogC;vec2 uv=vec2(dot(q,fogU),dot(q,fogV))/(2.0*fogS)+.5;if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0)e=max(e,texture2D(fogTex,uv).r);} // Wege der Siedler
      return e;}`;
const tMatS=new THREE.ShaderMaterial({
  uniforms:{sunL:{value:new THREE.Vector3()},camL:{value:new THREE.Vector3()},haze:{value:new THREE.Color('#9fb6d0')},time:{value:0},tCen:{value:new THREE.Vector3(9,9,9)},tR:{value:.016},tGrow:{value:0},...SHU},
  vertexShader:`attribute vec3 color;attribute vec4 bio;attribute vec4 clim;attribute vec4 fty;attribute vec4 ex;attribute vec4 ex2;attribute vec4 ex3;varying vec3 vP,vN,vC;varying vec4 vB;varying float vT,vTu,vE,vFo;varying vec4 vFt,vX,vX2,vX3;varying vec3 vW,vNW;
    void main(){vW=(modelMatrix*vec4(position,1.0)).xyz;vNW=mat3(modelMatrix)*normal;vFt=fty;vX=ex;vX2=ex2;vX3=ex3;vT=clim.x;vTu=clim.y;vE=clim.z;vFo=clim.w;vP=position;vN=normal;vC=color;vB=bio;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`precision highp float;uniform vec3 sunL,camL,haze;uniform float time,tR,tGrow;uniform vec3 tCen;varying vec3 vP,vN,vC;varying vec4 vB;varying float vT,vTu,vE,vFo;varying vec4 vFt,vX,vX2,vX3;varying vec3 vW,vNW;
    ${NOISE_GLSL}
    ${SH_GLSL}
    float duneP(float ph){float s=fract(ph/6.2831853);float x=s<.78?s/.78:(1.0-s)/.22;return x*x*(3.0-2.0*x);}
    float relief(vec3 p){return fbm3(p*900.0)*.65+fbm3(p*3600.0)*.3+vnoise(p*11000.0)*.05;}
    // Frostmusterboden: Abstand zur Zellgrenze (Voronoi F2-F1)
    vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
    float vor(vec3 x){vec3 i=floor(x),f=fract(x);float d1=8.0,d2=8.0;
      for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(float(a),float(b),float(c));vec3 r=g+h3(i+g)*.85-f;float d=dot(r,r);
        if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
      return sqrt(d2)-sqrt(d1);}
    vec2 vor2(vec3 x){vec3 i=floor(x),f=fract(x);float d1=8.0,id=0.0;
      for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(float(a),float(b),float(c));vec3 o=h3(i+g);vec3 r=g+o*.8-f;float d=dot(r,r);
        if(d<d1){d1=d;id=o.x;}}
      return vec2(sqrt(d1),id);}
    void main(){
      vec3 N=normalize(vN),up=normalize(vP);float dist=length(camL-vP);vec3 V=normalize(camL-vP);
      float near=1.0-smoothstep(.03,.25,dist); // Detail nur in der Nähe rechnen
      float slope=1.0-dot(N,up);
      // Uferlinie pro Pixel verwackeln, damit sie nicht den Dreieckskanten folgt
      float eP=vE+(fbm3(vP*18000.0)*5.0+vnoise(vP*55000.0)*1.5)*(1.0-smoothstep(.02,.12,dist))*(1.0-smoothstep(60.0,120.0,abs(vE)));
      float fwE=max(fwidth(eP),.01);float land=smoothstep(-fwE,fwE,eP),depth=max(0.0,-eP);
      float mats=clamp(vB.x+vB.y+vB.z+vB.w+vTu+smoothstep(.25,.65,vFo),0.0,1.0);
      float fp=length(fwidth(vP)); // Pixelgröße in Weltmaß, gegen Flimmern
      float farD=1.0-smoothstep(.2,.5,dist),du=0.0;
      float m1=fbm3(vP*260.0),m2=fbm3(vP*1300.0),m3=vnoise(vP*7000.0);
      // Frostpolygone (Tundra): Zellen ~1/9000, Rinnen dazwischen
      float poly=0.0;if(vTu>.01&&near>0.0){float aaP=1.0-smoothstep(.15,.4,fp*9000.0);poly=(1.0-smoothstep(.0,.16,vor(vP*9000.0)+vnoise(vP*40000.0)*.04))*aaP;}
      // Strand: wenige Meter über dem Meer, Breite schwankt
      // Wald: Kronendach als Ersatz (Impostor) für ferne Bäume; nah stehen instanzierte Bäume, dort Waldboden
      float fo=smoothstep(.25,.65,vFo)*land,tIn=tGrow*(1.0-smoothstep(tR*.55,tR*.95,length(vP-tCen)));
      float cano=fo*(1.0-tIn);vec2 cr=vec2(1.0,0.0);float aaC=1.0-smoothstep(.2,.45,fp*2600.0);
      float rf=vFt.y,tg=vFt.x;if(cano>0.0)cr=vor2(vP*mix(mix(2600.0,1900.0,rf),3800.0,tg)+fbm3(vP*900.0)*.6);
      float tcone=max(0.0,1.0-cr.x/.42),tsw=smoothstep(.5,-6.0,vT+m2*3.0);
      // Gletscher: Firn mit Windgangeln (Sastrugi), Spalten quer zur Fließrichtung an steilen Stellen
      // Sumpf/Moor: Tümpel aus Feld vX.y (pro Pixel verwackelt), dazwischen Moos, Torf, Torfmoos, Bulten
      float smw=smoothstep(.2,.6,vX.x)*land;float pool=smw*smoothstep(.33,.38,vX.y+vnoise(vP*2500.0)*.06+(vnoise(vP*9000.0)*.04+vnoise(vP*26000.0)*.015)*near);
      float gw=smoothstep(.2,.6,vFt.w)*land,cvs=0.0,sas=0.0;
      if(gw>0.0){float aaS=1.0-smoothstep(.15,.4,fp*9000.0);sas=vnoise(vec3(vP.x*9000.0,vP.y*1500.0,vP.z*9000.0)+fbm3(vP*700.0)*2.0)*aaS;
        float aaV=1.0-smoothstep(.12,.35,fp*7000.0*.159);
        cvs=(1.0-smoothstep(.0,.12,abs(sin(dot(vP,vec3(.32,.81,.49))*7000.0+fbm3(vP*500.0)*9.0))))*smoothstep(.03,.09,slope+m2*.02)*smoothstep(-.1,.3,m1)*smoothstep(.05,.35,vnoise(vP*16000.0))*aaV;}
      // Mangroven: Kronendach reicht bis ins Flachwasser, dazwischen Priele und Schlick
      float maw=smoothstep(.2,.6,vX.z),mcov=0.0;vec2 mcr=vec2(1.0,0.0);float aaM=1.0-smoothstep(.2,.45,fp*3200.0);
      if(maw>0.0){float crk=1.0-smoothstep(.015,.045,abs(fbm3(vP*1100.0)+.35*fbm3(vP*3100.0)));
        mcr=vor2(vP*3200.0+fbm3(vP*900.0)*.5);
        mcov=maw*(1.0-crk)*smoothstep(-5.0,-2.0,eP)*smoothstep(.2,.55,fbm3(vP*600.0)+.75)*(1.0-tIn)*mix(1.0,1.0-smoothstep(.52,.66,mcr.x),aaM);}
      vec3 mcol=mix(vec3(.12,.27,.13),vec3(.22,.38,.15),fract(mcr.y*6.1))*mix(1.0,.55+.6*(1.0-mcr.x),aaM)*(.9+.15*m3);
      float bw=(1.0-smoothstep(12.0,45.0,eP+m2*14.0+m1*8.0))*land*(1.0-maw)*(1.0-smoothstep(.15,.5,vX2.y))*(1.0-smoothstep(.15,.5,vX2.w)); // kein Strand an Fjord und im Flusstal
      // Dünen (Shader): asymmetrisch, Kämme gewellt
      if(vB.z>.01&&farD>0.0){float wp=fbm3(vP*140.0)*9.0+fbm3(vP*600.0)*2.2;
        du=(duneP(dot(vP,vec3(.83,.18,.53))*1496.0+wp)*.8+duneP(dot(vP,vec3(-.3,.9,.3))*1047.0+wp*1.3)*.2)*(.6+.4*fbm3(vP*45.0));}
      if(land>0.0&&(near>0.0||du>0.0||cano>0.0||gw>0.0||smw>0.0||mcov>0.0)){
        float rip=0.0;if(vB.z>.01||bw>.01){float rp=dot(vP,vec3(.83,.18,.53))*52000.0+fbm3(vP*2600.0)*6.0;rip=(sin(rp)*.5+sin(rp*2.1+1.3)*.2)*(1.0-smoothstep(.12,.35,fp*52000.0*.159));}
        float aaN=1.0-smoothstep(.12,.35,fp*30000.0*.159);float sw=clamp(vB.z+bw*.6,0.0,1.0);
        float h=mix(relief(vP),rip*.35+vnoise(vP*30000.0)*.15*aaN,sw)*.00005*near*(.4+.6*mats)+vB.z*du*.00028*farD+vB.w*fbm3(vP*2400.0)*.00007*near
          +vTu*(vnoise(vP*16000.0)*aaN*.6-poly*.8)*.00002*near
          +cano*mix(1.0-cr.x*cr.x,tcone*1.3,tg)*aaC*.00012*(1.0+.6*rf*fract(cr.y*3.7))*farD+cano*vnoise(vP*11000.0)*.000015*near
          +gw*(sas*.35-cvs*1.2)*.00002*near+smw*(1.0-pool)*(vnoise(vP*14000.0)*.5+vnoise(vP*40000.0)*.3)*aaN*.000015*near+mcov*(1.0-mcr.x*mcr.x)*aaM*.0001*farD;
        vec3 dpx=dFdx(vP),dpy=dFdy(vP),R1=cross(dpy,N),R2=cross(N,dpx);float det=dot(dpx,R1);
        vec3 grad=sign(det)*(dFdx(h)*R1+dFdy(h)*R2);N=normalize(abs(det)*N-grad);}
      // (2) Grasland: sattes Grün, trockene Flecken, dunkle Senken, feines Rauschen
      vec3 gr=mix(vec3(.30,.47,.17),vec3(.47,.55,.22),smoothstep(-.25,.45,m1));
      gr=mix(gr,vec3(.20,.36,.12),smoothstep(.15,.55,m2)*.55);
      // Steppe: Olive bis Strohgelb
      vec3 st=mix(vec3(.55,.52,.31),vec3(.66,.60,.38),smoothstep(-.3,.4,m1));
      st=mix(st,vec3(.44,.45,.26),smoothstep(.1,.5,m2)*.5);
      // Savanne: goldgelbes Hochgras, rote Lateriterde in Flecken, verstreute Akazien als dunkle Punkte mit Schatten (fern)
      float svs=clamp(vFt.z/max(vB.y,1e-3),0.0,1.0);
      if(svs>0.0){vec3 sa=mix(vec3(.70,.58,.31),vec3(.80,.68,.38),smoothstep(-.3,.45,m1))*(.92+.1*m2);
        sa=mix(sa,vec3(.56,.34,.21),smoothstep(.35,.7,fbm3(vP*320.0)+m3*.1)*.55);
        sa=mix(sa,vec3(.52,.50,.28),smoothstep(.2,.6,m2)*.35);
        vec2 ac=vor2(vP*1700.0);float aaD=1.0-smoothstep(.12,.3,fp*1700.0);
        float dotm=step(.9,ac.y)*(1.0-smoothstep(.24,.34,ac.x));vec2 acs=vor2(vP*1700.0+vec3(.22,-.18,.1));float shd=step(.9,acs.y)*(1.0-smoothstep(.24,.36,acs.x));
        sa*=mix(.96,1.0-.45*shd,aaD*(1.0-tIn));sa=mix(sa,vec3(.22,.27,.12),dotm*aaD*(1.0-tIn));
        st=mix(st,sa,svs);}
      // Wüste: warmer Sand, Kämme heller, Kiesflächen dunkler, rötliche Töne
      vec3 de=mix(vec3(.80,.64,.42),vec3(.88,.74,.50),smoothstep(-.3,.5,m1));
      de=mix(de,vec3(.56,.44,.32),smoothstep(.35,.7,fbm3(vP*180.0))*.6);
      de*=(.95+.08*m2)*(.93+.12*du);
      // Gebirge: Fels mit Schichtung, Almwiese in flachen warmen Lagen, Schnee nach Temperatur und Neigung
      float strata=(sin(length(vP)*60000.0+fbm3(vP*350.0)*5.0)*.5+.5)*(1.0-smoothstep(.12,.35,fp*60000.0*.159));
      vec3 rk=mix(vec3(.40,.38,.36),vec3(.52,.47,.41),smoothstep(-.3,.45,m1))*(.86+.18*strata);
      rk=mix(rk,vec3(.30,.29,.28),smoothstep(.2,.6,m2)*.45);
      float mead=(1.0-smoothstep(.07,.16,slope))*smoothstep(-1.0,6.0,vT);
      vec3 mt=mix(rk,mix(vec3(.33,.41,.22),vec3(.46,.48,.30),m1*.5+.5),mead*.85);
      float snow=smoothstep(1.5,-3.5,vT+m2*4.0+m1*2.0)*(1.0-smoothstep(.17,.36,slope+m3*.05));
      mt=mix(mt,vec3(.88,.91,.96)*(.94+.08*m2),snow);
      // Tundra: Moos/Flechten graugrün, Zwergsträucher rotbraun, helle Flechtenflecken, Frostrinnen feucht-dunkel, Altschneeflecken
      vec3 tu=mix(vec3(.43,.45,.33),vec3(.50,.47,.36),smoothstep(-.3,.4,m1));
      tu=mix(tu,vec3(.44,.31,.23),smoothstep(.15,.6,m2)*.55);
      tu=mix(tu,vec3(.70,.70,.60),smoothstep(.35,.75,fbm3(vP*5200.0))*.5*(.3+.7*near));
      tu=mix(tu,vec3(.26,.32,.20),poly*.7);
      float tc=clamp((1.0-vT)/12.0,0.0,1.0),tn=fbm3(vP*700.0)*.5+.5+m2*.1;float tsn=smoothstep(.74-.32*tc,.86-.32*tc,tn+m3*.03)*.95*(1.0-poly*.25);tu=mix(tu,vec3(.86,.89,.93),tsn);
      // Wald: Kronen Laub (hell-/mittelgrün) gemischt mit Nadelbäumen (dunkel), Lücken schattig; darunter Waldboden (Laubstreu, Moos)
      vec3 lf=mix(vec3(.24,.36,.13),vec3(.36,.45,.17),fract(cr.y*7.3));lf=mix(lf,vec3(.13,.24,.13),step(.68,cr.y)*smoothstep(-.2,.3,m1));
      vec3 lr=mix(vec3(.16,.33,.10),vec3(.30,.46,.12),fract(cr.y*5.1));lr=mix(lr,vec3(.40,.50,.18),step(.86,cr.y));
      lr=mix(lr,vec3(.62,.50,.30),step(.975,cr.y)*.7);lf=mix(lf,lr,rf);
      lf*=mix(1.0,mix(.55,.4,rf)+mix(.55,.7,rf)*(1.0-cr.x),aaC);lf*=.9+.15*m3;
      // Taiga: schmale dunkle Fichtenkronen mit Lücken, bei Frost Schnee auf Kronen und Boden
      vec3 lt=mix(vec3(.09,.17,.12),vec3(.15,.24,.17),fract(cr.y*7.0))*mix(1.0,.5+.7*tcone,aaC)*(.9+.15*m3);
      lt=mix(lt,vec3(.84,.87,.92),tsw*.55*tcone*aaC);lf=mix(lf,lt,tg);
      float tgap=mix(1.0,mix(.75,1.0-smoothstep(.32,.44,cr.x),aaC),tg);
      vec3 fl=mix(vec3(.30,.26,.17),vec3(.24,.30,.15),smoothstep(-.2,.4,m2))*(.85+.2*m3);fl=mix(fl,mix(vec3(.17,.24,.10),vec3(.26,.20,.13),smoothstep(-.2,.4,m1))*(.85+.2*m3),rf);
      vec3 ft=mix(vec3(.33,.36,.24),vec3(.55,.55,.44),smoothstep(.2,.6,fbm3(vP*4000.0))*.6)*(.85+.2*m3);ft=mix(ft,vec3(.88,.91,.95)*(.95+.05*m3),tsw*.92);
      fl=mix(fl,ft,tg);vec3 fot=mix(fl,lf,cano/max(fo,1e-3)*tgap);
      vec3 proc=(gr*vB.x+st*vB.y+de*vB.z+mt*vB.w+tu*vTu+fot*fo)/max(1e-4,vB.x+vB.y+vB.z+vB.w+vTu+fo);
      float m4=vnoise(vP*26000.0);proc*=.86+(.18*(m3*.5+.5)+.12*(m4*.5+.5))*near+.15*(1.0-near);
      // Strand: warm Sand, kalt Kies; nasser Saum dunkler
      vec3 be=mix(vec3(.80,.73,.56),vec3(.86,.80,.63),smoothstep(-.3,.5,m1))*(.94+.1*m3);
      vec3 gv=mix(vec3(.47,.46,.43),vec3(.58,.56,.52),smoothstep(-.2,.5,m4))*(.9+.15*m3);
      be=mix(be,gv,smoothstep(4.0,-2.0,vT));be*=1.0-.32*(1.0-smoothstep(.3,2.5,eP+m3*.6));
      proc=mix(proc,be,bw*(1.0-gw));mats=max(mats,bw*(1.0-gw));
      vec3 ic=mix(vec3(.84,.89,.95),vec3(.95,.97,.99),smoothstep(-.3,.5,m1))*(.97+.05*sas);
      ic=mix(ic,vec3(.55,.71,.86),smoothstep(.06,.14,slope+m2*.03)*.6);
      ic=mix(ic,vec3(.70,.68,.64),smoothstep(.25,.6,fbm3(vP*1600.0))*smoothstep(.6,.3,vFt.w)*.6); // Moränenschutt am Rand
      ic=mix(ic,vec3(.16,.30,.46),cvs*.85);
      proc=mix(proc,ic,gw);mats=max(mats,gw);
      vec3 sw=mix(vec3(.27,.32,.16),vec3(.40,.40,.21),smoothstep(-.3,.4,m1))*(.85+.2*m3);
      float moor=smoothstep(10.0,3.0,vT);
      sw=mix(sw,vec3(.46,.29,.21),smoothstep(.2,.6,fbm3(vP*2500.0))*(.3+.5*moor)); // Torfmoos rötlich
      sw=mix(sw,vec3(.52,.48,.30),smoothstep(.3,.7,fbm3(vP*6000.0))*.4*near); // Seggenbulten
      sw=mix(sw,vec3(.20,.17,.12),smoothstep(.25,.36,vX.y)*.7); // nasser Torf am Tümpelrand
      proc=mix(proc,sw,smw);mats=max(mats,smw);
      vec3 mud=mix(vec3(.33,.30,.24),vec3(.42,.37,.28),smoothstep(-.3,.4,m1))*(.85+.2*m3)*(1.0-.25*(1.0-smoothstep(1.0,6.0,eP)));
      proc=mix(proc,mix(mud,mcol,mcov/max(maw,1e-3)),maw*land);mats=max(mats,maw*land);
      // Fjord: Heide und Moos auf Flächen, Fels an Wänden (über Hangneigung), Schnee in Kälte
      float fjw=smoothstep(.15,.5,vX2.y)*land;
      if(fjw>0.0){vec3 fh=mix(vec3(.33,.37,.22),vec3(.45,.42,.28),smoothstep(-.3,.4,m1))*(.85+.2*m3);
        fh=mix(fh,vec3(.42,.30,.24),smoothstep(.3,.7,fbm3(vP*2200.0))*.35);
        float fsl=smoothstep(.07,.15,slope+m2*.03);vec3 frk=mix(vec3(.36,.36,.37),vec3(.48,.47,.46),smoothstep(-.3,.5,m1))*(.85+.2*m3)*(.9+.2*(sin(length(vP)*45000.0+fbm3(vP*300.0)*4.0)*.5+.5)*(1.0-smoothstep(.12,.35,fp*45000.0*.159)));
        fh=mix(fh,frk,fsl);fh=mix(fh,vec3(.88,.91,.95),smoothstep(0.0,-5.0,vT+m2*3.0)*(1.0-smoothstep(.2,.4,slope)));
        proc=mix(proc,fh,fjw);mats=max(mats,fjw);}
      // Flusstal: Auenwiese saftig, Kies- und Sandufer, Fluss (Wasser pro Pixel aus Feld vX2.z)
      float ftw=smoothstep(.15,.5,vX2.w)*land,riv=0.0,bank=0.0;
      if(ftw>0.0){float ra=abs(vX2.z+(vnoise(vP*7000.0)*.012+vnoise(vP*20000.0)*.004)*near);float fwR=max(fwidth(vX2.z),.002);
        riv=(1.0-smoothstep(.05-fwR,.05+fwR,ra))*ftw;bank=(1.0-smoothstep(.055,.068+.01*m3,ra))*ftw*(1.0-riv);
        vec3 au=mix(vec3(.24,.44,.15),vec3(.38,.52,.19),smoothstep(-.3,.4,m1))*(.85+.2*m3);
        vec3 kies=mix(vec3(.55,.52,.46),vec3(.68,.63,.52),smoothstep(-.3,.5,vnoise(vP*15000.0)))*(.9+.15*m3);
        au=mix(au,kies,bank);proc=mix(proc,au,ftw);mats=max(mats,ftw);}
      // Karst: grüne Böden und Kuppen, steile Flanken aus hellem Kalk mit dunklen senkrechten Laufspuren
      float kaw=smoothstep(.15,.5,vX3.x)*land;
      if(kaw>0.0){vec3 kg=mix(vec3(.25,.40,.16),vec3(.36,.47,.19),smoothstep(-.3,.4,m1))*(.85+.2*m3);
        float aaK=1.0-smoothstep(.15,.4,fp*22000.0);vec3 dn=normalize(vP);float stn=vnoise(dn*22000.0)*.6+vnoise(dn*7000.0)*.4;
        vec3 lim=mix(vec3(.66,.65,.60),vec3(.78,.77,.72),smoothstep(-.3,.5,m1))*(1.0-.35*smoothstep(.1,.6,stn)*aaK)*(.9+.12*m3);
        float ksl=smoothstep(.10,.22,slope+m2*.04);kg=mix(kg,lim,ksl);
        proc=mix(proc,kg,kaw);mats=max(mats,kaw);}
      // Hochplateau: kalte Hochsteppe (gelbbraune Horstgräser, Kies, Schneeflecken) auf den Stufen, rot-ocker geschichtete Wände an Abbrüchen und Canyons
      float plw=smoothstep(.15,.5,vX3.y)*land;
      if(plw>0.0){vec3 hs=mix(vec3(.52,.47,.30),vec3(.60,.55,.36),smoothstep(-.3,.4,m1))*(.85+.2*m3);
        hs=mix(hs,vec3(.40,.42,.26),smoothstep(.2,.6,fbm3(vP*2400.0))*.45); // feuchtere Senken grüner
        hs=mix(hs,vec3(.58,.55,.50),smoothstep(.35,.75,vnoise(vP*9000.0))*.35*near); // Schotter
        float aaP=1.0-smoothstep(.15,.4,fp*30000.0*.159);float lay=sin(length(vP)*30000.0+fbm3(vP*250.0)*2.5);
        vec3 sa=mix(vec3(.55,.37,.27),vec3(.68,.56,.40),smoothstep(-.5,.5,lay)*aaP+.5*(1.0-aaP));
        sa=mix(sa,vec3(.82,.74,.58),smoothstep(.75,.95,lay)*aaP*.7)*(.88+.15*m3); // helle Bänke
        float psl=smoothstep(.08,.16,slope+m2*.03);hs=mix(hs,sa,psl);
        hs=mix(hs,vec3(.88,.91,.95),smoothstep(.15,.4,smoothstep(-2.0,-12.0,vT+m2*3.0)+fbm3(vP*1800.0)*.5-.35)*.92*(1.0-psl));
        proc=mix(proc,hs,plw);mats=max(mats,plw);}
      // Vulkan: Basalt und Asche, Schwefel am Kraterrand, erkaltete Lavaströme hangabwärts, glühende Ströme oben, Lavasee im Krater
      float vuw=smoothstep(.04,.2,vX2.x)*land,lava=0.0,lake=0.0;
      if(vuw>0.0){vec3 vo=mix(vec3(.15,.14,.14),vec3(.34,.31,.29),smoothstep(-.2,.5,m1))*(.85+.25*m3);
        float flow=1.0-smoothstep(.02,.07,abs(fbm3(vP*700.0)+.4*fbm3(vP*2100.0)));float flowF=flow*smoothstep(.15,.5,vX2.x);
        vo=mix(vo,vec3(.08,.07,.07)*(.9+.2*vnoise(vP*15000.0)),flowF*.85);
        vo=mix(vo,vec3(.70,.64,.30),smoothstep(.8,.86,vX2.x)*(1.0-smoothstep(.88,.9,vX2.x))*smoothstep(-.1,.4,m2)*.7);
        lava=flow*smoothstep(.55,.8,vX2.x)*(1.0-smoothstep(.88,.9,vX2.x))*smoothstep(-.2,.3,fbm3(vP*400.0));
        lake=smoothstep(.93,.95,vX2.x);
        proc=mix(proc,vo,vuw);mats=max(mats,vuw);}
      // (3) Hangneigung: Erde, dann Fels
      float sl=slope+.025*m2-vB.z*.12-vB.w*.6-bw*.12-fo*.16-gw*.22;
      proc=mix(proc,mix(vec3(.42,.34,.24),vec3(.55,.36,.24),vB.z),smoothstep(.05,.11,sl)*(1.0-gw)*(1.0-fjw)*(1.0-kaw)*(1.0-plw));
      proc=mix(proc,vec3(.48,.46,.43),smoothstep(.12,.2,sl)*(1.0-fjw)*(1.0-kaw)*(1.0-plw));
      vec3 base=mix(vC*(.92+.16*m2),proc,mats);
      // (4) Licht: Sonne schräg, Himmel blau von oben, Boden warm von unten
      float shd=shadowAt(vW,normalize(vNW)),dif=max(dot(N,sunL),0.0)*shd,sky=dot(N,up)*.5+.5;float isp=shd*gw*pow(max(dot(reflect(-V,N),sunL),0.0),30.0)*.18;
      vec3 col=base*(mix(vec3(.22,.20,.18),vec3(.42,.47,.56),sky)+dif*vec3(1.0,.95,.85)*.95);
      col+=vec3(isp);
      if(riv>0.0){float rF=.03+.97*pow(1.0-max(dot(V,up),0.0),5.0);float st=vnoise(vP*vec3(9000.0,9000.0,9000.0)+vec3(time*.6,time*.2,time*.4))*.5+.5;
        vec3 rw=mix(vec3(.16,.28,.30),vec3(.24,.36,.36),st)*(.6+.5*max(dot(up,sunL),0.0));rw=mix(rw,vec3(.55,.66,.80),.18+rF*.7);
        rw+=vec3(1.0,.95,.85)*pow(max(dot(reflect(-V,up),sunL),0.0),150.0)*.7;
        // Strömung: Wellenkämme quer zum Lauf wandern flussab, in der Mitte schneller (Bogenform), dazu längs gezogene Schaumflocken
        float fq=clamp(abs(vX2.z)/.05,0.0,1.0),fu=vX3.z*.5-time*(.9-.45*fq*fq),fn=vnoise(vP*14000.0);
        float crest=smoothstep(.72,.97,sin((fu+fn*.35)*6.283)*.5+.5)*(1.0-fq*.6);
        float foam=smoothstep(.62,.8,vnoise(vec3(fu*.9,fq*6.0+vX2.z*40.0,fn*2.0)))*(.4+.6*fq);
        float fl=clamp(vX3.w,0.0,1.0)*smoothstep(.2,.6,near+.25);rw=mix(rw,rw*1.25+vec3(.08,.09,.09),crest*.55*fl);rw=mix(rw,vec3(.82,.86,.86),foam*.6*fl);
        col=mix(col,rw,riv);}
      if(lava>0.0||lake>0.0){float pul=.8+.2*sin(time*1.3+fbm3(vP*900.0)*6.0);
        vec3 lc=mix(vec3(1.0,.30,.05),vec3(1.0,.75,.25),smoothstep(.2,.8,vnoise(vP*6000.0+time*.1)))*pul;
        float aaL=1.0-smoothstep(.15,.4,fp*1500.0);float crust=mix(.6,smoothstep(.02,.06,vor(vP*1500.0+vec3(0.0,time*.02,0.0))),aaL);
        col=mix(col,lc,lava*.9);col=mix(col,mix(lc*1.1,vec3(.10,.07,.06),crust*.85),lake);}
      if(pool>0.0){vec3 Np=up;float pn=vnoise(vP*30000.0+time*.2)*.00000;float F=.03+.97*pow(1.0-max(dot(V,Np),0.0),5.0);
        vec3 pw=mix(vec3(.13,.16,.12),vec3(.55,.64,.75),.22+F*.7)+vec3(1.0,.95,.85)*pow(max(dot(reflect(-V,Np),sunL),0.0),200.0)*.8;
        pw=mix(pw,vec3(.30,.40,.13)*(.5+.6*max(dot(up,sunL),0.0)),smoothstep(.25,.6,fbm3(vP*5000.0))*.6); // Entengrütze
        col=mix(col,pw,pool);}
      // (5) Wasser: Wellen-Normale, Farbe nach Tiefe (Rot wird zuerst geschluckt), Fresnel-Himmel, Sonnenglanz, Brandung
      if(land<1.0){
        float wn=1.0-smoothstep(.02,.3,dist);vec3 wq=vP*4200.0;float tt=time;
        float wh=(vnoise(wq+vec3(tt*.35,0.0,tt*.2))*.6+vnoise(wq*2.7-vec3(0.0,tt*.5,tt*.3))*.3+vnoise(vP*900.0+tt*.05)*.4)*.000012*(.25+.75*wn)*(1.0-smoothstep(.2,.5,fp*4200.0*.43));
        // Tiefsee: lange Dünung (Wellenkämme quer zur Windrichtung), Schaumkronen im Sturmgürtel, Windflecken
        float ow=smoothstep(150.0,700.0,depth),lat=abs(normalize(vP).y),wind=.55+.45*smoothstep(.5,.8,lat);
        vec3 sd=normalize(vec3(.8,.15,.58));float aaS=1.0-smoothstep(.2,.5,fp*1600.0*.16);
        float swl=sin(dot(vP,sd)*1600.0+fbm3(vP*180.0)*3.0+tt*.7),swl2=sin(dot(vP,normalize(vec3(-.3,.2,.93)))*2300.0+fbm3(vP*260.0)*2.5-tt*.9);
        float gust=smoothstep(-.4,.5,fbm3(vP*120.0+vec3(tt*.01,0.0,0.0)));
        wh+=(swl*.65+swl2*.35)*.000022*ow*aaS*(.6+.4*wind);
        float cap=0.0;if(ow>0.0){float cq=smoothstep(.55,.95,swl*.6+swl2*.4)*aaS+.35*(1.0-aaS);
          cap=smoothstep(.22,.5,vnoise(vP*12000.0+vec3(tt*.15,tt*.05,0.0))*.6+vnoise(vP*30000.0-tt*.1)*.4+.12*cq)*smoothstep(-.55,.25,vnoise(vP*2200.0+vec3(tt*.02,0.0,0.0))+.2*vnoise(vP*700.0))*wind*gust*ow*(1.0-smoothstep(.4,.9,fp*12000.0*.16));}
        vec3 Nw=up,dpx=dFdx(vP),dpy=dFdy(vP),R1=cross(dpy,up),R2=cross(up,dpx);float det=dot(dpx,R1);
        if(abs(det)>0.0)Nw=normalize(abs(det)*up-sign(det)*(dFdx(wh)*R1+dFdy(wh)*R2));
        vec3 bed=mix(vec3(.72,.67,.50),vec3(.45,.47,.36),smoothstep(-.2,.5,m2))*(.85+.2*m3);
        // Korallenriff: Riffkrone parallel zur Küste (Tiefenlinie), dahinter flache Lagune mit Korallenstöcken, Durchlässe, Brandung außen
        float rfw=smoothstep(.08,.35,vX.w),foamR=0.0,lagM=0.0;
        if(rfw>0.0){float dO=depth,D0=170.0+fbm3(vP*700.0)*80.0,pass=smoothstep(-.45,-.3,fbm3(vP*300.0+7.0));
          float crest=(1.0-smoothstep(10.0,28.0,abs(dO-D0)))*pass;lagM=(1.0-smoothstep(D0-15.0,D0,dO))*pass;
          float eff=mix(dO,1.5+dO*.05,lagM);eff=mix(eff,1.6+abs(dO-D0)*.08,crest);
          vec2 ch=vor2(vP*6000.0);float aaH=1.0-smoothstep(.2,.45,fp*6000.0);float head=lagM*step(.8,ch.y)*(1.0-smoothstep(.2,.36,ch.x))*aaH;eff=mix(eff,.7,head*.7);
          vec3 coral=mix(mix(vec3(.55,.44,.33),vec3(.60,.40,.42),smoothstep(-.2,.3,fbm3(vP*4000.0))),vec3(.38,.42,.30),smoothstep(.2,.6,vnoise(vP*9000.0)))*(.8+.3*vnoise(vP*20000.0));
          bed=mix(bed,vec3(.86,.81,.65)*(.9+.15*m3),lagM*rfw);bed=mix(bed,coral,max(crest,head)*rfw);
          depth=mix(dO,eff,rfw);
          foamR=crest*smoothstep(D0-4.0,D0+12.0,dO)*smoothstep(-.1,.5,fbm3(vP*2500.0+vec3(time*.3,0.0,0.0))+.3*sin(time*1.4+dO*.1))*rfw;}
        vec3 tr=exp(-depth*vec3(.06,.018,.011));
        vec3 deep=mix(vec3(.04,.16,.30),vec3(.03,.10,.20),smoothstep(30.0,2500.0,depth));
        deep*=1.0-.3*smoothstep(2500.0,4500.0,depth)+.08*(gust-.5)*ow; // Abyssal dunkler, Windflecken hell/dunkel
        float cold=smoothstep(2.0,-6.0,vT);deep=mix(deep,vec3(.10,.16,.20),cold*.6);
        vec3 wc=bed*(.55+.45*max(dot(up,sunL),0.0))*tr+deep*(1.0-tr);
        float F=.02+.98*pow(1.0-max(dot(V,Nw),0.0),5.0);
        vec3 skyC=mix(vec3(.55,.66,.80),vec3(.75,.80,.86),cold);
        wc=mix(wc,skyC,F*.8);
        float sp=pow(max(dot(reflect(-V,Nw),sunL),0.0),180.0)*shd;wc+=vec3(1.0,.95,.85)*sp*.9;wc*=(.92+.12*m1)*(1.0+clamp((dot(Nw,sunL)-dot(up,sunL))*5.0,-.35,.35)*ow);
        // Brandung: Schaumlinie am Ufer + Wellenbänder, die mit der Tiefe auflaufen
        float fn=fbm3(vP*3000.0+vec3(0.0,tt*.1,0.0));
        float aaB=1.0-smoothstep(.25,.6,fwE*.9/6.2832);
        float band=smoothstep(.55,.95,sin(depth*.5+tt*1.6+fn*4.0))*(1.0-smoothstep(3.0,16.0,depth))*aaB*(1.0-lagM*rfw);
        float foam=max(1.0-smoothstep(.0,1.2+1.0*fn,depth),band*smoothstep(-.3,.3,fn+.1))*(.5+.5*wn)*(1.0-maw);foam=max(foam*(1.0-lagM*rfw*.8),foamR*.9);
        foam=max(foam,cap*.8);wc=mix(wc,vec3(.93,.95,.96)*(.75+.25*max(dot(up,sunL),0.0)),foam*.85);
        // Meereis: Schollen mit Rinnen dazwischen, Bedeckung nach Gletscher-Anteil
        float si=smoothstep(.15,.6,vFt.w);
        if(si>0.0){vec3 fq=vP*1400.0+fbm3(vP*350.0)*.8;vec2 fc=vor2(fq);float ed=vor(fq),aaI=1.0-smoothstep(.2,.5,fp*1400.0);
          float lw=.015+.06*fract(fc.y*17.0)*fract(fc.y*5.3);float flo=step(fc.y,si*1.05)*mix(1.0,smoothstep(lw,lw+.035,ed),aaI);
          vec3 icn=mix(vec3(.82,.87,.93),vec3(.93,.95,.98),fract(fc.y*9.0))*(.94+.08*vnoise(vP*12000.0));
          icn*=(mix(vec3(.30,.33,.38),vec3(.50,.55,.62),.8)+max(dot(up,sunL),0.0)*vec3(1.0,.96,.9)*.75);
          wc=mix(wc,icn,flo*si);}
        // Mangroven im Wasser: Brackwasser bräunlich-grün, Kronen über dem Flachwasser
        if(maw>0.0){wc=mix(wc,vec3(.20,.24,.15)*(.6+.5*max(dot(up,sunL),0.0))+vec3(.4,.5,.6)*F*.5,maw*.7*(1.0-smoothstep(3.0,20.0,depth)));
          wc=mix(wc,mcol*(mix(vec3(.22,.20,.18),vec3(.42,.47,.56),.9)+max(dot(up,sunL),0.0)*vec3(1.0,.95,.85)*.95),mcov);}
        col=mix(wc,col,land);
      }
      // (6) Dunst mit Entfernung
      // Fog of War: Unerkundetes unter bewegtem, wolkigem Nebel (eigene Struktur, Relief verschwindet), Rand ausgefranst
      {vec3 fq=up+vec3(fbm3(up*120.0),fbm3(up*120.0+4.1),fbm3(up*120.0+8.3))*.0035+vec3(fbm3(up*600.0),fbm3(up*600.0+2.3),fbm3(up*600.0+6.1))*.0008*near;float ex=exploredAt(normalize(fq));
        if(ex<.98){float fn=fbm3(up*60.0+vec3(time*.010,0.0,time*.007))*.45+fbm3(up*300.0-vec3(time*.02))*.35*(1.0-smoothstep(.2,.5,fp*300.0*.16))+fbm3(up*1500.0+vec3(time*.04,0.0,0.0))*.2*(1.0-smoothstep(.2,.5,fp*1500.0*.16));
          float fa=1.0-smoothstep(.3,.62,ex+fn*.2);
          vec3 fc=mix(vec3(.05,.055,.07),vec3(.22,.235,.27),smoothstep(-.45,.55,fn))*(.45+.55*max(dot(up,sunL),0.0))+vec3(.01,.012,.016); // dunkler Nebel
          fc=mix(fc,fc*.7,smoothstep(.45,.62,ex+fn*.2)*fa); // dunklerer Saum an der Nebelkante
          col=mix(col,fc,fa);}}
      col=mix(col,haze,(1.0-exp(-dist*3.2))*.55*(1.0-smoothstep(.3,1.0,length(camL)-1.0))); // Dunst nur nah, weit draußen übernimmt der Atmosphärensaum
      gl_FragColor=vec4(col,1.0);
    }`,
  extensions:{derivatives:true}
});

// ---------- Schritt 2: Feines Terrain (LOD-Kacheln je Facette) ----------
// Stetiges Höhenfeld: Facettenwerte weich interpoliert (Wendland-Kern) + globales Detailrauschen.
// Da das Feld nur von der Position abhängt, passen benachbarte Kacheln exakt aneinander.
const T_ON=DEBUG?1.9:99,T_OFF=DEBUG?2.0:100,TILE_MAX=1.9,LOD=[[.012,128],[.035,64],[.12,32],[.24,16],[.45,8]],COARSE=6,BUILD_PER_FRAME=3;
let terrainOn=false,edgeNb=[],levelOf=()=>COARSE,cand=[],kR=1,nD=null,fc=[],coarse=null,coarseLines=null,water=null,tiles=new Map(),tileGrp=new THREE.Group(),selLine=null,terrainDirty=true;
planet.add(tileGrp);
const SAND=C('#d9c79a'),SNOW=C('#f4f7fa'),FLOOR=C('#2c5a78'),ROCK=C('#7d746b');
function prepField(){
  let s=0,n=0;faces.forEach(f=>f.neighbors.forEach(j=>{s+=f.center.distanceTo(faces[j].center);n++}));kR=s/n*1.05;
  cand=faces.map(f=>{const S=new Set([f.id,...f.neighbors]);for(let r=0;r<2;r++)[...S].forEach(j=>faces[j].neighbors.forEach(k=>S.add(k)));
    const Rf=Math.max(...f.corners.map(c=>c.clone().normalize().distanceTo(f.center)));
    return [...S].filter(j=>faces[j].center.distanceTo(f.center)<kR+Rf+1e-6)});
  edgeNb=faces.map(f=>f.corners.map((A,t)=>{const B=f.corners[(t+1)%f.corners.length],M=A.clone().add(B).normalize();let best=-1,bd=9;
    for(const j of f.neighbors){const dd=faces[j].center.distanceTo(M);if(dd<bd){bd=dd;best=j}}return best}));
  nD=makeNoise(seed+404);
}
function cacheColors(){fc=faces.map(f=>{if(view==='biome')tmpC.set(BIOMES[f.biome].c);else RAMPS[view](f);return [tmpC.r,tmpC.g,tmpC.b]})}
const W=x=>x>=1?0:(1-x)**4*(4*x+1);
// Dünen: asymmetrisches Profil (flache Luvseite, steile Leeseite), Kämme leicht gewellt, Höhe per Rauschen moduliert
const DUNE_W=new THREE.Vector3(.83,.18,.53).normalize(),DUNE_W2=new THREE.Vector3(-.3,.9,.3).normalize(),DUNE_K=2*Math.PI/.016,DUNE_M=110;
// Gebirge: Ridged-Multifraktal (scharfe Grate, V-Täler), leicht verzerrt
function ridged(d){const q=d.clone();q.x+=nD(d,2,30)*.012;q.z+=nD(d,2,33)*.012;
  let sum=0,a=1,fr=22,wgt=1;for(let o=0;o<5;o++){let n=1-Math.abs(nD(q,1,fr));n=n*n*wgt;wgt=Math.min(1,n*1.6);sum+=n*a;a*=.5;fr*=2.1}
  return (sum-.55)*2600}
function duneProfile(ph){const s=ph/(2*Math.PI)-Math.floor(ph/(2*Math.PI));const x=s<.78?s/.78:(1-s)/.22;return x*x*(3-2*x)}
function dune(d){const warp=nD(d,3,140)*9+nD(d,2,600)*2.2;
  const a=duneProfile(d.dot(DUNE_W)*DUNE_K+warp),b=duneProfile(d.dot(DUNE_W2)*DUNE_K*.7+warp*1.3);
  const mask=Math.min(1,Math.max(0,nD(d,2,45)*1.6+.75));return DUNE_M*(a*.75+b*.25*(1-mask*.5))*mask-DUNE_M*.3}
const VU_C=.86,KA_F=170;
function hK(x,y,z){let h=Math.imul(x|0,73856093)^Math.imul(y|0,19349663)^Math.imul(z|0,83492791);h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function vorK(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let d1=9,id=0,id2=0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const cx=ix+a,cy=iy+b,cz=iz+c,px=cx+hK(cx,cy,cz)*.8+.1,py=cy+hK(cx+7,cy,cz)*.8+.1,pz=cz+hK(cx,cy+7,cz)*.8+.1,dd=(px-x)**2+(py-y)**2+(pz-z)**2;
    if(dd<d1){d1=dd;id=hK(cx+3,cy+5,cz+11);id2=hK(cx+13,cy+1,cz+3)}}
  return [Math.sqrt(d1),id,id2]}
const S={e:0,t:0,r:0,g:0,b:0,v:0,gw:0,sw:0,dw:0,mw:0,tw:0,fw:0,rn:0,tg:0,sv:0,gl:0,sm:0,pf:0,ma:0,rf:0,vu:0,fj:0,ft:0,rvf:1,ka:0,pl:0};
// Abstand zum Flusslauf (Segmente der Flussfacetten), leicht mäandernd; 1 = Facettenabstand*.8
const RQ=new THREE.Vector3(),RQ2=new THREE.Vector3();let RV_S=0;
function riverDist(fid,d){const sp=kR/1.05,a=sp*.1;RQ2.set(d.x+.31,d.y-.17,d.z+.23);RQ.set(d.x+a*nD(d,2,45),d.y+a*nD(RQ2,2,45),d.z+a*nD(RQ2.set(d.x-.29,d.y+.41,d.z-.13),2,45));
  let m=1e9,sg=1;for(const j of cand[fid]){const f=faces[j];if(f.down==null)continue;const A=f.center,B=faces[f.down].center;
    const bx=B.x-A.x,by=B.y-A.y,bz=B.z-A.z,px=RQ.x-A.x,py=RQ.y-A.y,pz=RQ.z-A.z,t=Math.max(0,Math.min(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));
    const dx=px-t*bx,dy=py-t*by,dz=pz-t*bz,q=dx*dx+dy*dy+dz*dz;if(q<m){m=q;RV_S=(f.dn-t*Math.sqrt(bx*bx+by*by+bz*bz))/(.025*sp);sg=(A.y*B.z-A.z*B.y)*RQ.x+(A.z*B.x-A.x*B.z)*RQ.y+(A.x*B.y-A.y*B.x)*RQ.z<0?-1:1}}
  return sg*Math.min(1,Math.sqrt(m)/(sp*.5))} // vorzeichenbehaftet: Nulllinie bleibt bei Interpolation erhalten
function sample(fid,d){
  let ws=0,e=0,t=0,r=0,g=0,b=0,gw=0,sw=0,dw=0,mw=0,rw=0,tw=0,fw=0,rn=0,tg=0,sv=0,gl=0,sm=0,ma=0,rf=0,vu=0,fj=0,ft=0,ka=0,pl=0;
  for(const j of cand[fid]){const c=faces[j].center,dx=d.x-c.x,dy=d.y-c.y,dz=d.z-c.z,w=W(Math.sqrt(dx*dx+dy*dy+dz*dz)/kR);
    if(w<=0)continue;ws+=w;const f=faces[j];if(f.biome==='grass')gw+=w;else if(f.biome==='steppe')sw+=w;else if(f.biome==='desert')dw+=w;else if(f.biome==='tundra')tw+=w;else if(f.biome==='forest')fw+=w;else if(f.biome==='rain'){fw+=w;rn+=w}else if(f.biome==='taiga'){fw+=w;tg+=w}else if(f.biome==='savanna'){sw+=w;sv+=w}else if(f.biome==='swamp')sm+=w;else if(f.biome==='mangrove')ma+=w;else if(f.biome==='reef')rf+=w;if(f.biome==='volcanic')vu+=w;else if(f.biome==='fjord'){fj+=w;rw+=w*.12}else if(f.biome==='river'){ft+=w;gw+=w}else if(f.biome==='karst')ka+=w;if(f.biome==='mount'||f.biome==='volcanic'){mw+=w;rw+=w}else if(f.biome==='plateau'){mw+=w;rw+=w*.12;pl+=w}else if(f.biome==='glacier'&&!f.water)rw+=w*.6;if(f.biome==='glacier')gl+=w;e+=w*f.elev;t+=w*f.temp;r+=w*fc[j][0];g+=w*fc[j][1];b+=w*fc[j][2]}
  if(!(ws>0)){ws=1e-9}
  e/=ws;t/=ws;
  sm/=ws;pl/=ws;const pm=Math.min(1,Math.max(0,(pl-.2)/.4));
  const fjA=Math.min(1,fj/ws/.4),amp=(140+.28*Math.abs(e))*(1-.75*sm)*(1-.92*pm)*(1-.45*fjA); // Relief: Gebirge rauer als Ebenen, Sumpf flach
  const det=nD(d,7,60)*2+(nD(d,3,9)*1.2);
  if(e>0)e*=1-.45*fjA; // Fjordland niedriger, Wände weniger turmartig
  e+=amp*det;
  S.sm=sm;S.ma=ma/ws;S.rf=rf/ws;S.vu=vu;S.pf=sm>0?nD(d,3,800)+nD(d,2,1900)*.45:0;
  dw/=ws;if(dw>.02)e+=dw*dune(d);
  vu/=ws;if(vu>.01){rw*=1-.7*Math.min(1,vu*2);e+=2600*Math.pow(vu,1.4)-1500*Math.max(0,Math.min(1,(vu-VU_C)/.1))**1.5}
  mw/=ws;rw/=ws;if(rw>.02)e+=rw*ridged(d);
  // Karst: Kegel-/Turmkarst aus Voronoi-Zellen (steile Flanken, runde Kuppen), dazwischen Dolinen
  ka/=ws;if(ka>.05){const km=Math.min(1,Math.max(0,(ka-.15)/.35));const v=vorK(d.x*KA_F,d.y*KA_F,d.z*KA_F);
    const r0=.18+.12*v[1],tw=Math.max(0,Math.min(1,(r0+.14-v[0])/.14)),tower=tw*tw*(3-2*tw)*Math.sqrt(Math.max(0,1-(v[0]/(r0+.14))**2));
    const dol=Math.max(0,Math.min(1,(.12-Math.abs(v[0]-.62))/.12));if(e>0)e=e*(1-.5*km)+km*((v[1]>.25?1:0)*tower*(220+200*v[2])-45*dol*dol)}
  // Flusstal: mäandernder Fluss (Nulllinie eines Rauschfelds), Talsohle abgesenkt
  ft/=ws;let rvf=1;S.rs=0;S.rfl=0;if(ft>.05){rvf=riverDist(fid,d);S.rs=RV_S;S.rfl=1;const fm=Math.min(1,Math.max(0,(ft-.2)/.35)),a=Math.abs(rvf);
    let sh=Math.max(0,Math.min(1,(.32-a)/.27));sh=sh*sh*(3-2*sh)*fm;if(e>0)e=Math.max(55*sh,e*(1-.6*sh)+8*sh);const ch=Math.max(0,Math.min(1,(.065-a)/.02))*fm;e-=6*ch}
  // Fjord: verzweigte Rinnen tief unter den Meeresspiegel schneiden, U-Profil mit Steilwänden
  fj/=ws;let fch=0;if(fj>.05){const n1=Math.abs(nD(d,3,70)+.3*nD(d,2,220)),wd=.13+.04*nD(d,2,40),fm=Math.min(1,Math.max(0,(fj-.25)/.35));fch=Math.max(0,Math.min(1,(wd-n1)/.11));fch=fch*fch*(3-2*fch)*fm;
    let sh=Math.max(0,Math.min(1,(wd*3.4-n1)/(wd*2.4)));sh=sh*(2-sh)*fm;if(e>0)e*=1-.75*sh;e=e*(1-fch)-240*fch}
  // Hochplateau: Hochfläche in Stufen (flache Ebenen, steile Abbruchkanten), Canyons eingeschnitten
  if(pm>0&&e>0){const H=450,q=e/H,fq=q-Math.floor(q),st=Math.min(1,Math.max(0,(fq-.72)/.28));e=e*(1-pm)+pm*(Math.floor(q)+st*st*(3-2*st))*H;
    const cn=Math.abs(nD(d,3,90)+.3*nD(d,2,300)),cw=.06+.02*nD(d,2,50);let cc=Math.max(0,Math.min(1,(cw-cn)/.025));cc=cc*cc*(3-2*cc)*pm;
    let cs=Math.max(0,Math.min(1,(cw*2.2-cn)/(cw*1.2)));cs=cs*cs*pm;e-=180*cs+520*cc}
  S.fj=fj;S.ft=ft;S.rvf=rvf;S.ka=ka;S.pl=pl;
  if(startFx&&d.dot(startFx.c)>.9993)e=startLocal(d,e); // Tümpel und Bach am Startpunkt
  S.tw=tw/ws;S.sv=sv/ws;S.gl=gl/ws;S.fw=fw/ws;S.rn=fw>0?rn/fw:0;S.tg=fw>0?tg/fw:0;S.gw=gw/ws;S.sw=sw/ws;S.dw=dw;S.mw=mw;S.e=e;S.v=nD(d,4,260);S.t=t-(e>0?amp*det*.0065:0);S.r=r/ws;S.g=g/ws;S.b=b/ws;return S;
}
function vColor(s,out){
  out.setRGB(s.r,s.g,s.b);
  if(view!=='biome')return out;
  if(s.e<0)return out.lerp(FLOOR,.5).multiplyScalar(Math.max(.35,1+s.e/6000));
  if(s.e<35)return out.lerp(SAND,.8);
  if(s.e>3200)out.lerp(ROCK,Math.min(1,(s.e-3200)/1500)*.7);
  if(s.t<-6)out.lerp(SNOW,Math.min(1,(-6-s.t)/6));
  return out.multiplyScalar(1+.16*s.v);
}
const scaleOf=e=>1+EXAG*e/MAX_M;
// Eine Kachel: Facettenpolygon als Fächer, jedes Dreieck n-fach unterteilt, Ränder mit Schürze gegen Risse
// Randpunkte werden mit der Auflösung min(eigene, Nachbar) abgetastet und linear verbunden -> keine Stufen zwischen LOD-Stufen
function edgeSample(A,B,u,res,owner){
  const d=new THREE.Vector3(),x=u*res,k0=Math.min(res-1,Math.floor(x+1e-9)),w=x-k0;
  d.copy(A).lerp(B,k0/res).normalize();const s0={...sample(owner,d)};
  if(w<1e-9)return s0;
  d.copy(A).lerp(B,(k0+1)/res).normalize();const s1=sample(owner,d);
  for(const key in s0)s0[key]=s0[key]*(1-w)+s1[key]*w;return s0;
}
function tileData(fid,n){
  const f=faces[fid],k=f.corners.length,Cc=f.center,pos=[],col=[],bio=[],clim=[],fty=[],ex=[],ex2=[],ex3=[],idx=[],map=new Map(),edge=[];
  const q=new THREE.Vector3(),d=new THREE.Vector3(),cc=new THREE.Color();
  const vert=(x,y,z,E)=>{const key=Math.round(x*1e6)+','+Math.round(y*1e6)+','+Math.round(z*1e6);let i=map.get(key);if(i!==undefined)return i;
    q.set(x,y,z);d.copy(q).normalize();const s=E?edgeSample(E.A,E.B,E.u,E.res,E.owner):sample(fid,d),m=scaleOf(Math.max(0,s.e));vColor(s,cc);
    i=pos.length/3;pos.push(x*m,y*m,z*m);col.push(cc.r,cc.g,cc.b);
    const kb=Math.min(1,Math.max(0,(s.e-25)/50))*(s.t>-6?1:0)*(s.e<3200?1:0);bio.push(s.gw*kb,s.sw*kb,s.dw*Math.min(1,Math.max(0,(s.e-5)/30)),s.mw*Math.min(1,Math.max(0,(s.e-20)/60)));clim.push(s.t,s.tw*Math.min(1,Math.max(0,(s.e-2)/12))*(s.e<3200?1:0),s.e,s.fw*Math.min(1,Math.max(0,(s.e-6)/20)));fty.push(s.tg,s.rn,s.sv*Math.min(1,Math.max(0,(s.e-25)/50)),s.gl);ex.push(s.sm*Math.min(1,Math.max(0,(s.e-2)/10)),s.pf,s.ma,s.rf);ex2.push(s.vu,s.fj,s.rvf,s.ft);ex3.push(s.ka,s.pl,s.rs,s.rfl);map.set(key,i);return i};
  for(let t=0;t<k;t++){const A=f.corners[t],B=f.corners[(t+1)%k],g=[],nb=edgeNb[fid][t],res=Math.min(n,levelOf(nb)),owner=Math.min(fid,nb);
    // Richtung der Kante kanonisch (kleinere Facetten-ID zuerst), damit beide Seiten identisch rechnen
    const flip=owner!==fid,EA=flip?B:A,EB=flip?A:B;
    for(let i=0;i<=n;i++){g[i]=[];for(let j=0;j<=n-i;j++){const a=i/n,b=j/n,c=1-a-b;
      const E=(i+j===n)?{A:EA,B:EB,u:flip?a:b,res,owner}:null;
      g[i][j]=vert(Cc.x*c+A.x*a+B.x*b,Cc.y*c+A.y*a+B.y*b,Cc.z*c+A.z*a+B.z*b,E)}}
    for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){idx.push(g[i][j],g[i+1][j],g[i][j+1]);if(j<n-i-1)idx.push(g[i+1][j],g[i+1][j+1],g[i][j+1])}
    for(let i=n;i>0;i--)edge.push([g[i][n-i],g[i-1][n-i+1]]); // Kante A->B
  }
  const mainIdx=idx.length,mainVerts=pos.length/3;const lp=[];
  for(const [a,b] of edge){ // Schürze nach innen/unten
    const a2=pos.length/3;pos.push(pos[a*3]*.985,pos[a*3+1]*.985,pos[a*3+2]*.985);col.push(col[a*3]*.7,col[a*3+1]*.7,col[a*3+2]*.7);bio.push(bio[a*4],bio[a*4+1],bio[a*4+2],bio[a*4+3]);clim.push(clim[a*4],clim[a*4+1],clim[a*4+2],clim[a*4+3]);fty.push(fty[a*4],fty[a*4+1],fty[a*4+2],fty[a*4+3]);ex.push(ex[a*4],ex[a*4+1],ex[a*4+2],ex[a*4+3]);ex2.push(ex2[a*4],ex2[a*4+1],ex2[a*4+2],ex2[a*4+3]);ex3.push(ex3[a*4],ex3[a*4+1],ex3[a*4+2],ex3[a*4+3]);
    const b2=pos.length/3;pos.push(pos[b*3]*.985,pos[b*3+1]*.985,pos[b*3+2]*.985);col.push(col[b*3]*.7,col[b*3+1]*.7,col[b*3+2]*.7);bio.push(bio[b*4],bio[b*4+1],bio[b*4+2],bio[b*4+3]);clim.push(clim[b*4],clim[b*4+1],clim[b*4+2],clim[b*4+3]);fty.push(fty[b*4],fty[b*4+1],fty[b*4+2],fty[b*4+3]);ex.push(ex[b*4],ex[b*4+1],ex[b*4+2],ex[b*4+3]);ex2.push(ex2[b*4],ex2[b*4+1],ex2[b*4+2],ex2[b*4+3]);ex3.push(ex3[b*4],ex3[b*4+1],ex3[b*4+2],ex3[b*4+3]);
    idx.push(a,a2,b,b,a2,b2);
    lp.push(pos[a*3]*1.0002,pos[a*3+1]*1.0002,pos[a*3+2]*1.0002,pos[b*3]*1.0002,pos[b*3+1]*1.0002,pos[b*3+2]*1.0002);
  }
  return {pos,col,bio,clim,fty,ex,ex2,ex3,idx,lp,mainIdx,mainVerts};
}
const tMat=new THREE.MeshLambertMaterial({vertexColors:true}),lMat=new THREE.LineBasicMaterial({color:0x0b1020,transparent:true,opacity:.2});
function makeGeo(D){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(D.pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(D.col,3));g.setAttribute('bio',new THREE.Float32BufferAttribute(D.bio,4));g.setAttribute('clim',new THREE.Float32BufferAttribute(D.clim,4));g.setAttribute('fty',new THREE.Float32BufferAttribute(D.fty,4));g.setAttribute('ex',new THREE.Float32BufferAttribute(D.ex,4));g.setAttribute('ex2',new THREE.Float32BufferAttribute(D.ex2,4));g.setAttribute('ex3',new THREE.Float32BufferAttribute(D.ex3,4));
  // Normalen nur aus der Oberfläche, Schürzen übernehmen die Normale ihres oberen Punkts
  g.setIndex(D.idx.slice(0,D.mainIdx));g.computeVertexNormals();const nr=g.attributes.normal.array;
  for(let i=D.mainIdx;i<D.idx.length;i+=6){const a=D.idx[i],a2=D.idx[i+1],b=D.idx[i+2],b2=D.idx[i+5];for(let c=0;c<3;c++){nr[a2*3+c]=nr[a*3+c];nr[b2*3+c]=nr[b*3+c]}}
  g.setIndex(D.idx);return g}
function buildTerrain(){
  const t0=performance.now();
  clearTerrain();prepField();cacheColors();
  // Grobe Gesamtkachelung (immer da), aus der fein gerenderte Kacheln ausgeblendet werden
  const P=[],Cl=[],I=[],L=[];coarse={ranges:[],lranges:[]};
  const NR=[],BI=[],CT=[],FT=[],EX=[],EX2=[],EX3=[];levelOf=()=>COARSE;
  for(const f of faces){const D=tileData(f.id,COARSE),o=P.length/3,g=makeGeo(D);
    coarse.ranges[f.id]=[I.length,D.idx.length];coarse.lranges[f.id]=[L.length/3,D.lp.length/3];
    P.push(...D.pos);Cl.push(...D.col);BI.push(...D.bio);CT.push(...D.clim);FT.push(...D.fty);EX.push(...D.ex);EX2.push(...D.ex2);EX3.push(...D.ex3);NR.push(...g.attributes.normal.array);g.dispose();for(const i of D.idx)I.push(i+o);L.push(...D.lp)}
  coarse.full=new Uint32Array(I);
  const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('color',new THREE.Float32BufferAttribute(Cl,3));
  cg.setAttribute('normal',new THREE.Float32BufferAttribute(NR,3));cg.setAttribute('bio',new THREE.Float32BufferAttribute(BI,4));cg.setAttribute('clim',new THREE.Float32BufferAttribute(CT,4));cg.setAttribute('fty',new THREE.Float32BufferAttribute(FT,4));cg.setAttribute('ex',new THREE.Float32BufferAttribute(EX,4));cg.setAttribute('ex2',new THREE.Float32BufferAttribute(EX2,4));cg.setAttribute('ex3',new THREE.Float32BufferAttribute(EX3,4));cg.setIndex(new THREE.BufferAttribute(coarse.full,1));
  coarse.mesh=new THREE.Mesh(cg,tMatS);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(L,3));coarse.lfull=L;
  coarse.lines=new THREE.LineSegments(lg,lMat);
  // Wasser: Terrain-Punkte unter Meeresspiegel liegen auf r=1, Shader färbt nach Tiefe (Attribut clim.z)
  planet.add(coarse.mesh,coarse.lines);terrainDirty=false;
  setTerrainVisible(terrainOn);
  console.log('terrain coarse ms',Math.round(performance.now()-t0));
}
function clearTerrain(){
  if(typeof grass!=='undefined'&&grass){planet.remove(grass);grass.geometry.dispose();grass=null;gCenter.set(9,9,9)}
  if(typeof trees!=='undefined'){for(const t of trees){planet.remove(t);t.geometry.dispose()}trees=[];tCenter.set(9,9,9)}
  if(coarse){planet.remove(coarse.mesh,coarse.lines);coarse.mesh.geometry.dispose();coarse.lines.geometry.dispose();coarse=null}
  for(const t of tiles.values()){tileGrp.remove(t.mesh,t.lines);t.mesh.geometry.dispose();t.lines.geometry.dispose()}tiles.clear();
  if(selLine){planet.remove(selLine);selLine.geometry.dispose();selLine=null}
}
function refreshCoarseIndex(){
  const parts=[];let n=0;for(const f of faces){if(tiles.has(f.id))continue;const [s,c]=coarse.ranges[f.id];parts.push([s,c]);n+=c}
  const out=new Uint32Array(n);let o=0;for(const [s,c] of parts){out.set(coarse.full.subarray(s,s+c),o);o+=c}
  coarse.mesh.geometry.setIndex(new THREE.BufferAttribute(out,1));
  const L=[];for(const f of faces){if(tiles.has(f.id))continue;const [s,c]=coarse.lranges[f.id];for(let i=s*3;i<(s+c)*3;i++)L.push(coarse.lfull[i])}
  coarse.lines.geometry.setAttribute('position',new THREE.Float32BufferAttribute(L,3));
}
// Weiche Überblendung Planet <-> Terrain: fadeA 0 = Planetenmodell, 1 = Terrain; beide sind während des Wechsels sichtbar
let fadeA=0,fadeT=performance.now();const FADE_S=.6;
function setTerrainVisible(on){arrows.visible=!on&&view==='plates';if(selLine)selLine.visible=on;if(reduce)fadeA=on?1:0;applyFade()}
function applyFade(){
  const pv=fadeA<1,tv=fadeA>0;mesh.visible=pv;lines.visible=pv&&showLabels;mesh.material.opacity=1-fadeA;mesh.material.depthWrite=fadeA<.5;lines.material.opacity=.35*(1-fadeA);
  if(coarse){coarse.mesh.visible=tv;coarse.lines.visible=tv&&showLabels}tileGrp.visible=tv;lMat.opacity=.2*fadeA;lMat.visible=showLabels;
}
function fadeTick(){const now=performance.now(),dt=Math.min(.1,(now-fadeT)/1000);fadeT=now;const tg=terrainOn?1:0;
  if(fadeA!==tg)fadeA=tg>fadeA?Math.min(1,fadeA+dt/FADE_S):Math.max(0,fadeA-dt/FADE_S);if(mesh)applyFade()}
const camL=new THREE.Vector3();let lodTick=0;
function updateLOD(){
  if(!terrainOn||!coarse||(lodTick++%6))return;const far=dist>TILE_MAX;
  camL.copy(camera.position);planet.worldToLocal(camL);
  const want=new Map();
  if(!far)for(const f of faces){const d=camL.distanceTo(f.center);for(const [r,n] of LOD)if(d<r+(camL.length()-1)*.6){if(f.center.dot(camL)>0)want.set(f.id,{n,d});break}}
  let changed=false;
  // Nachbarstufe zählt erst, wenn deren Kachel tatsächlich gebaut ist
  levelOf=j=>tiles.has(j)?tiles.get(j).n:COARSE;
  const keyOf=(id,n)=>n+':'+edgeNb[id].map(j=>Math.min(n,want.has(j)?want.get(j).n:COARSE)).join(',');
  for(const [id,t] of tiles)if(!want.has(id)){tileGrp.remove(t.mesh,t.lines);t.mesh.geometry.dispose();t.lines.geometry.dispose();tiles.delete(id);changed=true}
  levelOf=j=>want.has(j)?want.get(j).n:COARSE;
  const todo=[...want].filter(([id,w])=>!tiles.has(id)||tiles.get(id).key!==keyOf(id,w.n)).sort((a,b)=>a[1].d-b[1].d).slice(0,BUILD_PER_FRAME);
  for(const [id,w] of todo){const old=tiles.get(id);if(old){tileGrp.remove(old.mesh,old.lines);old.mesh.geometry.dispose();old.lines.geometry.dispose()}
    const D=tileData(id,w.n),m=new THREE.Mesh(makeGeo(D),tMatS),lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(D.lp,3));
    const l=new THREE.LineSegments(lg,lMat);tileGrp.add(m,l);tiles.set(id,{mesh:m,lines:l,n:w.n,key:keyOf(id,w.n)});changed=true}
  if(changed)refreshCoarseIndex();
}
function updateSelLine(){
  if(selLine){planet.remove(selLine);selLine.geometry.dispose();selLine=null}
  if(selected<0||!coarse)return;
  const f=faces[selected],p=[],d=new THREE.Vector3(),k=f.corners.length;
  for(let t=0;t<k;t++){const A=f.corners[t],B=f.corners[(t+1)%k];for(let i=0;i<=24;i++){const q=A.clone().lerp(B,i/24);d.copy(q).normalize();const s=sample(f.id,d);q.multiplyScalar(scaleOf(Math.max(0,s.e))*1.0003);p.push(q.x,q.y,q.z)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  selLine=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffe27a}));selLine.renderOrder=3;planet.add(selLine);selLine.visible=terrainOn;
}
function terrainTick(){
  const on=terrainOn?dist<T_OFF:dist<T_ON;
  if(on&&terrainDirty)buildTerrain();
  if(on!==terrainOn){terrainOn=on;setTerrainVisible(on)}
  updateLOD();
}

// ---------- Beschriftung der Facetten (Information nie nur über Farbe) ----------
const ABBR={ocean:'OZ',coast:'KÜ',reef:'KR',glacier:'GL',tundra:'TU',taiga:'TA',forest:'WA',grass:'GR',steppe:'ST',desert:'WÜ',savanna:'SA',rain:'RW',swamp:'SM',mangrove:'MA',mount:'GE',plateau:'HP',volcanic:'VU',karst:'KA',fjord:'FJ',river:'FT'};
const BSYM=c=>c>.25?'▲':c<-.25?'▼':'≈'; // konvergent / divergent / Transform
let labelMesh=null,labelTex=null;
function labelText(f){
  switch(view){
    case 'biome':return ABBR[f.biome];
    case 'elev':return (f.elev<0?'−':'')+(Math.abs(f.elev)/1000).toFixed(1);
    case 'temp':return Math.round(f.temp)+'°';
    case 'moist':return f.water?'':Math.round(f.moist*10)*10+'%';
    case 'plates':return (f.plateInfo.cont?'K':'O')+f.plate+(f.bnd?BSYM(f.bnd.conv):'');
  }return '';
}
function buildLabels(){
  if(labelMesh){planet.remove(labelMesh);labelMesh.geometry.dispose();labelTex.dispose();labelMesh=null}
  const txt=faces.map(labelText),uniq=[...new Set(txt.filter(Boolean))],CW=128,CH=64,cols=16,rows=Math.ceil(uniq.length/cols);
  const cv=document.createElement('canvas');cv.width=CW*cols;cv.height=CH*Math.max(1,rows);const cx=cv.getContext('2d');
  cx.font='800 40px "Hanken Grotesk",system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';
  uniq.forEach((t,i)=>{const x=(i%cols)*CW+CW/2,y=Math.floor(i/cols)*CH+CH/2+2;cx.lineWidth=9;cx.strokeStyle='rgba(10,14,28,.9)';cx.strokeText(t,x,y);cx.fillStyle='#fff';cx.fillText(t,x,y)});
  labelTex=new THREE.CanvasTexture(cv);labelTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const P=[],U=[],I=[],e=new THREE.Vector3(),n=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
  const size=Math.sqrt(4*Math.PI/faces.length)*.36;
  faces.forEach((f,fi)=>{const t=txt[fi];if(!t)return;const k=uniq.indexOf(t),u0=(k%cols)/cols,v0=1-(Math.floor(k/cols)+1)/rows*1,u1=u0+1/cols,v1=v0+1/rows;
    let r=terrainOn&&coarse?Math.max(...[f.center,...f.corners.map(c=>c.clone().lerp(f.center,.5).normalize())].map(d=>scaleOf(Math.max(0,sample(f.id,d).e))))+.003:radiusOf(f)+.0012;
    const c=f.center.clone().multiplyScalar(r);e.crossVectors(Math.abs(f.center.y)>.98?X:Y,f.center).normalize();n.crossVectors(f.center,e);
    const s=(f.water&&view==='biome'?size*.75:size)*(terrainOn?.6:1),w=s*Math.max(1,t.length/2.2),h=s*.5;
    const o=P.length/3;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=c.clone().addScaledVector(e,-a*w).addScaledVector(n,b*h);P.push(p.x,p.y,p.z)}
    // u läuft gegen e, damit die Schrift von außen gesehen nicht gespiegelt ist
    U.push(u1,v0,u0,v0,u0,v1,u1,v1);I.push(o,o+1,o+2,o,o+2,o+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  labelMesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:labelTex,transparent:true,depthWrite:false,side:THREE.DoubleSide}));labelMesh.renderOrder=5;
  planet.add(labelMesh);labelsOnFor=terrainOn;
}
let labelsOnFor=null,showLabels=false; // Kürzel, Legende und Facettenlinien: vorerst aus (Schalter „Text“)
function labelTick(){ // in der Nahansicht ausblenden (dort Info per Tippen)
  if(!labelMesh)return;if(labelsOnFor!==terrainOn&&(!terrainOn||coarse))buildLabels();
  labelMesh.visible=showLabels;labelMesh.material.opacity=Math.min(1,Math.max(0,(dist-1.12)/.12));
}
