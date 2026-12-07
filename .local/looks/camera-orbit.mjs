import {chromium} from 'playwright';
// Orbit camera (WoW-like): default view equals the old one, right click casts, right drag turns and tilts without casting,
// wheel zooms within limits, W walks away from the camera, Home resets, the choice survives a reload, and on a phone
// a two-finger pinch zooms and a two-finger drag turns while one finger still walks. Shots at a few angles.
// Usage: node camera-orbit.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const b=await chromium.launch({channel:'chrome',args:gpu});let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const near=(a,b2,t=.02)=>Math.abs(a-b2)<t;
{
 const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
 p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&cls=hunter&nome=Camera&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.safe();__d3.npcs(false);for(const e of __d3.list())e.hp=0;__d3.tp(-18,8);});await p.waitForTimeout(4000);
 let o=await p.evaluate(()=>__d3.orbit());
 ok('câmera padrão igual à antiga (10,5 m acima, 8,6 m ao sul)',near(o.cam[0]-o.hero[0],0,.05)&&near(o.cam[1]-o.hero[1],10.5,.05)&&near(o.cam[2]-o.hero[2],8.6,.05),JSON.stringify(o.cam.map((v,i)=>+(v-o.hero[i]).toFixed(2))));
 await p.screenshot({path:`${out}/cam-padrao.png`});
 // right click without moving: the skill goes off
 await p.mouse.move(800,300);await p.evaluate(()=>__d3.safe());const r0=await p.evaluate(()=>__d3.orbit().skillReady);
 await p.mouse.down({button:'right'});await p.waitForTimeout(80);await p.mouse.up({button:'right'});await p.waitForTimeout(150);
 const r1=await p.evaluate(()=>__d3.orbit().skillReady);ok('clique direito solta a habilidade',r1>r0+.5,`recarga ${r0.toFixed(2)} → ${r1.toFixed(2)}`);
 await p.waitForTimeout(9000);await p.evaluate(()=>__d3.safe());
 // right drag: the camera turns and tilts, no skill
 const y0=await p.evaluate(()=>__d3.orbit());
 await p.mouse.move(640,360);await p.mouse.down({button:'right'});for(let i=1;i<=12;i++)await p.mouse.move(640-i*20,360+i*6);await p.mouse.up({button:'right'});await p.waitForTimeout(200);
 const y1=await p.evaluate(()=>__d3.orbit());
 ok('arrastar com o direito gira a câmera',y1.yaw-y0.yaw>1,`giro ${y0.yaw.toFixed(2)} → ${y1.yaw.toFixed(2)}`);
 ok('e inclina',y1.pitch>y0.pitch+.1,`inclinação ${y0.pitch.toFixed(2)} → ${y1.pitch.toFixed(2)}`);
 ok('e não solta a habilidade',y1.skillReady<=y0.skillReady+.01,`recarga ${y0.skillReady.toFixed(2)} → ${y1.skillReady.toFixed(2)}`);
 await p.screenshot({path:`${out}/cam-girada.png`});
 // W walks away from the camera: with the camera east of the hero (yaw 90°), W goes west
 await p.evaluate(()=>{__d3.orbit(Math.PI/2,undefined,undefined);__d3.tp(-18,8);});await p.waitForTimeout(300);
 const h0=await p.evaluate(()=>__d3.orbit().hero);await p.keyboard.down('KeyW');await p.waitForTimeout(700);await p.keyboard.up('KeyW');
 const h1=await p.evaluate(()=>__d3.orbit().hero);ok('W anda para frente na tela (câmera a leste: anda para oeste)',h1[0]-h0[0]<-1.5&&Math.abs(h1[2]-h0[2])<.8,`dx ${(h1[0]-h0[0]).toFixed(2)} dz ${(h1[2]-h0[2]).toFixed(2)}`);
 // wheel: closer, then far, both clamped
 await p.mouse.move(640,360);for(let i=0;i<20;i++)await p.mouse.wheel(0,-200);await p.waitForTimeout(150);const zc=await p.evaluate(()=>__d3.orbit().zoom);
 await p.evaluate(()=>__d3.orbit(undefined,.45,undefined));await p.waitForTimeout(800);await p.screenshot({path:`${out}/cam-perto-baixa.png`});
 for(let i=0;i<30;i++)await p.mouse.wheel(0,200);await p.waitForTimeout(150);const zf=await p.evaluate(()=>__d3.orbit().zoom);
 ok('roda aproxima e afasta dentro dos limites',near(zc,.35)&&near(zf,1.5),`perto ${zc.toFixed(2)} longe ${zf.toFixed(2)}`);
 await p.evaluate(()=>__d3.orbit(undefined,1.2,undefined));await p.waitForTimeout(800);await p.screenshot({path:`${out}/cam-longe-alta.png`});
 // the choice is kept on reload
 await p.evaluate(()=>__d3.orbit(2,.9,.8));await p.mouse.wheel(0,1);await p.waitForTimeout(700);
 await p.reload();await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 const kept=await p.evaluate(()=>__d3.orbit());ok('a câmera escolhida volta depois de recarregar',near(kept.yaw,2,.05)&&near(kept.pitch,.9,.05)&&near(kept.zoom,.8,.05),JSON.stringify({y:kept.yaw,p:kept.pitch,z:kept.zoom}));
 await p.keyboard.press('Home');const rs=await p.evaluate(()=>__d3.orbit());ok('Home volta à câmera padrão',near(rs.yaw,0)&&near(rs.pitch,Math.atan2(10.5,8.6))&&near(rs.zoom,1));
 await ctx.close();
}
{
 const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});const p=await ctx.newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
 p.on('pageerror',e=>{errs++;console.log('cel pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&cls=hunter&nome=CameraCel&estilo=pintado`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.safe();for(const e of __d3.list())e.hp=0;__d3.tp(-18,8);});await p.waitForTimeout(3000);
 const cdp=await ctx.newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))});
 const z0=await p.evaluate(()=>__d3.orbit());
 // pinch out (fingers apart) = closer
 await T('touchStart',[[400,200],[480,200]]);for(let i=1;i<=8;i++)await T('touchMove',[[400-i*12,200],[480+i*12,200]]);await T('touchEnd',[]);await p.waitForTimeout(150);
 const z1=await p.evaluate(()=>__d3.orbit());ok('cel: pinça aproxima',z1.zoom<z0.zoom-.15,`zoom ${z0.zoom.toFixed(2)} → ${z1.zoom.toFixed(2)}`);
 // two fingers dragged sideways = turn
 await T('touchStart',[[400,200],[470,200]]);for(let i=1;i<=8;i++)await T('touchMove',[[400-i*15,200],[470-i*15,200]]);await T('touchEnd',[]);await p.waitForTimeout(150);
 const z2=await p.evaluate(()=>__d3.orbit());ok('cel: arrastar com dois dedos gira',z2.yaw-z1.yaw>.6,`giro ${z1.yaw.toFixed(2)} → ${z2.yaw.toFixed(2)}`);
 // one finger on the left still walks (relative to the turned camera)
 const h0=await p.evaluate(()=>__d3.orbit().hero);await T('touchStart',[[150,250]]);for(let i=1;i<=6;i++)await T('touchMove',[[150,250-i*10]]);await p.waitForTimeout(700);await T('touchEnd',[]);
 const h1=await p.evaluate(()=>__d3.orbit().hero);ok('cel: um dedo ainda anda',Math.hypot(h1[0]-h0[0],h1[2]-h0[2])>1.2,`andou ${Math.hypot(h1[0]-h0[0],h1[2]-h0[2]).toFixed(2)} m`);
 await p.screenshot({path:`${out}/cam-cel.png`});
 await ctx.close();
}
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
