import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [vw,vh,touch] of [[1200,700,false],[390,844,true]]){
const page=await (await browser.newContext({viewport:{width:vw,height:vh},hasTouch:touch,isMobile:touch})).newPage();
page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto('http://localhost:5199/3d.html?bestiario',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>document.getElementById('b-name')?.textContent,null,{timeout:180000});
await page.evaluate(()=>window.__d3.advance(.5));await page.waitForTimeout(3000);
await page.screenshot({path:`shots/fix/best_${vw}_1.png`});
for(let i=0;i<4;i++)await page.click('#b-next');
await page.click('#bestiary .bm button[data-m="attack"]');await page.evaluate(()=>window.__d3.advance(.35));await page.waitForTimeout(3000);
console.log(vw,await page.evaluate(()=>document.getElementById('b-name').textContent+' | '+document.getElementById('b-info').textContent+' | '+document.getElementById('b-count').textContent));
await page.screenshot({path:`shots/fix/best_${vw}_2.png`});
}
await browser.close();
