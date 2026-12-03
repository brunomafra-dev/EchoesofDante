import {chromium} from 'playwright';
// phone: hold Attack to keep attacking, quick double taps don't zoom, the other buttons still answer. Usage: node touch-hold.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
for(const cls of ['warrior','hunter']){
 const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});await ctx.addInitScript(()=>{localStorage.setItem('dante3d.help','1');window.__ev=[];for(const t of ['pointerdown','pointerup','pointercancel'])addEventListener(t,e=>window.__ev.push(t+':'+e.pointerId+':'+(e.target.id||e.target.tagName)),true);});
 const p=await ctx.newPage();p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
 const center=async sel=>{const r=await p.locator(sel).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
 await p.goto(`${U}?auto=1&livre&cls=${cls}&nome=Toque`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,26);});await p.waitForTimeout(1000);
 const spawn=()=>p.evaluate(()=>{const e=__d3.spawn(0,24.2,'iceCarapace');e.hp=e.hpMax=5000;return true;});
 const foeHp=()=>p.evaluate(()=>{const e=__d3.list().find(x=>x.kind==='iceCarapace'&&x.state!=='dead');return e?+e.hp.toFixed(1):null;});
 await spawn();await p.evaluate(()=>__d3.advance(.3));
 // one tap
 const a=await center('#t-atk');let h0=await foeHp();
 await touch('touchStart',[{x:a.x,y:a.y,id:1}]);await touch('touchEnd',[]);
 for(let i=0;i<30;i++){await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});}
 let h1=await foeHp();const tap=h0-h1;
 // hold for 3 s of game time
 await touch('touchStart',[{x:a.x,y:a.y,id:1}]);
 for(let i=0;i<30;i++){await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});}
 const h2=await foeHp();const held=h1-h2;
 await touch('touchEnd',[]);
 for(let i=0;i<5;i++)await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});
 const h3=await foeHp();for(let i=0;i<25;i++)await p.evaluate(()=>{__d3.safe();__d3.advance(.1);});const h4=await foeHp();
 ok(`${cls}: segurar Atacar continua atacando`,held>tap*2.5,`um toque tirou ${tap.toFixed(0)} · segurando 3 s tirou ${held.toFixed(0)}`);
 ok(`${cls}: soltar para os golpes`,h4===h3,`${h3} → ${h4}`);
 // quick double taps on Attack and on the empty HUD next to the orbs: no zoom
 for(const pt of [a,{x:300,y:360},{x:420,y:200}]){for(let k=0;k<2;k++){await touch('touchStart',[{x:pt.x,y:pt.y,id:2}]);await touch('touchEnd',[]);await p.waitForTimeout(60);}}
 await p.waitForTimeout(600);
 ok(`${cls}: toque duplo não dá zoom`,(await p.evaluate(()=>visualViewport.scale))===1,`escala ${await p.evaluate(()=>visualViewport.scale)}`);
 ok(`${cls}: nada selecionado na tela`,(await p.evaluate(()=>String(getSelection())))==='');
 // the other buttons, with the dummy gone (its blows stun the hero and block the skill)
 await p.evaluate(()=>{for(const e of __d3.list())if(e.state!=='dead')e.hit(99999,e.pos.clone().setX(99));__d3.safe();__d3.advance(2.5);__d3.safe();});
 const d=await center('#t-dash');await touch('touchStart',[{x:d.x,y:d.y,id:3}]);await touch('touchEnd',[]);await p.evaluate(()=>__d3.advance(.05));
 ok(`${cls}: Esquiva responde`,await p.evaluate(()=>document.getElementById('t-dash').classList.contains('cd')||__d3.state.anim==='Roll'),await p.evaluate(()=>__d3.state.anim));
 await p.evaluate(()=>{__d3.safe();__d3.advance(1.5);});
 const q=await center('#t-q');await touch('touchStart',[{x:q.x,y:q.y,id:4}]);await p.evaluate(()=>__d3.advance(.6));await touch('touchEnd',[]);await p.evaluate(()=>__d3.advance(.4));await p.waitForTimeout(500);
 ok(`${cls}: habilidade responde`,await p.evaluate(()=>document.getElementById('t-q').classList.contains('cd')),await p.evaluate(()=>__d3.state.anim+' · '+window.__ev.slice(-4).join(' ')+' · '+JSON.stringify({hp:__d3.hp(),mana:__d3.state.mana,dead:__d3.state.dead})));
 // a window still scrolls with the finger (journal)
 await p.evaluate(()=>document.getElementById('tracker').click());await p.waitForTimeout(400);
 const ta=await p.evaluate(()=>getComputedStyle(document.documentElement).touchAction+' / '+getComputedStyle(document.querySelector('#modal .box')).touchAction);
 ok(`${cls}: janelas ainda rolam com o dedo`,!/none/.test(ta.split(' / ')[1]),ta);
 await ctx.close();}
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
