import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('wshots',{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const w of ['saber','carbine','gauntlet','conductor']){
  const p=await browser.newPage({viewport:{width:800,height:520}});p.setDefaultTimeout(240000);
  p.on('pageerror',e=>console.log('pageerror',w,e.message));
  await p.addInitScript(m=>{window.MODEL=m},`/.local/looks/weapons/${w}.glb`);
  await p.goto('http://localhost:5199/.local/looks/weapons.html');await p.waitForFunction(()=>window.ready);
  for(const [name,yaw,pitch] of [['a',-1.2,.25],['b',-2.2,.5]]){
    const u=await p.evaluate(([y,pi])=>window.shot(y,pi),[yaw,pitch]);writeFileSync(`wshots/${w}-${name}.png`,Buffer.from(u.split(',')[1],'base64'));
  }
  console.log('done',w);await p.close();
}
await browser.close();
