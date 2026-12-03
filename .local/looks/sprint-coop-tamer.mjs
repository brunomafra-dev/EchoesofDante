import {chromium} from 'playwright';
// the tamer as follower: shot, beast's own bite and beast's command told apart by what the follower sends to the keeper
const U=process.argv[2]??'http://localhost:5211/3d.html';
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let bad=0,errs=0,hits=[];const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
async function open(br,q,rec){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 if(rec)p.on('websocket',ws=>ws.on('framesent',f=>{try{const m=JSON.parse(String(f.payload));if(m.type==='ask')for(const a of m.a)if(a.k==='hit')hits.push(a);}catch{}}));
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;}
const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const A=await open(b1,'?auto=1&livre&cls=hunter&nome=Ana');
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
await A.evaluate(()=>{document.getElementById('mclose').click();__d3.goBiome('dunes');__d3.tp(0,26);});
const B=await open(b2,`?auto=1&livre&cls=xenobinder&fera=symbiont&nome=Beto&sala=${code}`,true);
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
await B.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,0);});
const step=async n=>{for(let i=0;i<n;i++){for(const p of [A,B])await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});await A.waitForTimeout(110);}};
const until=async(fn,n=60)=>{for(let i=0;i<n;i++){if(await fn())return true;await step(1);}return false;};
ok('Domador segue',await until(async()=>(await B.evaluate(()=>__d3.sharing())).synced,80));
async function one(label,dz,src,petAway){
 await B.evaluate(away=>{const p=__d3.pet();if(away&&p){p.busy=1e9;p.target=null;p.g.position.set(30,0,30);}},petAway);
 const had=new Set((await A.evaluate(()=>__d3.mobs())).map(m=>m.i));await B.evaluate(()=>__d3.tp(0,0));await A.evaluate(dz=>__d3.spawn(0,dz,'iceCarapace'),dz);let id=0;
 await until(async()=>{const m=(await A.evaluate(()=>__d3.mobs())).find(x=>x.i&&!had.has(x.i));id=m?.i??0;return id&&(await B.evaluate(()=>__d3.mobs())).some(x=>x.i===id);},40);
 if(!(await A.evaluate(id=>__d3.mobs().find(m=>m.i===id),id))){console.log('   sem criatura nova · id',id,'· A',JSON.stringify(await A.evaluate(()=>({sh:__d3.sharing(),b:__d3.state.biome,n:__d3.mobs().map(m=>m.i+':'+m.k+':'+m.s).slice(-4)}))),'· B',JSON.stringify(await B.evaluate(()=>({sh:__d3.sharing(),b:__d3.state.biome,n:__d3.mobs().map(m=>m.i+':'+m.k+':'+m.s).slice(-4)}))));return [];}
 hits=[];const h0=(await A.evaluate(id=>__d3.mobs().find(m=>m.i===id),id)).hp;let total=0;
 for(let i=0;i<30;i++){await B.evaluate(([id,src,petAway])=>{const p=__d3.pet();if(petAway&&p){p.busy=1e9;p.g.position.set(30,0,30);}else if(p&&p.busy>1e8){p.busy=0;p.g.position.set(1.2,0,1);}
   const m=__d3.mobs().find(x=>x.i===id&&x.s!=='dead');if(m&&src){__d3.aim(m.x,m.z);(0,eval)(src)();}},[id,src,petAway]);await step(1);total=hits.filter(h=>h.i===id).length;if(total>=2)break;}
 await step(5);const h1=(await A.evaluate(id=>__d3.mobs().find(m=>m.i===id),id))?.hp;const d=[...new Set(hits.filter(h=>h.i===id).map(h=>h.d))];
 if(!(total>0&&h1<h0-1))console.log('   estado',JSON.stringify(await B.evaluate(id=>({dead:__d3.state.dead,hp:Math.round(__d3.hp()),pos:__d3.state.pos.map(Math.round),sh:__d3.sharing(),mob:__d3.mobs().find(m=>m.i===id),pet:__d3.pet()&&{up:__d3.pet().up,hp:Math.round(__d3.pet().hp)}}),id)));
 ok(label,total>0&&h1<h0-1,`danos enviados ${JSON.stringify(d)} · vida no jogo de A ${h0} → ${h1}`);
 await A.evaluate(id=>{const c=__d3.list().find(e=>e.netId===id);c?.hit(99999,c.pos.clone().setX(99));},id);await step(4);return d;}
const shot=await one('só o tiro (fera longe e parada)',-6,'()=>__d3.tryAttack()',true);
const bite=await one('só a mordida da fera (dono parado)',-4,'',false);
const cmd=await one('comando da fera',-6,'()=>__d3.skill(.5)',false);
ok('tiro e mordida são golpes diferentes',!shot.some(x=>bite.includes(x)),JSON.stringify({shot,bite}));
ok('o comando manda o dano próprio dele',cmd.some(x=>!bite.includes(x)&&!shot.includes(x)),JSON.stringify(cmd));
console.log('FIM · falhas',bad,'· erros de página',errs);await b1.close();await b2.close();
