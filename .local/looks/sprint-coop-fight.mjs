import {chromium} from 'playwright';
// two players in a room: a tamer (with beast) and an astral; each must see the other's attacks, skills and the beast
const out=process.argv[2],U=process.argv[3]??'http://localhost:5211/3d.html';
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
const errs=[];const seen={A:new Set(),B:new Set()};
async function open(q,br,who){const ctx=await br.newContext({viewport:{width:900,height:620}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('pageerror',e.message);});
 p.on('websocket',ws=>{if(!ws.url().includes('coop3d'))return;ws.on('framereceived',f=>{const s=String(f.payload);try{const m=JSON.parse(s);if(m.type==='event')seen[who].add(m.e.k+(m.e.w?':'+m.e.w:''));if(m.type==='state'&&m.s.p)seen[who].add('petstate');}catch{}});});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:240000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1200);return p;}
const A=await open('?auto=1&cls=xenobinder&nome=Domador',b,'A');
await A.evaluate(()=>{document.getElementById('optbtn').click();});await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);console.log('room',code);
await A.evaluate(()=>document.getElementById('mclose').click());
const B=await open(`?auto=1&cls=astral&nome=Astral&sala=${code}`,b2,'B');
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
console.log('B chip',await B.evaluate(()=>document.getElementById('roomchip').textContent));
await A.evaluate(()=>{__d3.npcs(false);__d3.tp(2,-2);});await B.evaluate(()=>{__d3.npcs(false);__d3.tp(-2,3);});
const both=async(n,ms=60)=>{for(let i=0;i<n;i++){await A.evaluate(()=>__d3.advance(.1));await B.evaluate(()=>__d3.advance(.1));await A.waitForTimeout(ms);}};
await both(10);
console.log('B sees',JSON.stringify(await B.evaluate(()=>__d3.peerInfo())));
// the tamer shoots towards the north-west and sends the beast leaping
await A.evaluate(()=>{__d3.aim(-6,-8);__d3.tryAttack();});await A.evaluate(()=>__d3.advance(.4));await both(2,120);
console.log('B ghosts after tamer shot',await B.evaluate(()=>__d3.ghosts()));
await B.evaluate(()=>{__d3.cam(-2,6,9,0,1,-3);__d3.advance(.02);});await B.waitForTimeout(400);
await B.screenshot({path:`${out}/f1-astral-sees-tamer-shot.png`});
await A.evaluate(()=>{__d3.aim(-3,-6);__d3.skill();});
for(let i=0;i<4;i++){await A.evaluate(()=>__d3.advance(.12));await B.waitForTimeout(150);await B.evaluate(()=>__d3.advance(.05));}
await B.screenshot({path:`${out}/f2-astral-sees-beast-leap.png`});
await both(6,100);
console.log('B sees after leap',JSON.stringify(await B.evaluate(()=>__d3.peerInfo())));
await B.screenshot({path:`${out}/f3-astral-sees-beast.png`});
// the astral: fire element shot, then an earth field
await B.evaluate(()=>{__d3.cam();__d3.cycleElement();__d3.aim(6,-6);__d3.tryAttack();});await B.evaluate(()=>__d3.advance(.5));await both(2,120);
console.log('A ghosts after astral shot',await A.evaluate(()=>__d3.ghosts()));
await A.evaluate(()=>{__d3.cam(2,6,10,0,1,0);__d3.advance(.02);});await A.waitForTimeout(400);
await A.screenshot({path:`${out}/f4-tamer-sees-astral-shot.png`});
await B.evaluate(()=>{__d3.aim(0,-3);__d3.skill();});await B.evaluate(()=>__d3.advance(.8));await both(4,150);
await A.screenshot({path:`${out}/f5-tamer-sees-astral-field.png`});
console.log('events seen by A',[...seen.A].join(' '),'| by B',[...seen.B].join(' '));
console.log('errors',errs.length);
await b.close();await b2.close();
