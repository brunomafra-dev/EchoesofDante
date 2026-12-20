import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// ?mundo, phase 2: the closed trail to the Siroco is barred (message near it, the hero held), the Atlas draws the
// world (trails, barrier, the hero), the Warden falls and the barrier goes out, and playing again the hero arrives
// where they stood. A fresh test character in a fresh browser profile (nobody's progress is touched).
// Usage: node world-passage.mjs [base] [gpu]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',out='.local/shots/passage';mkdirSync(out,{recursive:true});
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{bad++;console.log('pageerror',e.message);});
const Z='mundo=1&zonas=camp,domain,dunes';
await p.goto(`${U}?auto=1&cls=warrior&nome=Passagem&${Z}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();__d3.goBiome('domain');});await p.waitForTimeout(3000);
await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())if(!e.boss)e.hp=0;});
await p.waitForFunction(()=>__d3.world.barrierState().length>0,null,{timeout:120000});
let bar=(await p.evaluate(()=>__d3.world.barrierState()))[0];
ok('trilha para o Siroco tem barreira',bar.to==='dunes'&&bar.want===1,JSON.stringify(bar));
const L=Math.hypot(bar.x,bar.z),dx=bar.x/L,dz=bar.z/L;
await p.evaluate(([x,z])=>{__d3.tp(x,z);__d3.advance(.1);},[bar.x-dx*4,bar.z-dz*4]);await p.waitForTimeout(800);
const hint=await p.evaluate(()=>{const h=document.getElementById('portalhint');return{on:h.classList.contains('on'),t:h.textContent};});
ok('perto da barreira: passagem fechada e o que abre',hint.on&&/Passagem fechada/.test(hint.t)&&/Warden|Guardião|derrote/i.test(hint.t),JSON.stringify(hint));
await p.screenshot({path:`${out}/1-barreira.png`,timeout:120000});
const held=await p.evaluate(([x,z])=>{__d3.tp(x,z);__d3.advance(.1);const s=__d3.state.pos;return Math.hypot(s[0],s[2]);},[bar.x+dx*6,bar.z+dz*6]);
ok('não passa da barreira',held<41,`a ${held.toFixed(1)} m do centro`);
// the Atlas
await p.evaluate(()=>document.getElementById('mapbtn').click());await p.waitForTimeout(700);
const atlas=await p.evaluate(()=>({me:!!document.querySelector('.atlas svg .me'),bar:document.querySelectorAll('.atlas svg .bar').length,trails:document.querySelectorAll('.atlas svg path.trail').length,shut:document.querySelectorAll('.atlas svg path.trail.shut').length}));
ok('Atlas: herói, trilhas e passagem fechada',atlas.me&&atlas.bar===1&&atlas.trails===2&&atlas.shut===1,JSON.stringify(atlas));
await p.screenshot({path:`${out}/2-atlas.png`,timeout:120000});
await p.keyboard.press('Escape');await p.evaluate(()=>{const m=document.getElementById('modal');m.classList.remove('on');});await p.waitForTimeout(300);
await p.evaluate(()=>{window.__seen=[];new MutationObserver(()=>window.__seen.push(document.body.innerText.slice(0,4000))).observe(document.body,{subtree:true,childList:true,characterData:true});});
// the Warden falls (a real fight's end: the boss is called and dies)
await p.evaluate(()=>{__d3.tp(0,6);});
for(let i=0;i<30&&!(await p.evaluate(()=>{const d=__d3;d.safe();d.bossNow();d.advance(.5);return d.list().some(e=>e.boss);}));i++)await p.waitForTimeout(1000);
const fell=await p.evaluate(()=>{const d=__d3;d.safe();for(const e of d.list())if(e.boss)e.hit(1e6,e.pos);for(let i=0;i<6;i++)d.advance(.2);return d.journal().beaten('warden');});
ok('o Warden cai',fell);
await p.evaluate(([x,z])=>{__d3.tp(x,z);__d3.advance(.05);},[bar.x-dx*7,bar.z-dz*7]);await p.waitForTimeout(700);await p.screenshot({path:`${out}/3-abrindo.png`,timeout:120000});
await p.evaluate(()=>{for(let i=0;i<50&&__d3.world.barrierState().length;i++)__d3.advance(.1);});await p.waitForTimeout(2200);
bar=await p.evaluate(()=>__d3.world.barrierState());
const toast=await p.evaluate(()=>window.__seen.some(t=>t.includes('A passagem para Bacia do Siroco se abriu')));
ok('a barreira se apaga e o aviso aparece',bar.length===0&&toast,JSON.stringify({bar,toast}));
const through=await p.evaluate(()=>{const q=__d3.world.trailAt('dunes',.3);__d3.tp(q.x,q.z);__d3.advance(.1);const s=__d3.state.pos;return Math.hypot(s[0],s[2]);});
ok('agora a trilha passa',through>45,`a ${through.toFixed(1)} m do centro`);
await p.screenshot({path:`${out}/4-aberta.png`,timeout:120000});
// arrival: stand somewhere in the Profundezas, leave, play again
await p.evaluate(()=>{__d3.tp(12,-6);__d3.advance(.05);});await p.waitForTimeout(5000);
const saved=await p.evaluate(()=>{const r=JSON.parse(localStorage.getItem('dante3d.heroes'));return r.list.find(h=>h.id===r.current).at;});
ok('o lugar fica salvo com o personagem',saved&&saved.b==='domain'&&Math.abs(saved.x-12)<1&&Math.abs(saved.z+6)<1,JSON.stringify(saved));
await p.goto(`${U}?${Z}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>document.getElementById('s-play').click());await p.waitForTimeout(3000);
const back=await p.evaluate(()=>({b:__d3.state.biome,pos:__d3.state.pos}));
ok('ao voltar, chega onde estava',back.b==='domain'&&Math.abs(back.pos[0]-12)<1.5&&Math.abs(back.pos[2]+6)<1.5,JSON.stringify(back));
await p.screenshot({path:`${out}/5-chegada.png`,timeout:120000});
console.log('FIM · falhas',bad);await b.close();
