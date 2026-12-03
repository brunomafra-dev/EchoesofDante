import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:900,height:550}});
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
console.log(await page.evaluate(async()=>{const d=window.__d3;await d.change({weapon:'saber'});d.enter();d.goBiome('springs');for(const e of d.list())e.g.removeFromParent();d.list().length=0;d.tp(0,0);const e=d.spawn(0,-6,'crawler');const o=[];
 for(let i=0;i<30;i++){d.advance(.1);if(i%3==0)o.push(`${e.state} d=${Math.hypot(e.pos.x-d.state.pos[0],e.pos.z-d.state.pos[2]).toFixed(2)} v=${e.vel.length().toFixed(2)} cd=${e.moveCd?.toFixed?.(2)} hero=${d.state.pos.map(v=>v.toFixed(1))}`);}return o.join('\n');}));
await browser.close();
