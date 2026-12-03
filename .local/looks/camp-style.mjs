import {chromium} from 'playwright';
// the arrival camp, current look against ?estilo=pintado, from the game camera and from wider views. Usage: node camp-style.mjs <outdir> [base]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let errs=0;
for(const [tag,q] of [['atual',''],['pintado','&estilo=pintado']].filter(([t])=>!process.argv[4]||t===process.argv[4])){
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
 p.on('pageerror',e=>{errs++;console.log(tag,'pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log(tag,'console',m.text().slice(0,200));});
 await p.goto(`${U}?auto=1&cls=hunter&nome=Estilo${q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.tp(2,6);__d3.npcs(true);});await p.waitForTimeout(12000);await p.evaluate(()=>__d3.perf(3));
 console.log(tag,JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
 await p.screenshot({timeout:180000,path:`${out}/acamp-${tag}-jogo.png`});
 for(const [v,c] of [['alto',[0,38,40,0,0,-4]],['norte',[4,6,-14,0,2,-34]],['tendas',[-2,9,22,0,1,0]]]){await p.evaluate(c=>__d3.cam(...c),c);await p.waitForTimeout(3500);await p.screenshot({timeout:180000,path:`${out}/acamp-${tag}-${v}.png`});}
 await p.context().close();}
console.log('erros de página',errs);await b.close();
