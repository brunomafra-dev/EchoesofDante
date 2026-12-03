import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
for(const [dev,opt] of [['pc',{viewport:{width:1280,height:720}}],['cel',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const p=await (await b.newContext(opt)).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>{bad++;console.log('pageerror',e.message);});
 await p.goto('http://localhost:5211/3d.html?auto=1&livre&cls=astral&nome=T',{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(1000);
 await p.evaluate(()=>{__d3.hurt(60);__d3.advance(2);});const h0=await p.evaluate(()=>__d3.hp()),p0=await p.evaluate(()=>__d3.state.potions);
 const r=await p.locator('#potbtn').boundingBox();if(dev==='pc')await p.mouse.click(r.x+r.width/2,r.y+r.height/2);else await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
 await p.evaluate(()=>__d3.advance(3));const h1=await p.evaluate(()=>__d3.hp()),p1=await p.evaluate(()=>__d3.state.potions);
 ok(`${dev}: poção na borda da vida cura`,h1>h0&&p1===p0-1,`vida ${Math.round(h0)} → ${Math.round(h1)} · poções ${p0} → ${p1}`);
 const top=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('#potbtn')?'poção':document.elementFromPoint(x,y)?.className,[r.x+r.width/2,r.y+r.height/2]);ok(`${dev}: nada cobre a poção`,top==='poção',String(top));
 if(dev==='pc'){const el=await p.evaluate(()=>document.querySelector('[data-s="e"] .ic').style.color);await p.keyboard.press('e');await p.evaluate(()=>__d3.advance(.2));const el2=await p.evaluate(()=>document.querySelector('[data-s="e"] .ic').style.color);ok('pc: E troca o elemento no quadrado',el!==el2,`${el} → ${el2}`);}
 else{await p.evaluate(()=>{__d3.talkTo('nara');document.getElementById('mclose').click();__d3.advance(.3);});ok('cel: "Falar" aparece perto da Nara',await p.evaluate(()=>getComputedStyle(document.getElementById('t-act')).display!=='none'));
  await p.evaluate(()=>{__d3.tp(0,30);__d3.advance(.3);});ok('cel: e some longe dela',await p.evaluate(()=>getComputedStyle(document.getElementById('t-act')).display==='none'));
  const e0=await p.evaluate(()=>document.querySelector('#t-e span').textContent);const er=await p.locator('#t-e').boundingBox();await p.touchscreen.tap(er.x+er.width/2,er.y+er.height/2);await p.evaluate(()=>__d3.advance(.2));const e1=await p.evaluate(()=>document.querySelector('#t-e span').textContent);ok('cel: botão do elemento troca e mostra o nome',e0!==e1,`${e0} → ${e1}`);}
 await p.context().close();}
console.log('FIM · falhas',bad);await b.close();
