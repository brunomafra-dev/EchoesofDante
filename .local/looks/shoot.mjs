import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
const base='http://localhost:5199';mkdirSync('shots',{recursive:true});
const jobs=JSON.parse(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const j of jobs){
  const page=await browser.newPage({viewport:{width:600,height:600}});
  page.on('pageerror',e=>console.log('pageerror',j.id,e.message));
  await page.addInitScript(([m,c])=>{window.MODEL=m;window.CFG=c},[j.model,j.cfg]);
  await page.goto(base+'/.local/looks/lookdev.html');
  await page.waitForFunction(()=>window.ready,null,{timeout:180000});
  for(const f of j.frames){
    const url=await page.evaluate(([d,a,t,z])=>window.renderFrame(d,a,t,z),[f.dir,f.anim,f.t,f.zoom||'body']);
    writeFileSync(`shots/${j.id}-${f.name}.png`,Buffer.from(url.split(',')[1],'base64'));
  }
  console.log('done',j.id);await page.close();
}
await browser.close();
