import {chromium} from 'playwright';
// warrior Q goes off at once at full strength, even while creatures are hitting him. Usage: node warrior-q.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
for(const [how,opt] of [['tecla Q',{viewport:{width:1100,height:640}}],['botão direito',{viewport:{width:1100,height:640}}],['toque',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const ctx=await b.newContext(opt);await ctx.addInitScript(()=>localStorage.setItem('dante3d.help','1'));const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&livre&cls=warrior&nome=Q`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,26);for(const [x,z] of [[0,24.6],[1.3,26.4],[-1.3,26.4]]){const e=__d3.spawn(x,z,'iceCarapace');e.hp=e.hpMax=5000;}});
 // let them come at him and land blows first
 let hits=0;for(let i=0;i<40&&hits<2;i++){const h0=await p.evaluate(()=>__d3.hp());await p.evaluate(()=>__d3.advance(.1));if((await p.evaluate(()=>__d3.hp()))<h0)hits++;}
 const foes=()=>p.evaluate(()=>__d3.list().filter(e=>e.kind==='iceCarapace').map(e=>e.hp));const f0=await foes();
 if(how==='tecla Q'){await p.evaluate(()=>{__d3.aim(0,24);});await p.keyboard.down('KeyQ');}
 // right button: a click casts (released without dragging; a drag turns the camera)
 else if(how==='botão direito'){await p.mouse.move(550,250);await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});}
 else{const r=await p.locator('#t-q').boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
 const anim=await p.evaluate(()=>{__d3.advance(.05);return __d3.state.anim;});const cdNow=await p.waitForFunction(()=>document.querySelector('[data-s="q"]').classList.contains('cd')||document.getElementById('t-q').classList.contains('cd'),null,{timeout:8000}).then(()=>true,()=>false);const seen=new Set();const h0=await p.evaluate(()=>__d3.hp());
 for(let i=0;i<6;i++)seen.add(await p.evaluate(()=>{__d3.advance(.1);__d3.advance(0);return __d3.state.anim;}));const h1=await p.evaluate(()=>__d3.hp());
 ok(`${how}: gira até o fim sem tropeçar`,[...seen].every(a=>a==='Sword_Attack'),[...seen].join(',')+` · vida ${Math.round(h0)} → ${Math.round(h1)}`);
 for(let i=0;i<4;i++)await p.evaluate(()=>__d3.advance(.1));
 if(how==='tecla Q')await p.keyboard.up('KeyQ');
 const f1=await foes();const dealt=f0.map((h,i)=>h-f1[i]);
 ok(`${how}: sai na hora, mesmo apanhando (${hits} golpes levados antes)`,anim==='Sword_Attack',anim);
 ok(`${how}: acerta os três em volta com força máxima`,dealt.every(d=>d>=40),JSON.stringify(dealt.map(d=>Math.round(d))));
 ok(`${how}: entra em recarga`,cdNow);
 await ctx.close();}
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
