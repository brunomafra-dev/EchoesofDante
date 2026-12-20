import {chromium} from 'playwright';
import {mkdirSync} from 'fs';
// shots of the closed trail's barrier from a few angles (real GPU). Usage: node look-barrier.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html',out='.local/shots/passage';mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1');localStorage.removeItem('dante3d.cam');});
p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`${U}?auto=1&cls=warrior&nome=Olhar&mundo=1&zonas=camp,domain,dunes`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.safe();__d3.goBiome('domain');__d3.world.setWeather({rain:0,wet:0,pool:0,hold:true});});await p.waitForTimeout(3000);
await p.waitForFunction(()=>__d3.world.barrierState().length>0,null,{timeout:120000});
const bar=(await p.evaluate(()=>__d3.world.barrierState()))[0],L=Math.hypot(bar.x,bar.z),dx=bar.x/L,dz=bar.z/L;
let i=0;for(const [back,yaw,pitch,zoom] of [[7,null,null,null],[6,Math.atan2(dx,dz)+Math.PI,.35,.7],[9,Math.atan2(dx,dz)+Math.PI+.8,.3,.8]]){
 await p.evaluate(([x,z,y,pi,zo])=>{const d=__d3;d.safe();for(const e of d.list())e.hp=0;d.tp(x,z);if(y!==null)d.orbit(y,pi,zo);d.advance(.05);},[bar.x-dx*back,bar.z-dz*back,yaw,pitch,zoom]);
 await p.waitForTimeout(1500);await p.screenshot({path:`${out}/look-${++i}.png`});}
await b.close();
