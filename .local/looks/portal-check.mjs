import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:480,height:320}})).newPage();
await p.goto('http://localhost:5211/3d.html?auto=1&livre&cls=hunter&nome=QA',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
for(const [x,z] of [[0,30],[-14,4],[0,0]]){
 await p.evaluate(([x,z])=>{__d3.goBiome('dunes');__d3.tp(x,z);},[x,z]);
 for(let i=0;i<50;i++){await p.evaluate(()=>{__d3.hurt(-300);__d3.advance(.1);});await p.waitForTimeout(60);}
 console.log(`parado em ${x},${z} por 5 s →`,await p.evaluate(()=>__d3.state.biome+' em '+__d3.state.pos.map(v=>+v.toFixed(1))));}
await b.close();
