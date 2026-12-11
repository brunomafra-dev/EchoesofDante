import {chromium} from 'playwright';
// Siroco pintado: walking (not teleporting) into the big ribcage where the mission "Sob a pele das dunas" asks to examine
// the ribs (13,-11); the ribs on the sides must block, the arch must be walkable. Also walks the paths to both portals.
// Usage: node dunes-walk.mjs [base] [gpu]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});p.on('pageerror',e=>{errs++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Andar&livre=1&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>__d3.goBiome('dunes'));await p.waitForTimeout(8000);
// walk with keys for s seconds of game time in direction (dx,dz) on screen (the default camera looks north)
const walk=async(x,z,key,s)=>p.evaluate(([x,z,key,s])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.advance(.2);for(const k of key)__d3.keys.add(k);__d3.advance(s);for(const k of key)__d3.keys.delete(k);__d3.advance(.2);return __d3.state.pos;},[x,z,key,s]);
// along the arch: the ribcage's axis points (sin .5, cos .5); start 7 m out on it and walk in along it, in small steps
// of north and west keys in the axis' proportion
const ax=Math.sin(.5),az=Math.cos(.5);
let pos=await p.evaluate(([x,z,ax,az])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(x,z);__d3.advance(.2);
 for(let i=0;i<40;i++){__d3.keys.add('KeyW');__d3.advance(az*.12);__d3.keys.delete('KeyW');__d3.keys.add('KeyA');__d3.advance(ax*.12);__d3.keys.delete('KeyA');
  const q=__d3.state.pos;if(Math.hypot(q[0]-13,q[2]+11)<.8)break;}
 __d3.advance(.2);return __d3.state.pos;},[13+ax*7,-11+az*7,ax,az]);
const dIn=Math.hypot(pos[0]-13,pos[2]+11);ok('entra sob as costelas pelo eixo',dIn<2.6,`distância ao ponto da missão ${dIn.toFixed(2)} m`);
// from the side: walking east into the side ribs must stop outside
const sx=13-Math.cos(.5)*6,sz=-11+Math.sin(.5)*6;
pos=await walk(sx,sz,['KeyD'],3);const dSide=Math.hypot(pos[0]-13,pos[2]+11);
ok('as costelas do lado bloqueiam',dSide>1.4,`parou a ${dSide.toFixed(2)} m do centro`);
// the portal paths stay open
// the portal paths stay open: walking straight there passes through the portal into the next region
// walk until 28 m out (the portal itself stands at 35 m and would carry the hero away)
const via=async(z,key)=>p.evaluate(([z,key])=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(0,z);__d3.advance(.2);__d3.keys.add(key);let q=__d3.state.pos;
  for(let i=0;i<120&&Math.abs(q[2])<28;i++){__d3.advance(.1);q=__d3.state.pos;}__d3.keys.delete(key);return q;},[z,key]);
let q=await via(-10,'KeyW');ok('trilha até o portal norte livre',q[2]<=-28,`chegou a ${q[0].toFixed(1)},${q[2].toFixed(1)}`);
q=await via(10,'KeyS');ok('trilha até o portal sul livre',q[2]>=28,`chegou a ${q[0].toFixed(1)},${q[2].toFixed(1)}`);
await p.evaluate(()=>__d3.goBiome('dunes'));await p.waitForTimeout(5000);
await p.evaluate(()=>{__d3.tp(13,-11);__d3.cam();});await p.waitForTimeout(2500);await p.screenshot({path:'.local/shots/dunes/walk-costelas.png'});
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
