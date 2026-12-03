import {chromium} from 'playwright';
const out=process.argv[2];
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errs=[];
async function open(q,ctx){const p=await ctx.newPage();p.on('pageerror',e=>{errs.push(e.message);console.log('pageerror',e.message);});
 await p.goto('http://localhost:5211/3d.html'+q,{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});return p;}
const S=p=>p.evaluate(()=>{const s=__d3.state;return{lv:s.level,xp:s.xp,hp:Math.round(s.hp),hpMax:s.hpMax,pot:s.potions,cr:s.credits,mat:s.materials,bag:s.bag,worn:s.worn,drops:s.drops};});
const adv=(p,t)=>p.evaluate(t=>__d3.advance(t),t);
const ctx=await browser.newContext({viewport:{width:1100,height:700}});
await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
// 1. old character with mission credits: the wallet starts with them and three potions
const p0=await open('',ctx);
await p0.evaluate(()=>{localStorage.setItem('dante3d.heroes',JSON.stringify({list:[{id:'hOld',name:'Veterana',look:{sex:'female',skin:2,hair:'ponytail',hairColor:1,brows:'b1',outfit:'expedition',cloth:0,helmet:false,weapon:'saber'},pet:'symbiont',created:1,played:1}],current:'hOld'}));
 localStorage.setItem('dante3d.missions.hOld',JSON.stringify({active:null,done:['recon','survival'],goals:['clearing','roots','water','biology'],credits:50,bosses:[]}));});
await p0.close();
const p=await open('',ctx);await p.waitForTimeout(800);
console.log('card',await p.evaluate(()=>document.querySelector('#s-list .card i')?.textContent));
await p.evaluate(()=>document.getElementById('s-play').click());await p.waitForTimeout(1500);await adv(p,.5);
console.log('enter',JSON.stringify(await S(p)));
await p.evaluate(()=>{__d3.npcs(false);});
// 2. kill one resident in camp: material + XP
await p.evaluate(()=>{__d3.tp(0,22);const e=__d3.spawn(0,25,'crawler');e.hit(99999,e.pos.clone().setZ(20));});
await adv(p,.3);console.log('after kill',JSON.stringify(await S(p)));
await p.waitForTimeout(300);await p.screenshot({path:`${out}/g1-drop.png`});
await adv(p,1.5);await p.evaluate(()=>{const s=__d3.state;});
for(let i=0;i<10;i++)await adv(p,.2);
console.log('after pickup',JSON.stringify(await S(p)));
// 3. eleven more kills: the twelfth leaves equipment, carried to the backpack on walk-over
for(let i=0;i<11;i++)await p.evaluate(i=>{const e=__d3.spawn(1.5,23+i*.01,'skitter');e.hit(99999,e.pos.clone().setZ(20));},i);
await adv(p,.4);await p.waitForTimeout(200);await p.screenshot({path:`${out}/g2-item-drop.png`});
for(let i=0;i<8;i++)await adv(p,.2);
console.log('drops',JSON.stringify(await p.evaluate(()=>__d3.dropAt())));
await p.evaluate(()=>{const d=__d3.dropAt().find(x=>x[2]);if(d)__d3.tp(d[0],d[1]);});for(let i=0;i<4;i++)await adv(p,.2);
console.log('after 12 kills',JSON.stringify(await S(p)));
// 4. level up through XP
await p.evaluate(()=>__d3.xp(120));await adv(p,.2);await p.waitForTimeout(300);await p.screenshot({path:`${out}/g3-levelup.png`});
console.log('level up',JSON.stringify(await S(p)));
// 5. equip from the sheet
await p.evaluate(()=>{__d3.give('forest-armor');__d3.give('sirocco-emitter');__d3.openGear();});await p.waitForTimeout(300);
await p.screenshot({path:`${out}/g4-sheet.png`});
await p.evaluate(()=>{document.querySelectorAll('#mbody [data-eq]').forEach((b,i)=>{if(i<9)b.click();});});
await p.evaluate(()=>{const b=document.querySelector('#mbody [data-eq]');b&&b.click();});
await p.evaluate(()=>{__d3.openGear();});await p.waitForTimeout(200);
await p.evaluate(()=>{for(let k=0;k<3;k++){const b=document.querySelector('#mbody [data-eq]');if(b)b.click();}});
console.log('equipped',JSON.stringify(await S(p)));
await p.screenshot({path:`${out}/g5-sheet-worn.png`});
// equipment damage bonus reaches the hits
console.log('dmg check',await p.evaluate(()=>{const e=__d3.spawn(0,40,'carapace');const h0=e.hp;e.hit(100,e.pos);return(h0-e.hp).toFixed(1);}));
await p.evaluate(()=>document.getElementById('mclose').click());
// 6. potion
await p.evaluate(()=>{__d3.tp(0,0);});await adv(p,.2);
const hpA=await p.evaluate(()=>{const g=__d3.gear();return __d3.state.hpMax;});
await p.evaluate(()=>{const e=__d3.spawn(0,60,'crawler');});
await p.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));});
console.log('potion at full',JSON.stringify(await S(p)),hpA);
// 7. base services: Ivo crafts, Lia sells potions, Nara keeps items
await p.evaluate(()=>{const g=__d3.gear();g.economy.credits=200;g.economy.materials=[12,9,0];g.save();__d3.refreshGear();__d3.talkTo('ivo');});
await p.waitForTimeout(300);await p.screenshot({path:`${out}/g6-talk-ivo.png`});
await p.evaluate(()=>document.querySelector('#mbody .svc').click());await p.waitForTimeout(300);
await p.screenshot({path:`${out}/g7-workshop.png`});
await p.evaluate(()=>document.querySelector('#mbody [data-craft="forest-helmet"]').click());
await p.evaluate(()=>document.querySelector('#mbody [data-sell]').click());
console.log('after craft+sell',JSON.stringify(await S(p)));
await p.evaluate(()=>__d3.openService('lia'));await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('#mbody [data-a="buy"]').click());
await p.screenshot({path:`${out}/g8-infirmary.png`});
await p.evaluate(()=>__d3.openService('nara'));await p.evaluate(()=>document.querySelector('#mbody [data-dep]')?.click());
await p.screenshot({path:`${out}/g9-vault.png`});
console.log('after lia+nara',JSON.stringify(await S(p)),await p.evaluate(()=>__d3.gear().economy.stash.length));
await p.evaluate(()=>document.getElementById('mclose').click());
// 8. Warden in the depths: guaranteed accessory and 120 XP once
await p.evaluate(()=>{__d3.goBiome('domain');});await p.waitForTimeout(2500);await adv(p,.5);
const before=await S(p);
await p.evaluate(()=>{__d3.tp(0,6);__d3.bossNow();});for(let i=0;i<4;i++)await adv(p,.5);
await p.evaluate(()=>{const w=__d3.list().find(e=>e.boss);w.hit(999999,w.pos);});await adv(p,.4);await p.waitForTimeout(200);
await p.screenshot({path:`${out}/g10-boss-loot.png`});
for(let i=0;i<5;i++)await adv(p,.2);console.log('boss drops',JSON.stringify(await p.evaluate(()=>__d3.dropAt())));await p.evaluate(()=>{const d=__d3.dropAt().find(x=>x[2]);if(d)__d3.tp(d[0],d[1]);});for(let i=0;i<10;i++)await adv(p,.2);
const after=await S(p);console.log('warden',JSON.stringify({xp:after.xp-before.xp,bagBefore:before.bag.length,bag:after.bag,mat:after.mat,drops:after.drops}));
// 9. reload keeps it all
const saved=await S(p);await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
await p.waitForTimeout(800);console.log('card after',await p.evaluate(()=>document.querySelector('#s-list .card i')?.textContent));
await p.evaluate(()=>document.getElementById('s-play').click());await p.waitForTimeout(1200);await adv(p,.3);
const re=await S(p);console.log('reload same',JSON.stringify({lv:re.lv===saved.lv,xp:re.xp===saved.xp,bag:JSON.stringify(re.bag)===JSON.stringify(saved.bag),worn:JSON.stringify(re.worn)===JSON.stringify(saved.worn),cr:re.cr===saved.cr,hpMax:re.hpMax===saved.hpMax}),JSON.stringify(re));
await p.screenshot({path:`${out}/g11-hud.png`});
await p.close();
// 10. phone
const m=await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true});await m.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
const pm=await open('?auto=1&cls=hunter&nome=Celular',m);await pm.waitForTimeout(1200);await pm.evaluate(()=>__d3.advance(.5));
await pm.screenshot({path:`${out}/g12-phone.png`});
await pm.evaluate(()=>{__d3.give('forest-emitter');__d3.openGear();});await pm.waitForTimeout(300);await pm.screenshot({path:`${out}/g13-phone-sheet.png`});
console.log('errors',errs.length);
await browser.close();
