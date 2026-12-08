import {chromium} from 'playwright';
// Profundezas pintadas, etapa 5: light and colour. Game-camera shots in the arena, by the pillars, in the forest, by a
// mound and at the south portal, plus a wide view and a low look along the forest; for each, mean light, % dark,
// % blown and saturation. Run with one tag before and another after a change to compare.
// Usage: node domain-light.mjs <outdir> <tag> [base] [gpu] [query]
const out=process.argv[2],tag=process.argv[3]??'x',U=(process.argv[4]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[5]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0;
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error'||/shader|program/i.test(m.text()))console.log('console',m.type(),m.text().slice(0,300));});
await p.goto(`${U}?auto=1&cls=hunter&nome=Luz&livre=1&estilo=pintado${process.argv[6]??''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(8000);
const stats=async()=>p.evaluate(async s=>{const i=new Image();await new Promise(ok=>{i.onload=ok;i.src='data:image/png;base64,'+s;});
 const cv=document.createElement('canvas');cv.width=i.width;cv.height=i.height;const g=cv.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,i.width,i.height).data;
 let L=0,dark=0,blown=0,S=0,n=0;for(let k=0;k<d.length;k+=16){const r=d[k],gg=d[k+1],bb=d[k+2],l=.2126*r+.7152*gg+.0722*bb,mx=Math.max(r,gg,bb),mn=Math.min(r,gg,bb);
  L+=l;if(l<28)dark++;if(l>240)blown++;S+=mx?(mx-mn)/mx:0;n++;}
 return{luz:Math.round(L/n),escuro:+(dark/n*100).toFixed(1),estourado:+(blown/n*100).toFixed(1),saturacao:+(S/n).toFixed(2)};},(await p.screenshot()).toString('base64'));
const shot=async(name)=>{await p.screenshot({path:`${out}/dluz-${tag}-${name}.png`});console.log(name,JSON.stringify(await stats()));};
const calm=(x,z)=>p.evaluate(([x,z])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.cam();},[x,z]);
for(const [name,x,z] of [['arena',0,4],['pilares',-10,-21],['mata',-16,-30],['morro',30,9],['portal',2,-33]]){await calm(x,z);await p.waitForTimeout(3500);await calm(x,z);await p.waitForTimeout(600);await shot(name);}
await p.evaluate(()=>__d3.cam(0,40,46,0,0,-2));await p.waitForTimeout(3500);await shot('amplo');
await p.evaluate(()=>__d3.cam(-4,2.6,-16,-20,3,-40));await p.waitForTimeout(3500);await shot('rasante');await p.evaluate(()=>__d3.cam());
console.log('perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
console.log('erros de página',errs);await b.close();
