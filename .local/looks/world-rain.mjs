import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// ?mundo&chuva: rain on the continuous world. Shots of the camp, the trail and the Profundezas wet with puddles, the hero
// walking through puddles (splashes counted), the shader's puddles against World.puddleAt, and the cost of the rain.
// Usage: node world-rain.mjs [base] [gpu]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',out='.local/shots/rain';mkdirSync(out,{recursive:true});
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{bad++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Chuva&mundo=1&chuva`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});await p.waitForTimeout(6000);
let w=await p.evaluate(()=>__d3.world.weatherState());ok('?chuva começa chovendo com poças',w.rain>.9&&w.pool>.9,JSON.stringify(w));
// puddles near the camp's centre: a grid search with puddleAt
const pts=await p.evaluate(()=>{const r=[];for(let x=-30;x<=30;x+=.5)for(let z=-30;z<=30;z+=.5){const v=__d3.world.puddleAt(x,z);if(v>.5)r.push([x,z]);}return r;});
ok('há poças no acampamento',pts.length>20,`${pts.length} pontos de 0,5 m em poça`);
await p.screenshot({path:`${out}/1-acampamento.png`});
// walk through the nearest puddle at least 2 m wide (keys, real steps)
const has=new Set(pts.map(q=>q.join(',')));
const wide=pts.filter(([x,z])=>[-1,-.5,.5,1].every(o=>has.has(`${x+o},${z}`)));   // at least 2 m of puddle along x
ok('há poças de 2 m ou mais',wide.length>0,`${wide.length}`);
const tgt=(wide.length?wide:pts).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
const sp=await p.evaluate(([x,z])=>{const d=__d3;d.safe();d.tp(x-3,z);const n0=d.splashes;d.keys.add('KeyD');d.advance(1.2);d.keys.delete('KeyD');return{n:d.splashes-n0,pos:d.state.pos};},tgt);
ok('pisar na poça respinga',sp.n>0,JSON.stringify({poça:tgt,...sp}));
const dry=await p.evaluate(()=>{const d=__d3;d.world.setWeather({rain:0,wet:0,pool:0,hold:true});d.tp(0,-10);const n0=d.splashes;d.keys.add('KeyW');d.advance(1.5);d.keys.delete('KeyW');d.world.setWeather({rain:1,wet:1,pool:1,hold:true});return d.splashes-n0;});
ok('sem chuva, nenhum respingo',dry===0,`${dry}`);
await p.evaluate(([x,z])=>{__d3.tp(x+.4,z);},tgt);await p.waitForTimeout(800);
await p.evaluate(([x,z])=>{const d=__d3;d.keys.add('KeyA');},tgt);await p.waitForTimeout(450);await p.screenshot({path:`${out}/2-respingo.png`});await p.evaluate(()=>__d3.keys.delete('KeyA'));
// the trail and the Profundezas
for(const [f,n] of [[.15,'3-trilha'],[.45,'4-meio']]){await p.evaluate(f=>{const d=__d3,q=d.world.trailAt('domain',f);d.tp(q.x,q.z);d.advance(.05);},f);await p.waitForTimeout(2500);await p.screenshot({path:`${out}/${n}.png`});}
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(4000);await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});await p.screenshot({path:`${out}/5-profundezas.png`});
// cost: rain on and off, same spot
const cost=async()=>p.evaluate(()=>new Promise(res=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else res(+(n/3).toFixed(1));};requestAnimationFrame(f);}));
const wetFps=await cost();const perfWet=await p.evaluate(()=>__d3.perf());
await p.evaluate(()=>__d3.world.setWeather({rain:0,wet:0,pool:0,hold:true}));await p.waitForTimeout(500);const dryFps=await cost();
console.log('fps com chuva',wetFps,'sem',dryFps,'· render',JSON.stringify(perfWet));
await p.screenshot({path:`${out}/6-profundezas-seca.png`});
console.log('FIM · falhas',bad);await b.close();
