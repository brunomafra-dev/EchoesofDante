import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:900,height:550}});
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('PAGEERROR',e.message,e.stack?.split('\n')[1]));
await page.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
console.log(await page.evaluate(async()=>{const d=window.__d3;await d.change({weapon:'saber'});d.enter();const out=[];
 for(const [b,k] of [['camp','crawler'],['dunes','duneAntlion'],['dunes','glassAntlion'],['dunes','dunePouncer'],['frost','frostWyvern'],['frost','vesper']]){
  d.goBiome(b);for(const e of d.list())e.g.removeFromParent();d.list().length=0;d.tp(0,0);const e=d.spawn(0,-6,k);const hp0=d.hp();const seen=new Set();
  for(let i=0;i<80&&e.state!=='dead';i++){d.advance(.1);seen.add(e.state+':'+(e.look.cur||'-'));}
  e.hit(99999,e.pos);let t=0;while(!e.gone&&t<8){d.advance(.25);t+=.25;}
  out.push(`${k}: states ${[...seen].join(',')} | hero hp ${Math.round(hp0)}->${Math.round(d.hp())} | removed after death ${e.gone} (${t}s)`);}
 return out.join('\n');}));
await browser.close();
