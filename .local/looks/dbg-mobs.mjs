import {chromium} from 'playwright';
const U='http://localhost:5211/3d.html';
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const fr={A:{in:{},out:{}},B:{in:{},out:{}}};
async function open(br,q,tag){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log(tag,'pageerror',e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')console.log(tag,'console',m.text().slice(0,200));});
 p.on('websocket',ws=>{ws.on('framesent',f=>{try{const t=JSON.parse(String(f.payload)).type;fr[tag].out[t]=(fr[tag].out[t]||0)+1;}catch{}});ws.on('framereceived',f=>{try{const t=JSON.parse(String(f.payload)).type;fr[tag].in[t]=(fr[tag].in[t]||0)+1;}catch{}});});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;}
const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const A=await open(b1,'?auto=1&livre&cls=hunter&nome=Ana','A');
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
await A.evaluate(()=>{document.getElementById('mclose').click();__d3.goBiome('dunes');__d3.tp(0,26);});
const B=await open(b2,`?auto=1&livre&cls=warrior&nome=Beto&sala=${code}`,'B');
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
await B.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,0);});
const snap=async l=>{const a=await A.evaluate(()=>({sh:__d3.sharing(),mode:document.body.className,biome:__d3.state.biome,pos:__d3.state.pos.map(v=>+v.toFixed(1)),n:__d3.mobs().length,last:__d3.mobs().slice(-2),hp:__d3.hp(),peers:__d3.peerInfo()}));const b=await B.evaluate(()=>({sh:__d3.sharing(),biome:__d3.state.biome,pos:__d3.state.pos.map(v=>+v.toFixed(1)),n:__d3.mobs().length,last:__d3.mobs().slice(-2)}));console.log(l,JSON.stringify({a,b,fr}));};
const step=async n=>{for(let i=0;i<n;i++){for(const p of [A,B])await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});await A.waitForTimeout(110);}};
for(let k=0;k<4;k++){await step(20);await snap('wait'+k);}
await A.evaluate(()=>__d3.spawn(0,-2,'iceCarapace'));
for(let k=0;k<6;k++){await step(5);await snap('after spawn '+k);}
for(let k=0;k<6;k++){await B.evaluate(()=>{const m=__d3.mobs().filter(x=>x.k==='iceCarapace').pop();if(m){__d3.aim(m.x,m.z);__d3.tryAttack();}});await step(5);await snap('hit '+k);}
await b1.close();await b2.close();
