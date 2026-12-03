import {chromium} from 'playwright';
// one room with the four classes: every player must see the attacks and skills of the other three (all 12 directions)
// and the tamer's beast. Usage: node sprint-coop-four.mjs <outdir> [url]
const out=process.argv[2],U=process.argv[3]??'http://localhost:5211/3d.html';
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const P=[['Guerreiro','warrior',[0,-2]],['Cacador','hunter',[3,1]],['Astral','astral',[-3,1]],['Domador','xenobinder',[0,3]]];
const errs=[],browsers=[],pages={},names={},seen={};
async function open(name,cls,q){const br=await chromium.launch({channel:'chrome',args});browsers.push(br);
 const ctx=await br.newContext({viewport:{width:800,height:560}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();seen[name]=new Set();names[name]={};
 p.on('pageerror',e=>{errs.push(name+': '+e.message);console.log('pageerror',name,e.message);});
 p.on('websocket',ws=>{if(!ws.url().includes('coop3d'))return;ws.on('framereceived',f=>{let m;try{m=JSON.parse(String(f.payload));}catch{return;}
  if(m.type==='room')for(const x of m.members)names[name][x.id]=x.profile.name;
  if(m.type==='joined')names[name][m.id]=m.profile.name;
  if(m.type==='event')seen[name].add((names[name][m.id]??m.id)+'>'+m.e.k+(m.e.w?':'+m.e.w:''));
  if(m.type==='state'&&m.s.p)seen[name].add((names[name][m.id]??m.id)+'>fera');});});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:240000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(800);
 pages[name]=p;return p;}
const [h]=P;const A=await open(h[0],h[1],`?auto=1&cls=${h[1]}&nome=${h[0]}`);
await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
await A.evaluate(()=>document.getElementById('c-host').click());
await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);console.log('room',code);
await A.evaluate(()=>document.getElementById('mclose').click());
for(const [n,c] of P.slice(1)){const p=await open(n,c,`?auto=1&cls=${c}&nome=${n}&sala=${code}`);
 for(let i=0;i<90&&!(await p.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await p.waitForTimeout(1000);}
for(const [n,,[x,z]] of P)await pages[n].evaluate(([x,z])=>{__d3.npcs(false);__d3.tp(x,z);},[x,z]);
const all=async(k,sec=.1,ms=40)=>{for(let i=0;i<k;i++)for(const n of Object.keys(pages)){await pages[n].evaluate(s=>__d3.advance(s),sec);await pages[n].waitForTimeout(ms);}};
await all(8);
console.log('chips',(await Promise.all(Object.values(pages).map(p=>p.evaluate(()=>document.getElementById('roomchip').textContent)))).join(' | '));
// each class in turn: primary attack, wait for the swing to end, then its skill (the warrior holds and releases)
for(const [n,c] of P){const p=pages[n];
 await p.evaluate(()=>{__d3.aim(0,-9);__d3.tryAttack();});await p.evaluate(()=>__d3.advance(1.6));
 await p.evaluate(()=>{__d3.aim(2,-7);__d3.skill(.7);});await p.evaluate(()=>__d3.advance(1.2));
 await all(3);
}
await all(4);
// what each player draws of the others
for(const [n] of P){const info=await pages[n].evaluate(()=>__d3.peerInfo());
 console.log(n,'vê',info.map(i=>i.name+(i.vis?'':'(invisível)')+(i.pet?` +fera ${i.pet}${i.petVis?'':'(invisível)'}`:'')).join(', '));}
const expect={Guerreiro:['slash','twist'],Cacador:['shot:pulse','beam'],Astral:['shot:energy','field:energy'],Domador:['shot:filament','pet:land','fera']};
let missing=0;
for(const [viewer] of P){const got=seen[viewer];const lines=[];
 for(const [from] of P){if(from===viewer)continue;const want=expect[from].map(k=>from+'>'+k),miss=want.filter(w=>!got.has(w));missing+=miss.length;
  lines.push(`${from}: ${miss.length?'FALTA '+miss.map(m=>m.split('>')[1]).join(','):'ok ('+expect[from].join(', ')+')'}`);}
 console.log(viewer,'recebeu →',lines.join(' | '));}
await pages.Cacador.evaluate(()=>{__d3.cam(0,9,12,0,1,-1);__d3.advance(.05);});await pages.Cacador.waitForTimeout(400);
await pages.Cacador.screenshot({path:`${out}/four-hunter-view.png`,timeout:120000}).catch(e=>console.log('shot failed',e.message.slice(0,80)));
console.log('missing',missing,'errors',errs.length);
for(const b of browsers)await b.close();
