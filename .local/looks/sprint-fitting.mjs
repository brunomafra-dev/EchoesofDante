import {chromium} from 'playwright';
const out=process.argv[2];
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:1100,height:720}});
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));
const ready=()=>p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
// a real character already saved on this browser
await p.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dante3d.heroes',JSON.stringify({list:[{id:'hReal',name:'Real',look:{sex:'male',skin:1,hair:'short02',hairColor:1,brows:'eyebrow005',outfit:'basic',cloth:0,weapon:'saber',helmet:false},pet:'symbiont',created:1,played:1}],current:'hReal'}));
 localStorage.setItem('dante3d.missions.hReal',JSON.stringify({active:null,done:['recon'],goals:['clearing','roots'],credits:20,bosses:[]}));
 localStorage.setItem('dante3d.gear.hReal',JSON.stringify({xp:77,economy:{credits:31,materials:[2,0,0],potions:1},equipment:{schema:2,owned:[],slots:{},items:[],equipped:{}},lootKills:3,bosses:[]}));});
const snap=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('dante3d.')&&k!=='dante3d.help').sort().map(k=>[k,localStorage.getItem(k)])));
const before=await snap();
for(const cls of ['warrior','xenobinder']){
 await p.goto(`http://localhost:5199/3d.html?provador=${cls}`,{waitUntil:'domcontentloaded',timeout:240000});await ready();await p.waitForTimeout(1500);await p.evaluate(()=>__d3.advance(.8));await p.waitForTimeout(400);
 await p.screenshot({path:`${out}/f-${cls}-0-sheet.png`});
 console.log(cls,'bag',await p.evaluate(()=>__d3.state.bag.length),'mode',await p.evaluate(()=>__d3.state.mode));
 for(const t of [1,2]){
  await p.evaluate(t=>{__d3.openGear();document.querySelector(`#mbody [data-set="${t}"]`).click();},t);
  await p.evaluate(()=>{__d3.npcs(false);__d3.advance(.2);});await p.waitForTimeout(600);
  await p.screenshot({path:`${out}/f-${cls}-set${t}.png`});
  console.log(cls,'set',t,JSON.stringify(await p.evaluate(()=>[__d3.state.worn,__d3.state.hpMax])));
 }
}
const after=await snap();
console.log('real saves untouched',JSON.stringify(before)===JSON.stringify(after),Object.keys(after));
await b.close();
