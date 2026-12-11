import {chromium} from 'playwright';
// ?mundo: the Profundezas' north portal still leads to the Siroco (a separate region), and its south portal back into
// the continuous world; the biome chips teleport into it. Usage: node world-portal.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist']});let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Portal&livre=1&mundo=1`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(5000);
const st=()=>p.evaluate(()=>({biome:__d3.state.biome,origin:__d3.world.origin,portals:__d3.world.portals.map(x=>x.to),pos:__d3.state.pos.map(v=>+v.toFixed(1))}));
let s=await st();ok('acampamento no mundo: sem portal (a trilha leva adiante)',s.biome==='camp'&&s.portals.length===0,JSON.stringify(s));
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(3000);s=await st();
ok('Profundezas pelo seletor: origem nelas, só o portal para o Siroco',s.biome==='domain'&&s.origin.x>50&&s.portals.join()==='dunes',JSON.stringify(s));
const via=async(z,key)=>p.evaluate(([z,key])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(0,z);__d3.advance(.2);__d3.keys.add(key);for(let i=0;i<80&&__d3.state.biome===__d3.state.biome;i++){__d3.advance(.1);}__d3.keys.delete(key);},[z,key]);
await via(-26,'KeyW');await p.waitForTimeout(3000);s=await st();ok('portal norte leva ao Siroco (região à parte)',s.biome==='dunes'&&s.origin===null,JSON.stringify(s));
await p.waitForTimeout(3000);await via(26,'KeyS');await p.waitForTimeout(4000);s=await st();
ok('portal sul do Siroco volta ao mundo contínuo',s.biome==='domain'&&s.origin&&s.origin.x>50,JSON.stringify(s));
await p.screenshot({path:'.local/shots/world/9-volta-do-siroco.png'});
await p.evaluate(()=>__d3.goBiome('camp'));await p.waitForTimeout(2500);s=await st();ok('seletor de volta ao acampamento',s.biome==='camp'&&s.origin.x===0,JSON.stringify(s));
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
