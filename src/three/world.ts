import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BIOMES,BIOME_ORDER,type BiomeId} from './biomes';
import {ink,type SpeciesId} from './creatures';
import {buildShuttle,buildShelter,buildProps,CAMP,shelterPoint,shuttlePoint,type Service} from './camp';
import {LAYOUT,DOMAIN,propCollider,type Mound,type Prop} from './layout';
import {columnCactus,barrelCactus,pearCactus,ribcage} from './desert';
import {WORLD_ZONES,TRAILS,zoneAt,walkDist,walkBack,rimAt,trailNear,type Trail,type P} from './worldmap';

// Regions of Dante: scanned ground and nature (Poly Haven, CC0), procedural alien flora,
// lava, water, ice and dunes, ambient particles, plus the dark ARPG post-processing.
export interface Collider{x:number;z:number;r:number}
// a fixed home for a small group of creatures (2D encounter habitats): same place every visit, renewed later
export interface Habitat{id:number;x:number;z:number;kinds:SpeciesId[]}
export const ARENA=40;
const rng=(seed:number)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// the same sequence as rng(seed) after n numbers were drawn from it
const rngAt=(seed:number,n:number)=>rng((seed+Math.imul(n,0x6D2B79F5))|0);
function glowTex(inner:string,outer:string){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!;
 const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,inner);r.addColorStop(.35,outer);r.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const GRADE={
 uniforms:{tDiffuse:{value:null},time:{value:0},paint:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float time,paint;varying vec2 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){
  vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));
  vec3 g=mix(vec3(l),c.rgb,.95);
  g=mix(g*vec3(.94,.98,1.04),g*vec3(1.05,1.0,.95),smoothstep(.05,.5,l));
  g=pow(max(g,0.),vec3(1.04))*1.04;
  // painted camp: cool shade, warm light and a firmer contrast around mid grey (this runs before the tone curve)
  // painted Profundezas (2): deeper, cooler, blue-green shade, a little less green saturation, warm light where the sun gets
  // through, and a firmer frame. Between 1 and 2 (the trail of the continuous world) one look turns into the other
  float fk=clamp(paint-1.,0.,1.);
  if(paint>.5){float s=smoothstep(.04,.6,l);vec3 gc=g*mix(vec3(.9,.96,1.1),vec3(1.05,1.,.9),s);gc=.2*pow(gc/.2,vec3(1.1));
   if(paint>1.){vec3 gf=mix(vec3(l),g,.88);gf*=mix(vec3(.84,.95,1.08),vec3(1.07,1.,.86),s);gf=.2*pow(gf/.2,vec3(1.13));g=mix(gc,gf,fk);}else g=gc;}
  vec2 d=vUv-.5;float v=smoothstep(.95,.3,length(d*vec2(1.,.9)));g*=mix(mix(.72,.66,fk),1.,v);g=g*.97+.012;
  g+=(hash(vUv*vec2(1920.,1080.)+time)-.5)*.02;
  gl_FragColor=vec4(max(g,0.),c.a);}`,
};
// flowing lava and still water surfaces
const SURF_V='varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const LAVA_F=`uniform float uT;varying vec2 vUv;varying vec3 vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p*=2.1;a*=.5;}return v;}
void main(){vec2 p=vW.xz*.45;float flow=fbm(p*.6+vec2(uT*.05,uT*.03));
 float n=fbm(p+vec2(flow*1.5,uT*.04));float crack=1.-abs(n*2.-1.);crack=pow(crack,14.);
 float r=length(vUv-.5)*2.+(fbm(vW.xz*.8)-.5)*.35;
 float pool=smoothstep(.55,.0,r);float heat=clamp(crack*1.3+pool*.6*smoothstep(.45,.7,fbm(p*1.6-uT*.08)),0.,1.);
 vec3 crust=mix(vec3(.03,.022,.02),vec3(.08,.045,.035),fbm(p*3.))+vec3(.12,.02,0.)*crack*.0;
 vec3 hot=mix(vec3(.7,.1,.01),vec3(1.,.42,.08),heat)*(.72+.18*sin(uT*1.3+n*8.));
 vec3 c=mix(crust,hot,smoothstep(.35,.85,heat))+vec3(.18,.03,0.)*smoothstep(.15,.4,heat)*(1.-smoothstep(.35,.85,heat));
 float a=smoothstep(1.,.88,r);gl_FragColor=vec4(c,a);}`;
const WATER_F=`uniform float uT;uniform vec3 uC;varying vec2 vUv;varying vec3 vW;
void main(){float r=length(vUv-.5)*2.;float w=sin(vW.x*3.+uT*1.5)*sin(vW.z*2.6-uT*1.2);vec3 c=uC*(.55+.15*w)+vec3(.05,.12,.14)*smoothstep(.75,.95,r);
 float a=smoothstep(1.,.88,r)*.88;gl_FragColor=vec4(c,a);}`;

type Place=Record<string,{x:number;z:number;s:number;ry:number;tilt:number;far?:1}[]>;
// phone version of a painted region (not in photo mode); the camp keeps its own, approved, numbers
const LITE=PHONE&&!FINISH;
// ?estilo=pintado: the arrival camp in the stylized painted direction chosen on 03/12 (test only, the default is unchanged)
import {PAINTED,FINISH,FINISH_PLAY,PHONE,MUNDO} from './artstyle';
export {PAINTED,FINISH,FINISH_PLAY,MUNDO};
// the painted light of a region: sky, haze, sun and fill light, the image-based light and the grade
interface Look{bg:string;fog:string;fogD:number;hemi:[string,string,number];moon:[string,number];envI:number;sky:[number,number,number][];paint:number}
const LOOKS=new Map<string,Look>();
function lookOf(id:BiomeId):Look{
 let L=LOOKS.get(id);if(L)return L;
 // Profundezas (step 5): a deep, cool forest in daylight. Blue-green haze among the trunks hides the far edge, the sky
 // light is weaker and cooler so the shade under the canopy goes deep, the sun is a little paler and still warm
 if(id==='domain')L={bg:'#9fbfc4',fog:'#a7c4bf',fogD:.0085,hemi:['#a9c6d4','#3d4c2a',.9],moon:['#ffe8bc',3.1],envI:.35,sky:[[.655,.769,.749],[.6,.74,.76],[.48,.66,.76]],paint:2};
 else{
  // light and colour (finishing 2): a lower, warmer sun against a weaker, bluer sky, so shade is cool and deep
  // the Siroco's sand bounces warm light up, not the camp's green (its own light and colour come in a later step)
  const bounce=id==='dunes'?'#8a6c46':'#5c6a34';
  L={bg:'#a8d2ee',fog:'#bcd9ea',fogD:.0035,hemi:['#c4dcf4',bounce,1.05],moon:['#ffe2b4',3.4],envI:.4,sky:[[.78,.88,.94],[.58,.77,.92],[.38,.62,.87]],paint:1};
 }
 LOOKS.set(id,L);return L;
}
// a region of the continuous world: what was built for it, in its own coordinates (its centre at 0,0)
interface Zone{id:BiomeId;group:T.Group;colliders:Collider[];flameSpots:{p:T.Vector3;s:number}[];portals:{pos:T.Vector3;to:BiomeId;dir:1|-1}[];
 portalLook:Map<number,PortalLook>;habitats:Habitat[];hillocks:Mound[]}
type PortalLook={g:T.Group;sigil:T.ShaderMaterial;veil:T.ShaderMaterial;shards:T.Group;glow:T.Sprite;shown:number;want:number};
// plants low enough to grow up to the edge of a trail
const EDGE=new Set(['p_grass','p_clover','p_flower','p_pebble','p_mush','p_plant','p_fern','p_path']);
// re: a kit material in other colours (by material name); map: another texture for every material of the kind
type Recolor={c:string;k?:number;g?:number};
const SRC:Record<string,{file:string;size:number;by:'h'|'w';sink?:number;pick?:string[];own?:boolean;re?:Record<string,Recolor>;map?:string}>={
 tree_a:{file:'dead_quiver_trunk',size:5.8,by:'h'},tree_b:{file:'dead_quiver_trunk',size:4.2,by:'h'},alive_a:{file:'quiver_tree_01',size:6,by:'h'},alive_b:{file:'quiver_tree_02',size:4.2,by:'h'},
 log_big:{file:'dead_tree_trunk_02',size:4.6,by:'w',sink:.12},stump_a:{file:'tree_stump_01',size:.8,by:'h'},stump_b:{file:'tree_stump_02',size:.9,by:'h'},log:{file:'dead_tree_trunk',size:3.2,by:'w',sink:.05},
 branches:{file:'dry_branches_medium_01',size:1.6,by:'w'},branch:{file:'dead_quiver_branch_01',size:1.4,by:'w'},
 rock_a:{file:'rock_07',size:1,by:'w',sink:.15},rock_b:{file:'rock_09',size:1,by:'w',sink:.15},rock_c:{file:'stone_01',size:.9,by:'w',sink:.1},rock_d:{file:'namaqualand_boulder_04',size:1.2,by:'w',sink:.2},
 set_1:{file:'rock_moss_set_01',size:1,by:'w',sink:.15},set_2:{file:'rock_moss_set_02',size:1,by:'w',sink:.15},boulder:{file:'namaqualand_boulder_04',size:1,by:'w',sink:.25},
 // Earth-like Dante (Poly Haven, CC0): broadleaf and conifer trees, shrubs, ferns, ground plants, cliffs
 oak:{file:'island_tree_02',size:8.5,by:'h'},elm:{file:'tree_small_02',size:6.5,by:'h'},bush_tree:{file:'searsia_lucida',size:4.6,by:'h'},fir:{file:'fir_sapling',size:5.2,by:'h'},pine:{file:'pine_sapling_small',size:4.4,by:'h'},
 succulent_tree:{file:'othonna_cerarioides',size:2.6,by:'h'},shrub_a:{file:'shrub_02',size:1.4,by:'w'},shrub_b:{file:'shrub_03',size:1.3,by:'w'},shrub_c:{file:'shrub_04',size:1.6,by:'w'},
 fern:{file:'fern_02',size:1.2,by:'w'},weed:{file:'weed_plant_02',size:.9,by:'w'},nettle:{file:'nettle_plant',size:.9,by:'w'},dandelion:{file:'dandelion_01',size:.45,by:'w'},
 grass_clump:{file:'grass_medium_02',size:.9,by:'w'},rooibos:{file:'wild_rooibos_bush',size:1.3,by:'w'},succulent:{file:'cheiridopsis_succulent',size:.6,by:'w'},roots:{file:'root_cluster_01',size:2.2,by:'w',sink:.1},
 cliff:{file:'mountainside',size:18,by:'w',sink:.05},cliff_b:{file:'namaqualand_cliff_01',size:12,by:'w',sink:.05},rock_face:{file:'rock_face_01',size:5,by:'w',sink:.1},rock_face_b:{file:'rock_face_02',size:5,by:'w',sink:.1},
 big_boulder:{file:'namaqualand_boulder_02',size:2.4,by:'w',sink:.2},
 // stylized painted nature: Quaternius' Stylized Nature MegaKit (CC0), packed in one file (nature-kit.glb); own colours, no tint
 p_tree:{file:'nature-kit',pick:['CommonTree_1','CommonTree_2','CommonTree_3','CommonTree_4','CommonTree_5'],size:7.5,by:'h',own:true},
 p_pine:{file:'nature-kit',pick:['Pine_1','Pine_2','Pine_3','Pine_4','Pine_5'],size:8.5,by:'h',own:true},
 p_twisted:{file:'nature-kit',pick:['TwistedTree_1','TwistedTree_2','TwistedTree_3'],size:6.5,by:'h',own:true},
 p_dead:{file:'nature-kit',pick:['DeadTree_1','DeadTree_2'],size:5.5,by:'h',own:true},
 p_bush:{file:'nature-kit',pick:['Bush_Common','Bush_Common_Flowers'],size:1.9,by:'w',own:true},
 p_fern:{file:'nature-kit',pick:['Fern_1'],size:1.4,by:'w',own:true},
 p_plant:{file:'nature-kit',pick:['Plant_1','Plant_7','Plant_1_Big','Plant_7_Big'],size:1.1,by:'w',own:true},
 p_clover:{file:'nature-kit',pick:['Clover_1','Clover_2'],size:.6,by:'w',own:true},
 p_grass:{file:'nature-kit',pick:['Grass_Common_Short','Grass_Common_Tall','Grass_Wispy_Short','Grass_Wispy_Tall'],size:.75,by:'w',own:true},
 p_flower:{file:'nature-kit',pick:['Flower_3_Group','Flower_4_Group'],size:.7,by:'w',own:true},
 p_mush:{file:'nature-kit',pick:['Mushroom_Common'],size:.35,by:'w',own:true},
 p_rock:{file:'nature-kit',pick:['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'],size:1.6,by:'w',sink:.1,own:true},
 p_boulder:{file:'nature-kit',pick:['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'],size:7.5,by:'w',sink:.12,own:true},
 p_pebble:{file:'nature-kit',pick:['Pebble_Round_1','Pebble_Round_2','Pebble_Round_3','Pebble_Round_4','Pebble_Round_5'],size:.35,by:'w',own:true},
 p_path:{file:'nature-kit',pick:['RockPath_Round_Small_1','RockPath_Round_Small_2','RockPath_Round_Small_3','RockPath_Round_Wide'],size:1,by:'w',own:true},
 // deep forest (Profundezas do Guardião): more twisted and dead trees, and shelf fungus
 p_twisted2:{file:'nature-kit',pick:['TwistedTree_4','TwistedTree_5'],size:7,by:'h',own:true},
 p_dead2:{file:'nature-kit',pick:['DeadTree_3','DeadTree_4','DeadTree_5'],size:6,by:'h',own:true},
 p_shelf:{file:'nature-kit',pick:['Mushroom_Laetiporus'],size:.6,by:'w',own:true},
 // Bacia do Siroco: the same kit dried out. Bleached dead trees, flat olive crowns, dry bushes, straw grass, desert rock
 d_dead:{file:'nature-kit',pick:['DeadTree_1','DeadTree_2','DeadTree_3','DeadTree_4','DeadTree_5'],size:5,by:'h',own:true,re:{Bark_DeadTree:{c:'#e6d6bc',k:.55,g:2.4}}},
 d_acacia:{file:'nature-kit',pick:['TwistedTree_1','TwistedTree_2','TwistedTree_3','TwistedTree_4','TwistedTree_5'],size:5.2,by:'h',own:true,re:{Leaves_TwistedTree:{c:'#a7a656',k:.9,g:6}}},
 d_bush:{file:'nature-kit',pick:['Bush_Common'],size:1.5,by:'w',own:true,re:{Leaves_TwistedTree:{c:'#b0a266',k:.9,g:6}}},
 d_grass:{file:'nature-kit',pick:['Grass_Wispy_Short','Grass_Wispy_Tall'],size:.8,by:'w',own:true,re:{Grass:{c:'#e2bf72',k:.9,g:2.8}}},
 d_rock:{file:'nature-kit',pick:['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'],size:1.6,by:'w',sink:.1,own:true,map:'rocks-desert.webp'},
 d_boulder:{file:'nature-kit',pick:['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'],size:7,by:'w',sink:.14,own:true,map:'rocks-desert.webp'},
 d_pebble:{file:'nature-kit',pick:['Pebble_Round_1','Pebble_Round_2','Pebble_Round_3','Pebble_Round_4','Pebble_Round_5'],size:.35,by:'w',own:true,map:'rocks-desert.webp'},
};
// a painted kit material recoloured: keeps the texture's light and shade, takes a new hue (dry grass, olive crowns)
function recolorShader(sh:{uniforms:Record<string,T.IUniform>;fragmentShader:string},re:Recolor){
 sh.uniforms.uRe={value:new T.Color(re.c)};sh.uniforms.uReK={value:re.k??1};sh.uniforms.uReG={value:re.g??2.5};
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uRe;uniform float uReK,uReG;')
  .replace('#include <map_fragment>','#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uRe*l*uReG,uReK);}');
}
// regions already drawn in the painted style (?estilo=pintado); the others keep the earlier look
const PAINT_IDS=new Set<BiomeId>(['camp','domain','dunes']);
const SKY_GREY=new T.Vector3(.56,.6,.64);
const CHUNK=60;   // side of a block of the continuous world's ground, in metres
const WHITE=new T.Color('#ffffff');
// the continuous world's noise table: 256x256 random values, wrapping, filtered (see the painted ground)
let noise:T.DataTexture|null=null;
let noiseV:Float32Array|null=null;
function noiseTex(){if(noise)return noise;const r=rng(4242),d=new Uint16Array(256*256);noiseV=new Float32Array(d.length);for(let i=0;i<d.length;i++){d[i]=T.DataUtils.toHalfFloat(r());noiseV[i]=T.DataUtils.fromHalfFloat(d[i]);}
 noise=new T.DataTexture(d,256,256,T.RedFormat,T.HalfFloatType);noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.generateMipmaps=false;noise.needsUpdate=true;return noise;}
// the shader's vn() and fbm() on the CPU, read from the same table (bilinear, as the GPU filters it)
function vnCPU(x:number,y:number){noiseTex();const v=noiseV!,ix=Math.floor(x),iy=Math.floor(y);let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
 const at=(i:number,j:number)=>v[((j&255)<<8)|(i&255)],a=at(ix,iy),b=at(ix+1,iy),c=at(ix,iy+1),d=at(ix+1,iy+1);return (a+(b-a)*fx)+((c+(d-c)*fx)-(a+(b-a)*fx))*fy;}
function fbmCPU(x:number,y:number){let a=.5,s=0;for(let i=0;i<4;i++){s+=a*vnCPU(x,y);x=x*2.03+1.7;y=y*2.03+9.2;a*=.5;}return s;}
const sstep=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const RAIN_NOW=typeof location!=='undefined'&&new URLSearchParams(location.search).has('chuva');
// each region's weather: p is the share of the time it rains (0 never, 1 always), lo..hi how hard, len how long a
// shower lasts (in s). Where it always rains (p 1) it goes from a drizzle to a downpour and back.
const CLIMATE:Record<BiomeId,{p:number;lo:number;hi:number;len:[number,number]}>={
 camp:{p:.3,lo:.45,hi:.9,len:[70,150]},
 domain:{p:1,lo:.25,hi:1,len:[40,100]},
 springs:{p:.6,lo:.35,hi:.8,len:[90,200]},
 valley:{p:.3,lo:.4,hi:.9,len:[60,140]},
 frost:{p:0,lo:0,hi:0,len:[0,0]},caldera:{p:0,lo:0,hi:0,len:[0,0]},dunes:{p:0,lo:0,hi:0,len:[0,0]}};
interface Wx{rain:number;want:number;wet:number;pool:number;next:number}
const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
const showerLen=(id:BiomeId)=>rnd(...CLIMATE[id].len);
const dryLen=(id:BiomeId)=>{const c=CLIMATE[id];return (c.len[0]+c.len[1])/2*(1-c.p)/c.p*rnd(.6,1.4);};
// how it is when the world starts: raining or not by the region's share (?chuva: raining hard wherever it can rain)
function startWx(id:BiomeId):Wx{
 const c=CLIMATE[id];if(c.p<=0)return{rain:0,want:0,wet:0,pool:0,next:1e9};
 if(RAIN_NOW)return{rain:1,want:1,wet:1,pool:1,next:200};
 const on=Math.random()<c.p,r=on?rnd(c.lo,c.hi):0,soaked=c.p>=1?1:on?.4:0;
 return{rain:r,want:r,wet:soaked,pool:soaked*(c.p>=1?1:.5),next:on?showerLen(id):dryLen(id)};
}
const INK='#2b241c';   // outline of the painted camp's structures: a warm dark brown, softer than the creatures' black
// phones draw at 1x on dense screens: a thin outline broke into dots there
const INK_W=PHONE&&!FINISH?.005:.0032;
// compressed models (meshopt) keep positions and normals as 16-bit integers: back to floats before moving them
function floatGeometry(g:T.BufferGeometry){
 for(const [name,a] of Object.entries(g.attributes)){
  if(a instanceof T.BufferAttribute&&a.array instanceof Float32Array&&!a.normalized)continue;
  const n=a.count,k=a.itemSize,out=new Float32Array(n*k);
  for(let i=0;i<n;i++){out[i*k]=a.getX(i);if(k>1)out[i*k+1]=a.getY(i);if(k>2)out[i*k+2]=a.getZ(i);if(k>3)out[i*k+3]=a.getW(i);}
  g.setAttribute(name,new T.BufferAttribute(out,k));
 }
 return g;
}
const ROCKS=['rock_a','rock_b','rock_c','rock_d','set_1','set_2'];
// painted kit kinds that sway in the wind (rocks, pebbles, mushrooms and the path stay still)
const WIND=new Set(['p_tree','p_pine','p_twisted','p_dead','p_twisted2','p_dead2','p_bush','p_grass','p_fern','p_plant','p_flower','p_clover']);
// phones: low plants cast no shadow (the shadow pass drew every blade again for a shade hardly seen from the camera)
const LOW=new Set(['p_grass','p_fern','p_plant']);
// one direction for the whole camp, so grass, crowns and the air agree
const WIND_DIR=new T.Vector3(1,0,.35).normalize();
// the painted air, per region. Camp: warm pollen in the sun. Profundezas: pale spores rising slowly from the moss.
// (The falling leaves went on 12/12: the user found the little flat squares ugly.)
interface AirLook{motes:number;color:string;inner:string;outer:string;size:number;opacity:number;rise:number;drift:number}
const AIR:Partial<Record<BiomeId,AirLook>>={
 camp:{motes:260,color:'#fff3cc',inner:'rgba(255,250,225,1)',outer:'rgba(255,236,170,.35)',size:.2,opacity:.75,rise:0,drift:.35},
 domain:{motes:320,color:'#e4f0d4',inner:'rgba(244,250,236,1)',outer:'rgba(214,236,206,.3)',size:.18,opacity:.85,rise:.12,drift:.12}};

export class World{
 scene=new T.Scene();colliders:Collider[]=[];moon=new T.DirectionalLight('#9bb2e6',2.3);hemi=new T.HemisphereLight('#7f93bd','#2a2a22',1.25);
 habitats:Habitat[]=[];biome:BiomeId='camp';portals:{pos:T.Vector3;to:BiomeId;dir:1|-1}[]=[];private portalMats:T.ShaderMaterial[]=[];flameSpots:{p:T.Vector3;s:number}[]=[];readonly fire=new T.Vector3(CAMP.fire.x,0,CAMP.fire.z);
 composer!:EffectComposer;private bloom!:UnrealBloomPass;private grade!:ShaderPass;private rp!:RenderPass;
 private group=new T.Group();private gmat:T.MeshStandardMaterial;private texCache=new Map<string,T.Texture>();private token=0;
 // painted sky: horizon, middle and top (gamma colours); the camp's, or a hazier green-blue over the Profundezas
 private skyU={hz:{value:new T.Vector3(.78,.88,.94)},mid:{value:new T.Vector3(.58,.77,.92)},top:{value:new T.Vector3(.38,.62,.87)}};
 private glows:{m:T.Mesh;base:number;flick:number}[]=[];private surfaces:T.ShaderMaterial[]=[];
 private air:T.Points|null=null;private airV:Float32Array|null=null;private airKind='none';
 private pmrem:T.PMREMGenerator;private envRT:T.WebGLRenderTarget|null=null;
 private loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);private glbCache=new Map<string,Promise<T.Group>>();
 // the continuous world (?mundo): every joined region is built once, each in its own group, and the one the hero is in
 // sits at the origin (floating origin: the game keeps its region coordinates, the others are drawn where the Atlas puts
 // them). hOff is where the origin of the coordinates in use lies in the world, while a region is built and during play.
 private home:T.Group;private fx=new T.Group();private zones:Map<BiomeId,Zone>|null=null;private worldOn=false;
 private hOff={x:0,z:0};origin:{x:number;z:number}|null=null;
 private maskBox={x:-150,z:-150,L:300};private locked=new Set<BiomeId>();
 private renderer:T.WebGLRenderer;private camera:T.PerspectiveCamera;
 /** the frame is drawn straight to the screen (light quality), not through the post-processing chain */
 direct=false;
 /** a region began loading in the background (the game prepares its creatures' shaders) */
 onZoneLoaded:((id:BiomeId)=>void)|null=null;
 /** compiles what obj draws with now, for the way frames are drawn (the chain draws into its own buffer: other shader
  * variants than the screen's); returns the programs it made or will use */
 compileNow(obj:T.Object3D=this.scene){
  const was=this.renderer.getRenderTarget();this.renderer.setRenderTarget(this.direct?null:this.composer.readBuffer);
  try{return [...this.renderer.compile(obj,this.camera,this.scene)];}finally{this.renderer.setRenderTarget(was);}
 }
 /** compiles obj's shaders in the background and resolves once they are ready and each has been read back from the GPU,
  * one a tick (that first read can take 100 ms on a weak PC): drawn afterwards, obj costs no compile in a frame */
 warm(obj:T.Object3D){
  type Prog={isReady():boolean;getUniforms():unknown;getAttributes():unknown};
  const progs=[...new Set(this.compileNow(obj).map(m=>(this.renderer.properties.get(m) as {currentProgram?:Prog}).currentProgram).filter((p):p is Prog=>!!p))];
  const t0=performance.now();let used=0;
  return new Promise<void>(res=>{const step=()=>{
   if(performance.now()-t0<8000&&!progs.every(p=>p.isReady())){setTimeout(step,30);return;}
   if(used<progs.length){const p=progs[used++];p.getUniforms();p.getAttributes();setTimeout(step,30);return;}
   res();};step();});
 }
 constructor(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
  this.renderer=renderer;this.camera=camera;
  this.pmrem=new T.PMREMGenerator(renderer);
  const sc=this.scene;sc.background=new T.Color('#10151d');sc.fog=new T.FogExp2('#10151d',.03);
  sc.add(this.hemi);
  this.moon.position.set(-14,26,10);this.moon.castShadow=true;
  const sh=this.moon.shadow;sh.mapSize.set(1024,1024);sh.camera.left=-22;sh.camera.right=22;sh.camera.top=22;sh.camera.bottom=-22;sh.camera.near=1;sh.camera.far=70;sh.bias=-.0006;sh.normalBias=.04;
  sc.add(this.moon,this.moon.target);
  this.gmat=new T.MeshStandardMaterial({roughness:1,color:'#8a8378'});
  // break the tiling of the scanned ground: blend a second, rotated scale and large soft patches
  this.gmat.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec2 q=vMapUv*.06;vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    float h00=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),h10=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),h01=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),h11=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
    float mn=mix(mix(h00,h10,f.x),mix(h01,h11,f.x),f.y);
    vec4 c1=texture2D(map,vMapUv);vec4 c2=texture2D(map,mat2(.8,-.6,.6,.8)*vMapUv*.43+.27);
    vec4 sampledDiffuseColor=mix(c1,c2,smoothstep(.3,.7,mn));sampledDiffuseColor.rgb*=mix(.7,1.15,smoothstep(.15,.85,mn));
    diffuseColor*=sampledDiffuseColor;
   #endif`);
  };
  const ground=new T.Mesh(new T.CircleGeometry(150,64).rotateX(-Math.PI/2),this.gmat);ground.receiveShadow=true;sc.add(ground);this.groundMesh=ground;this.flatGeo=ground.geometry;
  sc.add(this.group);this.home=this.group;sc.add(this.fx);
  this.composer=new EffectComposer(renderer);
  const size=renderer.getSize(new T.Vector2());this.composer.setPixelRatio(renderer.getPixelRatio());this.composer.setSize(size.x,size.y);
  this.rp=new RenderPass(sc,camera);this.composer.addPass(this.rp);
  if(FINISH){const ao=new GTAOPass(sc,camera,size.x,size.y);ao.blendIntensity=.9;this.composer.addPass(ao);this.ao=ao;this.moon.shadow.mapSize.set(4096,4096);
   // glows, sprites and cut-out leaves are not solid: left out of the occlusion pass (they came out as dark squares)
   type Over={_renderOverride:(...a:unknown[])=>void};const base=(ao as unknown as Over)._renderOverride.bind(ao);
   (ao as unknown as Over)._renderOverride=(...a:unknown[])=>{const hid:T.Object3D[]=[];
    sc.traverse(o=>{if(!o.visible)return;const ms=(o as T.Mesh).material as T.Material|T.Material[]|undefined,list=ms?(Array.isArray(ms)?ms:[ms]):[];
     if((o as T.Sprite).isSprite||list.some(m=>m.transparent||m.alphaTest>0||m.blending===T.AdditiveBlending)){o.visible=false;hid.push(o);}});
    base(...a);for(const o of hid)o.visible=true;};}
  // painted camp: a sky that fades from a pale horizon to a deeper blue overhead
  this.sky=new T.Mesh(new T.SphereGeometry(165,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
   vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   uniforms:this.skyU,
   fragmentShader:'uniform vec3 hz,mid,top;varying vec3 vD;void main(){float h=clamp(vD.y,0.,1.);vec3 c=mix(hz,mid,smoothstep(0.,.25,h));c=mix(c,top,smoothstep(.25,.8,h));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);}'}));
  this.sky.renderOrder=-1;this.sky.frustumCulled=false;this.sky.visible=false;sc.add(this.sky);
  this.bloom=new UnrealBloomPass(new T.Vector2(size.x,size.y),.34,.5,.8);this.composer.addPass(this.bloom);
  // phones: bloom is the most expensive pass; the grade still runs
  if(PHONE)this.bloom.enabled=false;
  this.grade=new ShaderPass(GRADE);this.composer.addPass(this.grade);this.composer.addPass(new OutputPass());
  this.setBiome('camp');
  // fetch the other regions' ground in the background so a portal never shows bare ground
  setTimeout(()=>{for(const b of Object.values(BIOMES))for(const [k,srgb] of [['_diff.jpg',true],['_nor.jpg',false],['_rough.jpg',false]] as const)this.tex(b.ground+k,srgb);},4000);
 }
 private tex(n:string,srgb:boolean){let t=this.texCache.get(n);if(!t){t=new T.TextureLoader().load(import.meta.env.BASE_URL+'assets/3d-new/nature/'+n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(34,34);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;this.texCache.set(n,t);}return t;}
 // rebuild everything that belongs to a region
 setBiome(id:BiomeId){
  // the continuous world: its regions are built once and the hero's becomes the origin
  if(MUNDO&&WORLD_ZONES.includes(id)){if(!this.zones)this.startWorld(id);this.enter(id);return;}
  if(this.zones)this.dropWorld();
  this.biome=id;const b=BIOMES[id],tok=++this.token;
  this.clearGroup(this.group);this.colliders.length=0;this.flameSpots.length=0;this.glows=[];this.surfaces=[];this.portals=[];this.portalMats=[];this.portalLook.clear();this.air=null;this.airKind=b.ambient;
  (this.scene.background as T.Color).set(b.bg);const fog=this.scene.fog as T.FogExp2;fog.color.set(b.bg);fog.density=b.fog;
  this.hemi.color.set(b.hemi[0]);this.hemi.groundColor.set(b.hemi[1]);this.hemi.intensity=b.hemi[2];this.moon.color.set(b.moon[0]);this.moon.intensity=b.moon[1];
  Object.assign(this.gmat,{map:this.tex(b.ground+'_diff.jpg',true),normalMap:this.tex(b.ground+'_nor.jpg',false),roughnessMap:this.tex(b.ground+'_rough.jpg',false)});
  this.gmat.color.set(b.groundTint);this.gmat.normalScale.set(.85,.85);this.gmat.needsUpdate=true;
  const pc=PAINTED&&PAINT_IDS.has(id);
  this.relief=pc;this.hillocks=[];this.fire.set(CAMP.fire.x,0,CAMP.fire.z);if(this.relief&&this.mask)this.drawMask();this.groundMesh.geometry=this.relief?this.hillGeo():this.flatGeo;
  this.groundMesh.material=pc?this.paintedGround():this.gmat;this.sky.visible=pc;this.setZones([{x:0,z:0,f:id==='domain'?1:0,d:id==='dunes'?1:0}]);
  const forest=pc&&id==='domain';
  if(pc)this.applyLook(lookOf(id));else this.makeEnv(b.hemi[0],b.bg,b.hemi[1]);
  // only what gives off light glows there (fire, floods), not cloth in the sun
  this.bloom.threshold=pc?1.6:.8;this.bloom.strength=pc?.3:.34;(this.grade.uniforms.paint as {value:number}).value=forest?2:pc?1:0;this.sunOff.set(pc?-17:-14,pc?20:26,pc?12:10);
  this.buildRegion(id,tok);
  this.makeAir(b.ambient);
 }
 private clearGroup(g:T.Group){g.traverse(o=>{const m=o as T.Mesh;if(m.isMesh&&!(m as T.InstancedMesh).userData.shared){m.geometry?.dispose();}});g.clear();}
 private applyLook(L:Look){
  const fog=this.scene.fog as T.FogExp2;(this.scene.background as T.Color).set(L.bg);fog.color.set(L.fog);fog.density=L.fogD;
  this.hemi.color.set(L.hemi[0]);this.hemi.groundColor.set(L.hemi[1]);this.hemi.intensity=L.hemi[2];this.moon.color.set(L.moon[0]);this.moon.intensity=L.moon[1];
  this.makeEnv(L.hemi[0],L.fog,L.hemi[1]);this.scene.environmentIntensity=L.envI;
  this.skyU.hz.value.set(...L.sky[0]);this.skyU.mid.value.set(...L.sky[1]);this.skyU.top.value.set(...L.sky[2]);
 }
 // on the way between two regions one light turns into the other (the image-based light changes where the hero crosses)
 private tc=[new T.Color(),new T.Color()];
 private blendLook(A:Look,B:Look,k:number){
  const [a,b]=this.tc,fog=this.scene.fog as T.FogExp2,mix=(x:string,y:string,o:T.Color)=>o.copy(a.set(x)).lerp(b.set(y),k),num=(x:number,y:number)=>x+(y-x)*k;
  mix(A.bg,B.bg,this.scene.background as T.Color);mix(A.fog,B.fog,fog.color);fog.density=num(A.fogD,B.fogD);
  mix(A.hemi[0],B.hemi[0],this.hemi.color);mix(A.hemi[1],B.hemi[1],this.hemi.groundColor);this.hemi.intensity=num(A.hemi[2],B.hemi[2]);
  mix(A.moon[0],B.moon[0],this.moon.color);this.moon.intensity=num(A.moon[1],B.moon[1]);this.scene.environmentIntensity=num(A.envI,B.envI);
  const s=[this.skyU.hz.value,this.skyU.mid.value,this.skyU.top.value];for(let i=0;i<3;i++)s[i].set(num(A.sky[i][0],B.sky[i][0]),num(A.sky[i][1],B.sky[i][1]),num(A.sky[i][2],B.sky[i][2]));
  (this.grade.uniforms.paint as {value:number}).value=num(A.paint,B.paint);
 }
 // the ground shader's regions (centre, forest floor, desert), in world coordinates
 private setZones(list:{x:number;z:number;f:number;d:number}[]){const u=this.groundU.uZ.value;list.forEach((z,i)=>u[i].set(z.x,z.z,z.f,z.d));this.groundU.uZN.value=list.length;}
 // ---------- the continuous world (?mundo) ----------
 // Zones load on demand: the hero's and its trail neighbours, a new one in the background while the hero walks; one no
 // longer wanted is dropped 20 s later (so walking back and forth across a trail's middle does not rebuild it). The
 // ground is in 60 m blocks on a fixed world grid, each with its own piece of the trodden-earth mask, a block a frame.
 private trails=new Map<Trail,T.Group>();private chunks=new Map<string,{mesh:T.Mesh;tex:T.CanvasTexture;cx:CanvasRenderingContext2D;box:T.Vector3}>();private groundG=new T.Group();
 private chunkQ:string[]=[];private zoneQ:BiomeId[]=[];private unwanted=new Map<BiomeId,number>();private focusW={x:0,z:0};private worldTok=0;
 private wantZones(id:BiomeId){const s=new Set<BiomeId>([id]);for(const t of TRAILS){if(t.a===id)s.add(t.b);if(t.b===id)s.add(t.a);}return s;}
 private startWorld(id:BiomeId){
  this.worldTok=++this.token;this.clearGroup(this.group);this.colliders=[];this.flameSpots=[];this.glows=[];this.surfaces=[];this.portals=[];this.portalMats=[];this.portalLook=new Map();this.air=null;
  this.worldOn=true;this.relief=true;this.zones=new Map();this.origin=null;this.focusW=zoneAt(id);
  this.groundMesh.visible=false;this.scene.add(this.groundG);this.sky.visible=true;
  this.bloom.threshold=1.6;this.bloom.strength=.3;this.sunOff.set(-17,20,12);
  for(const z of this.wantZones(id))this.loadZone(z);
  this.syncChunks(true);
 }
 // builds a region where the Atlas puts it: at once (now), or a step a frame (stream); its own lists are bound while a
 // step runs (buildRegion writes into this.colliders and the rest) and what the game is using is put back after
 private building:{id:BiomeId;z:Zone;it:Generator<void,void,void>}|null=null;
 private loadZone(id:BiomeId,now=!this.origin){
  const zs=this.zones!;if(zs.has(id))return;
  if(this.building&&(this.building.id===id||now))while(!this.buildStep()){/* finish it */}
  if(zs.has(id))return;
  const z:Zone={id,group:new T.Group(),colliders:[],flameSpots:[],portals:[],portalLook:new Map(),habitats:[],hillocks:[]};
  this.building={id,z,it:this.regionSteps(id,this.worldTok)};
  if(now)while(!this.buildStep()){/* all at once */}
 }
 private buildStep(){
  const B=this.building!,z=B.z,c=zoneAt(B.id);
  const keep={g:this.group,col:this.colliders,fl:this.flameSpots,po:this.portals,pl:this.portalLook,hab:this.habitats,hil:this.hillocks,h:this.hOff,b:this.biome};
  this.group=z.group;this.colliders=z.colliders;this.flameSpots=z.flameSpots;this.portals=z.portals;this.portalLook=z.portalLook;this.habitats=z.habitats;this.hillocks=z.hillocks;this.hOff={x:c.x,z:c.z};this.biome=B.id;
  this.fire.set(CAMP.fire.x,0,CAMP.fire.z);
  let done=false;
  try{done=!!B.it.next().done;}finally{
   z.habitats=this.habitats;z.hillocks=this.hillocks;
   this.group=keep.g;this.colliders=keep.col;this.flameSpots=keep.fl;this.portals=keep.po;this.portalLook=keep.pl;this.habitats=keep.hab;this.hillocks=keep.hil;this.hOff=keep.h;this.biome=keep.b;}
  if(done){this.building=null;this.finishZone(z);}
  return done;
 }
 private finishZone(z:Zone){
  const zs=this.zones!,id=z.id;zs.set(id,z);
  // during play the new region waits off stage until its shaders are ready (it lies a trail away, out of sight)
  if(this.origin){void this.warm(z.group).then(()=>{if(!z.group.userData.dropped)this.scene.add(z.group);});this.onZoneLoaded?.(id);}else this.scene.add(z.group);
  // the trails whose two ends are both loaded now
  TRAILS.forEach((t,i)=>{if(!this.trails.has(t)&&zs.has(t.a)&&zs.has(t.b)){const g=new T.Group();this.scene.add(g);this.trails.set(t,g);this.trailFlora(t,i,g);}});this.syncBarriers();
  this.zonesChanged();
  if(this.origin){if(!this.wantZones(this.biome).has(id))this.unwanted.set(id,0);this.syncChunks(false);}
 }
 private dropZone(id:BiomeId){
  const zs=this.zones!,z=zs.get(id);if(!z)return;
  z.group.userData.dropped=true;this.clearGroup(z.group);this.scene.remove(z.group);zs.delete(id);
  this.glows=this.glows.filter(g=>{let o:T.Object3D|null=g.m;while(o&&o!==z.group)o=o.parent;return !o;});
  for(const [t,g] of this.trails)if(t.a===id||t.b===id){g.userData.dropped=true;this.clearGroup(g);this.scene.remove(g);this.trails.delete(t);this.barriers.delete(t);}
  this.zonesChanged();
 }
 // the ground shader's regions and the merged lists follow what is loaded
 private zonesChanged(){
  this.wxList=[...this.zones!.keys()].slice(0,4);
  this.setZones(this.wxList.map(id=>{const c=zoneAt(id);return{x:c.x,z:c.z,f:id==='domain'?1:0,d:id==='dunes'?1:0};}));
  if(this.origin)this.link();
 }
 private dropWorld(){
  for(const z of this.zones!.values()){z.group.userData.dropped=true;this.clearGroup(z.group);this.scene.remove(z.group);}
  for(const g of this.trails.values()){g.userData.dropped=true;this.clearGroup(g);this.scene.remove(g);}this.trails.clear();this.barriers.clear();
  for(const k of [...this.chunks.keys()])this.dropChunk(k);this.scene.remove(this.groundG);this.groundMesh.visible=true;this.chunkQ=[];this.zoneQ=[];this.unwanted.clear();this.building=null;
  this.clearGroup(this.fx);this.zones=null;this.worldOn=false;this.origin=null;this.hOff={x:0,z:0};this.group=this.home;
  this.colliders=[];this.flameSpots=[];this.portals=[];this.portalLook=new Map();this.habitats=[];this.hillocks=[];
  this.groundU.uOrigin.value.set(0,0);this.maskBox={x:-150,z:-150,L:300};
 }
 /** make a joined region the origin; returns how far the origin moved (subtract it from positions kept by the game) */
 enter(id:BiomeId){
  if(!this.zones!.has(id)){this.zoneQ=this.zoneQ.filter(q=>q!==id);this.loadZone(id,true);}
  const c=zoneAt(id),off=this.origin?{x:c.x-this.origin.x,z:c.z-this.origin.z}:{x:0,z:0};
  this.origin={x:c.x,z:c.z};this.hOff=this.origin;this.biome=id;this.link();
  const z=this.zones!.get(id)!;if(!z.group.parent)this.scene.add(z.group);this.habitats=z.habitats;this.portals=z.portals;this.portalLook=z.portalLook;
  this.applyLook(lookOf(id));(this.grade.uniforms.paint as {value:number}).value=lookOf(id).paint;
  // the air of the region one is in
  this.clearGroup(this.fx);this.air=null;this.airKind=BIOMES[id].ambient;this.makeAir(this.airKind);
  // what the new region wants: its neighbours load in the background, the ones no longer wanted wait to be dropped
  const want=this.wantZones(id);
  for(const k of this.zones!.keys())if(want.has(k))this.unwanted.delete(k);else if(!this.unwanted.has(k))this.unwanted.set(k,0);
  for(const k of want)if(!this.zones!.has(k)&&!this.zoneQ.includes(k))this.zoneQ.push(k);
  // a jump (the region chips, a new game) needs the ground under the hero at once; walking in, it is there already
  this.focusW={x:c.x,z:c.z};this.syncChunks(false);this.flushChunks(90);
  return off;
 }
 // the loaded regions, trails and ground drawn around the region in use, and their colliders in its coordinates
 private link(){
  const c=this.origin!;this.colliders=[];this.flameSpots=[];this.hillocks=[];
  for(const [zid,z] of this.zones!){const p=zoneAt(zid),dx=p.x-c.x,dz=p.z-c.z;z.group.position.set(dx,0,dz);
   for(const k of z.colliders)this.colliders.push({x:k.x+dx,z:k.z+dz,r:k.r});
   for(const f of z.flameSpots)this.flameSpots.push({p:new T.Vector3(f.p.x+dx,f.p.y,f.p.z+dz),s:f.s});
   for(const m of z.hillocks)this.hillocks.push({...m,x:m.x+dx,z:m.z+dz});}
  for(const g of this.trails.values())g.position.set(-c.x,0,-c.z);
  this.groundG.position.set(-c.x,0,-c.z);this.groundU.uOrigin.value.set(c.x,c.z);
 }
 // one step of the background work a frame: a region, or else a block of ground; regions left behind are dropped
 private stream(dt:number){
  if(!this.zones)return;
  for(const [id,t] of this.unwanted){const n=t+dt;if(n>20){this.unwanted.delete(id);this.dropZone(id);this.syncChunks(false);}else this.unwanted.set(id,n);}
  if(this.building){this.buildStep();return;}
  if(this.zoneQ.length){this.loadZone(this.zoneQ.shift()!,false);return;}
  const k=this.chunkQ.shift();if(k&&!this.chunks.has(k))this.buildChunk(k);
 }
 /** tests: the loading as it stands, and finishing it at once (the dropping included) */
 streamState(){return{zones:[...(this.zones?.keys()??[])],trails:this.trails.size,chunks:this.chunks.size,queued:this.chunkQ.length+this.zoneQ.length+(this.building?1:0),leaving:[...this.unwanted.keys()]};}
 settle(){if(!this.zones)return;for(const id of [...this.unwanted.keys()]){this.unwanted.delete(id);this.dropZone(id);}if(this.building)while(!this.buildStep()){/* finish it */}while(this.zoneQ.length)this.loadZone(this.zoneQ.shift()!,true);this.syncChunks(true);}
 // ---------- weather (continuous world) ----------
 // Each region has its own weather (CLIMATE): showers now and then in one, rain that never stops in another, never a
 // drop over the Siroco. Under rain the sky closes, the ground darkens and shines as it soaks, puddles gather in the
 // hollows of the trodden earth and the flat grass, with rings where the drops fall in; afterwards it all dries slowly,
 // the puddles last. What the hero sees is the regions' weather blended by how near each is, so walking a trail from
 // a dry region into a wet one the rain comes on along the way. ?chuva starts in the rain with the puddles full.
 private wz=new Map<BiomeId,Wx>(WORLD_ZONES.map(id=>[id,startWx(id)]));
 private wxHere={rain:0,wet:0,pool:0};private wxList:BiomeId[]=[];
 /** the weather at the world point (x, z), from the regions in list */
 private wxAt(x:number,z:number,list:BiomeId[]){
  let s=0,r=0,we=0,po=0;
  for(const id of list){const c=zoneAt(id),v=this.wz.get(id);if(!v)continue;const w=1/(1+(Math.hypot(x-c.x,z-c.z)/60)**4);s+=w;r+=w*v.rain;we+=w*v.wet;po+=w*v.pool;}
  return s>0?{rain:r/s,wet:we/s,pool:po/s}:{rain:0,wet:0,pool:0};
 }
 private rainFx:T.LineSegments|null=null;private rainU={uT:{value:0},uFocus:{value:new T.Vector3()},uRain:{value:0}};
 private weather(dt:number,focus:T.Vector3){
  for(const [id,w] of this.wz){
   const c=CLIMATE[id];w.next-=dt;
   if(w.next<=0){
    if(c.p<=0){w.want=0;w.next=1e9;}
    else if(c.p>=1||w.want<=0){w.want=rnd(c.lo,c.hi);w.next=showerLen(id);}   // a shower, or how hard the rain falls now
    else{w.want=0;w.next=dryLen(id);}
   }
   w.rain+=Math.sign(w.want-w.rain)*Math.min(Math.abs(w.want-w.rain),dt/8);
   if(w.rain>.05){w.wet=Math.min(1,w.wet+dt*.045*w.rain);w.pool=Math.min(1,w.pool+dt*.016*w.rain);}
   else{w.wet=Math.max(0,w.wet-dt*.006);w.pool=Math.max(0,w.pool-dt*.004);}
  }
  const o=this.origin!,h=this.wxHere=this.wxAt(focus.x+o.x,focus.z+o.z,WORLD_ZONES);
  // the ground works out its own wetness per vertex from the loaded regions' (uWet only skips it all when none is wet)
  const g=this.groundU;let top=0;
  this.wxList.forEach((id,i)=>{const v=this.wz.get(id)!;g.uZW.value[i].set(v.wet,v.pool,v.rain,0);top=Math.max(top,v.wet);});
  g.uWet.value=top;g.uGT.value=(g.uGT.value+dt)%1000;
  const w=h;
  if(w.rain>.01){if(!this.rainFx)this.makeRain();this.rainFx!.visible=true;this.rainU.uRain.value=w.rain;this.rainU.uFocus.value.copy(focus);this.rainU.uT.value=(this.rainU.uT.value+dt)%1000;}
  else if(this.rainFx)this.rainFx.visible=false;
 }
 // a grey sky over whatever light the place has
 private overcast(o:number){
  const g=this.tc[0].set('#8f9aa2'),e=o*.6,fog=this.scene.fog as T.FogExp2;
  (this.scene.background as T.Color).lerp(g,e);fog.color.lerp(g,e);fog.density*=1+o*1.1;
  this.moon.intensity*=1-.45*o;this.hemi.intensity*=1-.12*o;this.hemi.color.lerp(g,e*.5);this.scene.environmentIntensity*=1-.3*o;
  for(const v of [this.skyU.hz.value,this.skyU.mid.value,this.skyU.top.value])v.lerp(SKY_GREY,e);
 }
 // falling streaks in a 40 m box that follows the hero (the drops stay put in the world, the box wraps round him);
 // all on the GPU: the share drawn grows with the rain
 private makeRain(){
  const N=LITE?700:1600,p=new Float32Array(N*6),e=new Float32Array(N*2);
  for(let i=0;i<N;i++){const x=(Math.random()-.5)*40,y=Math.random()*14,z=(Math.random()-.5)*40;p.set([x,y,z,x,y,z],i*6);e[i*2]=0;e[i*2+1]=1;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
  const m=new T.ShaderMaterial({uniforms:this.rainU,transparent:true,depthWrite:false,
   vertexShader:`uniform float uT,uRain;uniform vec3 uFocus;attribute float e;varying float vA;
void main(){vec3 s=position;float r=fract(s.x*12.9898+s.z*78.233+s.y*3.7);
 float y=mod(s.y-uT*(11.+r*4.),14.);vec3 w=vec3(uFocus.x+mod(s.x-uFocus.x+20.,40.)-20.,y,uFocus.z+mod(s.z-uFocus.z+20.,40.)-20.);
 w+=e*vec3(-.06,-.6,-.03);vA=r<uRain?.32+.18*r:0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:'varying float vA;void main(){if(vA<=0.)discard;gl_FragColor=vec4(.82,.87,.92,vA);}'});
  const l=new T.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=3;this.scene.add(l);this.rainFx=l;
 }
 /** how deep in a puddle (0..1) the point (x, z) of the coordinates in use is: the ground shader's puddles, worked out
  * the same way, so a foot splashes where a puddle shows */
 puddleAt(x:number,z:number){
  if(!this.origin||this.groundU.uWet.value<=0)return 0;
  const wx=x+this.origin.x,wz=z+this.origin.z,w=this.wxAt(wx,wz,this.wxList);if(w.wet<=0||w.pool<=0||rimAt(wx,wz)>.02)return 0;
  const c=this.chunks.get(Math.floor(wx/CHUNK)+','+Math.floor(wz/CHUNK));let dirtA=0;
  if(c){const cv=c.tex.image as HTMLCanvasElement,N=cv.width,u=c.box,X=Math.floor((wx-u.x)/u.z*N),Y=Math.floor((wz-u.y)/u.z*N);
   const m=c.cx.getImageData(Math.min(N-1,Math.max(0,X)),Math.min(N-1,Math.max(0,Y)),1,1).data[0]/255;
   const edge=m>.13?m+(fbmCPU(wx*.7,wz*.7)-.5)*.32:m-1;dirtA=sstep(.40,.47,edge);}
  const pf=vnCPU(wx*.13+31,wz*.13+7)*.65+vnCPU(wx*.41+3,wz*.41+17)*.35,lim=.86+(.68-.86)*dirtA,th=1.02+(lim-1.02)*w.pool;
  return sstep(th,th+.03,pf);
 }
 /** tests: the weather where the hero is and in each region, and setting it (in every region, or in zone; hold: no
  * change on its own for 10 minutes) */
 weatherState(){return{...this.wxHere,zones:Object.fromEntries([...this.wz].map(([id,v])=>[id,{...v}]))};}
 setWeather(v:{rain?:number;wet?:number;pool?:number;hold?:boolean;next?:number;zone?:BiomeId}){
  for(const [id,w] of this.wz){if(v.zone&&id!==v.zone)continue;
   if(v.rain!==undefined){w.rain=w.want=v.rain;}if(v.wet!==undefined)w.wet=v.wet;if(v.pool!==undefined)w.pool=v.pool;if(v.hold)w.next=600;if(v.next!==undefined)w.next=v.next;}
 }
 /** tests: each region's climate */
 climate(){return CLIMATE;}
 // ---------- the ground in blocks ----------
 private chunkKeys(){
  const out=new Set<string>(),add=(x0:number,x1:number,z0:number,z1:number)=>{for(let i=Math.floor(x0/CHUNK);i<=Math.floor(x1/CHUNK);i++)for(let j=Math.floor(z0/CHUNK);j<=Math.floor(z1/CHUNK);j++)out.add(i+','+j);};
  for(const id of this.zones!.keys()){const c=zoneAt(id);add(c.x-150,c.x+150,c.z-150,c.z+150);}
  for(const t of this.trails.keys())for(let i=0;i<t.pts.length;i+=10){const p=t.pts[i];add(p.x-60,p.x+60,p.z-60,p.z+60);}
  return out;
 }
 // drops the blocks no loaded region needs; queues (now: builds) the missing ones, nearest to the hero first
 private syncChunks(now:boolean){
  const want=this.chunkKeys();for(const k of [...this.chunks.keys()])if(!want.has(k))this.dropChunk(k);
  const f=this.focusW,d=(k:string)=>{const [i,j]=k.split(',').map(Number);return Math.hypot((i+.5)*CHUNK-f.x,(j+.5)*CHUNK-f.z);};
  this.chunkQ=[...want].filter(k=>!this.chunks.has(k)).sort((a,b)=>d(a)-d(b));
  if(now)this.flushChunks(1e9);
 }
 private flushChunks(r:number){const f=this.focusW;this.chunkQ=this.chunkQ.filter(k=>{const [i,j]=k.split(',').map(Number);
  if(Math.hypot((i+.5)*CHUNK-f.x,(j+.5)*CHUNK-f.z)>r)return true;this.buildChunk(k);return false;});}
 private dropChunk(k:string){const c=this.chunks.get(k);if(!c)return;c.mesh.geometry.dispose();(c.mesh.material as T.Material).dispose();c.tex.dispose();this.groundG.remove(c.mesh);this.chunks.delete(k);}
 // heights from the world's land (the same at a shared edge, so the blocks meet), normals from the slope around each
 // point (not from the block's own triangles, which would light the edges differently)
 private buildChunk(k:string){
  const [ci,cj]=k.split(',').map(Number),step=LITE?3:2,n=CHUNK/step,x0=ci*CHUNK,z0=cj*CHUNK,W=n+3,H=new Float32Array(W*W);
  for(let a=0;a<W;a++)for(let b=0;b<W;b++)H[a*W+b]=rimAt(x0+(b-1)*step,z0+(a-1)*step);
  const V=n+1,pos=new Float32Array(V*V*3),nor=new Float32Array(V*V*3),idx=new Uint16Array(n*n*6);
  for(let a=0;a<V;a++)for(let b=0;b<V;b++){const h=(r:number,c:number)=>H[(a+1+r)*W+b+1+c],o=(a*V+b)*3;
   pos[o]=x0+b*step;pos[o+1]=h(0,0);pos[o+2]=z0+a*step;
   const nx=-(h(0,1)-h(0,-1))/(2*step),nz=-(h(1,0)-h(-1,0))/(2*step),l=Math.hypot(nx,1,nz);nor[o]=nx/l;nor[o+1]=1/l;nor[o+2]=nz/l;}
  let q=0;for(let a=0;a<n;a++)for(let b=0;b<n;b++){const i0=a*V+b,i1=i0+1,i2=i0+V,i3=i2+1;idx[q++]=i0;idx[q++]=i2;idx[q++]=i1;idx[q++]=i1;idx[q++]=i2;idx[q++]=i3;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
  // the mask's texel centres sit on the block's edges, so two blocks read the same value where they meet
  const N=LITE?128:256,hp=CHUNK/(2*(N-1)),box=new T.Vector3(x0-hp,z0-hp,CHUNK+2*hp),cv=document.createElement('canvas');cv.width=cv.height=N;
  const cx=cv.getContext('2d',{willReadFrequently:true})!;this.worldMask(cx,N,{x:box.x,z:box.y,L:box.z});
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.NoColorSpace;
  const mesh=new T.Mesh(g,this.paintedGround(tex,box));mesh.receiveShadow=true;this.groundG.add(mesh);this.chunks.set(k,{mesh,tex,cx,box});
 }
 /** the joined region the hero has walked into (more than halfway along the trail), if not the current one */
 crossing(p:T.Vector3):BiomeId|null{
  if(!this.zones||!this.origin)return null;const w=this.weights(p);return w.other&&w.k>.6&&this.zones.has(w.other)?w.other:null;
 }
 private weights(p:T.Vector3){
  const wx=p.x+this.origin!.x,wz=p.z+this.origin!.z;let other:BiomeId|null=null,bw=0,cw=0;
  for(const id of WORLD_ZONES){const c=zoneAt(id),w=1/(1+(Math.hypot(wx-c.x,wz-c.z)/60)**4);if(id===this.biome)cw=w;else if(w>bw){bw=w;other=id;}}
  return{other,k:other?bw/(bw+cw):0};
 }
 /** where a loaded joined region's centre lies in the coordinates in use, or null */
 zoneOffset(id:BiomeId){if(!this.zones?.has(id)||!this.origin)return null;const c=zoneAt(id);return{x:c.x-this.origin.x,z:c.z-this.origin.z};}
 /** a trail to a neighbouring region is closed (the journey has not opened that region yet) */
 lockTrail(id:BiomeId,on:boolean){if(on)this.locked.add(id);else this.locked.delete(id);this.syncBarriers();}
 // A closed trail is barred where it leaves the open region: a curtain of the expedition's energy between two pylons.
 // It stands just past the line the hero is held at; when the journey opens the region beyond it flickers and goes out.
 private barriers=new Map<Trail,{g:T.Group;to:BiomeId;at:P;shown:number;want:number;u:{uT:{value:number};uK:{value:number}}}>();
 private syncBarriers(){
  for(const [t,g] of this.trails){
   const shut=this.locked.has(t.a)||this.locked.has(t.b),b=this.barriers.get(t);
   if(shut&&!b)this.buildBarrier(t,g);else if(b)b.want=shut?1:0;
  }
 }
 private buildBarrier(t:Trail,grp:T.Group){
  const fromA=!this.locked.has(t.a),near=fromA?t.a:t.b,to=fromA?t.b:t.a,c=zoneAt(near),pts=fromA?t.pts:[...t.pts].reverse();
  let i=1;while(i<pts.length-2&&Math.hypot(pts[i].x-c.x,pts[i].z-c.z)<ARENA+.8)i++;
  const p=pts[i],dx=pts[i+1].x-pts[i-1].x,dz=pts[i+1].z-pts[i-1].z,L=Math.hypot(dx,dz)||1,W=t.half*2+1.6,H=3.4;
  const g=new T.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(dx/L,dz/L);   // the curtain's plane across the trail
  const u={uT:{value:0},uK:{value:1}};
  const veil=new T.Mesh(new T.PlaneGeometry(W,H),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT,uK;varying vec2 vU;
void main(){vec2 q=vec2(vU.x*${W.toFixed(2)},vU.y*${H.toFixed(2)});
 vec2 c=abs(fract(q/.45)-.5);float grid=smoothstep(.44,.5,max(c.x,c.y));
 float rise=fract(vU.y*1.6-uT*.4),band=smoothstep(0.,.04,rise)*smoothstep(.22,.04,rise);
 float scan=.5+.5*sin(q.y*38.-uT*6.);
 float side=smoothstep(0.,.03,vU.x)*smoothstep(1.,.97,vU.x),top=1.-smoothstep(.55,1.,vU.y),foot=smoothstep(.18,0.,vU.y);
 float a=(.07+grid*.2+band*.22+scan*.04)*top*side+foot*.35*side;
 float fl=uK<1.?step(.35,fract(sin(floor(uT*24.)*91.7)*437.5))*uK:1.;
 gl_FragColor=vec4(vec3(.3,.78,1.)*a*fl,1.);}`}));
  veil.position.y=H/2;veil.renderOrder=4;veil.frustumCulled=false;g.add(veil);
  const metal=new T.MeshStandardMaterial({color:'#3b4248',metalness:.6,roughness:.45}),glow=new T.MeshBasicMaterial({color:'#86e4ff'});
  for(const sd of [-1,1]){const x=sd*(W/2+.15);
   const base=new T.Mesh(new T.BoxGeometry(.7,.3,.7),metal);base.position.set(x,.15,0);
   const post=new T.Mesh(new T.CylinderGeometry(.16,.22,3.7,8),metal);post.position.set(x,1.85+.15,0);
   g.add(base,post);base.castShadow=post.castShadow=true;
   for(const y of [1.1,2.3,3.55]){const r=new T.Mesh(new T.CylinderGeometry(.2,.2,.08,8),glow);r.position.set(x,y,0);g.add(r);}
  }
  const line=new T.Mesh(new T.PlaneGeometry(W,.12),glow);line.rotation.x=-Math.PI/2;line.position.y=.02;g.add(line);
  g.userData.mats=[veil.material,metal,glow];grp.add(g);
  this.barriers.set(t,{g,to,at:{x:p.x,z:p.z},shown:1,want:1,u});
 }
 /** the region beyond a closed trail whose barrier stands within r of p (coordinates in use), for the message */
 barrierNear(p:T.Vector3,r=8):BiomeId|null{
  if(!this.origin)return null;for(const b of this.barriers.values())if(b.want>0&&Math.hypot(p.x+this.origin.x-b.at.x,p.z+this.origin.z-b.at.z)<r)return b.to;return null;
 }
 /** tests: where the barriers stand (coordinates in use) and how lit they are */
 barrierState(){const o=this.origin??{x:0,z:0};return[...this.barriers.values()].map(b=>({to:b.to,x:b.at.x-o.x,z:b.at.z-o.z,shown:b.shown,want:b.want}));}
 private stepBarriers(dt:number){
  for(const [t,b] of this.barriers){b.u.uT.value=(b.u.uT.value+dt)%1000;
   // opening: the curtain flickers out, then the pylons sink into the ground
   const goal=b.want>0?1:-1;
   if(b.shown!==goal){b.shown=goal>0?Math.min(1,b.shown+dt/.6):Math.max(-1,b.shown-dt/1.6);b.u.uK.value=Math.max(0,b.shown);
    const sink=Math.max(0,-b.shown);for(const m of b.g.children){m.userData.y??=m.position.y;m.position.y=m.userData.y-sink*sink*4.2;}
    if(b.shown<=-1){b.g.parent?.remove(b.g);for(const m of b.g.userData.mats as T.Material[])m.dispose();b.g.traverse(o=>(o as T.Mesh).geometry?.dispose());this.barriers.delete(t);}}}
 }
 /** where to walk to follow the trail toward a joined region: a point a little ahead along it, or null */
 trailGuide(to:BiomeId,p:T.Vector3){
  if(!this.zones||!this.origin)return null;const t=TRAILS.find(x=>(x.a===this.biome&&x.b===to)||(x.b===this.biome&&x.a===to));if(!t)return null;
  // off the trail (in the region still) aim just ahead of its nearest point, so the way never cuts across a hillside
  const n=trailNear(t,p.x+this.origin.x,p.z+this.origin.z),fwd=t.b===to,ahead=n.d>t.half-1.5?2:9,i=Math.max(0,Math.min(t.pts.length-1,n.i+(fwd?ahead:-ahead))),q=t.pts[i];
  return new T.Vector3(q.x-this.origin.x,0,q.z-this.origin.z);
 }
 /** (tests) the point a fraction f of the way along the trail from here toward a joined region, in region coordinates */
 trailAt(to:BiomeId,f:number){
  if(!this.zones||!this.origin)return null;const t=TRAILS.find(x=>(x.a===this.biome&&x.b===to)||(x.b===this.biome&&x.a===to));if(!t)return null;
  const n=t.pts.length-1,q=t.pts[Math.round((t.b===to?f:1-f)*n)];return new T.Vector3(q.x-this.origin.x,0,q.z-this.origin.z);
 }
 /** (tests) how far a point lies outside the walkable land, in metres (negative: inside) */
 walkable(p:T.Vector3){return this.origin?walkDist(p.x+this.origin.x,p.z+this.origin.z):Math.hypot(p.x,p.z)-ARENA;}
 // the ground of the whole world: one grid, the hills rising wherever the land is not walkable
 // the land along a trail: the camp's broadleaves and pines turning into the forest's twisted and dead trees, bushes,
 // ferns and grass at the edge, a few stones; on the slopes beside the trail, never on it
 private trailFlora(t:Trail,ti:number,grp:T.Group){
  const place:Place={},r=rng(929+ti*17),put=(k:string,x:number,z:number,s:number)=>{(place[k]??=[]).push({x,z,s,ry:r()*6.283,tilt:(r()-.5)*.15});};
  const k=LITE?.55:1;
  {const n=t.pts.length,toForest=t.b==='domain'?1:t.a==='domain'?-1:0;
   for(let i=0;i<n;i++){
    const p=t.pts[i],q=t.pts[Math.min(n-1,i+1)],o=t.pts[Math.max(0,i-1)],dx=q.x-o.x,dz=q.z-o.z,L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;
    const f=toForest>0?i/(n-1):toForest<0?1-i/(n-1):0,forest=r()<f*f*(3-2*f);
    for(const side of [-1,1]){
     const at=(d:number)=>({x:p.x+nx*side*d+(r()-.5)*2.4,z:p.z+nz*side*d+(r()-.5)*2.4});
     const tree=()=>forest?['p_twisted','p_twisted2','p_dead2','p_pine','p_tree'][Math.floor(r()*5)]:['p_pine','p_tree','p_tree'][Math.floor(r()*3)];
     // a near row of trees flanking the trail, a deeper wood behind it on the slope
     // (the near row stays smaller and a little back: a full tree beside the trail stood between the camera and the hero)
     if(r()<.5*k){const a=at(t.half+6+r()*5);put(tree(),a.x,a.z,.7+r()*.3);}
     for(let w=0;w<2;w++)if(r()<.75*k){const a=at(t.half+11+r()*22);put(tree(),a.x,a.z,.95+r()*.75);}
     if(r()<.75*k){const a=at(t.half-.5+r()*4);put('p_bush',a.x,a.z,.8+r()*.6);}
     if(r()<.05){const a=at(t.half+4+r()*8);put('p_boulder',a.x,a.z,.35+r()*.3);}
     if(r()<.55){const a=at(t.half-1.5+r()*4);put(forest?'p_fern':r()<.5?'p_fern':'p_plant',a.x,a.z,.8+r()*.5);}
     for(let g=0;g<(LITE?2:4);g++){const a=at(t.half-3+r()*5);put('p_grass',a.x,a.z,.8+r()*.7);}
     if(r()<.14){const a=at(t.half+r()*5);put('p_rock',a.x,a.z,.6+r()*.9);}
     if(r()<.25*f){const a=at(t.half-1+r()*3);put(r()<.6?'p_mush':'p_shelf',a.x,a.z,.8+r()*.6);}
     if(r()<.3*(1-f)){const a=at(t.half-2+r()*4);put(r()<.5?'p_flower':'p_clover',a.x,a.z,.8+r()*.5);}
    }
   }
  }
  // low plants up to the trail's edge, the rest off the walkable land; none inside a region (it has its own)
  for(const kind of Object.keys(place))place[kind]=place[kind].filter(p=>{const d=walkDist(p.x,p.z);
   return (EDGE.has(kind)?d>-1.2:d>1.5)&&WORLD_ZONES.every(id=>{const c=zoneAt(id);return Math.hypot(p.x-c.x,p.z-c.z)>ARENA+2;});});
  this.loadNature(place,'#ffffff','#ffffff',this.worldTok,grp,(x,z)=>rimAt(x,z),'trail');
 }
 // what belongs to a region: props, nature, the arena, the camp, its portals and the homes of its creatures
 private buildRegion(id:BiomeId,tok:number){const it=this.regionSteps(id,tok);while(!it.next().done){/* all at once */}}
 // the region's build in steps: a frame apart when a region loads in the background, all at once otherwise (the random
 // numbers are drawn in the same order either way, so the region comes out the same)
 private *regionSteps(id:BiomeId,tok:number):Generator<void,void,void>{
  const b=BIOMES[id],seed=11+id.length*7,place:Place={};let r=rng(seed);
  const put=(kind:string,x:number,z:number,s:number,tilt=0)=>{(place[kind]??=[]).push({x,z,s,ry:r()*6.283,tilt});};
  this.keepOut=id==='camp'?20:id==='domain'?24:0;
  const ring=(n:number,dMin:number,dMax:number,f:(x:number,z:number,i:number)=>void)=>{for(let i=0;i<n;i++){const a=r()*6.283,d=dMin+r()*(dMax-dMin),x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.hypot(x,z)<Math.max(4,this.keepOut))continue;f(x,z,i);}};
  const col=(x:number,z:number,rr:number)=>this.colliders.push({x,z,r:rr});
  const rocks=(n:number)=>ring(n,7,ARENA*1.1,(x,z)=>{const s=.5+Math.pow(r(),2)*2.2;put(ROCKS[Math.floor(r()*ROCKS.length)],x,z,s,(r()-.5)*.4);if(s>1.3)col(x,z,s*.55);});
  const boulders=()=>{for(let i=0;i<14;i++){const a=i/14*6.283+r()*.3,d=ARENA*(.95+r()*.2);put('boulder',Math.cos(a)*d,Math.sin(a)*d,3+r()*3);}};
  // a wall of cliffs just outside the walkable ground frames every region
  const cliffs=(kinds:string[])=>{for(let i=0;i<16;i++){const a=i/16*6.283+r()*.15,d=ARENA+6+r()*5;put(kinds[i%kinds.length],Math.cos(a)*d,Math.sin(a)*d,.8+r()*.5);}};
  const trees=(n:number,kinds:string[],dMin=10,s0=.8,s1=1.25)=>ring(n,dMin,ARENA*1.12,(x,z)=>{put(kinds[Math.floor(r()*kinds.length)],x,z,s0+r()*(s1-s0));col(x,z,.6);});
  const plants=(n:number,kinds:string[],s0=.7,s1=1.3)=>{let c=this.spot(r,5,ARENA);for(let k=0;k<n;k++){if(k%5===0)c=this.spot(r,5,ARENA*1.05);put(kinds[Math.floor(r()*kinds.length)],c.x+(r()-.5)*4,c.z+(r()-.5)*4,s0+r()*(s1-s0));}};
  if(id==='camp'&&PAINTED){
   // the arranged part comes from the layout (layouts/camp.json, in-game editor); the rest below is scattered
   this.layoutProps(place,LAYOUT.props);
   this.paintedMounds(place);yield;
   plants(26,['p_fern','p_plant']);plants(45,['p_flower','p_clover']);plants(12,['p_mush'],.8,1.5);plants(25,['p_pebble'],.7,1.6);
   this.keepOut=13;plants(FINISH?1100:PHONE?240:420,['p_grass'],.8,1.6);this.keepOut=20;
   // a stone path from the camp to the north gate
   for(let z=-11;z>-33;z-=1.25)put('p_path',(r()-.5)*.8+Math.sin(z*.18)*1.2,z+(r()-.5)*.3,.8+r()*.35);
   yield;yield* this.campSteps();yield;
   // a forest on the hills beyond the walkable ground (its own seed, so the camp layout above is unchanged)
   const r2=rng(907),far=(n:number,kinds:string[],d0:number,d1:number,s0:number,s1:number)=>{for(let i=0;i<n;i++){const a=r2()*6.283,d=d0+r2()*(d1-d0);(place[kinds[Math.floor(r2()*kinds.length)]]??=[]).push({x:Math.cos(a)*d,z:Math.sin(a)*d,s:s0+r2()*(s1-s0),ry:r2()*6.283,tilt:(r2()-.5)*.2});}};
   const fk=PHONE&&!FINISH?.6:1;far(Math.round(170*fk),['p_pine','p_pine','p_tree'],ARENA+6,ARENA+65,.95,1.7);far(Math.round(60*fk),['p_bush'],ARENA+3,ARENA+40,.9,1.6);far(24,['p_boulder','p_rock'],ARENA+6,ARENA+50,.8,1.8);
  }else if(id==='domain'&&PAINTED){
   // Profundezas do Guardião, painted: a dense, tall forest closing round the guardian's stone circle. Twisted and dead
   // trees among the broadleaves and pines, shelf fungus at their feet, ferns and mushrooms on a mossy floor.
   // mounds, the ring's trees, rocks and shelf fungus come from the layout (layouts/domain.json, editor ?editor=domain)
   this.paintedMounds(place,DOMAIN.mounds,true);this.layoutProps(place,DOMAIN.props,1.4);
   // those used to be drawn here from 607 random numbers: the scatter below goes on from the same point of the
   // sequence, so the plants, the grass and the arena's stones stay where they were
   r=rngAt(seed,607);
   plants(70,['p_fern','p_fern','p_plant']);plants(30,['p_mush'],.8,1.6);plants(18,['p_shelf'],.8,1.4);plants(30,['p_clover']);plants(14,['p_flower']);plants(30,['p_pebble'],.7,1.6);plants(40,['p_bush'],.9,1.4);
   this.keepOut=19;plants(FINISH?900:PHONE?200:340,['p_grass'],.8,1.5);this.keepOut=24;
   yield;this.domainArena(r);this.lightShafts();yield;
   // the forest goes on over the hills (its own seed)
   const r2=rng(911),far=(n:number,kinds:string[],d0:number,d1:number,s0:number,s1:number)=>{for(let i=0;i<n;i++){const a=r2()*6.283,d=d0+r2()*(d1-d0);(place[kinds[Math.floor(r2()*kinds.length)]]??=[]).push({x:Math.cos(a)*d,z:Math.sin(a)*d,s:s0+r2()*(s1-s0),ry:r2()*6.283,tilt:(r2()-.5)*.2,far:1});}};
   const fk=LITE?.45:1;far(Math.round(240*fk),['p_pine','p_tree','p_tree','p_pine'],ARENA+5,ARENA+65,1.05,1.8);far(Math.round(70*fk),['p_bush'],ARENA+3,ARENA+40,.9,1.6);far(20,['p_boulder','p_rock'],ARENA+6,ARENA+50,.8,1.8);
   // phone: every other mushroom (2,300 triangles each, for a cap a hand wide), drawn after all the numbers are taken
   if(LITE&&place.p_mush)place.p_mush=place.p_mush.filter((_,i)=>i%2===0);
  }else if(id==='dunes'&&PAINTED){
   // Bacia do Siroco, painted: a sun-baked basin of rippled sand and cracked clay. Few, hardy plants: bleached dead
   // trees, flat olive crowns, dry bushes and straw grass, cacti (drawn in desert.ts: the kit has none) and desert rock;
   // the giant ribcages of something long dead, the biggest where Ivo's mission asks to examine the ribs.
   this.keepOut=8;
   trees(9,['d_dead'],10,.8,1.25);trees(7,['d_acacia'],12,.85,1.2);
   ring(36,7,ARENA*1.1,(x,z)=>{const s=.5+Math.pow(r(),2)*2.4;put('d_rock',x,z,s,(r()-.5)*.4);if(s>1.3)col(x,z,s*.55);});
   for(let i=0;i<10;i++){const a=i/10*6.283+r()*.4,d=ARENA*(.94+r()*.2),s=.7+r()*.6,x=Math.cos(a)*d,z=Math.sin(a)*d;put('d_boulder',x,z,s,(r()-.5)*.2);if(d<ARENA+2)col(x,z,s*2.6);}
   plants(28,['d_bush'],.8,1.3);plants(LITE?140:240,['d_grass'],.8,1.5);plants(40,['d_pebble'],.7,1.6);
   yield;this.ribcages(r);yield;this.desertFlora(r);yield;
   // the trails to the two portals stay open: no tree, rock or outcrop standing on them
   const onPath=(x:number,z:number)=>Math.abs(x)<3.4&&Math.abs(z)>8;
   this.colliders.splice(0,this.colliders.length,...this.colliders.filter(c=>!onPath(c.x,c.z)));
   for(const k of ['d_dead','d_acacia','d_rock','d_boulder','d_bush'])if(place[k])place[k]=place[k].filter(p=>!onPath(p.x,p.z));
   // beyond the edge: the basin goes on, sparse (its own seed)
   const r2=rng(913),far=(n:number,kinds:string[],d0:number,d1:number,s0:number,s1:number)=>{for(let i=0;i<n;i++){const a=r2()*6.283,d=d0+r2()*(d1-d0);(place[kinds[Math.floor(r2()*kinds.length)]]??=[]).push({x:Math.cos(a)*d,z:Math.sin(a)*d,s:s0+r2()*(s1-s0),ry:r2()*6.283,tilt:(r2()-.5)*.2,far:1});}};
   far(40,['d_dead','d_acacia','d_acacia'],ARENA+5,ARENA+60,.9,1.5);far(30,['d_boulder'],ARENA+6,ARENA+55,.8,1.8);far(30,['d_bush'],ARENA+3,ARENA+40,.9,1.5);
  }else if(id==='camp'){
   trees(10,['oak'],22);trees(10,['elm'],21);trees(8,['bush_tree'],20);trees(8,['fir'],24);
   ring(8,21,ARENA,(x,z)=>{put(r()<.5?'stump_a':'stump_b',x,z,.9+r()*.5);col(x,z,.45);});
   ring(6,22,ARENA,(x,z,i)=>{put(i%2?'log':'log_big',x,z,.9+r()*.3);col(x,z,1);});
   ring(14,20,ARENA*1.1,(x,z)=>put('branches',x,z,.8+r()*.6));
   rocks(45);cliffs(['cliff','cliff_b']);
   plants(30,['shrub_a','shrub_b','shrub_c']);plants(24,['fern']);plants(20,['weed','grass_clump']);plants(6,['roots'],.8,1.1);
   this.camp();this.keepOut=13;this.grass(r,1300,'#2c3a1e','#8aa05a',.3,0);this.keepOut=20;
  }else if(id==='springs'){
   trees(12,['oak'],10);trees(12,['elm'],10);trees(10,['bush_tree'],9);
   ring(8,10,ARENA,(x,z,i)=>{put(i%2?'log':'stump_a',x,z,.9+r()*.4);col(x,z,.6);});
   rocks(40);cliffs(['cliff','rock_face']);
   this.pools(r,9,'#1e5258');this.reeds(r,240,'#4f7a3a');
   plants(30,['fern']);plants(24,['nettle','weed']);plants(30,['dandelion']);plants(20,['shrub_a','shrub_c']);plants(26,['grass_clump']);
   this.grass(r,1600,'#24401e','#7aa84e',.34,0);
  }else if(id==='valley'){
   trees(14,['fir'],10);trees(10,['pine'],10);trees(6,['elm'],14);
   ring(8,12,ARENA*.95,(x,z)=>{put(r()<.5?'rock_face':'rock_face_b',x,z,.7+r()*.5);col(x,z,1.6);});
   rocks(55);boulders();cliffs(['cliff','rock_face','cliff_b']);
   this.monoliths(r,9);plants(20,['shrub_b','shrub_c']);plants(16,['grass_clump']);
   this.grass(r,1300,'#2a3420','#8a9a58',.3,0);
  }else if(id==='caldera'){
   ring(12,10,ARENA*1.1,(x,z)=>{put(r()<.5?'tree_a':'tree_b',x,z,.7+r()*.5);col(x,z,.5);});
   rocks(75);boulders();cliffs(['cliff','cliff_b']);
   this.lava(r,14);this.obsidian(r,48);
  }else if(id==='frost'){
   trees(16,['fir'],10);trees(10,['pine'],10);
   rocks(60);boulders();cliffs(['cliff','rock_face']);
   this.crystals(r,8,['#8fb8d0','#cfe8f4'],['#b8d8ec','#e8f6ff'],1.1,true);this.mounds(r,26,'#e8f0f8',2.2);
  }else if(id==='domain'){
   // the deep forest around the guardian's stone circle
   trees(14,['oak'],27);trees(12,['fir'],26);trees(10,['elm'],27);trees(8,['bush_tree'],26);
   ring(10,26,ARENA,(x,z)=>{put(r()<.5?'stump_a':'stump_b',x,z,.9+r()*.5);col(x,z,.45);});
   ring(8,26,ARENA,(x,z,i)=>{put(i%2?'log':'log_big',x,z,.9+r()*.3);col(x,z,1);});
   ring(16,25,ARENA*1.1,(x,z)=>put('branches',x,z,.8+r()*.6));
   rocks(30);boulders();cliffs(['cliff','cliff_b','rock_face']);
   plants(30,['fern']);plants(22,['shrub_a','shrub_b','shrub_c']);plants(14,['roots'],.8,1.2);plants(16,['nettle','weed']);
   this.grass(r,1100,'#26361c','#7e9a52',.3,0);this.domainArena(r);
  }else{
   trees(10,['succulent_tree'],10,.8,1.3);ring(10,12,ARENA*1.1,(x,z)=>{put(r()<.5?'alive_a':'alive_b',x,z,.7+r()*.5);col(x,z,.6);});
   ring(6,12,ARENA*1.1,(x,z)=>{put('tree_b',x,z,.7+r()*.4);col(x,z,.5);});
   rocks(45);boulders();cliffs(['cliff_b','cliff']);
   this.mounds(r,16,'#c89a68',3);this.bones(r,6);plants(30,['succulent']);plants(20,['rooibos']);
  }
  yield;
  // portals to the neighbouring regions: north leads on, south leads back
  // in the continuous world a joined neighbour is reached by a trail: no portal, the same ground kept clear where it was
  const i=BIOME_ORDER.indexOf(id),gates:T.Vector3[]=[];
  const gate=(p:T.Vector3,to:BiomeId,dir:1|-1)=>{if(this.worldOn&&TRAILS.some(t=>(t.a===id&&t.b===to)||(t.b===id&&t.a===to))){gates.push(p);this.signpost(p.z<0?3.6:-3.6,p.z<0?-29:29,to,dir);}else this.portal(p,to,dir);};
  if(i<BIOME_ORDER.length-1)gate(new T.Vector3(0,0,-ARENA+5),BIOME_ORDER[i+1],1);
  if(i>0)gate(new T.Vector3(0,0,ARENA-5),BIOME_ORDER[i-1],-1);
  const clear=[...this.portals.map(pt=>pt.pos),...gates];
  for(const pt of clear)this.colliders.splice(0,this.colliders.length,...this.colliders.filter(c=>Math.hypot(c.x-pt.x,c.z-pt.z)>4));
  for(const kind of Object.keys(place))place[kind]=place[kind].filter(p=>clear.every(pt=>Math.hypot(p.x-pt.x,p.z-pt.z)>5));
  if(this.worldOn){
   // nothing standing on a trail where it runs through the region or the hills around it
   const o=this.hOff,tr=(x:number,z:number)=>{let d=1e9;for(const t of TRAILS)d=Math.min(d,trailNear(t,x+o.x,z+o.z).d-t.half);return d;};
   // tall trees keep further off: from the game camera, behind and above the hero, one beside the trail hid the way
   for(const kind of Object.keys(place)){const m=EDGE.has(kind)?-1.2:/tree|pine|twisted|dead|boulder/.test(kind)?7:1.5;place[kind]=place[kind].filter(p=>tr(p.x,p.z)>m);}
   this.colliders.splice(0,this.colliders.length,...this.colliders.filter(c=>tr(c.x,c.z)>-1));
  }
  yield;this.makeHabitats(id);
  if(this.worldOn){const hl=this.hillocks,o={...this.hOff};
   this.loadNature(place,b.rockTint,b.treeTint,tok,this.group,(x,z)=>{let h=rimAt(x+o.x,z+o.z);for(const m of hl)h=Math.max(h,this.moundAt(m,x,z));return h;},id);}
  else this.loadNature(place,b.rockTint,b.treeTint,tok,this.group,(x,z)=>this.heightAt(x,z),id);
 }
 private async loadNature(place:Place,rockTint:string,treeTint:string,tok:number,grp:T.Group,hAt:(x:number,z:number)=>number,biome:string){
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),rc=new T.Color(rockTint),tc=new T.Color(treeTint),vary=new T.Color();
  const load=(f:string)=>{let p=this.glbCache.get(f);if(!p){p=this.loader.loadAsync(import.meta.env.BASE_URL+'assets/3d-new/nature/'+f+'.glb').then(g=>g.scene);this.glbCache.set(f,p);}return p;};
  type Variant={parts:{geo:T.BufferGeometry;mat:T.Material}[];size:number;h:number};
  // the meshes wait off stage while the GPU compiles their shaders in the background, then go in all together: drawn at
  // once, some sixty new programs were compiled in one frame (a 6 s freeze on a weak PC, seconds after the game opened)
  const stage=new T.Group();
  for(const [kind,list] of Object.entries(place)){
   const src=SRC[kind];if(!src)continue;
   let root:T.Group;try{root=await load(src.file);}catch{continue;}
   // a region loading during play (continuous world): one kind a task, so frames are drawn in between
   if(this.origin)await new Promise(r=>setTimeout(r,0));
   if(tok!==this.token)return;
   // one variant per top-level node, so a trunk and its crown stay together
   // phone, Profundezas: the kit's mushrooms and shelf fungus are 2,300+ triangles each for a cap a hand wide; a third reads the same
   const lite=LITE&&biome==='domain'&&(kind==='p_mush'||kind==='p_shelf');
   const vk='variants:'+kind+(lite?':lite':'');let variants=root.userData[vk] as Variant[]|undefined;
   if(!variants){
    root.updateMatrixWorld(true);variants=[];
    for(const top of root.children){if(src.pick&&!src.pick.includes(top.name))continue;const parts:{geo:T.BufferGeometry;mat:T.Material}[]=[],bb=new T.Box3();
     top.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;const g=floatGeometry(m.geometry.clone()).applyMatrix4(m.matrixWorld);g.computeBoundingBox();bb.union(g.boundingBox!);
      const mat=m.material as T.MeshStandardMaterial;mat.envMapIntensity=.4;
      // the kit keeps wind masks in its vertex colours (black at the root of a blade): not paint
      if(src.own){if(mat.vertexColors){mat.vertexColors=false;mat.needsUpdate=true;}mat.roughness=1;mat.metalness=0;mat.envMapIntensity=.25;}
      // leaves and grass: cut-out instead of blended transparency (no sorting, no overdraw, correct shadows)
      if(mat.transparent){mat.transparent=false;mat.alphaTest=.5;mat.depthWrite=true;mat.needsUpdate=true;}
      let use:T.Material=mat;const re=src.re?.[mat.name];
      if(re||src.map){const key=kind+'|'+mat.name;let c=this.kitMats.get(key);
       if(!c){c=mat.clone();if(src.map)c.map=this.kitTex(src.map);
        if(re){c.userData.recolor=re;if(!WIND.has(kind)){c.onBeforeCompile=sh=>recolorShader(sh,re);c.customProgramCacheKey=()=>'kit-recolor';}}
        this.kitMats.set(key,c);}
       use=c;}
      parts.push({geo:g,mat:WIND.has(kind)?this.windMat(use):use});});
     if(!parts.length)continue;const c=bb.getCenter(new T.Vector3());for(const p of parts){p.geo.translate(-c.x,-bb.min.y,-c.z);p.geo.computeBoundingSphere();}
     const sz=bb.getSize(new T.Vector3());variants.push({parts,size:src.by==='h'?sz.y:Math.max(sz.x,sz.z),h:sz.y});}
    if(lite){const {SimplifyModifier}=await import('three/addons/modifiers/SimplifyModifier.js');const sm=new SimplifyModifier();
     for(const va of variants)for(const part of va.parts){const n=part.geo.attributes.position.count;part.geo=await sm.modify(part.geo,Math.floor(n*.65));part.geo.computeBoundingSphere();}
     if(tok!==this.token)return;}
    root.userData[vk]=variants;
   }
   if(!variants.length)continue;
   const tint=src.own?WHITE:kind.startsWith('rock')||kind.startsWith('set')||kind.includes('boulder')||kind.startsWith('cliff')?rc:tc;
   // instances split in 40 m cells so whatever is off screen is culled
   const cells=new Map<string,{v:number;far:boolean;ps:typeof list}>();
   list.forEach((p,i)=>{const v=i%variants!.length,k=v+':'+Math.floor(p.x/40)+':'+Math.floor(p.z/40)+(LITE&&p.far?':f':'');if(!cells.has(k))cells.set(k,{v,far:LITE&&!!p.far,ps:[]});cells.get(k)!.ps.push(p);});
   for(const {v,far,ps} of cells.values()){
    const va=variants[v];
    for(const part of va.parts){const im=new T.InstancedMesh(part.geo,part.mat,ps.length);im.userData.shared=true;
     ps.forEach((p,i)=>{const k=src.size/va.size*p.s;e.set(p.tilt,p.ry,p.tilt*.6);q.setFromEuler(e);
      m4.compose(new T.Vector3(p.x,hAt(p.x,p.z)-(src.sink??0)*va.h*k,p.z),q,new T.Vector3(k,k,k));im.setMatrixAt(i,m4);im.setColorAt(i,src.own?vary.setHSL(.25+(((i*7919+Math.abs(p.x)*13)%17)/17-.5)*.06,.25,.5+(((i*104729+Math.abs(p.z)*7)%13)/13-.5)*.12).lerp(WHITE,.82):tint);});
     im.computeBoundingSphere();im.castShadow=src.size>.7&&!(PHONE&&!FINISH&&LOW.has(kind))&&!(LITE&&(far||biome==='domain'&&kind==='p_bush'));im.receiveShadow=true;stage.add(im);}
   }
   if(kind==='elm')this.canopy(list,src.size,stage);
  }
  await this.warm(stage);
  if(tok!==this.token||grp.userData.dropped)return;
  for(const c of [...stage.children])grp.add(c);
 }
 // where a trail leaves a region: a wooden signpost beside it with the name of the region it leads to (both faces)
 private signpost(x:number,z:number,to:BiomeId,dir:1|-1){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=dir===1?0:Math.PI;this.group.add(g);
  const wood=new T.MeshStandardMaterial({color:'#6b4a2e',roughness:.95});
  const post=new T.Mesh(new T.CylinderGeometry(.09,.11,2.4,7),wood);post.position.y=1.2;post.castShadow=true;g.add(post);
  const cv=document.createElement('canvas');cv.width=512;cv.height=128;const c=cv.getContext('2d')!;
  c.fillStyle='#8a6440';c.fillRect(0,0,512,128);c.fillStyle='rgba(60,38,20,.35)';for(let i=0;i<9;i++)c.fillRect(0,10+i*13+(i%3),512,2);
  c.fillStyle='#f3e3c2';c.font='bold 46px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  const name=BIOMES[to].name.replace(/ d[oa] .*/,'');c.fillText(name+'  \u2192',256,66);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const face=new T.MeshStandardMaterial({map:tex,roughness:.9});
  const board=new T.Mesh(new T.BoxGeometry(2.3,.58,.08),[wood,wood,wood,wood,face,face]);board.position.set(.75,2.05,0);board.rotation.y=-.35;board.castShadow=true;g.add(board);
  if(PAINTED)ink(post,INK,INK_W);
  this.colliders.push({x,z,r:.35});
 }
 // full crown for Tree Small 02, as in the first 3D: two crossed cards baked offline from the complete tree
 // (tree-canopy-0/1.webp) around the reduced trunk, lit from above so both cards match
 private canopyMats:T.MeshStandardMaterial[]=[];
 private canopy(list:{x:number;z:number;s:number;ry:number}[],size:number,grp:T.Group){
  if(!this.canopyMats.length)this.canopyMats=[0,1].map(i=>{const map=new T.TextureLoader().load(import.meta.env.BASE_URL+'assets/3d-new/nature/tree-canopy-'+i+'.webp');map.colorSpace=T.SRGBColorSpace;
   const m=new T.MeshStandardMaterial({map,alphaTest:.38,side:T.DoubleSide,roughness:1,envMapIntensity:.3});m.userData.shared=true;return m;});
  const m4=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  this.canopyMats.forEach((mat,i)=>{const g=new T.PlaneGeometry(4.101067,5.468089);const n=g.attributes.normal as T.BufferAttribute;for(let k=0;k<n.count;k++)n.setXYZ(k,0,1,0);
   const im=new T.InstancedMesh(g,mat,list.length);
   list.forEach((p,k)=>{const h=size*p.s,sc=h/4.556741;q.setFromAxisAngle(up,p.ry+i*Math.PI/2);m4.compose(new T.Vector3(p.x,h*.5,p.z),q,new T.Vector3(sc,sc,sc));im.setMatrixAt(k,m4);});
   im.computeBoundingSphere();im.castShadow=true;im.receiveShadow=true;grp.add(im);});
 }
 // 6-8 groups of 1-3 residents spread over the region, away from the arrival points, portals and the camp
 private makeHabitats(id:BiomeId){
  this.habitats=[];const mix=BIOMES[id].creatures;if(!mix.length)return;
  const r=rng(101+id.length*13+id.charCodeAt(0));
  const pick=()=>{let x=r();for(const [k,w] of mix){if(x<w)return k;x-=w;}return mix[0][0];};
  const avoid=[{x:0,z:0,r:12},{x:0,z:ARENA-10,r:10},{x:0,z:-ARENA+10,r:10},...this.portals.map(p=>({x:p.pos.x,z:p.pos.z,r:9}))];
  const big=new Set<SpeciesId>(['carapace','slagback','iceCarapace','glassAntlion']);
  if(id==='domain')avoid.push({x:0,z:0,r:25});
  const n=id==='camp'?6:8,dMin=id==='camp'?25:id==='domain'?26:11,dMax=id==='camp'?ARENA-3:ARENA-4;
  for(let i=0,tries=0;i<n&&tries<400;tries++){
   const a=r()*6.283,d=dMin+r()*(dMax-dMin),x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(avoid.some(o=>Math.hypot(x-o.x,z-o.z)<o.r))continue;
   if(this.colliders.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1.6))continue;
   if(this.habitats.some(h=>Math.hypot(x-h.x,z-h.z)<9))continue;
   const first=pick(),kinds:SpeciesId[]=[first];
   const size=big.has(first)?(r()<.5?1:2):(r()<.25?1:r()<.75?2:3);
   while(kinds.length<size){const k=pick();kinds.push(big.has(k)&&kinds.some(q=>big.has(q))?first:k);}
   this.habitats.push({id:i,x,z,kinds});i++;
  }
 }
 // soft image-based light for metal, glass and wet surfaces: a sky-to-ground gradient tinted like the region
 // one scene and material kept for every light change: a new material each time was a new shader to compile at every
 // crossing between regions (seconds on a weak PC when the GPU was busy with others)
 private envScene:T.Scene|null=null;private envMat:T.ShaderMaterial|null=null;
 private makeEnv(sky:string,horizon:string,ground:string){
  if(!this.envMat){this.envMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()}},
   vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 a,b,c;varying vec3 vD;void main(){float y=vD.y;vec3 col=y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.5));col+=vec3(1.,.95,.85)*pow(max(dot(vD,normalize(vec3(-.5,.8,.4))),0.),24.)*3.;gl_FragColor=vec4(col,1.);}'});
   this.envScene=new T.Scene();this.envScene.add(new T.Mesh(new T.SphereGeometry(10,32,16),this.envMat));}
  const u=this.envMat.uniforms;(u.a.value as T.Color).set(sky);(u.b.value as T.Color).set(horizon).multiplyScalar(2.2);(u.c.value as T.Color).set(ground);
  const rt=this.pmrem.fromScene(this.envScene!,.02);this.envRT?.dispose();this.envRT=rt;this.scene.environment=rt.texture;this.scene.environmentIntensity=.55;
 }
 // ---------- procedural pieces ----------
 private inst(geo:T.BufferGeometry,mat:T.Material,n:number,f:(i:number,m:T.Matrix4)=>void,shadow=true){const im=new T.InstancedMesh(geo,mat,n),m=new T.Matrix4();for(let i=0;i<n;i++){f(i,m);im.setMatrixAt(i,m);}im.castShadow=shadow;im.receiveShadow=true;this.group.add(im);return im;}
 // the painted camp ground. Colour comes from a shader: grass that shifts tone over several scales (no blots),
 // and trodden earth wherever a mask says so, with a firm, irregular edge and a darker rim, as stylized games paint
 // it. The mask (paths to the tents, the pen and the gates, the clearing round the fire) is a canvas over the disc.
 groundMesh!:T.Mesh;sky!:T.Mesh;flatGeo!:T.BufferGeometry;relief=false;private hills:T.BufferGeometry|null=null;
 // painted camp: hills rise around the walkable ground, and mounds stand inside it as obstacles (colliders: nobody climbs
 // them, because gameplay assumes y=0). heightAt is where props sit; the walkable ground between the mounds stays at 0.
 heightAt(x:number,z:number){if(!this.relief)return 0;let h=this.worldOn?rimAt(x+this.hOff.x,z+this.hOff.z):this.borderAt(x,z);for(const m of this.hillocks)h=Math.max(h,this.moundAt(m,x,z));return h;}
 private borderAt(x:number,z:number){const d=Math.hypot(x,z),t=Math.min(1,(d-ARENA-2)/12);if(t<=0)return 0;
  const a=Math.atan2(z,x),n=.55+.45*Math.sin(a*3+1.3)*Math.sin(a*5-.4)+.25*Math.sin(x*.09+z*.05)*Math.cos(z*.11-x*.04);
  return t*t*(3-2*t)*(6+5*n)+Math.max(0,d-ARENA-14)*.12;}
 // a mound: an ellipse (rx along the angle th) with a wavy outline, a flat top and steep sides
 private hillocks:Mound[]=[];
 private moundQ(m:Mound,x:number,z:number){const dx=x-m.x,dz=z-m.z,c=Math.cos(m.th),s=Math.sin(m.th),u=(dx*c+dz*s)/m.rx,v=(-dx*s+dz*c)/m.rz,a=Math.atan2(v,u);
  return Math.hypot(u,v)/(1+.12*Math.sin(3*a+m.ph)+.07*Math.sin(5*a+2*m.ph));}
 private moundAt(m:Mound,x:number,z:number){const q=this.moundQ(m,x,z);if(q>=1)return 0;const t=Math.min(1,(1-q)/.45);return m.h*t*t*(3-2*t);}
 // Profundezas: shafts of sunlight slanting down through gaps in the canopy (half as slanted as the sun, or the game
 // camera sees long streaks), brightest low
 // and in the middle, with slow dust drifting through. One additive mesh; its own seed, so the scatter is unchanged.
 private lightShafts(){
  const r=rng(733),up=new T.Vector3(0,1,0),dir=this.sunOff.clone().normalize().addScaledVector(up,1.2).normalize(),q=new T.Quaternion().setFromUnitVectors(up,dir),geos:T.BufferGeometry[]=[];
  for(let i=0,tries=0,n=LITE?7:11;i<n&&tries<200;tries++){
   const a=r()*6.283,d=15+r()*24,x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(Math.abs(x)<4.5&&Math.abs(z)>12)continue;   // not on the paths to the portals
   const rb=1.3+r()*1.1,L=15+r()*4,g=new T.CylinderGeometry(rb*.6,rb,L,18,1,true).translate(0,L/2,0);
   const pos=g.attributes.position as T.BufferAttribute,h=new Float32Array(pos.count*2),seed=r();
   for(let k=0;k<pos.count;k++){h[k*2]=pos.getY(k)/L;h[k*2+1]=seed;}
   g.setAttribute('aH',new T.BufferAttribute(h,2));g.deleteAttribute('uv');
   g.applyQuaternion(q).translate(x,this.heightAt(x,z)-.3,z);geos.push(g);i++;
  }
  const geo=mergeGeometries(geos,false);if(!geo)return;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{uT:{value:0},uC:{value:new T.Color('#ffe9b8')}},
   vertexShader:'attribute vec2 aH;varying vec2 vH;varying vec3 vN,vV,vW;void main(){vH=aH;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`uniform float uT;uniform vec3 uC;varying vec2 vH;varying vec3 vN,vV,vW;
void main(){float edge=pow(abs(dot(normalize(vN),normalize(vV))),2.5);
 float h=vH.x,vert=smoothstep(0.,.14,h)*(1.-smoothstep(.4,1.,h));
 float dust=.72+.28*sin(vW.y*1.7+vW.x*.9-uT*.5+vH.y*6.)*sin(vW.z*1.3-uT*.35+vH.y*3.);
 float a=edge*vert*dust*.6*(.75+.25*sin(uT*.3+vH.y*6.28));
 gl_FragColor=vec4(uC*a,1.);}`});
  const m=new T.Mesh(geo,mat);m.renderOrder=5;m.frustumCulled=false;this.group.add(m);this.surfaces.push(mat);
 }
 // props placed by hand in a layout file, with what they block (rocks block from rockMin up)
 private layoutProps(place:Place,props:Prop[],rockMin=1){
  for(const p of props){(place[p.k]??=[]).push({x:p.x,z:p.z,s:p.s,ry:p.ry,tilt:p.t??0});const c=propCollider(p,rockMin);if(c)this.colliders.push({x:p.x,z:p.z,r:c});}
 }
 private paintedMounds(place:Place,M:Mound[]=LAYOUT.mounds,forest=false){
  // mounds and ridges: positions from the layout
  this.hillocks=M;
  M.forEach((m,mi)=>{
   // each mound has its own seed, so its trees and stones travel with it when it is moved
   const r=rng(613+mi*101),put=(kind:string,x:number,z:number,s:number)=>{(place[kind]??=[]).push({x,z,s,ry:r()*6.283,tilt:(r()-.5)*.12});};
   const c=Math.cos(m.th),s=Math.sin(m.th),at=(u:number,v:number)=>({x:m.x+u*c-v*s,z:m.z+u*s+v*c});
   // the mesh: rings in the mound's own frame, denser towards the edge, sunk 4 cm so the rim meets the ground cleanly
   const K=12,S=48,pos:number[]=[],idx:number[]=[];
   for(let i=0;i<=K;i++){const f=Math.sin(i/K*Math.PI/2);for(let j=0;j<=S;j++){const t=j/S*6.283185,w=1+.12*Math.sin(3*t+m.ph)+.07*Math.sin(5*t+2*m.ph),p=at(m.rx*f*w*Math.cos(t),m.rz*f*w*Math.sin(t));pos.push(p.x,this.moundAt(m,p.x,p.z)-.04,p.z);}}
   for(let i=0;i<K;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+1,cc=a+S+1,d=cc+1;idx.push(a,b,cc,b,d,cc);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,this.paintedGround());mesh.castShadow=mesh.receiveShadow=true;this.group.add(mesh);
   // colliders along the long axis, a little inside the foot of the slope
   // (spaced well under their radius, so no gap opens between two of them)
   const n=Math.ceil(m.rx/m.rz*2)+1;
   for(let i=0;i<n;i++){const u=-m.rx*.6+i*m.rx*1.2/(n-1),half=m.rz*Math.sqrt(Math.max(0,1-(u/m.rx)**2)),p=at(u,0);this.colliders.push({x:p.x,z:p.z,r:Math.max(1,half*.86)});}
   // trees and stones on top, so the mound reads from the game camera; small trees (4-6 m), since a full one on
   // a 3 m mound reaches the camera (10.5 m) and hides the hero
   const top=(k:number)=>{const a=r()*6.283,d=r()*k;return at(Math.cos(a)*d*m.rx,Math.sin(a)*d*m.rz);};
   const trees=m.rx/m.rz>1.8?2:1+Math.floor(r()*2);for(let i=0;i<trees;i++){const p=top(.4);put(r()<.7?'p_pine':'p_tree',p.x,p.z,.5+r()*.18);}
   {const p=top(.35);put(m.rx/m.rz>1.8?'p_boulder':'p_rock',p.x,p.z,m.rx/m.rz>1.8?.35+r()*.15:1.2+r()*.8);}
   for(let i=0;i<3;i++){const p=top(.7);put('p_bush',p.x,p.z,.8+r()*.5);}
   // forest mounds: ferns and shelf fungus on the slopes
   if(forest)for(let i=0;i<5;i++){const p=top(.85);put(i<3?'p_fern':'p_shelf',p.x,p.z,.9+r()*.5);}
  });
 }
 // ground disc as rings (dense where the slope starts) so the hills can bend it
 private hillGeo(){if(this.hills)return this.hills;const radii=[0,12,24,34,38,40,41];for(let r=42;r<56;r+=1)radii.push(r);for(let r=56;r<80;r+=2)radii.push(r);for(let r=80;r<=150;r+=5)radii.push(r);
  const S=160,pos:number[]=[],uv:number[]=[],idx:number[]=[];
  radii.forEach(r=>{for(let j=0;j<=S;j++){const a=j/S*6.283185,x=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(x,this.borderAt(x,z),z);uv.push(x/300+.5,.5-z/300);}});
  for(let i=0;i<radii.length-1;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+1,c=a+S+1,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  return this.hills=g;}
 private paintedMat:T.MeshStandardMaterial|null=null;
 private mask:T.CanvasTexture|null=null;
 // the regions under the ground (up to 4, world coordinates): centre, then 1 for a mossy forest floor with patches of
 // fallen leaves (Profundezas) or for desert; blended by distance on the way between them. uOrigin: where the
 // coordinates in use lie in the world; uMaskBox: the square the mask covers (x, z, side)
 private groundU={uWet:{value:0},uZW:{value:[0,1,2,3].map(()=>new T.Vector4())},uGT:{value:0},uZ:{value:[0,1,2,3].map(()=>new T.Vector4())},uZN:{value:1},uOrigin:{value:new T.Vector2()},uMaskBox:{value:new T.Vector3(-150,-150,300)}};
 // trodden earth follows the layout: redrawn whenever the camp is rebuilt (the editor moves the fire, tents and pen)
 private drawMask(){
  const N=1024;if(!this.mask){const cv=document.createElement('canvas');cv.width=cv.height=N;this.mask=new T.CanvasTexture(cv);this.mask.colorSpace=T.NoColorSpace;}
  const c=(this.mask.image as HTMLCanvasElement).getContext('2d')!,B=this.maskBox;
  c.fillStyle='#000';c.fillRect(0,0,N,N);this.maskRegion(c,N,this.biome,0,0,B);
  this.groundU.uMaskBox.value.set(B.x,B.z,B.L);this.mask.needsUpdate=true;
 }
 // the continuous world's trodden earth over the square B of the world (a block of ground): every joined region's, and
 // the worn path along the middle of each trail, wandering a little from side to side. The same wherever it is drawn.
 private worldMask(c:CanvasRenderingContext2D,N:number,B:{x:number;z:number;L:number}){
  c.fillStyle='#000';c.fillRect(0,0,N,N);
  for(const id of WORLD_ZONES){const o=zoneAt(id);if(o.x+60<B.x||o.x-60>B.x+B.L||o.z+60<B.z||o.z-60>B.z+B.L)continue;this.maskRegion(c,N,id,o.x,o.z,B);}
  const m=N/B.L,r=rng(79);
  for(const t of TRAILS)for(let i=0;i+1<t.pts.length;i++){const a=t.pts[i],e=t.pts[i+1],dx=e.x-a.x,dz=e.z-a.z,L=Math.hypot(dx,dz)||1;
   for(let k=0;k<3;k++){const f=k/3,s=(i+f)*.33,j=Math.sin(s)*.9+Math.sin(s*2.7+1)*.4,x=a.x+dx*f-dz/L*j,z=a.z+dz*f+dx/L*j,rad=1.25+r()*.35,X=(x-B.x)/B.L*N,Z=(z-B.z)/B.L*N,R=rad*m;
    if(X+R<0||X-R>N||Z+R<0||Z-R>N)continue;
    const g=c.createRadialGradient(X,Z,0,X,Z,R);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(X,Z,R,0,6.283);c.fill();}}
 }
 // one region's trodden earth, its centre at (ox, oz) of the mask's square B
 private maskRegion(c:CanvasRenderingContext2D,N:number,id:BiomeId,ox:number,oz:number,B:{x:number;z:number;L:number}){
  const r=rng(77);
  const px=(x:number)=>(x+ox-B.x)/B.L*N,pz=(z:number)=>(z+oz-B.z)/B.L*N,m=N/B.L;
  const blob=(x:number,z:number,rad:number,a:number)=>{const X=px(x),Z=pz(z),R=rad*m;if(X+R<0||X-R>N||Z+R<0||Z-R>N)return;const g=c.createRadialGradient(px(x),pz(z),0,px(x),pz(z),rad*m);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(px(x),pz(z),rad*m,0,6.283);c.fill();};
  const path=(x0:number,z0:number,x1:number,z1:number,w:number)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.ceil(L/.7);for(let k=0;k<=n;k++){const t=k/n,j=Math.sin(t*7+x1)*.9;blob(x0+(x1-x0)*t+j,z0+(z1-z0)*t,w,.55);}};
  if(id==='domain'){
   // the guardian's circle: trodden earth inside the pillars, worn paths to the two portals
   // a worn ring where fighters circle (under the middle rune ring) and paths to the two portals
   for(let i=0;i<70;i++){const a=i/70*6.283,d=12.6+(r()-.5)*1.2;blob(Math.cos(a)*d,Math.sin(a)*d,1.5+r()*.9,.5);}
   path(0,-13,0,-36,1.3);path(0,13,0,36,1.2);return;}
  if(id==='dunes'){path(0,-5,0,-36,1.3);path(0,5,0,36,1.2);return;}
  for(let i=0;i<34;i++){const a=r()*6.283,d=Math.sqrt(r())*6.5;blob(CAMP.fire.x+Math.cos(a)*d,CAMP.fire.z+Math.sin(a)*d+1,2.6+r()*2.4,.55);}
  path(0,-6,0,-36,1.5);path(0,6,0,36,1.2);
  for(const s of Object.values(CAMP.shelters))path(CAMP.fire.x,CAMP.fire.z,s.x,s.z,1.15);
  path(CAMP.fire.x,CAMP.fire.z,CAMP.pen.x,CAMP.pen.z,1);path(CAMP.fire.x,CAMP.fire.z,CAMP.shuttle.x*.6,CAMP.shuttle.z*.6,1.3);
 }
 private paintedGround(own?:T.Texture,box?:T.Vector3){
  if(!own&&this.paintedMat)return this.paintedMat;
  if(!own&&!this.mask)this.drawMask();const mask=own??this.mask!;
  const mat=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,metalness:0});
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uMask={value:mask};Object.assign(sh.uniforms,this.groundU);if(box)sh.uniforms.uMaskBox={value:box};if(MUNDO)sh.uniforms.uNoise={value:noiseTex()};
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
   // continuous world: which region's floor is worked out per vertex (it changes over tens of metres), not per pixel
   if(MUNDO)sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform vec4 uZ[4],uZW[4];uniform float uZN;uniform vec2 uOrigin;varying vec3 vZone,vWx;`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
{vec2 q=(modelMatrix*vec4(transformed,1.)).xz+uOrigin;float fo=0.,de=0.,ws=0.,dF=1e4;vec3 wx=vec3(0.);
 for(int i=0;i<4;i++){if(float(i)>=uZN)break;vec4 z=uZ[i];float d=length(q-z.xy),x=d/60.;x*=x;float w=1./(1.+x*x);fo+=w*z.z;de+=w*z.w;wx+=w*uZW[i].xyz;ws+=w;if(z.z>.5)dF=min(dF,d);}
 vZone=vec3(fo/ws,de/ws,dF);vWx=wx/ws;}`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform sampler2D uMask;uniform vec4 uZ[4];uniform float uZN;uniform vec2 uOrigin;uniform vec3 uMaskBox;
#ifdef WORLD
// world coordinates run to hundreds of metres: value noise read from a 256x256 table of random values (one filtered
// read; exact, where a sin hash makes blocks and a float hash seams, and far cheaper than an integer hash on a weak GPU)
uniform sampler2D uNoise;varying vec3 vZone,vWx;uniform float uWet,uGT;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNoise,(i+f+.5)/256.).r;}
#else
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
#endif
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
// Siroco's clay: a hash without sin (stays exact far from the centre) and the edges of cells, for plates of dried mud
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float cells(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),q=o+h22(i+o)*.85-f;float d=dot(q,q);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return sqrt(d2)-sqrt(d1);}`).replace('#include <map_fragment>',`
 vec2 wp=vWP.xz+uOrigin;
 // which region's floor: the nearest wins, blended over the way between two of them
 #ifdef WORLD
 float fo=vZone.x,de=vZone.y,dF=vZone.z;
 #else
 float fo=0.,de=0.,ws=0.,dF=1e4;
 for(int i=0;i<4;i++){if(float(i)>=uZN)break;vec4 z=uZ[i];float d=length(wp-z.xy),w=1./(1.+pow(d/60.,4.));fo+=w*z.z;de+=w*z.w;ws+=w;if(z.z>.5)dF=min(dF,d);}
 fo/=ws;de/=ws;
 #endif
 float big=fbm(wp*.05),mid=fbm(wp*.16+7.),fine=vn(wp*1.7),tuft=vn(wp*6.5);
 vec3 grass=mix(lin(vec3(.29,.44,.19)),lin(vec3(.46,.58,.24)),smoothstep(.3,.7,big));
 grass=mix(grass,lin(vec3(.62,.64,.31)),smoothstep(.56,.8,mid)*.6);
 grass=mix(grass,lin(vec3(.22,.37,.18)),smoothstep(.6,.85,1.-mid)*.4);
 grass*=.9+.1*fine+.06*tuft;
 // forest floor: deeper, cooler moss with drifts of fallen leaves
 grass*=mix(vec3(1.),vec3(.58,.7,.64),fo);
 vec3 litter=mix(lin(vec3(.52,.38,.2)),lin(vec3(.4,.27,.15)),fine)*(.9+.1*tuft);
 if(fo>0.)grass=mix(grass,litter,smoothstep(.5,.7,fbm(wp*.3+3.))*.7*fo);
 // Siroco: warm sand in long wind ripples, rusty drifts, and flats of pale cracked clay. (Each look is only worked out
 // where it shows: a weak GPU spent most of a frame on the desert under the camp's grass.)
 vec3 sand=vec3(0.);
 if(de>0.){
 vec2 wr=vec2(dot(wp,vec2(.94,.34)),dot(wp,vec2(-.34,.94)));
 float rip=sin(wr.x*2.2+fbm(wp*.22)*7.)*.5+.5;
 sand=mix(lin(vec3(.8,.62,.41)),lin(vec3(.88,.74,.53)),smoothstep(.3,.72,big));
 sand=mix(sand,lin(vec3(.76,.53,.34)),smoothstep(.58,.82,mid)*.5);
 sand*=.94+.08*rip*smoothstep(.78,.45,mid)+.04*fine;
 float pan=smoothstep(.6,.67,fbm(wp*.05+vec2(4.,9.)));
 vec2 cw=wp*.75+vec2(fbm(wp*.4),fbm(wp*.4+5.))*.6;float ce=cells(cw),plate=h22(floor(cw)).x;
 float crack=smoothstep(.07,.015,ce);
 vec3 clay=lin(vec3(.78,.65,.5))*(.93+.08*plate+.03*fine);clay=mix(clay,lin(vec3(.56,.43,.31)),crack*.85);
 grass=mix(grass,mix(sand,clay,pan*.9),de);
 }
 // trodden earth: the edge noise moves it by at most .16, so far from the mask there is neither earth nor its rim
 float m=texture2D(uMask,vec2((wp.x-uMaskBox.x)/uMaskBox.z,1.-(wp.y-uMaskBox.y)/uMaskBox.z)).r,edge=m-1.;
 if(m>.13)edge=m+(fbm(wp*.7)-.5)*.32;
 float dirtA=smoothstep(.40,.47,edge),rim=smoothstep(.30,.40,edge)*(1.-dirtA);
 vec3 col=grass;
 if(dirtA>0.){
 float worn=fbm(wp*.45),grit=vn(wp*9.),tufts=smoothstep(.72,.8,fbm(wp*1.3+3.))*smoothstep(.75,.55,edge);
 vec3 dirt=mix(lin(vec3(.66,.55,.38)),lin(vec3(.50,.40,.28)),worn);
 dirt=mix(dirt,lin(vec3(.42,.34,.24)),smoothstep(.62,.78,fbm(wp*.9+11.))*.5);
 dirt*=.92+.1*fine+.06*step(.86,grit);
 dirt=mix(dirt,grass,tufts*.85);
 if(de>0.)dirt=mix(dirt,sand*vec3(.88,.84,.8),de);
 col=mix(grass,dirt,dirtA);}
 col*=1.-rim*.28;
 // relief, painted rather than lit: a sunny grass top, a bank of layered earth where the slope is steep, a darker foot
 vec3 nW=normalize(cross(dFdx(vWP),dFdy(vWP)));float up=abs(nW.y),hy=max(vWP.y,0.);
 // (only above 5 cm: on the flat walkable ground none of it shows)
 float steep=0.;vec3 bank=vec3(0.);
 if(hy>.05){
 steep=smoothstep(.82,.55,up+(fbm(wp*.8+vec2(0.,hy*2.))-.5)*.18);
 bank=mix(lin(vec3(.62,.47,.31)),lin(vec3(.44,.33,.23)),fbm(vec2(wp.x-wp.y,hy*4.)*.9));
 bank*=.93+.07*smoothstep(.35,.65,fract(hy*1.3+fbm(wp*.35)*1.4));
 // Siroco: banks of layered sandstone, pale and rust bands
 if(de>0.)bank=mix(bank,mix(lin(vec3(.88,.62,.4)),lin(vec3(.7,.43,.29)),smoothstep(.35,.65,fract(hy*.9+fbm(wp*.3)*.8)))*(.94+.06*fine),de);
 }
 if(hy>.6)col=mix(col,mix(lin(vec3(.62,.75,.30)),lin(vec3(.95,.84,.64)),de),smoothstep(.6,2.2,hy)*(1.-steep)*.45);
 col*=1.-.3*smoothstep(.98,.85,up)*(1.-smoothstep(0.,.9,hy));
 if(hy>.05)col=mix(col,bank,steep*smoothstep(.05,.35,hy));
 // Profundezas: the canopy's dappled, cooler shade over the forest floor; the arena's clearing stays in the sun
 float canopy=smoothstep(22.,30.,dF)*fo;
 if(canopy>0.){float dap=smoothstep(.38,.62,fbm(wp*.16+vec2(7.,2.)));col*=mix(vec3(1.),mix(vec3(.55,.6,.64),vec3(.96),dap),canopy);}
 float wetR=0.,pud=0.;
 #ifdef WORLD
 // rain: the ground darkens as it soaks, and puddles gather in the hollows of the flat ground, sooner on the trodden
 // earth than in the grass (World.puddleAt works this out the same way, for the splashes)
 if(uWet>0.){
  float soak=vWx.x*(1.-de);wetR=soak;
  col*=1.-soak*(.2+.18*dirtA);
  float pf=vn(wp*.13+vec2(31.,7.))*.65+vn(wp*.41+vec2(3.,17.))*.35,lim=mix(.86,.68,dirtA),th=mix(1.02,lim,vWx.y);
  pud=smoothstep(th,th+.03,pf)*smoothstep(.985,.998,up)*(1.-smoothstep(.02,.25,hy))*(1.-de);
  if(pud>0.){
   // rings where the drops fall in: one drop a cell, at its own pace
   vec2 c=wp*1.6,ci=floor(c),rr=h22(ci);float ph=fract(uGT*(.9+rr.y*.6)+rr.x),d=length(fract(c)-.25-rr*.5);
   float ring=(1.-smoothstep(0.,.05,abs(d-ph*.35)))*(1.-ph)*vWx.z;
   col=mix(col,lin(vec3(.3,.34,.35)),pud*.85)+ring*pud*.1;
  }
 }
 #endif
 diffuseColor.rgb*=col;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.5,wetR*.6);roughnessFactor=mix(roughnessFactor,.06,pud);`);
  };
  if(MUNDO)mat.defines={WORLD:''};mat.customProgramCacheKey=()=>MUNDO?'painted-ground-w':'painted-ground';
  if(!own)this.paintedMat=mat;return mat;
 }
 private spot(r:()=>number,dMin:number,dMax:number){for(let k=0;k<20;k++){const a=r()*6.283,d=dMin+r()*(dMax-dMin),x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.hypot(x-this.fire.x,z-this.fire.z)>5&&Math.hypot(x,z)>Math.max(5,this.keepOut))return{x,z};}return{x:dMax,z:0};}
 private keepOut=0;
 private crystals(r:()=>number,n:number,a:[string,string],b:[string,string],big:number,ice=false){
  const mk=([c,e]:[string,string])=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:ice?.35:.85,roughness:ice?.05:.15,metalness:.2,flatShading:true,transparent:ice,opacity:ice?.82:1});
  const geo=new T.OctahedronGeometry(.35,0);geo.scale(.6,2.4,.6);geo.translate(0,.75,0);
  const spots:{x:number;z:number}[]=[];for(let i=0;i<n;i++){const s=this.spot(r,7,ARENA*.95);spots.push(s);this.colliders.push({x:s.x,z:s.z,r:.7*big});}
  const q=new T.Quaternion(),e=new T.Euler();
  for(const [mat,off] of [[mk(a),0],[mk(b),1]] as const){const mine=spots.filter((_,k)=>k%2===off);
   this.inst(geo,mat,mine.length*5,(i,m)=>{const sp=mine[Math.floor(i/5)],s=(.5+r()*.9)*big;e.set((r()-.5)*.9,r()*6.28,(r()-.5)*.9);q.setFromEuler(e);m.compose(new T.Vector3(sp.x+(r()-.5)*1.1*big,-.1,sp.z+(r()-.5)*1.1*big),q,new T.Vector3(s,s*(.8+r()*.6),s));});}
 }
 // ground cover: tufts of curved blades that sway in the wind, dark at the root, tinted at the tips
 private grass(r:()=>number,N:number,base:string,tip:string,h=.55,glow=0){
  const pos:number[]=[],col:number[]=[],cb=new T.Color(base),ct=new T.Color(tip);
  for(let b=0;b<7;b++){const a=b/7*6.283+r()*.6,lean=.2+r()*.3,hh=h*(.6+r()*.7),w=.018+r()*.012,ox=Math.cos(a)*.08,oz=Math.sin(a)*.08;
   const P=(t:number,side:number)=>{const bend=lean*t*t;return[ox+Math.cos(a)*bend+Math.cos(a+1.57)*w*(1-t)*side,hh*t,oz+Math.sin(a)*bend+Math.sin(a+1.57)*w*(1-t)*side];};
   for(let k=0;k<3;k++){const t0=k/3,t1=(k+1)/3;const A=P(t0,-1),B=P(t0,1),C=P(t1,-1),D=P(t1,1);
    pos.push(...A,...B,...C,...B,...D,...C);for(const t of[t0,t0,t1,t0,t1,t1]){const c=cb.clone().lerp(ct,t);col.push(c.r,c.g,c.b);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.85,emissive:tip,emissiveIntensity:glow});
  const u={uT:{value:0}};this.surfaces.push({uniforms:u} as unknown as T.ShaderMaterial);
  mat.onBeforeCompile=sh=>{sh.uniforms.uT=u.uT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float sway=sin(uT*1.7+wp.x*.35+wp.z*.27)*.5+sin(uT*3.1+wp.x*.9)*.2;
    transformed.x+=sway*.12*position.y*position.y/.3;transformed.z+=sway*.06*position.y*position.y/.3;`);
   // lighting from above: blades read as a soft field instead of flickering cards
   sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(1.,0.,0.);\n#endif');};
  const q=new T.Quaternion(),e=new T.Euler();let c=this.spot(r,4,ARENA);
  this.inst(g,mat,N,(i,m)=>{if(i%9===0)c=this.spot(r,4,ARENA*1.05);let x=c.x+(r()-.5)*5,z=c.z+(r()-.5)*5;
   if(this.colliders.some(k=>Math.hypot(x-k.x,z-k.z)<k.r*.8)){x=1e4;z=1e4;}
   e.set(0,r()*6.28,0);q.setFromEuler(e);const s=.7+r()*.8;m.compose(new T.Vector3(x,0,z),q,new T.Vector3(s,s*(.7+r()*.6),s));},false);
 }
 // resonance stones: tall monoliths with glowing bands that pulse
 private monoliths(r:()=>number,n:number){
  const stone=new T.MeshStandardMaterial({color:'#3a3442',roughness:.85,flatShading:true}),band=new T.MeshStandardMaterial({color:'#b88cff',emissive:'#a070ff',emissiveIntensity:1.6});
  for(let i=0;i<n;i++){const s=this.spot(r,9,ARENA*.9),h=3+r()*3;
   const m=new T.Mesh(new T.BoxGeometry(1,h,.7),stone);m.position.set(s.x,h/2-.2,s.z);m.rotation.set((r()-.5)*.15,r()*6,(r()-.5)*.15);m.castShadow=m.receiveShadow=true;this.group.add(m);
   for(let k=0;k<3;k++){const b=new T.Mesh(new T.BoxGeometry(1.04,.06,.74),band);b.position.y=-h/2+h*(.3+k*.22);m.add(b);}
   this.colliders.push({x:s.x,z:s.z,r:.8});}
 }
 private pools(r:()=>number,n:number,color:string){
  for(let i=0;i<n;i++){const s=this.spot(r,8,ARENA*.9),rad=2+r()*3.5;
   const mat=new T.ShaderMaterial({vertexShader:SURF_V,fragmentShader:WATER_F,uniforms:{uT:{value:0},uC:{value:new T.Color(color)}},transparent:true,depthWrite:false});this.surfaces.push(mat);
   const m=new T.Mesh(new T.CircleGeometry(rad,40).rotateX(-Math.PI/2),mat);m.position.set(s.x,.04,s.z);m.renderOrder=1;this.group.add(m);
   this.colliders.push({x:s.x,z:s.z,r:rad*.85});}
 }
 private reeds(r:()=>number,N:number,color:string){
  const g=new T.ConeGeometry(.03,1,4);g.translate(0,.5,0);const mat=new T.MeshStandardMaterial({color,roughness:.8});
  const q=new T.Quaternion(),e=new T.Euler();let c=this.spot(r,6,ARENA);
  this.inst(g,mat,N,(i,m)=>{if(i%12===0)c=this.spot(r,6,ARENA);e.set((r()-.5)*.4,r()*6,(r()-.5)*.4);q.setFromEuler(e);const h=.8+r()*1.6;m.compose(new T.Vector3(c.x+(r()-.5)*2.4,0,c.z+(r()-.5)*2.4),q,new T.Vector3(1,h,1));},false);
 }
 private lava(r:()=>number,n:number){
  for(let i=0;i<n;i++){const s=this.spot(r,6,ARENA*.85),rx=2+r()*4,rz=1.2+r()*2.4;
   const mat=new T.ShaderMaterial({vertexShader:SURF_V,fragmentShader:LAVA_F,uniforms:{uT:{value:r()*50}},transparent:true,depthWrite:false});this.surfaces.push(mat);
   const m=new T.Mesh(new T.CircleGeometry(1,48).rotateX(-Math.PI/2),mat);m.scale.set(rx,1,rz);m.rotation.y=r()*6;m.position.set(s.x,.05,s.z);m.renderOrder=1;this.group.add(m);
   this.colliders.push({x:s.x,z:s.z,r:Math.min(rx,rz)*.9});
   const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,110,40,.16)','rgba(255,60,10,.05)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.set(rx*3,rx*1.5,1);gl.position.set(s.x,.8,s.z);this.group.add(gl);}
 }
 private obsidian(r:()=>number,n:number){
  const mat=new T.MeshStandardMaterial({color:'#0c0a10',roughness:.12,metalness:.6,flatShading:true});
  const g=new T.ConeGeometry(.4,1,5);g.translate(0,.5,0);const q=new T.Quaternion(),e=new T.Euler();let c=this.spot(r,7,ARENA);
  this.inst(g,mat,n,(i,m)=>{if(i%4===0){c=this.spot(r,7,ARENA);this.colliders.push({x:c.x,z:c.z,r:.8});}e.set((r()-.5)*.6,r()*6,(r()-.5)*.6);q.setFromEuler(e);const h=1+r()*2.8,w=.6+r()*1.2;m.compose(new T.Vector3(c.x+(r()-.5)*1.5,-.1,c.z+(r()-.5)*1.5),q,new T.Vector3(w,h,w));});
 }
 private mounds(r:()=>number,n:number,color:string,size:number){
  const map=(this.gmat.map as T.Texture).clone();map.repeat.set(3,3);map.needsUpdate=true;const mat=new T.MeshStandardMaterial({color,roughness:.95,map});const g=new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2);
  this.inst(g,mat,n,(_,m)=>{const s=this.spot(r,8,ARENA*1.1),w=size*(.6+r()*.9);if(w>2.5)this.colliders.push({x:s.x,z:s.z,r:w*.6});m.compose(new T.Vector3(s.x,-.05,s.z),new T.Quaternion().setFromEuler(new T.Euler(0,r()*6,0)),new T.Vector3(w,w*(.18+r()*.2),w*(.6+r()*.6)));});
 }
 // giant ribcages of something that died in the basin long ago
 private bones(r:()=>number,n:number){
  const mat=new T.MeshStandardMaterial({color:'#d8ccb4',roughness:.7});
  for(let i=0;i<n;i++){const s=this.spot(r,10,ARENA*.9),g=new T.Group();g.position.set(s.x,0,s.z);g.rotation.y=r()*6;const size=1.5+r()*1.5;
   for(let k=0;k<6;k++){const rib=new T.Mesh(new T.TorusGeometry(size,.09*size/1.5,6,20,Math.PI*.8),mat);rib.position.set(0,0,k*.7-1.8);rib.rotation.z=Math.PI*.1;rib.castShadow=true;g.add(rib);}
   const spine=new T.Mesh(new T.CylinderGeometry(.12,.12,4.4,6),mat);spine.rotation.x=Math.PI/2;spine.position.set(-size*.2,size*.95,0);g.add(spine);this.group.add(g);this.colliders.push({x:s.x,z:s.z,r:size*.6});}
 }
 // arrival camp: the landing shuttle, the three field shelters, cargo and the campfire (2D base)
 /** the first shelter of the colony on the terraces (the 2D mission "O primeiro abrigo"): module, reservoir, crates and a lamp */
 settlement(x:number,z:number){
  if(this.group.getObjectByName('settlement'))return;
  const g=new T.Group();g.name='settlement';g.position.set(x,0,z);const ry=Math.atan2(-x,-z);g.rotation.y=ry;
  const s=buildShelter('expedition');g.add(s);
  const tank=new T.Mesh(new T.CylinderGeometry(.9,.9,1.6,20),new T.MeshStandardMaterial({color:'#c8ccc4',roughness:.5,metalness:.3}));tank.position.set(3.2,.8,-.6);tank.castShadow=true;g.add(tank);
  const band=new T.Mesh(new T.TorusGeometry(.91,.04,6,24),new T.MeshStandardMaterial({color:'#4fa8ff',emissive:'#2f88ff',emissiveIntensity:.8}));band.rotation.x=Math.PI/2;band.position.set(3.2,1.2,-.6);g.add(band);
  const bed=new T.Mesh(new T.BoxGeometry(2.4,.25,1.4),new T.MeshStandardMaterial({color:'#4a3626',roughness:.95}));bed.position.set(-1.2,.12,2.6);g.add(bed);
  const sprout=new T.MeshStandardMaterial({color:'#6aa84e',roughness:.8});for(let i=0;i<10;i++){const p=new T.Mesh(new T.ConeGeometry(.07,.3,5),sprout);p.position.set(-2.2+(i%5)*.5,.38,2.3+Math.floor(i/5)*.55);g.add(p);}
  const c=buildProps('crates');c.position.set(2.6,0,2.2);g.add(c);const f=buildProps('flood');f.position.set(-3.2,0,1.6);g.add(f);
  this.group.add(g);g.updateMatrixWorld(true);
  const at=(lx:number,lz:number)=>new T.Vector3(lx,0,lz).applyMatrix4(g.matrixWorld);
  for(const [lx,lz,r] of [[-1.35,0,1.5],[1.3,-.6,.9],[3.2,-.6,1],[2.6,2.2,1.1]] as const){const p=at(lx,lz);this.colliders.push({x:p.x,z:p.z,r});}
  const lp=at(-3.2,1.6);this.fakeLight(lp.x,lp.z,'#ffc080',3,.4,0);
 }
 private camp(){const it=this.campSteps();while(!it.next().done){/* all at once */}}
 private *campSteps():Generator<void,void,void>{
  const F=this.fire,g=this.group,before=new Set(g.children);
  const stone=new T.MeshStandardMaterial({color:'#3b3a38',roughness:.95,flatShading:true}),wood=new T.MeshStandardMaterial({color:'#2a1c12',roughness:.9});
  for(let i=0;i<9;i++){const a=i/9*6.283,m=new T.Mesh(new T.DodecahedronGeometry(.16+.05*((i*7)%3)),stone);m.position.set(F.x+Math.cos(a)*.65,.1,F.z+Math.sin(a)*.65);m.rotation.set(a,a*2,0);m.castShadow=true;g.add(m);}
  for(let i=0;i<4;i++){const a=i/4*Math.PI+.4,m=new T.Mesh(new T.CylinderGeometry(.07,.08,.9,6),wood);m.position.set(F.x,.14,F.z);m.rotation.set(Math.PI/2.3,a,0);m.castShadow=true;g.add(m);}
  const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,170,80,.95)','rgba(255,110,30,.35)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.set(5.5,5.5,1);gl.position.set(F.x,.9,F.z);g.add(gl);
  this.fakeLight(F.x,F.z,'#ff8a3c',7,.75,1);this.colliders.push({x:F.x,z:F.z,r:.9});this.flameSpots.push({p:new T.Vector3(F.x,.12,F.z),s:1});
  // the shuttle that brought the expedition
  const sh=buildShuttle();sh.position.set(CAMP.shuttle.x,0,CAMP.shuttle.z);sh.rotation.y=CAMP.shuttle.ry;g.add(sh);if(PAINTED)ink(sh,INK,INK_W);
  for(let x=-6.4;x<=6.6;x+=1.3){const p=shuttlePoint(x,0);this.colliders.push({x:p.x,z:p.z,r:1.85});}
  for(const z of[-2.55,2.55]){const p=shuttlePoint(-4.7,z);this.colliders.push({x:p.x,z:p.z,r:1.25});}
  const door=shuttlePoint(2.3,3.6);this.fakeLight(door.x,door.z,'#ffb070',3.2,.45,0);
  yield;
  // shelters with their lamps
  for(const k of ['medic','smith','expedition'] as Service[]){const s=CAMP.shelters[k],b=buildShelter(k);b.position.set(s.x,0,s.z);b.rotation.y=s.ry;g.add(b);if(PAINTED)ink(b,INK,INK_W);
   const m=shelterPoint(k,-1.35,0);this.colliders.push({x:m.x,z:m.z,r:1.5});const f=shelterPoint(k,1.3,-.6);this.colliders.push({x:f.x,z:f.z,r:.9});
   const lp=shelterPoint(k,1.8,.6);this.fakeLight(lp.x,lp.z,'#ffc080',2.6,.35,0);}
  for(const [x,z,ry] of CAMP.crates){const c=buildProps('crates');c.position.set(x,0,z);c.rotation.y=ry;g.add(c);if(PAINTED)ink(c,INK,INK_W);this.colliders.push({x,z,r:1.2});}
  for(const [x,z] of CAMP.barrels){const c=buildProps('barrels');c.position.set(x,0,z);g.add(c);if(PAINTED)ink(c,INK,INK_W);this.colliders.push({x:x+.15,z:z+.3,r:.8});}
  {const d=buildProps('decon'),c=CAMP.decon;d.position.set(c.x,0,c.z);d.rotation.y=c.ry;g.add(d);if(PAINTED)ink(d,INK,INK_W);for(const s of[-1,1])this.colliders.push({x:c.x+s*Math.cos(c.ry),z:c.z-s*Math.sin(c.ry),r:.35});}
  yield;this.pen();yield;
  const lampTex=glowTex('rgba(255,225,170,1)','rgba(255,150,60,.4)');
  for(const [x,z] of CAMP.floods){const f=buildProps('flood');f.position.set(x,0,z);f.rotation.y=Math.atan2(-x,-z);g.add(f);if(PAINTED)ink(f,INK,INK_W);this.colliders.push({x,z,r:.3});
   const sp=new T.Sprite(new T.SpriteMaterial({map:lampTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));sp.scale.set(2.2,2.2,1);sp.position.set(x,4.3,z);g.add(sp);}
  yield;if(PAINTED)this.mergeStatic(g.children.filter(o=>!before.has(o)));
 }
 // painted camp: every still, solid part of the camp (shuttle, shelters, crates, barrels, floods, pen, fire ring and
 // their ink outlines) joined by material into one mesh each. Same picture, a fraction of the draw calls (phones).
 // Left as they are: see-through and additive parts (glows, holographic map, labels) and mirrored parts.
 private mergeStatic(roots:T.Object3D[]){
  const by=new Map<string,{mat:T.Material;shadow:boolean;geos:T.BufferGeometry[]}>(),done=new Set<T.Object3D>(),nm=new T.Matrix3();
  for(const r of roots)r.updateMatrixWorld(true);
  for(const r of roots)r.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh||(m as T.SkinnedMesh).isSkinnedMesh||(m as T.InstancedMesh).isInstancedMesh||Array.isArray(m.material))return;
   const mat=m.material as T.Material;if(mat.transparent||mat.blending!==T.NormalBlending||m.matrixWorld.determinant()<0)return;
   let a=o.parent,anim=false;while(a){if(a.name==='holo')anim=true;a=a.parent;}if(anim)return;
   const ink=!!m.userData.ink,keep=ink?['position','normal','inkNormal']:(mat as T.MeshStandardMaterial).vertexColors?['position','normal','uv','color']:['position','normal','uv'];
   let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
   for(const k of Object.keys(g.attributes))if(!keep.includes(k))g.deleteAttribute(k);
   if(!ink&&!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
   if(ink&&!g.attributes.inkNormal)return;
   g.applyMatrix4(m.matrixWorld);
   if(ink){const n=g.attributes.inkNormal as T.BufferAttribute,v=new T.Vector3();nm.getNormalMatrix(m.matrixWorld);for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();n.setXYZ(i,v.x,v.y,v.z);}}
   const key=mat.uuid+(m.castShadow?':s':'');let e=by.get(key);if(!e){e={mat,shadow:m.castShadow,geos:[]};by.set(key,e);}e.geos.push(g);done.add(m);});
  // children that stay (glows under a merged part) keep their place in the world
  for(const m of done)for(const c of [...m.children])if(!done.has(c))this.group.attach(c);
  for(const m of done)m.removeFromParent();
  for(const {mat,shadow,geos} of by.values()){const g=mergeGeometries(geos,false);if(!g)continue;const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=!(mat as T.MeshBasicMaterial).isMeshBasicMaterial;this.group.add(m);}
 }
 // beast pen of the Domador: a ring of posts with a rope, a trough and a green lantern (where a companion is traded)
 private pen(){
  const P=CAMP.pen,g=new T.Group();g.position.set(P.x,0,P.z);this.group.add(g);
  const wood=new T.MeshStandardMaterial({color:'#5a4430',roughness:.9}),rope=new T.MeshStandardMaterial({color:'#b8a27a',roughness:.95});
  // an opening that faces the camp centre
  const N=12,R=2.1,gate=Math.atan2(-P.z,-P.x),open=(a:number)=>Math.abs(Math.atan2(Math.sin(a-gate),Math.cos(a-gate)))<.5;
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,a2=(i+1)/N*Math.PI*2;if(open(a))continue;
   const post=new T.Mesh(new T.CylinderGeometry(.07,.09,1,6),wood);post.position.set(Math.cos(a)*R,.5,Math.sin(a)*R);post.castShadow=true;g.add(post);
   if(open(a2))continue;
   const p0=new T.Vector3(Math.cos(a)*R,.85,Math.sin(a)*R),p1=new T.Vector3(Math.cos(a2)*R,.85,Math.sin(a2)*R),l=p0.distanceTo(p1);
   const rp=new T.Mesh(new T.CylinderGeometry(.025,.025,l,5),rope);rp.position.copy(p0).lerp(p1,.5);rp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p1.clone().sub(p0).normalize());g.add(rp);}
  const trough=new T.Mesh(new T.BoxGeometry(1.1,.3,.45),wood);trough.position.set(-.6,.15,-.9);trough.castShadow=true;g.add(trough);
  const moss=new T.Mesh(new T.BoxGeometry(1,.06,.36),new T.MeshStandardMaterial({color:'#4a6a2a',roughness:1}));moss.position.set(-.6,.3,-.9);g.add(moss);
  const pole=new T.Mesh(new T.CylinderGeometry(.05,.06,2.2,6),wood);pole.position.set(R+.2,1.1,.4);pole.castShadow=true;g.add(pole);
  const lamp=new T.Mesh(new T.SphereGeometry(.13,12,8),new T.MeshStandardMaterial({color:'#9dffb0',emissive:'#5dff8a',emissiveIntensity:2}));lamp.position.set(R+.2,2.25,.4);g.add(lamp);
  const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(160,255,180,.9)','rgba(80,255,130,.25)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));sp.scale.set(1.6,1.6,1);sp.position.copy(lamp.position);g.add(sp);
  this.fakeLight(P.x+R+.2,P.z+.4,'#5dff8a',2.4,.3,0);
  this.colliders.push({x:P.x-.6,z:P.z-.9,r:.6},{x:P.x+R+.2,z:P.z+.4,r:.2});
 }
 // light painted on the ground (additive), instead of a real point light: real ones multiplied the cost of every pixel
 private glowTexCache:T.Texture|null=null;
 private fakeLight(x:number,z:number,color:string,r:number,a:number,flick:number){
  this.glowTexCache??=glowTex('rgba(255,255,255,1)','rgba(255,255,255,.35)');
  const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:this.glowTexCache,color,transparent:true,opacity:a,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  m.position.set(x,.04,z);m.renderOrder=2;this.group.add(m);this.glows.push({m,base:a,flick});
 }
 // a rift of light tinted like the destination: a sigil drawn on the ground, a veil rising from it and three
 // shards turning around it. It is hidden until the journey asks for it, then it draws itself (show()).
 private portal(pos:T.Vector3,to:BiomeId,dir:1|-1){
  const g=new T.Group();g.position.copy(pos);g.visible=false;this.group.add(g);
  const hsl={h:0,s:0,l:0};new T.Color(BIOMES[to].hemi[0]).getHSL(hsl);const col=new T.Color().setHSL(hsl.h,Math.max(.65,hsl.s),.58);
  const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const sigil=new T.ShaderMaterial({uniforms:{uT:{value:0},uC:{value:col},uA:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:vs,
   fragmentShader:'uniform float uT;uniform vec3 uC;uniform float uA;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.;if(r>1.)discard;float a=atan(p.y,p.x);float drawn=step(fract((a+3.14159)/6.28318),uA);'+
    'float rings=smoothstep(.025,0.,abs(r-.92))+smoothstep(.02,0.,abs(r-.62))*.8;float ticks=smoothstep(.06,0.,abs(fract((a+uT*.25)*12./6.28318)-.5)-.38)*step(.66,r)*step(r,.88);'+
    'float tri=smoothstep(.02,0.,abs(cos(3.*(a-uT*.15))*.5+.45-r))*step(r,.62);float core=smoothstep(.62,0.,r)*.35;float c=(rings+ticks*.7+tri*.6)*drawn+core*uA;gl_FragColor=vec4(uC*c*(.8+.2*sin(uT*2.)),1.);}'});
  const disc=new T.Mesh(new T.PlaneGeometry(4.4,4.4).rotateX(-Math.PI/2),sigil);disc.position.y=.05;disc.renderOrder=2;g.add(disc);
  const veil=new T.ShaderMaterial({uniforms:{uT:{value:0},uC:{value:col},uA:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:vs,
   fragmentShader:'uniform float uT;uniform vec3 uC;uniform float uA;varying vec2 vUv;void main(){float h=vUv.y;if(h>uA)discard;float s=.5+.5*sin(vUv.x*62.8+uT*1.3)*sin(vUv.x*25.1-uT*.7);float rise=fract(h*2.5-uT*.6);'+
    'float lines=pow(s,6.);float c=pow(1.-h,2.2)*(.12+.88*lines)*(.6+.4*smoothstep(.0,.35,rise))+smoothstep(.06,0.,uA-h)*.5*step(uA,.98);gl_FragColor=vec4(uC*c*.75,1.);}'});
  const cyl=new T.Mesh(new T.CylinderGeometry(.75,1.4,4.2,40,1,true).translate(0,2.1,0),veil);cyl.renderOrder=3;g.add(cyl);
  const shardM=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.6,roughness:.3,flatShading:true});
  const shards=new T.Group();shards.name='shards';for(let k=0;k<3;k++){const m=new T.Mesh(new T.OctahedronGeometry(.22,0).scale(.7,1.7,.7),shardM);const a=k/3*Math.PI*2;m.position.set(Math.cos(a)*1.75,1.6+k*.35,Math.sin(a)*1.75);shards.add(m);}g.add(shards);
  const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,255,255,.45)','rgba(255,255,255,.1)'),color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.set(4.5,4.5,1);gl.position.y=1.4;g.add(gl);
  this.portalMats.push(sigil,veil);
  this.portals.push({pos:pos.clone(),to,dir});this.portalLook.set(dir,{g,sigil,veil,shards,glow:gl,shown:0,want:0});
 }
 private portalLook=new Map<number,{g:T.Group;sigil:T.ShaderMaterial;veil:T.ShaderMaterial;shards:T.Group;glow:T.Sprite;shown:number;want:number}>();
 /** show or hide a portal; it draws itself over about a second and a half unless `now` */
 show(dir:1|-1,on:boolean,now=false){const p=this.portalLook.get(dir);if(!p)return;p.want=on?1:0;if(now)p.shown=p.want;this.portalPose(p);}
 /** a portal one can step into: shown at least most of the way */
 isOpen(dir:1|-1){return (this.portalLook.get(dir)?.shown??0)>.6;}
 private portalPose(p:{g:T.Group;sigil:T.ShaderMaterial;veil:T.ShaderMaterial;shards:T.Group;glow:T.Sprite;shown:number}){
  const s=p.shown;p.g.visible=s>.001;p.sigil.uniforms.uA.value=Math.min(1,s*1.6);p.veil.uniforms.uA.value=Math.max(0,s*1.4-.4);
  p.shards.scale.setScalar(Math.max(.001,Math.min(1,s*2-.8)));(p.glow.material as T.SpriteMaterial).opacity=s;}
 // the guardian's arena: a rune circle surrounded by tall obelisks
 private domainArena(r:()=>number){
  const g=this.group,before=new Set(g.children);
  if(PAINTED)return this.paintedArena(r,before);
  const stone=new T.MeshStandardMaterial({color:'#2a3238',roughness:.85,flatShading:true}),rune=new T.MeshStandardMaterial({color:'#4ff0ff',emissive:'#4ff0ff',emissiveIntensity:1.8});
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,x=Math.cos(a)*22,z=Math.sin(a)*22,h=5+r()*3;
   if(Math.abs(x)<5&&Math.abs(z)>15)continue;
   const m=new T.Mesh(new T.BoxGeometry(1.4,h,1.4),stone);m.position.set(x,h/2,z);m.rotation.y=-a;m.castShadow=m.receiveShadow=true;this.group.add(m);
   for(let k=0;k<4;k++){const b=new T.Mesh(new T.BoxGeometry(1.44,.08,1.44),rune);b.position.y=-h/2+1+k*1.1;m.add(b);}
   this.colliders.push({x,z,r:1.1});}
  this.runeCircle();
  for(let i=0;i<24;i++){const d=new T.Mesh(new T.DodecahedronGeometry(.3+r()*.6,0),stone);const a=r()*6.28,rr=8+r()*12;d.position.set(Math.cos(a)*rr,2+r()*5,Math.sin(a)*rr);d.rotation.set(r()*3,r()*3,0);d.castShadow=true;this.group.add(d);}
 }
 // the painted arena dims it: full strength read as neon against the daylight ground
 private runeCircle(dim=1){
  const mat=new T.ShaderMaterial({uniforms:{uT:{value:0},uDim:{value:dim}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uT,uDim;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.;float a=atan(p.y,p.x);float rings=smoothstep(.02,0.,abs(r-.95))+smoothstep(.015,0.,abs(r-.7))+smoothstep(.015,0.,abs(r-.4));float spokes=smoothstep(.04,0.,abs(sin(a*6.+uT*.2)))*step(.4,r)*step(r,.95);float glyph=step(.5,fract(a*12./6.2831+uT*.05))*smoothstep(.02,0.,abs(r-.82))*.0+smoothstep(.03,0.,abs(r-.82))*step(.5,fract(a*24./6.2831));float c=(rings+spokes*.5+glyph)*(.6+.4*sin(uT*1.5));gl_FragColor=vec4(vec3(.3,.9,1.)*c*.7*uDim,1.);}'});
  const m=new T.Mesh(new T.PlaneGeometry(36,36).rotateX(-Math.PI/2),mat);m.position.y=.04;this.group.add(m);this.portalMats.push(mat);
 }
 // painted arena: six-sided monoliths tapering upward, weathered stone with moss at the foot and on every upper face,
 // thin rune rings that glow cyan; floating stones higher and smaller, mossy on top. Same places and colliders.
 private paintedArena(r:()=>number,before:Set<T.Object3D>){
  const g=this.group,stone=new T.MeshStandardMaterial({color:'#a19d90',roughness:.95,metalness:0,flatShading:true});
  stone.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <map_fragment>',`#include <map_fragment>
    vec3 nW=normalize(cross(dFdx(vWP),dFdy(vWP)));float n=fract(sin(dot(floor(vWP*2.3),vec3(12.9,78.2,37.7)))*43758.5);
    float moss=max(smoothstep(.45,.8,abs(nW.y)),(1.-smoothstep(.2,1.5,vWP.y))*.85)*(.75+.25*n);
    diffuseColor.rgb*=mix(.82,1.06,smoothstep(0.,5.,vWP.y))*(.94+.06*n);
    diffuseColor.rgb=mix(diffuseColor.rgb,pow(vec3(.33,.45,.2),vec3(2.2))*(.85+.3*n),moss);`);};
  stone.customProgramCacheKey=()=>'arena-stone';
  const rune=new T.MeshStandardMaterial({color:'#0e3c46',emissive:'#38e6ff',emissiveIntensity:2.4,roughness:.6});
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,x=Math.cos(a)*22,z=Math.sin(a)*22,h=4.2+r()*2.2;
   if(Math.abs(x)<5&&Math.abs(z)>15)continue;
   const R0=.84,R1=.56,m=new T.Mesh(new T.CylinderGeometry(R1,R0,h,6),stone);m.position.set(x,h/2,z);m.rotation.set((r()-.5)*.06,-a+r()*.4,(r()-.5)*.06);m.castShadow=m.receiveShadow=true;g.add(m);
   for(let k=0;k<3;k++){const y=.9+k*1.05,t=y/h,rr=R0+(R1-R0)*t+.025;const b=new T.Mesh(new T.CylinderGeometry(rr-.01,rr+.01,.07,6),rune);b.position.y=y-h/2;m.add(b);}
   this.colliders.push({x,z,r:1.1});}
  this.runeCircle(.5);
  for(let i=0;i<14;i++){const d=new T.Mesh(new T.DodecahedronGeometry(.3+r()*.45,0),stone);d.scale.set(1,.75,1);const a=r()*6.28,rr=9+r()*10;d.position.set(Math.cos(a)*rr,3.4+r()*2.6,Math.sin(a)*rr);d.rotation.set(r()*.5,r()*3,r()*.5);d.castShadow=true;g.add(d);}
  const parts=g.children.filter(o=>!before.has(o));for(const o of parts)if((o as T.Mesh).isMesh&&!((o as T.Mesh).material as T.Material).transparent)ink(o,INK,INK_W);this.mergeStatic(parts);
 }
 // Siroco: cacti in stands (tall ones alone or in pairs, barrels in clusters, pears), outlined and merged like the camp
 private ribZones:{x:number;z:number;r:number}[]=[];
 private clearOfPaths(x:number,z:number){return !(Math.abs(x)<4.5&&Math.abs(z)>11)&&this.ribZones.every(q=>Math.hypot(x-q.x,z-q.z)>q.r);}
 private desertFlora(r:()=>number){
  const g=this.group,before=new Set(g.children),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,envMapIntensity:.3});
  const add=(c:{geo:T.BufferGeometry},x:number,z:number,s:number,colR:number)=>{if(!this.clearOfPaths(x,z))return;const m=new T.Mesh(c.geo,mat);m.position.set(x,this.heightAt(x,z),z);m.rotation.y=r()*6.283;m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;g.add(m);if(colR)this.colliders.push({x,z,r:colR*s});};
  for(let i=0;i<14;i++){const p=this.spot(r,9,ARENA*1.02);add(columnCactus(r),p.x,p.z,.85+r()*.35,.55);if(r()<.4){const a=r()*6.283;add(columnCactus(r),p.x+Math.cos(a)*1.6,p.z+Math.sin(a)*1.6,.6+r()*.25,.45);}}
  for(let i=0;i<9;i++){const p=this.spot(r,7,ARENA),n=2+Math.floor(r()*3);for(let k=0;k<n;k++){const a=r()*6.283,d=k?.6+r()*1.1:0;add(barrelCactus(r),p.x+Math.cos(a)*d,p.z+Math.sin(a)*d,.8+r()*.5,k?0:.5);}}
  for(let i=0;i<8;i++){const p=this.spot(r,8,ARENA);add(pearCactus(r),p.x,p.z,.9+r()*.5,.5);}
  const parts=g.children.filter(o=>!before.has(o));for(const o of parts)ink(o,INK,INK_W);this.mergeStatic(parts);
 }
 // the basin's giant ribcages: the hero walks under the arch, the ribs on each side block
 private ribcages(r:()=>number){
  const g=this.group,before=new Set(g.children),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.3});
  this.ribZones=[];const spots=[{x:13,z:-11,s:2.8,ry:.5}];
  for(let t=0;spots.length<6&&t<200;t++){const p=this.spot(r,12,ARENA*.92);if(!this.clearOfPaths(p.x,p.z)||Math.abs(p.x)<6||spots.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<13))continue;spots.push({...p,s:1.5+r()*1.2,ry:r()*6.283});}
  for(const sp of spots){this.ribZones.push({x:sp.x,z:sp.z,r:sp.s*1.6});const m=new T.Mesh(ribcage(sp.s,r),mat);m.position.set(sp.x,this.heightAt(sp.x,sp.z)-.1,sp.z);m.rotation.set((r()-.5)*.06,sp.ry,(r()-.5)*.1);m.castShadow=m.receiveShadow=true;g.add(m);
   const c=Math.cos(sp.ry),sn=Math.sin(sp.ry),W=sp.s*.95,L=sp.s*2.4;
   for(const side of[-1,1])for(const zl of[-L/3,0,L/3]){const lx=side*W,x=sp.x+lx*c+zl*sn,z=sp.z-lx*sn+zl*c;this.colliders.push({x,z,r:sp.s*.32});}}
  const parts=g.children.filter(o=>!before.has(o));for(const o of parts)ink(o,INK,INK_W);this.mergeStatic(parts);
 }
 // wind on the painted foliage: a copy of the kit material whose vertices lean with the wind. The base stays planted and
 // the lean grows with height (in metres, so grass flutters and crowns sway); each plant has its own phase, and gusts cross
 // the field as slow waves. The shadow keeps the still pose (a few centimetres, not worth a depth material per kind).
 private windT={value:0};private windMats=new Map<T.Material,T.Material>();
 private kitMats=new Map<string,T.MeshStandardMaterial>();
 private kitTex(n:string){let t=this.texCache.get(n);if(!t){t=new T.TextureLoader().load(import.meta.env.BASE_URL+'assets/3d-new/nature/'+n);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;this.texCache.set(n,t);}return t;}
 private windMat(m:T.Material){
  let w=this.windMats.get(m);if(w)return w;
  const c=m.clone(),u=this.windT,d=WIND_DIR;
  c.onBeforeCompile=sh=>{
   sh.uniforms.uWind=u;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 {vec3 o=instanceMatrix[3].xyz;float s=length(instanceMatrix[1].xyz),h=max(position.y,0.)*s;
  float gust=.55+.45*sin(uWind*.45-dot(o.xz,vec2(.08,.028)));
  float sway=.75*sin(uWind*1.25+o.x*.37+o.z*.23)+.25*sin(uWind*3.1+o.x*.11-o.z*.31+position.y*s*.9);
  float a=.1*h/(1.+.25*h)*(.35+gust*sway);
  transformed+=transpose(mat3(instanceMatrix))*(vec3(${d.x.toFixed(4)},0.,${d.z.toFixed(4)})*a)/(s*s);}
#endif`);};
  const re=m.userData.recolor as Recolor|undefined;
  if(re){const ob=c.onBeforeCompile;c.onBeforeCompile=(sh,rd)=>{ob(sh,rd);recolorShader(sh,re);};}
  c.customProgramCacheKey=()=>re?'painted-wind-re':'painted-wind';this.windMats.set(m,c);return c;
 }
 private airLook:AirLook|null=null;
 private makeAir(kind:string){
  this.airLook=null;if(kind==='none')return;
  const look=PAINTED&&PAINT_IDS.has(this.biome)?AIR[this.biome]:undefined;
  if(look){
   const N=Math.round(look.motes*(LITE&&this.biome!=='camp'?.5:1)),pos=new Float32Array(N*3),v=new Float32Array(N);
   for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*50;pos[i*3+1]=.3+Math.random()*6;pos[i*3+2]=(Math.random()-.5)*50;v[i]=Math.random();}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
   this.air=new T.Points(geo,new T.PointsMaterial({map:glowTex(look.inner,look.outer),color:look.color,size:look.size,transparent:true,opacity:look.opacity,depthWrite:false,blending:T.AdditiveBlending}));
   this.air.frustumCulled=false;this.airV=v;(this.worldOn?this.fx:this.group).add(this.air);this.airLook=look;return;
  }
  const N=kind==='snow'?900:kind==='sand'?700:500,pos=new Float32Array(N*3),v=new Float32Array(N);
  for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*50;pos[i*3+1]=Math.random()*12;pos[i*3+2]=(Math.random()-.5)*50;v[i]=Math.random();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
  const C:Record<string,[string,number,boolean]>={spores:['#f2f0d8',.045,false],motes:['#e8e0ff',.05,false],ash:['#8a8580',.09,false],snow:['#f4f8ff',.11,false],sand:['#d8b48a',.06,false]};
  const [c,s,add]=C[kind];
  this.air=new T.Points(geo,new T.PointsMaterial({color:c,size:s,transparent:true,opacity:add?.9:.75,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));this.air.frustumCulled=false;this.airV=v;(this.worldOn?this.fx:this.group).add(this.air);
 }
 update(t:number,dt:number,focus:T.Vector3){
  if(this.origin){this.focusW={x:focus.x+this.origin.x,z:focus.z+this.origin.z};this.stream(dt);}
  if(this.sky.visible)this.sky.position.set(focus.x,0,focus.z);   // within the camera's 200 m reach wherever the hero walks
  for(const gl of this.glows){const k=gl.base*(1+gl.flick*(Math.sin(t*7.1)*.12+Math.sin(t*17.3)*.08));(gl.m.material as T.MeshBasicMaterial).opacity=k;}
  for(const s of this.surfaces)s.uniforms.uT.value+=dt;
  for(const s of this.portalMats)s.uniforms.uT.value+=dt;
  for(const looks of this.zones?[...this.zones.values()].map(z=>z.portalLook):[this.portalLook])for(const p of looks.values()){if(p.shown!==p.want){p.shown=p.want>p.shown?Math.min(p.want,p.shown+dt/1.5):Math.max(p.want,p.shown-dt/.6);this.portalPose(p);}if(p.g.visible){p.shards.rotation.y+=dt*.6;p.shards.position.y=Math.sin(t*1.4)*.12;}}
  if(this.zones&&this.origin){
   this.weather(dt,focus);if(this.barriers.size)this.stepBarriers(dt);
   const w=this.weights(focus),k=w.k<=.1?0:w.k>=.9?1:((w.k-.1)/.8)**2*(3-2*(w.k-.1)/.8),o=this.wxHere.rain,way=!!w.other&&k>0;
   if(way||o>0){this.blendLook(lookOf(this.biome),way?lookOf(w.other!):lookOf(this.biome),way?k:0);if(o>0)this.overcast(o);this.blended=true;}
   else if(this.blended){this.blendLook(lookOf(this.biome),lookOf(this.biome),0);this.blended=false;}
  }
  if(this.air&&this.airV){const p=this.air.geometry.attributes.position as T.BufferAttribute,a=p.array as Float32Array,k=this.airKind;
   for(let i=0;i<this.airV.length;i++){const v=this.airV[i];let x=a[i*3],y=a[i*3+1],z=a[i*3+2];
    if(this.airLook){const L=this.airLook;y+=(Math.sin(t*.8+v*9)*.18+L.rise*(.5+v))*dt;x+=(WIND_DIR.x*L.drift+Math.cos(t*.6+v*7)*.15)*dt;z+=(WIND_DIR.z*L.drift+Math.sin(t*.5+v*5)*.12)*dt;if(y>6.3)y=.3;}
    else if(k==='snow'){y-=dt*(.8+v*.8);x+=Math.sin(t*.7+v*9)*dt*.4;}else if(k==='ash'){y-=dt*(.3+v*.4);x+=dt*.3;}else if(k==='sand'){x+=dt*(4+v*5);y+=Math.sin(t*2+v*7)*dt*.3;}else{y+=Math.sin(t*.8+v*9)*dt*.25;x+=Math.cos(t*.6+v*7)*dt*.25;}
    if(y<0)y+=12;if(y>12)y-=12;if(x-focus.x>25)x-=50;if(x-focus.x<-25)x+=50;if(z-focus.z>25)z-=50;if(z-focus.z<-25)z+=50;a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;}
   p.needsUpdate=true;}
  this.windT.value=t;
  this.moon.target.position.copy(focus);this.moon.position.set(focus.x+this.sunOff.x,this.sunOff.y,focus.z+this.sunOff.z);
 }
 ao:GTAOPass|null=null;private sunOff=new T.Vector3(-14,26,10);private blended=false;
 // finishing steps for ?acabamento=jogavel: 0 = full, 1 = no ambient occlusion, 2 = also a 2K shadow
 finishStep(s:number){if(this.ao)this.ao.enabled=s<1;const m=s<2?4096:2048;if(this.moon.shadow.mapSize.x!==m){this.moon.shadow.mapSize.set(m,m);this.moon.shadow.map?.dispose();this.moon.shadow.map=null;}}
 resize(w:number,h:number,pr=1){this.composer.setPixelRatio(pr);this.composer.setSize(w,h);this.bloom.resolution.set(w*pr/2,h*pr/2);}
 render(camera:T.PerspectiveCamera,t:number){this.rp.camera=camera;(this.grade.uniforms.time as {value:number}).value=t%100;this.composer.render();}
 collide(p:T.Vector3,rad:number){
  for(const c of this.colliders){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+rad;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m;}}
  if(this.zones&&this.origin){const o=this.origin,skip=this.locked.size?(t:Trail)=>this.locked.has(t.a)||this.locked.has(t.b):undefined;
   if(walkDist(p.x+o.x,p.z+o.z,skip)>0){const b=walkBack(p.x+o.x,p.z+o.z,skip);p.x=b.x-o.x;p.z=b.z-o.z;}return;}
  const d=Math.hypot(p.x,p.z);if(d>ARENA){p.x*=ARENA/d;p.z*=ARENA/d;}
 }
}
