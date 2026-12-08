import * as T from 'three';
import {LAYOUTS,setLayout,type CampLayout,type LayoutName,type Prop,type RegionLayout} from './layout';
import {formatLayout} from './layout-format';
import {applyLayout} from './camp';
import type {World} from './world';

// In-game layout editor of the painted regions (3d.html?editor for the camp, ?editor=domain for the Profundezas):
// a camera from above (or the game camera), drag to move, buttons and keys to turn, resize, raise, copy and delete, a
// palette to add, undo, and Save, which writes src/three/layouts/<region>.json through the dev server (or downloads it
// on the published site).
interface Ctx{world:World;camera:T.PerspectiveCamera;canvas:HTMLCanvasElement;view:(p:T.Vector3,t:T.Vector3)=>void;focus:(x:number,z:number)=>void}
interface Item{key:string;label:string;x:number;z:number;r:number;rx?:number;rz?:number;th?:number;
 move(x:number,z:number):void;turn?(d:number):void;size?(f:number):void;tall?(d:number):void;long?(f:number):void;del?():void;dup?():string}
const NAMES:Record<string,string>={p_tree:'Árvore',p_pine:'Pinheiro',p_twisted:'Árvore retorcida',p_twisted2:'Árvore retorcida',p_dead:'Árvore seca',p_dead2:'Árvore seca',p_rock:'Pedra',p_boulder:'Rocha grande',p_bush:'Arbusto',p_shelf:'Cogumelo de prateleira'};
const REACH:Record<string,number>={p_tree:1.6,p_pine:1.6,p_twisted:1.6,p_twisted2:1.6,p_dead:1.4,p_dead2:1.4,p_rock:.9,p_boulder:3,p_bush:1,p_shelf:.5};
const STRUCT:Record<string,[string,number]>={shuttle:['Nave',6.5],medic:['Enfermaria (Lia)',2.6],smith:['Oficina (Ivo)',2.6],expedition:['Expedições (Nara)',2.6],fire:['Fogueira',1.3],pen:['Cercado das feras',2.4],decon:['Arco de descontaminação',1.4]};
const r2=(v:number)=>Math.round(v*100)/100,r3=(v:number)=>Math.round(v*1000)/1000;
const CAM_KEY='dante3d.editor.cam';
const TITLE:Record<LayoutName,string>={camp:'Editor do acampamento',domain:'Editor das Profundezas'};
const ADD:Record<LayoutName,[string,string][]>={
 camp:[['mound','Morro'],['ridge','Barranco'],['p_tree','Árvore'],['p_pine','Pinheiro'],['p_twisted','Retorcida'],['p_dead','Árvore seca'],['p_rock','Pedra'],['p_boulder','Rocha grande'],['p_bush','Arbusto'],['crate','Caixas'],['barrel','Barris'],['flood','Holofote']],
 domain:[['mound','Morro'],['ridge','Barranco'],['p_tree','Árvore'],['p_pine','Pinheiro'],['p_twisted','Retorcida'],['p_twisted2','Retorcida 2'],['p_dead','Árvore seca'],['p_dead2','Seca 2'],['p_shelf','Cogumelo'],['p_rock','Pedra'],['p_boulder','Rocha grande'],['p_bush','Arbusto']]};

// the camp's own pieces: structures, crates, barrels and floodlights
function campItems(L:CampLayout,out:Item[]){
 for(const [k,[label,r]] of Object.entries(STRUCT)){
  const o=(k==='medic'||k==='smith'||k==='expedition'?L.shelters[k]:(L as unknown as Record<string,{x:number;z:number;ry?:number}>)[k]);
  out.push({key:k,label,x:o.x,z:o.z,r,move:(x,z)=>{o.x=x;o.z=z;},...(o.ry!==undefined?{turn:(d:number)=>{o.ry=r3(o.ry!+d);}}:{})});}
 L.crates.forEach((t,i)=>out.push({key:'crate:'+i,label:'Caixas',x:t[0],z:t[1],r:1.3,move:(x,z)=>{t[0]=x;t[1]=z;},turn:d=>{t[2]=r3(t[2]+d);},del:()=>L.crates.splice(i,1),dup:()=>{L.crates.push([r2(t[0]+2.5),t[1],t[2]]);return 'crate:'+(L.crates.length-1);}}));
 L.barrels.forEach((t,i)=>out.push({key:'barrel:'+i,label:'Barris',x:t[0],z:t[1],r:1,move:(x,z)=>{t[0]=x;t[1]=z;},del:()=>L.barrels.splice(i,1),dup:()=>{L.barrels.push([r2(t[0]+2),t[1]]);return 'barrel:'+(L.barrels.length-1);}}));
 L.floods.forEach((t,i)=>out.push({key:'flood:'+i,label:'Holofote',x:t[0],z:t[1],r:.7,move:(x,z)=>{t[0]=x;t[1]=z;},del:()=>L.floods.splice(i,1),dup:()=>{L.floods.push([r2(t[0]+2),t[1]]);return 'flood:'+(L.floods.length-1);}}));
}
export function startEditor(c:Ctx,region:LayoutName='camp'){
 const L:RegionLayout=LAYOUTS[region],{world,camera,canvas}=c;
 // ---------- what can be picked ----------
 function items():Item[]{
  const out:Item[]=[];
  if(region==='camp')campItems(L as CampLayout,out);
  L.mounds.forEach((m,i)=>out.push({key:'mound:'+i,label:m.rx/m.rz>1.8?'Barranco':'Morro',x:m.x,z:m.z,r:Math.max(m.rx,m.rz),rx:m.rx,rz:m.rz,th:m.th,
   move:(x,z)=>{m.x=x;m.z=z;},turn:d=>{m.th=r3(m.th+d);},size:f=>{m.rx=r2(Math.min(20,Math.max(2,m.rx*f)));m.rz=r2(Math.min(14,Math.max(1.5,m.rz*f)));},
   tall:d=>{m.h=r2(Math.min(8,Math.max(.8,m.h+d)));},long:f=>{m.rx=r2(Math.min(24,Math.max(m.rz,m.rx*f)));},
   del:()=>L.mounds.splice(i,1),dup:()=>{L.mounds.push({...m,x:r2(m.x+m.rx+3),ph:r3(m.ph+1.7)});return 'mound:'+(L.mounds.length-1);}}));
  L.props.forEach((p,i)=>out.push({key:'prop:'+i,label:NAMES[p.k]??p.k,x:p.x,z:p.z,r:(REACH[p.k]??1)*p.s,
   move:(x,z)=>{p.x=x;p.z=z;},turn:d=>{p.ry=r3(p.ry+d);},size:f=>{p.s=r2(Math.min(3,Math.max(.3,p.s*f)));},
   del:()=>L.props.splice(i,1),dup:()=>{L.props.push({...p,x:r2(p.x+(REACH[p.k]??1)*p.s*1.6)});return 'prop:'+(L.props.length-1);}}));
  return out;
 }
 const find=(key:string|null)=>key?items().find(i=>i.key===key)??null:null;
 // inside a mound's outline (its own frame), for picking
 const inMound=(it:Item,x:number,z:number)=>{const dx=x-it.x,dz=z-it.z,cs=Math.cos(it.th!),sn=Math.sin(it.th!),u=(dx*cs+dz*sn)/it.rx!,v=(-dx*sn+dz*cs)/it.rz!;return Math.hypot(u,v);};
 function pick(x:number,z:number){let best:Item|null=null,score=1e9;
  for(const it of items()){const s=it.rx?inMound(it,x,z)+.6:Math.hypot(x-it.x,z-it.z)/it.r;if(s<(it.rx?1.6:1)&&s<score){score=s;best=it;}}
  return best;}

 // ---------- camera ----------
 const camKey=region==='camp'?CAM_KEY:CAM_KEY+'.'+region,saved=JSON.parse(sessionStorage.getItem(camKey)??'null') as {x:number;z:number;h:number;game:boolean}|null;
 const cam=saved??{x:0,z:0,h:62,game:false};
 function setCam(){
  cam.h=Math.min(110,Math.max(10,cam.h));cam.x=Math.min(70,Math.max(-70,cam.x));cam.z=Math.min(70,Math.max(-70,cam.z));
  if(cam.game)c.view(new T.Vector3(cam.x,10.5,cam.z+8.6),new T.Vector3(cam.x,.9,cam.z));
  else c.view(new T.Vector3(cam.x,cam.h,cam.z+cam.h*.32),new T.Vector3(cam.x,0,cam.z));
  c.focus(cam.x,cam.z);sessionStorage.setItem(camKey,JSON.stringify(cam));
 }
 setCam();

 // ---------- markers: selection outline and the creature nests ----------
 const selMat=new T.MeshBasicMaterial({color:'#ffd27a',depthTest:false,transparent:true,opacity:.95,side:T.DoubleSide});
 const sel=new T.Mesh(new T.RingGeometry(.92,1,64).rotateX(-Math.PI/2),selMat);sel.renderOrder=999;sel.visible=false;world.scene.add(sel);
 const nestMat=new T.MeshBasicMaterial({color:'#ff5a4a',depthTest:false,transparent:true,opacity:.7,side:T.DoubleSide});
 const nests=new T.Group();world.scene.add(nests);
 function drawNests(){nests.clear();for(const h of world.habitats){const m=new T.Mesh(new T.RingGeometry(1.6,2,32).rotateX(-Math.PI/2),nestMat);m.position.set(h.x,.15,h.z);m.renderOrder=998;nests.add(m);}}
 // Profundezas: the Warden's fighting ground (keep it clear), in blue: 24 m, where the region keeps its scatter out
 if(region==='domain'){const m=new T.Mesh(new T.RingGeometry(23.7,24,96).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#6ad7ff',depthTest:false,transparent:true,opacity:.6,side:T.DoubleSide}));
  m.position.y=.15;m.renderOrder=997;world.scene.add(m);}
 let selKey:string|null=null;
 function showSel(it:Item|null){
  sel.visible=!!it;if(!it)return;
  const sx=it.rx??it.r,sz=it.rz??it.r;sel.scale.set(sx,1,sz);sel.rotation.y=-(it.th??0);sel.position.set(it.x,world.heightAt(it.x,it.z)+.2,it.z);
 }

 // ---------- rebuild, undo, save ----------
 const undo:string[]=[];let dirty=false;
 function rebuild(){if(region==='camp')applyLayout();world.setBiome(region);drawNests();showSel(find(selKey));panel();}
 function change(f:()=>void){undo.push(JSON.stringify(L));if(undo.length>80)undo.shift();f();dirty=true;rebuild();}
 function back(){const s=undo.pop();if(!s)return;setLayout(L,JSON.parse(s) as RegionLayout);selKey=null;dirty=true;rebuild();}
 async function save(){
  const text=formatLayout(L as unknown as Record<string,unknown>);
  try{const r=await fetch(import.meta.env.BASE_URL+'__layout/'+region,{method:'POST',headers:{'Content-Type':'application/json'},body:text});if(!r.ok)throw new Error(String(r.status));
   dirty=false;note(`Salvo em src/three/layouts/${region}.json`);}
  catch{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=region+'.json';a.click();dirty=false;
   note(`Sem servidor local: baixei o ${region}.json. Mande o arquivo para eu colocar no projeto.`);}
  panel();
 }
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});

 // ---------- panel ----------
 const box=document.createElement('div');box.id='editor';document.body.appendChild(box);
 let msg='';const note=(m:string)=>{msg=m;panel();};
 function panel(){
  const it=find(selKey);
  const b=(id:string,label:string,on=true)=>`<button data-a="${id}"${on?'':' disabled'}>${label}</button>`;
  box.innerHTML=`<h3>${TITLE[region]}</h3>
<div class="row">${b('view',cam.game?'Vista de cima':'Vista do jogo')}${b('undo','Desfazer',undo.length>0)}${b('save',dirty?'Salvar ●':'Salvar')}</div>
${it?`<div class="sel"><b>${it.label}</b><span>${it.x.toFixed(1)}, ${it.z.toFixed(1)}</span></div>
<div class="row">${b('l','⟲ Girar',!!it.turn)}${b('r','Girar ⟳',!!it.turn)}${b('small','Menor',!!it.size)}${b('big','Maior',!!it.size)}</div>
${it.tall?`<div class="row">${b('low','Mais baixo')}${b('high','Mais alto')}${b('short','Mais curto')}${b('longer','Mais comprido')}</div>`:''}
<div class="row">${b('dup','Duplicar',!!it.dup)}${b('del','Apagar',!!it.del)}</div>`:'<div class="sel"><span>Clique num item para selecionar.</span></div>'}
<div class="add"><span>Adicionar no centro da tela:</span>${ADD[region].map(([k,l])=>`<button data-add="${k}">${l}</button>`).join('')}</div>
<p class="help">Arraste um item para mover · arraste o chão para andar · roda do mouse aproxima · Q/E giram · −/+ tamanho · Delete apaga · Ctrl+Z desfaz · círculos vermelhos: ninhos de criaturas (se ajustam sozinhos)${region==='domain'?' · círculo azul: arena do Warden, deixe livre':''}</p>
${msg?`<p class="msg">${msg}</p>`:''}`;
 }
 const act=(a:string)=>{const it=find(selKey);
  if(a==='view'){cam.game=!cam.game;setCam();panel();return;}
  if(a==='undo')return back();if(a==='save'){void save();return;}
  if(!it)return;
  const step=Math.PI/12;
  if(a==='l'&&it.turn)change(()=>it.turn!(step));if(a==='r'&&it.turn)change(()=>it.turn!(-step));
  if(a==='small'&&it.size)change(()=>it.size!(1/1.12));if(a==='big'&&it.size)change(()=>it.size!(1.12));
  if(a==='low'&&it.tall)change(()=>it.tall!(-.4));if(a==='high'&&it.tall)change(()=>it.tall!(.4));
  if(a==='short'&&it.long)change(()=>it.long!(1/1.15));if(a==='longer'&&it.long)change(()=>it.long!(1.15));
  if(a==='dup'&&it.dup)change(()=>{selKey=it.dup!();});
  if(a==='del'&&it.del)change(()=>{it.del!();selKey=null;});
 };
 function add(k:string){const x=r2(cam.x),z=r2(cam.z);
  change(()=>{
   if(k==='mound'){L.mounds.push({x,z,rx:6,rz:4.5,th:0,h:3,ph:r3(Math.random()*6)});selKey='mound:'+(L.mounds.length-1);}
   else if(k==='ridge'){L.mounds.push({x,z,rx:8,rz:3.5,th:0,h:2.8,ph:r3(Math.random()*6)});selKey='mound:'+(L.mounds.length-1);}
   else if(k==='crate'){const C=L as CampLayout;C.crates.push([x,z,0]);selKey='crate:'+(C.crates.length-1);}
   else if(k==='barrel'){const C=L as CampLayout;C.barrels.push([x,z]);selKey='barrel:'+(C.barrels.length-1);}
   else if(k==='flood'){const C=L as CampLayout;C.floods.push([x,z]);selKey='flood:'+(C.floods.length-1);}
   else{const p:Prop={k,x,z,s:1,ry:r3(Math.random()*6.283)};L.props.push(p);selKey='prop:'+(L.props.length-1);}
  });}
 box.addEventListener('click',e=>{const t=(e.target as HTMLElement).closest('button');if(!t||t.disabled)return;if(t.dataset.a)act(t.dataset.a);if(t.dataset.add)add(t.dataset.add);});
 // keep the game's own key handlers away from the panel and the shortcuts
 addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();back();return;}
  const map:Record<string,string>={KeyQ:'l',KeyE:'r',Minus:'small',NumpadSubtract:'small',Equal:'big',NumpadAdd:'big',Delete:'del',Backspace:'del',PageUp:'high',PageDown:'low'};
  if(map[e.code]){e.preventDefault();act(map[e.code]);}
  if(e.code==='Escape'){selKey=null;showSel(null);panel();}
 });

 // ---------- pointer: pick, drag, pan, zoom ----------
 const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3();
 const ground=(e:PointerEvent|WheelEvent)=>{const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);return ray.ray.intersectPlane(plane,hit)?hit.clone():null;};
 let drag:{it:Item|null;from:T.Vector3;off:T.Vector3;sx:number;sy:number;moved:boolean;before:string}|null=null;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const g=ground(e);if(!g)return;const it=pick(g.x,g.z);
  drag={it,from:g,off:it?new T.Vector3(it.x-g.x,0,it.z-g.z):new T.Vector3(),sx:e.clientX,sy:e.clientY,moved:false,before:JSON.stringify(L)};
  if(it){selKey=it.key;showSel(it);panel();}canvas.setPointerCapture(e.pointerId);},{capture:true});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4)drag.moved=true;if(!drag.moved)return;
  const g=ground(e);if(!g)return;
  if(drag.it){const x=r2(Math.min(70,Math.max(-70,g.x+drag.off.x))),z=r2(Math.min(70,Math.max(-70,g.z+drag.off.z)));drag.it.move(x,z);drag.it.x=x;drag.it.z=z;showSel(drag.it);}
  else{cam.x-=g.x-drag.from.x;cam.z-=g.z-drag.from.z;setCam();}},{capture:true});
 canvas.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;
  if(d.it&&d.moved){undo.push(d.before);dirty=true;rebuild();}
  else if(!d.it&&!d.moved){selKey=null;showSel(null);panel();}},{capture:true});
 canvas.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();if(cam.game)return;cam.h*=e.deltaY>0?1.12:1/1.12;setCam();},{passive:false,capture:true});
 // WASD / arrows pan the view
 const held=new Set<string>();addEventListener('keydown',e=>held.add(e.code));addEventListener('keyup',e=>held.delete(e.code));
 let last=performance.now();
 (function loop(){const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  const sp=(cam.game?12:cam.h*.6)*dt;let mx=0,mz=0;
  if(held.has('KeyW')||held.has('ArrowUp'))mz-=1;if(held.has('KeyS')||held.has('ArrowDown'))mz+=1;if(held.has('KeyA')||held.has('ArrowLeft'))mx-=1;if(held.has('KeyD')||held.has('ArrowRight'))mx+=1;
  if(mx||mz){cam.x+=mx*sp;cam.z+=mz*sp;setCam();}
  requestAnimationFrame(loop);})();
 drawNests();panel();
 // QA hook
 return {items,pick,act,add,back,save,cam,look:(x:number,z:number,h=cam.h,game=false)=>{Object.assign(cam,{x,z,h,game});setCam();panel();},get sel(){return selKey;},set sel(k:string|null){selKey=k;showSel(find(k));panel();},get dirty(){return dirty;}};
}
