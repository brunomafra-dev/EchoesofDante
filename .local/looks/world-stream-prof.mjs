import {chromium} from 'playwright';
// CPU profile of the world's background loading (fase 1): the long frames while the Siroco loads, while crossing into it,
// and while the camp loads again. Usage: node world-stream-prof.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1600,940']});
const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
await p.goto(`${U}?auto=1&cls=warrior&nome=Zonas&mundo=1&zonas=camp,domain,dunes`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.waitForTimeout(4000);
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
const go=(to,secs)=>p.evaluate(([to,secs])=>new Promise(res=>{const d=__d3,w=d.world;d.safe();for(const e of d.list())e.hp=0;w.lockTrail(to,false);
  for(let f=.3;f<=.9&&d.state.biome!==to;f+=.02){const q=w.trailAt(to,f);if(!q)break;d.tp(q.x,q.z);w.lockTrail(to,false);d.advance(.05);}
  const out=[];let last=performance.now();const t0=last;const f=()=>{const t=performance.now();if(t-last>100)out.push(`${((t-t0)/1000).toFixed(2)}s:${Math.round(t-last)}ms`);last=t;if(t-t0<secs*1000)requestAnimationFrame(f);else res(out.join(' '));};requestAnimationFrame(f);}),[to,secs]);
async function prof(label,fn){
 await cdp.send('Profiler.start');const long=await fn();const {profile}=await cdp.send('Profiler.stop');
 console.log(`== ${label} · quadros longos: ${long}`);
 const byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
 const self=new Map(),total=new Map();const dt=profile.timeDeltas;
 const key=n=>`${n.callFrame.functionName||'(anon)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber+1}`;
 profile.samples.forEach((id,i)=>{const d=dt[i]??0;let n=byId.get(id);self.set(key(n),(self.get(key(n))??0)+d);const seen=new Set();while(n){const k=key(n);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)??0)+d);}n=byId.get(parent.get(n.id));}});
 console.log(' próprio:',[...self].filter(([k])=>!/^\((idle|program)\)/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>`${(v/1000).toFixed(0)} ${k}`).join(' | '));
 const ch=new Map();profile.samples.forEach((id,i)=>{let n=byId.get(id);if(n.callFrame.functionName!=='getProgramInfoLog')return;const c=[];let m=byId.get(parent.get(n.id));while(m&&c.length<12){c.push(m.callFrame.functionName||'(anon)');m=byId.get(parent.get(m.id));}const k=c.join('<');ch.set(k,(ch.get(k)??0)+(dt[i]??0));});
 console.log(' quem compila:',[...ch].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${(v/1000).toFixed(0)} ${k}`).join('\n   '));
 console.log(' do jogo:',[...total].filter(([k])=>/world|main|creatures|pets|camp|character|vfx|worldmap|layout|desert/.test(k)&&!/^(frame|\(anon\)) /.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,18).map(([k,v])=>`${(v/1000).toFixed(0)} ${k}`).join(' | '));
}
await prof('para as Profundezas (Siroco carrega)',()=>go('domain',8));
await prof('para o Siroco (cruzamento)',()=>go('dunes',4));
await p.evaluate(()=>__d3.world.settle());
await prof('de volta às Profundezas (acampamento recarrega)',()=>go('domain',8));
await b.close();
