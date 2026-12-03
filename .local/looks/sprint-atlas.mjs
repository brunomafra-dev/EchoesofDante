import {chromium} from 'playwright';
const out=process.argv[2];
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
for(const [w,h,tag] of [[1100,700,'pc'],[844,390,'land']]){
 const ctx=await b.newContext({viewport:{width:w,height:h},...(tag==='land'?{isMobile:true,hasTouch:true}:{})});
 await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.goto('http://localhost:5199/3d.html?auto=1&cls=hunter&nome=Atlas',{waitUntil:'domcontentloaded',timeout:240000});
 await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(1200);
 // a journey half done: warden beaten, a story mission and an expedition active
 await p.evaluate(()=>{const j=__d3.journal();j.done.add('recon');j.done.add('survival');j.done.add('signal');j.done.add('beyond');j.goals.add('warden');j.bosses.add('warden');j.active='dunes';j.side='exp-cavern';j.save();});
 await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'})));await p.waitForTimeout(800);
 await p.screenshot({path:`${out}/a-${tag}-atlas.png`,timeout:120000});
 console.log(tag,'nodes',await p.evaluate(()=>[...document.querySelectorAll('.atlas .node')].map(n=>n.textContent).join(' | ')));
 // travel by the atlas
 await p.evaluate(()=>document.querySelector('.atlas .node[data-b="domain"]').click());await p.waitForTimeout(2500);await p.evaluate(()=>__d3.advance(.3));
 console.log(tag,'biome after travel',await p.evaluate(()=>__d3.state.biome??document.querySelector('#biomes .on')?.textContent));
 if(tag==='pc'){
  await p.evaluate(()=>{document.getElementById('optbtn').click();});await p.waitForTimeout(200);
  await p.evaluate(()=>document.getElementById('o-prologue').click());await p.waitForTimeout(4000);
  await p.screenshot({path:`${out}/a-prologue.png`,timeout:120000});
  console.log('video',await p.evaluate(()=>{const v=document.querySelector('#prologue video');return v?{t:v.currentTime.toFixed(1),paused:v.paused,src:v.currentSrc.split('/').pop()}:null;}));
  await p.evaluate(()=>document.querySelector('#prologue .skip').click());await p.waitForTimeout(800);
  console.log('after skip',await p.evaluate(()=>!!document.getElementById('prologue')));
 }
 await ctx.close();
}
await b.close();
