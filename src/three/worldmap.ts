import {BIOME_ORDER,type BiomeId} from './biomes';
// The continuous world (?mundo, phase 0 of docs/3d-new/WORLD_PLAN.md): the regions stand where the Atlas draws them,
// joined by trails one walks along instead of portals. Pure geometry here (positions, trails, where one can walk, the
// height of the land between); world.ts builds and draws it.

/** where each region sits on the Atlas (M), in the Atlas' own units */
export const ATLAS_AT:Record<BiomeId,[number,number]>={camp:[185,600],domain:[420,300],dunes:[930,520],frost:[900,215],caldera:[330,150],springs:[700,345],valley:[560,460]};
/** metres per Atlas unit: at .55 the closest pair of regions still leaves a stretch of land between their edges */
export const WORLD_SCALE=.55;
/** the regions joined so far (phase 0: the camp and the Profundezas) */
export const WORLD_ZONES:BiomeId[]=['camp','domain'];
const R=40;   // walkable radius of a region (ARENA in world.ts)

export interface P{x:number;z:number}
/** a region's centre in world metres (the camp at 0,0; north is -z, as on the Atlas) */
export const zoneAt=(id:BiomeId):P=>({x:(ATLAS_AT[id][0]-ATLAS_AT.camp[0])*WORLD_SCALE,z:(ATLAS_AT[id][1]-ATLAS_AT.camp[1])*WORLD_SCALE});

export interface Trail{a:BiomeId;b:BiomeId;pts:P[];half:number;minX:number;maxX:number;minZ:number;maxZ:number}
// A trail leaves the earlier region by its north gate and enters the later one by its south gate (where the portals
// were), curving between them: a cubic curve sampled every 2 m.
function makeTrail(a:BiomeId,b:BiomeId):Trail{
 const A=zoneAt(a),B=zoneAt(b),p0={x:A.x,z:A.z-(R-10)},p3={x:B.x,z:B.z+(R-10)},p1={x:p0.x,z:p0.z-45},p2={x:p3.x,z:p3.z+45};
 const at=(t:number)=>{const u=1-t;return{x:u*u*u*p0.x+3*u*u*t*p1.x+3*u*t*t*p2.x+t*t*t*p3.x,z:u*u*u*p0.z+3*u*u*t*p1.z+3*u*t*t*p2.z+t*t*t*p3.z};};
 const dense:P[]=[];for(let i=0;i<=400;i++)dense.push(at(i/400));
 const pts:P[]=[dense[0]];let acc=0;for(let i=1;i<dense.length;i++){acc+=Math.hypot(dense[i].x-dense[i-1].x,dense[i].z-dense[i-1].z);if(acc>=2){pts.push(dense[i]);acc=0;}}
 if(pts[pts.length-1]!==dense[dense.length-1])pts.push(dense[dense.length-1]);
 const half=6;let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;for(const p of pts){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
 return{a,b,pts,half,minX,maxX,minZ,maxZ};
}
/** trails between consecutive regions of the journey that are both joined */
export const TRAILS:Trail[]=[];
for(let i=0;i+1<BIOME_ORDER.length;i++){const a=BIOME_ORDER[i],b=BIOME_ORDER[i+1];if(WORLD_ZONES.includes(a)&&WORLD_ZONES.includes(b))TRAILS.push(makeTrail(a,b));}
export const linked=(a:BiomeId,b:BiomeId)=>TRAILS.some(t=>(t.a===a&&t.b===b)||(t.a===b&&t.b===a));

/** distance from (x,z) to a trail's centre line, the index of the nearest point and the nearest point itself */
export function trailNear(t:Trail,x:number,z:number){
 let bd=1e9,bi=0,bx=0,bz=0;const pts=t.pts;
 for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],ex=b.x-a.x,ez=b.z-a.z,L=ex*ex+ez*ez,u=Math.max(0,Math.min(1,((x-a.x)*ex+(z-a.z)*ez)/L)),px=a.x+ex*u,pz=a.z+ez*u,d=(x-px)*(x-px)+(z-pz)*(z-pz);
  if(d<bd){bd=d;bi=i;bx=px;bz=pz;}}
 return{d:Math.sqrt(bd),i:bi,x:bx,z:bz};
}
/** how far (x,z) lies outside the walkable land: negative inside a region's disc or on a trail's band (only the sign
 * is exact inside a disc). skip: trails that are closed */
export function walkDist(x:number,z:number,skip?:(t:Trail)=>boolean){
 let d=1e9;for(const id of WORLD_ZONES){const c=zoneAt(id);d=Math.min(d,Math.hypot(x-c.x,z-c.z)-R);}
 if(d<=0)return d;
 for(const t of TRAILS){if(skip?.(t))continue;if(x<t.minX-d-t.half||x>t.maxX+d+t.half||z<t.minZ-d-t.half||z>t.maxZ+d+t.half)continue;d=Math.min(d,trailNear(t,x,z).d-t.half);}
 return d;
}
/** the nearest walkable point to (x,z), for one standing outside */
export function walkBack(x:number,z:number,skip?:(t:Trail)=>boolean):P{
 let best:P={x,z},bd=1e9;
 for(const id of WORLD_ZONES){const c=zoneAt(id),d=Math.hypot(x-c.x,z-c.z);if(d-R<bd){bd=d-R;best=d>1e-4?{x:c.x+(x-c.x)/d*R,z:c.z+(z-c.z)/d*R}:{x,z};}}
 for(const t of TRAILS){if(skip?.(t))continue;const n=trailNear(t,x,z);if(n.d-t.half<bd){bd=n.d-t.half;best=n.d>1e-4?{x:n.x+(x-n.x)/n.d*t.half,z:n.z+(z-n.z)/n.d*t.half}:{x,z};}}
 return best;
}
/** the hills that frame the walkable land: they start 2 m beyond its edge and rise over 12 m, uneven along the way */
export function rimAt(x:number,z:number){
 const d=walkDist(x,z),t=Math.min(1,(d-2)/12);if(t<=0)return 0;
 const n=.55+.45*Math.sin(x*.045+1.3)*Math.sin(z*.052-.4)+.25*Math.sin(x*.09+z*.05)*Math.cos(z*.11-x*.04);
 return t*t*(3-2*t)*(6+5*n)+Math.max(0,d-14)*.12;
}
/** the box the world's ground covers: every joined region with 150 m of land around it */
export function worldBox(){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const id of WORLD_ZONES){const c=zoneAt(id);x0=Math.min(x0,c.x-150);x1=Math.max(x1,c.x+150);z0=Math.min(z0,c.z-150);z1=Math.max(z1,c.z+150);}
 const L=Math.max(x1-x0,z1-z0);return{x:x0,z:z0,L};}
