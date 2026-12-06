// Simulationstest: lädt den Prototyp headless, lässt die Siedler N Spieltage laufen (ohne Echtzeit)
// und meldet Bedürfnisse, Vorrat, Meldungen und JavaScript-Fehler. Exit-Code 1 bei Fehlern.
// Aufruf: node tests/sim-tage.js [Tage=8] [Welt=7]   (Playwright mit Chromium nötig)
const path=require('path');const {chromium}=require('playwright');
const TAGE=+(process.argv[2]||8),WELT=+(process.argv[3]||7);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1000,height:700}});
  const errs=[],ev=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../index.html')+'?seed='+WELT+'&debug');
  await p.waitForFunction(()=>window.__gb&&__gb.settlers,null,{timeout:120000});
  await p.exposeFunction('logEv',t=>ev.push(t));
  await p.evaluate(()=>{for(const id of ['evt','disc']){const e=document.getElementById(id);new MutationObserver(()=>{if(!e.hidden)logEv(e.textContent)}).observe(e,{childList:true,subtree:true,attributes:true})}});
  const r=await p.evaluate(async tage=>{const S=__gb.settlers,K=['hun','dur','mud','kalt','angst','allein','nahe','krank'],sum={},mx={};let n=0,t=performance.now()/1000;
    const steps=Math.round(tage*__gb.DAY/.05*.85); // Nacht läuft schneller, daher etwas weniger Schritte
    for(let i=0;i<steps;i++){t+=.05;__gb.stick(.05,t);if(i%50===0)for(const o of S.list){for(const k of K){sum[k]=(sum[k]||0)+(o[k]||0);mx[k]=Math.max(mx[k]||0,o[k]||0)}n++}if(i%2000===0)await new Promise(r=>setTimeout(r,0))}
    const avg={};for(const k of K)avg[k]=Math.round(sum[k]/n);for(const k of K)mx[k]=Math.round(mx[k]);
    return {tag:S.day,leute:S.list.length,mittel:avg,max:mx,vorrat:S.food,ablage:S.inv,holz:Math.round(S.wood)}},TAGE);
  console.log(JSON.stringify(r,null,1));console.log('Meldungen:\n'+[...new Set(ev)].join('\n'));
  if(errs.length){console.log('FEHLER:\n'+errs.join('\n'));process.exitCode=1}else console.log('keine JavaScript-Fehler');await b.close()})();
