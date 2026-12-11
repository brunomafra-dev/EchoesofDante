import {chromium} from 'playwright';
// Profundezas on a phone (etapa 6): a landscape phone (touch, coarse pointer) measured at the same spots in the current
// Profundezas and in the painted one, with and without shadows, so the painted region can be held to the current cost.
// Usage: node domain-phone.mjs <outdir> [base] [gpu] [atual|pintado] [extra query]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0;
for(const [tag,q] of [['atual',''],['pintado','&estilo=pintado']].filter(([t])=>!process.argv[5]||t===process.argv[5])){
 const p=await (await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})).newPage();
 await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
 p.on('pageerror',e=>{errs++;console.log(tag,'pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log(tag,'console',m.text().slice(0,200));});
 await p.goto(`${U}?auto=1&cls=hunter&nome=Celular&livre=1${q}${process.argv[6]??''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 console.log(tag,'ponteiro grosso',await p.evaluate(()=>matchMedia('(pointer:coarse)').matches));
 await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(9000);
 await p.evaluate(()=>{__d3.finish(undefined,1);__d3.shadows(true);});
 const calm=(x,z)=>p.evaluate(([x,z])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.cam();},[x,z]);
 for(const [name,x,z] of [['arena',0,4],['mata',-16,-30],['morro',30,9],['portal',2,-33]]){await calm(x,z);await p.waitForTimeout(2500);await calm(x,z);
  await p.evaluate(()=>__d3.perf(3));const r=await p.evaluate(()=>__d3.perf(6));
  const sh=await p.evaluate(()=>{__d3.shadows(false);__d3.perf(3);const a=__d3.perf(6);__d3.shadows(true);__d3.perf(3);return a;});
  console.log(tag,name,JSON.stringify({render:r.render,semSombra:sh.render,calls:r.calls,callsSemSombra:sh.calls,tris:r.tris,trisSemSombra:sh.tris,programs:r.programs}));
  await p.screenshot({path:`${out}/dcel-${tag}-${name}.png`});}
 await p.context().close();}
console.log('erros de página',errs);await b.close();
