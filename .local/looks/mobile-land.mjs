import {chromium} from 'playwright';
const out=process.argv[2],tag=process.argv[3]??'';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [w,h,name] of [[844,390,'land'],[390,844,'port']]){
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.goto('http://localhost:5199/3d.html?auto=1&cls=warrior&nome=Cel',{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{__d3.talkTo&&0;__d3.advance(.5);});
 // accept a mission so the tracker shows
 await p.evaluate(()=>{const j=__d3.journal();});
 await p.waitForTimeout(400);await p.screenshot({path:`${out}/${tag}${name}.png`,timeout:120000});
 await ctx.close();
}
await b.close();
