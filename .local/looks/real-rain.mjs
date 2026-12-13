import {chromium} from 'playwright';
// ?mundo&chuva on this machine (D3D11, full HD, real frames): fps with the rain and puddles, then dry, at the same
// spots (camp centre, the trail); the quality the game settled on is printed. Usage: node real-rain.mjs [base] [query]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'';
const b=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`${U}?auto=1&cls=warrior&nome=Chuva&mundo=1&chuva${Q}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;});await p.waitForTimeout(20000);
const fps=()=>p.evaluate(()=>new Promise(res=>{let n=0,worst=0,last=performance.now();const t0=last;const f=()=>{const t=performance.now();worst=Math.max(worst,t-last);last=t;n++;if(t-t0<5000)requestAnimationFrame(f);else res(`${(n/5).toFixed(1)} fps (pior ${Math.round(worst)} ms)`);};requestAnimationFrame(f);}));
for(const [label,f] of [['acampamento',null],['trilha',.3]]){
 await p.evaluate(f=>{const d=__d3;d.world.setWeather({rain:1,wet:1,pool:1,hold:true});if(f!==null){const q=d.world.trailAt('domain',f);d.tp(q.x,q.z);}else d.tp(0,2);d.advance(.05);},f);await p.waitForTimeout(1500);
 const wet=await fps();
 await p.evaluate(()=>__d3.world.setWeather({rain:0,wet:0,pool:0,hold:true}));await p.waitForTimeout(1500);
 const dry=await fps();
 console.log(label,'· chuva',wet,'· seco',dry,'· pr',await p.evaluate(()=>__d3.perf().pr));
}
await b.close();
