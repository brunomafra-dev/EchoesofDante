import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage();p.setDefaultTimeout(60000);
const out=[];
for(const [name,url,probe] of [['biblioteca','https://echosofdante.vercel.app/test-library.html','ARPG'],['3d','https://echosofdante.vercel.app/arrival-3d.html?look=arpg&inspect=1','#start'],['home','https://echosofdante.vercel.app/','canvas']]){
  try{
    const r=await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForTimeout(6000);
    const status=r.status();
    const title=await p.title();
    const html=await p.content();
    out.push(`${name}: http ${status} | title "${title}" | probe ${probe} ${probe.startsWith('#')||probe==='canvas'?(await p.locator(probe).count()>0?'found':'missing'):(html.includes(probe)?'found':'missing')}`);
  }catch(e){out.push(`${name}: ERROR ${e.message.slice(0,120)}`);}
}
console.log(out.join('\n'));
await b.close();
