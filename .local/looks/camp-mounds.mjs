import {chromium} from 'playwright';
// painted camp, mounds as obstacles: game-camera shots beside each mound, a wide view, nests and collision. Usage: node camp-mounds.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0;
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
await p.goto(`${U}?auto=1&cls=hunter&nome=Morros&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();__d3.npcs(true);});await p.waitForTimeout(10000);
console.log('renderer',await p.evaluate(()=>{const gl=__d3.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';}));
console.log('ninhos',await p.evaluate(()=>__d3.habs().length));
// collision: walk north for 3 s at a mound (centre -24,-14) and at a ridge (centre 36,0); the hero must stop at its foot
for(const [x,z,cx,cz,k] of [[-24,-3,-24,-14,'KeyW'],[-14,-14,-24,-14,'KeyA'],[-24,-25,-24,-14,'KeyS'],[28,0,36,0,'KeyD'],[14,-14,25,-12,'KeyD'],[-22,28,-22,18,'KeyW']])
 console.log('colisão',await p.evaluate(([x,z,cx,cz,k])=>{__d3.safe();__d3.tp(x,z);__d3.keys.add(k);__d3.advance(3);__d3.keys.delete(k);const q=__d3.state.pos;return{x:+q[0].toFixed(1),y:q[1],z:+q[2].toFixed(1),distCentro:+Math.hypot(q[0]-cx,q[2]-cz).toFixed(1)};},[x,z,cx,cz,k]));
for(const [tag,x,z] of [['oeste-norte',-19,-8],['leste',20,-8],['sudeste',22,10],['borda-leste',31,-4],['sudoeste',-17,13],['norte',-10,-22]]){
 await p.evaluate(([x,z])=>{__d3.safe();__d3.tp(x,z);},[x,z]);await p.waitForTimeout(3500);await p.screenshot({timeout:180000,path:`${out}/morro-${tag}.png`});}
await p.evaluate(()=>__d3.cam(0,45,48,0,0,-2));await p.waitForTimeout(4000);await p.screenshot({timeout:180000,path:`${out}/morro-alto.png`});
console.log('perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
console.log('erros de página',errs);await b.close();
