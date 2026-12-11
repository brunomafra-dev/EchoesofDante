import {chromium} from 'playwright';
// Siroco pintado: the hero under the big ribcage at the mission point (13,-11), game camera and a closer low view.
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
await p.goto(`${U}?auto=1&cls=warrior&nome=Costelas&livre=1&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>__d3.goBiome('dunes'));await p.waitForTimeout(8000);
await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(13,-11);__d3.cam();});await p.waitForTimeout(3000);await p.screenshot({path:'.local/shots/dunes/costelas-jogo.png'});
await p.evaluate(()=>__d3.cam(4,3.5,-2,13,1.6,-11));await p.waitForTimeout(3000);await p.screenshot({path:'.local/shots/dunes/costelas-perto.png'});
await b.close();
