import {chromium} from 'playwright';import {writeFileSync} from 'fs';
const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');});
await p.goto('http://localhost:5211/3d.html?auto=1&cls=warrior&nome=Andar&mundo=1',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
const r=await p.evaluate(()=>{const w=__d3.world;const g=w.trailAt('domain',.5);return{url:w.mask.image.toDataURL('image/png'),box:w.maskBox,g,origin:w.origin};});
writeFileSync('.local/shots/world/mask.png',Buffer.from(r.url.split(',')[1],'base64'));console.log(JSON.stringify({box:r.box,g:r.g}));
await b.close();
