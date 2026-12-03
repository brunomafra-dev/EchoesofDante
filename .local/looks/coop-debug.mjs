import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:900,height:620}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
const p=await ctx.newPage();p.on('console',m=>console.log('console',m.text().slice(0,200)));p.on('websocket',ws=>{console.log('ws',ws.url());ws.on('framesent',f=>console.log('sent',String(f.payload).slice(0,120)));ws.on('framereceived',f=>console.log('recv',String(f.payload).slice(0,160)));ws.on('close',()=>console.log('ws closed'));});
await p.goto('http://localhost:5211/3d.html?auto=1&cls=hunter&nome=Beto&sala=ABCD',{waitUntil:'domcontentloaded',timeout:240000});
await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(4000);
console.log('toast',await p.evaluate(()=>document.getElementById('toast').textContent));
await b.close();
