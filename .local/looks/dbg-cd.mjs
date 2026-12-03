import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
await p.goto('http://localhost:5211/3d.html?auto=1&livre&cls=hunter&nome=T',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const r=[];r.push(JSON.stringify({mode:document.body.className,mana:__d3.state.mana}));__d3.aim(3,3);__d3.skill(.1);__d3.advance(.5);__d3.roll();__d3.advance(.3);
 r.push(JSON.stringify({mana:__d3.state.mana,anim:__d3.state.anim}));r.push([...document.querySelectorAll('#skillbar .sk')].map(e=>e.dataset.s+':'+e.className+':'+e.style.cssText+':'+e.querySelector('.cdt').textContent).join(' | '));return r.join('\n');}));
await b.close();
