import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
// Layout editor of the Profundezas (3d.html?editor=domain): opens in the region with no creatures, lists the mounds and
// the ring's trees, rocks and shelf fungus, drags a mound with the mouse, edits with the panel, undoes, saves to the
// project file (restored at the end), reloads into it, and the painted game reads it. The camp editor is left to
// editor-check.mjs. Usage: node editor-domain.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html',FILE='src/three/layouts/domain.json';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const original=readFileSync(FILE,'utf8'),orig=JSON.parse(original);let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const b=await chromium.launch({channel:'chrome',args:gpu});
try{
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
 p.on('pageerror',e=>{bad++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
 const open=async()=>{await p.waitForFunction(()=>window.__editor&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(2500);};
 await p.goto(`${U}?editor=domain`,{timeout:300000});await open();
 const st=await p.evaluate(()=>({title:document.querySelector('#editor h3')?.textContent,biome:__d3.state.biome,enemies:__d3.state.enemies,hero:__d3.hero.root.visible}));
 ok('abre nas Profundezas, sem criaturas nem herói',st.title==='Editor das Profundezas'&&st.biome==='domain'&&st.enemies===0&&!st.hero,JSON.stringify(st));
 const keys=await p.evaluate(()=>__editor.items().map(i=>i.key));
 ok('itens: morros e adereços do domain.json, sem as peças do acampamento',keys.length===orig.mounds.length+orig.props.length&&!keys.includes('fire')&&!keys.some(k=>k.startsWith('crate')),`${keys.length} itens`);
 ok('paleta das Profundezas',await p.evaluate(()=>!!document.querySelector('#editor [data-add="p_shelf"]')&&!document.querySelector('#editor [data-add="crate"]')));
 await p.evaluate(()=>__editor.look(0,0,78));await p.waitForTimeout(1500);await p.screenshot({path:`${out}/edom-cima.png`});
 // drag mound 0 with the mouse: centre the view on it, pull it 120 px to the left
 const m0=await p.evaluate(()=>{const m=__editor.items().find(i=>i.key==='mound:0');__editor.look(m.x,m.z,30);return {x:m.x,z:m.z,rx:m.rx,th:m.th};});await p.waitForTimeout(800);
 await p.mouse.move(640,360);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(640-i*15,360,{steps:2});await p.mouse.up();await p.waitForTimeout(1500);
 const m1=await p.evaluate(()=>({sel:__editor.sel,...__editor.items().find(i=>i.key==='mound:0')}));
 ok('arrastar move o morro',m1.sel==='mound:0'&&m1.x<m0.x-2,`x ${m0.x}→${m1.x}`);
 await p.screenshot({path:`${out}/edom-morro.png`});
 // panel: higher and turn, then undo both
 for(const a of ['high','l'])await p.click(`#editor button[data-a="${a}"]`);await p.waitForTimeout(800);
 const m2=await p.evaluate(()=>__editor.items().find(i=>i.key==='mound:0'));
 for(let i=0;i<2;i++)await p.keyboard.press('Control+KeyZ');await p.waitForTimeout(800);
 const m3=await p.evaluate(()=>__editor.items().find(i=>i.key==='mound:0'));
 ok('botões giram; Ctrl+Z desfaz',m2.th!==m1.th&&m3.th===m1.th&&m3.x===m1.x,`th ${m1.th}→${m2.th}→${m3.th}`);
 // add shelf fungus at the view centre, then delete it
 const n=await p.evaluate(()=>__editor.items().length);
 await p.click('#editor button[data-add="p_shelf"]');await p.waitForTimeout(800);
 ok('adiciona cogumelo de prateleira',await p.evaluate(n=>__editor.items().length===n+1&&__editor.items().find(i=>i.key===__editor.sel).label==='Cogumelo de prateleira',n));
 await p.keyboard.press('Delete');await p.waitForTimeout(800);
 ok('Delete apaga',await p.evaluate(n=>__editor.items().length===n,n));
 await p.click('#editor button[data-a="view"]');await p.waitForTimeout(1500);await p.screenshot({path:`${out}/edom-jogo.png`});
 await p.click('#editor button[data-a="view"]');
 // save: the dev server writes domain.json, the page reloads into it
 const reload=p.waitForEvent('load',{timeout:60000}).catch(()=>null);
 await p.click('#editor button[data-a="save"]');
 await p.waitForTimeout(1500);const saved=readFileSync(FILE,'utf8');
 ok('Salvar grava domain.json',saved!==original&&JSON.parse(saved).mounds[0].x===m1.x,`x ${JSON.parse(saved).mounds[0].x}`);
 ok('camp.json intacto',!readFileSync('src/three/layouts/camp.json','utf8').includes(String(m1.x)));
 const re=await reload;await open();
 ok('recarrega nas Profundezas com o layout salvo',re!==null&&await p.evaluate(x=>__d3.state.biome==='domain'&&__editor.items().find(i=>i.key==='mound:0').x===x,m1.x));
 // the painted game reads the same file
 await p.goto(`${U}?auto=1&cls=hunter&nome=Layout&livre=1&estilo=pintado`);await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 ok('jogo pintado usa o layout salvo',await p.evaluate(async x=>(await import('/src/three/layout.ts')).DOMAIN.mounds[0].x===x,m1.x));
}finally{writeFileSync(FILE,original);await b.close();}
console.log('domain.json restaurado');console.log('FIM · falhas',bad);
