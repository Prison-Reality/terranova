// (frueher ein Block; jetzt auf Dateien verteilt)
const SIZES=[6,8,9,10,11]; // GP(n,0): Facetten = 10n²+2
// Planetenansicht: ohne Bedienelemente und Texte, Terrain auch weit draußen, GP(11,0)=1212 fest. Alte Werkzeuge mit ?debug
const DEBUG=/[?&]debug/.test(location.search);if(!DEBUG)document.body.classList.add('clean');
// Startwert: jede Sitzung eine neue Welt; ?seed=123 wiederholt eine Welt (Startwert steht kurz unten links und in der Adresse)
// Spielstand (js/14-spielstand.js): lokaler Stand wird hier schon gelesen, damit die Welt gleich mit dem richtigen Startwert entsteht; ?neu = frisch beginnen
const SAVE_V=1,SAVE_KEY='terranova.goldberg.spielstand',NEU_Q=/[?&]neu\b/.test(location.search);let SAVE0=null;try{if(!NEU_Q){const t=localStorage.getItem(SAVE_KEY);const j=t&&JSON.parse(t);if(j&&j.seed&&(j.v||0)<=SAVE_V)SAVE0=j}}catch(e){}
const SEED_Q=/[?&]seed=(\d+)/.exec(location.search);let N=11, seed=SEED_Q?Math.max(1,+SEED_Q[1]%2147483647):SAVE0?SAVE0.seed:1+Math.floor(Math.random()*999999), showPent=false;
try{const u=new URL(location.href);u.searchParams.set('seed',seed);history.replaceState(null,'',u)}catch(e){}
const info=document.getElementById('info');

// ---------- Geometrie: Goldberg-Polyeder als Dual eines geodätischen Ikosaeders ----------
function buildGoldberg(n){
  const t=(1+Math.sqrt(5))/2;
  const V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>new THREE.Vector3(...v).normalize());
  const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  const pts=[],map=new Map(),tris=[];
  const key=v=>`${Math.round(v.x*1e5)},${Math.round(v.y*1e5)},${Math.round(v.z*1e5)}`;
  const idx=v=>{v.normalize();const k=key(v);if(map.has(k))return map.get(k);map.set(k,pts.length);pts.push(v);return pts.length-1};
  for(const [a,b,c] of F){
    const A=V[a],B=V[b],C=V[c],g=[];
    for(let i=0;i<=n;i++){g[i]=[];for(let j=0;j<=n-i;j++){
      const p=A.clone().multiplyScalar((n-i-j)/n).add(B.clone().multiplyScalar(i/n)).add(C.clone().multiplyScalar(j/n));
      g[i][j]=idx(p);}}
    for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
      tris.push([g[i][j],g[i+1][j],g[i][j+1]]);
      if(j<n-i-1)tris.push([g[i+1][j],g[i+1][j+1],g[i][j+1]]);
    }
  }
  // Ecke einer Facette = Schnitt der Tangentialebenen der drei Dreieckspunkte -> Facetten exakt eben
  const corners=tris.map(([a,b,c])=>{
    const A=pts[a],B=pts[b],C=pts[c];
    const bc=new THREE.Vector3().crossVectors(B,C),ca=new THREE.Vector3().crossVectors(C,A),ab=new THREE.Vector3().crossVectors(A,B);
    return bc.add(ca).add(ab).divideScalar(A.dot(new THREE.Vector3().crossVectors(B,C)));
  });
  const vt=pts.map(()=>[]);
  tris.forEach((tr,i)=>tr.forEach(v=>vt[v].push(i)));
  const nb=pts.map(()=>new Set());
  tris.forEach(([a,b,c])=>{nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)});
  const faces=pts.map((p,i)=>{
    const u=new THREE.Vector3(0,1,0);if(Math.abs(p.y)>.9)u.set(1,0,0);
    const e1=new THREE.Vector3().crossVectors(u,p).normalize(),e2=new THREE.Vector3().crossVectors(p,e1);
    const cs=vt[i].map(ti=>corners[ti]).sort((P,Q)=>Math.atan2(P.dot(e2),P.dot(e1))-Math.atan2(Q.dot(e2),Q.dot(e1)));
    return {id:i,center:p,corners:cs,neighbors:[...nb[i]]};
  });
  return faces;
}

const BIOMES={ // 20 Biome laut GDD
  ocean:{n:'Ozean',c:'#24518f'}, coast:{n:'Küste',c:'#3f86c2'}, reef:{n:'Korallenriff',c:'#3cc0c0'},
  glacier:{n:'Gletscher',c:'#eef4f8'}, tundra:{n:'Tundra',c:'#a9b49c'}, taiga:{n:'Taiga',c:'#4d6e4e'},
  forest:{n:'Wald',c:'#3d8a3a'}, grass:{n:'Grasland',c:'#93c255'}, steppe:{n:'Steppe',c:'#c6b866'},
  desert:{n:'Wüste',c:'#e6cc8a'}, savanna:{n:'Savanne',c:'#cfa94f'}, rain:{n:'Regenwald',c:'#1f6b34'},
  swamp:{n:'Sumpf/Moor',c:'#5d7552'}, mangrove:{n:'Mangroven',c:'#3e8a6e'}, mount:{n:'Gebirge',c:'#857a6e'},
  plateau:{n:'Hochplateau',c:'#a8906a'}, volcanic:{n:'Vulkanisch',c:'#5a3a35'}, karst:{n:'Karst',c:'#b9b3a3'},
  fjord:{n:'Fjord',c:'#6f8a9a'}, river:{n:'Flusstal',c:'#6fb85e'}
};
const SEA_FRACTION=.6, EXAG=.045, MAX_M=6000;

function rng(s){return()=>(s=Math.imul(s^s>>>15,2246822507)^Math.imul(s^s>>>13,3266489909),(s>>>0)/4294967296)}
// ---------- Rauschen: 3D-Wertrauschen, mehrere Oktaven ----------
function makeNoise(s){
  const r=rng(s),P=new Uint8Array(512),G=new Float32Array(256);
  for(let i=0;i<256;i++){P[i]=i;G[i]=r()*2-1}
  for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[P[i],P[j]]=[P[j],P[i]]}
  for(let i=0;i<256;i++)P[i+256]=P[i];
  const h=(x,y,z)=>G[P[P[P[x&255]+(y&255)]+(z&255)]],f=t=>t*t*(3-2*t),L=(a,b,t)=>a+(b-a)*t;
  const n=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),v=f(y-Y),w=f(z-Z);
    return L(L(L(h(X,Y,Z),h(X+1,Y,Z),u),L(h(X,Y+1,Z),h(X+1,Y+1,Z),u),v),L(L(h(X,Y,Z+1),h(X+1,Y,Z+1),u),L(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),u),v),w)};
  return (p,oct,fr)=>{let s=0,a=1,t=0;for(let o=0;o<oct;o++){s+=a*n(p.x*fr+o*17.1,p.y*fr+o*9.7,p.z*fr+o*3.3);t+=a;a*=.5;fr*=2}return s/t};
}

// ---------- Kontinentalplatten ----------
const PLATES=14, CONT_SHARE=.4;
function simulatePlates(faces,r,step){
  const F=faces.length,plate=new Int16Array(F).fill(-1),front=[];
  // 1) Platten wachsen zufällig von Startfacetten aus (unregelmäßige Formen)
  const P=[];for(let k=0;k<PLATES;k++){let i;do i=Math.floor(r()*F);while(plate[i]>=0);plate[i]=k;front.push(i);P.push({id:k,size:1})}
  while(front.length){const x=Math.floor(r()*front.length),i=front[x];
    const free=faces[i].neighbors.filter(j=>plate[j]<0);
    if(!free.length){front[x]=front[front.length-1];front.pop();continue}
    const j=free[Math.floor(r()*free.length)];plate[j]=plate[i];P[plate[i]].size++;front.push(j)}
  // 2) Plattentyp und Bewegung (Drehung um zufälligen Euler-Pol)
  const order=[...P].sort(()=>r()-.5);let area=0;
  for(const p of order){p.cont=area<CONT_SHARE*F;if(p.cont)area+=p.size}
  for(const p of P){p.axis=new THREE.Vector3(r()*2-1,r()*2-1,r()*2-1).normalize();p.speed=.5+r();p.base=p.cont?.35+r()*.15:-.45-r()*.1;
    p.hue=p.cont?15+r()*45:195+r()*50}
  const vel=i=>new THREE.Vector3().crossVectors(P[plate[i]].axis,faces[i].center).multiplyScalar(P[plate[i]].speed);
  // 3) Grenzen: Konvergenz = Annäherung der Platten entlang der Verbindungslinie
  const bnd=faces.map(()=>null);
  faces.forEach((f,i)=>{for(const j of f.neighbors){if(plate[j]===plate[i])continue;
    const n=faces[j].center.clone().sub(f.center).normalize();
    const c=vel(i).sub(vel(j)).dot(n); // >0: i bewegt sich auf j zu
    const A=P[plate[i]],B=P[plate[j]];
    let kind,up;
    if(c>.25){ // konvergent
      if(A.cont&&B.cont){kind='Kollision (Gebirge)';up=1.1}
      else if(A.cont&&!B.cont){kind='Subduktion, Gebirgsseite';up=.85}
      else if(!A.cont&&B.cont){kind='Subduktion, Tiefseegraben';up=-.5}
      else{kind='Inselbogen';up=r()<.5?.55:-.3}
    }else if(c<-.25){ // divergent
      if(A.cont&&B.cont){kind='Grabenbruch';up=-.35}else if(!A.cont&&!B.cont){kind='Mittelozeanischer Rücken';up=.25}else{kind='Passiver Rand';up=-.1}
    }else{kind='Transformstörung';up=.08}
    const w=Math.min(1.6,Math.abs(c));
    if(!bnd[i]||Math.abs(up*w)>Math.abs(bnd[i].up*bnd[i].w))bnd[i]={kind,up,w,conv:c}}});
  // 4) Wirkung der Grenzen breitet sich mit Abstand abnehmend ins Platteninnere aus
  const eff=new Float32Array(F),dist=new Float32Array(F).fill(1e9),src=new Int32Array(F).fill(-1),q=[];
  faces.forEach((f,i)=>{if(bnd[i]){dist[i]=0;src[i]=i;q.push(i)}});
  for(let k=0;k<q.length;k++){const i=q[k];for(const j of faces[i].neighbors)if(plate[j]===plate[i]&&dist[j]>dist[i]+1){dist[j]=dist[i]+1;src[j]=src[i];q.push(j)}}
  const WIDTH=.11; // Breite der Gebirgszone in Bogenmaß
  faces.forEach((f,i)=>{if(src[i]<0)return;const b=bnd[src[i]],d=dist[i]*step/WIDTH;eff[i]=b.up*b.w*Math.exp(-d*d)});
  faces.forEach((f,i)=>{f.plate=plate[i];f.bnd=bnd[i];f.plateInfo=P[plate[i]]});
  faces.plates=P;
  return faces.map((f,i)=>P[plate[i]].base+eff[i]);
}

// ---------- Welt: Höhe -> Temperatur -> Feuchte -> Biom ----------
function generateWorld(faces,s){
  const nH=makeNoise(s),nM=makeNoise(s+101),nK=makeNoise(s+202),r=rng(s+303);
  const tmp=new THREE.Vector3();
  // Höhe: Kontinentalplatten (Grundhöhe + Plattengrenzen), Rauschen nur ergänzend
  const step=Math.sqrt(4*Math.PI/faces.length); // Facettenbreite im Bogenmaß
  const raw=simulatePlates(faces,r,step).map((v,i)=>v+.12*nH(faces[i].center,4,3));
  const sorted=[...raw].sort((a,b)=>a-b),sea=sorted[Math.floor(raw.length*SEA_FRACTION)],lo=sorted[0],hi=sorted[sorted.length-1];
  faces.forEach((f,i)=>{const v=raw[i];
    f.elev=v>=sea?Math.pow((v-sea)/(hi-sea),1.4)*MAX_M:-(Math.pow((sea-v)/(sea-lo),.7)*5000+20);
    f.water=v<sea;f.lat=Math.asin(Math.max(-1,Math.min(1,f.center.y)))*180/Math.PI});
  // Temperatur: Breitengrad minus Höhe (6,5 °C pro 1000 m)
  faces.forEach(f=>{f.temp=-25+52*Math.cos(f.lat*Math.PI/180)-(f.water?0:f.elev*.0065)+3*nM(f.center,2,2.5)});
  // Feuchte: Abstand zum Meer (Breitensuche über Nachbarn) + Klimagürtel + Rauschen
  const d=faces.map(f=>f.water?0:Infinity),q=faces.filter(f=>f.water).map(f=>f.id);
  for(let k=0;k<q.length;k++){const i=q[k];for(const j of faces[i].neighbors)if(d[j]===Infinity){d[j]=d[i]+1;q.push(j)}}
  faces.forEach((f,i)=>{const a=Math.abs(f.lat);
    const belt=a<12?.25:a<18?0:a<35?-.35:a<55?.05:a<70?-.05:-.2;
    f.moist=f.water?1:Math.max(0,Math.min(1,.7*Math.exp(-(d[i]-1)*step/.22)+belt+.35*nM(f.center,3,2)));
    f.coastal=!f.water&&f.neighbors.some(j=>faces[j].water)});
  // Abfluss: jede Landfacette entwässert zum tiefsten Nachbarn, Menge aufsummieren
  const order=faces.filter(f=>!f.water).sort((a,b)=>b.elev-a.elev);faces.forEach(f=>f.flow=f.water?0:1+f.moist);
  for(const f of order){let m=null;for(const j of f.neighbors)if(!m||faces[j].elev<m.elev)m=faces[j];if(m&&m.elev<f.elev)m.flow+=f.flow}
  const flowCut=[...order].map(f=>f.flow).sort((a,b)=>b-a)[Math.floor(order.length*.06)]||1e9;
  // Hotspots für Vulkane
  const hot=[0,1,2].map(()=>new THREE.Vector3(r()*2-1,r()*2-1,r()*2-1).normalize());
  faces.forEach(f=>{
    const T=f.temp,M=f.moist,E=f.elev,nd=f.neighbors.map(j=>Math.abs(faces[j].elev-E)).sort((a,b)=>a-b),rough=nd[nd.length>>1]; // Median-Höhendifferenz zu Nachbarn
    let b;
    if(f.water){
      if(T<-12)b='glacier';
      else if(f.neighbors.some(j=>!faces[j].water)||E>-150)b=(T>23&&E>-600)?'reef':'coast';
      else b='ocean';
    }
    else if(T<-15&&E<2600||T<-28)b='glacier';
    else if(E>1400&&hot.some(h=>h.angleTo(f.center)<step*2.2))b='volcanic';
    else if(E>2600)b=rough<E*.3&&f.neighbors.filter(j=>faces[j].elev>E*.6).length>=4?'plateau':'mount'; // Plateau: flach UND von Hochland umgeben
    else if(f.coastal&&T<4&&E>500)b='fjord';
    else if(f.coastal&&T>23&&M>.55&&E<250)b='mangrove';
    else if(f.flow>=flowCut&&E<1500&&T>-2)b='river';
    else if(T<-3)b='tundra';
    else if(T<5)b=M>.35?'taiga':'tundra';
    else if(E<350&&M>.8)b='swamp';
    else if(E>900&&nK(f.center,2,3)>.35&&M>.35)b='karst';
    else if(T<19)b=M<.25?'steppe':M<.5?'grass':'forest';
    else b=M<.2?'desert':M<.45?'savanna':M<.7?'grass':(T>23?'rain':'forest');
    f.biome=b;
  });
  // Flusslauf: jede Flussfacette entwässert zum tiefsten Nachbarn (Segment Mitte → Mitte)
  faces.forEach(f=>{f.down=null;if(f.biome!=='river')return;let m=null;for(const j of f.neighbors)if(!m||faces[j].elev<m.elev)m=faces[j];f.down=m.id});
  // Fließstrecke bis zur Mündung (für die Strömungsrichtung im Shader)
  const dn=f=>{if(f.dn!==undefined)return f.dn;f.dn=0;if(f.down==null)return 0;const g=faces[f.down],L=f.center.distanceTo(g.center);f.dn=L+(g.down!=null&&g.down!==f.id?dn(g):0);return f.dn};faces.forEach(f=>{f.dn=undefined});faces.forEach(dn);
}
