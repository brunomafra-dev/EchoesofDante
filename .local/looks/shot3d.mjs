import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
mkdirSync('shots/g',{recursive:true});
const jobs=JSON.parse(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const j of jobs){
 const page=await browser.newPage({viewport:{width:j.w||1100,height:j.h||650},deviceScaleFactor:j.dpr||1,hasTouch:!!j.touch,isMobile:!!j.touch});
 await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('requestfailed',r=>console.log('reqfail',r.url()));page.on('pageerror',e=>console.log('pageerror',e.message));page.on('console',m=>{console.log(m.type(),m.text())});
 await page.goto('http://localhost:5199/3d.html'+(j.q||''),{waitUntil:'domcontentloaded',timeout:240000});
 await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:120000});
 for(const s of j.steps){
  if(s.eval)await page.evaluate(s.eval);
  if(s.wait)await page.waitForTimeout(s.wait);
  if(s.key)await page.keyboard.down(s.key);if(s.up)await page.keyboard.up(s.up);
  if(s.shot)await page.screenshot({path:`shots/g/${s.shot}.png`});
  if(s.log)console.log(s.log,JSON.stringify(await page.evaluate('window.__d3.state')));
 }
 await page.close();
}
await browser.close();
