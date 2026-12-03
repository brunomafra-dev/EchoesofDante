import {chromium} from 'playwright';
const base='http://localhost:5199';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
for(const [name,q] of [['before',''],['after','&look=arpg']]){
  const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(180000);
  p.on('pageerror',e=>console.log('pageerror',name,e.message));
  await p.goto(base+'/arrival-3d.html?inspect=1'+q);
  await p.locator('#start:enabled').waitFor();await p.locator('#name').fill('Aurora');await p.locator('#female').click();await p.locator('#start:enabled').waitFor();await p.locator('#start').click();
  await p.waitForTimeout(6000);
  await p.screenshot({path:`.local/looks/arpg-${name}.png`});console.log('shot',name);await p.close();
}
await browser.close();
