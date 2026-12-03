import {chromium} from 'playwright';
const out=process.argv[2];const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [cls,sex] of [['warrior','male'],['astral','female']]){
 const p=await (await b.newContext({viewport:{width:900,height:600}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
 await p.goto(`http://localhost:5211/3d.html?auto=1&livre&cls=${cls}&sex=${sex}&outfit=fleet&nome=Pes`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);__d3.zoom?.(.55);});await p.waitForTimeout(1200);
 await p.keyboard.down('KeyD');await p.waitForTimeout(2500);await p.screenshot({path:`${out}/anda-${cls}.png`});await p.keyboard.up('KeyD');
 console.log(cls,await p.evaluate(()=>__d3.state.anim));await p.context().close();}
await b.close();
