import {chromium} from 'playwright';
import fs from 'node:fs';
// shared creatures: keeper/follower, same creatures, hits, death and rewards, attacks on the follower, guardian, handover
const out=process.argv[2],U=process.argv[3]??'http://localhost:5211/3d.html';
const log=(...a)=>{const s=a.join(' ');console.log(s);fs.appendFileSync(`${out}/mobs.log`,s+'\n');};
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
async function open(br,q){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs++;log('pageerror',e.message.slice(0,300));});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;}
const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const A=await open(b1,'?auto=1&livre&cls=warrior&nome=Ana');
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
await A.evaluate(()=>{document.getElementById('mclose').click();__d3.goBiome('dunes');});
const B=await open(b2,`?auto=1&livre&cls=hunter&nome=Beto&sala=${code}`);
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
const step=async(n,pages=[A,B])=>{for(let i=0;i<n;i++){for(const p of pages)await p.evaluate(()=>__d3.advance(.1));await pages[0].waitForTimeout(110);}};
const until=async(fn,n=60,pages=[A,B])=>{for(let i=0;i<n;i++){if(await fn())return true;await step(1,pages);}return false;};
const mobs=p=>p.evaluate(()=>__d3.mobs()),sh=p=>p.evaluate(()=>__d3.sharing()),st=p=>p.evaluate(()=>{const s=__d3.state;return{hp:s.hp,xp:s.xp,kills:s.kills,drops:s.drops,level:s.level,pos:s.pos,dead:s.dead};});
// different regions: each alone
await step(8);log('regiões diferentes · A',JSON.stringify(await sh(A)),'· B',JSON.stringify(await sh(B)));
ok('em regiões diferentes ninguém segue ninguém',!(await sh(A)).following&&!(await sh(B)).following);
await B.evaluate(()=>__d3.goBiome('dunes'));
ok('B passa a seguir as criaturas de A',await until(async()=>(await sh(B)).synced&&(await sh(A)).sharing),JSON.stringify(await sh(B)));
await step(10);
let ma=(await mobs(A)).filter(m=>m.s!=='dead'),mb=(await mobs(B)).filter(m=>m.s!=='dead');
const byId=new Map(mb.map(m=>[m.i,m]));let far=0;for(const m of ma){const o=byId.get(m.i);if(!o||o.k!==m.k||Math.hypot(o.x-m.x,o.z-m.z)>1.5)far++;}
ok('mesmas criaturas nos mesmos lugares',ma.length>0&&ma.length===mb.length&&far===0,`A ${ma.length} · B ${mb.length} · divergentes ${far}`);
ok('em B todas são do guardião, em A nenhuma',mb.every(m=>m.p)&&ma.every(m=>!m.p));
// B alone with a creature, A far away
const prey=ma[0];const farthest=ma.reduce((a,m)=>Math.hypot(m.x-prey.x,m.z-prey.z)>Math.hypot(a.x-prey.x,a.z-prey.z)?m:a,prey);void farthest;
const aSpot=[-Math.sign(prey.x||1)*Math.min(30,Math.abs(prey.x)+4),-Math.sign(prey.z||1)*Math.min(30,Math.abs(prey.z)+4)];
await A.evaluate(([x,z])=>{__d3.tp(0,0);void x;void z;},aSpot);
await B.evaluate(([x,z])=>__d3.tp(x,z+5),[prey.x,prey.z]);
const hb0=(await st(B)).hp;
ok('a criatura acorda e caça B (quem decide é o jogo de A)',await until(async()=>(await mobs(A)).some(m=>m.i===prey.i&&m.s!=='idle'),50),JSON.stringify((await mobs(A)).find(m=>m.i===prey.i)));
ok('B leva dano do ataque dela',await until(async()=>(await st(B)).hp<hb0-1,140),`vida de B ${Math.round(hb0)} → ${Math.round((await st(B)).hp)}`);
// B hits it: life falls in A's game too
const before=(await mobs(A)).find(m=>m.i===prey.i);
const shootAt=async(p,id)=>p.evaluate(id=>{const m=__d3.mobs().find(x=>x.i===id&&x.s!=='dead');if(!m)return false;__d3.aim(m.x,m.z);__d3.tryAttack();return true;},id);
let seenHp=null;ok('o tiro de B tira vida no jogo de A',await until(async()=>{await shootAt(B,prey.i);const m=(await mobs(A)).find(x=>x.i===prey.i);seenHp=m?.hp;return !!m&&m.hp<before.hp-1;},80),`vida ${before?.hp} → ${seenHp}`);
log('papéis · A',JSON.stringify(await sh(A)),'· B',JSON.stringify(await sh(B)));
// A comes near: both are rewarded when it falls by B's shots
await B.evaluate(()=>{__d3.hurt(-200);});
await A.evaluate(([x,z])=>__d3.tp(x+9,z+9),[prey.x,prey.z]);
const xa=await st(A),xb=await st(B);
ok('a criatura cai nos dois jogos',await until(async()=>{await shootAt(B,prey.i);const d=async p=>{const m=(await mobs(p)).find(x=>x.i===prey.i);return !m||m.s==='dead';};return (await d(A))&&(await d(B));},260));
await step(6);const ya=await st(A),yb=await st(B);
{const ka=await A.evaluate(()=>__d3.killLog()),kb=await B.evaluate(()=>__d3.killLog());ok('mesmas mortes, pagas uma vez em cada jogo',JSON.stringify(ka)===JSON.stringify(kb)&&new Set(kb.map(k=>k[0])).size===kb.length&&ya.xp-xa.xp===yb.xp-xb.xp,`A ${JSON.stringify(ka)} · B ${JSON.stringify(kb)}`);}
ok('os dois ganham experiência',(ya.xp>xa.xp||ya.level>xa.level)&&(yb.xp>xb.xp||yb.level>xb.level),`A ${xa.xp}→${ya.xp} · B ${xb.xp}→${yb.xp}`);
await B.screenshot({path:`${out}/m1-B.png`,timeout:60000}).catch(()=>log('captura 1 não saiu'));
// getting up does not reset the creatures of the region for a follower
const n0=(await mobs(B)).filter(m=>m.s!=='dead').length;await B.evaluate(()=>document.getElementById('respawn').onclick());await step(3);
const after=await mobs(B);ok('levantar não recria as criaturas em B',after.filter(m=>m.s!=='dead').every(m=>m.p),`${n0} → ${after.filter(m=>m.s!=='dead').length}`);
// the guardian, called by the follower
await B.evaluate(()=>{__d3.hurt(-999);__d3.bossNow();});
const bossOf=async p=>(await mobs(p)).find(m=>m.k==='soterrado'&&m.s!=='dead');
ok('o guardião chamado por B aparece nos dois',await until(async()=>!!(await bossOf(A))&&!!(await bossOf(B)),120),JSON.stringify([await bossOf(A),await bossOf(B)]));
{const a=await bossOf(A),b=await bossOf(B);ok('é o mesmo guardião',!!a&&!!b&&a.i===b.i&&!a.p&&b.p);
 ok('barra do guardião em B',await B.evaluate(()=>document.getElementById('bossbar').classList.contains('on')));}
{const a=await bossOf(A);await until(async()=>{await shootAt(B,a.i);const m=await bossOf(A);return !m||m.hp<a.hp-1;},120);const a2=await bossOf(A);ok('B fere o guardião no jogo de A',!!a2&&a2.hp<a.hp-1,`${a.hp} → ${a2?.hp}`);}
await step(10);{const a=await bossOf(A),b=await bossOf(B);ok('vida do guardião igual nos dois',!!a&&!!b&&Math.abs(a.hp-b.hp)<8,`A ${a?.hp} · B ${b?.hp}`);}
await B.screenshot({path:`${out}/m2-B-boss.png`,timeout:60000}).catch(()=>log('captura 2 não saiu'));
// the keeper leaves the region: B takes the same creatures over
const idsBefore=(await mobs(B)).filter(m=>m.s!=='dead').map(m=>m.i).sort().join();
await A.evaluate(()=>__d3.goBiome('frost'));
ok('A sai da região e B assume',await until(async()=>{const s=await sh(B);return !s.following&&s.keeper===s.id;},60),JSON.stringify(await sh(B)));
{const m=(await mobs(B)).filter(x=>x.s!=='dead');ok('B continua com as mesmas criaturas, agora decidindo',m.every(x=>!x.p)&&m.map(x=>x.i).sort().join()===idsBefore&&m.some(x=>x.k==='soterrado'),`${m.length} criaturas`);}
// A comes back: now A follows B
await A.evaluate(()=>__d3.goBiome('dunes'));
ok('A volta e passa a seguir B',await until(async()=>{const s=await sh(A);return s.following&&s.synced;},60),JSON.stringify(await sh(A)));
await step(8);{const a=(await mobs(A)).filter(m=>m.s!=='dead'),b=(await mobs(B)).filter(m=>m.s!=='dead');ok('mesmas criaturas de novo',a.length===b.length&&a.map(x=>x.i).sort().join()===b.map(x=>x.i).sort().join(),`A ${a.length} · B ${b.length}`);}
// the keeper's game closes without warning
await b2.close();
ok('B fecha o jogo e A assume sozinho',await until(async()=>{const s=await sh(A);return !s.following;},80,[A]),JSON.stringify(await sh(A)));
ok('nenhuma criatura fica parada sem dono',(await mobs(A)).every(m=>!m.p));
log(`FIM · falhas ${bad} · erros de página ${errs}`);
await b1.close();
