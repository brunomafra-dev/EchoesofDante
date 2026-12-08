import {chromium} from 'playwright';
// Profundezas (painted), mounds and ridges as obstacles: creature nests still all placed, the hero stops at the foot of
// each mound he walks into, shots beside them and from above. Usage: node domain-mounds.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0,bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
await p.goto(`${U}?auto=1&cls=hunter&nome=Morros&estilo=pintado&livre=1`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();__d3.goBiome('domain');});await p.waitForTimeout(9000);
ok('ninhos de criaturas: os 8 continuam',await p.evaluate(()=>__d3.habs().length)===8,String(await p.evaluate(()=>__d3.habs().length)));
await p.evaluate(()=>{for(const e of __d3.list())e.hp=0;});
// walk 3 s into a mound from the arena side (default camera: W north, S south, A west, D east)
for(const [x,z,cx,cz,k,tag] of [[27,5,35.15,4.94,'KeyD','barranco leste'],[22.75,17,22.75,25.27,'KeyS','morro sudeste'],[-26,4.7,-33.67,4.73,'KeyA','morro oeste'],[26,-14,26.05,-21.85,'KeyW','morro nordeste']]){
 const r=await p.evaluate(([x,z,cx,cz,k])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.keys.add(k);__d3.advance(3);__d3.keys.delete(k);const q=__d3.state.pos;return{x:+q[0].toFixed(1),z:+q[2].toFixed(1),y:q[1],d:+Math.hypot(q[0]-cx,q[2]-cz).toFixed(1)};},[x,z,cx,cz,k]);
 ok(`colisão: ${tag} para o herói no pé`,r.d>2.4&&r.y===0,JSON.stringify(r));}
for(const [tag,x,z] of [['leste',28,8],['sudeste',18,20],['sudoeste',-20,20],['oeste',-27,0],['noroeste',-24,-14],['nordeste',20,-16]]){
 await p.evaluate(([x,z])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.cam();},[x,z]);await p.waitForTimeout(3000);await p.screenshot({path:`${out}/dmorro-${tag}.png`});}
await p.evaluate(()=>{__d3.tp(0,4);__d3.cam(0,48,50,0,0,-2);});await p.waitForTimeout(3500);await p.screenshot({path:`${out}/dmorro-alto.png`});
await p.evaluate(()=>__d3.cam(-46,26,30,0,0,0));await p.waitForTimeout(3000);await p.screenshot({path:`${out}/dmorro-lado.png`});
console.log('perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
