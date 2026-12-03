import {chromium} from 'playwright';
const out=process.argv[2];
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const fera of ['symbiont','bulwark','frostling']){
 const p=await browser.newPage({viewport:{width:1000,height:640}});p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 await p.goto(`http://localhost:5199/3d.html?auto=1&cls=xenobinder&fera=${fera}`,{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
 await p.evaluate(()=>{__d3.npcs(false);__d3.tp(0,24);__d3.zoom(.6);});await p.evaluate(()=>__d3.advance(2));
 await p.evaluate(()=>{const pt=__d3.pet();pt.g.position.set(1.4,0,24.6);});await p.evaluate(()=>__d3.advance(.1));await p.waitForTimeout(500);
 await p.screenshot({path:`${out}/e-${fera}-idle.png`});
 if(fera==='bulwark'){await p.evaluate(()=>{__d3.state;});await p.evaluate(()=>{__d3.aim(0,20);__d3.skill(0);});
  for(const t of [.2,.3,.3]){await p.evaluate(t=>__d3.advance(t),t);console.log('t',t,JSON.stringify(await p.evaluate(()=>({shield:__d3.state.shield,mana:__d3.state.mana,petAnim:__d3.state.petAnim}))));}
  await p.waitForTimeout(300);await p.screenshot({path:`${out}/e-bulwark-shield.png`});}
 await p.close();}
await browser.close();
