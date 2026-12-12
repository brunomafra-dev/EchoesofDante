import {chromium} from 'playwright';
// CPU profile of the loading (up to the loading screen lifting) on this machine: what the first frame spends.
// Usage: node real-first-prof.mjs [base] [query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'&mundo=trilha';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('console',m=>{if(m.text().includes('QA'))console.log(m.text());});
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
const t0=Date.now();
await p.goto(`${U}?auto=1&cls=warrior&nome=Prof${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
console.log('carga',((Date.now()-t0)/1000).toFixed(1),'s');
const {profile}=await cdp.send('Profiler.stop');
const byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
const self=new Map(),total=new Map();const dt=profile.timeDeltas;
const key=n=>`${n.callFrame.functionName||'(anon)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber+1}`;
const chains=new Map();
profile.samples.forEach((id,i)=>{const d=dt[i]??0;let n=byId.get(id);self.set(key(n),(self.get(key(n))??0)+d);
 if(!/idle|program|garbage/.test(n.callFrame.functionName)){const c=[];let m=n;while(m&&c.length<10){c.push(m.callFrame.functionName||'(anon)');m=byId.get(parent.get(m.id));}const k=c.join(' < ');chains.set(k,(chains.get(k)??0)+d);}
 const seen=new Set();while(n){const k=key(n);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)??0)+d);}n=byId.get(parent.get(n.id));}});
console.log('próprio (ms):');[...self].filter(([k])=>!k.startsWith('(idle)')).sort((a,b)=>b[1]-a[1]).slice(0,16).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
console.log('cadeias:');[...chains].sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
console.log('total com chamados (ms), do jogo:');[...total].filter(([k])=>/world|main|creatures|pets|camp|character|vfx|worldmap/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,22).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(6),k));
await b.close();
