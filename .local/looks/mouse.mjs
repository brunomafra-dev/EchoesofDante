import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1000,height:600}});
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
const st=()=>page.evaluate(()=>{const d=window.__d3;return {anim:d.state.anim,pos:d.state.pos.map(v=>+v.toFixed(2))};});
for(const w of ['saber','carbine']){
 await page.evaluate(async(w)=>{const d=window.__d3;await d.change({weapon:w});d.enter();d.goBiome('springs');d.tp(0,0);},w);
 await page.waitForTimeout(1500);
 const before=await st();
 await page.mouse.move(500,200);await page.mouse.down({button:'left'});await page.evaluate(()=>window.__d3.advance(.3));const atk=await st();await page.mouse.up({button:'left'});
 await page.evaluate(()=>window.__d3.advance(1));const afterClick=await st();
 await page.mouse.down({button:'right'});await page.evaluate(()=>window.__d3.advance(.5));const skill=await st();await page.mouse.up({button:'right'});await page.evaluate(()=>window.__d3.advance(1.5));
 await page.keyboard.down('ArrowUp');await page.evaluate(()=>window.__d3.advance(.5));await page.keyboard.up('ArrowUp');const moved=await st();
 console.log(w,JSON.stringify({before,atk,afterClick,skill,moved}));
}
await browser.close();
