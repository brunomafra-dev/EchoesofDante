import {chromium} from 'playwright';
// portals appear only when the journey asks for one. Usage: node portal-flow.mjs <outdir> [base]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0,errs=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(`${c?'ok   ':'FALHA'} ${l} ${x}`);};
const page=async q=>{const p=await (await b.newContext({viewport:{width:1100,height:640}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(U+q,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(800);return p;};
const vis=p=>p.evaluate(()=>{const r={};__d3.scene.traverse(o=>{if(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&o.material?.uniforms?.uA){let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;const z=o.getWorldPosition(new __d3.qa.T.Vector3()).z;r[z<0?'norte':'sul']=v;}});return r;});
const toastTxt=p=>p.evaluate(()=>document.getElementById('toast')?.textContent??'');
const walk=async(p,x,z,steps=40)=>{for(let i=0;i<steps;i++){const s=await p.evaluate(([x,z])=>{const [px,,pz]=__d3.state.pos;const d=Math.hypot(x-px,z-pz);if(d<.3)return 0;const k=Math.min(.6,d);__d3.tp(px+(x-px)/d*k,pz+(z-pz)/d*k);__d3.advance(.05);return d;},[x,z]);if(!s)break;}await p.evaluate(()=>__d3.advance(.2));};
// 1. a new hero at the camp: nothing to go to yet
const A=await page('?auto=1&cls=warrior&nome=Portal');
await A.evaluate(()=>__d3.advance(1));
ok('acampamento, missão ainda não aceita: nenhum portal',!Object.values(await vis(A)).some(Boolean),JSON.stringify(await vis(A)));
await walk(A,0,-35);await A.evaluate(()=>__d3.advance(1));
ok('passar por cima do lugar do portal escondido não leva a lugar nenhum',(await A.evaluate(()=>__d3.state.biome))==='camp');
// 2. recon is here in the camp: still no portal; the next mission (survival) is in the Depths
await A.evaluate(()=>{__d3.tp(0,0);const j=__d3.journal();j.accept('recon');__d3.advance(1);});
ok('missão na própria região: portal continua escondido',!Object.values(await vis(A)).some(Boolean));
await A.evaluate(()=>{for(const g of ['clearing','roots'])__d3.goal(g);__d3.advance(.5);});
const st=await A.evaluate(()=>{const j=__d3.journal();return {cur:j.current()?.id??null,st:j.status('recon')};});console.log('      diário',JSON.stringify(st));
await A.evaluate(()=>{const j=__d3.journal();j.deliver('recon');__d3.advance(.5);});
ok('missão entregue, a próxima é no acampamento: sem portal',!Object.values(await vis(A)).some(Boolean));
await A.evaluate(()=>{const j=__d3.journal();j.accept('survival');__d3.advance(.3);});
console.log('      diário depois',JSON.stringify(await A.evaluate(()=>{const j=__d3.journal();return {cur:j.current()?.id??null,survival:j.status('survival')};})));
await A.evaluate(()=>__d3.advance(.3));
ok('missão em outra região: o portal norte surge',(await vis(A)).norte===true,JSON.stringify(await vis(A)));
ok('com aviso',/portal se abriu/i.test(await toastTxt(A)),await toastTxt(A));
await A.evaluate(()=>{__d3.tp(0,-24);__d3.cam(0,6,-16,0,1.5,-35);__d3.advance(.4);});await A.waitForTimeout(600);await A.screenshot({path:`${out}/novo-surgindo.png`});
await A.evaluate(()=>__d3.advance(2));await A.waitForTimeout(800);await A.screenshot({path:`${out}/novo-aberto.png`});
await A.evaluate(()=>{__d3.cam(0,16,-20,0,0,-35);});await A.waitForTimeout(800);await A.screenshot({path:`${out}/novo-de-cima.png`});await A.evaluate(()=>__d3.cam());
await walk(A,0,-35);await A.evaluate(()=>__d3.advance(1));await A.waitForTimeout(800);await A.evaluate(()=>__d3.advance(.5));
ok('entrar no portal leva às Profundezas',(await A.evaluate(()=>__d3.state.biome))==='domain',await A.evaluate(()=>__d3.state.biome));
await A.evaluate(()=>__d3.advance(1));
ok('lá, sem missão pedindo volta, nenhum portal à vista',!Object.values(await vis(A)).some(Boolean),JSON.stringify(await vis(A)));
// 3. time to report: the way back to the camp appears
await A.evaluate(()=>{for(const g of ['water','biology'])__d3.goal(g);__d3.advance(.5);});
ok('missão pronta para entregar: o portal de volta ao acampamento surge',(await vis(A)).sul===true,JSON.stringify(await vis(A)));
await A.context().close();
// 4. ?livre: every reachable portal at once, no animation
const L=await page('?auto=1&livre&cls=hunter&nome=Livre');await L.evaluate(()=>{__d3.goBiome('dunes');__d3.advance(.2);});
ok('?livre mostra todos',JSON.stringify(await vis(L))==='{"norte":true,"sul":true}',JSON.stringify(await vis(L)));
await L.context().close();
console.log('FIM · falhas',bad,'· erros de página',errs);await b.close();
