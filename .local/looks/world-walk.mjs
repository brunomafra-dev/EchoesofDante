import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// Mundo contínuo, fase 0 (?mundo): walks (keys, not teleport) from the camp along the trail into the Profundezas and
// back, following the guide; checks the crossing, the walkable edge of the trail, creatures, and shoots the way.
// Usage: node world-walk.mjs [base] [gpu] [extra query, e.g. celular=1]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';const extra=process.argv[4]?'&'+process.argv[4]:'';
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const out='.local/shots/world'+(extra?'-'+extra.replace(/\W/g,''):'');mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message);});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
await p.goto(`${U}?auto=1&cls=warrior&nome=Andar&mundo=1${extra}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.waitForTimeout(9000);
const st=()=>p.evaluate(()=>({biome:__d3.state.biome,pos:__d3.state.pos,origin:__d3.world.origin,enemies:__d3.state.enemies}));
const perf=async l=>{const r=await p.evaluate(()=>__d3.perf(6));console.log('perf',l,JSON.stringify(r));return r;};
let s=await st();ok('começa no acampamento',s.biome==='camp',JSON.stringify(s));
await p.screenshot({path:out+'/1-acampamento.png'});await perf('acampamento');
// follow the guide toward a region: keys in the guide's direction (the default camera looks north: W -z, D +x)
const follow=(to,secs)=>p.evaluate(([to,secs])=>{const keys=__d3.keys,K=['KeyW','KeyA','KeyS','KeyD'];let crossed=null,from=__d3.state.biome,path=[],side=0,sideKey='KeyA',flip=0,stuck=0;
 for(let i=0;i<secs/.15;i++){__d3.safe();for(const e of __d3.list())e.hp=0;
  const q=__d3.state.pos,P={x:q[0],z:q[2]},g=__d3.state.biome===to?{x:0,z:0}:__d3.world.trailGuide(to,new __d3.qa.T.Vector3(q[0],0,q[2]));if(!g)break;
  const dx=g.x-P.x,dz=g.z-P.z;if(Math.hypot(dx,dz)<3&&__d3.state.biome===to)break;
  for(const k of K)keys.delete(k);
  // stuck against something (a tent, a rock): step aside for a moment, as a player would
  if(side>0){keys.add(sideKey);side-=.15;}else{if(dz<-Math.abs(dx)*.4)keys.add('KeyW');if(dz>Math.abs(dx)*.4)keys.add('KeyS');if(dx<-Math.abs(dz)*.4)keys.add('KeyA');if(dx>Math.abs(dz)*.4)keys.add('KeyD');}
  __d3.advance(.15);const q2=__d3.state.pos;if(Math.hypot(q2[0]-q[0],q2[2]-q[2])<.08&&side<=0){side=.9;sideKey=Math.abs(dz)>Math.abs(dx)?(flip^=1)?'KeyA':'KeyD':(flip^=1)?'KeyW':'KeyS';stuck++;}if(__d3.state.biome!==from&&!crossed)crossed={at:i*.15,pos:__d3.state.pos};if(i%10===0)path.push(__d3.state.pos.map(v=>+v.toFixed(1)));}
 for(const k of K)keys.delete(k);__d3.advance(.2);return{crossed,end:__d3.state.pos,biome:__d3.state.biome,path,stuck};},[to,secs]);
await p.evaluate(()=>{__d3.tp(-2,-16);__d3.advance(.3);});let r=await follow('domain',90);
ok('atravessou para as Profundezas andando',r.biome==='domain'&&!!r.crossed,JSON.stringify({crossed:r.crossed,end:r.end}));
console.log('caminho',JSON.stringify(r.path));
s=await st();ok('origem do mundo mudou para as Profundezas',s.origin&&Math.abs(s.origin.x)>50,JSON.stringify(s.origin));
await p.waitForTimeout(2500);s=await st();ok('criaturas das Profundezas povoadas',s.enemies>0,'inimigos '+s.enemies);
await p.screenshot({path:out+'/3-chegada-profundezas.png'});await perf('profundezas');
// back toward the camp: stop on the way for shots
// the trail's edge: from a point on the trail, walking each way for 3 s never leaves the walkable land
const edge=await p.evaluate(()=>{const T=__d3.qa.T,w=__d3.world;let worst=-99,moved=0;
 for(const k of ['KeyA','KeyD','KeyW','KeyS']){const g=w.trailAt('camp',.3);__d3.safe();__d3.tp(g.x,g.z);__d3.advance(.2);const a=__d3.state.pos;__d3.keys.add(k);
  for(let i=0;i<20;i++){__d3.advance(.15);const q=__d3.state.pos;worst=Math.max(worst,w.walkable(new T.Vector3(q[0],0,q[2])));}__d3.keys.delete(k);const q=__d3.state.pos;moved=Math.max(moved,Math.hypot(q[0]-a[0],q[2]-a[2]));}
 return{worst,moved,biome:__d3.state.biome};});
ok('a margem da trilha segura o herói',edge.worst<.05&&edge.moved>4,JSON.stringify(edge));
await p.evaluate(()=>{__d3.tp(0,0);__d3.advance(.3);});r=await follow('camp',20);await p.screenshot({path:out+'/4-trilha-volta.png'});await perf('trilha');
r=await follow('camp',90);
ok('voltou ao acampamento andando',r.biome==='camp'&&!!r.crossed,JSON.stringify({crossed:r.crossed,end:r.end}));
await p.waitForTimeout(1500);await p.screenshot({path:out+'/5-volta-acampamento.png'});
// views from above along the way (fixed camera, world coordinates of the current origin = camp)
const views=[[0,70,10,0,0,-40,'6-alto-portao-norte'],[40,90,-60,70,0,-120,'7-alto-trilha'],[0,140,40,60,0,-100,'8-alto-geral']];
for(const [px,py,pz,tx,ty,tz,n] of views){await p.evaluate(([a,b,c,d,e,f])=>{__d3.cam(a,b,c,d,e,f);},[px,py,pz,tx,ty,tz]);await p.waitForTimeout(1800);await p.screenshot({path:`${out}/${n}.png`});}
await p.evaluate(()=>__d3.cam());
// on the trail, the hero's camera: a third, half and two thirds of the way
for(const f of [.3,.5,.7]){await p.evaluate(f=>{const g=__d3.world.trailAt('domain',f);if(g){__d3.tp(g.x,g.z);__d3.advance(.1);}},f);await p.waitForTimeout(1800);await p.screenshot({path:`${out}/2-trilha-${f*10}.png`});
 if(f===.5)await perf('meio da trilha');}
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
