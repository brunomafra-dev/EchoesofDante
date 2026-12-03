import {chromium} from 'playwright';
import fs from 'fs';
// lookdev of the equipment tiers: per class, tiers 0..3, front / back / side; then one contact sheet
const out=process.argv[2],classes=(process.argv[3]??'warrior').split(','),sex=process.argv[4]??'male',tag=process.argv[5]??'';
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const SETS={0:[],1:'forest',2:'sirocco',3:'glacier'};
const VIEWS={front:[.9,1.3,-2.5],back:[-.6,1.3,2.5],side:[2.5,1.3,-.4]};
const shots=[];
for(const cls of classes){
 const p=await browser.newPage({viewport:{width:520,height:700}});p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 await p.goto(`http://localhost:5199/3d.html?provador=${cls}&sex=${sex}`,{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{document.getElementById('mclose')?.click();__d3.npcs(false);document.getElementById('ui').style.display='none';});
 for(const t of [0,1,2,3]){
  await p.evaluate(t=>{const g=__d3.gear();for(const s of ['helmet','armor','legs','boots','gloves','accessory'])g.unequip(s);
   if(t){const pre=['','forest','sirocco','glacier'][t];for(const it of [...g.bag])if(it.id.startsWith(pre)&&!it.id.endsWith('emitter'))g.equip(it.uid);}__d3.refreshGear();},t);
  for(const [v,c] of Object.entries(VIEWS)){
   await p.evaluate(c=>{__d3.cam(c[0],c[1],c[2],0,1.0,0);__d3.advance(.05);},c);await p.waitForTimeout(500);
   const f=`${out}/${tag}${cls}-${sex}-t${t}-${v}.png`;await p.screenshot({path:f});shots.push([cls,t,v,f]);
  }
  console.log(cls,t,JSON.stringify(await p.evaluate(()=>__d3.state.worn)));
 }
 await p.close();
}
// contact sheet: rows = class x view, columns = tiers
const rows=[];for(const cls of classes)for(const v of Object.keys(VIEWS))rows.push(`<tr><th>${cls}<br>${v}</th>${[0,1,2,3].map(t=>`<td><img src="${shots.find(s=>s[0]===cls&&s[1]===t&&s[2]===v)[3].split('/').pop()}"></td>`).join('')}</tr>`);
const html=`<html><body style="margin:0;background:#222;color:#ddd;font:14px sans-serif"><table><tr><th></th><th>sem</th><th>T1</th><th>T2</th><th>T3</th></tr>${rows.join('')}</table><style>img{width:260px;height:350px;object-fit:cover;display:block}td,th{padding:2px}</style></body></html>`;
fs.writeFileSync(`${out}/${tag}sheet.html`,html);
const sp=await browser.newPage({viewport:{width:1160,height:360*rows.length+40}});await sp.goto('file:///'+process.cwd().split(String.fromCharCode(92)).join('/')+'/'+out+'/'+tag+'sheet.html');await sp.waitForTimeout(500);
await sp.screenshot({path:`${out}/${tag}sheet-${classes.join('_')}-${sex}.png`,fullPage:true});
await browser.close();
