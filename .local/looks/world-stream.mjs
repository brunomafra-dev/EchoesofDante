import {chromium} from 'playwright';
// ?mundo, fase 1: zones load and unload as the hero goes. With three joined (camp, Profundezas, Siroco) the hero walks
// the trails camp → Profundezas → Siroco and back; checks what is loaded at each step and times the frames (real time,
// this machine's GPU) while a region builds in the background or is dropped.
// Usage: node world-stream.mjs [base] [headless=1] [query; default &q=low, the light look this PC settles on]
const U=(process.argv[2]??"http://localhost:5211")+"/3d.html",head=process.argv[3]!=="1",Q=process.argv[4]??"&q=low";
const b=await chromium.launch({channel:'chrome',headless:!head,args:['--ignore-gpu-blocklist','--window-size=1600,940']});let bad=0;
const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{bad++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Zonas&mundo=1&zonas=camp,domain,dunes${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.waitForTimeout(4000);
const S=()=>p.evaluate(()=>({biome:__d3.state.biome,...__d3.world.streamState()}));
// walks along the trail toward `to` from fraction f0 to f1, in game time, then lets real frames run `secs` and times them
const go=(to,f0,f1,secs)=>p.evaluate(([to,f0,f1,secs])=>new Promise(res=>{const d=__d3,w=d.world;d.safe();for(const e of d.list())e.hp=0;w.lockTrail(to,false);
  for(let f=f0;f<=f1&&d.state.biome!==to;f+=.02){const q=w.trailAt(to,f);if(!q)break;d.tp(q.x,q.z);w.lockTrail(to,false);d.advance(.05);}
  const frames=[];let last=performance.now();const t0=last;const f=()=>{const t=performance.now();frames.push(t-last);last=t;if(t-t0<secs*1000)requestAnimationFrame(f);else res({biome:d.state.biome,worst:Math.round(Math.max(...frames)),over100:frames.filter(x=>x>100).length,fps:+(frames.length/secs).toFixed(1)});};requestAnimationFrame(f);}),[to,f0,f1,secs]);
let s=await S();console.log('início',JSON.stringify(s));
ok('no acampamento: acampamento e Profundezas carregados, Siroco não',s.zones.includes('camp')&&s.zones.includes('domain')&&!s.zones.includes('dunes'),JSON.stringify(s.zones));
ok('chão em blocos montado',s.chunks>20&&s.queued===0,`${s.chunks} blocos`);
let r=await go('domain',.3,.9,8);s=await S();console.log('para as Profundezas',JSON.stringify(r),JSON.stringify(s));
ok('cruzou para as Profundezas',r.biome==='domain');
ok('Siroco carregou em segundo plano',s.zones.includes('dunes')&&s.queued===0,JSON.stringify(s.zones));
ok('sem travada ao carregar o Siroco (pior quadro < 250 ms)',r.worst<250,`pior ${r.worst} ms, ${r.over100} acima de 100 ms, ${r.fps} fps`);
r=await go('dunes',.3,.9,4);s=await S();console.log('para o Siroco',JSON.stringify(r),JSON.stringify(s));
ok('cruzou para o Siroco',r.biome==='dunes');
ok('acampamento marcado para sair, ainda carregado (espera 20 s)',s.leaving.includes('camp')&&s.zones.includes('camp'),JSON.stringify(s));
// time the drop: 20 s after crossing; frames timed around it
const drop=await p.evaluate(()=>new Promise(res=>{const frames=[];let last=performance.now();const t0=last;const f=()=>{const t=performance.now();frames.push(t-last);last=t;if(t-t0<19000)requestAnimationFrame(f);else res({worst:Math.round(Math.max(...frames)),over100:frames.filter(x=>x>100).length});};requestAnimationFrame(f);}));
s=await S();console.log('depois de 20 s',JSON.stringify(drop),JSON.stringify(s));
ok('acampamento descarregado depois de 20 s',!s.zones.includes('camp')&&s.trails===1,JSON.stringify(s));
ok('sem travada ao descarregar (pior quadro < 250 ms)',drop.worst<250,`pior ${drop.worst} ms`);
const mem=await p.evaluate(()=>__d3.qa.renderer.info.memory);console.log('memória da GPU',JSON.stringify(mem));
r=await go('domain',.3,.9,8);s=await S();console.log('de volta às Profundezas',JSON.stringify(r),JSON.stringify(s));
ok('voltou às Profundezas; acampamento recarregado, Siroco segue (vizinho)',r.biome==='domain'&&s.zones.includes('camp')&&s.zones.includes('dunes'),JSON.stringify(s.zones));
ok('sem travada ao recarregar o acampamento (pior quadro < 250 ms)',r.worst<250,`pior ${r.worst} ms, ${r.over100} acima de 100 ms`);
r=await go('camp',.3,.9,3);s=await S();ok('de volta ao acampamento, Siroco saindo',r.biome==='camp'&&s.leaving.includes('dunes'),JSON.stringify(s));
await p.screenshot({path:'.local/shots/world-stream-volta.png'});
console.log('FIM · falhas',bad);await b.close();
