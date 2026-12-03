import {chromium} from 'playwright';
// each class has its own shape: life, damage taken up close and from afar, critical hits. Usage: node roles.mjs [base]
const U=(process.argv[2]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};const R={};
for(const cls of ['warrior','hunter','astral','xenobinder']){
 const p=await (await b.newContext({viewport:{width:1000,height:600}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&livre&cls=${cls}&nome=Papel${cls==='xenobinder'?'&fera=symbiont':''}`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 R[cls]=await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);const out={hp:__d3.state.hpMax};
  const take=close=>{__d3.safe();const h=__d3.hp();__d3.hurt(20,close);return +(h-__d3.hp()).toFixed(1);};
  out.longe=take(false);out.perto=take(true);__d3.safe();
  const e=__d3.spawn(0,20,'iceCarapace');e.hp=e.hpMax=1e7;let crits=0,base=0;const n=400;
  for(let i=0;i<n;i++){const h=e.hp;e.hit(100,e.pos.clone().setX(5),undefined,false,0);const d=h-e.hp;if(!base||d<base)base=d;if(d>base*1.2)crits++;}
  e.hp=e.hpMax;let quietCrit=0;for(let i=0;i<200;i++){const h=e.hp;e.hit(100,e.pos,undefined,true,0);if(h-e.hp>base*1.2)quietCrit++;}
  out.crit=+(crits/n*100).toFixed(1);out.burnCrit=quietCrit;return out;});
 await p.evaluate(()=>{document.getElementById('optbtn').click();});await p.waitForTimeout(200);
 await p.context().close();console.log(cls,JSON.stringify(R[cls]));}
const W=R.warrior,H=R.hunter,A=R.astral,X=R.xenobinder;
ok('Guerreiro tem mais vida e leva menos dano que todos',W.hp>H.hp&&W.hp>A.hp&&W.hp>X.hp&&W.longe<H.longe&&W.longe<A.longe&&W.longe<X.longe,`vida ${W.hp} · leva ${W.longe} de 20`);
ok('Caçador leva mais dano de perto que de longe',H.perto>H.longe*1.3,`${H.longe} de longe · ${H.perto} de perto`);
ok('os outros levam igual de perto e de longe',[W,A,X].every(c=>c.perto===c.longe));
ok('Caçador tem crítico bem mais frequente (≈25%)',H.crit>17&&H.crit<33&&H.crit>W.crit*2.5,`Caçador ${H.crit}% · Guerreiro ${W.crit}% · Astral ${A.crit}% · Domador ${X.crit}%`);
ok('queimadura e golpes silenciosos não dão crítico',[W,H,A,X].every(c=>c.burnCrit===0));
ok('Domador é o mais frágil: menos vida e leva mais dano',X.hp<H.hp&&X.hp<A.hp&&X.longe>A.longe&&X.longe>H.longe,`vida ${X.hp} · leva ${X.longe} de 20`);
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
