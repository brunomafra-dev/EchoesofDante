import {chromium} from 'playwright';
// ?mundo=trilha: the hero starts at the camp's north gate, the signpost and the trail in view. Also the domain's sign.
// Usage: node world-start.mjs [base] [extra query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',x=process.argv[3]?'&'+process.argv[3]:'';
const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist']});let errs=0;
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Inicio&mundo=trilha${x}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(8000);
console.log('início',JSON.stringify(await p.evaluate(()=>({biome:__d3.state.biome,pos:__d3.state.pos}))));
await p.screenshot({path:'.local/shots/world/0-inicio-trilha.png'});
await p.evaluate(()=>{__d3.goBiome('domain');});await p.waitForTimeout(3000);await p.evaluate(()=>{__d3.tp(-1,24);__d3.advance(.2);});await p.waitForTimeout(1500);
await p.screenshot({path:'.local/shots/world/0-placa-profundezas.png'});
console.log('erros',errs);await b.close();
