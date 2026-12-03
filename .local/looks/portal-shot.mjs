import {chromium} from 'playwright';
const out=process.argv[2],tag=process.argv[3]??'antes',extra=process.argv[4]??'';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1100,height:640}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`http://localhost:5211/3d.html?auto=1&cls=warrior&nome=Portal${extra}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
for(const bi of ['camp','domain']){await p.evaluate(b=>__d3.goBiome(b),bi);await p.waitForTimeout(800);
 for(const [nm,z] of [['norte',-35],['sul',35]]){
  const info=await p.evaluate(z=>{let n=0,vis=0;__d3.scene.traverse(o=>{if(o.isMesh&&o.geometry?.type==='TorusGeometry'&&Math.abs(o.getWorldPosition(new __d3.qa.T.Vector3()).z-z)<3){n++;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;if(v)vis++;}});return {aneis:n,visiveis:vis};},z);
  if(!info.aneis)continue;
  await p.evaluate(z=>{__d3.tp(0,z-Math.sign(z)*7);__d3.cam(0,7,z-Math.sign(z)*16,0,2,z);},z);await p.waitForTimeout(1500);
  console.log(bi,nm,JSON.stringify(info));await p.screenshot({path:`${out}/portal-${tag}-${bi}-${nm}.png`});}}
await p.evaluate(()=>__d3.cam());await b.close();
