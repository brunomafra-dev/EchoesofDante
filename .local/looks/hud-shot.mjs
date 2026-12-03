import {chromium} from 'playwright';
// bottom HUD on PC and on a phone held sideways. Usage: node hud-shot.mjs <outdir> [tag] [base]
const out=process.argv[2],tag=process.argv[3]??'now',U=(process.argv[4]??'http://localhost:5211')+'/3d.html';
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args});let errs=0;
const views=[['pc','warrior',{viewport:{width:1280,height:720}}],['pc','astral',{viewport:{width:1280,height:720}}],['pc','xenobinder',{viewport:{width:1280,height:720}}],
 ['cel','hunter',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1}],['cel','astral',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1}],
 ['celpe','warrior',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}]];
for(const [dev,cls,opt] of views){const ctx=await b.newContext(opt);await ctx.addInitScript(()=>localStorage.setItem('dante3d.help','1'));const p=await ctx.newPage();
 p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&livre&cls=${cls}&nome=Teste${cls==='xenobinder'?'&fera=symbiont':''}`,{timeout:300000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.waitForTimeout(1500);
 if(process.argv[5]==='cd'){await p.evaluate(()=>{__d3.aim(3,3);__d3.skill(.1);__d3.advance(.5);});}await p.evaluate(()=>{__d3.hurt(30);__d3.advance(.1);});if(process.argv[5]==='cd'){console.log(cls,dev,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#skillbar .sk,#touch button')].filter(e=>getComputedStyle(e).display!=='none').map(e=>(e.dataset.s||e.id)+':'+(e.classList.contains('cd')?'cd '+(e.style.getPropertyValue('--cd')||'').slice(0,4):'pronto')))));}
 const shot=`${out}/hud-${tag}-${dev}-${cls}.png`;await p.screenshot({path:shot});console.log(shot);await ctx.close();}
console.log('erros de página',errs);await b.close();
