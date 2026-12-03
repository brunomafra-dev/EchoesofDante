import {chromium} from 'playwright';
// feet of each outfit, close up from the side: does the sole meet the ground? Usage: node feet-shot.mjs <outdir> [tag]
const out=process.argv[2],tag=process.argv[3]??'antes',U='http://localhost:5211/3d.html';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let errs=0;
for(const [outfit,cls,sex] of [['fleet','warrior','male'],['fleet','hunter','female'],['basic','warrior','male'],['work','astral','female']]){
 const p=await (await b.newContext({viewport:{width:900,height:600}})).newPage();await p.addInitScript(()=>localStorage.setItem('dante3d.help','1'));p.on('pageerror',e=>{errs++;console.log('pageerror',e.message.slice(0,200));});
 await p.goto(`${U}?auto=1&livre&cls=${cls}&sex=${sex}&outfit=${outfit}&nome=Pes`,{timeout:300000});await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:300000});
 await p.evaluate(()=>{__d3.goBiome('dunes');__d3.tp(0,30);__d3.npcs(false);});await p.waitForTimeout(1500);
 // lowest point of every visible skinned mesh of the hero, in world space, against the ground under him
 const m=await p.evaluate(()=>{const {T}=__d3.qa,h=__d3.hero,root=h.root??h.model;root.updateMatrixWorld(true);const rows=[];
  root.traverse(o=>{if(!o.isMesh||!o.visible)return;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;if(!v)return;
   const pos=o.geometry.attributes.position,t=new T.Vector3();let min=1e9;
   for(let i=0;i<pos.count;i+=3){if(o.isSkinnedMesh){t.fromBufferAttribute(pos,i);o.applyBoneTransform(i,t);t.applyMatrix4(o.matrixWorld);}else{t.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);}if(t.y<min)min=t.y;}
   rows.push([o.name||o.parent?.name,+min.toFixed(3)]);});
  rows.sort((a,b)=>a[1]-b[1]);return {heroY:+root.position.y.toFixed(3),low:rows.slice(0,6)};});
 console.log(outfit,cls,sex,JSON.stringify(m));
 const [x,,z]=await p.evaluate(()=>__d3.state.pos);
 for(const [v,cam] of [['lado',[x+2.2,.45,z]],['frente',[x+.3,.5,z+2.2]]]){await p.evaluate(([c,t])=>__d3.cam(...c,...t),[cam,[x,.25,z]]);await p.waitForTimeout(900);await p.screenshot({path:`${out}/pes-${tag}-${outfit}-${cls}-${v}.png`});}
 await p.context().close();}
console.log('erros de página',errs);await b.close();
