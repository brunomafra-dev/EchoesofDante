import {chromium} from 'playwright';
// ?mundo: a trail into a region the journey has not opened holds the hero at the region's edge. Usage: node world-lock.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist']});let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
await p.goto(`${U}?auto=1&cls=warrior&nome=Trava&mundo=1`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(3000);
const walk=()=>p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(-1,-30);__d3.advance(.2);__d3.keys.add('KeyW');__d3.advance(6);__d3.keys.delete('KeyW');return{pos:__d3.state.pos.map(v=>+v.toFixed(1)),biome:__d3.state.biome};});
await p.evaluate(()=>__d3.world.lockTrail('domain',true));let r=await walk();ok('trilha fechada: para na borda do acampamento',Math.hypot(r.pos[0],r.pos[2])<=40.05,JSON.stringify(r));
await p.evaluate(()=>__d3.world.lockTrail('domain',false));r=await walk();ok('trilha aberta: segue além da borda',Math.hypot(r.pos[0],r.pos[2])>45,JSON.stringify(r));
console.log('FIM · falhas',bad);await b.close();
