import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
// Layout editor (3d.html?editor): opens, picks, drags with the mouse, edits with the panel, undoes, saves to the project
// file (restored at the end) and reloads into the saved layout. Usage: node editor-check.mjs <outdir> [base] [gpu]
const out=process.argv[2],U=(process.argv[3]??'http://localhost:5211')+'/3d.html',FILE='src/three/layouts/camp.json';
const gpu=process.argv[4]==='gpu'?['--use-angle=vulkan','--enable-features=Vulkan','--force-high-performance-gpu','--ignore-gpu-blocklist']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const original=readFileSync(FILE,'utf8');let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
const b=await chromium.launch({channel:'chrome',args:gpu});
try{
 const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
 p.on('pageerror',e=>{bad++;console.log('pageerror',e.message.slice(0,200));});p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200));});
 const open=async()=>{await p.waitForFunction(()=>window.__editor&&!document.getElementById('loading'),null,{timeout:300000});await p.waitForTimeout(2500);};
 await p.goto(`${U}?editor`,{timeout:300000});await open();
 ok('abre o editor com o painel',await p.evaluate(()=>!!document.getElementById('editor')&&document.body.classList.contains('editing')));
 ok('sem herói nem HUD',await p.evaluate(()=>!__d3.hero.root.visible&&getComputedStyle(document.getElementById('ui')).display==='none'));
 const n0=await p.evaluate(()=>__editor.items().length);ok('itens do layout',n0>100,String(n0));
 await p.screenshot({path:`${out}/editor-cima.png`});
 // drag the fire with the mouse: centre the view on it, then pull it 120 px to the right
 await p.evaluate(()=>{const f=__editor.items().find(i=>i.key==='fire');__editor.look(f.x,f.z,30);});await p.waitForTimeout(800);
 await p.mouse.move(640,360);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(640+i*15,360,{steps:2});await p.mouse.up();await p.waitForTimeout(1500);
 const fire=await p.evaluate(()=>({sel:__editor.sel,x:__editor.items().find(i=>i.key==='fire').x,wf:[__d3.scene.children.length]}));
 ok('arrastar move a fogueira',fire.sel==='fire'&&fire.x>4,JSON.stringify(fire));
 ok('o mundo segue a fogueira',await p.evaluate(x=>Math.abs(__editor.items().find(i=>i.key==='fire').x-x)<.01,fire.x));
 await p.screenshot({path:`${out}/editor-fogueira.png`});
 // panel: select a mound, bigger, higher, turn; then undo all three
 const m0=await p.evaluate(()=>{__editor.sel='mound:0';const m=__editor.items().find(i=>i.key==='mound:0');__editor.look(m.x,m.z,34);return m;});
 for(const a of ['big','high','l'])await p.click(`#editor button[data-a="${a}"]`);await p.waitForTimeout(800);
 const m1=await p.evaluate(()=>__editor.items().find(i=>i.key==='mound:0'));
 ok('botões aumentam e giram o morro',m1.rx>m0.rx&&m1.th!==m0.th,`rx ${m0.rx}→${m1.rx} th ${m0.th}→${m1.th}`);
 await p.screenshot({path:`${out}/editor-morro.png`});
 for(let i=0;i<3;i++)await p.keyboard.press('Control+KeyZ');await p.waitForTimeout(800);
 const m2=await p.evaluate(()=>__editor.items().find(i=>i.key==='mound:0'));
 ok('Ctrl+Z desfaz',m2.rx===m0.rx&&m2.th===m0.th);
 // add a pine at the view centre, delete it with the key
 const before=await p.evaluate(()=>__editor.items().length);
 await p.click('#editor button[data-add="p_pine"]');await p.waitForTimeout(800);
 ok('adiciona pinheiro',await p.evaluate(n=>__editor.items().length===n+1&&__editor.sel.startsWith('prop:'),before));
 await p.keyboard.press('Delete');await p.waitForTimeout(800);
 ok('Delete apaga',await p.evaluate(n=>__editor.items().length===n,before));
 // game camera view
 await p.click('#editor button[data-a="view"]');await p.waitForTimeout(1500);await p.screenshot({path:`${out}/editor-jogo.png`});
 await p.click('#editor button[data-a="view"]');
 // save: the dev server writes the file, the page reloads into it with the same view
 await p.evaluate(()=>__editor.look(3,-2,40));
 const reload=p.waitForEvent('load',{timeout:60000}).catch(()=>null);
 await p.click('#editor button[data-a="save"]');
 await p.waitForTimeout(1500);const saved=readFileSync(FILE,'utf8');
 ok('Salvar grava camp.json',saved!==original&&JSON.parse(saved).fire.x===fire.x,`fire.x ${JSON.parse(saved).fire.x}`);
 ok('arquivo legível (um item por linha)',saved.split('\n').length>120);
 const re=await reload;await open();
 ok('recarrega com o layout salvo e a mesma vista',re!==null&&await p.evaluate(x=>__editor.items().find(i=>i.key==='fire').x===x&&__editor.cam.h===40,fire.x));
 // the painted game reads the same file
 await p.goto(`${U}?auto=1&cls=hunter&nome=Layout&estilo=pintado`);await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 ok('jogo pintado usa o layout salvo',await p.evaluate(async x=>(await import('/src/three/layout.ts')).LAYOUT.fire.x===x,fire.x));
}finally{writeFileSync(FILE,original);await b.close();}
console.log('camp.json restaurado');console.log('FIM · falhas',bad);
