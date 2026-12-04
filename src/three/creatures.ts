import * as T from 'three';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import type {VFX} from './vfx';

// Native fauna of Dante for the new 3D, taken from the 2D bestiary (src/config/bestiary.ts).
// Bodies are built procedurally (chitin, plates, glowing organs) and legs walk with a procedural
// gait. Every attack is announced on the ground in amber and its direction is fixed once shown,
// as in the 2D game. Bosses chain several moves.
type Body='crawler'|'skitter'|'spitter'|'carapace'|'hound'|'amphibian'|'thorn'|'golem'|'winged'|'worm'|'warden';
type MoveType='bite'|'dash'|'spit'|'sweep'|'fan'|'lob'|'slam'|'breath'|'marks'|'burrow';
interface Move{type:MoveType;dmg:number;range:number;windup:number;recover:number;arc?:number;count?:number;radius?:number;color?:string;min?:number}
interface Spec{name:string;hp:number;speed:number;radius:number;scale:number;body:Body;pal:{c:string;g:string;s?:string;wet?:boolean;v?:'ice'|'magma'};model?:ModelId;moves:Move[];phase2?:Move[];keep?:number;armor?:number;boss?:boolean;fly?:number}
const P=(c:string,g:string,s?:string,wet?:boolean,v?:'ice'|'magma')=>({c,g,s,wet,v});
export const SPECIES={
 // arrival forest / depths
 crawler:{name:'Rastejante Hollow',hp:70,speed:3.1,radius:.75,scale:1,body:'crawler',model:'spider',pal:P('#4a4258','#ffa040'),moves:[{type:'bite',dmg:10,range:1.7,windup:.5,recover:.6,arc:1.6}]},
 skitter:{name:'Saltador',model:'qAlien',hp:45,speed:3.6,radius:.45,scale:1,body:'skitter',pal:P('#4a382a','#ff8a3d'),moves:[{type:'dash',dmg:14,range:7,windup:.7,recover:.9}]},
 spitter:{name:'Cuspidor',hp:55,speed:2.3,radius:.6,scale:1,body:'spitter',pal:P('#33402a','#9dff4a','#7dff3a'),keep:7,moves:[{type:'spit',dmg:12,range:11,windup:.8,recover:.7,color:'#9dff4a',min:3}]},
 carapace:{name:'Casco Errante',model:'qSpiky',hp:230,speed:1.7,radius:1.1,scale:1,body:'carapace',pal:P('#45434c','#ff7a2a'),armor:.75,moves:[{type:'sweep',dmg:22,range:3,windup:1.05,recover:1.4,arc:2.2}]},
 // springs & terraces
 bankGrazer:{name:'Vigia das Margens',model:'qFrog',hp:110,speed:2.4,radius:.8,scale:1,body:'amphibian',pal:P('#2f5a52','#7dfcd0',undefined,true),moves:[{type:'bite',dmg:16,range:2.6,windup:.8,recover:1,arc:1.1}]},
 reedSpitter:{name:'Fole dos Juncos',model:'qSquidle',fly:.6,hp:60,speed:2.2,radius:.6,scale:1,body:'spitter',pal:P('#3a5a3e','#6fd8ff','#5fc8ff'),keep:7,moves:[{type:'spit',dmg:12,range:11,windup:.9,recover:.8,color:'#6fd8ff',min:3}]},
 // resonance valley
 thorn:{name:'Espinhante',model:'qDino',hp:80,speed:2,radius:.7,scale:1,body:'thorn',pal:P('#4a3a5a','#d07dff'),keep:6,moves:[{type:'fan',dmg:11,range:10,windup:.85,recover:.9,color:'#e0a0ff',count:3,min:2.5}]},
 // ash coast, obsidian and caldera
 emberHound:{name:'Rasga-brasa',model:'qDragon',fly:.5,hp:75,speed:3.8,radius:.7,scale:1,body:'hound',pal:P('#2a2422','#ff5a1a'),moves:[{type:'dash',dmg:16,range:8,windup:.65,recover:.9}]},
 fumarole:{name:'Fole de Magma',model:'qDemon',fly:.6,hp:95,speed:2,radius:.8,scale:1.15,body:'spitter',pal:P('#2c2624','#ff6a20','#ff7a2a',false,'magma'),keep:7,moves:[{type:'lob',dmg:18,range:12,windup:1,recover:1,radius:1.6,color:'#ff7a2a',min:3}]},
 slagback:{name:'Dorso de Basalto',model:'qBrute',hp:260,speed:1.5,radius:1.2,scale:1.1,body:'carapace',pal:P('#2b2a2e','#ff6a20',undefined,false,'magma'),armor:.7,moves:[{type:'slam',dmg:26,range:2.6,windup:1.1,recover:1.6,radius:3.2}]},
 titan:{name:'O Incandescente',hp:1400,speed:1.6,radius:1.6,scale:1,body:'golem',pal:P('#2a2626','#ff7a20'),armor:.8,boss:true,moves:[
  {type:'slam',dmg:30,range:3.2,windup:1.1,recover:1.3,radius:3.6},{type:'lob',dmg:22,range:16,windup:1.2,recover:1.2,radius:1.8,count:3,color:'#ff7a2a',min:4},{type:'bite',dmg:26,range:3.4,windup:.8,recover:1,arc:1.4}]},
 // thaw galleries & boreal fracture
 iceCarapace:{name:'Casco Glacial',model:'qYeti',hp:240,speed:1.6,radius:1.1,scale:1,body:'carapace',pal:P('#9fb7c8','#7fe8ff',undefined,false,'ice'),armor:.75,moves:[{type:'sweep',dmg:22,range:3.2,windup:1.15,recover:1.5,arc:2.2}]},
 frostPouncer:{name:'Rasga-gelo',model:'qAlpaking',fly:.5,hp:60,speed:3.6,radius:.5,scale:1.1,body:'skitter',pal:P('#c8d8e8','#6fd8ff',undefined,false,'ice'),moves:[{type:'dash',dmg:15,range:7.5,windup:.7,recover:.9}]},
 frostSpitter:{name:'Cuspidor Boreal',hp:60,speed:2.2,radius:.6,scale:1,body:'spitter',pal:P('#7f93a8','#a8f0ff','#bff6ff'),keep:7,moves:[{type:'spit',dmg:13,range:11,windup:.85,recover:.8,color:'#bff6ff',min:3}]},
 // Flare wyverns (painted skins by Justin Nichol): a brood of the boreal fracture and its matriarch
 frostWyvern:{name:'Serpe da Geada',hp:75,speed:3,radius:.8,scale:1,body:'winged',model:'wyvern',pal:P('#c8d8e8','#a8f0ff'),keep:6,fly:1,moves:[
  {type:'spit',dmg:13,range:11,windup:.85,recover:.8,color:'#bff6ff',min:2.5},{type:'dash',dmg:15,range:7,windup:.75,recover:.9}]},
 vesper:{name:'Vésper, o Sopro Branco',hp:1300,speed:2.4,radius:1.6,scale:1,body:'winged',model:'wyvernBoss',pal:P('#d8e4ee','#8fe8ff'),boss:true,fly:1.3,moves:[
  {type:'breath',dmg:24,range:9,windup:1.1,recover:1.2,arc:.9,color:'#cff6ff'},{type:'dash',dmg:22,range:10,windup:.9,recover:1.1},{type:'marks',dmg:20,range:14,windup:1.2,recover:1,radius:1.6,count:3}]},
 // sirocco basin
 // Flare antlions: the sand hunters of the basin (hatchling, hunter, armoured)
 duneAntlion:{name:'Formiga-leão',hp:95,speed:3.1,radius:.8,scale:1,body:'skitter',model:'antlion',pal:P('#8a6a42','#ffcf6a'),moves:[{type:'bite',dmg:15,range:2.2,windup:.6,recover:.7,arc:1.4},{type:'dash',dmg:14,range:6.5,windup:.75,recover:.9}]},
 glassAntlion:{name:'Formiga-leão couraçada',hp:220,speed:1.9,radius:1.1,scale:1,body:'carapace',model:'antlionArmored',pal:P('#6a5a48','#ffc04a'),armor:.75,moves:[{type:'sweep',dmg:22,range:3,windup:1,recover:1.3,arc:2.2}]},
 dunePouncer:{name:'Larva de areia',hp:55,speed:3.7,radius:.55,scale:1,body:'skitter',model:'antlionHatchling',pal:P('#8a6a42','#ffcf6a'),moves:[{type:'dash',dmg:15,range:7.5,windup:.7,recover:.9}]},
 glassSpitter:{name:'Cuspidor vítreo',hp:60,speed:2.2,radius:.6,scale:1,body:'spitter',pal:P('#7a5a3a','#ffc04a','#ffd06a'),keep:7,moves:[{type:'spit',dmg:13,range:11,windup:.85,recover:.8,color:'#ffd06a',min:3}]},
 soterrado:{name:'O Soterrado',hp:1300,speed:2.2,radius:1.4,scale:1,body:'worm',pal:P('#6a5236','#ffb04a'),boss:true,moves:[
  {type:'burrow',dmg:28,range:20,windup:1.4,recover:1.6,radius:2.2,count:3},{type:'dash',dmg:22,range:10,windup:.9,recover:1.2},{type:'bite',dmg:24,range:3.2,windup:.8,recover:1,arc:1.4}]},
// guardian of the domain: changes pattern when its energy drops (2D: O Warden)
 warden:{name:'O Warden',hp:1800,speed:2,radius:1.5,scale:1,body:'warden',pal:P('#2e3a44','#4ff0ff'),armor:.85,boss:true,moves:[
  {type:'sweep',dmg:26,range:4.2,windup:1.05,recover:1.2,arc:2.6},{type:'slam',dmg:28,range:3.5,windup:1.1,recover:1.3,radius:4.2},{type:'marks',dmg:22,range:16,windup:1.2,recover:1,radius:1.8,count:3}],
  phase2:[{type:'fan',dmg:16,range:14,windup:.8,recover:.8,color:'#8ff4ff',count:5,min:3},{type:'dash',dmg:26,range:11,windup:.75,recover:1},{type:'marks',dmg:24,range:16,windup:.9,recover:.8,radius:1.8,count:5}]},
} satisfies Record<string,Spec>;
export type SpeciesId=keyof typeof SPECIES;

export interface Ctx{
 scene:T.Scene;vfx:VFX;player:T.Vector3;playerOk:()=>boolean;invuln:()=>boolean;
 damagePlayer:(d:number,from:T.Vector3,close?:boolean)=>void;collide:(p:T.Vector3,r:number)=>void;colliders:()=>{x:number;z:number;r:number}[];   // damagePlayer close: a blow up close (bite, sweep, charge, slam)
 popText:(p:T.Vector3,s:string,c:string)=>void;sfx?:(name:string,p:T.Vector3)=>void;onKill:(c:Creature)=>void;onHit:(c:Creature,quiet:boolean)=>void;others:Creature[];
 power?:()=>number;
 crit?:()=>number;   // 1, or the multiplier of a critical hit rolled now   // damage bonus of the hero's equipment (creatures only ever take hits from the expedition)
 // rooms (shared creatures): who this creature hunts, an attack being prepared here, a hit on a creature another game keeps
 prey?:(from:T.Vector3,c:Creature)=>{p:T.Vector3;ok:boolean};
 // the tamer's beast: a second body of this game that creatures hunt and strike (null when there is none or it is down)
 beast?:()=>{p:T.Vector3}|null;hurtBeast?:(d:number,from:T.Vector3,close:boolean)=>void;
 onWind?:(c:Creature,move:number,targets:T.Vector3[],emerge:number)=>void;
 onRemoteHit?:(c:Creature,d:number,from:T.Vector3,push:number,quiet:boolean,slow:number)=>void;
}
const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
const UP=new T.Vector3(0,1,0),tmp=new T.Vector3(),tmp2=new T.Vector3();
// limb segment: a lathed, muscled taper (thick near the joint, slim toward the next one)
const segGeo=new T.LatheGeometry([[0,0],[.9,.01],[1.15,.18],[1.1,.4],[.85,.7],[.68,.92],[.55,1],[0,1]].map(([x,y])=>new T.Vector2(x,y)),12);
// ---- sculpt kit: noise-displaced volumes, curved armour scutes, clawed feet ----
const hash3=(x:number,y:number,z:number)=>{const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h);};
function vnoise(x:number,y:number,z:number){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz;const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
 const L=(a:number,b:number,t:number)=>a+(b-a)*t;
 return L(L(L(hash3(ix,iy,iz),hash3(ix+1,iy,iz),u),L(hash3(ix,iy+1,iz),hash3(ix+1,iy+1,iz),u),v),L(L(hash3(ix,iy,iz+1),hash3(ix+1,iy,iz+1),u),L(hash3(ix,iy+1,iz+1),hash3(ix+1,iy+1,iz+1),u),v),w);}
const fbm3=(x:number,y:number,z:number)=>vnoise(x,y,z)*.6+vnoise(x*2.1,y*2.1,z*2.1)*.3+vnoise(x*4.3,y*4.3,z*4.3)*.1;
const geoCache=new Map<string,T.BufferGeometry>();
function lumpGeo(r:number,amp:number,freq:number,seed:number){
 const k=[r,amp,freq,seed].join('|');let g=geoCache.get(k);if(g)return g;
 g=new T.IcosahedronGeometry(r,3);g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g);
 const p=g.attributes.position as T.BufferAttribute,v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();const d=(fbm3(n.x*freq+seed,n.y*freq+seed*.7,n.z*freq-seed)-.5)*2*amp*r;v.addScaledVector(n,d);p.setXYZ(i,v.x,v.y,v.z);}
 g.computeVertexNormals();geoCache.set(k,g);return g;
}
function lump(r:number,m:T.Material,pos:[number,number,number],sc:[number,number,number]=[1,1,1],amp=.14,freq=2.2,seed=1){const b=new T.Mesh(lumpGeo(r,amp,freq,seed),m);b.position.set(...pos);b.scale.set(...sc);b.castShadow=true;return b;}
// one curved armour plate cut from a sphere; vertex colour darkens the middle and lightens the worn rim
function scuteGeo(R:number,phi0:number,phiL:number,th0:number,thL:number,rim:string){
 const k=['sc',R,phi0,phiL,th0,thL,rim].join('|');let g=geoCache.get(k);if(g)return g;
 g=new T.SphereGeometry(R,10,8,phi0,phiL,th0,thL);const uv=g.attributes.uv as T.BufferAttribute,p=g.attributes.position as T.BufferAttribute,c=new T.Color(rim),col:number[]=[],v=new T.Vector3();
 for(let i=0;i<uv.count;i++){const u=uv.getX(i),w=uv.getY(i),e=Math.min(u,1-u,w,1-w);
  // bulge the plate's middle outward so each scute reads as a separate shield
  v.fromBufferAttribute(p,i);v.multiplyScalar(1+Math.sin(Math.min(1,e*2.2)*Math.PI/2)*.13);p.setXYZ(i,v.x,v.y,v.z);
  const seam=Math.min(1,e/.05),band=1-Math.min(1,Math.abs(e-.11)/.07),f=.35+.65*seam;const w2=band*.75;col.push((1+(c.r-1)*w2)*f,(1+(c.g-1)*w2)*f,(1+(c.b-1)*w2)*f);}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();geoCache.set(k,g);return g;
}
// a dome of overlapping scutes (2D carapace / hollow shells)
function shell(body:T.Group,m:T.Material,R:number,pos:[number,number,number],sc:[number,number,number],rows:number,rim:string,seed=0,o:{cover?:number;gap?:number}={}){
 const cover=o.cover??.5,gap=o.gap??1.12,key=['shell',R,rows,rim,seed,cover,gap].join('|');
 let geo=geoCache.get(key);
 if(!geo){
  // every scute slightly turned so the armour never reads as a grid; merged into one mesh per shell
  const parts:T.BufferGeometry[]=[],mt=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion();let k=0;
  for(let r=0;r<rows;r++){const th0=r/rows*Math.PI*cover,thL=Math.PI*cover/rows*(gap>1?1.2:gap),n=Math.max(1,Math.round(3+Math.min(r,rows-1-r*(cover>.6?1:0))*1.7+(cover>.6?2:0)));
   for(let i=0;i<n;i++){const ph=(i+(r%2)*.5)/n*Math.PI*2+seed,pl=Math.PI*2/n*gap;k++;
    const j=(x:number)=>(hash3(k,seed,x)-.5);e.set(j(1)*.22,j(2)*.3,j(3)*.22);q.setFromEuler(e);mt.compose(new T.Vector3(),q,new T.Vector3(1,1,1));
    parts.push(scuteGeo(R*(1+.02*r),ph,pl,th0,thL,rim).clone().applyMatrix4(mt));}}
  geo=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g))!;geoCache.set(key,geo);
 }
 const sm=new T.Mesh(geo,m);sm.position.set(...pos);sm.scale.set(...sc);sm.castShadow=true;sm.receiveShadow=true;body.add(sm);
 return sm;
}
function clawGeo(){let g=geoCache.get('claw');if(g)return g;
 const parts:T.BufferGeometry[]=[];
 const pad=new T.SphereGeometry(1,10,8);pad.scale(1,.55,1.3);pad.translate(0,.3,.15);parts.push(pad);
 for(const x of[-.55,0,.55]){const c=new T.ConeGeometry(.28,1.2,7);c.translate(0,.6,0);c.rotateX(Math.PI/2+.5);c.translate(x,.35,.9);parts.push(c);}
 for(const q of parts){q.deleteAttribute('uv');}
 g=mergeGeometries(parts.map(q=>q.index?q.toNonIndexed():q))!;g.computeVertexNormals();geoCache.set('claw',g);return g;}
// skin: object-space bumps and blotches + a rim of the creature's glow colour so silhouettes read on dark ground
function skin(m:T.MeshStandardMaterial,rim:string,bump=.6,freq=6,o:{veins?:string;lichen?:string;cells?:number}={}){
 m.onBeforeCompile=sh=>{
  sh.uniforms.uRim={value:new T.Color(rim)};sh.uniforms.uBump={value:bump};sh.uniforms.uFreq={value:freq};sh.uniforms.uVein={value:new T.Color(o.veins??'#000000')};sh.uniforms.uLichen={value:new T.Color(o.lichen??'#000000')};sh.uniforms.uCell={value:o.cells??.7};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vWN;attribute float ao;varying float vAO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=ao;vOP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vOP;varying vec3 vWN;varying float vAO;uniform vec3 uRim;uniform float uBump;uniform float uFreq;uniform vec3 uVein;uniform vec3 uLichen;uniform float uCell;
   float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float skinH(vec3 p){return n3(p)*.7+n3(p*2.2)*.3;}
   // scales and plates: distance to the nearest cell border (3D Voronoi)
   float cells(vec3 p){vec3 i=floor(p),f=fract(p);float d1=8.,d2=8.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(h3(i+g),h3(i+g+17.3),h3(i+g+31.7));float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
    return d2-d1;}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 cq=vOP*uFreq*2.4;float cb=cells(cq);float caa=uCell*(1.-smoothstep(.1,.35,length(fwidth(cq))));float seam=(1.-smoothstep(.0,.07,cb))*caa;
    float hh=skinH(vOP*uFreq)*.85+smoothstep(0.,.2,cb)*.25*caa;vec3 vp=-vViewPosition;vec3 dpx=dFdx(vp),dpy=dFdy(vp);float dhx=dFdx(hh),dhy=dFdy(hh);
    vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 gr=sign(det)*(dhx*r1+dhy*r2);
    normal=normalize(abs(det)*normal-gr*uBump);
    float blot=n3(vOP*uFreq*.35);diffuseColor.rgb*=mix(.82,1.1,blot)*mix(.72,1.,smoothstep(.25,.6,hh));
    // depth: dark seams between scales, darker belly and lighter back, pale worn edges, uneven gloss
    diffuseColor.rgb*=1.-seam*.28;
    float upL=smoothstep(-.75,.65,vWN.y);diffuseColor.rgb*=mix(.52,1.08,upL);
    // painted light: warm on top, cool and a touch more saturated in the shade, dark in the contact creases
    diffuseColor.rgb*=mix(vec3(.84,.88,1.08),vec3(1.07,1.02,.93),upL);diffuseColor.rgb*=mix(.32,1.,vAO);
    float edge=clamp(length(fwidth(vNormal))*6.,0.,1.);diffuseColor.rgb+=edge*.07*(1.-seam);
    roughnessFactor=clamp(roughnessFactor*mix(.65,1.3,n3(vOP*uFreq*1.7+11.))+seam*.25,.04,1.);
    float li=smoothstep(.64,.72,n3(vOP*uFreq*1.1+7.));diffuseColor.rgb=mix(diffuseColor.rgb,uLichen,li*step(.01,uLichen.r+uLichen.g+uLichen.b)*.85);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uRim*pow(fr,3.)*.45;
    float vr=1.-abs(n3(vOP*uFreq*.45+3.)*2.-1.);totalEmissiveRadiance+=uVein*pow(vr,10.)*2.2;}`);
 };
 m.customProgramCacheKey=()=>'skin'+bump+freq+(o.veins?'v':'')+(o.lichen?'l':'')+(o.cells??.7);return m;
}
function orient(m:T.Mesh,a:T.Vector3,b:T.Vector3,r:number){const d=tmp.copy(b).sub(a),l=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(UP,d.normalize());m.scale.set(r,l,r);}

interface Leg{hip:T.Vector3;out:T.Vector3;len:number;phase:number;up:T.Mesh;low:T.Mesh;r:number;knee:number;foot:T.Mesh}
interface Look{mixer?:T.AnimationMixer;acts?:Partial<Record<Motion,T.AnimationAction>>;cur?:string;chitin:T.MeshStandardMaterial;glow:T.MeshStandardMaterial;body:T.Group;legs:Leg[];sac?:T.Mesh;mandibles?:T.Mesh[];height:number;wings?:T.Object3D[];arms?:T.Object3D[];segs?:T.Mesh[];halo?:T.Object3D[];limbs?:T.Object3D[]}
type Pal=Spec['pal'];
function chitin(p:Pal){const m=skin(new T.MeshStandardMaterial({color:p.c,roughness:p.wet?.22:.55,metalness:p.wet?.1:.12,emissive:'#000000',emissiveIntensity:1}),p.g,.3,3.2,{cells:1});m.userData.chitin=true;return m;}
// limbs and claws: a paler, horny tone like the 2D creatures' legs
function horn(c:string){return skin(new T.MeshStandardMaterial({color:c,roughness:.6,metalness:.05}),'#000000',.25,4,{cells:.3});}
function plates(c:string,rim:string){const m=skin(new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.15,vertexColors:true}),rim,.2,3,{cells:.4});return m;}
function glowMat(color:string,i=1.6){const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:i,roughness:.3});m.userData.glow=true;return m;}
// ink outline (inverted hull): a dark back-face shell pushed out along the normals, about the same width on screen
// at any distance, so every creature reads as a drawn silhouette like the 2D art
const inkMats=new Map<string,T.MeshBasicMaterial>();
function inkMat(color:string,w=.0032){const key=color+'|'+w;let m=inkMats.get(key);if(m)return m;
 m=new T.MeshBasicMaterial({color,side:T.BackSide});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
  vec3 inkN=normalize(normalMatrix*inkNormal);mvPosition.xyz+=inkN*INK_W*max(2.,-mvPosition.z);gl_Position=projectionMatrix*mvPosition;`).replace('#include <common>','#include <common>\n#define INK_W '+w.toFixed(5)+'\nattribute vec3 inkNormal;');};
 m.customProgramCacheKey=()=>'ink'+w;inkMats.set(key,m);return m;}
// outline direction: the normal averaged over every corner sharing a position, so hard edges do not open cracks
function inkNormals(g:T.BufferGeometry){
 if(g.attributes.inkNormal)return;const P=g.attributes.position,N=g.attributes.normal,acc=new Map<string,T.Vector3>(),keys:string[]=[];
 const v=new T.Vector3(),n=new T.Vector3();
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const k=Math.round(v.x*1e4)+'_'+Math.round(v.y*1e4)+'_'+Math.round(v.z*1e4);keys.push(k);n.fromBufferAttribute(N,i);const a=acc.get(k);if(a)a.add(n);else acc.set(k,n.clone());}
 const out=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const a=acc.get(keys[i])!.clone().normalize();out[i*3]=a.x;out[i*3+1]=a.y;out[i*3+2]=a.z;}
 g.setAttribute('inkNormal',new T.BufferAttribute(out,3));
}
// w: outline width per metre of distance (thicker where the picture is drawn at a low resolution, as on phones)
export function ink(root:T.Object3D,color='#0d0a0c',w=.0032){
 const list:T.Mesh[]=[];root.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh||m.userData.ink||Array.isArray(m.material))return;const mat=m.material as T.Material;
  if(mat.transparent||mat.userData.glow||!m.geometry.attributes.normal)return;list.push(m);});
 const mat=inkMat(color,w);
 for(const m of list){inkNormals(m.geometry);const sk=m as T.SkinnedMesh;const o=sk.isSkinnedMesh?new T.SkinnedMesh(m.geometry,mat):new T.Mesh(m.geometry,mat);if(sk.isSkinnedMesh)(o as unknown as T.SkinnedMesh).bind(sk.skeleton,sk.bindMatrix);o.userData.ink=true;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=m.frustumCulled;m.add(o);}
}
function ball(r:number,m:T.Material,p:[number,number,number],s:[number,number,number]=[1,1,1]){const b=new T.Mesh(m.userData.chitin?lumpGeo(r,.08,2.4,r*7):new T.SphereGeometry(r,18,12),m);b.position.set(...p);b.scale.set(...s);b.castShadow=true;return b;}
function cone(r:number,h:number,m:T.Material,p:[number,number,number],rot:[number,number,number]){const c=new T.Mesh(new T.ConeGeometry(r,h,7),m);c.position.set(...p);c.rotation.set(...rot);c.castShadow=true;return c;}
function addLegs(g:T.Group,m:T.Material,defs:[number,number,number,number,number][],r:number,knee:number,clawM?:T.Material):Leg[]{
 return defs.map(([x,y,z,ang,len],i)=>{const up=new T.Mesh(segGeo,m),low=new T.Mesh(segGeo,m),foot=new T.Mesh(clawGeo(),clawM??m);up.castShadow=low.castShadow=foot.castShadow=true;foot.scale.setScalar(r*1.1);g.parent!.add(up,low,foot);
  return {hip:new T.Vector3(x,y,z),out:new T.Vector3(Math.cos(ang),0,Math.sin(ang)),len,phase:(i%2)*Math.PI+(i>2?Math.PI:0),up,low,r,knee,foot};});
}
const six=(x:number,y:number,z:number,len:number):[number,number,number,number,number][]=>[[x,y,z,.45,len],[x*1.1,y,0,0,len*1.1],[x,y,-z*.8,-.45,len],[-x,y,z,Math.PI-.45,len],[-x*1.1,y,0,Math.PI,len*1.1],[-x,y,-z*.8,Math.PI+.45,len]];
const four=(x:number,y:number,z:number,len:number,back=len):[number,number,number,number,number][]=>[[x,y,z,.55,len],[-x,y,z,Math.PI-.55,len],[x,y,-z,-.5,back],[-x,y,-z,Math.PI+.5,back]];

// Hollow (2D: hollow-v3): a squat rock-turtle of stacked violet plates, a gold-rimmed socket glowing on its back, pale clawed legs
function buildCrawler(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g),body=new T.Group();root.add(body);const pl=plates(p.c,'#8a7aa8'),hn=horn('#cdb48c');
 body.add(lump(.55,ch,[0,.55,0],[1,.6,1.15],.12,2,3));
 shell(body,pl,.62,[0,.5,-.05],[1.05,.95,1.2],3,'#b8a8d0',.4);
 const rim=new T.Mesh(new T.TorusGeometry(.2,.055,10,24),new T.MeshStandardMaterial({color:'#c89a50',roughness:.35,metalness:.7}));rim.position.set(.05,1.08,.05);rim.rotation.x=-1.2;body.add(rim);
 body.add(ball(.16,gl,[.05,1.06,.07],[1,.55,1]));
 const head=lump(.22,ch,[0,.5,.78],[1,.75,1],.15,3,5);body.add(head);
 const mand:T.Mesh[]=[];for(const s of[-1,1]){const c=new T.Mesh(clawGeo(),hn);c.scale.setScalar(.12);c.position.set(s*.12,.38,.9);c.rotation.set(0,s*.35,0);body.add(c);mand.push(c);body.add(ball(.04,gl,[s*.1,.6,.95]));}
 body.add(cone(.09,.35,ch,[0,.95,-.55],[-1.2,0,0]));
 return {chitin:ch,glow:gl,body,legs:addLegs(body,hn,four(.45,.45,.42,.62),.15,.22,hn),mandibles:mand,height:1.2};
}
// Saltador (2D: dante-skitter): a lean jumper, segmented back, long hind legs
function buildSkitter(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,2),body=new T.Group();root.add(body);const hn=horn('#b8a07a');
 body.add(lump(.28,ch,[0,.62,0],[1,.75,1.35],.15,2.5,31));body.add(lump(.18,ch,[0,.66,.42],[1,.85,1.1],.15,3,32));
 shell(body,plates(p.c,p.g),.3,[0,.62,-.05],[1,.9,1.4],2,p.g,.3);
 for(const s of[-1,1])body.add(ball(.04,gl,[s*.08,.72,.56]));
 body.add(cone(.08,.7,ch,[0,.72,-.55],[-1.9,0,0]));
 deco(body,p,.22,.82,5);
 return {chitin:ch,glow:gl,body,legs:addLegs(body,hn,four(.18,.58,.22,.62,1.0),.07,.42,hn),height:.9};
}
// Cuspidor (2D: dante-spitter): lumpy hide, a translucent egg-sac on the back studded with crystals, a frilled mouth
function buildSpitter(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,1.3),body=new T.Group();root.add(body);const hn=horn('#8a9a6a');
 body.add(lump(.5,ch,[0,.7,.1],[1,.75,1.25],.16,2.4,9));
 const sacM=new T.MeshStandardMaterial({color:p.s??p.g,emissive:p.s??p.g,emissiveIntensity:.18,roughness:.15,transparent:true,opacity:.92});
 const sac=lump(.42,sacM,[0,1.12,-.25],[1,.85,1.2],.12,3,4);body.add(sac);
 const cry=new T.MeshStandardMaterial({color:'#6a4a9a',emissive:'#8a5adf',emissiveIntensity:.5,roughness:.2,flatShading:true});
 for(let i=0;i<7;i++){const a=i*2.1,d=new T.Vector3(Math.cos(a)*.6,.8,Math.sin(a)*.5-.2).normalize();const c=new T.Mesh(new T.OctahedronGeometry(.09,0),cry);c.scale.set(1,2,1);c.position.set(d.x*.42,1.12+d.y*.3,-.25+d.z*.42);c.quaternion.setFromUnitVectors(UP,d);body.add(c);}
 const head=lump(.3,ch,[0,.75,.75],[1,.85,1],.18,3,2);body.add(head);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const f=cone(.06,.26,horn('#e08a6a'),[Math.cos(a)*.16,.78+Math.sin(a)*.14,1.02],[Math.PI/2+Math.sin(a)*.5,0,-Math.cos(a)*.5]);body.add(f);}
 body.add(ball(.08,gl,[0,.78,1.04]));
 deco(body,p,.42,.95,6);
 return {chitin:ch,glow:gl,body,legs:addLegs(body,hn,four(.42,.52,.34,.7),.15,.25,hn),sac,height:1.5};
}
// Casco Errante (2D: carapace-v1): domed shell of olive scutes with orange seams, pale muscular limbs, two heavy pincers
function buildCarapace(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,1.4),body=new T.Group();root.add(body);
 const pl=plates(p.c,p.g),hn=horn('#c8b49a');
 body.add(lump(.85,horn('#8a6a7a'),[0,.62,0],[1.05,.55,1.2],.1,2.5,2));
 shell(body,pl,1,[0,.55,-.1],[1.1,.85,1.3],4,p.g,.2);
 body.add(lump(.34,hn,[0,.55,1.2],[1.1,.8,1],.18,3,7));
 for(const s of[-1,1])body.add(ball(.05,gl,[s*.14,.66,1.5]));
 // pincers: a thick forearm lump and a claw pair
 const arms:T.Object3D[]=[];
 for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.75,.55,.95);body.add(a);
  a.add(lump(.26,hn,[0,0,.25],[1,1,1.6],.15,3,s+4));
  const c=new T.Mesh(clawGeo(),hn);c.scale.set(.42,.42,.55);c.position.set(0,-.15,.55);a.add(c);arms.push(a);}
 deco(body,p,.85,1.25,p.v==='ice'?9:7);
 return {chitin:ch,glow:gl,body,legs:addLegs(body,hn,four(.78,.42,.5,.85,.9),.24,.26,hn),arms,height:1.6};
}
// Rasga-brasa (2D: ember-hound): a low, muscled beast with black rock plates along its spine, lava glowing in the seams
function buildHound(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,2.2),body=new T.Group();root.add(body);const rock=skin(new T.MeshStandardMaterial({color:'#221c1c',roughness:.45,metalness:.2}),p.g,.5,8),hn=horn('#3a2a26');
 body.add(lump(.42,ch,[0,.68,.15],[.95,.75,1.55],.14,2.4,11));
 body.add(lump(.36,ch,[0,.72,.62],[1.05,.85,.9],.14,2.6,12));
 const head=lump(.26,ch,[0,.7,1.05],[.9,.75,1.3],.16,3,13);body.add(head);
 const jaw=lump(.18,hn,[0,.52,1.2],[1,.5,1.4],.12,3,14);body.add(jaw);
 body.add(ball(.08,gl,[0,.58,1.3],[1.6,.5,1.2]));for(const s of[-1,1])body.add(ball(.035,gl,[s*.12,.78,1.32]));
 for(let i=0;i<7;i++){const z=.9-i*.26,h=.18+Math.sin(i/6*Math.PI)*.22;for(const s of[-1,1]){const c=cone(.07,h+.1,rock,[s*.1,.98-Math.abs(i-3)*.02,z],[-.5,0,s*.35]);body.add(c);}body.add(ball(.05,gl,[0,.92,z],[1.2,.5,1.6]));}
 for(let i=0;i<5;i++)body.add(lump(.14-i*.022,ch,[0,.72-i*.02,-.45-i*.24],[1,1,1.3],.15,3,20+i));
 body.add(cone(.05,.3,rock,[0,.7,-1.6],[-1.7,0,0]));
 return {chitin:ch,glow:gl,body,legs:addLegs(body,ch,[[.3,.62,.6,1.35,.55],[-.3,.62,.6,Math.PI-1.35,.55],[.28,.62,-.4,-1.45,.5],[-.28,.62,-.4,Math.PI+1.45,.5]],.16,.06,hn),mandibles:[jaw],height:1.1};
}
// Vigia das Margens: a broad, wet salamander of the river banks with a low crest and glowing spots
function buildAmphibian(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,1.2),body=new T.Group();root.add(body);const belly=horn('#c8b890');
 body.add(lump(.5,ch,[0,.45,0],[1.1,.5,1.6],.1,2.2,91));body.add(lump(.4,belly,[0,.32,.05],[1.05,.35,1.4],.08,2,92));
 const head=lump(.36,ch,[0,.48,.82],[1.35,.55,1],.1,2.4,93);body.add(head);
 for(const s of[-1,1]){body.add(lump(.1,ch,[s*.3,.66,.86],[1,1,1],.1,3,94+s));body.add(ball(.055,gl,[s*.31,.7,.92]));}
 for(let i=0;i<7;i++)body.add(cone(.06,.2-Math.abs(i-3)*.02,ch,[0,.7-Math.abs(i-2)*.01,.5-i*.22],[-.3,0,0]));
 for(let i=0;i<10;i++)body.add(ball(.035,gl,[Math.sin(i*2.3)*.38,.62,.45-i*.12]));
 for(let i=0;i<6;i++){const k=i/5;body.add(lump(.22-k*.16,ch,[Math.sin(k*2)*.2,.38-k*.15,-.9-i*.32],[1,.7,1.3],.1,3,98+i));}
 const arm=lump(.12,ch,[0,.36,1.12],[1.6,.4,.8],.1,3,105);body.add(arm);
 return {chitin:ch,glow:gl,body,legs:addLegs(body,ch,four(.5,.42,.45,.62),.13,.18,belly),mandibles:[arm],height:1};
}
// Espinhante (2D: dante-thorn): an upright raptor of olive bark, beaked head, violet throat sac, orange-tipped quills, curled spiked tail
function buildThorn(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,2),body=new T.Group();root.add(body);const hn=horn('#d8cfb0'),bark=skin(new T.MeshStandardMaterial({color:'#5a6236',roughness:.7}),p.g,.4,3.5);
 const tip=new T.MeshStandardMaterial({color:'#e8902a',emissive:'#ff8a1a',emissiveIntensity:.6,roughness:.4});
 body.add(lump(.34,bark,[0,1.25,-.05],[1,1.25,.9],.16,2.6,61));
 body.add(lump(.28,bark,[0,.95,-.15],[1.05,.8,1],.16,2.6,62));
 const sac=lump(.2,new T.MeshStandardMaterial({color:'#7a5ad8',emissive:'#8a5aff',emissiveIntensity:.5,roughness:.2,transparent:true,opacity:.9}),[0,1.45,.22],[1,1.2,.8],.1,3,63);body.add(sac);
 body.add(lump(.2,hn,[0,1.78,.18],[.9,.85,1.3],.12,3,64));
 body.add(cone(.08,.32,hn,[0,1.72,.45],[Math.PI/2+.5,0,0]));
 for(const s of[-1,1])body.add(ball(.035,glowMat('#ffb030',2),[s*.1,1.82,.3]));
 for(let i=0;i<7;i++){const a=(i-3)*.28,len=.7+Math.abs(Math.sin(i*1.7))*.3;const d=new T.Vector3(Math.sin(a)*.6,1,-.55).normalize();
  const q=cone(.045,len,bark,[Math.sin(a)*.12+d.x*len*.5,1.5+d.y*len*.5,-.25+d.z*len*.5],[0,0,0]);q.quaternion.setFromUnitVectors(UP,d);body.add(q);
  const t=cone(.05,.16,tip,[Math.sin(a)*.12+d.x*(len+.05),1.5+d.y*(len+.05),-.25+d.z*(len+.05)],[0,0,0]);t.quaternion.setFromUnitVectors(UP,d);body.add(t);}
 for(let i=0;i<9;i++){const k=i/8,a=k*Math.PI*1.4;const x=0,y=.75-Math.sin(a)*.35+k*.25,z=-.4-Math.sin(a*.7)*.9-k*.2;body.add(lump(.13-k*.08,bark,[x,y,z],[1,1,1.2],.15,3,70+i));
  if(i%2===0)body.add(cone(.03,.16,tip,[x,y+.12,z],[-.3,0,0]));}
 const arms:T.Object3D[]=[];for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.25,1.3,.12);body.add(a);a.add(lump(.07,bark,[0,-.15,.05],[1,2.2,1],.15,3,80+s));a.add(cone(.025,.12,hn,[0,-.34,.1],[Math.PI*.7,0,0]));arms.push(a);}
 return {chitin:ch,glow:gl,body,legs:addLegs(body,bark,[[.16,.85,-.1,1.15,.5],[-.16,.85,-.1,Math.PI-1.15,.5]],.11,.12,hn),arms,height:2};
}
function buildGolem(root:T.Group,p:Pal):Look{
 const ch=skin(new T.MeshStandardMaterial({color:'#6e5040',roughness:.85,metalness:.05}),p.g,.45,1.6,{veins:p.g});ch.userData.chitin=true;
 const slab=skin(new T.MeshStandardMaterial({color:'#7a5a46',roughness:.8,metalness:.05,vertexColors:true}),p.g,.5,2.2);
 const gl=glowMat(p.g,2.4),magma=glowMat('#ff5a10',1.6),body=new T.Group();root.add(body);
 const R=(r:number,pos:[number,number,number],sc:[number,number,number],seed:number,to:T.Object3D=body)=>{const m=lump(r,ch,pos,sc,.22,1.5,seed);to.add(m);return m;};
 const molten=(r:number,pos:[number,number,number],sc:[number,number,number],rows:number,to:T.Group=body,seed=0)=>{to.add(lump(r*.9,magma,pos,sc,.1,2,seed+90));shell(to,slab,r,pos,sc,rows,'#3a2a22',seed,{cover:1,gap:.86});};
 R(.7,[0,1.75,0],[1.25,.6,.95],1);
 molten(1.05,[0,2.75,.05],[1.35,1.05,1],5,body,1);
 R(.62,[0,3.55,0],[1.75,.6,1.15],3);
 for(const s of[-1,1])molten(.45,[s*.95,3.6,0],[1,1.05,1.1],3,body,4+s);
 R(.36,[0,3.62,.62],[1.05,.85,1],6);
 for(const s of[-1,1])body.add(ball(.07,gl,[s*.15,3.7,.92]));
 body.add(ball(.28,gl,[0,2.85,1.05],[1,1.1,.35]));
 const arms:T.Object3D[]=[];
 for(const s of[-1,1]){const a=new T.Group();a.position.set(s*1.5,3.35,0);body.add(a);
  R(.48,[0,-.55,0],[.95,1.4,.95],10+s,a);R(.5,[0,-1.35,.08],[1,1.3,1],12+s,a);molten(.66,[0,-2.1,.15],[1.05,.95,1.05],3,a,14+s);arms.push(a);}
 return {chitin:ch,glow:gl,body,legs:addLegs(body,ch,[[.62,1.5,0,-.15,1.2],[-.62,1.5,0,Math.PI+.15,1.2]],.42,.1,ch),arms,height:4.3};
}
function buildWinged(root:T.Group,p:Pal):Look{
 const dark=skin(new T.MeshStandardMaterial({color:'#2e4a5a',roughness:.45,metalness:.2}),p.g,.35,4);dark.userData.chitin=true;
 const pl=plates('#e6eef4','#8fb8d0'),hn=horn('#20262c'),gl=glowMat(p.g,2),body=new T.Group();root.add(body);
 const ch=pl;
 body.add(lump(.6,dark,[0,1.2,0],[1,.85,1.7],.12,2.4,41));body.add(lump(.5,dark,[0,1.35,.85],[1.05,1,1],.12,2.4,42));
 shell(body,pl,.55,[0,1.3,-.15],[1.15,.85,1.9],2,'#9fc8e0',.3);
 const neck=[[0,1.75,1.25,.32],[0,2.05,1.55,.28],[0,2.25,1.85,.26]] as const;
 neck.forEach(([x,y,z,r],i)=>body.add(lump(r,i===2?pl:dark,[x,y,z],[1,1,1.15],.12,2.6,43+i)));
 body.add(lump(.3,ch,[0,2.35,2.15],[.9,.75,1.35],.1,2.8,47));
 body.add(cone(.1,.42,hn,[0,2.25,2.55],[Math.PI/2+.45,0,0]));
 for(const s of[-1,1]){body.add(ball(.05,gl,[s*.15,2.45,2.3]));for(let k=0;k<3;k++)body.add(cone(.05,.45-k*.08,pl,[s*(.12+k*.05),2.55-k*.02,2.0-k*.15],[-1.1,0,s*(.4+k*.15)]));}
 // tail: scaled segments curling up behind
 for(let i=0;i<8;i++){const k=i/7;body.add(lump(.3-k*.2,i%2?pl:dark,[Math.sin(k*2.2)*.35,1.0+Math.pow(k,2)*.45,-1.2-i*.42],[1,1,1.3],.12,3,50+i));}
 // feathered wings: a fan of long white blades per side
 const fm=skin(new T.MeshStandardMaterial({color:'#d8e6f0',roughness:.4,metalness:.15,side:T.DoubleSide}),p.g,.2,5);
 const wings:T.Object3D[]=[];
 for(const s of[-1,1]){const w=new T.Group();w.position.set(s*.45,1.8,.35);body.add(w);
  for(let k=0;k<7;k++){const len=1.2+k*.28,f=new T.Mesh(new T.ConeGeometry(.16,len,6),fm);f.geometry.translate(0,len/2,0);f.scale.set(1,1,.22);
   f.rotation.set(0,0,-s*(1.25-k*.08));f.rotation.y=s*(-.3+k*.13);f.position.set(s*(.05+k*.05),k*.02,-k*.12);f.castShadow=true;w.add(f);}
  wings.push(w);}
 return {chitin:dark,glow:gl,body,legs:addLegs(body,dark,four(.45,1.0,.75,1.05),.16,.28,hn),wings,height:2.8};
}
// O Soterrado (2D: soterrado-v1): a giant sand crab of overlapping golden scales, maroon flesh, dark scythe claws; it burrows
function buildWorm(root:T.Group,p:Pal):Look{
 const ch=chitin(p),gl=glowMat(p.g,2),body=new T.Group();root.add(body);
 const pl=plates('#8a5a2a','#c8883a'),sand=skin(new T.MeshStandardMaterial({color:'#8a5e30',roughness:.55,metalness:.1}),'#ffcf7a',.35,3),flesh=skin(new T.MeshStandardMaterial({color:'#5a1e22',roughness:.5}),'#ff6a3a',.4,4),dark=horn('#2a1e1a');
 body.add(lump(1.1,flesh,[0,1.05,0],[1.2,.6,1.3],.12,2,111));
 shell(body,pl,1.25,[0,1.1,-.1],[1.25,.8,1.35],4,'#d89a48',.5);
 for(let i=0;i<9;i++){const a=(i/9)*Math.PI*2;body.add(cone(.14,.7,dark,[Math.cos(a)*.9,2.0-Math.abs(Math.sin(a))*.15,Math.sin(a)*.8-.2],[-.6*Math.sin(a),0,.6*Math.cos(a)]));}
 body.add(lump(.5,sand,[0,1.0,1.35],[1.4,.7,.9],.12,2.5,112));
 for(const s of[-1,1])body.add(ball(.09,gl,[s*.3,1.18,1.75]));
 for(let k=0;k<6;k++)body.add(cone(.05,.25,dark,[(k-2.5)*.12,.82,1.75],[Math.PI*.55,0,0]));
 const arms:T.Object3D[]=[];
 for(const s of[-1,1]){const a=new T.Group();a.position.set(s*1.3,1.0,1.1);body.add(a);
  a.add(lump(.4,sand,[s*.1,0,.3],[1,.9,1.6],.15,2.5,115+s));
  const c=new T.Mesh(clawGeo(),dark);c.scale.set(.42,.42,.7);c.position.set(s*.15,-.15,.85);a.add(c);arms.push(a);}
 return {chitin:ch,glow:gl,body,legs:addLegs(body,sand,six(1.0,.95,.75,1.5),.2,.55,dark),arms,height:2.4};
}
// sculpted models (Blender, scripts/asset-tools/3d-new/make_*.py) preloaded by the game
export const MODELS:Record<string,T.Object3D>={};
export const ANIMS:Record<string,T.AnimationClip[]>={};
// sculpted, textured and animated creatures (see public/assets/3d-new/creatures/CREDITS.md):
// fit = size in metres along 'by'; clips map game motions to the model's clips or to frame ranges of a single action
export type Motion='idle'|'move'|'run'|'attack'|'hit'|'death'|'jump';
export type ModelId='pCat'|'pMush'|'pBirb'|'spider'|'antlion'|'antlionArmored'|'antlionHatchling'|'wyvern'|'wyvernBoss'|'qAlien'|'qFrog'|'qSquidle'|'qDino'|'qSpiky'|'qDragon'|'qDemon'|'qBrute'|'qAlpaking'|'qYeti';
// Quaternius Ultimate Monsters (CC0): three rig families share clip names
const QF:Partial<Record<Motion,string>>={idle:'Flying_Idle',move:'Fast_Flying',run:'Fast_Flying',attack:'Headbutt',hit:'HitReact',death:'Death'};
const QB:Partial<Record<Motion,string>>={idle:'Idle',move:'Walk',run:'Run',attack:'Punch',hit:'HitReact',death:'Death'};
const QC:Partial<Record<Motion,string>>={idle:'Idle',move:'Walk',run:'Walk',attack:'Bite_Front',hit:'HitRecieve',death:'Death',jump:'Jump'};
const ANT:Partial<Record<Motion,[number,number]>>={idle:[0,3],move:[4,11],run:[4,11],attack:[12,15],hit:[16,18],death:[16,23]};
export const MODEL_DEF:Record<ModelId,{file:string;fit:number;by:'len'|'h';clips:Partial<Record<Motion,string|[number,number]>>;skin?:string;tint?:string;detail?:boolean;attackSpeed?:number;menace?:boolean;hue?:string;hueMix?:number}>={
 // the Domador's companions (Quaternius Ultimate Monsters, CC0): beasts that live nowhere else on the map
 pCat:{file:'q/cat',fit:.85,by:'h',clips:QC,menace:true,hue:'#58703c',hueMix:.6},
 pMush:{file:'q/mushnub_evolved',fit:1.0,by:'h',clips:QC,menace:true,hue:'#a08450',hueMix:.35},
 pBirb:{file:'q/birb',fit:.8,by:'h',clips:QC,menace:true,hue:'#9cc4dc',hueMix:.3},
 qAlien:{file:'q/alien',fit:1.5,by:'len',clips:QC,menace:true},
 qFrog:{file:'q/frog',fit:1.6,by:'h',clips:QB,menace:true},
 qSquidle:{file:'q/squidle',fit:1.5,by:'h',clips:QF,menace:true},
 qDino:{file:'q/dino',fit:2.2,by:'h',clips:QB,menace:true},
 qSpiky:{file:'q/green_spiky_blob',fit:2.3,by:'len',clips:QC,menace:true},
 qDragon:{file:'q/dragon',fit:2.2,by:'len',clips:QF,menace:true},
 qDemon:{file:'q/demon',fit:1.7,by:'h',clips:QF,menace:true},
 qBrute:{file:'q/blue_demon',fit:2.7,by:'h',clips:{...QB,attack:'Weapon'},menace:true,hue:'#3e302c'},
 qAlpaking:{file:'q/alpaking_evolved',fit:1.5,by:'h',clips:QF,menace:true},
 qYeti:{file:'q/yeti',fit:2.5,by:'h',clips:QB,menace:true},
 spider:{file:'',fit:3,by:'len',clips:{idle:'Idle',move:'Walk',run:'Run',attack:'Bite',hit:'Hit',death:'Death'},tint:'#a99cc4'},
 antlion:{file:'antlion',fit:1.9,by:'len',clips:ANT,detail:true,tint:'#e8d2a8'},
 antlionArmored:{file:'antlion_armored',fit:2.6,by:'len',clips:ANT,detail:true,tint:'#d8c8b0'},
 antlionHatchling:{file:'antlion_hatchling',fit:1.2,by:'len',clips:ANT,detail:true,tint:'#f0dcb0'},
 wyvern:{file:'wyvern',fit:3.2,by:'len',clips:{idle:'Hover',move:'Fly',run:'Fly',attack:'Sting',hit:'Hit',death:'Die'},skin:'water'},
 wyvernBoss:{file:'wyvern_boss',fit:5.6,by:'len',clips:{idle:'Hover',move:'Fly',run:'Ram',attack:'Sting',hit:'Hit',death:'Die'},skin:'air'},
};
const skinTex=new Map<string,T.Texture>();
function wyvernSkin(name:string){let t=skinTex.get(name);if(!t){t=new T.TextureLoader().load(import.meta.env.BASE_URL+'assets/3d-new/creatures/wyvern_'+name+'.jpg');t.colorSpace=T.SRGBColorSpace;t.flipY=false;skinTex.set(name,t);}return t;}
const subCache=new Map<string,T.AnimationClip>();
function buildModel(root:T.Group,id:ModelId,p:Pal):Look|null{
 const D=MODEL_DEF[id],src=MODELS[id],clips=ANIMS[id];if(!src||!clips?.length)return null;
 if(!src.userData.fit){const b=new T.Box3().setFromObject(src),sz=b.getSize(new T.Vector3());src.userData.fit={k:D.fit/(D.by==='h'?sz.y:Math.max(sz.x,sz.z)),minY:b.min.y,h:sz.y};}
 const F=src.userData.fit as {k:number;minY:number;h:number};
 const m=skClone(src) as T.Group,body=new T.Group();root.add(body);body.add(m);m.scale.setScalar(F.k);m.position.y=-F.minY*F.k;
 let mat:T.MeshStandardMaterial|null=null;
 m.traverse(o=>{const me=o as T.Mesh;if(!me.isMesh)return;me.castShadow=true;me.receiveShadow=true;me.frustumCulled=false;
  const c=(me.material as T.MeshStandardMaterial).clone();if(D.skin)c.map=wyvernSkin(D.skin);if(D.tint)c.color.set(D.tint);c.envMapIntensity=.55;c.emissive=new T.Color(0);c.emissiveIntensity=1;
  // the Flare antlions only carry baked colours: the creature skin adds scales, creases and the rim of the 2D glow
  if(D.detail){ensureAO(me.geometry);skin(c,p.g,.15,2.6,{cells:0});}
  me.material=c;mat??=c;});
 if(D.menace){menace(m,p.g,{cells:.3,bump:.25,freq:2.4,hue:D.hue,hueMix:D.hueMix});mat=null;m.traverse(o=>{const me=o as T.Mesh;if(me.isMesh&&!mat){const mm=(Array.isArray(me.material)?me.material:[me.material]) as T.MeshStandardMaterial[];mat=mm.find(x=>!x.userData.glow&&!/eye/i.test(x.name))??null;}});}
 const mixer=new T.AnimationMixer(m),acts:Partial<Record<Motion,T.AnimationAction>>={};
 for(const [k,v] of Object.entries(D.clips) as [Motion,string|[number,number]][]){
  let clip:T.AnimationClip|undefined;
  if(typeof v==='string')clip=clips.find(c=>c.name===v||c.name.endsWith('|'+v));
  else{const key=id+':'+k;clip=subCache.get(key);if(!clip){clip=T.AnimationUtils.subclip(clips[0],k,v[0],v[1]+1,8);subCache.set(key,clip);}}
  if(clip)acts[k]=mixer.clipAction(clip);}
 if(!acts.idle)return null;
 return {chitin:mat!,glow:glowMat(p.g),body,legs:[],height:F.h*F.k,mixer,acts};
}
// Quaternius monsters (CC0) are flat-coloured cartoon creatures: turn them into Dante fauna — dark eyes with a glowing
// pupil in the creature's colour, muted colours, and the creature skin (scales, creases, rim light) over every surface
export function menace(root:T.Object3D,glow:string,o:{cells?:number;bump?:number;freq?:number;dim?:number;hue?:string;hueMix?:number}={}){
 const done=new Map<T.Material,T.Material>();
 root.traverse(ob=>{const me=ob as T.Mesh;if(!me.isMesh||me.userData.ink)return;
  const fix=(m0:T.Material)=>{let m=done.get(m0);if(m)return m;const c=(m0 as T.MeshStandardMaterial).clone();const n=(c.name||'').toLowerCase();
   if(/eye_white/.test(n)){c.color.set('#140c0c');c.roughness=.3;}
   else if(/gold|crown/.test(n)){c.visible=false;}
   else if(/tongue/.test(n)){c.color.set('#24080c');c.roughness=.4;}
   else if(/eye_black|pupil/.test(n)){c.color.set(glow);c.emissive=new T.Color(glow);c.emissiveIntensity=2.4;c.userData.glow=true;}
   else{const hsl={h:0,s:0,l:0};c.color.getHSL(hsl);c.color.setHSL(hsl.h,hsl.s*.72,hsl.l*(o.dim??.92));if(o.hue)c.color.lerp(new T.Color(o.hue),o.hueMix??.75);c.roughness=.62;c.metalness=.08;c.emissive=new T.Color(0);c.emissiveIntensity=1;
    ensureAO(me.geometry);skin(c,glow,o.bump??.32,o.freq??3.2,{cells:o.cells??.75});}
   c.envMapIntensity=.55;done.set(m0,c);return c;};
  me.material=Array.isArray(me.material)?me.material.map(fix):fix(me.material);});
}
// ice crystals or basalt and magma on a shell, so the regional kin of a species read differently
function deco(body:T.Group,p:Pal,R:number,y:number,n:number){
 if(!p.v)return;const ice=p.v==='ice';
 const m=ice?new T.MeshStandardMaterial({color:'#cfefff',emissive:'#5fd0ff',emissiveIntensity:.25,roughness:.08,metalness:.1,flatShading:true}):new T.MeshStandardMaterial({color:'#1a1616',roughness:.85,flatShading:true});
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2+i*.7,r=R*(.25+.55*((i*37)%10)/10),h=(ice?.5:.38)+((i*53)%10)/10*(ice?.55:.35);
  const g=ice?new T.OctahedronGeometry(.13,0):new T.CylinderGeometry(.12,.15,1,6);if(ice)g.scale(1,3.2,1);
  const c=new T.Mesh(g,m);c.position.set(Math.cos(a)*r,y+(ice?.15:h*.4),Math.sin(a)*r-.1);c.rotation.set(Math.sin(a)*.35,a,Math.cos(a)*.35);if(!ice)c.scale.y=h;c.castShadow=true;body.add(c);
  if(!ice&&i%2===0){const e=new T.Mesh(new T.BoxGeometry(.05,.05,.3),glowMat('#ff6a1a',2.2));e.position.set(Math.cos(a)*r*.8,y+.02,Math.sin(a)*r*.8-.1);e.rotation.y=a;body.add(e);}}
}
function buildWardenModel(root:T.Group,src:T.Object3D):Look{
 if(!src.userData.smoothed){src.userData.smoothed=true;src.traverse(o=>{const me=o as T.Mesh;if(!me.isMesh)return;let g=me.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);g=mergeVertices(g,1e-3);g.computeVertexNormals();me.geometry=g;});}
 const m=src.clone(true);root.add(m);const body=new T.Group();root.add(body);body.add(m);
 let stone:T.MeshStandardMaterial|null=null,core:T.MeshStandardMaterial|null=null;
 m.traverse(o=>{const me=o as T.Mesh;if(!me.isMesh)return;me.castShadow=true;me.receiveShadow=true;
  const mats=(Array.isArray(me.material)?me.material:[me.material]) as T.MeshStandardMaterial[];
  const own=mats.map(x=>{const c=x.clone();if(/core/.test(x.name))core=c;else if(/stone/.test(x.name)&&!stone)stone=c;return c;});
  me.material=Array.isArray(me.material)?own:own[0];});
 m.traverse(o=>{const me=o as T.Mesh;if(!me.isMesh)return;const ms=(Array.isArray(me.material)?me.material:[me.material]) as T.MeshStandardMaterial[];ms.forEach(x=>{x.vertexColors=false;if(/stone/.test(x.name)){x.map=null;x.color.set('#6c6244');x.roughness=.8;x.metalness=.05;skin(x,'#3a2a48',.45,2.6,{lichen:'#b86a20'});}if(/flesh/.test(x.name)){x.map=null;x.color.set('#3e2a4e');x.roughness=.55;skin(x,'#b070ff',.3,3.5);}if(/core/.test(x.name)){x.emissiveIntensity=Math.min(x.emissiveIntensity,1.6);}x.needsUpdate=true;});});
 const n=(k:string)=>m.getObjectByName(k)!;
 return {chitin:stone??new T.MeshStandardMaterial(),glow:core??glowMat(Creature.coreColor),body,legs:[],arms:[n('arm_l'),n('arm_r')],limbs:[n('leg_l'),n('leg_r')],height:4.6};
}
function buildWarden(root:T.Group,p:Pal):Look{
 if(MODELS.warden)return buildWardenModel(root,MODELS.warden);
 const ch=chitin(p),gl=glowMat(p.g,2.4),body=new T.Group();root.add(body);
 const plate=(w:number,h:number,d:number,pos:[number,number,number],rot:[number,number,number]=[0,0,0])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),ch);m.position.set(...pos);m.rotation.set(...rot);m.castShadow=true;body.add(m);return m;};
 // floating construct: no legs, a core of light held by armour plates
 body.add(ball(.55,gl,[0,2.6,0],[1,1.2,1]));
 plate(1.5,1.4,.35,[0,2.7,.45],[.15,0,0]);plate(1.5,1.4,.35,[0,2.7,-.45],[-.15,0,0]);
 for(const s of[-1,1]){plate(.35,1.5,1.1,[s*.82,2.7,0],[0,0,s*.12]);plate(.9,.3,.9,[s*.75,3.5,0],[0,0,s*.4]);}
 plate(1.1,.5,.9,[0,1.7,0],[0,0,0]);body.add(cone(.55,1.2,ch,[0,1,0],[Math.PI,0,0]));
 const head=new T.Mesh(new T.OctahedronGeometry(.45,0),ch);head.position.set(0,3.9,.1);head.scale.set(1,1.3,.9);head.castShadow=true;body.add(head);
 body.add(ball(.12,gl,[0,3.95,.48],[1.6,.6,.5]));
 const arms:T.Object3D[]=[];
 for(const s of[-1,1]){const a=new T.Group();a.position.set(s*1.25,3.2,0);body.add(a);
  const fore=new T.Mesh(new T.BoxGeometry(.35,1.5,.35),ch);fore.position.y=-.75;fore.castShadow=true;a.add(fore);
  const blade=new T.Mesh(new T.ConeGeometry(.18,1.6,4),gl);blade.position.y=-2.1;blade.rotation.x=Math.PI;a.add(blade);arms.push(a);}
 const halo:T.Object3D[]=[];
 for(let i=0;i<3;i++){const t=new T.Mesh(new T.TorusGeometry(1.1+i*.35,.04,8,48),gl);t.position.y=2.6;body.add(t);halo.push(t);}
 for(let i=0;i<8;i++){const sh=new T.Mesh(new T.OctahedronGeometry(.16,0),ch);const a=i/8*Math.PI*2;sh.position.set(Math.cos(a)*1.9,2.6,Math.sin(a)*1.9);body.add(sh);halo.push(sh);}
 return {chitin:ch,glow:gl,body,legs:[],arms,halo,height:4.6};
}
// merge the parts that never move on their own into one mesh per material (fewer draw calls per creature);
// geometry is cached per species, materials stay per creature (hit flashes, burn tint)
const bakeCache=new Map<string,T.BufferGeometry>();
// every mesh drawn with a creature skin needs an 'ao' value (1 = open) — shared limb shapes get a flat one
export function ensureAO(g:T.BufferGeometry){if(!g.attributes.ao)g.setAttribute('ao',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));}
// contact shadow baked per vertex from the other parts of the body (analytic sphere occlusion), plus the ground below:
// the hand-painted darkening where a head meets a body or a shell rests on flesh
function bakeAO(list:T.BufferGeometry[]){
 const sph=list.map(g=>{g.computeBoundingSphere();return g.boundingSphere!.clone();});
 const p=new T.Vector3(),n=new T.Vector3(),d=new T.Vector3();
 list.forEach((g,gi)=>{const P=g.attributes.position,N=g.attributes.normal,ao=new Float32Array(P.count);
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);if(N)n.fromBufferAttribute(N,i);else n.set(0,1,0);let occ=0;
   for(let j=0;j<sph.length;j++){if(j===gi)continue;const S=sph[j];d.copy(S.center).sub(p);const l=Math.max(d.length(),S.radius*.5);if(l>S.radius*3.5)continue;
    occ+=Math.max(0,n.dot(d)/l)*(S.radius*S.radius)/(l*l);}
   const ground=Math.max(0,-n.y)*(1-Math.min(1,p.y/.9))*.5;
   ao[i]=Math.max(.3,1-Math.min(1,occ*.55)-ground);}
  g.setAttribute('ao',new T.BufferAttribute(ao,1));});
}
function bakeBody(kind:string,L:Look){
 const keep=new Set<T.Object3D>([...(L.mandibles??[]),...(L.arms??[]),...(L.wings??[]),...(L.segs??[]),...(L.halo??[]),...(L.limbs??[])]);if(L.sac)keep.add(L.sac);
 const body=L.body;body.updateMatrixWorld(true);const inv=body.matrixWorld.clone().invert();
 const slots:T.Material[]=[],parts=new Map<T.Material,T.BufferGeometry[]>(),drop:T.Mesh[]=[];
 for(const c of [...body.children]){if(keep.has(c))continue;
  c.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh||Array.isArray(m.material))return;const mat=m.material as T.MeshStandardMaterial;if(mat.transparent)return;
   if(!parts.has(mat)){parts.set(mat,[]);slots.push(mat);}
   const k=kind+':'+slots.indexOf(mat);if(!bakeCache.has(k)){let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal'&&!(a==='color'&&mat.vertexColors))g.deleteAttribute(a);
    if(!g.attributes.normal)g.computeVertexNormals();
    if(mat.vertexColors&&!g.attributes.color){g=g.clone();g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));}
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));parts.get(mat)!.push(g);}
   drop.push(m);});}
 for(const m of drop)m.removeFromParent();
 if(!bakeCache.has(kind+':0'))bakeAO([...parts.values()].flat());
 slots.forEach((mat,i)=>{const k=kind+':'+i;let g=bakeCache.get(k);if(!g){const list=parts.get(mat)!;if(!list.length)return;g=mergeGeometries(list,false)!;bakeCache.set(k,g);}
  const mesh=new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;body.add(mesh);});
}
// the Domador's Simbionte (2D: dante-symbiont): a mossy hound with leaf-plate ears and violet tufts; legs pivot at the hips
export function petModel(){
 const g=new T.Group(),moss=skin(new T.MeshStandardMaterial({color:'#5a6a3a',roughness:.75}),'#7dff9e',.4,4),hide=horn('#8a8270'),leaf=plates('#6a7a3c','#9ab060'),leafS=skin(new T.MeshStandardMaterial({color:'#6a7a3c',roughness:.6}),'#7dff9e',.3,4);
 const tuft=new T.MeshStandardMaterial({color:'#9a7ad0',emissive:'#7a5ab0',emissiveIntensity:.25,roughness:.5,side:T.DoubleSide});
 g.add(lump(.3,moss,[0,.62,0],[1,.9,1.5],.12,2.4,131));shell(g,leaf,.34,[0,.66,-.05],[1,.8,1.5],2,'#c8d890',.4);
 g.add(lump(.22,moss,[0,.78,.5],[1,.95,1.1],.12,2.6,132));
 for(const s of[-1,1]){const e=cone(.08,.42,leafS,[s*.14,1.02,.4],[-.5,0,s*.5]);e.scale.z=.35;g.add(e);g.add(ball(.03,glowMat('#ffd060',2),[s*.09,.82,.7]));}
 for(let i=0;i<3;i++){const t=cone(.06,.32,tuft,[(i-1)*.05,.95,-.55],[-.9,0,(i-1)*.35]);t.scale.z=.3;g.add(t);}
 const legs:T.Object3D[]=[];
 for(const [x,z] of[[-.18,.32],[.18,.32],[-.18,-.32],[.18,-.32]]){const l=new T.Group();l.position.set(x,.58,z);
  l.add(lump(.11,hide,[0,-.12,0],[1,1.6,1.1],.12,3,140+x*10+z));l.add(lump(.07,hide,[0,-.38,.03],[1,1.6,1],.12,3,150+x*10+z));
  const paw=new T.Mesh(clawGeo(),hide);paw.scale.setScalar(.1);paw.position.set(0,-.56,.02);l.add(paw);g.add(l);legs.push(l);}
 g.traverse(o=>{const m=o as T.Mesh;m.castShadow=true;if(m.isMesh)ensureAO(m.geometry);});ink(g,'#0c1008');
 return {g,legs};
}
// a companion of the Domador: an animated model adapted like the wild fauna, with an ink outline; the old
// procedural Simbionte stays as the fallback if the model cannot load
export function petBody(root:T.Group,id:ModelId,glow:string,base:string):Look|null{
 const L=buildModel(root,id,P(base,glow));if(!L)return null;
 root.traverse(o=>{const m=o as T.Mesh;if(m.isMesh){ensureAO(m.geometry);m.castShadow=true;}});ink(root,'#'+new T.Color(base).multiplyScalar(.12).getHexString());return L;
}
export type PetLook=Look;
// crossfade a model's clip for a motion (attack, hit, jump and death play once and hold)
export function motion(L:Look,name:Motion,once=false,speed?:number){if(!L.acts||L.cur===name)return;const a=L.acts[name]??L.acts.idle!;const prev=L.cur?L.acts[L.cur as Motion]:undefined;
 a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat,Infinity);a.clampWhenFinished=once;a.timeScale=speed??(name==='attack'?1.6:1);a.setEffectiveWeight(1);
 if(prev&&prev!==a)a.crossFadeFrom(prev,.15,false);a.play();L.cur=name;}
const BUILD:Record<Body,(r:T.Group,p:Pal)=>Look>={warden:buildWarden,crawler:buildCrawler,skitter:buildSkitter,spitter:buildSpitter,carapace:buildCarapace,hound:buildHound,amphibian:buildAmphibian,thorn:buildThorn,golem:buildGolem,winged:buildWinged,worm:buildWorm};

// ---------- telegraphs (amber, fixed once announced) ----------
// shape-aware warning: a bright rim, a fill that grows from the source as the attack charges, chevrons on lines
const TELE_V='varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const TELE_F=`uniform float uK;uniform vec3 uColor;uniform float uShape;uniform float uR;uniform float uW;uniform float uArc;uniform float uT;varying vec3 vP;
void main(){
 float rim,fill,pat=0.;
 if(uShape<.5){float rn=length(vP.xz)/uR;if(rn>1.)discard;
  float aa=abs(atan(vP.x,vP.z));float ae=uArc<6.?smoothstep(uArc*.5-.05,uArc*.5,aa)*step(.06,rn):0.;if(uArc<6.&&aa>uArc*.5)discard;
  rim=max(smoothstep(.9,.99,rn),ae);fill=smoothstep(uK+.02,uK-.02,rn);pat=step(.5,fract(rn*uR*1.2-uT*1.5))*.12;}
 else{float al=vP.z/uR,ac=abs(vP.x)/uW;if(al<0.||al>1.||ac>1.)discard;
  rim=max(smoothstep(.78,.98,ac),smoothstep(.96,1.,al));fill=smoothstep(uK+.02,uK-.02,al);
  float ch=fract(al*uR*.7-ac*.5-uT*2.);pat=smoothstep(.0,.15,ch)*smoothstep(.45,.3,ch)*.35;}
 float a=.1+pat*(.4+uK)+fill*.32+rim*(.55+.4*uK);
 vec3 c=mix(uColor,vec3(1.,.95,.8),rim*.35+fill*.15);
 gl_FragColor=vec4(c,min(a,.95)*(.75+.25*uK));}`;
let teleClock=0;export function tickTele(dt:number){teleClock+=dt;}
// one mesh per telegraph shape so the warm-up compiles the shader before the first fight
export function teleWarm(){const g=new T.Group();for(const t of[TS.disc(1),TS.strip(1,2),TS.sector(2,1.5)])g.add(new T.Mesh(t.geo,teleMat(t.o)));return g;}
function teleMat(o:{shape:0|1;R:number;W?:number;arc?:number}){return new T.ShaderMaterial({vertexShader:TELE_V,fragmentShader:TELE_F,uniforms:{uK:{value:0},uColor:{value:new T.Color('#ff8a1a')},uShape:{value:o.shape},uR:{value:o.R},uW:{value:o.W??1},uArc:{value:o.arc??7},uT:{value:teleClock}},transparent:true,depthWrite:false});}
const sector=(r:number,arc:number)=>new T.CircleGeometry(r,48,Math.PI/2-arc/2,arc).rotateX(-Math.PI/2).rotateY(Math.PI).translate(0,.05,0);
const strip=(w:number,l:number)=>new T.PlaneGeometry(w,l,1,1).rotateX(-Math.PI/2).translate(0,.05,l/2);
const disc=(r:number)=>new T.CircleGeometry(r,48).rotateX(-Math.PI/2).translate(0,.05,0);
// telegraph shapes with the parameters their shader needs
const TS={strip:(w:number,l:number)=>({geo:strip(w,l),o:{shape:1 as const,R:l,W:w/2}}),sector:(r:number,arc:number)=>({geo:sector(r,arc),o:{shape:0 as const,R:r,arc}}),disc:(r:number)=>({geo:disc(r),o:{shape:0 as const,R:r}})};

interface Shot{m:T.Mesh;v:T.Vector3;life:number;dmg:number;color:string;arc?:{from:T.Vector3;to:T.Vector3;t:number;dur:number;r:number}}
const shots:Shot[]=[];

export class Creature{
 g=new T.Group();spec:Spec;look:Look;hp:number;state:'idle'|'chase'|'wind'|'act'|'recover'|'return'|'dead'='idle';
 // habitat of the 2D game: each creature lives at a fixed spot, notices the player nearby, gives up and walks home
 home=new T.Vector3();habitat=-1;
 t=Math.random()*9;timer=0;vel=new T.Vector3();deadT=0;flash=0;gone=false;
 slowUntil=0;burnUntil=0;burnAcc=0;markUntil=0;heading=Math.random()*6.28;
 private tele:T.Mesh[]=[];private dir=new T.Vector3();private hitDone=false;private gait=0;private mv!:Move;private targets:T.Vector3[]=[];private hidden=0;private moveCd=0;
 static ctx:Ctx;static coreColor='#a060ff';
 // shared creatures of a room: netId names it in every game; a puppet goes where the region's keeper says (net)
 critShown=false;taunt=0;netId=0;   // taunt: until when the beast's bites hold this creature's attention (game clock of main)
 puppet=false;net={x:0,z:0,h:0,s:'idle' as 'idle'|'chase'|'return'};sent={x:1e9,z:1e9};hurtAt=-9;
 private clock=0;private aim=new T.Vector3();private emerge=0;
 constructor(public kind:SpeciesId,x:number,z:number,private scene:T.Scene){
  this.spec=SPECIES[kind] as Spec;this.hp=this.spec.hp;this.g.position.set(x,0,z);this.home.set(x,0,z);this.g.scale.setScalar(this.spec.scale);scene.add(this.g);
  const root=new T.Group();this.g.add(root);
  this.look=(this.spec.model&&buildModel(root,this.spec.model,this.spec.pal))||BUILD[this.spec.body](root,this.spec.pal);
  if(!this.look.mixer&&!(this.spec.body==='warden'&&MODELS.warden))bakeBody(kind,this.look);
  this.g.traverse(o=>{const m=o as T.Mesh;if(m.isMesh)ensureAO(m.geometry);});
  ink(this.g,'#'+new T.Color(this.spec.pal.c).multiplyScalar(.12).getHexString());
  if(this.spec.body==='worm')this.hidden=1;
 }
 get pos(){return this.g.position;}
 get aggro(){return this.boss?22:9.5;}
 // the whole group answers when one of them notices the player (2D encounter groups)
 wake(){if(this.puppet||this.state!=='idle'&&this.state!=='return')return;this.state='chase';this.moveCd=rnd(.3,.8);
  if(this.habitat>=0)for(const o of Creature.ctx.others)if(o!==this&&o.habitat===this.habitat&&(o.state==='idle'||o.state==='return'))o.wake();}
 get radius(){return this.spec.radius;}
 get boss(){return !!this.spec.boss;}
 get name(){return this.spec.name;}
 // remote: the hit comes from another player of the room, with their own equipment already counted
 hit(d:number,from:T.Vector3,color='#ffd27a',quiet=false,push=5,remote=false){
  const ctx=Creature.ctx;if(this.state==='dead')return;
  if(this.hidden>.6){if(!remote)ctx.popText(this.pos.clone().setY(1),'Soterrado','#9a917f');return;}
  if(!remote)d*=ctx.power?.()??1;const k=this.spec.armor??1;this.flash=.15;
  if(!remote&&!quiet&&ctx.crit){const c=ctx.crit();if(c>1){d*=c;color='#ffe14a';this.critShown=true;}}
  if(this.puppet){ // shown at once here; life and death are decided by the keeper of the region
   this.hp=Math.max(.5,this.hp-d*k);this.hurtAt=this.clock;ctx.popText(this.pos.clone().setY(this.look.height*this.spec.scale+.6),String(Math.round(d*k))+(this.critShown?'!':''),color);this.critShown=false;ctx.onHit(this,quiet);
   ctx.onRemoteHit?.(this,d,from,push,quiet,Math.max(0,this.slowUntil-this.clock));return;}
  this.hp-=d*k;
  if(!quiet){const dir=this.pos.clone().sub(from).setY(0).normalize();this.vel.addScaledVector(dir,push*(this.boss?.1:k<1?.3:1));}
  ctx.popText(this.pos.clone().setY(this.look.height*this.spec.scale+.6),String(Math.round(d*k))+(this.critShown?'!':''),color);this.critShown=false;if(!remote)ctx.onHit(this,quiet);
  if(this.state==='idle'||this.state==='return')this.wake();
  if(this.spec.phase2&&this.phase===1&&this.hp<this.spec.hp*.5)this.enrage();
  if(this.hp<=0)this.die(ctx);
 }
 enrage(){if(this.phase===2)return;const ctx=Creature.ctx;this.phase=2;ctx.popText(this.pos.clone().setY(5.5),'O guardião muda de padrão','#8ff4ff');ctx.sfx?.('roar',this.pos);ctx.vfx.shake=.4;this.look.glow.color.set('#ff5a8a');this.look.glow.emissive.set('#ff5a8a');}
 slowFor(sec:number){this.slowUntil=Math.max(this.slowUntil,this.clock+sec);}
 get slowed(){return this.slowUntil>this.clock;}
 /** the keeper's game says this creature fell */
 fall(){if(this.state!=='dead'){this.hp=0;this.die(Creature.ctx);}}
 /** a moment of the keeper's game for this puppet */
 follow(x:number,z:number,h:number,s:'idle'|'chase'|'return',hp:number){
  this.net.x=x;this.net.z=z;this.net.h=h;this.net.s=s;
  if(hp<this.hp||this.clock-this.hurtAt>.6)this.hp=hp;   // own hits stay on the bar until the keeper has counted them
 }
 /** the keeper's creature prepares an attack: same warning, same place; each game then judges its own hero */
 windup(move:number,x:number,z:number,h:number,targets:T.Vector3[],emerge:number){
  const all=[...this.spec.moves,...(this.spec.phase2??[])],mv=all[move];if(!mv||this.state==='dead')return;
  this.clearTele();this.pos.x=this.net.x=x;this.pos.z=this.net.z=z;this.mv=mv;this.state='wind';this.timer=mv.windup;this.heading=this.net.h=h;this.dir.set(Math.sin(h),0,Math.cos(h));
  this.announce(Creature.ctx,targets);this.emerge=emerge;
 }
 /** this game becomes the keeper: the puppet goes on from where it is */
 adopt(){if(!this.puppet)return;this.puppet=false;if(this.state==='idle'||this.state==='chase'||this.state==='return')this.state=this.net.s;}
 private die(ctx:Ctx){this.state='dead';this.clearTele();ctx.onKill(this);ctx.sfx?.(this.boss?'roar':'death',this.pos);
  ctx.vfx.emit({pos:this.pos.clone().setY(.6),n:this.boss?90:24,speed:[1,this.boss?7:4],up:.6,life:[.4,.9],size:[.14,.03],c0:'#ffffff',c1:'#'+this.look.glow.color.getHexString(),a:[1,0],grav:6,drag:1.5,spread:this.boss?1.2:.3});}
 private clearTele(){for(const m of this.tele){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose();}this.tele=[];}
 private addTele(t:{geo:T.BufferGeometry;o:{shape:0|1;R:number;W?:number;arc?:number}},at:T.Vector3,rot:number){const m=new T.Mesh(t.geo,teleMat(t.o));m.renderOrder=3;m.position.copy(at).setY(0);m.rotation.y=rot;this.scene.add(m);this.tele.push(m);}
 phase=1;
 private pick(dist:number){
  const pool=this.phase===2&&this.spec.phase2?[...this.spec.moves,...this.spec.phase2]:this.spec.moves;
  const ok=pool.filter(m=>dist<=m.range&&dist>=(m.min??0));
  return ok.length?ok[Math.floor(Math.random()*ok.length)]:null;
 }
 private announce(ctx:Ctx,given?:T.Vector3[]){
  ctx.sfx?.(this.boss?'roar':'warn',this.pos);
  const m=this.mv;this.targets=[];
  if(m.type==='dash')this.addTele(TS.strip(1.1*this.spec.scale,m.range),this.pos,this.heading);
  else if(m.type==='spit')this.addTele(TS.strip(.5,m.range),this.pos,this.heading);
  else if(m.type==='fan'){const n=m.count??3;for(let i=0;i<n;i++)this.addTele(TS.strip(.45,m.range),this.pos,this.heading+(i-(n-1)/2)*.32);}
  else if(m.type==='sweep'||m.type==='bite'||m.type==='breath')this.addTele(TS.sector(m.range*(m.type==='bite'?.95:1),m.arc??1.6),this.pos,this.heading);
  else if(m.type==='slam')this.addTele(TS.disc(m.radius!),this.pos,0);
  else{ // lob, marks, burrow: circles around the hero
   if(given)for(const p of given){this.targets.push(p);this.addTele(TS.disc(m.radius!),p,0);}
   else{const n=m.count??1;for(let i=0;i<n;i++){const p=this.aim.clone();if(i>0){const a=Math.random()*6.28,d=rnd(1.8,3.5);p.x+=Math.cos(a)*d;p.z+=Math.sin(a)*d;}this.targets.push(p);this.addTele(TS.disc(m.radius!),p,0);}}
  }
  if(!given){this.emerge=Math.floor(Math.random()*Math.max(1,this.targets.length));ctx.onWind?.(this,[...this.spec.moves,...(this.spec.phase2??[])].indexOf(m),this.targets,this.emerge);}
 }
 update(dt:number,now:number,ctx:Ctx){
  this.t+=dt;this.flash=Math.max(0,this.flash-dt);this.moveCd-=dt;this.clock=now;
  const L=this.look;L.chitin.emissive.setRGB(this.flash*4,this.flash*2.4,this.flash*1.6);
  if(this.state==='dead'){this.deadT+=dt;
   if(L.mixer){this.anim('death',true);L.mixer.update(dt);if(this.spec.fly)this.g.position.y=Math.max(0,this.g.position.y-dt*3);else if(this.deadT>1.6)this.g.position.y=-(this.deadT-1.6)*.5;
    if(this.deadT>(this.boss?6:3.5)){this.g.removeFromParent();this.gone=true;}return;}
   if(this.spec.fly){this.g.position.y=Math.max(-.4,this.g.position.y-dt*4);L.body.rotation.z=Math.min(1.4,this.deadT*2);}
   else{L.body.rotation.z=Math.min(2.6,this.deadT*5)*(this.radius>1?.35:1);this.g.position.y=Math.max(-1.2,-(this.deadT-1.5)*.5);}
   this.pose(true);if(this.deadT>(this.boss?6:3.5)){this.g.removeFromParent();this.gone=true;}return;}
  if(now<this.burnUntil){this.burnAcc+=dt*7;ctx.vfx.burning(this.pos);if(this.burnAcc>=4){this.hit(this.burnAcc,this.pos,'#ff8a50',true,0);this.burnAcc=0;if((this.state as string)==='dead')return;}}
  if(now<this.slowUntil)ctx.vfx.wet(this.pos);if(now<this.markUntil)ctx.vfx.marked(this.pos);
  // in a room the keeper's creatures hunt whoever is nearest; being touched is always judged against this game's hero
  const prey=this.puppet?null:ctx.prey?.(this.pos,this),preyOk=prey?prey.ok:ctx.playerOk();this.aim.copy(prey?prey.p:ctx.player);
  const s=this.spec,to=tmp2.copy(this.aim).sub(this.pos).setY(0),dist=to.length();
  const slow=now<this.slowUntil?(this.boss?.7:.45):1;let want=0;
  const fromHome=Math.hypot(this.pos.x-this.home.x,this.pos.z-this.home.z);
  if(this.puppet){if(this.state==='idle'||this.state==='chase'||this.state==='return')this.state=this.net.s;}
  else if(this.state==='idle'){if(dist<this.aggro&&preyOk)this.wake();
   else if(fromHome>2.5){this.turn(Math.atan2(this.home.x-this.pos.x,this.home.z-this.pos.z),dt,3);want=.3;}
   else{this.heading+=Math.sin(this.t*.7+this.home.x)*dt*.6;want=Math.sin(this.t*.4+this.home.z)>.3?.18:0;}}
  // leash: too far from home or the player ran away -> walk back and recover
  if(!this.puppet&&this.state==='chase'&&!this.boss&&(fromHome>18||dist>this.aggro*2.2||!preyOk)){this.state='return';this.clearTele();}
  if(this.puppet){/* walks where the keeper's game says, below */}
  else if(this.state==='return'){this.turn(Math.atan2(this.home.x-this.pos.x,this.home.z-this.pos.z),dt,5);want=1;this.hp=Math.min(this.spec.hp,this.hp+this.spec.hp*.25*dt);
   if(fromHome<1.5){this.state='idle';this.hp=this.spec.hp;}}
  if(this.state==='chase'&&this.puppet){/* decided by the keeper */}
  else if(this.state==='chase'){
   const face=Math.atan2(to.x,to.z);this.turn(face,dt,4);
   const mv=this.moveCd<=0&&preyOk?this.pick(dist):null;
   // melee creatures close in until their own strike reaches (they used to stop just outside a short bite)
   const melee=s.moves.filter(m=>m.type==='bite'||m.type==='sweep'||m.type==='slam'),stop=melee.length?Math.max(.9,Math.min(...melee.map(m=>m.range))*.75):this.radius+.4;
   if(mv&&(mv.type!=='bite'&&mv.type!=='sweep'&&mv.type!=='slam'||dist<mv.range*.9)){
    this.mv=mv;this.state='wind';this.timer=mv.windup;this.heading=face;this.dir.set(Math.sin(face),0,Math.cos(face));this.announce(ctx);}
   else if(s.keep&&dist<s.keep*.65)want=-.45;else if(s.keep&&dist<s.keep)want=0;else if(dist>stop)want=1;
  }else if(this.state==='wind'){
   const m=this.mv;this.timer-=dt*slow*(this.phase===2?1.25:1);const k=1-this.timer/m.windup;
   for(const te of this.tele){const u=(te.material as T.ShaderMaterial).uniforms;u.uK.value=k;u.uT.value=teleClock;}
   if(m.type==='bite'){L.glow.emissiveIntensity=1.6+k*5;L.mandibles?.forEach((mm,i)=>mm.rotation.z=(i?1:-1)*(.5+k*.6));}
   if((m.type==='spit'||m.type==='lob'||m.type==='fan')&&L.sac){const sc=1+k*.55;L.sac.scale.set(sc,sc,sc);}
   if(m.type==='dash')L.body.position.y=-k*.15;
   if(m.type==='sweep')L.body.rotation.y=-k*.5;
   if(m.type==='slam'){L.body.position.y=k*.35;L.arms?.forEach(a=>a.rotation.x=-k*2.4);}
   if(m.type==='breath'){L.body.rotation.x=-k*.25;}
   if(m.type==='burrow'){this.hidden=Math.min(1,k*2);}
   if(m.type==='slam'||m.type==='sweep'||m.type==='bite'||m.type==='breath'){for(const te of this.tele)te.position.set(this.pos.x,0,this.pos.z);}
   if(this.timer<=0){this.state='act';this.hitDone=false;this.release(ctx);}
  }else if(this.state==='act'){
   this.timer-=dt;const m=this.mv;
   if(m.type==='dash'){this.vel.copy(this.dir).multiplyScalar(14);L.body.position.y=.1;
    ctx.vfx.emit({pos:this.pos.clone().setY(.2),n:1,dir:this.dir.clone().negate(),cone:.6,speed:[.5,1.5],life:[.3,.5],size:[.3,.6],c0:'#6a5a48',c1:'#3a3028',a:[.4,0],drag:2});
    if(!this.hitDone){const t=(q:T.Vector3)=>Math.hypot(q.x-this.pos.x,q.z-this.pos.z)<this.radius+.6,b=ctx.beast?.();if(t(ctx.player)||(b&&t(b.p))){this.hitDone=true;strike(ctx,t,m.dmg,this.pos,true);}}}
   if(m.type==='breath'){const c=m.color??'#cff6ff';for(let i=0;i<6;i++){const a=this.heading+rnd(-m.arc!/2,m.arc!/2);ctx.vfx.emit({pos:this.pos.clone().setY(1.4).addScaledVector(this.dir,1.6),n:1,dir:tmp.set(Math.sin(a),-.08,Math.cos(a)),cone:.05,speed:[8,13],life:[.4,.7],size:[.4,1.2],c0:'#ffffff',c1:c,a:[.8,0],drag:1});}}
   if(this.timer<=0)this.toRecover();
  }else if(this.state==='recover'){
   this.timer-=dt;L.body.rotation.y*=Math.exp(-dt*6);L.body.rotation.x*=Math.exp(-dt*6);L.arms?.forEach(a=>a.rotation.x*=Math.exp(-dt*5));if(L.body.position.y>0)L.body.position.y*=Math.exp(-dt*8);
   if(this.hidden>0&&this.mv?.type!=='burrow')this.hidden=Math.max(0,this.hidden-dt*2);
   // a breath between attacks, like the 2D cooldowns: openings for melee
   if(this.timer<=0){this.state='chase';this.moveCd=this.boss?.55:rnd(.9,1.7);}
  }
  if(this.spec.body==='worm'&&this.state!=='wind'&&this.state!=='act'&&this.hidden>0&&this.mv?.type==='burrow')this.hidden=Math.max(0,this.hidden-dt*1.5);
  if(want!==0&&!(this.spec.body==='worm'&&this.hidden>.5)){const f=tmp.set(Math.sin(this.heading),0,Math.cos(this.heading));this.vel.addScaledVector(f,dt*s.speed*6*want);}
  const dashing=this.state==='act'&&this.mv?.type==='dash',vmax=(dashing?14:s.speed)*slow,sp=this.vel.length();if(sp>vmax)this.vel.multiplyScalar(vmax/sp);
  if(!dashing)this.vel.multiplyScalar(Math.exp(-dt*4));
  if(this.puppet){const k=Math.min(1,dt*(dashing?14:8)),dx=(this.net.x-this.pos.x)*k,dz=(this.net.z-this.pos.z)*k;this.pos.x+=dx;this.pos.z+=dz;
   if(dt>0)this.vel.set(dx/dt,0,dz/dt);if(this.state!=='wind'&&this.state!=='act')this.turn(this.net.h,dt,8);}
  else{this.pos.addScaledVector(this.vel,dt);ctx.collide(this.pos,this.radius);}
  if(!this.puppet)for(const o of ctx.others)if(o!==this&&o.state!=='dead'){const d=tmp.copy(this.pos).sub(o.pos).setY(0),l=d.length(),mm=this.radius+o.radius;if(l<mm&&l>1e-4)this.pos.addScaledVector(d.normalize(),(mm-l)*.5);}
  this.g.rotation.y=this.heading;
  if(!L.mixer){const b=Math.sin(this.t*(this.state==='chase'?3.4:2.2));L.body.scale.set(1-b*.012,1+b*.025,1-b*.012);}
  if(s.fly)this.g.position.y=s.fly+Math.sin(this.t*2.2)*.25;
  this.gait+=this.vel.length()*dt*(this.radius>1?1.6:3);
  if(L.mixer){const sp=this.vel.length();let a:Motion='idle',once=false;
   if(this.state==='act'||(this.state==='wind'&&this.timer<.3)){a='attack';once=true;}
   else if(this.state==='recover'&&L.cur==='attack')a='attack';
   else if(sp>.35)a=sp>s.speed*.8&&L.acts!.run?'run':'move';
   this.anim(a,once);const cur=L.acts![a];if(cur&&(a==='move'||a==='run'))cur.timeScale=Math.max(.6,Math.min(2,sp/(s.speed*.7)));
   L.mixer.update(dt);}
  this.pose(false);
 }
 // the moment a prepared attack goes off
 private release(ctx:Ctx){
  const m=this.mv,L=this.look;
  this.clearTele();this.timer=m.type==='dash'?.36:m.type==='breath'?.5:.15;
  const SND:Record<string,string>={bite:'bite',dash:'dash',spit:'spit',fan:'spit',sweep:'swing',slam:'earth',lob:'fire',breath:'dash',marks:'energy',burrow:'earth'};ctx.sfx?.(SND[m.type]??'hit',this.pos);L.glow.emissiveIntensity=this.spec.body==='golem'?2.4:1.6;
  if(L.sac)L.sac.scale.set(1,1,1);
  // a strike lands on whoever stands in it: the hero, and the tamer's beast
  const inSector=(r:number,arc:number)=>(q:T.Vector3)=>{const v=new T.Vector3(q.x-this.pos.x,0,q.z-this.pos.z),l=v.length();return l<r+.4&&(l<1e-4||this.dir.angleTo(v.normalize())<arc/2+.1);};
  if(m.type==='bite'){strike(ctx,inSector(m.range,m.arc??1.6),m.dmg+rnd(0,3),this.pos,true);L.mandibles?.forEach((mm,i)=>mm.rotation.z=(i?1:-1)*.5);if(L.arms)L.arms[0].rotation.x=-1.6;}
  if(m.type==='sweep'){L.body.rotation.y=.6;ctx.vfx.decal(this.pos.clone().addScaledVector(this.dir,1.2),'#ffae3a',m.range,.4);ctx.vfx.shake=Math.max(ctx.vfx.shake,.2);strike(ctx,inSector(m.range,m.arc??2.2),m.dmg,this.pos,true);}
  if(m.type==='breath')strike(ctx,inSector(m.range,m.arc??.9),m.dmg,this.pos);
  if(m.type==='slam'){L.body.position.y=-.1;L.arms?.forEach(a=>a.rotation.x=.3);ctx.vfx.shake=Math.max(ctx.vfx.shake,.4);ctx.vfx.decal(this.pos.clone(),'#ffae3a',m.radius!,.5,1);
   for(let i=0;i<10;i++)ctx.vfx.shard(this.pos.clone().setY(.3),tmp.set(rnd(-1,1),rnd(.8,1.6),rnd(-1,1)).normalize().multiplyScalar(rnd(4,8)),1.2);
   ctx.vfx.puff({pos:this.pos.clone().setY(.4),n:16,speed:[1.5,4],up:.2,life:[.7,1.2],size:[.8,2],c0:'#7a6448',c1:'#3a3028',a:[.5,0],drag:2,spread:m.radius!*.5});
   strike(ctx,q=>Math.hypot(q.x-this.pos.x,q.z-this.pos.z)<m.radius!+.3,m.dmg,this.pos,true);}
  if(m.type==='spit')this.shoot(ctx,this.dir,m);
  if(m.type==='fan'){const n=m.count??3;for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.32;const d=this.dir.clone().applyAxisAngle(UP,a);this.shoot(ctx,d,m);}}
  if(m.type==='lob')for(const p of this.targets)this.lob(ctx,p,m);
  if(m.type==='marks')for(const p of this.targets){ctx.vfx.field('energy',p,m.radius!*.8);for(let i=0;i<6;i++)ctx.vfx.shard(p.clone().setY(.2),tmp.set(rnd(-1,1),rnd(1,2),rnd(-1,1)).normalize().multiplyScalar(rnd(2,5)),.8);
   strike(ctx,q=>Math.hypot(p.x-q.x,p.z-q.z)<m.radius!,m.dmg,p);}
  if(m.type==='burrow'){const p=this.targets[Math.min(this.emerge,this.targets.length-1)]??this.pos.clone();this.pos.set(p.x,0,p.z);this.net.x=p.x;this.net.z=p.z;this.hidden=0;ctx.vfx.shake=.45;
   for(let i=0;i<14;i++)ctx.vfx.shard(p.clone().setY(.3),tmp.set(rnd(-1,1),rnd(1,2),rnd(-1,1)).normalize().multiplyScalar(rnd(4,8)),1.3);
   ctx.vfx.puff({pos:p.clone().setY(.5),n:20,speed:[1.5,4],up:.3,life:[.8,1.4],size:[.8,2.2],c0:'#a08a62',c1:'#5a4a32',a:[.6,0],drag:2,spread:1});
   strike(ctx,q=>Math.hypot(p.x-q.x,p.z-q.z)<m.radius!,m.dmg,p);}
 }
 private toRecover(){this.state='recover';this.timer=this.mv.recover;this.vel.multiplyScalar(.2);this.look.body.position.y=Math.max(0,this.look.body.position.y);this.look.mandibles?.forEach((m,i)=>m.rotation.z=(i?1:-1)*.5);}
 // crossfade the model's clip for a motion (attack and death play once and hold)
 anim(name:Motion,once=false){motion(this.look,name,once);}
 private turn(target:number,dt:number,rate:number){let d=target-this.heading;d=Math.atan2(Math.sin(d),Math.cos(d));this.heading+=d*Math.min(1,dt*rate);}
 // procedural motion: legs step in a wave, wings beat, the worm undulates out of the ground
 private pose(dead:boolean){
  const L=this.look;
  if(L.limbs){const w=Math.min(1,this.vel.length()/1.5);L.limbs.forEach((l,i)=>l.rotation.x=Math.sin(this.gait*1.2+i*Math.PI)*.45*w);if(dead)L.limbs.forEach(l=>l.rotation.x=.8);}
  if(L.halo){L.halo.forEach((h,i)=>{if(i<3){h.rotation.set(Math.PI/2+Math.sin(this.t*.7+i)*.6,this.t*(.8+i*.4),Math.cos(this.t*.5+i)*.5);}else{const a=(i-3)/8*Math.PI*2+this.t*(this.phase===2?1.6:.8);h.position.set(Math.cos(a)*1.9,2.6+Math.sin(this.t*2+i)*.3,Math.sin(a)*1.9);h.rotation.y+=.05;}});L.body.position.y=Math.sin(this.t*1.6)*.15+.3;}
  if(L.wings){const f=Math.sin(this.t*(this.state==='act'?9:5));L.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(f*.6+.1));}
  if(L.segs){const h=this.hidden;L.segs.forEach((sg,i)=>{const k=i/(L.segs!.length-1);sg.position.set(Math.sin(this.t*2+i*.7)*.25,(2.4-k*2.6)*(1-h)-h*2.5+ (dead?-1:0),-k*2.2+.6);});}
  if(L.arms&&this.state!=='wind'&&this.state!=='act'&&this.state!=='recover')L.arms.forEach((a,i)=>a.rotation.x=Math.sin(this.gait+i*Math.PI)*.35);
  if(this.spec.body==='worm'){const rt=L.body.parent!;rt.position.y=-3.4*this.hidden;rt.visible=this.hidden<.98;}
  if(!L.legs.length||this.hidden>.05)return;
  L.body.updateMatrixWorld(true);
  for(const leg of L.legs){
   const hip=L.body.localToWorld(leg.hip.clone());
   const ph=this.gait+leg.phase,step=dead?0:Math.sin(ph)*.32*leg.len,lift=dead?0:Math.max(0,Math.cos(ph))*.18*leg.len;
   const reach=dead?.35:.78;
   const footL=leg.hip.clone().addScaledVector(leg.out,leg.len*reach).add(new T.Vector3(0,0,step));footL.y=dead?leg.hip.y+.1:lift;
   const foot=L.body.localToWorld(footL);if(!dead)foot.y=lift;
   const knee=hip.clone().lerp(foot,.45);knee.y=Math.max(hip.y,foot.y)+leg.knee*this.spec.scale*(dead?.3:1);
   orient(leg.up,this.g.worldToLocal(hip.clone()),this.g.worldToLocal(knee.clone()),leg.r);
   orient(leg.low,this.g.worldToLocal(knee.clone()),this.g.worldToLocal(foot.clone()),leg.r*.75);
   leg.foot.position.copy(this.g.worldToLocal(foot.clone()));leg.foot.position.y=Math.max(0,leg.foot.position.y-.02);leg.foot.rotation.set(dead?1:0,Math.atan2(leg.out.x,leg.out.z)+(dead?0:Math.sin(ph)*.15),0);
  }
 }
 private shoot(ctx:Ctx,dir:T.Vector3,m:Move){
  const from=this.pos.clone().setY(.95*this.spec.scale).addScaledVector(dir,.75*this.spec.scale),c=m.color??'#9dff4a';
  const mesh=new T.Mesh(new T.SphereGeometry(.16,12,10),new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2}));mesh.position.copy(from);this.scene.add(mesh);
  shots.push({m:mesh,v:dir.clone().multiplyScalar(11),life:1.4,dmg:m.dmg,color:c});
  ctx.vfx.emit({pos:from,n:10,dir,cone:.4,speed:[2,5],life:[.15,.3],size:[.15,.03],c0:'#ffffff',c1:c,a:[1,0],drag:3});
 }
 private lob(_ctx:Ctx,to:T.Vector3,m:Move){
  const from=this.pos.clone().setY(1.6*this.spec.scale),c=m.color??'#ff7a2a';
  const mesh=new T.Mesh(new T.DodecahedronGeometry(.28,0),new T.MeshStandardMaterial({color:'#2a1a12',emissive:c,emissiveIntensity:1.6}));mesh.position.copy(from);this.scene.add(mesh);
  shots.push({m:mesh,v:new T.Vector3(),life:2,dmg:m.dmg,color:c,arc:{from,to:to.clone(),t:0,dur:.75,r:m.radius!}});
  this.addTele(TS.disc(m.radius!),to,0);const te=this.tele[this.tele.length-1];this.tele.pop();(te.material as T.ShaderMaterial).uniforms.uK.value=1;
  setTimeout(()=>{te.removeFromParent();te.geometry.dispose();(te.material as T.Material).dispose();},800);
 }
 dispose(){this.clearTele();this.g.removeFromParent();}
}
// a creature's blow or shot lands on the hero (unless untouchable) and on the tamer's beast, each if it is inside
function strike(ctx:Ctx,inside:(q:T.Vector3)=>boolean,d:number,from:T.Vector3,close=false){
 if(inside(ctx.player)&&!ctx.invuln())ctx.damagePlayer(d,from,close);
 const b=ctx.beast?.();if(b&&inside(b.p))ctx.hurtBeast?.(d,from,close);
}
// creature projectiles: globs blocked by rocks/props, lobbed magma that bursts where announced
export function updateSpits(dt:number,ctx:Ctx){
 const cols=ctx.colliders();
 for(let i=shots.length-1;i>=0;i--){
  const s=shots[i],p=s.m.position;let end=false;
  if(s.arc){const a=s.arc;a.t+=dt;const k=Math.min(1,a.t/a.dur);p.lerpVectors(a.from,a.to,k);p.y=a.from.y*(1-k)+Math.sin(k*Math.PI)*4;s.m.rotation.x+=dt*8;
   ctx.vfx.fire.add({p,kind:1,w:.7,h:.7,life:.12,grow:-.3});
   if(k>=1){end=true;ctx.sfx?.('fire',p);ctx.vfx.impact('fire',p,UP);ctx.vfx.scorch(p,a.r,1.6);ctx.vfx.shake=Math.max(ctx.vfx.shake,.15);strike(ctx,q=>Math.hypot(p.x-q.x,p.z-q.z)<a.r,s.dmg,p);}}
  else{
   p.addScaledVector(s.v,dt);s.life-=dt;end=s.life<=0;
   ctx.vfx.emit({pos:p,n:1,dir:s.v.clone().negate(),cone:.4,speed:[.3,1],life:[.25,.4],size:[.12,.03],c0:'#ffffff',c1:s.color,a:[.9,0],grav:3});
   for(const c of cols)if(Math.hypot(p.x-c.x,p.z-c.z)<c.r){end=true;break;}
   if(!end){const t=(q:T.Vector3)=>Math.hypot(p.x-q.x,p.z-q.z)<.55,b=ctx.beast?.();if(t(ctx.player)||(b&&t(b.p))){end=true;strike(ctx,t,s.dmg,p);}}
   if(end){ctx.vfx.emit({pos:p,n:18,speed:[1.5,4],up:.6,life:[.3,.6],size:[.14,.04],c0:'#ffffff',c1:s.color,a:[1,0],grav:9});ctx.vfx.decal(p,s.color,.7,.6);}
  }
  if(end){s.m.removeFromParent();s.m.geometry.dispose();(s.m.material as T.Material).dispose();shots.splice(i,1);}
 }
}
export function clearShots(){for(const s of shots){s.m.removeFromParent();}shots.length=0;}
