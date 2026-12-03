import {chromium} from 'playwright';
const out=process.argv[2],only=process.argv[3];
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const SETS={
 none:[],
 t1:['forest-helmet','forest-armor','forest-legs','forest-boots','forest-gloves','forest-focus'],
 t2:['sirocco-helmet','sirocco-armor','sirocco-legs','sirocco-boots','sirocco-gloves','sirocco-focus'],
 t3:['glacier-helmet','glacier-armor','glacier-legs','glacier-boots','glacier-gloves','glacier-focus'],
 mix:['glacier-armor','forest-boots'],
};
const classes=only?[only]:['warrior','hunter','astral','xenobinder'];
for(const cls of classes){
 const p=await browser.newPage({viewport:{width:900,height:900}});p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 await p.goto(`http://localhost:5199/3d.html?auto=1&cls=${cls}&nome=Armadura`,{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1000);
 await p.evaluate(()=>{__d3.npcs(false);document.getElementById('ui').style.display='none';});
 for(const [name,ids] of Object.entries(SETS)){
  const t0=Date.now();
  await p.evaluate(ids=>{const g=__d3.gear();for(const s of ['helmet','armor','legs','boots','gloves','accessory'])g.unequip(s);
   for(const id of ids){g.take(id);const it=g.bag.find(i=>i.id===id);g.equip(it.uid);}__d3.refreshGear();},ids);
  await p.evaluate(()=>{__d3.cam(.9,1.35,-2.6,0,1.0,0);__d3.advance(.05);});if(process.argv[4])await p.evaluate(()=>{__d3.cam(.25,1.4,-1.1,0,1.25,0);__d3.advance(.05);});await p.waitForTimeout(700);
  await p.screenshot({path:`${out}/${cls}-${name}.png`});
  console.log(cls,name,Date.now()-t0,'ms',JSON.stringify(await p.evaluate(()=>__d3.state.worn)));
 }
 await p.evaluate(()=>{__d3.cam(.9,1.35,2.6,0,1.0,0);__d3.advance(.05);});await p.waitForTimeout(500);await p.screenshot({path:`${out}/${cls}-mix-back.png`});
 await p.close();
}
await browser.close();
