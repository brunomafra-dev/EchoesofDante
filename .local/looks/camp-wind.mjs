import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
// Painted camp finishing: wind, pollen and falling leaves. Two frames 0.8 s apart and a map of what changed between them
// (white = moved), from the game camera and a wider view; plus render time. Usage: node camp-wind.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0;
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error'||/shader|program/i.test(m.text()))console.log('console',m.type(),m.text().slice(0,300));});
await p.goto(`${U}?auto=1&cls=hunter&nome=Vento&estilo=pintado${process.argv[5]??""}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();__d3.npcs(false);__d3.tp(-18,8);});await p.waitForTimeout(9000);
const diff=async(tag)=>{
 const a=(await p.screenshot()).toString('base64');await p.waitForTimeout(800);const c=(await p.screenshot()).toString('base64');
 writeFileSync(`${out}/vento-${tag}-a.png`,Buffer.from(a,'base64'));
 const r=await p.evaluate(async([a,c])=>{const load=s=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src='data:image/png;base64,'+s;});
  const [A,C]=await Promise.all([load(a),load(c)]),w=A.width,h=A.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
  g.drawImage(A,0,0);const da=g.getImageData(0,0,w,h).data;g.drawImage(C,0,0);const dc=g.getImageData(0,0,w,h).data;const o=g.createImageData(w,h);let n=0;
  for(let i=0;i<da.length;i+=4){const d=Math.abs(da[i]-dc[i])+Math.abs(da[i+1]-dc[i+1])+Math.abs(da[i+2]-dc[i+2]);const on=d>24;if(on)n++;const v=on?255:Math.round((da[i]+da[i+1]+da[i+2])/3*.25);o.data[i]=o.data[i+1]=o.data[i+2]=v;o.data[i+3]=255;}
  g.putImageData(o,0,0);return{changed:+(n/(w*h)*100).toFixed(2),png:cv.toDataURL('image/png').split(',')[1]};},[a,c]);
 writeFileSync(`${out}/vento-${tag}-diff.png`,Buffer.from(r.png,'base64'));console.log(tag,'pixels mudando em 0,8 s:',r.changed+'%');};
await diff('jogo');
await p.evaluate(()=>__d3.cam(-10,22,24,-14,0,0));await p.waitForTimeout(3000);await diff('amplo');await p.evaluate(()=>__d3.cam());
console.log('perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
console.log('erros de página',errs);await b.close();
