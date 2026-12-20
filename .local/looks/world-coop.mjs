import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// ?mundo, phase 3 (coop): two players in a room in the continuous world. Each sees the other on the trail past 60 m
// (the room service used to cut there), across the crossing in the next region, and walking over it without a jump;
// each region has its own keeper, and the one who walks into the other's region follows its creatures.
// Needs the room service of this Vite (COOP3D_STALE=60000 for two slow browsers). Usage: node world-coop.mjs [base] [gpu|d3d11]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',out='.local/shots/world-coop';mkdirSync(out,{recursive:true});
const G=process.argv[3],args=G==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:G==='d3d11'?['--use-angle=d3d11','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
async function open(br,q){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,300));});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;}
const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const W='&mundo=trilha&livre';
const A=await open(b1,`?auto=1&cls=warrior&nome=Ana${W}`);
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
const link=await A.evaluate(()=>document.querySelector('#modal .roomlink input')?.value??'');
ok('o link da sala leva o mundo contínuo',/[?&]sala=/.test(link)&&/&mundo/.test(link),link);
await A.evaluate(()=>document.getElementById('mclose').click());
const B=await open(b2,`?auto=1&cls=hunter&nome=Beto&sala=${code}${W}`);
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
const calm=p=>p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});
const step=async(n,pages=[A,B])=>{for(let i=0;i<n;i++){for(const p of pages)await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});await pages[0].waitForTimeout(110);}};
const until=async(fn,n=60)=>{for(let i=0;i<n;i++){if(await fn())return true;await step(1);}return false;};
// a player's spot in world coordinates, and where the other game draws them, in world coordinates too
const me=p=>p.evaluate(()=>{const s=__d3.state,o=__d3.world.origin;return{b:s.biome,x:s.pos[0]+o.x,z:s.pos[2]+o.z,lx:s.pos[0],lz:s.pos[2]};});
const seen=p=>p.evaluate(()=>{const o=__d3.world.origin,q=__d3.peerInfo()[0];return q?{vis:q.vis,b:q.b,x:q.pos[0]+o.x,z:q.pos[1]+o.z}:null;});
const gap=async(who,viewer)=>{const m=await me(who),s=await seen(viewer);return{m,s,d:s?Math.hypot(m.x-s.x,m.z-s.z):1e9};};
const sh=p=>p.evaluate(()=>__d3.sharing());
await calm(A);await calm(B);
const room=async()=>({A:await A.evaluate(()=>[document.getElementById('roomchip').textContent,__d3.peerInfo().length]),B:await B.evaluate(()=>[document.getElementById('roomchip').textContent,__d3.peerInfo().length])});
ok('os dois na sala',await until(async()=>{const r=await room();return r.A[1]===1&&r.B[1]===1;},90),JSON.stringify(await room()));
// both at the camp
await A.evaluate(()=>{__d3.tp(2,-4);});await B.evaluate(()=>{__d3.tp(-2,-4);});
ok('no acampamento um vê o outro',await until(async()=>(await gap(A,B)).d<1.5&&(await gap(B,A)).d<1.5),JSON.stringify(await gap(A,B)));
// A on the trail, still in the camp, farther than 60 m from its centre
await A.evaluate(()=>{const g=__d3.world.trailAt('domain',.4);__d3.tp(g.x,g.z);});await step(3);
let a=await me(A);ok('A na trilha, ainda no acampamento, a mais de 60 m',a.b==='camp'&&Math.hypot(a.lx,a.lz)>60,JSON.stringify(a));
let g=null;ok('B vê A ali (o serviço de salas não corta mais em 60 m)',await until(async()=>(g=await gap(A,B)).d<1.5&&g.s.vis),JSON.stringify(g));
await B.screenshot({path:`${out}/1-b-ve-a-na-trilha.png`});
// A crosses into the Profundezas; B, still at the camp, sees them on the far side
await A.evaluate(()=>{const g=__d3.world.trailAt('domain',.75);__d3.tp(g.x,g.z);});await step(4);
a=await me(A);ok('A atravessou para as Profundezas',a.b==='domain',JSON.stringify(a));
ok('B (acampamento) vê A nas Profundezas, no lugar certo',await until(async()=>(g=await gap(A,B)).d<1.5&&g.s.vis&&g.s.b==='domain'),JSON.stringify(g));
ok('A (Profundezas) vê B no acampamento, no lugar certo',await until(async()=>(g=await gap(B,A)).d<1.5&&g.s.vis&&g.s.b==='camp'),JSON.stringify(g));
await calm(A);
ok('cada região com o seu dono',await until(async()=>(await sh(A)).keeper===(await sh(A)).id&&(await sh(B)).keeper===(await sh(B)).id),JSON.stringify({A:await sh(A),B:await sh(B)}));
// B walks over the crossing; A draws them all the way without a jump
await B.evaluate(()=>{const g=__d3.world.trailAt('domain',.42);__d3.tp(g.x,g.z);});await step(8);
// keys held only inside B's own step (a held key would also walk B in real time between the measures)
let worst=0,last=null,crossed=false,lastTrue=null,moved=0,worstAt=null;const lags=[];
const walkB=()=>B.evaluate(()=>{const k=__d3.keys,q=__d3.state.pos,T=__d3.qa.T,K=['KeyW','KeyA','KeyS','KeyD'];for(const x of K)k.delete(x);__d3.safe();
  const g=__d3.state.biome==='domain'?{x:0,z:0}:__d3.world.trailGuide('domain',new T.Vector3(q[0],0,q[2]));const dx=g.x-q[0],dz=g.z-q[2];
  if(dz<-Math.abs(dx)*.4)k.add('KeyW');if(dz>Math.abs(dx)*.4)k.add('KeyS');if(dx<-Math.abs(dz)*.4)k.add('KeyA');if(dx>Math.abs(dz)*.4)k.add('KeyD');
  __d3.advance(.1);for(const x of K)k.delete(x);});
for(let i=0;i<90;i++){
 await walkB();await A.evaluate(()=>{__d3.safe();__d3.advance(.1);});await A.waitForTimeout(160);await A.evaluate(()=>__d3.advance(.05));
 const s=await seen(A),t=await me(B);if(lastTrue)moved=Math.max(moved,Math.hypot(t.x-lastTrue.x,t.z-lastTrue.z));lastTrue=t;
 if(s&&last){const j=Math.hypot(s.x-last.x,s.z-last.z);if(j>worst){worst=j;worstAt={i,lag:+Math.hypot(s.x-t.x,s.z-t.z).toFixed(2),b:t.b,seenB:s.b};}}last=s;lags.push(s?Math.hypot(s.x-t.x,s.z-t.z):99);
 if(t.b==='domain'&&!crossed)crossed=i;if(crossed!==false&&i>crossed+6)break;
}
console.log('passo real de B',moved.toFixed(2),'m · maior passo desenhado',JSON.stringify(worstAt),'travessia no passo',crossed,'· maior distância entre desenhado e real',Math.max(...lags).toFixed(2),'m');
ok('B atravessou andando',crossed!==false);
ok('A desenha B atravessando sem pulo',worst<2.5,`maior passo ${worst.toFixed(2)} m em 0,1 s`);
ok('e no lugar certo depois',await until(async()=>(g=await gap(B,A)).d<1.5),JSON.stringify(g));
// B now in A's region: follows its creatures
await A.evaluate(()=>{__d3.tp(0,0);__d3.safe();});await B.evaluate(()=>{__d3.tp(3,3);__d3.safe();});
ok('B segue as criaturas de A nas Profundezas',await until(async()=>{const s=await sh(B);return s.following&&s.synced;},80),JSON.stringify(await sh(B)));
await step(10);
const ma=(await A.evaluate(()=>__d3.mobs())).filter(m=>m.s!=='dead'),mb=(await B.evaluate(()=>__d3.mobs())).filter(m=>m.s!=='dead');
ok('as mesmas criaturas nos dois',ma.length>0&&ma.length===mb.length&&mb.every(m=>m.p),`A ${ma.length} · B ${mb.length}`);
// A walks back to the camp: the Profundezas pass to B, the creatures stay where they are
await A.evaluate(()=>{const g=__d3.world.trailAt('camp',.75);__d3.tp(g.x,g.z);});
ok('A volta ao acampamento e B passa a cuidar das Profundezas',await until(async()=>(await me(A)).b==='camp'&&(await sh(B)).keeper===(await sh(B)).id&&!(await sh(B)).following,80),JSON.stringify(await sh(B)));
const mb2=(await B.evaluate(()=>__d3.mobs())).filter(m=>m.s!=='dead');
ok('as criaturas continuam nas Profundezas, agora de B',mb2.length===mb.length&&mb2.every(m=>!m.p),`${mb2.length}`);
ok('A (acampamento) ainda vê B nas Profundezas',await until(async()=>(g=await gap(B,A)).d<1.5&&g.s.vis),JSON.stringify(g));
await A.screenshot({path:`${out}/2-a-ve-b.png`});
console.log(`FIM · falhas ${bad} · erros de página ${errs}`);
await b1.close();await b2.close();process.exit(bad||errs?1:0);
