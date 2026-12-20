import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// ?mundo: each region has its own weather. Dry camp and rainy Profundezas: the rain comes on along the trail, the
// puddles are where it rains; the schedule never rains on the Siroco and never stops in the Profundezas.
// Usage: node world-climate.mjs [base] [gpu]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',out='.local/shots/climate';mkdirSync(out,{recursive:true});
const gpu=process.argv[3]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>{bad++;console.log('pageerror',e.message);});
await p.goto(`${U}?auto=1&cls=warrior&nome=Clima&mundo=1&zonas=camp,domain,dunes&livre`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});await p.waitForTimeout(3000);
const C=await p.evaluate(()=>__d3.world.climate());
ok('Siroco nunca chove, Profundezas sempre, acampamento às vezes',C.dunes.p===0&&C.domain.p===1&&C.camp.p>0&&C.camp.p<1,JSON.stringify({camp:C.camp.p,domain:C.domain.p,dunes:C.dunes.p}));
// the schedule, forced to turn over many times
const sched=await p.evaluate(()=>{const d=__d3,r={domain:0,camp:0,campDry:0,dunes:0};for(let i=0;i<40;i++){d.world.setWeather({next:0});d.advance(.02);const z=d.world.weatherState().zones;if(z.domain.want>0)r.domain++;if(z.camp.want>0)r.camp++;else r.campDry++;if(z.dunes.want>0)r.dunes++;}return r;});
ok('a agenda: Profundezas chove sempre, Siroco nunca, acampamento alterna',sched.domain===40&&sched.dunes===0&&sched.camp>0&&sched.campDry>0,JSON.stringify(sched));
// dry camp, rain in the Profundezas
await p.evaluate(()=>{const w=__d3.world;w.setWeather({rain:0,wet:0,pool:0,hold:true});w.setWeather({zone:'domain',rain:1,wet:1,pool:1,hold:true});__d3.tp(0,2);__d3.advance(.05);});
await p.waitForTimeout(1200);
const here=async()=>p.evaluate(()=>__d3.world.weatherState());
const puddles=async()=>p.evaluate(()=>{const d=__d3,s=d.state.pos;let n=0;for(let x=-25;x<=25;x+=1)for(let z=-25;z<=25;z+=1)if(d.world.puddleAt(s[0]+x,s[2]+z)>.5)n++;return n;});
let w=await here(),n=await puddles();ok('acampamento seco: sem chuva, sem poças',w.rain<.05&&n===0,`chuva ${w.rain.toFixed(2)} · poças ${n}`);
await p.screenshot({path:`${out}/1-acampamento-seco.png`});
const along=[];
for(const f of [.2,.5,.8]){await p.evaluate(f=>{const d=__d3,q=d.world.trailAt('domain',f);d.tp(q.x,q.z);d.advance(.05);},f);await p.waitForTimeout(1500);along.push(+(await here()).rain.toFixed(2));if(f===.5)await p.screenshot({path:`${out}/2-trilha-meio.png`});}
ok('pela trilha a chuva vai chegando',along[0]<along[1]&&along[1]<along[2],JSON.stringify(along));
await p.evaluate(()=>__d3.goBiome('domain'));await p.waitForTimeout(4000);await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(0,4);__d3.advance(.05);});await p.waitForTimeout(1500);
w=await here();n=await puddles();ok('Profundezas: chovendo e com poças',w.rain>.9&&n>0,`chuva ${w.rain.toFixed(2)} · poças ${n}`);
await p.screenshot({path:`${out}/3-profundezas-chuva.png`});
console.log('FIM · falhas',bad);await b.close();
