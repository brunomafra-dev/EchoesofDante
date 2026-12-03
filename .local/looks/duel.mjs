import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const cls of ['saber','carbine']){
const page=await browser.newPage({viewport:{width:900,height:550}});
await page.addInitScript(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}});page.on('pageerror',e=>console.log('pageerror',e.message));
await page.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:180000});
const r=await page.evaluate(async(w)=>{const d=window.__d3;await d.change({weapon:w,outfit:'basic'});d.enter();d.goBiome('domain');
 // lunge check on a crawler first
 let lungeLog='';
 if(w==='saber'){d.goBiome('springs');for(const e of d.list())e.dispose?.();d.list().length=0;const c=d.spawn(0,-7,'crawler');d.tp(0,0);d.aim(0,-7);d.tryAttack();d.advance(.6);lungeLog=`lunge: hero z ${d.state.pos[2].toFixed(1)} crawler hp ${Math.round(c.hp)}/70`;c.hp=0;d.list().length=0;d.goBiome('domain');}
 d.tp(0,0);d.advance(2.5);
 const boss=d.list().find(e=>e.boss);if(!boss)return 'no boss';
 let t=0,minHp=999;
 while(t<120&&boss.state!=='dead'&&!d.state.dead){
  const dx=boss.pos.x-d.state.pos[0],dz=boss.pos.z-d.state.pos[2],dist=Math.hypot(dx,dz);
  d.aim(boss.pos.x,boss.pos.z);
  if(boss.state==='wind'&&dist<6&&Math.random()<.5){d.keys.add(Math.random()<.5?'KeyA':'KeyD');d.roll();d.keys.clear();}
  else if(w==='carbine'&&dist<6){d.keys.add('KeyS');}
  else if(w==='carbine'&&dist>14){d.keys.add('KeyW');}
  else d.tryAttack();
  if(w==='saber'&&dist>3.2){d.keys.add(dz<0?'KeyW':'KeyS');}
  d.advance(.1);d.keys.clear();t+=.1;minHp=Math.min(minHp,d.hp());
 }
 return `${w}: ${lungeLog} | boss ${Math.round(boss.hp)}/${boss.spec.hp} after ${t.toFixed(0)}s, hero hp ${Math.round(d.hp())} dead=${d.state.dead} min=${Math.round(minHp)}`;},cls);
console.log(r);await page.close();}
await browser.close();
