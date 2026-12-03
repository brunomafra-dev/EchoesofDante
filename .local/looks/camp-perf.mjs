import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
await p.goto('http://localhost:5211/3d.html?auto=1&cls=hunter&nome=P&estilo=pintado',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.tp(2,6);});await p.waitForTimeout(8000);
const r=await p.evaluate(()=>{const out=[];__d3.perf(3);out.push(['tudo',__d3.perf(4)]);
 const groups={};__d3.scene.traverse(o=>{if(o.isInstancedMesh){const n=(o.material.map?.name||o.material.name||'?');(groups[n]??=[]).push(o);}});
 out.push(['grupos',Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.reduce((s,o)=>s+o.count,0)]))]);
 for(const [k,v] of Object.entries(groups)){v.forEach(o=>o.visible=false);out.push(['sem '+k,__d3.perf(3)]);v.forEach(o=>o.visible=true);}
 return out;});
for(const [k,v] of r)console.log(k,JSON.stringify(v));await b.close();
