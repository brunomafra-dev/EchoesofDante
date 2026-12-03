import {chromium} from 'playwright';
const out=process.argv[2];
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:1100,height:700}});
await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('pageerror',e.message);});
const ready=()=>p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
await p.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});
await p.evaluate(()=>{localStorage.setItem('dante3d.heroes',JSON.stringify({list:[{id:'hExp',name:'Exploradora',look:{sex:'female',skin:2,hair:'ponytail',hairColor:1,brows:'eyebrow005',outfit:'basic',cloth:0,weapon:'saber'},pet:'symbiont',created:1,played:1}],current:'hExp'}));
 localStorage.setItem('dante3d.missions.hExp',JSON.stringify({active:'survival',done:['recon'],goals:['clearing','roots'],credits:20,bosses:[]}));});
await p.reload({waitUntil:'domcontentloaded'});await ready();await p.waitForTimeout(800);
await p.evaluate(()=>document.getElementById('s-play').click());await p.waitForTimeout(1500);await p.evaluate(()=>__d3.advance(.5));
const adv=t=>p.evaluate(t=>__d3.advance(t),t);
// Lia: story mission in progress and the expedition offer
await p.evaluate(()=>__d3.talkTo('lia'));await p.waitForTimeout(400);await p.screenshot({path:`${out}/e1-lia-topics.png`});
console.log('topics',await p.evaluate(()=>[...document.querySelectorAll('#mbody [data-topic]')].map(b=>b.textContent)));
await p.evaluate(()=>document.querySelector('#mbody [data-topic="exp-forest"]').click());await p.waitForTimeout(200);
await p.screenshot({path:`${out}/e2-lia-expedition.png`});
await p.evaluate(()=>document.querySelector('#mbody [data-do="accept"]').click());await adv(.3);
const j=await p.evaluate(()=>{const j=__d3.journal();return{active:j.active,side:j.side,open:j.open().map(g=>[g.id,Math.round(g.x),Math.round(g.z)])};});console.log('journal',JSON.stringify(j));
await p.waitForTimeout(300);await p.screenshot({path:`${out}/e3-tracker.png`});
// first find: walk close, guards wake
const g=j.open.find(x=>x[0].startsWith('exp-forest'));
const before=await p.evaluate(()=>__d3.list().length);
await p.evaluate(g=>{__d3.tp(g[1]+6,g[2]+6);},g);for(let i=0;i<3;i++)await adv(.2);
console.log('guards',before,'->',await p.evaluate(()=>__d3.list().length));
await p.screenshot({path:`${out}/e4-guards.png`});
await p.evaluate(()=>{for(const e of __d3.list())e.hit(99999,e.pos);});for(let i=0;i<6;i++)await adv(.2);
// scan
await p.evaluate(g=>{__d3.tp(g[1]+1.2,g[2]);},g);await adv(.2);
await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'})));for(let i=0;i<10;i++)await adv(.2);
await p.waitForTimeout(500);await p.screenshot({path:`${out}/e5-record.png`});
console.log('record shown',await p.evaluate(()=>document.getElementById('record').classList.contains('on')),await p.evaluate(()=>document.getElementById('record').textContent.slice(0,90)));
// the other two finds
for(const id of ['exp-forest-2','exp-forest-3'])await p.evaluate(id=>{const j=__d3.journal();const g=j.open().find(x=>x.id===id);__d3.tp(g.x+1.2,g.z);},id),await adv(.2),await p.evaluate(()=>{for(const e of __d3.list())e.hit(99999,e.pos);}),await adv(.4),await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))),await (async()=>{for(let i=0;i<10;i++)await adv(.2);})();
console.log('side status',await p.evaluate(()=>{const j=__d3.journal();return j.status('exp-forest');}));
// back to Lia
const bag0=await p.evaluate(()=>__d3.state.bag.length),cr0=await p.evaluate(()=>__d3.state.credits);
await p.evaluate(()=>{__d3.tp(0,0);});await adv(.3);await p.evaluate(()=>__d3.talkTo('lia'));await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#mbody [data-topic="exp-forest"]')?.click());
await p.evaluate(()=>document.querySelector('#mbody [data-do="deliver"]').click());await p.waitForTimeout(300);
await p.screenshot({path:`${out}/e6-report.png`});
console.log('reward',bag0,'->',await p.evaluate(()=>__d3.state.bag),cr0,'->',await p.evaluate(()=>__d3.state.credits));
await p.evaluate(()=>document.getElementById('mclose').click());
await p.evaluate(()=>document.getElementById('tracker').click());await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('#mbody [data-tab="records"]').click());await p.waitForTimeout(200);
await p.screenshot({path:`${out}/e7-records.png`});
// reload keeps it
await p.reload({waitUntil:'domcontentloaded'});await ready();
console.log('saved',await p.evaluate(()=>localStorage.getItem('dante3d.missions.hExp')));
console.log('errors',errs.length);
await b.close();
