import {chromium} from 'playwright';
// What the painted Profundezas draw on a phone: triangles and draw calls grouped by geometry/material name, and how
// many of them cast shadows. Usage: node domain-breakdown.mjs [base] [gpu] [extra query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});
const p=await (await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
await p.goto(`${U}?auto=1&cls=hunter&nome=Celular&livre=1&estilo=pintado${process.argv[4]??''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(9000);
const rows=await p.evaluate(()=>{const g={};__d3.scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;const geo=o.geometry,m=Array.isArray(o.material)?o.material[0]:o.material;
 const k=(geo.name||'?')+' | '+(m?.name||m?.type||'?');const n=o.isInstancedMesh?o.count:1,t=(geo.index?geo.index.count:geo.attributes.position.count)/3;
 const r=g[k]??={meshes:0,inst:0,tris:0,shadowTris:0};r.meshes++;r.inst+=n;r.tris+=t*n;if(o.castShadow)r.shadowTris+=t*n;});
 return Object.entries(g).map(([k,v])=>({k,...v,tris:Math.round(v.tris),shadowTris:Math.round(v.shadowTris)})).sort((a,b)=>b.tris-a.tris).slice(0,40);});
for(const r of rows)console.log(String(r.tris).padStart(8),String(r.shadowTris).padStart(8),String(r.meshes).padStart(4),String(r.inst).padStart(5),r.k);
await b.close();
