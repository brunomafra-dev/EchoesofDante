import {chromium} from 'playwright';
const out=process.argv[2];
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await browser.newPage({viewport:{width:1200,height:700}});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.addInitScript(()=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.setItem('dante3d.help','1');localStorage.setItem('dante3d.look',JSON.stringify({sex:'female',skin:3,hair:'long01',hairColor:2,brows:'eyebrow001',outfit:'reinforced',cloth:0,weapon:'gauntlet',helmet:false}));localStorage.setItem('dante3d.missions',JSON.stringify({active:'forges',done:['recon','survival','signal'],goals:['clearing','roots','water','biology','echo1','echo2','echo3','passage'],credits:90}));});
const ready=()=>p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
await p.goto('http://localhost:5199/3d.html',{waitUntil:'domcontentloaded',timeout:240000});await ready();await p.waitForTimeout(1500);
// new Domador next to the migrated character
await p.click('#s-new');await p.waitForTimeout(1500);await p.fill('#o-name','  Lia   da   Geada  ');
await p.click('#o-class button:nth-child(4)');await p.waitForTimeout(2000);await p.click('#o-pet button:nth-child(2)');await p.waitForTimeout(1500);
await p.evaluate(()=>document.getElementById('creator').scrollTop=0);await p.waitForTimeout(300);await p.screenshot({path:`${out}/f1-new-creator.png`});
await p.click('#go');await p.waitForTimeout(2000);
console.log('entered',JSON.stringify(await p.evaluate(()=>({n:__d3.state.name,pet:__d3.state.pet,roster:__d3.state.roster,journal:[...__d3.journal().done]}))));
// options -> character list
await p.click('#optbtn');await p.click('#o-creator');await p.waitForTimeout(2500);await p.screenshot({path:`${out}/f2-select-two.png`});
await p.click('#s-list .card:nth-child(1)');await p.waitForTimeout(2500);
await p.click('#s-play');await p.waitForTimeout(1500);
console.log('migrated play',JSON.stringify(await p.evaluate(()=>({n:__d3.state.name,pet:__d3.state.pet,cls:__d3.state.look.weapon,active:__d3.journal().active,tracker:document.getElementById('tracker').textContent}))));
await p.screenshot({path:`${out}/f3-migrated-play.png`});
// edit appearance keeps class, renames
await p.click('#optbtn');await p.click('#o-creator');await p.waitForTimeout(1500);await p.click('#s-edit');await p.waitForTimeout(800);
console.log('edit',JSON.stringify(await p.evaluate(()=>({name:document.getElementById('o-name').value,cls:document.getElementById('o-class').textContent,title:document.getElementById('c-title').textContent}))));
await p.fill('#o-name','Explora');await p.click('#back');await p.waitForTimeout(800);
console.log('back',JSON.stringify(await p.evaluate(()=>__d3.state.roster)));
await p.reload({waitUntil:'domcontentloaded'});await ready();await p.waitForTimeout(1500);
console.log('after reload',JSON.stringify(await p.evaluate(()=>({roster:__d3.state.roster,body:document.body.className}))));
await browser.close();
