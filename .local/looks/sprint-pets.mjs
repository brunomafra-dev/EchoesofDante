import {chromium} from 'playwright';
const out=process.argv[2],only=process.argv[3]||'';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function open(q,init){const page=await browser.newPage({viewport:{width:1200,height:700}});
 page.on('pageerror',e=>console.log('pageerror',e.message));page.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});
 await page.addInitScript(init||(()=>{try{localStorage.setItem('dante3d.help','1')}catch{}}));
 await page.goto('http://localhost:5199/3d.html'+q,{waitUntil:'domcontentloaded',timeout:240000});
 await page.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});return page;}
const shot=(p,n)=>p.screenshot({path:`${out}/${n}.png`});
if(!only||only==='a'){ // fresh: creator with name, Domador and companion preview
 const p=await open('');await p.waitForTimeout(1500);
 await p.click('#o-class button:nth-child(4)');await p.waitForTimeout(2500);await shot(p,'a1-creator-xeno');
 await p.click('#o-pet button:nth-child(2)');await p.waitForTimeout(2000);await shot(p,'a2-creator-bulwark');
 await p.click('#o-pet button:nth-child(3)');await p.waitForTimeout(2000);await shot(p,'a3-creator-frost');
 await p.click('#go');await p.waitForTimeout(500);console.log('noname state',JSON.stringify(await p.evaluate(()=>__d3.state.mode)));
 await p.fill('#o-name','Bruno');await p.click('#go');await p.waitForTimeout(3000);
 console.log('after create',JSON.stringify(await p.evaluate(()=>{const s=__d3.state;return{mode:s.mode,name:s.name,pet:s.pet,roster:s.roster,reach:s.reachable,ls:localStorage.getItem('dante3d.heroes')};})));
 await shot(p,'a4-play');
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(2500);
 await shot(p,'a5-select-after-reload');await p.close();}
if(!only||only==='b'){ // migration of an existing character and progress
 const p=await open('',()=>{localStorage.setItem('dante3d.help','1');localStorage.setItem('dante3d.look',JSON.stringify({sex:'female',skin:3,hair:'long01',hairColor:2,brows:'eyebrow001',outfit:'reinforced',cloth:0,weapon:'gauntlet',helmet:false}));localStorage.setItem('dante3d.missions',JSON.stringify({active:'forges',done:['recon','survival','signal'],goals:['clearing','roots','water','biology','echo1','echo2','echo3','passage'],credits:90}));});
 await p.waitForTimeout(2500);await shot(p,'b1-select-migrated');
 console.log('migrated',JSON.stringify(await p.evaluate(()=>({roster:__d3.state.roster,heroes:localStorage.getItem('dante3d.heroes'),old:!!localStorage.getItem('dante3d.missions')}))));
 await p.click('#s-play');await p.waitForTimeout(2500);
 console.log('journal',JSON.stringify(await p.evaluate(()=>{const j=__d3.journal();return{active:j.active,done:[...j.done],reach:__d3.state.reachable,credits:j.credits};})));
 await p.close();}
if(!only||only==='c'){ // companion in play: follow, bite, command, pen
 for(const fera of ['symbiont','bulwark','frostling']){
  const p=await open(`?auto=1&cls=xenobinder&fera=${fera}&nome=Teste`);await p.waitForTimeout(1500);
  await p.evaluate(()=>{__d3.npcs(false);__d3.tp(0,24);});await p.evaluate(()=>{__d3.spawn(1.5,20,'crawler');__d3.spawn(-1.5,19,'skitter');});
  await p.evaluate(()=>__d3.advance(1.5));await p.waitForTimeout(400);await shot(p,`c-${fera}-1`);
  await p.evaluate(()=>{__d3.aim(0,19.5);__d3.skill(0);});await p.evaluate(()=>__d3.advance(.45));await p.waitForTimeout(300);await shot(p,`c-${fera}-2-command`);
  await p.evaluate(()=>__d3.advance(3));
  console.log(fera,JSON.stringify(await p.evaluate(()=>{const s=__d3.state;return{pet:s.pet,petPos:s.petPos.map(v=>+v.toFixed(1)),anim:s.petAnim,shield:s.shield,hp:s.hp,mana:s.mana,enemies:__d3.list().map(e=>[e.kind,Math.round(e.hp),e.state])};})));
  if(fera==='frostling'){await p.evaluate(()=>{__d3.tp(-5.6,1.6);});await p.evaluate(()=>__d3.advance(.5));await p.evaluate(()=>__d3.interact());await p.waitForTimeout(600);await shot(p,'c-pen');
   await p.click('.pen[data-p="bulwark"]');await p.waitForTimeout(800);console.log('swapped',JSON.stringify(await p.evaluate(()=>({pet:__d3.state.pet,saved:JSON.parse(localStorage.getItem('dante3d.heroes')).list[0].pet}))));}
  await p.close();}}
if(!only||only==='d'){ // the forest of the guardian
 const p=await open('?auto=1&cls=warrior&nome=Guerreiro');await p.waitForTimeout(1000);
 await p.evaluate(()=>{__d3.tp(0,-33);});await p.evaluate(()=>__d3.advance(.3));await p.waitForTimeout(300);await shot(p,'d0-camp-portal');
 console.log('camp portal',JSON.stringify(await p.evaluate(()=>({b:__d3.state.biome,hint:document.getElementById('portalhint').textContent}))));
 await p.evaluate(()=>{__d3.goBiome('domain');});await p.waitForTimeout(3000);await p.evaluate(()=>__d3.advance(.5));
 await shot(p,'d1-domain-arrival');
 await p.evaluate(()=>{__d3.tp(0,-31);});await p.evaluate(()=>__d3.advance(.5));await p.waitForTimeout(300);
 console.log('sealed',JSON.stringify(await p.evaluate(()=>({pos:__d3.state.pos.map(v=>+v.toFixed(1)),hint:document.getElementById('portalhint').textContent,biomes:document.getElementById('biomes').textContent}))));
 await shot(p,'d2-sealed');
 await p.evaluate(()=>{__d3.cam(0,30,26,0,0,0);});await p.waitForTimeout(1500);await shot(p,'d3-overview');
 await p.evaluate(()=>{__d3.cam();__d3.tp(0,12);__d3.bossNow();});await p.evaluate(()=>__d3.advance(1));await p.waitForTimeout(600);await shot(p,'d4-warden');
 console.log('warden',JSON.stringify(await p.evaluate(()=>__d3.list().filter(e=>e.boss).map(e=>[e.kind,e.pos.x.toFixed(1),e.pos.z.toFixed(1)]))));
 await p.evaluate(()=>{const w=__d3.list().find(e=>e.boss);w.hit(99999,w.pos);});await p.evaluate(()=>__d3.advance(1));
 console.log('after warden',JSON.stringify(await p.evaluate(()=>({reach:__d3.state.reachable,bosses:[...__d3.journal().bosses]}))));
 await p.evaluate(()=>{__d3.tp(0,-31);});await p.evaluate(()=>__d3.advance(.5));
 console.log('portal open',JSON.stringify(await p.evaluate(()=>({hint:document.getElementById('portalhint').textContent}))));
 await p.close();}
await browser.close();
