import {chromium,devices} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
const page=await ctx.newPage();
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
await page.screenshot({path:'shots/fix/mob_creator.png'});
await page.evaluate(async()=>{const d=window.__d3;await d.change({weapon:'saber'});d.enter();d.goBiome('camp');const H=d.habs()[0];d.tp(H.x*.8,H.z*.8);d.advance(.8);});
const b=await page.locator('#t-atk').boundingBox();console.log('atk button',JSON.stringify(b));
const before=await page.evaluate(()=>window.__d3.list().filter(e=>e.hp<e.spec.hp).length);
for(let i=0;i<6;i++){await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.evaluate(()=>window.__d3.advance(.5));}
const after=await page.evaluate(()=>({hurt:window.__d3.list().filter(e=>e.hp<e.spec.hp).length,anim:window.__d3.state.anim,pos:window.__d3.state.pos.map(v=>+v.toFixed(1)),bars:document.querySelectorAll('.ebar').length}));
console.log('hurt before',before,'after',JSON.stringify(after));
await page.waitForTimeout(3000);await page.screenshot({path:'shots/fix/mob_play.png'});
await browser.close();
