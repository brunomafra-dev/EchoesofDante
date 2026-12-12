import {chromium} from 'playwright';
// Real frames per second (requestAnimationFrame, the game running on its own) on this machine's GPU with Chrome's default
// backend (D3D11), at full HD, while the hero walks. Compares the default game, the separate painted regions and ?mundo.
// Usage: node real-fps.mjs [base] [w] [h] [modes, comma separated: padrao,pintado,mundo]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',W=+(process.argv[3]??1920),H=+(process.argv[4]??1080);
const want=(process.argv[5]??'padrao,pintado,mundo').split(',');
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size='+W+','+(H+100)]});
const modes={padrao:'',pintado:'&estilo=pintado',mundo:'&mundo=trilha'};
for(const m of want){
 const p=await (await b.newContext({viewport:{width:W,height:H}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 const t0=Date.now();
 await p.goto(`${U}?auto=1&cls=warrior&nome=Fps${modes[m]}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 const load=((Date.now()-t0)/1000).toFixed(1);
 const gl=await p.evaluate(()=>{const g=__d3.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';});
 // frames counted by the page itself, the hero walking north (keys held), for `s` seconds
 const fps=async(s,walk)=>p.evaluate(([s,walk])=>new Promise(res=>{if(walk)__d3.keys.add('KeyW');let n=0,worst=0,last=performance.now();const t0=last;
  const f=()=>{const t=performance.now();worst=Math.max(worst,t-last);last=t;n++;if(t-t0<s*1000)requestAnimationFrame(f);else{__d3.keys.delete('KeyW');res({fps:+(n/((t-t0)/1000)).toFixed(1),worst:Math.round(worst),q:__d3.finish()});}};requestAnimationFrame(f);}),[s,walk]);
 await p.evaluate(()=>__d3.safe());
 const warm=await fps(8,false);
 const still=await fps(6,false);
 const walking=await fps(10,true);
 console.log(m.padEnd(8),'carga',load+'s','| parado',still.fps,'fps (pior quadro',still.worst+'ms)','| andando',walking.fps,'fps (pior',walking.worst+'ms)','| aquecendo',warm.fps,'| final',JSON.stringify(walking.q),'|',gl.slice(0,60),'| pos',JSON.stringify(await p.evaluate(()=>[__d3.state.biome,...__d3.state.pos.map(v=>Math.round(v))])));
 await p.context().close();}
await b.close();
