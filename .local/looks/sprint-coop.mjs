import {chromium} from 'playwright';
const out=process.argv[2],U='http://localhost:5211/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errs=[];
const b2=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function open(q,br=b){const ctx=await br.newContext({viewport:{width:900,height:620}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('pageerror',e.message);});p.on('websocket',ws=>{if(!ws.url().includes('coop3d'))return;ws.on('framereceived',f=>{const s=String(f.payload);if(!s.includes('"state"'))console.log(q.slice(0,30),'recv',s.slice(0,140));});ws.on('close',()=>console.log(q.slice(0,30),'ws closed'));});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:240000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1200);return p;}
const A=await open('?auto=1&cls=warrior&nome=Ana');
await A.evaluate(()=>{document.getElementById('optbtn').click();});await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:30000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);console.log('room',code);
await A.screenshot({path:`${out}/c1-host-room.png`});
await A.evaluate(()=>document.getElementById('mclose').click());
const B=await open(`?auto=1&cls=hunter&nome=Beto&sala=${code}`,b2);
for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);console.log('B toast',await B.evaluate(()=>document.getElementById('toast').textContent));
console.log('B chip',await B.evaluate(()=>document.getElementById('roomchip').textContent));
await A.waitForTimeout(500);console.log('A chip',await A.evaluate(()=>document.getElementById('roomchip').textContent),'A modal open',await A.evaluate(()=>document.getElementById('modal').classList.contains('on')));
// A walks a little away from the centre and dresses set 2; B looks
await A.evaluate(()=>{__d3.npcs(false);__d3.tp(3,-2);const g=__d3.gear();for(const id of ['sirocco-armor','sirocco-helmet','sirocco-legs','sirocco-boots','sirocco-gloves']){g.take(id);g.equip(g.bag.find(i=>i.id===id).uid);}__d3.refreshGear();});
for(let i=0;i<6;i++){await A.evaluate(()=>__d3.advance(.15));await B.evaluate(()=>__d3.advance(.15));}
await B.evaluate(()=>{__d3.npcs(false);__d3.tp(0,2);});
for(let i=0;i<8;i++){await A.evaluate(()=>__d3.advance(.15));await B.evaluate(()=>__d3.advance(.15));await B.waitForTimeout(60);}
await B.evaluate(()=>{__d3.cam(1.5,4,8,1.5,1,-1);__d3.advance(.05);});await B.waitForTimeout(600);
await B.screenshot({path:`${out}/c2-B-sees-A.png`});
console.log('B label',await B.evaluate(()=>[...document.querySelectorAll('#peers .peer')].map(l=>l.style.display+' '+l.textContent)));
await A.evaluate(()=>{__d3.cam(-1.5,4,6,1,1,0);__d3.advance(.05);});await A.waitForTimeout(600);
await A.screenshot({path:`${out}/c3-A-sees-B.png`});
// B leaves
await B.close();await A.waitForTimeout(6000);await A.evaluate(()=>__d3.advance(.1));
console.log('A after leave',await A.evaluate(()=>document.getElementById('roomchip').textContent),await A.evaluate(()=>document.querySelectorAll('#peers .peer').length));
console.log('errors',errs.length);
await b.close();await b2.close();
