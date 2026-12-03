import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const q of ['?auto=1&cls=hunter&nome=Beto&sala=ABCD','?auto=1&cls=hunter&nome=Beto&sala=ABCD']){
const ctx=await b.newContext({viewport:{width:900,height:620}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
const p=await ctx.newPage();p.on('console',m=>{if(m.text().includes('coop3d'))console.log('console',m.text());});p.on('requestfailed',r=>console.log('failed',r.url(),r.failure()?.errorText));p.on('response',r=>{if(r.url().includes('coop-config'))console.log('resp',r.status());});
await p.goto('http://localhost:5211/3d.html'+q,{waitUntil:'domcontentloaded',timeout:240000});
await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(12000);
console.log('toast',await p.evaluate(()=>document.getElementById('toast').textContent));
}
await b.close();
