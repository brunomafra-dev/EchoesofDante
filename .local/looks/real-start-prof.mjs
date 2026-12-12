import {chromium} from 'playwright';
// CPU profile of the first seconds after the game shows (?mundo=trilha by default), on this machine: what freezes the start.
// Usage: node real-start-prof.mjs [base] [query] [seconds]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'&mundo=trilha',S=+(process.argv[4]??16);
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
await p.goto(`${U}?auto=1&cls=warrior&nome=Prof${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await cdp.send('Profiler.start');
const long=await p.evaluate(S=>new Promise(res=>{const out=[];let last=performance.now();const t0=last;const f=()=>{const t=performance.now();if(t-last>150)out.push(`${((t-t0)/1000).toFixed(1)}s:${Math.round(t-last)}ms`);last=t;if(t-t0<S*1000)requestAnimationFrame(f);else res(out);};requestAnimationFrame(f);}),S);
const {profile}=await cdp.send('Profiler.stop');console.log('quadros longos',long.join(' '));
const byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
const self=new Map(),total=new Map();const dt=profile.timeDeltas;
const key=n=>`${n.callFrame.functionName||'(anon)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber+1}`;
profile.samples.forEach((id,i)=>{const d=dt[i]??0;let n=byId.get(id);self.set(key(n),(self.get(key(n))??0)+d);const seen=new Set();while(n){const k=key(n);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)??0)+d);}n=byId.get(parent.get(n.id));}});
console.log('próprio (ms):');[...self].filter(([k])=>!k.startsWith('(idle)')).sort((a,b)=>b[1]-a[1]).slice(0,14).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
// who calls the shader compile: the chain above getProgramInfoLog
const chains=new Map();profile.samples.forEach((id,i)=>{let n=byId.get(id);if(n.callFrame.functionName!=='getProgramInfoLog')return;const c=[];let m=byId.get(parent.get(n.id));while(m&&c.length<9){c.push(m.callFrame.functionName||'(anon)');m=byId.get(parent.get(m.id));}const k=c.join(' < ');chains.set(k,(chains.get(k)??0)+(dt[i]??0));});
console.log('quem compila:');[...chains].sort((a,b)=>b[1]-a[1]).slice(0,5).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
console.log('total com chamados (ms), do jogo:');[...total].filter(([k])=>/world|main|creatures|pets|camp|character|vfx|worldmap/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,22).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
await b.close();
