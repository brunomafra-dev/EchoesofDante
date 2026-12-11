import {chromium} from 'playwright';
// cost of the continuous world (?mundo) next to the separate painted regions, game camera, same spots. PC and phone.
// Usage: node world-cost.mjs [base] [gpu]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});
for(const dev of ['','&celular=1'])for(const [tag,q] of [['separado','&estilo=pintado'],['mundo','&mundo=1']]){
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.goto(`${U}?auto=1&cls=warrior&nome=Custo&livre=1${q}${dev}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 const res=[];
 for(const [reg,x,z] of [['camp',0,4],['camp',0,-28],['domain',0,4],['domain',0,28]]){
  await p.evaluate(r=>{__d3.safe();if(__d3.state.biome!==r)__d3.goBiome(r);},reg);await p.waitForTimeout(reg==='camp'&&!res.length?9000:6000);
  await p.evaluate(([x,z])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.cam();__d3.advance(.5);},[x,z]);await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>__d3.perf(6));res.push(`${reg}(${x},${z}) ${r.calls} chamadas ${(r.tris/1e6).toFixed(2)}M tri ${r.render}ms`);}
 if(tag==='mundo'){await p.evaluate(()=>{__d3.goBiome('camp');});await p.waitForTimeout(3000);
  for(const f of [.25,.5,.75]){await p.evaluate(f=>{const g=__d3.world.trailAt('domain',f);if(g){__d3.tp(g.x,g.z);__d3.advance(.3);}},f);await p.waitForTimeout(1200);const r=await p.evaluate(()=>__d3.perf(6));res.push(`trilha ${f} ${r.calls} chamadas ${(r.tris/1e6).toFixed(2)}M tri ${r.render}ms (${await p.evaluate(()=>__d3.state.biome)})`);}}
 console.log((dev?'CELULAR':'PC'),tag,'\n  '+res.join('\n  '));await p.context().close();}
await b.close();
