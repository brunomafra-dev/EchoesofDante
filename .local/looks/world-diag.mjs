import {chromium} from 'playwright';
// ?mundo on this machine (D3D11): real fps with parts switched off one at a time, and a CPU profile of the busiest
// functions. Usage: node world-diag.mjs [base] [query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'&mundo=trilha';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`${U}?auto=1&cls=warrior&nome=Diag${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
const fps=s=>p.evaluate(s=>new Promise(res=>{let n=0,worst=0,last=performance.now();const t0=last;const f=()=>{const t=performance.now();worst=Math.max(worst,t-last);last=t;n++;if(t-t0<s*1000)requestAnimationFrame(f);else res(`${(n/((t-t0)/1000)).toFixed(1)} fps, pior ${Math.round(worst)} ms`);};requestAnimationFrame(f);}),s);
await p.evaluate(()=>__d3.safe());console.log('aquecendo',await fps(12));
console.log('base',await fps(6));
// CPU profile of 5 s
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
await p.waitForTimeout(5000);const {profile}=await cdp.send('Profiler.stop');
const self=new Map(),byId=new Map(profile.nodes.map(n=>[n.id,n]));const dt=profile.timeDeltas;let total=0;
profile.samples.forEach((id,i)=>{const n=byId.get(id),k=`${n.callFrame.functionName||'(anon)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber}`;self.set(k,(self.get(k)??0)+(dt[i]??0));total+=dt[i]??0;});
console.log('CPU (próprio, ms em 5 s):');[...self.entries()].sort((a,b)=>b[1]-a[1]).slice(0,18).forEach(([k,v])=>console.log('  ',(v/1000).toFixed(0).padStart(5),k));
const tries=process.argv[4]==='chao'?[
 ['hash de sin (como o pintado antigo)',()=>{const m=__d3.world.paintedMat;m.defines={};m.needsUpdate=true;}],
 ['hash inteiro de volta',()=>{const m=__d3.world.paintedMat;m.defines={WORLD:''};m.needsUpdate=true;}],
 ['uma zona só no shader',()=>{__d3.world.groundU.uZN.value=1;}],
 ['duas zonas, grade 4x mais rala',()=>{const w=__d3.world,T=__d3.qa.T;w.groundU.uZN.value=2;const g=w.groundMesh.geometry,P=g.attributes.position,n=Math.round(Math.sqrt(P.count))-1,k=2,m=n/k,pos=[],idx=[];
   for(let i=0;i<=m;i++)for(let j=0;j<=m;j++){const v=(i*k)*(n+1)+j*k;pos.push(P.getX(v),P.getY(v),P.getZ(v));}
   for(let i=0;i<m;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1,c=a+m+1,d=c+1;idx.push(a,c,b,b,c,d);}
   const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(pos,3));ng.setIndex(idx);ng.computeVertexNormals();ng.computeBoundingSphere();w.groundMesh.geometry=ng;}],
]:[

 ['sem a outra zona',()=>{const w=__d3.world;for(const [id,z] of w.zones)if(id!==w.biome)z.group.visible=false;}],
 ['+ sem a vegetação da trilha',()=>{__d3.world.trailG.visible=false;}],
 ['+ sem o chão',()=>{__d3.world.groundMesh.visible=false;}],
 ['tudo de volta, sem sombras',()=>{const w=__d3.world;for(const z of w.zones.values())z.group.visible=true;w.trailG.visible=true;w.groundMesh.visible=true;__d3.shadows(false);}],
 ['sombras de volta, chão simples',()=>{__d3.shadows(true);const w=__d3.world;w.groundMesh.userData.m=w.groundMesh.material;w.groundMesh.material=new __d3.qa.T.MeshLambertMaterial({color:'#6a8a40'});}],
];
for(const [l,f] of tries){await p.evaluate(f);await p.waitForTimeout(2500);console.log(l,await fps(5));}
await b.close();
