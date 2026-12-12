import {chromium} from 'playwright';
// load time on this machine with a Chrome profile kept between runs (the GPU shader cache survives, like a real player's
// second visit): run it twice. Usage: node real-load.mjs [base] [query] [profile dir]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',Q=process.argv[3]??'&mundo=trilha',D=process.argv[4]??'.local/looks/.chrome-profile';
for(let run=1;run<=2;run++){
 const c=await chromium.launchPersistentContext(D,{channel:'chrome',headless:false,viewport:{width:1920,height:1080},args:['--ignore-gpu-blocklist','--window-size=1920,1180']});
 const p=c.pages()[0]??await c.newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');});
 const t0=Date.now();await p.goto(`${U}?auto=1&cls=warrior&nome=Carga${Q}`,{timeout:300000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 const tl=Date.now()-t0;
 const r=await p.evaluate(()=>new Promise(res=>{let last=performance.now(),worst=0,n=0;const t0=last;const f=()=>{const t=performance.now();worst=Math.max(worst,t-last);last=t;n++;if(t-t0<8000)requestAnimationFrame(f);else res({fps:n/8,worst:Math.round(worst)});};requestAnimationFrame(f);}));
 console.log(`visita ${run}: carga ${(tl/1000).toFixed(1)} s · depois 8 s a ${r.fps.toFixed(0)} fps, pior quadro ${r.worst} ms`);
 await c.close();
}
