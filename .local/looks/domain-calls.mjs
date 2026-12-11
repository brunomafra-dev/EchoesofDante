import {chromium} from 'playwright';
// Which draws one frame of the Profundezas makes on a phone, by geometry/material, split into shadow pass and main pass.
// Usage: node domain-calls.mjs [base] [gpu] [atual|pintado] [x] [z]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',tag=process.argv[4]??'pintado',x=+(process.argv[5]??0),z=+(process.argv[6]??4);
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});
const p=await (await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
await p.goto(`${U}?auto=1&cls=hunter&nome=Celular&livre=1${tag==='pintado'?'&estilo=pintado':''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(9000);
await p.evaluate(([x,z])=>{__d3.finish(undefined,1);__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.cam();},[x,z]);await p.waitForTimeout(3000);
const rows=await p.evaluate(()=>{const r=__d3.renderer,orig=r.renderBufferDirect.bind(r),g={};
 r.renderBufferDirect=(cam,scene,geo,mat,obj,grp)=>{const pass=cam.isOrthographicCamera?'sombra':'tela';let top=obj;while(top.parent&&top.parent.type!=='Scene'&&top.parent.parent&&top.parent.parent.type!=='Scene')top=top.parent;const k=(obj.isInstancedMesh?'I ':'')+(geo.name||obj.name||'?')+' | '+(mat.name||mat.type)+' @'+(top.parent?.name||top.parent?.type)+'/'+(top.name||top.type)+':'+(top.userData?.kind??'');
  const e=g[k]??={sombra:0,tela:0,tris:0};e[pass]++;if(pass==='tela'){const t=(geo.index?geo.index.count:geo.attributes.position?.count??0)/3;e.tris+=Math.round(t*(obj.isInstancedMesh?obj.count:1));}return orig(cam,scene,geo,mat,obj,grp);};
 __d3.perf(1);r.renderBufferDirect=orig;return Object.entries(g).map(([k,v])=>({k,...v})).sort((a,b)=>(b.sombra+b.tela)-(a.sombra+a.tela));});
let S=0,Tl=0;for(const r of rows){S+=r.sombra;Tl+=r.tela;}console.log('total sombra',S,'tela',Tl);
for(const r of rows.slice(0,30))console.log(String(r.sombra).padStart(4),String(r.tela).padStart(4),String(r.tris).padStart(8),r.k);
await b.close();
