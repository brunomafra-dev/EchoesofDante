import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
await p.goto('http://localhost:5199/3d.html?auto=1&cls=astral&nome=Pocao',{waitUntil:'domcontentloaded',timeout:240000});
await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(800);
const st=()=>p.evaluate(()=>[Math.round(__d3.state.hp),__d3.state.hpMax,__d3.state.potions]);
const R=()=>p.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyR'}));});
console.log('start',await st());
await p.evaluate(()=>{__d3.hurt(60);});await p.evaluate(()=>__d3.advance(.5));console.log('hurt',await st());
await R();console.log('drink',await st());
await R();console.log('again at once (cooldown)',await st());
await p.evaluate(()=>{__d3.hurt(30);__d3.advance(8.5);});await R();console.log('after 8 s',await st());
// equipment resistance: forest-armor 3%
await p.evaluate(()=>{__d3.give('forest-armor');__d3.openGear();document.querySelector('#mbody [data-eq]').click();document.getElementById('mclose').click();__d3.advance(1);});
const a=await st();await p.evaluate(()=>{__d3.hurt(100);});const c=await st();console.log('armor',a,c,'took',a[0]-c[0]);
await b.close();
