import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
mkdirSync('shots/fix',{recursive:true});
const jobs=JSON.parse(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const j of jobs){
 const page=await browser.newPage({viewport:{width:j.w||1100,height:j.h||650}});
 await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('pageerror',e.message));
 await page.goto('http://localhost:5199/3d.html'+(j.q||''),{waitUntil:'domcontentloaded',timeout:240000});
 await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
 for(const s of j.steps){
  if(s.eval){const r=await page.evaluate(s.eval);if(r!==undefined)console.log(JSON.stringify(r));}
  if(s.wait)await page.waitForTimeout(s.wait);
  if(s.shot)await page.screenshot({path:`shots/fix/${s.shot}.png`});
 }
 await page.close();
}
await browser.close();
