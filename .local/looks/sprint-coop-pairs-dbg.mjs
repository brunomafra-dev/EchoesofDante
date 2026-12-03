import {chromium} from 'playwright';
import fs from 'node:fs';
// every pair of classes, one pair at a time, both directions. What counts is what the VIEWER's game draws (its vfx calls
// while it stands still), not only the message received. Usage: node sprint-coop-pairs.mjs <outdir> [url] [only=a+b]
const out=process.argv[2],U=process.argv[3]??'http://localhost:5211/3d.html',only=process.argv[4];
const log=(...a)=>{const s=a.join(' ');console.log(s);fs.appendFileSync(`${out}/pairs.log`,s+'\n');};
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const NAME={warrior:'Guerreiro',hunter:'Cacador',astral:'Astral',xenobinder:'Domador'};
const PAIRS=[['xenobinder','hunter','bulwark'],['xenobinder','warrior','symbiont'],['xenobinder','astral','frostling'],['astral','hunter'],['astral','warrior'],['warrior','hunter']];
let missing=0,checks=0,errors=0,failed=[];
async function open(br,q){const ctx=await br.newContext({viewport:{width:640,height:440}});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>{errors++;log('  pageerror',e.message.slice(0,200));});
 p.sent=[];p.on('websocket',ws=>{if(ws.url().includes('coop3d'))ws.on('framesent',f=>{const t=String(f.payload);p.sent.push([Date.now(),t.includes('"event"')?t.slice(0,90):'s']);});});
 await p.goto(U+q,{waitUntil:'domcontentloaded',timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);
 await p.evaluate(()=>{const v=__d3.vfx;window.__fx=[];const rec=(n,tag)=>{const f=v[n].bind(v);v[n]=(...a)=>{window.__fx.push(tag(a));return f(...a);};};
  rec('slash',()=>'slash');rec('twist',()=>'twist');rec('spark',()=>'spark');rec('field',a=>'field:'+a[0]);rec('decal',a=>'decal:'+a[1]);rec('projectile',a=>'proj:'+a[0]);});
 return p;}
// run `act` on the attacker and wait until the viewer has drawn everything in `want`
async function check(from,to,atk,view,label,act,want,extra){
 await atk.evaluate(()=>__d3.advance(2.6));await view.evaluate(()=>{__d3.advance(.2);window.__fx.length=0;});
 await atk.evaluate(act);let got=[];
 for(let i=0;i<22;i++){await atk.evaluate(()=>__d3.advance(.1));await view.waitForTimeout(70);got=await view.evaluate(()=>{__d3.advance(.1);return [...new Set(window.__fx)];});if(want.every(w=>got.includes(w)))break;}
 const miss=want.filter(w=>!got.includes(w));checks++;if(miss.length)missing++;
 if(miss.length){log('   atacante',JSON.stringify(await atk.evaluate(()=>{const s=__d3.state;return{dead:s.dead,hp:Math.round(s.hp),biome:s.biome,pos:s.pos.map(v=>+v.toFixed(1)),anim:s.anim,sh:__d3.sharing(),near:__d3.mobs().filter(m=>m.s!=='dead'&&Math.hypot(m.x-s.pos[0],m.z-s.pos[2])<12).map(m=>m.k+':'+m.s)};})),'| quem vê',JSON.stringify(await view.evaluate(()=>({peer:__d3.peerInfo(),sh:__d3.sharing(),biome:__d3.state.biome}))));const ev=atk.sent.filter(x=>x[1]!=='s').slice(-1)[0];log('   ultimo evento enviado:',ev?ev[1]:'nenhum','| mensagens no 1 s anterior:',ev?atk.sent.filter(x=>x[0]<=ev[0]&&x[0]>ev[0]-1000).length:0);}
 let more='';if(extra&&!miss.length)more=' '+await extra();
 log(`  ${NAME[to]} vê ${NAME[from]} · ${label}: ${miss.length?'FALTA '+miss.join(',')+' (desenhou: '+got.join(',')+')':'ok'}${more}`);
}
const shoot=()=>{__d3.aim(__d3.state.pos[0],__d3.state.pos[2]-8);__d3.tryAttack();};
const cast=()=>{__d3.aim(__d3.state.pos[0],__d3.state.pos[2]-5);__d3.skill(.6);};
async function attacks(cls,pet,to,atk,view){
 const C=(l,a,w,x)=>check(cls,to,atk,view,l,a,w,x);
 if(cls==='warrior'){
  await C('golpe',shoot,['slash']);await C('redemoinho',cast,['twist']);
  await C('investida',()=>{const [x,,z]=__d3.state.pos;__d3.spawn(x,z-6.5);__d3.aim(x,z-6.5);__d3.tryAttack();},['decal:#7fe8ff','slash']);
 }else if(cls==='hunter'){await C('tiro',shoot,['proj:pulse']);await C('feixe',cast,['spark']);}
 else if(cls==='astral'){
  for(const el of ['energy','fire','water','earth']){
   const glow=async()=>{if(to==='astral')return'';return 'cajado '+JSON.stringify(await view.evaluate(()=>{const s=new Set();__d3.scene.traverse(o=>{const m=o.material;if(m&&m.name==='astral_glow')s.add('#'+m.color.getHexString());});return [...s];}));};
   await C('tiro '+el,shoot,['proj:'+el],glow);await atk.evaluate(()=>__d3.advance(6));await C('campo '+el,cast,['field:'+el]);
   await atk.evaluate(()=>__d3.cycleElement());}
 }else{
  await C('tiro de filamento',shoot,['proj:filament']);
  // the beast follows its owner on the other screen
  await atk.evaluate(()=>{const [x,,z]=__d3.state.pos;__d3.tp(x+6,z-3);});
  for(let i=0;i<30;i++){await atk.evaluate(()=>__d3.advance(.1));await view.waitForTimeout(50);await view.evaluate(()=>__d3.advance(.1));}
  for(let i=0;i<8;i++){await atk.evaluate(()=>__d3.advance(.02));await view.waitForTimeout(130);await view.evaluate(()=>__d3.advance(.2));}
  const mine=(await atk.evaluate(()=>__d3.state.petPos)),seen=(await view.evaluate(()=>__d3.peerInfo()))[0];
  const d=seen?.petPos?Math.hypot(mine[0]-seen.petPos[0],mine[2]-seen.petPos[2]):99;checks++;const ok=seen?.petVis&&seen.pet===pet&&d<1.2;if(!ok)missing++;
  log(`  ${NAME[to]} vê a fera (${pet}) seguindo o dono: ${ok?'ok':'FALTA'} · ${JSON.stringify({pet:seen?.pet,vis:seen?.petVis,dist:+d.toFixed(2)})}`);
  await C('comando da fera '+pet,cast,{symbiont:['decal:#7dff9e'],bulwark:['field:earth','decal:#ffd27a'],frostling:['proj:water']}[pet]);
 }
}
for(const [a,b,pet] of PAIRS){
 if(only&&only!==a+'+'+b)continue;
 const b1=await chromium.launch({channel:'chrome',args}),b2=await chromium.launch({channel:'chrome',args});
 try{
  const A=await open(b1,`?auto=1&cls=${a}&nome=${NAME[a]}${pet?'&fera='+pet:''}`);
  await A.evaluate(()=>document.getElementById('optbtn').click());await A.waitForTimeout(200);
  await A.evaluate(()=>document.getElementById('o-coop').click());await A.waitForTimeout(200);
  await A.evaluate(()=>document.getElementById('c-host').click());
  await A.waitForFunction(()=>document.querySelector('#modal .roomcode'),null,{timeout:90000});
  const code=await A.evaluate(()=>document.querySelector('#modal .roomcode').textContent);
  await A.evaluate(()=>document.getElementById('mclose').click());
  const B=await open(b2,`?auto=1&cls=${b}&nome=${NAME[b]}&sala=${code}`);
  for(let i=0;i<90&&!(await B.evaluate(()=>document.getElementById('roomchip').classList.contains('on')));i++)await B.waitForTimeout(1000);
  log(`== ${NAME[a]} + ${NAME[b]} · sala ${code}`);
  await A.evaluate(()=>{__d3.npcs(false);__d3.tp(-3,2);});await B.evaluate(()=>{__d3.npcs(false);__d3.tp(3,2);});
  for(let i=0;i<60;i++){await A.evaluate(()=>__d3.advance(.1));await B.evaluate(()=>__d3.advance(.1));await A.waitForTimeout(300);
   if((await A.evaluate(()=>__d3.peerInfo()))[0]?.vis&&(await B.evaluate(()=>__d3.peerInfo()))[0]?.vis)break;}
  log('  visíveis',(await A.evaluate(()=>__d3.peerInfo()))[0]?.vis,(await B.evaluate(()=>__d3.peerInfo()))[0]?.vis);
  await attacks(a,pet,b,A,B);await attacks(b,null,a,B,A);
 }catch(e){failed.push(a+'+'+b);log(`  DUPLA NÃO CONCLUÍDA ${a}+${b}:`,String(e.message).slice(0,200));}
 await b1.close().catch(()=>{});await b2.close().catch(()=>{});
}
log(`FIM · verificações ${checks} · faltando ${missing} · erros de página ${errors} · duplas não concluídas ${failed.length?failed.join(', '):0}`);
