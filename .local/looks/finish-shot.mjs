import {chromium} from 'playwright';
// stills of the painted camp at the finishing quality (?acabamento): fixed framings, no automatic lowering.
// Usage: node finish-shot.mjs <outdir> [base] [tag] [extra query]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html',tag=process.argv[4]??'acab',extra=process.argv[5]??'&acabamento=1';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let errs=0;
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));
p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
await p.goto(`${U}?auto=1&cls=warrior&nome=Vitrine${extra}`,{timeout:600000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:600000});
await p.evaluate(()=>{__d3.tp(4,2);document.body.classList.add('shot');for(const id of ['tracker','biomes','dock','clsname','optbtn','bagbtn','mapbtn','guide','fps'])document.getElementById(id)?.style.setProperty('visibility','hidden');});
await p.waitForTimeout(20000);
for(const [v,c] of [['tendas',[-15,5.5,17,3,1.2,-3]],['fogueira',[9,4,9,1,1,-3]],['trilha',[2,3.2,-7,-1,1.6,-30]],['jogo',null]]){
 await p.evaluate(c=>c?__d3.cam(...c):__d3.cam(),c);await p.waitForTimeout(12000);
 await p.screenshot({timeout:600000,path:`${out}/${tag}-${v}.png`});console.log('foto',v);}
console.log('erros de página',errs);await b.close();
