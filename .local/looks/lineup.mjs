import {chromium} from 'playwright';
const sets=JSON.parse(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1300,height:700}});
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto('http://localhost:5199/3d.html'+(process.argv[3]||''),{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
await page.evaluate(()=>{window.__menace=(location.hash?['#ffb030','#ff4a3a','#9dff4a','#c070ff','#6fe0ff','#ffd060']:null);const d=window.__d3;d.enter();d.goBiome('springs');for(const e of d.list())e.g.removeFromParent();d.list().length=0;d.tp(0,30);document.querySelectorAll('#ui > *').forEach(e=>{if(!e.classList.contains('lbl'))e.style.visibility='hidden'});});
for(const [shot,files] of Object.entries(sets)){
 const info=await page.evaluate(async(files)=>{const d=window.__d3,T=d.qa.T;window.__lu?.forEach(o=>o.removeFromParent());window.__lu=[];document.querySelectorAll('.lbl').forEach(e=>e.remove());
  const out=[];const cols=Math.min(6,files.length),rows=Math.ceil(files.length/cols);
  for(let i=0;i<files.length;i++){const g=await d.qa.glb('/.local/quaternius-monsters/'+files[i]+'.glb');const m=g.scene;
   const b=new T.Box3().setFromObject(m),sz=b.getSize(new T.Vector3());const k=1.8/Math.max(sz.y,sz.x*.8,sz.z*.8);m.scale.setScalar(k);
   const c=i%cols,r=Math.floor(i/cols);const grp=new T.Group();grp.position.set((c-(cols-1)/2)*3.2,0,-r*3.4);grp.add(m);m.position.y=-b.min.y*k;m.rotation.y=.5;
   m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});if(window.__menace)d.qa.menace(m,window.__menace[i%window.__menace.length]);d.qa.ink(m,'#120c0a');
   const idle=g.animations.find(a=>/idle/i.test(a.name))||g.animations[0];if(idle){const mx=new T.AnimationMixer(m);mx.clipAction(idle).play();mx.update(.4);}
   d.scene.add(grp);window.__lu.push(grp);out.push(files[i]+' tris~'+(()=>{let t=0;m.traverse(o=>{if(o.isMesh)t+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});return Math.round(t)})()+' anims:'+g.animations.map(a=>a.name).join(','));
   const lb=document.createElement('div');lb.className='lbl';lb.textContent=files[i].replace(/_[A-Za-z0-9]{10}$/,'');lb.style.cssText='position:absolute;color:#fff;font:600 13px sans-serif;text-shadow:0 0 3px #000;transform:translate(-50%,0)';document.getElementById('ui').appendChild(lb);lb.dataset.x=grp.position.x;lb.dataset.z=grp.position.z;}
  const dep=rows*3.4;d.cam(0,5+rows*1.6,8+rows*2,0,.9,-dep/2+1.2);d.advance(.05);
  setTimeout(()=>{const cam=d.scene.children.find(o=>o.isCamera);},0);
  return out;},files);
 console.log(shot+'\n '+info.join('\n '));
 await page.waitForTimeout(3500);
 await page.evaluate(()=>{const d=window.__d3,T=d.qa.T;const cam=window.__d3.renderer&&null;});
 await page.screenshot({path:`shots/fix/${shot}.png`});
}
await browser.close();
