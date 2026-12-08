import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
// Profundezas pintadas, etapa 4: wind, spores and leaves. Counts the spores and the leaves (falling and lying on the
// ground), logs the spores' average height (they rise and start again low), then two frames 0.8 s apart and a map of what changed (white = moved) from the game
// camera, a low camera over the floor and a wider view; plus render time. Usage: node domain-air.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let errs=0,bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error'||/shader|program/i.test(m.text()))console.log('console',m.type(),m.text().slice(0,300));});
await p.goto(`${U}?auto=1&cls=hunter&nome=Ar&livre=1&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.goBiome('domain');});await p.waitForTimeout(1500);
const calm=()=>p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(-10,-21);});
await calm();await p.waitForTimeout(14000);await calm();
// the region's air: spores (points) and leaves (instanced planes); lying leaves have their face up
const air=()=>p.evaluate(()=>{let sp=null,lv=null;__d3.scene.traverse(o=>{if(o.isPoints&&o.material.map&&o.geometry.attributes.position.count>=200)sp=o;if(o.isInstancedMesh&&o.geometry.type==='PlaneGeometry'&&o.count<100)lv=o;});
 const r={spores:sp?.geometry.attributes.position.count??0,size:sp?.material.size,y:0,leaves:lv?.count??0,lying:0,falling:0};
 if(sp){const a=sp.geometry.attributes.position.array;let s=0;for(let i=1;i<a.length;i+=3)s+=a[i];r.y=+(s/(a.length/3)).toFixed(3);}
 if(lv){const m=new __d3.qa.T.Matrix4(),e=m.elements;for(let i=0;i<lv.count;i++){lv.getMatrixAt(i,m);const k=Math.hypot(e[8],e[9],e[10]);if(k>1e-3&&Math.abs(e[9])/k>.99&&e[13]<4)r.lying++;else r.falling++;}}
 return r;});
const a0=await air();
ok('esporos da floresta (menores que o pólen do acampamento)',a0.spores===320&&a0.size<.2,JSON.stringify(a0));
ok('folhas: 64, parte deitada no chão',a0.leaves===64&&a0.lying>0&&a0.falling>0,`deitadas ${a0.lying} · caindo ${a0.falling}`);
// spores rise: the average height of the ones not wrapping round grows over a few seconds (sampled twice)
const ys=[];for(let i=0;i<3;i++){ys.push((await air()).y);await p.waitForTimeout(1500);}
console.log('altura média dos esporos',ys.join(' → '));
const diff=async(tag)=>{
 const a=(await p.screenshot()).toString('base64');await p.waitForTimeout(800);const c=(await p.screenshot()).toString('base64');
 writeFileSync(`${out}/ar-${tag}-a.png`,Buffer.from(a,'base64'));
 const r=await p.evaluate(async([a,c])=>{const load=s=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src='data:image/png;base64,'+s;});
  const [A,C]=await Promise.all([load(a),load(c)]),w=A.width,h=A.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
  g.drawImage(A,0,0);const da=g.getImageData(0,0,w,h).data;g.drawImage(C,0,0);const dc=g.getImageData(0,0,w,h).data;const o=g.createImageData(w,h);let n=0;
  for(let i=0;i<da.length;i+=4){const d=Math.abs(da[i]-dc[i])+Math.abs(da[i+1]-dc[i+1])+Math.abs(da[i+2]-dc[i+2]);const on=d>24;if(on)n++;const v=on?255:Math.round((da[i]+da[i+1]+da[i+2])/3*.25);o.data[i]=o.data[i+1]=o.data[i+2]=v;o.data[i+3]=255;}
  g.putImageData(o,0,0);return{changed:+(n/(w*h)*100).toFixed(2),png:cv.toDataURL('image/png').split(',')[1]};},[a,c]);
 writeFileSync(`${out}/ar-${tag}-diff.png`,Buffer.from(r.png,'base64'));console.log(tag,'pixels mudando em 0,8 s:',r.changed+'%');return r.changed;};
await calm();await p.waitForTimeout(3000);ok('a mata se mexe na câmera de jogo',await diff('jogo')>.3);
// low camera over the forest floor, looking along it (leaves lying, spores against the shade)
await p.evaluate(()=>__d3.cam(-4,2.2,-15,-12,1,-26));await p.waitForTimeout(2500);await diff('chao');
await p.evaluate(()=>__d3.cam(2,16,-6,-12,2,-26));await p.waitForTimeout(2500);await diff('amplo');await p.evaluate(()=>__d3.cam());
console.log('perf',JSON.stringify(await p.evaluate(()=>__d3.perf(5))));
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
