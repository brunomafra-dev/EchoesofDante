import {chromium} from 'playwright';
const out=process.argv[2];
const browser=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await browser.newPage({viewport:{width:1000,height:640}});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
await p.goto('http://localhost:5199/3d.html?auto=1&cls=warrior&nome=Ordem',{waitUntil:'domcontentloaded',timeout:240000});
await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});
const st=()=>p.evaluate(()=>({b:__d3.state.biome,reach:__d3.state.reachable,biomes:document.getElementById('biomes').textContent}));
console.log('start',JSON.stringify(await st()));
// walk to the domain north portal: sealed until the Warden falls, and it must lead to the Sirocco
await p.evaluate(()=>{__d3.goBiome('domain');});await p.waitForTimeout(2500);
await p.evaluate(()=>{__d3.tp(0,-31);});await p.evaluate(()=>__d3.advance(.5));
console.log('domain north sealed',JSON.stringify(await p.evaluate(()=>document.getElementById('portalhint').textContent)));
await p.evaluate(()=>{__d3.beat('warden');__d3.tp(0,0);});await p.evaluate(()=>__d3.advance(.3));
await p.evaluate(()=>{__d3.tp(0,-31);});await p.evaluate(()=>__d3.advance(.5));
console.log('domain north open',JSON.stringify(await p.evaluate(()=>document.getElementById('portalhint').textContent)),JSON.stringify(await st()));
for(const k of ['soterrado','vesper','titan']){await p.evaluate(k=>__d3.beat(k),k);console.log('after',k,JSON.stringify((await st()).reach));}
await p.evaluate(()=>{__d3.goBiome('caldera');});await p.waitForTimeout(2500);
await p.evaluate(()=>{__d3.tp(0,-31);});await p.evaluate(()=>__d3.advance(.5));
console.log('caldera north',JSON.stringify(await p.evaluate(()=>document.getElementById('portalhint').textContent)));
// mission chain: after 'beyond' the next offer is the dunes; after 'forges' it is the water
console.log('chain',JSON.stringify(await p.evaluate(()=>{const j=__d3.journal();j.active=null;const r={};for(const d of [['recon','survival','signal','beyond'],['dunes','frost','forges']]){for(const x of d)j.done.add(x);r[d.at(-1)]=['dunes','source','frost','caravan'].map(id=>id+':'+j.status(id)+':'+j.offerFor(['dunes','forges'].includes(id)?'ivo':'lia')?.id);}j.done.clear();j.save();return r;})));
await p.screenshot({path:`${out}/order-caldera.png`});
await browser.close();
