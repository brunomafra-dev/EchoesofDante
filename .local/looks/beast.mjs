import {chromium} from 'playwright';
// the tamer's beast draws the creatures and has its own life: it falls and comes back. Usage: node beast.mjs <outdir> [base]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
const open=async q=>{const p=await (await b.newContext({viewport:{width:1000,height:600}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(U+q,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});return p;};
const step=(p,n,heal=false)=>p.evaluate(([n,heal])=>{for(let i=0;i<n;i++){if(heal)__d3.safe();__d3.advance(.1);}},[n,heal]);
for(const fera of ['symbiont','bulwark','frostling']){
 const p=await open(`?auto=1&livre&cls=xenobinder&fera=${fera}&nome=Fera`);
 await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);});await step(p,10);
 const max=await p.evaluate(()=>({hp:__d3.pet().hp,max:__d3.pet().hpMax}));
 ok(`${fera}: vida própria cheia ao entrar`,max.hp===max.max&&max.max>0,JSON.stringify(max));
 // a creature a few metres ahead; the beast goes in, the tamer stays back
 await p.evaluate(()=>{const e=__d3.spawn(0,23,'iceCarapace');e.hp=e.hpMax=4000;window.__foe=e;__d3.pet().g.position.set(0,0,28);});
 const hero0=await p.evaluate(()=>__d3.hp()),pet0=await p.evaluate(()=>__d3.pet().hp);let onPet=0,onHero=0,samples=0;
 for(let i=0;i<70;i++){await p.evaluate(()=>{__d3.tp(0,30);__d3.advance(.1);});const r=await p.evaluate(()=>{const e=window.__foe,pp=__d3.pet().g.position,h=__d3.state.pos;if(!__d3.pet().up)return null;const dp=Math.hypot(e.aim.x-pp.x,e.aim.z-pp.z),dh=Math.hypot(e.aim.x-h[0],e.aim.z-h[2]);return dp<dh?'pet':'hero';});if(r==='pet')onPet++;if(r==='hero')onHero++;if(r)samples++;}
 const hero1=await p.evaluate(()=>__d3.hp()),pet1=await p.evaluate(()=>__d3.pet().hp);
 ok(`${fera}: o bicho vai na fera, não no domador`,onPet>onHero*3,`mirando a fera ${onPet} · o domador ${onHero} de ${samples}`);
 ok(`${fera}: quem apanha é a fera`,pet0-pet1>hero0-hero1,`fera ${Math.round(pet0)} → ${Math.round(pet1)} · domador ${Math.round(hero0)} → ${Math.round(hero1)}`);
 if(fera==='symbiont'){await p.evaluate(()=>{__d3.cam(0,9,38,0,0,26);});await p.waitForTimeout(900);await p.screenshot({path:`${out}/fera-apanhando.png`});await p.evaluate(()=>__d3.cam());}
 // it falls
 await p.evaluate(()=>__d3.petHurt(99999));await step(p,2);
 const down=await p.evaluate(()=>({up:__d3.pet().up,vis:__d3.pet().g.visible,toast:document.getElementById('toast').textContent}));
 ok(`${fera}: cai em 0 de vida, some e avisa`,!down.up&&!down.vis&&/caiu/.test(down.toast),JSON.stringify(down));
 const m0=await p.evaluate(()=>__d3.state.mana);await p.evaluate(()=>{__d3.aim(0,24);__d3.skill(.1);__d3.advance(.3);});
 ok(`${fera}: comando com a fera caída não gasta vínculo`,(await p.evaluate(()=>__d3.state.mana))>=m0-0.01,`${m0.toFixed(1)} → ${(await p.evaluate(()=>__d3.state.mana)).toFixed(1)}`);
 let onHero2=0;for(let i=0;i<20;i++){await p.evaluate(()=>{__d3.tp(0,30);__d3.safe();__d3.advance(.1);});if(await p.evaluate(()=>{const e=window.__foe,h=__d3.state.pos;return Math.hypot(e.aim.x-h[0],e.aim.z-h[2])<.5;}))onHero2++;}
 ok(`${fera}: sem a fera, os bichos voltam para o domador`,onHero2>=15,`${onHero2} de 20`);
 await p.evaluate(()=>{window.__foe.hit(99999,window.__foe.pos.clone().setX(9));});
 await step(p,105,true);
 const back=await p.evaluate(()=>({up:__d3.pet().up,vis:__d3.pet().g.visible,hp:Math.round(__d3.pet().hp),max:__d3.pet().hpMax,d:+Math.hypot(__d3.pet().g.position.x-__d3.state.pos[0],__d3.pet().g.position.z-__d3.state.pos[2]).toFixed(1),toast:document.getElementById('toast').textContent}));
 ok(`${fera}: volta depois de ${12} s, ao lado do domador, com 60%`,back.up&&back.vis&&back.d<3&&Math.abs(back.hp-back.max*.6)<back.max*.08,JSON.stringify(back));
 await step(p,80);const reg=await p.evaluate(()=>Math.round(__d3.pet().hp));ok(`${fera}: fora de combate recupera a vida`,reg>back.hp,`${back.hp} → ${reg}`);
 await p.evaluate(()=>{__d3.petHurt(40);__d3.goBiome('frost');__d3.advance(.2);});
 ok(`${fera}: trocar de região deixa a fera inteira`,await p.evaluate(()=>__d3.pet().hp===__d3.pet().hpMax));
 await p.context().close();}
// other classes: creatures still hunt the hero
{const p=await open('?auto=1&livre&cls=hunter&nome=C');await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);const e=__d3.spawn(0,25,'iceCarapace');e.hp=e.hpMax=4000;window.__foe=e;});
 await step(p,20,true);ok('outras classes: o bicho continua caçando o herói',await p.evaluate(()=>{const e=window.__foe,h=__d3.state.pos;return Math.hypot(e.aim.x-h[0],e.aim.z-h[2])<.5;}));await p.context().close();}
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
