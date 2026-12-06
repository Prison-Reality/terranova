// Bildtest: lädt eine Welt, simuliert kurz und speichert ein Bild vom Lager (tests/out/lager.png).
// Aufruf: node tests/screenshot.js [Welt=7]
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');const WELT=+(process.argv[2]||7);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../index.html')+'?seed='+WELT);await p.waitForFunction(()=>window.__gb&&__gb.settlers,null,{timeout:120000});
  await p.evaluate(()=>{const S=__gb.settlers;let t=performance.now()/1000;for(let i=0;i<1200;i++){t+=.05;__gb.stick(.05,t)}const f=S.fire;__gb.focusV(f.x,f.y,f.z)});await p.waitForTimeout(1200);
  fs.mkdirSync(path.join(__dirname,'out'),{recursive:true});await p.screenshot({path:path.join(__dirname,'out','lager.png')});
  console.log(errs.length?'FEHLER:\n'+errs.join('\n'):'ok, Bild in tests/out/lager.png');process.exitCode=errs.length?1:0;await b.close()})();
