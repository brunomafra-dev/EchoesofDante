import {chromium} from 'playwright';
// ?mundo in real time on this machine (D3D11, full HD): the hero walks the trail from the camp's gate into the
// Profundezas, steered toward the guide every 150 ms; frame times are logged, with the longest frames and what happened
// around them (crossing, start). Usage: node real-cross.mjs [base] [query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>console.log('pageerror',e.message));
const t0=Date.now();
await p.goto(`${U}?auto=1&cls=warrior&nome=Cruza&mundo=trilha${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
console.log('carga',((Date.now()-t0)/1000).toFixed(1),'s');
const r=await p.evaluate(()=>new Promise(res=>{const d=__d3,T=d.qa.T,K=['KeyW','KeyA','KeyS','KeyD'],frames=[],events=[];let last=performance.now(),from=d.state.biome,start=last;
 const steer=setInterval(()=>{d.safe();for(const e of d.list())e.hp=Math.min(e.hp,1e9);const q=d.state.pos,to='domain';
  const g=d.state.biome===to?{x:0,z:0}:d.world.trailGuide(to,new T.Vector3(q[0],0,q[2]));if(!g)return;const dx=g.x-q[0],dz=g.z-q[2];
  for(const k of K)d.keys.delete(k);if(d.state.biome===to&&Math.hypot(dx,dz)<6)return;
  if(dz<-Math.abs(dx)*.4)d.keys.add('KeyW');if(dz>Math.abs(dx)*.4)d.keys.add('KeyS');if(dx<-Math.abs(dz)*.4)d.keys.add('KeyA');if(dx>Math.abs(dz)*.4)d.keys.add('KeyD');},150);
 const f=()=>{const t=performance.now();frames.push([+(t-start).toFixed(0),+(t-last).toFixed(0)]);last=t;
  if(d.state.biome!==from){events.push([+(t-start).toFixed(0),'cruzou para '+d.state.biome]);from=d.state.biome;}
  if(t-start<55000)requestAnimationFrame(f);else{clearInterval(steer);for(const k of K)d.keys.delete(k);res({frames,events,end:d.state.pos,biome:d.state.biome});}};
 requestAnimationFrame(f);}));
const ft=r.frames.map(x=>x[1]),n=ft.length,dur=r.frames[n-1][0]/1000,sorted=[...ft].sort((a,b)=>b-a);
console.log('quadros',n,'em',dur.toFixed(1),'s =',(n/dur).toFixed(1),'fps · acima de 100 ms:',ft.filter(x=>x>100).length,'· acima de 250 ms:',ft.filter(x=>x>250).length);
console.log('piores',r.frames.filter(x=>x[1]>=sorted[Math.min(7,n-1)]).map(x=>`${(x[0]/1000).toFixed(1)}s:${x[1]}ms`).join(' '));
console.log('eventos',JSON.stringify(r.events),'fim',r.biome,JSON.stringify(r.end.map(v=>Math.round(v))));
// per 5 s window
const win=[];for(const [t,dt] of r.frames){const k=Math.floor(t/5000);(win[k]??=[0,0]);win[k][0]++;win[k][1]=Math.max(win[k][1],dt);}
console.log('por 5 s (fps/pior):',win.map((w,i)=>`${i*5}s ${(w[0]/5).toFixed(0)}/${w[1]}`).join(' · '));
await b.close();
