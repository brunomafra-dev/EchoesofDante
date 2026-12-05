import {chromium} from 'playwright';
// One region in the current look and in ?estilo=pintado: game-camera shots at a few spots, a wide view from above, render cost
// and page errors. Usage: node region-style.mjs <outdir> <region> [base] [gpu] [atual|pintado] [extraQuery]
const out=process.argv[2],reg=process.argv[3]??'domain',U=(process.argv[4]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[5]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0;
for(const [tag,q] of [['atual',''],['pintado','&estilo=pintado']].filter(([t])=>!process.argv[6]||t===process.argv[6])){
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
 p.on('pageerror',e=>{errs++;console.log(tag,'pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error'||/shader|program/i.test(m.text()))console.log(tag,'console',m.type(),m.text().slice(0,200));});
 await p.goto(`${U}?auto=1&cls=hunter&nome=Regiao&livre=1${q}${process.argv[7]??''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(r=>{__d3.safe();__d3.goBiome(r);},reg);await p.waitForTimeout(9000);
 await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});
 for(const [name,x,z] of [['centro',0,4],['pilares',14,14],['mata',-24,-12],['portal',0,-30]]){await p.evaluate(([x,z])=>{__d3.safe();__d3.tp(x,z);__d3.cam();},[x,z]);await p.waitForTimeout(3000);await p.screenshot({path:`${out}/${reg}-${tag}-${name}.png`});}
 await p.evaluate(()=>{__d3.tp(0,4);__d3.cam(0,34,38,0,0,-2);});await p.waitForTimeout(3500);await p.screenshot({path:`${out}/${reg}-${tag}-amplo.png`});
 await p.evaluate(()=>__d3.cam(-48,40,0,0,0,0));await p.waitForTimeout(3000);await p.screenshot({path:`${out}/${reg}-${tag}-lado.png`});await p.evaluate(()=>__d3.cam());
 console.log(tag,'perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))),'biome',await p.evaluate(()=>__d3.state.biome));
 await p.context().close();}
console.log('erros de página',errs);await b.close();
