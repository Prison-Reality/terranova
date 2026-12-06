// ---------- Rohstoffe und Kombinieren (frei): bis zu drei Dinge zusammen probieren; Bekanntes stellt die Gruppe danach selbst her ----------
const ITEM={holz:'Holz',stein:'Stein',fasern:'Fasern',schnur:'Schnur',faustkeil:'Faustkeil',grabstock:'Grabstock',beutel:'Beutel',speer:'Speer',schmuck:'Kette',wasser:'Wasser',beeren:'Beeren',obst:'Obst',pilze:'Pilze',wurzeln:'Wurzeln',brei:'Brei'};
const MIXABLE=['holz','stein','fasern','schnur','faustkeil','grabstock','beutel','speer','beeren','obst','pilze','wurzeln'];
// Rezepte: Schlüssel = sortierte Zutaten. keep = bleibt erhalten (Werkzeug), bau = Abschnitt am Lager
const REZ={'stein+stein':{r:'faustkeil',t:'Faustkeil',keep:[]},'faustkeil+holz':{r:'grabstock',t:'Grabstock',keep:['faustkeil']},'fasern+fasern':{r:'schnur',t:'Schnur',keep:[]},
  'fasern+fasern+schnur':{r:'beutel',t:'Beutel',keep:[]},'holz+schnur+stein':{r:'speer',t:'Speer',keep:[]},'faustkeil+holz+schnur':{r:'speer',t:'Speer',keep:['faustkeil']},
  'fasern+holz':{r:'windschirm',t:'Windschirm',keep:[],bau:true},'holz+schnur':{r:'windschirm',t:'Windschirm',keep:[],bau:true},'fasern+stein':{r:'schmuck',t:'Kette',keep:[]},
  'beeren+wurzeln':{r:'brei',t:'Brei',keep:[]},'beeren+obst':{r:'brei',t:'Brei',keep:[]},'obst+wurzeln':{r:'brei',t:'Brei',keep:[]},'pilze+wurzeln':{r:'brei',t:'Brei',keep:[]}};
const NIX=['Es hält nicht zusammen','Ein hübsches Muster, sonst nichts','Das passt nicht zusammen','Nichts Brauchbares dabei','Sieht lustig aus, nützt aber nichts'];
function invN(k){const S=settlers;if(!S)return 0;if(k==='holz')return Math.floor(S.wood);if(FOOD[k])return S.food[k]||0;return (S.inv&&S.inv[k])||0}
function invAdd(k,n){const S=settlers;if(k==='holz'){S.wood=Math.max(0,S.wood+n);return}
  if(FOOD[k]){const a=S.store[k];if(n>0)for(let i=0;i<n;i++)a.push({d:S.day,g:false});else for(let i=0;i<-n&&a.length;i++){const j=a.findIndex(x=>!x.g);a.splice(j<0?0:j,1)}S.food[k]=a.length;foodStore(S);return}
  S.inv[k]=Math.max(0,(S.inv[k]||0)+n);matShow(S)}
function mixKey(m){return m.slice().sort().join('+')}
function mixHas(m){const c={};for(const k of m)c[k]=(c[k]||0)+1;return Object.entries(c).every(([k,n])=>invN(k)>=n)}
function mixDone(o,m,S){const key=mixKey(m),R=REZ[key];
  if(!R){const lose=m.filter(k=>FOOD[k]);for(const k of m)if(!lose.includes(k))invAdd(k,1);const t=NIX[Math.floor(Math.random()*NIX.length)];evt(o.name+': '+m.map(k=>ITEM[k]).join(' + ')+' → '+t+(lose.length?' (das Essen ist hin)':''),'frage');auSfx('rustle',o.d);return}
  for(const k of R.keep)invAdd(k,1);
  if(R.bau){if((S.wsN||0)<3){S.wsN=(S.wsN||0)+1;wsShow(S)}else evt(o.name+': Der '+R.t+' ist schon fertig','frage')}else if(R.r==='schmuck'){o.schmuck=true;o.allein=0;o.angst=0;invAdd('schmuck',1)}else invAdd(R.r,1);
  if(!S.rez.has(key)){const first=![...S.rez].some(k=>REZ[k].r===R.r);S.rez.add(key);if(first)discover('k:'+R.r,'funke','Neue Erkenntnis: '+R.t,o.name+' hat '+m.map(k=>ITEM[k]).join(' + ')+' kombiniert',o.d)}
  else auSfx('plop',o.d)}
// Erkenntnis durch Tun: Hinweise sammeln, bei der Schwelle probiert der Siedler die Kombination selbst (Entwurf Wissenssystem, Kap. 4)
const HINT={'stein+stein':{th:6},'faustkeil+holz':{th:5,req:'faustkeil'},'fasern+fasern':{th:6},'fasern+fasern+schnur':{th:6,req:'schnur'},'fasern+holz':{th:5},'holz+schnur+stein':{th:6,req:'schnur'},'beeren+wurzeln':{th:7}};
function hint(key,v,o){const S=settlers,H=S.hints[key];if(!H||S.rez.has(key)||H.try)return;if(HINT[key].req&&!invN(HINT[key].req)&&!S.rez.has(Object.keys(REZ).find(k=>REZ[k].r===HINT[key].req)))return;
  H.h+=v;if(!H.ahn&&H.h>=H.th*.5){H.ahn=true;evt(o.name+' '+['dreht nachdenklich etwas in den Händen','grübelt am Feuer','probiert etwas aus, gibt dann auf'][Math.floor(Math.random()*3)],'frage')}
  if(H.h>=H.th)H.try=o}
function matSetup(S){const B=S.B,F=startFx,rnd=S.rnd,ff=S.ff,ok=d=>walkable(d,faceOf(d,ff),null,1),mk=(geo,p)=>{const m=new THREE.Mesh(geo,animMat);m.frustumCulled=false;p.add(m);return m};
  S.inv={stein:0,fasern:0,schnur:0,faustkeil:0,grabstock:0,beutel:0,speer:0,schmuck:0,wasser:0};S.rez=new Set();S.hints={};for(const k in HINT)S.hints[k]={h:0,th:HINT[k].th*(.7+.6*rnd()),ahn:false,try:null};S.mats=[];
  const P={stein:[[.16,.07,.12,0,0,0,'#8a8780'],[.12,.06,.1,.14,0,.06,'#a29e95'],[.1,.05,.09,-.06,0,.13,'#77746c']],fasern:[[.04,.7,.04,0,.35,0,'#9aa860'],[.04,.62,.04,.06,.31,.03,'#b4b878'],[.04,.66,.04,-.05,.33,-.02,'#8a9a50'],[.04,.58,.04,.02,.29,-.07,'#a8b068']]};
  const add=(typ,pos,stand,n)=>{const g=new THREE.Group();S.G.add(g);const offs=[];for(let i=0;i<n;i++)offs.push([(rnd()-.5)*.6,0,(rnd()-.5)*.6]);const parts=[];for(const [x,y,z] of offs)for(const p of P[typ])parts.push([p[0],p[1],p[2],p[3]+x,p[4]+y,p[5]+z,p[6]]);
    const m=mk(partsGeo(parts),g);g.scale.setScalar(.0005);placeAnimal({g},pos,B[0].clone(),0);S.mats.push({typ,pos,stand,n,max:n,m,g,per:m.geometry.attributes.position.count/n,resv:null,bad:-99})};
  for(let i=2;i<F.pts.length&&S.mats.filter(q=>q.typ==='stein').length<10;i+=7){const p=F.pts[i];for(let k=0;k<8;k++){const a=rnd()*6.283,d=offsetDir(p,B,Math.cos(a)*.00032,Math.sin(a)*.00032);if(ok(d)&&Math.abs(streamDist(d))>.00016){add('stein',d,d,4+Math.floor(rnd()*3));break}}}
  for(let k=0;k<12;k++){const a=k/12*6.283+rnd()*.3,d=offsetDir(F.pond,B,Math.cos(a)*F.pr*1.55,Math.sin(a)*F.pr*1.55);if(ok(d)&&rnd()<.6)add('fasern',d,d,4+Math.floor(rnd()*3))}
  for(let i=4;i<F.pts.length&&S.mats.filter(q=>q.typ==='fasern').length<12;i+=9){const p=F.pts[i];const a=rnd()*6.283,d=offsetDir(p,B,Math.cos(a)*.0004,Math.sin(a)*.0004);if(ok(d)&&Math.abs(streamDist(d))>.00018)add('fasern',d,d,4)}
  // Ablage neben dem Holzstapel: Steine, Fasern, Schnur, Werkzeuge, Beutel mit Wasser (je eigene Form)
  const mg=new THREE.Group();S.G.add(mg);S.mg={};const side=offsetDir(S.pile,B,0,.00055);
  const L={stein:[P.stein[0],-.5,0,.18],fasern:[[.05,.05,.7,0,.03,0,'#a8b068'],-.15,0,.08],schnur:[[.24,.06,.24,0,.03,0,'#b8a878'],.15,-.3,.08],faustkeil:[[.16,.08,.24,0,.04,0,'#6e6a62'],.45,-.3,.2],grabstock:[[.05,.05,1.1,0,.03,0,'#7a5a36'],.2,.35,.1],
    speer:[[.05,.05,1.5,0,.03,0,'#8a6a40'],-.1,.6,.1],beutel:[[.26,.22,.22,0,.11,0,'#7a5a3a'],.6,.15,.3],wasser:[[.22,.26,.2,0,.13,0,'#5a4a36'],.9,-.1,.26],schmuck:[[.08,.08,.08,0,.04,0,'#f0e8d8'],.9,.4,.1]};
  for(const [k,[p,x,z,dx]] of Object.entries(L)){const parts=[];for(let i=0;i<6;i++)parts.push([p[0],p[1],p[2],x+(i%3)*dx*.9,p[4]+Math.floor(i/3)*p[1],z+Math.floor(i/3)*.12,p[6]]);const m=mk(partsGeo(parts),mg);m.userData.per=m.geometry.attributes.position.count/6;S.mg[k]=m}
  mg.scale.setScalar(.0005*1.3);placeAnimal({g:mg},side,S.fire.clone().sub(side).normalize(),0);matShow(S);
  // Windschirm: drei Abschnitte im Bogen hinter den Schlafplätzen (schräge Stangen, Fasermatten)
  const wg=new THREE.Group();S.G.add(wg);const parts=[];const a0=Math.atan2(S.pile.clone().sub(S.fire).dot(B[1]),S.pile.clone().sub(S.fire).dot(B[0]))+Math.PI*.5;
  for(let sct=0;sct<3;sct++)for(let i=0;i<4;i++){const a=a0+(sct*4+i-5.5)*.16,R=3.3,x=Math.cos(a)*R,z=Math.sin(a)*R;parts.push([.08,1.5,.08,x,.6,z,'#6a4a2c',-.5],[.6,.9,.08,x,.55,z,'#8a9a58',-.5])}
  const wm=mk(partsGeo(parts.map(p=>p)),wg);wm.userData.per=wm.geometry.attributes.position.count/3;S.wsM=wm;S.wsA=a0;
  // Stangen zum Feuer neigen: jede Stange einzeln ausrichten ist teuer; stattdessen kippt die ganze Gruppe nicht, die Neigung steckt in rotX (in Richtung lokaler z). Reicht als Blockout.
  wg.scale.setScalar(.0005*1.6);placeAnimal({g:wg},S.fire,B[0].clone(),0);S.wsN=0;wsShow(S)}
function matShow(S){if(!S.mg)return;for(const k in S.mg){const m=S.mg[k];m.geometry.setDrawRange(0,Math.min(6,invN(k)>0?Math.ceil(invN(k)/(k==='stein'||k==='fasern'?2:1)):0)*m.userData.per)}}
function wsShow(S){S.wsM.geometry.setDrawRange(0,(S.wsN||0)*S.wsM.userData.per)}
function matDay(S){for(const q of S.mats||[])if(q.n<q.max){q.n=Math.min(q.max,q.n+1);q.m.geometry.setDrawRange(0,q.n*q.per);q.g.visible=!!q.seen}}
for(const [id,c] of Object.entries({stein:{takt:1,kap:4,haltung:'bücken',ton:'knap',doing:['geht zu Steinen','sammelt Steine','bringt Steine zum Lager']},fasern:{takt:1.3,kap:4,haltung:'pflücken',ton:'rip',doing:['geht zu Schilf','rupft Fasern','bringt Fasern zum Lager']}}))
  ACTIONS[id]={id,mat:true,verb:'Sammeln',objekt:ITEM[id],satz:'{wer} sammelt '+ITEM[id],takt:c.takt,kap:c.kap,tempo:.95,haltung:c.haltung,doing:c.doing,
    ziel(o,S,t){const P=o.job&&o.job.pref;if(P&&P.n>0&&!P.resv&&P.typ===id)return P;let best=null,bv=1e9;for(const q of S.mats){if(q.typ!==id||q.n<=0||q.resv||t-q.bad<30)continue;if(fmAt(q.pos)<.5&&!exploredJS(q.pos))continue;const v=o.d.distanceTo(q.stand)+.5*q.stand.distanceTo(S.fire);if(v<bv){bv=v;best=q}}return best},
    hat:q=>q.n>0,nimm(q){if(q.n<=0)return false;q.n--;q.m.geometry.setDrawRange(0,q.n*q.per);q.g.visible=q.n>0&&!!q.seen;return true},lager:S=>S.pileSpot.stand,ablage:S=>S.pile,
    wirkung(j,S,o){invAdd(id,j.load);hint(id==='stein'?'stein+stein':'fasern+fasern',j.load*.6,o);if(id==='fasern')hint('fasern+holz',.3,o)},ton:{takt:()=>c.ton,abliefern:'plop'}};
// Wasser holen (mit Beutel): am Ufer füllen, ans Lager bringen; abends trinkt man dort
ACTIONS.wasser={id:'wasser',mat:true,verb:'Holen',objekt:'Wasser',satz:'{wer} holt Wasser',takt:.8,kap:3,tempo:.9,haltung:'trinken',doing:['geht Wasser holen','füllt den Beutel','bringt Wasser zum Lager'],
  ziel(o,S){let b=null,bd=1e9;for(const w of S.wells){const v=o.d.distanceTo(w.stand);if(v<bd){bd=v;b=w}}return b?{pos:b.pos,stand:b.stand,resv:null,n:9}:null},hat:()=>true,nimm:()=>true,lager:S=>S.foodStand,ablage:S=>S.foodSpot,
  wirkung(j,S){invAdd('wasser',j.load)},ton:{takt:()=>'blub',abliefern:'plop'}};
// Kombinieren am Feuer: Zutaten werden beim Start genommen; Ergebnis am Ende (klopfen, schaben)
ACTIONS.kombinieren={id:'kombinieren',verb:'Kombinieren',objekt:'Dinge',satz:'{wer} probiert etwas aus',takt:6,kap:1,tempo:1,haltung:'klopfen',direkt:true,
  tmul:(o,j)=>j.mix&&j.mix.length>2?1.4:1,ziel(o,S){const k=S.list.indexOf(o),a=k*1.3+.4,st=offsetDir(S.fire,S.B,Math.cos(a)*.0006,Math.sin(a)*.0006);return {pos:S.fire,stand:st,resv:null}},hat:()=>true,nimm:()=>true,
  wirkung(j,S,o){mixDone(o,j.mix,S)},ton:{takt:()=>'knap',abliefern:'knap'}};
function mixStart(o,m){if(!mixHas(m))return false;for(const k of m)invAdd(k,-1);jobStart(o,'kombinieren');o.job.mix=m.slice();return true}
// Werkzeuge beschleunigen: Faustkeil (Äste brechen), Grabstock (Wurzeln)
ACTIONS.feuerholz.tmul=()=>invN('faustkeil')>0?.7:1;ACTIONS.wurzeln.tmul=()=>invN('grabstock')>0?.5:1;
// Eigeninitiative: Rohstoffe sammeln, Bekanntes nachbauen, gereifte Ideen ausprobieren
function craftChoices(o,S,t,C){if(!S.inv)return;const busy=k=>S.list.some(q=>q.job&&(q.job.a.id===k));
  for(const k in S.hints){const H=S.hints[k];if(H.try===o&&!busy('kombinieren')){const m=k.split('+');if(mixHas(m))C.push([.7,'idee',()=>{mixStart(o,m);H.try=null}]);else{const need=m.find(x=>invN(x)<m.filter(y=>y===x).length);if(need==='stein'||need==='fasern')C.push([.5,'rohstoff',()=>jobStart(o,need)])}}}
  if(invN('stein')<6&&!busy('stein'))C.push([.38+(S.rez.has('stein+stein')&&invN('faustkeil')<2?.1:0),'rohstoff',()=>jobStart(o,'stein')]);
  if(invN('fasern')<6&&!busy('fasern'))C.push([.37,'rohstoff',()=>jobStart(o,'fasern')]);
  const want=[['stein+stein',()=>invN('faustkeil')<2],['fasern+fasern',()=>invN('schnur')<2],['faustkeil+holz',()=>invN('grabstock')<2&&S.wood>8],['fasern+fasern+schnur',()=>invN('beutel')<1],['fasern+holz',()=>(S.wsN||0)<3&&S.wood>10],['holz+schnur+stein',()=>invN('speer')<1&&S.wood>8]];
  for(const [k,f] of want)if(S.rez.has(k)&&f()&&mixHas(k.split('+'))&&!busy('kombinieren')){C.push([.48,'herstellen',()=>mixStart(o,k.split('+'))]);break}
  if(invN('beutel')>0&&invN('wasser')<S.list.length*1.5&&!busy('wasser'))C.push([.46,'wasser',()=>jobStart(o,'wasser')])}
// Hinweise aus dem Alltag
const _wN=ACTIONS.wurzeln.wirkung;ACTIONS.wurzeln.wirkung=function(j,S,o){_wN.call(this,j,S,o);hint('faustkeil+holz',j.load*.6,o);hint('beeren+wurzeln',.4,o)};
const _fN=ACTIONS.feuerholz.wirkung;ACTIONS.feuerholz.wirkung=function(j,S,o){_fN.call(this,j,S,o);hint('fasern+holz',.25,o);hint('holz+schnur+stein',.2,o)};
const _tN=ACTIONS.trinken.wirkung;ACTIONS.trinken.wirkung=function(j,S,o){_tN.call(this,j,S,o);hint('fasern+fasern+schnur',.5,o)};
