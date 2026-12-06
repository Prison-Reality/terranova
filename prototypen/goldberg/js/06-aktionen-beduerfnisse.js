// ---------- Aktionssystem (Entwurf: docs/aktionssystem-entwurf-v01.md) ----------
// Aktion = Daten (unten), Job = laufende Ausführung je Siedler, Phasen: suchen -> gehen -> arbeiten -> tragen -> abliefern.
// Neue Aktionen (Beeren, Wasser) sind neue Einträge in ACTIONS; der Ablauf in jobTick bleibt gleich.
const ACTIONS={
  feuerholz:{id:'feuerholz',verb:'Sammeln',objekt:'Feuerholz',satz:'{wer} sammelt Feuerholz',
    takt:1.2,kap:4,tempo:.85,haltung:'arm',
    // Ziel: Baum mit Totholz im erkundeten Gebiet, nicht reserviert; Bewertung: Weg hin + halber Weg zurück
    ziel(o,S,t){const P=o.job&&o.job.pref;if(P&&P.n>0&&!P.resv)return P;let best=null,bv=1e9;for(const q of S.dead){if(q.n<=0||q.resv||t-q.bad<30)continue;if(fmAt(q.pos)<.5&&!exploredJS(q.pos))continue;
      const v=o.d.distanceTo(q.stand)+.5*q.stand.distanceTo(S.fire);if(v<bv){bv=v;best=q}}return best},
    hat:q=>q.n>0,
    nimm(q){if(q.n<=0)return false;q.n--;q.sticks.forEach((m,i)=>m.visible=i<q.n);return true},
    wirkung(j,S){S.wood+=j.load;AU.fireBoost=1.5},
    ton:{takt:n=>n%3===0?'crack':'rustle',abliefern:'thud'}},
  // Feuer nachlegen: Scheite vom Holzstapel holen und ins Feuer legen (tags wer frei ist, nachts die Wache)
  nachlegen:{id:'nachlegen',verb:'Nachlegen',objekt:'Feuer',satz:'{wer} legt Holz nach',takt:.7,kap:3,tempo:.95,haltung:'arm',
    ziel(o,S){const q=S.pileSpot;return S.wood>=1&&!q.resv?q:null},hat:()=>settlers.wood>=1,
    nimm(){const S=settlers;if(S.wood<1)return false;S.wood-=1;return true},lager:S=>S.fireStand,
    wirkung(j,S){S.fuel=Math.min(5,S.fuel+j.load);AU.fireBoost=2},
    ton:{takt:()=>'rustle',abliefern:'thud'}}
};
// ---------- Nahrung (Entwurf Kap. 13.2, S4): Beeren, Obst, Pilze, Wurzeln ----------
// Jede Sorte hat eine eigene Form (Beerentraube, Apfel mit Stiel, Hut-Pilz, Wurzel) und eigene Haltung und eigenen Ton; Farbe ist nie das einzige Merkmal
const FOOD={beeren:{t:'Beeren',satt:7},obst:{t:'Obst',satt:14},pilze:{t:'Pilze',satt:10},wurzeln:{t:'Wurzeln',satt:20},brei:{t:'Brei',satt:28},fleisch:{t:'Fleisch',satt:34},braten:{t:'Gebratenes',satt:45}},FOODK=Object.keys(FOOD);
function itemParts(typ,store,gift){
  if(gift&&typ==='beeren')return [[.14,.14,.14,0,0,0,'#1a1020'],[.13,.13,.13,.13,.05,.02,'#1a1020'],[.04,.04,.04,.04,.06,.1,'#f4f0f4'],[.04,.04,.04,.16,.1,.08,'#f4f0f4']]; // giftig: zwei große glänzende Einzelbeeren statt Traube
  if(gift&&typ==='pilze')return [[.07,.36,.07,0,.18,0,'#ece4d0'],[.16,.04,.16,0,.26,0,'#ece4d0'],[.48,.1,.48,0,.38,0,'#9a3020'],[.07,.04,.07,.1,.44,.06,'#f4f1ea'],[.07,.04,.07,-.1,.44,-.04,'#f4f1ea'],[.07,.04,.07,.02,.45,-.13,'#f4f1ea'],[.07,.04,.07,-.06,.44,.12,'#f4f1ea']]; // giftig: hoch, flacher breiter Hut mit Punkten, Ring am Stiel
  if(typ==='beeren')return [[.09,.09,.09,0,0,0,'#2c1830'],[.08,.08,.08,.08,.03,.02,'#3a1c3c'],[.08,.08,.08,.02,.07,-.06,'#26142a'],[.03,.03,.03,.03,.05,.07,'#e0d0e0']];
  if(typ==='obst')return [[.24,.22,.24,0,0,0,'#d0a830'],[.03,.1,.03,0,.15,0,'#4a3220'],[.12,.03,.07,.07,.18,0,'#4f7a2a']];
  if(typ==='pilze')return [[.08,.24,.08,0,.12,0,'#ece4d0'],[.34,.12,.34,0,.25,0,'#8a5a30']];
  if(typ==='braten')return [[.28,.15,.2,0,0,0,'#5a3018'],[.2,.1,.14,.02,.06,0,'#7a4424'],[.06,.03,.16,-.06,.13,0,'#3a1e10'],[.04,.04,.34,0,.02,0,'#ece4d0'],[.07,.07,.07,0,.02,.19,'#ece4d0']]; // gebraten: dunkel mit Röststreifen
  if(typ==='fleisch')return [[.28,.15,.2,0,0,0,'#8a3a30'],[.2,.1,.14,.02,.06,0,'#a85a48'],[.04,.04,.34,0,.02,0,'#ece4d0'],[.07,.07,.07,0,.02,.19,'#ece4d0']]; // Fleischstück mit Knochen
  if(typ==='brei')return [[.3,.14,.3,0,0,0,'#6a4a2a'],[.24,.06,.24,0,.06,0,'#c8a878']]; // Holzschale mit Brei
  return store?[[.08,.34,.08,0,.04,0,'#b07a3a',1.45],[.05,.16,.05,.06,.04,.14,'#9a6a30',1.0]]  // Wurzel (im Lager)
    :[[.3,.16,.3,0,.08,0,'#4a6a2a'],[.04,1.05,.04,0,.55,0,'#6a7a3a'],[.34,.07,.34,0,1.08,0,'#ece8d8'],[.22,.12,.09,.1,.14,0,'#557a30']]} // Pflanze mit weißer Dolde (Wurzel darunter)
function foodTotal(S){let n=0;for(const k of FOODK)n+=S.food[k];return n}
function hunF(o){const m=Math.max(o.hun,o.dur||0);let f=m>85?.5:m>50?.8:1;if(o.mud>85)f*=.85;if(o.kalt>85)f*=.85;if(o.krank>50)f*=.7;return f} // Hungrig/durstig -20 %, sehr -50 % (GDD); müde, frierend langsamer
// ---------- Bedürfnisse (0 = erfüllt, 100 = kritisch): Hunger, Durst, Müdigkeit, Kälte, Angst, Einsamkeit, Nähe (Fortpflanzung) ----------
const NEEDS=[['hun','hungrig'],['dur','durstig'],['mud','müde'],['kalt','friert'],['angst','hat Angst'],['allein','fühlt sich allein'],['nahe','sehnt sich nach Nähe'],['krank','krank']];
const cl=v=>Math.min(100,Math.max(0,v));
function needInit(o,S){const r=S.rnd;if(o.hun==null)o.hun=20+r()*20;o.dur=20+r()*20;o.mud=10+r()*15;o.kalt=0;o.angst=5;o.krank=0;o.allein=10+r()*20;o.nahe=o.kind==='kind'?0:30+r()*30}
function needTick(o,S,dt,night){const g=dt*(night?NIGHT_FF:1),sl=o.st==='sleep'||o.st==='nap',kid=o.kind==='kind',fd=o.d.distanceTo(S.fire),warm=fd<.0014&&(S.fl>.1||(S.wsN||0)>=2),ws=(S.wsN||0)/3;
  let nn=1;for(const q of S.list)if(q!==o){const v=q.d.distanceTo(o.d);if(v<nn)nn=v}
  o.dur=cl(o.dur+g*85/DAY*(sl?.5:1)*(kid?.6:1)); // Durst: schneller als Hunger
  o.mud=cl(o.mud+(sl?-g*(o.st==='nap'?1.6:100/(DAY*.25)*1.2):g*80/(DAY*.75)*(o.st==='sit'?.5:1))); // Müdigkeit: tagsüber steigend, Schlaf baut ab
  o.kalt=cl(o.kalt+(night?(warm?-2:.8*(1-.6*ws)):-.5)*g); // Kälte: nachts fern vom Feuer oder ohne Feuer
  o.angst=cl(o.angst+(night&&S.danger?2*(1-.3*ws)*(invN('speer')?.5:1):nn>.006&&fd>.01?.15:-.6*(1+ws))*g); // Angst: Wölfe, allein weit draußen
  o.allein=cl(o.allein+(nn>.004?.12:nn<.0015||o.st==='sit'||o.st==='sleep'?-.6:0)*g); // Einsamkeit: lange ohne andere
  if(!kid)o.nahe=cl(o.nahe+g*22/DAY);healthTick(o,S,g)} // Nähe: wächst langsam, erfüllt durch Zweisamkeit
function needOk(o){return o.hun<60&&o.dur<60&&o.kalt<60&&o.angst<50&&(o.krank||0)<40}
function krTxt(o){const w=o.wounds||[];return w.some(x=>x.inf)?'Wunde entzündet':(o.gift||0)>w.reduce((s,x)=>s+x.v,0)?'vergiftet':'verletzt'}
const NEED_SEHR={hun:'sehr hungrig',dur:'sehr durstig',mud:'sehr müde',kalt:'friert sehr',angst:'hat große Angst',allein:'fühlt sich sehr allein',nahe:'sehnt sich sehr nach Nähe',krank:'sehr krank'};
function hunTxt(o){const L=NEEDS.filter(([k])=>o[k]>50).sort((a,b)=>o[b[0]]-o[a[0]]).slice(0,2).map(([k,t])=>k==='krank'?krTxt(o):(o[k]>85?NEED_SEHR[k]:t));return L.length?L.join(', '):'zufrieden'}
function foodShow(q){q.m.geometry.setDrawRange(0,q.n*q.per);q.g.visible=q.n>0&&!!q.seen}
// Nebel: Fundstellen, Rohstoffe und Totholz erst zeigen, wenn ihr Ort aufgedeckt ist (halbe Sekunde Takt)
function fogVisTick(S,t){if(t-(S.fvT||0)<.5)return;S.fvT=t;const seen=d=>fmAt(d)>.3||exploredJS(d);
  for(const q of S.srcs||[]){if(!q.seen&&seen(q.pos)){q.seen=true;foodShow(q)}else if(!q.seen)q.g.visible=false}
  for(const q of S.mats||[]){if(!q.seen&&seen(q.pos))q.seen=true;q.g.visible=q.n>0&&!!q.seen}
  for(const q of S.dead||[]){if(!q.seen&&seen(q.pos))q.seen=true;q.sticks[0].parent.visible=!!q.seen}}
function foodStore(S){for(const k of FOODK){const m=S.fs[k];m.geometry.setDrawRange(0,Math.min(10,Math.ceil(S.food[k]/2))*m.userData.per)}}
function foodSetup(S){const B=S.B,fire=S.fire,rnd=S.rnd,ff=S.ff,mk=(geo,p)=>{const m=new THREE.Mesh(geo,animMat);m.frustumCulled=false;p.add(m);return m};
  S.food={beeren:6,obst:3,pilze:0,wurzeln:2,brei:0,fleisch:0,braten:0};S.store={};for(const k of FOODK)S.store[k]=Array.from({length:S.food[k]},()=>({d:0,g:false}));S.known={};S.srcs=[];
  const geoOf=(typ,offs,store,gift)=>{const parts=[];for(const [x,y,z] of offs)for(const p of itemParts(typ,store,gift))parts.push([p[0],p[1],p[2],p[3]+x,p[4]+y,p[5]+z,p[6],p[7]]);return partsGeo(parts)};
  const add=(typ,pos,stand,offs,regen,gift)=>{const g=new THREE.Group();S.G.add(g);const m=mk(geoOf(typ,offs,false,gift),g);g.scale.setScalar(.0005);placeAnimal({g},pos,B[0].clone(),0);
    const q={typ,pos,stand,n:offs.length,max:offs.length,m,g,per:m.geometry.attributes.position.count/offs.length,resv:null,bad:-99,regen,gift:!!gift};S.srcs.push(q);return q};
  const ok=d=>walkable(d,faceOf(d,ff),null,1);
  const standAt=(c,r)=>{for(let k=0;k<10;k++){const a=rnd()*6.283,d=offsetDir(c,B,Math.cos(a)*r,Math.sin(a)*r);if(ok(d))return d}return null};
  for(const tr of startProps.trees){if(tr.d.distanceTo(fire)>.032)continue;const H=tr.m[1]/.0005,W=tr.m[3];
    if(tr.k===7&&rnd()<.5){const st=standAt(tr.d,.52*tr.m[1]*W+.00013);if(!st)continue;const offs=[],n=6+Math.floor(rnd()*4); // Beerenbusch: Trauben außen am Busch
      const gf=rnd()<.2;for(let i=0;i<(gf?n>>1:n);i++){const a=rnd()*6.283,r=(.46+.1*rnd())*H*W;offs.push([Math.cos(a)*r,(.25+.32*rnd())*H,Math.sin(a)*r])}add('beeren',tr.d,st,offs,2,gf)}
    else if(tr.k===0&&rnd()<.5){const offs=[],n=4+Math.floor(rnd()*3); // Obstbaum: Äpfel unter dem Kronenrand, in Reichweite
      for(let i=0;i<n;i++){const a=rnd()*6.283,r=(.27+.1*rnd())*H*W;offs.push([Math.cos(a)*r,(.34+.06*rnd())*H,Math.sin(a)*r])}const st=standAt(tr.d,.3*tr.m[1]*W+.0001);if(st)add('obst',tr.d,st,offs,1)}
    if(tr.k<=1&&rnd()<.4){const a=rnd()*6.283,c=offsetDir(tr.d,B,Math.cos(a)*.00045,Math.sin(a)*.00045);if(!ok(c))continue; // Pilze am Baumfuß
      const offs=[],n=3+Math.floor(rnd()*3);for(let i=0;i<n;i++)offs.push([(rnd()-.5)*.5,0,(rnd()-.5)*.5]);const st=standAt(c,.00024);if(st)add('pilze',c,st,offs,1,rnd()<.3)}}
  for(let k=0,m=0;k<80&&m<12;k++){const a=rnd()*6.283,r=.003+rnd()*.024,c=offsetDir(fire,B,Math.cos(a)*r,Math.sin(a)*r); // Wurzelpflanzen auf offener Wiese
    if(!ok(c)||startProps.occ.some(q=>q.distanceTo(c)<.0004))continue;const st=standAt(c,.00026);if(!st)continue;const offs=[],n=2+Math.floor(rnd()*2);for(let i=0;i<n;i++)offs.push([(rnd()-.5)*.7,0,(rnd()-.5)*.7]);add('wurzeln',c,st,offs,.5);m++}
  // Vorratsplatz am Feuer: großes Blatt, je Sorte ein Haufen mit eigener Form (gegenüber dem Holzstapel)
  let spot=null;for(let k=0;k<12&&!spot;k++){const v=S.pile.clone().sub(fire),a=Math.PI+(k%2?1:-1)*Math.ceil(k/2)*.35,b0=v.dot(B[0]),b1=v.dot(B[1]),ca=Math.cos(a),sa=Math.sin(a),d=offsetDir(fire,B,(b0*ca-b1*sa),(b0*sa+b1*ca));if(ok(d))spot=d}
  spot=spot||offsetDir(fire,B,-.0014,0);S.foodSpot=spot;S.foodStand=spot.clone().lerp(fire,.00045/spot.distanceTo(fire)).normalize();
  const fg=new THREE.Group();S.G.add(fg);mk(partsGeo([[1.5,.05,1.0,0,.02,0,'#56702e'],[.08,.05,1.05,0,.05,0,'#6c8a3a'],[1.1,.04,.12,0,.04,.25,'#4c6428']]),fg);S.fs={};
  const heap=i=>[Math.cos(i*2.4)*.09*Math.sqrt(i),.07+.07*Math.floor(i/4),Math.sin(i*2.4)*.09*Math.sqrt(i)];
  [['beeren',-.38,-.2],['obst',.38,-.2],['pilze',-.38,.24],['wurzeln',.38,.24],['brei',0,.02],['fleisch',0,-.46],['braten',0,.46]].forEach(([k,x,z])=>{const offs=[];for(let i=0;i<10;i++){const h=heap(i);offs.push([x+h[0],h[1]-.04,z+h[2]])}const m=mk(geoOf(k,offs,true),fg);m.userData.per=m.geometry.attributes.position.count/10;S.fs[k]=m});
  waterSetup(S);matSetup(S);S.buzz=[];for(let i=0;i<7;i++){const m=new THREE.Group();fg.add(m);mk(partsGeo([[.05,.045,.1,0,0,-.01,'#1a1612'],[.045,.04,.04,0,.005,.055,'#2a2018'],[.022,.022,.022,.018,.012,.07,'#7a2a1a'],[.022,.022,.022,-.018,.012,.07,'#7a2a1a']]),m);
    const wg=new THREE.MeshBasicMaterial({color:0xe8eef0,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}),wl=[];for(const sd of [-1,1]){const w=new THREE.Mesh(new THREE.CircleGeometry(.05,8),wg);w.scale.set(1,.45,1);w.rotation.x=-Math.PI/2;w.position.set(sd*.045,.03,-.02);const pv=new THREE.Group();pv.position.set(sd*.01,.02,0);w.position.x=sd*.04;pv.add(w);m.add(pv);wl.push(pv)}
    m.userData.w=wl;m.userData.ph=Math.random()*6;m.visible=false;S.buzz.push(m)}
  {const dg=new THREE.Group();fg.add(dg);for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.55,.025,4,14,Math.PI),animMat);r.geometry=r.geometry.toNonIndexed();const c=[],col=new THREE.Color(i%2?'#8a7448':'#a8905e');for(let k=0;k<r.geometry.attributes.position.count;k++)c.push(col.r,col.g,col.b);r.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));r.scale.set(1.3,.8,1);r.position.set(0,.02,-.4+i*.2);dg.add(r)}
    for(const x of [-.5,0,.5]){const r=new THREE.Mesh(new THREE.TorusGeometry(.5,.02,4,14,Math.PI),animMat);r.geometry=r.geometry.toNonIndexed();const c=[],col=new THREE.Color('#7a6440');for(let k=0;k<r.geometry.attributes.position.count;k++)c.push(col.r,col.g,col.b);r.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));r.rotation.y=Math.PI/2;r.scale.set(.85,.8,1);r.position.x=x*1.2;dg.add(r)}dg.visible=false;S.deckelG=dg}fg.scale.setScalar(.0005*1.8);grassMat.uniforms.camp.value.set(fire.x,fire.y,fire.z,.0026);placeAnimal({g:fg},spot,fire.clone().sub(spot).normalize(),0);foodStore(S)}
// Wasserstellen: Ufer des Tümpels und des Bachs, wo man knien kann
function waterSetup(S){const F=startFx,B=S.B,ok=d=>walkable(d,faceOf(d,S.ff),null,1);S.wells=[];
  for(let k=0;k<10;k++){const a=k/10*6.283,st=offsetDir(F.pond,B,Math.cos(a)*F.pr*1.75,Math.sin(a)*F.pr*1.75);if(ok(st))S.wells.push({pos:offsetDir(F.pond,B,Math.cos(a)*F.pr*1.05,Math.sin(a)*F.pr*1.05),stand:st})}
  for(let i=0;i<F.pts.length&&S.wells.length<24;i+=5){const p=F.pts[i];for(let k=0;k<8;k++){const a=k/8*6.283,d=offsetDir(p,B,Math.cos(a)*.00038,Math.sin(a)*.00038);if(ok(d)&&Math.abs(streamDist(d))>.00018){S.wells.push({pos:p,stand:d});break}}}}
// Nachwachsen je Spieltag: Beeren schnell, Obst langsam, Wurzeln selten
function foodDay(S){if(!S.srcs)return;for(const q of S.srcs){if(q.n<q.max&&S.rnd()<q.regen){q.n=Math.min(q.max,q.n+Math.max(1,Math.round(q.regen)));foodShow(q)}}}
// Essen: die reichlichste Sorte zuerst; satt macht je nach Sorte unterschiedlich
const SHELF={beeren:2,obst:4,pilze:1,wurzeln:6,brei:1,fleisch:2,braten:4}; // Tage, bis es verdirbt
function eatOne(o,S){if(typeof hint==='function'&&S.food.fleisch>0)hint('feuer+fleisch',.6,o);if(typeof hint==='function'&&badKinds(S).length)hint('fasern+holz+schnur',.5,o);let k=null,best=-1;for(const c of FOODK){const a=S.store[c];if(!a.length)continue;const fresh=a.some(x=>S.day-x.d<=shelf(c));const v=a.length+(fresh?100:0);if(v>best){best=v;k=c}}if(!k)return false;
  const a=S.store[k];let i=a.findIndex(x=>S.day-x.d<=shelf(k));if(i<0)i=0;const it=a.splice(i,1)[0];S.food[k]=a.length;o.hun=Math.max(0,o.hun-FOOD[k].satt);o.eatA=.9;o.ate=k;learn('iss:'+k);auSfx('munch',o.d);foodStore(S);
  if(it.g){o.gift=Math.min(100,(o.gift||0)+(k==='pilze'?60:40));if(!S.known[k]){S.known[k]=true;a.splice(0,a.length,...a.filter(x=>!x.g));S.food[k]=a.length;foodStore(S);evt(o.name+' hat giftige '+FOOD[k].t+' gegessen und ist krank. Die Gruppe kennt sie jetzt und lässt sie stehen','kreuz')}else evt(o.name+' hat giftige '+FOOD[k].t+' erwischt','kreuz');auSfx('ouch',o.d)}
  else if(S.day-it.d>shelf(k)&&Math.random()<.45){o.gift=Math.min(100,(o.gift||0)+30);evt(o.name+' hat Verdorbenes gegessen und hat Bauchweh','kreuz');learn('verdorben');if(typeof hint==='function')hint('fasern+holz+schnur',2,o)}
  return true}
// Gesundheit: Wunden (Kratzer, Stürze) heilen, können sich entzünden; Gift baut sich ab. krank = Summe (0..100)
function hurt(o,v,why){(o.wounds=o.wounds||[]).push({v,inf:false,day:settlers.day});auSfx('ouch',o.d);learn(why==='sturz'?'sturz':'wunde');if(why==='sturz'){evt(o.name+' ist gestürzt und hat sich verletzt','kreuz');if(o.job)jobEnd(o);o.st='nap';o.tm=4}if(v>=25&&typeof downNow==='function')downNow(o)}
function healthTick(o,S,g){const rest=o.st==='nap'||o.st==='sleep'||o.st==='sit';let k=0;
  if(o.wounds){for(const w of o.wounds){w.v+=(w.inf?18:-30*(rest?2:1))/DAY*g;k+=w.v*(w.inf?2:1)}const n0=o.wounds.length;o.wounds=o.wounds.filter(w=>w.v>0);if(o.wounds.length<n0)learn('heilt')}
  if(o.gift){o.gift=Math.max(0,o.gift-60/DAY*g*(rest?1.5:1));k+=o.gift}o.krank=cl(k)}
function healthDay(S){for(const o of S.list)for(const w of o.wounds||[]){if(!w.inf&&S.day-w.day>=1&&Math.random()<.3){w.inf=true;learn('entzuendet');evt('Die Wunde von '+o.name+' hat sich entzündet','kreuz')}else if(w.inf&&Math.random()<.3)w.inf=false}
  for(const k of FOODK){const a=S.store[k],n=a.length;S.store[k]=a.filter(x=>S.day-x.d<=shelf(k)+1);S.food[k]=S.store[k].length;if(n>S.food[k])foodStore(S)}} // Vergammeltes wird weggeworfen
// Fliegen über Verdorbenem: Körper mit Augen, zwei schlagende Flügel, Zickzackflug, landen kurz, summen
const SPOT={beeren:[-.38,-.2],obst:[.38,-.2],pilze:[-.38,.24],wurzeln:[.38,.24],brei:[0,.02],fleisch:[0,-.46],braten:[0,.46]};
function tossBad(S,who){let n=0;for(const k of FOODK){const a=S.store[k],m=a.length;S.store[k]=a.filter(x=>S.day-x.d<=shelf(k));n+=m-S.store[k].length;S.food[k]=S.store[k].length}if(n){foodStore(S);auSfx('rustle',S.foodSpot);evt((who?who+' wirft':'Verdorbenes weggeworfen:')+(who?' '+n+' verdorbene Stücke weg':' '+n+' Stück'),'beere',S.foodSpot)}return n}
function badKinds(S){return FOODK.filter(k=>S.store[k].some(x=>S.day-x.d>shelf(k)))}
function fliesTick(S,t){const bad=badKinds(S),cov=invN('deckel')>0;if(S.deckelG)S.deckelG.visible=cov;const n=bad.length?Math.min(S.buzz.length,(cov?2:3)+bad.length*2):0;
  S.buzz.forEach((m,i)=>{const on=i<n;m.visible=on;if(!on)return;const U=m.userData,c=SPOT[bad[i%bad.length]],cyc=(t*.35+U.ph)%4,sit=cyc<.9;
    if(sit){m.position.set(c[0]+Math.cos(U.ph*3)*.08,.13,c[1]+Math.sin(U.ph*3)*.08);U.w[0].rotation.z=.25;U.w[1].rotation.z=-.25;m.rotation.y+=Math.sin(t*3+i)*.02}
    else{const a=t*(4.2+i*.6)+U.ph*2,r=.18+.1*Math.sin(t*2.3+i),x=c[0]+Math.cos(a)*r+.05*Math.sin(t*17+i),z=c[1]+Math.sin(a*1.31)*r+.05*Math.cos(t*13+i),y=.22+.12*Math.sin(t*5+i)+.04*Math.sin(t*23+i);
      const px=m.position.x,pz=m.position.z;m.position.set(x,y,z);if(Math.abs(x-px)+Math.abs(z-pz)>1e-4)m.rotation.y=Math.atan2(x-px,z-pz);const f=Math.sin(t*90+i)*.9;U.w[0].rotation.z=f;U.w[1].rotation.z=-f}});
  if(n&&S.wk&&S.wk.has('verdorben')&&t>(S.tossT||(S.tossT=t+40))){S.tossT=t+40;const q=S.list.find(o=>o.st==='sit'&&o.kind!=='kind');if(q&&Math.random()<.5)tossBad(S,q.name)} // wer weiß, dass es krank macht, räumt abends Verdorbenes weg
  if(n&&t>(S.buzzT||0)){S.buzzT=t+2.5+Math.random()*3;auSfx('summen',S.foodSpot)}}
function toolHand(o,S){if(o.schmuck&&(!o.smM||o.smM.parent!==o.limbs.torso)){o.smM=new THREE.Mesh(shapeGeo(shapeAt('schmuck',0,.5,.13).map(p=>(p[8]=(p[8]||0)+.25,p))),animMat);o.smM.frustumCulled=false;o.limbs.torso.add(o.smM)}
  if(o.tool&&(o.st==='sit'||o.st==='sleep'||o.st==='nap'||o.down||o.res))o.tool=null;
  // Schwangerschaft: Bauch wächst sichtbar bis zur Geburt
  if(o.due&&!o.bellyM){o.bellyM=new THREE.Mesh(partsGeo([[.3,.3,.26,0,0,0,o.tunC||'#8a5a3a']]),animMat);o.bellyM.position.set(0,.16,.1);o.bellyM.frustumCulled=false;o.limbs.torso.add(o.bellyM)}
  if(o.bellyM){const s0=o.dueS!=null?o.dueS:o.due-4,u=o.due?Math.min(1,Math.max(.15,(S.clock/DAY+.08-s0)/Math.max(1,o.due-s0))):0;o.bellyM.visible=u>0;o.bellyM.scale.set(.5+.6*u,.5+.6*u,.3+1*u)}
  if(o.torch&&!o.thF){const g=new THREE.Group(),st=new THREE.Mesh(shapeGeo([['cyl',.05,.7,.05,0,-.05,0,'#6a4a2a'],['cyl',.08,.12,.08,0,.3,0,'#3a2a1a']]),animMat);g.add(st);const fl=new THREE.Mesh(new THREE.ConeGeometry(.09,.3,6),new THREE.MeshBasicMaterial({color:0xffb040,transparent:true,opacity:.9,depthWrite:false}));fl.position.y=.5;g.add(fl);
    const fl2=new THREE.Mesh(new THREE.ConeGeometry(.05,.18,5),new THREE.MeshBasicMaterial({color:0xfff0a0}));fl2.position.y=.45;g.add(fl2);g.position.set(0,-.2,.05);g.userData.f=[fl,fl2];o.limbs.armL[2].add(g);o.thF=g}
  if(o.thF){o.thF.visible=!!o.torch;if(o.torch){const k=performance.now()*.001;o.thF.userData.f.forEach((f,i)=>{f.scale.set(1+.15*Math.sin(k*17+i),1+.3*Math.sin(k*11+i*2)+.2*Math.sin(k*23),1)})}}
  // Werkzeug in der rechten Hand: dieselbe Form wie in der Ablage
  const j=o.job,ar=j&&j.ph==='arbeiten'?j.a.id:null,kind=o.hunt&&o.hunt.ph==='pirsch'&&huntWeapon()?huntWeapon():o.tool?o.tool:ar==='kombinieren'&&invN('faustkeil')>0?'faustkeil':o===S.guard&&invN('speer')>0&&o.st==='sit'?'speer':j&&j.a.id==='wasser'?(j.load>0?'wasser':'beutel'):null;
  if(!kind){if(o.thM)o.thM.visible=false;return}const wr=o.limbs.armR[2];if(!o.thM||o.thM.parent!==wr||o.thK!==kind){if(o.thM&&o.thM.parent)o.thM.parent.remove(o.thM);
    const off={faustkeil:[0,-.2,.05],grabstock:[0,-.2,.05],speer:[0,.3,.05],beutel:[0,-.34,0],korb:[0,-.36,0],wasser:[0,-.36,0]}[kind];
    o.thM=new THREE.Mesh(shapeGeo(shapeAt(kind,...off).map(p=>(kind==='beutel'||kind==='wasser'?(p[5]-=.13,p):p))),animMat);o.thM.frustumCulled=false;wr.add(o.thM);o.thK=kind}o.thM.visible=true}
// Zeichen über dem Kopf bei starkem Hunger: leere Schale mit hellem Rand, pulsiert (Form, nicht Farbe)
const HM_MAT=new THREE.MeshBasicMaterial({vertexColors:true,depthTest:false,transparent:true});
const NEED_GEO={},W_='#f4f1ea',D_='#2a2018',NEED_SYM={ // Form je Bedürfnis: Schale, Tropfen, Schlafblasen, Eiskreuz, Ausrufezeichen, zwei Köpfe (einer fehlt)
  hun:[[.5,.2,.5,0,0,0,W_],[.38,.1,.38,0,.07,0,D_],[.16,.1,.16,0,-.12,0,W_]],dur:[[.32,.4,.32,0,0,0,W_],[.14,.22,.14,0,.26,0,W_],[.12,.16,.06,0,0,.15,D_]],
  mud:[[.14,.14,.14,-.22,-.16,0,W_],[.2,.2,.2,0,.04,0,W_],[.28,.28,.28,.24,.3,0,W_]],kalt:[[.56,.07,.07,0,0,0,W_],[.07,.56,.07,0,0,0,W_],[.07,.07,.56,0,0,0,W_],[.14,.14,.14,0,0,0,D_]],
  angst:[[.12,.42,.12,0,.14,0,W_],[.14,.14,.14,0,-.22,0,W_]],krank:[[.56,.18,.14,0,0,0,W_],[.18,.56,.14,0,0,0,W_],[.1,.1,.16,0,0,.04,D_]],allein:[[.2,.2,.2,-.22,.1,0,W_],[.3,.24,.2,-.22,-.15,0,W_],[.2,.2,.2,.22,.1,0,D_],[.3,.24,.2,.22,-.15,0,D_]]};
// Müdigkeit: Denkblasen. Zwei kleine Blasen und eine Wolke mit „Zzz“ entstehen nacheinander klein, wachsen und zerplatzen in derselben Reihenfolge
let ZZ_TEX=null; // Billboards (immer zur Kamera): Blase, Blase, Wolke mit „Zzz“; dunkler Rand für Kontrast
function zzTex(){const mk=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineWidth=6;x.strokeStyle='#2a2018';x.fillStyle='#f4f1ea';draw(x);const t=new THREE.CanvasTexture(c);return t};
  const circ=x=>{x.beginPath();x.arc(32,32,26,0,7);x.fill();x.stroke()};
  const cloud=x=>{x.beginPath();for(const [cx,cy,r] of [[64,70,34],[108,62,40],[156,70,34],[86,44,30],[132,42,32]])x.moveTo(cx+r,cy),x.arc(cx,cy,r,0,7);x.stroke();x.beginPath();for(const [cx,cy,r] of [[64,70,34],[108,62,40],[156,70,34],[86,44,30],[132,42,32]])x.moveTo(cx+r,cy),x.arc(cx,cy,r,0,7);x.fill();
    x.fillStyle='#2a2018';x.font='bold 44px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Zzz',110,64)};
  return [mk(64,64,circ),mk(220,120,cloud)]}
function zzMark(o,t,on){if(!on){if(o.zz)o.zz.visible=false;return}
  if(!o.zz||o.zz.parent!==o.g){ZZ_TEX=ZZ_TEX||zzTex();const g=new THREE.Group();o.g.add(g);o.zz=g;o.zzP=[];const up=o.kind==='kind'?.4:0;
    [[.12,2.15,.22,.22,0],[.28,2.45,.34,.34,0],[.5,2.95,1.1,.6,1]].forEach(([x,y,w,h,k])=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ZZ_TEX[k],depthTest:false,transparent:true}));m.position.set(x,y+up,0);m.userData.s=[w,h];m.renderOrder=904;m.frustumCulled=false;g.add(m);o.zzP.push(m)});o.zzT=t}
  o.zz.visible=true;const c=((t-o.zzT)%3.4+3.4)%3.4; // Zyklus: entstehen 0 / .45 / .9 s, wachsen .4 s, zerplatzen ab 2.1 / 2.35 / 2.6 s
  o.zzP.forEach((m,i)=>{const b=i*.45,e=2.1+i*.25;let s=0;if(c>=b&&c<e){const u=Math.min(1,(c-b)/.4);s=u<1?u*u*(3-2*u):1+.04*Math.sin(t*4+i)}else if(c>=e&&c<e+.12){s=1.25*(1-(c-e)/.12)}
    const [w,h]=m.userData.s;m.scale.set(Math.max(.001,w*s),Math.max(.001,h*s),1);m.visible=s>.01})}
function hunMark(o,t,vis){let k=null,mx=85;for(const n in NEED_SYM)if(o[n]>mx){mx=o[n];k=n}const on=vis&&k&&o.st!=='sleep';
  zzMark(o,t,on&&k==='mud');if(on&&k==='mud'){if(o.hm)o.hm.visible=false;return}
  if(!on){if(o.hm)o.hm.visible=false;return}
  if(!o.hm||o.hm.parent!==o.g){o.hm=new THREE.Mesh(new THREE.BufferGeometry(),HM_MAT);o.hm.frustumCulled=false;o.hm.renderOrder=902;o.g.add(o.hm);o.hmK=null}
  if(o.hmK!==k){o.hm.geometry=NEED_GEO[k]||(NEED_GEO[k]=partsGeo(NEED_SYM[k]));o.hmK=k}
  o.hm.visible=true;o.hm.position.set(0,2.55+(o.kind==='kind'?.4:0),0);o.hm.scale.setScalar(1+.15*Math.sin(t*3))}
for(const [id,c] of Object.entries({beeren:{takt:.75,kap:6,haltung:'pflücken',ton:'pluck',doing:['geht zu Beeren','pflückt Beeren','bringt Beeren ans Feuer']},
  obst:{takt:1.1,kap:4,haltung:'hoch',ton:'snap',doing:['geht zum Obstbaum','pflückt Obst','bringt Obst ans Feuer']},
  pilze:{takt:.9,kap:5,haltung:'bücken',ton:'pop',doing:['geht zu Pilzen','sammelt Pilze','bringt Pilze ans Feuer']},
  wurzeln:{takt:2.2,kap:3,haltung:'graben',ton:'dig',doing:['geht zu Wurzeln','gräbt Wurzeln aus','bringt Wurzeln ans Feuer']}}))
  ACTIONS[id]={id,food:true,verb:'Sammeln',objekt:FOOD[id].t,satz:'{wer} sammelt '+FOOD[id].t,takt:c.takt,kap:c.kap,tempo:.92,haltung:c.haltung,doing:c.doing,
    ziel(o,S,t){const P=o.job&&o.job.pref;if(P&&P.n>0&&!P.resv&&P.typ===id&&!(P.gift&&S.known[id]))return P;let best=null,bv=1e9;for(const q of S.srcs){if(q.typ!==id||q.n<=0||q.resv||t-q.bad<30||q.gift&&S.known[id])continue;if(fmAt(q.pos)<.5&&!exploredJS(q.pos))continue;
      const v=o.d.distanceTo(q.stand)+.5*q.stand.distanceTo(S.fire);if(v<bv){bv=v;best=q}}return best},
    hat:q=>q.n>0,nimm(q){if(q.n<=0)return false;q.n--;foodShow(q);return true},lager:S=>S.foodStand,ablage:S=>S.foodSpot,
    wirkung(j,S){const it=j.items||[];for(let i=0;i<j.load;i++)S.store[id].push({d:S.day,g:!!it[i]});j.items=[];S.food[id]=S.store[id].length;foodStore(S)},ton:{takt:()=>c.ton,abliefern:'plop'}};
// Essen tagsüber, wenn jemand sehr hungrig ist: zum Vorrat gehen und dort essen
ACTIONS.essen={id:'essen',verb:'Essen',objekt:'Nahrung',satz:'{wer} isst',takt:2.4,kap:1,tempo:1,haltung:'essen',direkt:true,
  ziel(o,S){return foodTotal(S)>0?{pos:S.foodSpot,stand:S.foodStand,resv:null}:null},hat:()=>foodTotal(settlers)>0,nimm:()=>true,lager:S=>S.foodStand,ablage:S=>S.foodSpot,
  wirkung(j,S,o){eatOne(o,S);if(o.hun>40)eatOne(o,S)},ton:{takt:()=>'munch',abliefern:'munch'}};
// Trinken am Tümpel oder Bach: hinknien, mit der Hand schöpfen; Kinder in der Nähe trinken mit
ACTIONS.trinken={id:'trinken',verb:'Trinken',objekt:'Wasser',satz:'{wer} trinkt',takt:3,kap:1,tempo:1,haltung:'trinken',direkt:true,
  ziel(o,S){let b=null,bd=1e9;for(const w of S.wells){const v=o.d.distanceTo(w.stand);if(v<bd){bd=v;b=w}}return b?{pos:b.pos,stand:b.stand,resv:null}:null},hat:()=>true,nimm:()=>true,
  wirkung(j,S,o){o.dur=Math.max(0,o.dur-75);for(const q of S.list)if(q.kind==='kind'&&q.mother===o&&q.d.distanceTo(o.d)<.0012)q.dur=0},ton:{takt:()=>'slurp',abliefern:'slurp'}};
// Plaudern: zu jemandem gehen, kurz reden (Gemurmel), beide fühlen sich weniger allein
ACTIONS.plaudern={id:'plaudern',verb:'Reden',objekt:'Gesellschaft',satz:'{wer} plaudert',takt:5,kap:1,tempo:1,haltung:'reden',direkt:true,
  ziel(o,S){let b=null,bd=.02;for(const q of S.list){if(q===o||q.kind==='kind'||q.st==='sleep'||q.st==='nap')continue;const v=q.d.distanceTo(o.d)*(q.st==='walk'?2:1);if(v<bd){bd=v;b=q}}
    if(!b)return null;const L=Math.max(1e-6,b.d.distanceTo(o.d));return {pos:b.d.clone(),stand:b.d.clone().lerp(o.d,Math.min(1,.0003/L)).normalize(),resv:null,who:b}},hat:()=>true,nimm:()=>true,
  wirkung(j,S,o){o.allein=Math.max(0,o.allein-55);const q=j.res&&j.res.who;if(q&&q.d.distanceTo(o.d)<.0008){q.allein=Math.max(0,q.allein-35);auSfx('murmur',q.d)}},ton:{takt:()=>'murmur',abliefern:'murmur'}};
// Welche Sorte lohnt sich? Nächste Fundstelle, gewichtet mit Sättigung je Gang
function foodPick(o,S,t){let best=null,bv=1e9,bq=null;for(const k of FOODK){const A=ACTIONS[k];if(!A)continue;const q=A.ziel(o,S,t);if(!q)continue;const v=o.d.distanceTo(q.stand)/(.5+FOOD[k].satt*A.kap/40)*(.8+.4*Math.random());if(v<bv){bv=v;best=k;bq=q}}return best?[best,bq]:null}
// Werkzeug holen: wer eine passende Arbeit beginnt, holt das Werkzeug sichtbar aus der Ablage und legt es abends am Feuer zurück
const TOOLFOR={wurzeln:'grabstock',feuerholz:'faustkeil',beeren:'korb',obst:'korb',pilze:'korb'};
function toolFree(k){const S=settlers;return invN(k)-S.list.filter(q=>q.tool===k).length}
function shelf(k){return SHELF[k]+(invN('deckel')>0?2:0)}
function jobStart(o,aid){o.job={a:ACTIONS[aid],ph:'suchen',load:0,n:0,tm:0,res:null,arrived:false,half:false};o.st='job'}
function jobRelease(j){if(j&&j.res){j.res.resv=null;j.res=null}}
function jobEnd(o){jobRelease(o.job);o.job=null;o.st='idle';o.tm=.3+Math.random()*.8}
function jobTick(o,dt,S,t){const j=o.job,A=j.a;
  if(j.ph==='suchen'&&!j.toolOk){j.toolOk=true;const k=TOOLFOR[A.id];if(k&&o.tool!==k&&toolFree(k)>0&&S.mgStand){j.ph='holen';j.tool=k;o.tgt=S.mgStand;o.stuck=0;j.arrived=false;return}}
  if(j.ph==='holen'){if(j.arrived){j.arrived=false;if(toolFree(j.tool)>0){o.tool=j.tool;auSfx(j.tool==='korb'?'rustle':'plop',o.d)}j.ph='suchen';turnTo(o,S.mgStand,1)}return}
  if(j.ph==='suchen'){const r=A.ziel(o,S,t);if(!r){jobEnd(o);o.tm=4;if(o.order&&(o.order.tut===A.id||o.order.tut==='nahrung'&&A.food||o.order.tut==='rohstoff'&&A.mat)){if(A.food)evt(o.name+' findet keine '+A.objekt+' mehr im erkundeten Gebiet','beere');o.order=null}return}j.res=r;r.resv=o;o.tgt=r.stand;o.stuck=0;j.ph='gehen';j.arrived=false}
  else if(j.ph==='gehen'){if(j.arrived){j.arrived=false;j.ph='arbeiten';j.tk=A.takt*(A.tmul?A.tmul(o,j):1);j.tm=j.tk;j.half=false}}
  else if(j.ph==='arbeiten'){turnTo(o,j.res.pos,Math.min(1,dt*4));j.tm-=dt;const u=1-j.tm/(j.tk||A.takt);
    if(A.ton.lauf){j.mt=(j.mt||0)-dt;if(j.mt<=0){j.mt=.6+Math.random()*.5;auSfx(typeof A.ton.lauf==='function'?A.ton.lauf(j):A.ton.lauf,o.d)}} /* laufendes Geräusch während der Arbeit */
    if(!j.half&&u>.5){j.half=true;const gf=!!j.res.gift;if(A.nimm(j.res)){j.load++;j.n++;(j.items=j.items||[]).push(gf);auSfx(A.ton.takt(j.n),o.d);if((A.id==='feuerholz'||A.id==='beeren'||A.id==='obst')&&Math.random()<.012)hurt(o,12,'kratzer')}}
    if(j.tm<=0){if(A.direkt&&j.load>0){A.wirkung(j,S,o);j.load=0;jobEnd(o);return}if(j.load>=A.kap||!A.hat(j.res)){jobRelease(j);if(j.load>0){j.ph='tragen';o.tgt=A.lager?A.lager(S):S.pile;o.stuck=0;j.arrived=false}else j.ph='suchen'}else{j.tm=j.tk||A.takt;j.half=false}}}
  else if(j.ph==='tragen'){if(j.arrived){j.arrived=false;j.ph='abliefern';j.tm=.9;j.half=false;turnTo(o,A.ablage?A.ablage(S):A.lager?S.fire:S.pile,1)}}
  else if(j.ph==='abliefern'){j.tm-=dt;if(!j.half&&j.tm<.45){j.half=true;auSfx(A.ton.abliefern,A.ablage?A.ablage(S):A.lager?S.fire:S.pile);A.wirkung(j,S,o);j.load=0}if(j.tm<=0)jobEnd(o)}}
// Pose der Phase: Bücken beim Aufheben und Abliefern (0..1), Haltung mit Last
function jobPose(o){const j=o.job;if(!j)return 0;if(j.ph==='arbeiten'){const H=j.a.haltung;if(H==='klopfen')return .45;if(H==='hoch'||H==='essen'||H==='reden')return 0;if(H==='trinken')return .9;if(H==='pflücken')return .28;if(H==='graben')return .95;const u=1-j.tm/(j.tk||j.a.takt);return .35+.65*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,u))),.8)}
  if(j.ph==='abliefern')return Math.sin(Math.PI*Math.min(1,Math.max(0,1-j.tm/.9)));return 0}
// Auswahl (Prioritäten laut Entwurf Kap. 9): 1 Nacht/Ruhe (in settlerTick), 3 Gruppenbedarf Holz, 5 Erkunden
function woodTarget(tod){return 8+10*Math.min(1,Math.max(0,(tod-.15)/.3))} // bis zum frühen Abend genug Holz für die Nacht
const U=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
// Auswahl nach Dringlichkeit (Utility): eigene Bedürfnisse und Gruppenbedarf konkurrieren mit Werten 0..1; Erkunden ist der Rest.
// So bedienen die Siedler alle Bedürfnisse ausgewogen: wer durstig ist, trinkt; wer satt und ausgeruht ist, arbeitet für die Gruppe.
function chooseAction(o,S,tod,t){
  if(o.kind==='kind')return false;const C=[];
  if(foodTotal(S)>0)C.push([U(o.hun,40,85)*1.1,'essen',()=>jobStart(o,'essen')]);
  if(S.wells&&S.wells.length)C.push([U(o.dur,35,80)*1.2,'trinken',()=>jobStart(o,'trinken')]);
  C.push([U(o.krank||0,35,75)*1.05,'heilen',()=>{o.st='nap';o.tm=30}]); // krank oder verletzt: ausruhen, dann heilt es schneller
  C.push([U(o.mud,70,95),'ruhen',()=>{o.st='nap';o.tm=20+Math.random()*10}]);
  C.push([U(o.allein,45,85)*.9,'plaudern',()=>jobStart(o,'plaudern')]);
  if(S.fuel<1.5&&S.wood>=1&&!S.list.some(q=>q.job&&q.job.a.id==='nachlegen'))C.push([.95,'nachlegen',()=>jobStart(o,'nachlegen')]); // Feuer am Leben halten
  const busy=S.list.filter(q=>q.job&&q.job.a.id==='feuerholz'),transit=busy.reduce((s,q)=>s+q.job.a.kap,0);
  const want=Math.min(3,Math.ceil(Math.max(0,woodTarget(tod)-S.wood-transit)/4));
  if(busy.length<want&&tod<.56)C.push([S.wood<8&&tod>.3?.72:.55,'feuerholz',()=>jobStart(o,'feuerholz')]);
  // Gruppenbedarf Nahrung: Vorrat fürs Abendessen (ca. 6 Stück je Kopf), Sammler nach Fehlmenge
  const fb=S.list.filter(q=>q.job&&q.job.a.food),ft=fb.reduce((s,q)=>s+q.job.a.kap,0),need=S.list.length*6-foodTotal(S)-ft;
  if(fb.length<Math.min(3,Math.ceil(need/5))&&tod<.6){const p=foodPick(o,S,t||0);if(p)C.push([.5+.25*U(need,0,25),'nahrung',()=>{jobStart(o,p[0]);o.job.pref=p[1]}])}
  if(tod<.6)craftChoices(o,S,t||0,C);
  const ex=.35*(1-.7*U(o.angst,30,80));C.sort((a,b)=>b[0]-a[0]);
  if(C.length&&C[0][0]>ex){o.why=C[0][1];C[0][2]();return true}
  if(o.angst>60){o.why='angst';o.tgt=offsetDir(S.fire,S.B,(Math.random()-.5)*.002,(Math.random()-.5)*.002);o.st='walk';o.tm=15;o.stuck=0;return true} // Angst: in der Nähe des Feuers bleiben
  o.why='erkunden';return false}
