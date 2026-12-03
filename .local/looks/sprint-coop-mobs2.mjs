import {chromium} from 'playwright';
import fs from 'node:fs';
// shared creatures, part 2: every class as the follower, handover in the middle of a fight, guards of a discovery, guardian's death
const out=process.argv[2],U=process.argv[3]??'http://localhost:5211/3d.html';
const log=(...a)=>{const s=a.join(' ');console.log(s);fs.appendFileSync(`${out}/mobs2.log`,s+'\n');};
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
async function open(br,q){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs++;log('pageerror',e.message.slice(0,300));});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;}
const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const A=await open(b1,'?auto=1&livre&cls=hunter&nome=Ana');
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
await A.evaluate(()=>{document.getElementById('mclose').click();__d3.goBiome('dunes');__d3.tp(0,26);});
let B;const step=async n=>{for(let i=0;i<n;i++){for(const p of [A,B])await p.evaluate(()=>__d3.advance(.1));await A.waitForTimeout(110);}};
const until=async(fn,n=60)=>{for(let i=0;i<n;i++){if(await fn())return true;await step(1);}return false;};
const mobs=p=>p.evaluate(()=>__d3.mobs()),sh=p=>p.evaluate(()=>__d3.sharing());
const heal=()=>Promise.all([A,B].map(p=>p.evaluate(()=>__d3.safe())));
async function join(cls,extra=''){B=await open(b2,`?auto=1&livre&cls=${cls}&nome=Beto&sala=${code}${extra}`);
 for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
 await B.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,0);});
 ok(`${cls} entra e segue`,await until(async()=>(await sh(B)).synced&&(await sh(A)).sharing,80));}
// a fresh creature of the keeper's game, beside B
async function fresh(dz){const had=new Set((await mobs(A)).map(m=>m.i));await heal();await B.evaluate(()=>__d3.tp(0,0));
 await A.evaluate(dz=>__d3.spawn(0,dz,'iceCarapace'),dz);let id=0;
 await until(async()=>{const m=(await mobs(A)).find(x=>x.i&&!had.has(x.i));id=m?.i??0;return id&&(await mobs(B)).some(x=>x.i===id);},40);return id;}
const where=async l=>log('      ',l,JSON.stringify(await Promise.all([A,B].map(p=>p.evaluate(()=>[__d3.state.biome,...__d3.state.pos.map(v=>Math.round(v))])))));
const inA=async id=>(await mobs(A)).find(m=>m.i===id);
async function hurts(label,dz,act,extra){const id=await fresh(dz);const h0=(await inA(id))?.hp;let h=h0,more=false;
 const r=await until(async()=>{await heal();await B.evaluate(([id,src])=>{const m=__d3.mobs().find(x=>x.i===id&&x.s!=='dead');if(m){__d3.aim(m.x,m.z);(0,eval)(src)();}},[id,`(${act})`]);const m=await inA(id);h=m?.hp;if(extra&&m&&extra(m))more=true;return !!m&&m.hp<h0-1&&(!extra||more);},70);
 ok(label,r,`vida no jogo de A ${h0} → ${h}`);if(!r)await where('onde estão');
 await A.evaluate(id=>{const c=__d3.list().find(e=>e.netId===id);c?.hit(99999,c.pos.clone().setX(99));},id);await step(3);return id;}
const atk='()=>__d3.tryAttack()',skill='()=>__d3.skill(.5)';
await join('warrior');
await hurts('Guerreiro seguidor: golpe',-2,atk);await hurts('Guerreiro seguidor: redemoinho',-2,skill);
// handover in the middle of a fight
{const id=await fresh(-2);const h0=(await inA(id)).hp;await until(async()=>{await heal();await B.evaluate(id=>{const m=__d3.mobs().find(x=>x.i===id);if(m){__d3.aim(m.x,m.z);__d3.tryAttack();}},id);return (await inA(id))?.hp<h0-1;},60);await step(4);
 const hA=(await inA(id))?.hp;await A.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{value:false,configurable:true});});
 ok('A esconde a aba e B assume no meio da luta',await until(async()=>{const a=await sh(A),b=await sh(B);return a.following&&a.synced&&!b.following;},60),JSON.stringify([await sh(A),await sh(B)]));
 const mB=(await mobs(B)).find(m=>m.i===id);ok('a criatura continua ferida, não volta cheia',!!mB&&!mB.p&&mB.hp<h0-1,`A ${hA} · B ${mB?.hp} · cheia ${h0}`);
 await A.evaluate(()=>__d3.tp(6,6));
 ok('B derruba e cai nos dois',await until(async()=>{await heal();await B.evaluate(id=>{const m=__d3.mobs().find(x=>x.i===id&&x.s!=='dead');if(m){__d3.aim(m.x,m.z);__d3.tryAttack();}},id);const d=async p=>{const m=(await mobs(p)).find(x=>x.i===id);return !m||m.s==='dead';};return (await d(A))&&(await d(B));},200));
 await step(50);const n=async p=>(await p.evaluate(()=>__d3.killLog())).filter(k=>k[0]===id);const ka=await n(A),kb=await n(B);
 ok('paga uma vez em cada jogo, mesmo com a troca',ka.filter(k=>k[2]==='pago').length===1&&kb.filter(k=>k[2]==='pago').length===1,JSON.stringify([ka,kb]));}
await B.context().close();B={evaluate:async()=>{}};await step(12);await A.evaluate(()=>__d3.tp(0,26));
await join('astral');
await hurts('Astral seguidor: tiro',-6,atk);await hurts('Astral seguidor: campo',-5,skill);
await B.evaluate(()=>__d3.cycleElement());
{const id=await fresh(-6);const h0=(await inA(id)).hp;let first=0;await until(async()=>{await heal();if(!first)await B.evaluate(id=>{const m=__d3.mobs().find(x=>x.i===id);if(m){__d3.aim(m.x,m.z);__d3.tryAttack();}},id);const m=await inA(id);if(m&&m.hp<h0-1){first=m.hp;return true;}return false;},70);
 await step(6);const h1=(await inA(id))?.hp;const later=await until(async()=>{await heal();return (await inA(id))?.hp<h1-1;},30);ok('Astral seguidor: fogo continua queimando',!!first&&later,`${h0} → ${h1} → ${(await inA(id))?.hp}`);
 await A.evaluate(id=>{const c=__d3.list().find(e=>e.netId===id);c?.hit(99999,c.pos.clone().setX(99));},id);await step(3);}
await B.evaluate(()=>__d3.cycleElement());await hurts('Astral seguidor: água deixa lenta no jogo de A',-6,atk,m=>m.sl);
await B.context().close();B={evaluate:async()=>{}};await step(12);
await join('xenobinder','&fera=symbiont');
await hurts('Domador seguidor: tiro',-6,atk);await hurts('Domador seguidor: a fera ataca sozinha',-4,'()=>{}');await hurts('Domador seguidor: comando da fera',-6,skill);
// residents around a discovery, asked by the follower
{const n0=(await mobs(A)).filter(m=>m.s!=='dead').length;const g=await B.evaluate(()=>{const j=__d3.journal();j.done.add('beyond');const r=j.accept('exp-arid');const g=j.open().find(x=>x.finding);if(g)__d3.tp(g.x,g.z+8);return{r,g:g&&[g.x,g.z]};});
 ok('guardas do achado de B existem no jogo de A e voltam para B',await until(async()=>{await heal();const a=(await mobs(A)).filter(m=>m.s!=='dead'&&Math.hypot(m.x-g.g[0],m.z-g.g[1])<12);const b=(await mobs(B)).filter(m=>m.s!=='dead'&&Math.hypot(m.x-g.g[0],m.z-g.g[1])<12);return (await mobs(A)).filter(m=>m.s!=='dead').length>=n0+2&&a.length>=2&&a.every(x=>b.some(y=>y.i===x.i));},60),JSON.stringify(g));}
// the guardian falls: both are rewarded and the way opens for both
await B.evaluate(()=>{__d3.tp(0,0);__d3.bossNow();});const boss=async p=>(await mobs(p)).find(m=>m.k==='soterrado'&&m.s!=='dead');
ok('guardião nos dois',await until(async()=>{await heal();return !!(await boss(A))&&!!(await boss(B));},120));
const xp=async p=>p.evaluate(()=>({xp:__d3.state.xp,level:__d3.state.level,beaten:__d3.journal().bosses.has('soterrado'),bar:document.getElementById('bossbar').classList.contains('on')}));
const a0=await xp(A),b0=await xp(B);await A.evaluate(()=>{const c=__d3.list().find(e=>e.kind==='soterrado'&&e.state!=='dead');c.hp=5;});
ok('B dá o último golpe no guardião',await until(async()=>{await heal();await B.evaluate(()=>{const m=__d3.mobs().find(x=>x.k==='soterrado'&&x.s!=='dead');if(m){__d3.aim(m.x,m.z);__d3.tryAttack();}});return !(await boss(A))&&!(await boss(B));},200));
await step(8);const a1=await xp(A),b1x=await xp(B);
ok('os dois vencem: portal, XP e barra fechada',a1.beaten&&b1x.beaten&&!a1.bar&&!b1x.bar&&(a1.xp>a0.xp||a1.level>a0.level)&&(b1x.xp>b0.xp||b1x.level>b0.level),JSON.stringify([a0,a1,b0,b1x]));
log(`FIM · falhas ${bad} · erros de página ${errs}`);
await b1.close();await b2.close();
