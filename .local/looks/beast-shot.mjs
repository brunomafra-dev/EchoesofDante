import {chromium} from 'playwright';
const out=process.argv[2];const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1000,height:600}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
await p.goto('http://localhost:5211/3d.html?auto=1&livre&cls=xenobinder&fera=symbiont&nome=F',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);const e=__d3.spawn(0,25,'iceCarapace');e.hp=e.hpMax=4000;__d3.pet().g.position.set(0,0,27);});
for(let i=0;i<40;i++)await p.evaluate(()=>{__d3.tp(0,30);__d3.advance(.1);});
await p.waitForTimeout(1500);await p.screenshot({path:`${out}/fera-camera-normal.png`});await b.close();
