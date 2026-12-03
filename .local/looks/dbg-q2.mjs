import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>localStorage.setItem('dante3d.help','1'));const p=await ctx.newPage();
await p.goto('http://localhost:5211/3d.html?auto=1&livre&cls=warrior&nome=Q',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,26);});await p.waitForTimeout(800);
const r=await p.locator('#t-q').boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
for(let i=0;i<6;i++){console.log(await p.evaluate(()=>({anim:__d3.state.anim,tq:document.getElementById('t-q').className,cd:document.getElementById('t-q').style.cssText,bar:document.querySelector('[data-s="q"]')?.className,coarse:matchMedia('(pointer:coarse)').matches})));await p.waitForTimeout(400);}
await b.close();
