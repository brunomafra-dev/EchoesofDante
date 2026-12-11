import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Bacia do Siroco, painted (?estilo=pintado). The nature kit has no desert plants, so the cacti are drawn here in its
// manner: soft ribbed shapes, colour painted in the vertices (darker at the foot, sunlit at the top, pale on the ribs),
// outlined in the world like the camp's structures. Also the basin's giant ribcages, as tapering painted bones.

type Rnd=()=>number;
const C=(h:string)=>new T.Color(h);

// colour every vertex: from foot to top over h metres, lighter on the ribs (cos of the angle round the local axis)
function paint(g:T.BufferGeometry,h:number,foot:T.Color,top:T.Color,ribs=0,ridge=0,y0=0){
 const p=g.attributes.position as T.BufferAttribute,col=new Float32Array(p.count*3),c=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=Math.min(1,Math.max(0,(y+y0)/h));
  c.copy(foot).lerp(top,Math.pow(t,.8));if(ribs){const k=Math.cos(ribs*Math.atan2(z,x))*.5+.5;c.multiplyScalar(1-ridge+ridge*2*k);}
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 g.setAttribute('color',new T.BufferAttribute(col,3));return g;
}
// a ribbed column with a rounded top, standing on y=0
function column(R:number,h:number,ribs:number,depth:number,seg=22){
 const pts:T.Vector2[]=[],body=Math.max(.05,h-R*.9);
 pts.push(new T.Vector2(R*.94,-.15));for(let i=0;i<=4;i++)pts.push(new T.Vector2(R,body*i/4));
 for(let i=1;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new T.Vector2(Math.max(.001,Math.cos(a)*R),body+Math.sin(a)*R*.9));}
 const g=new T.LatheGeometry(pts,seg),p=g.attributes.position as T.BufferAttribute;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),f=1+depth*Math.cos(ribs*Math.atan2(z,x));p.setX(i,x*f);p.setZ(i,z*f);}
 g.deleteAttribute('uv');g.computeVertexNormals();return g;
}
const OLIVE_FOOT=C('#45592f'),OLIVE_TOP=C('#8a9a52');
// a tall cactus with one to three arms, about h metres high
export function columnCactus(r:Rnd){
 const h=2.4+r()*1.8,R=.26+r()*.08,parts=[paint(column(R,h,10,.09),h,OLIVE_FOOT,OLIVE_TOP,10,.12)];
 const arms=1+Math.floor(r()*2.6),th0=r()*6.283;
 for(let i=0;i<arms;i++){const th=th0+i*(2.4+r()*.8),ya=h*(.32+r()*.26),ra=R*(.62+r()*.1),ha=h*(.28+r()*.22),d=R+ra*.9;
  const bridge=new T.CylinderGeometry(ra*.95,ra*.95,d,14,1,false).rotateZ(Math.PI/2).translate(d/2,ya,0);bridge.deleteAttribute('uv');
  // ribs painted round the arm's own axis, before it moves out
  const arm=paint(column(ra,ha,8,.08,16),h,OLIVE_FOOT,OLIVE_TOP,8,.12,ya-ra*.4).translate(d,ya-ra*.4,0);
  for(const g of [paint(bridge,h,OLIVE_FOOT,OLIVE_TOP),arm]){g.rotateY(th);parts.push(g);}}
 return {geo:mergeGeometries(parts)!,h,r:R};
}
// a squat barrel cactus, often crowned with a few flowers
export function barrelCactus(r:Rnd){
 const R=.28+r()*.16,h=R*(1.3+r()*.5),parts=[paint(column(R,h,14,.11,24),h,C('#4a5e30'),C('#94a35a'),14,.14)];
 if(r()<.7){const fc=r()<.5?C('#f2c13a'):C('#ec6f8e'),n=5+Math.floor(r()*3);
  for(let i=0;i<n;i++){const a=i/n*6.283+r()*.4,f=new T.ConeGeometry(.045,.13,5).translate(0,.06,0);f.deleteAttribute('uv');
   f.rotateZ(.5).rotateY(a).translate(Math.cos(a)*R*.28,h-R*.05,-Math.sin(a)*R*.28);parts.push(paint(f,1,fc,fc));}}
 return {geo:mergeGeometries(parts)!,h,r:R};
}
// prickly pear: flat oval pads growing out of one another
export function pearCactus(r:Rnd){
 const parts:T.BufferGeometry[]=[],foot=C('#4d6a30'),top=C('#93ab55');let H=0;
 const pad=(x:number,y:number,z:number,s:number,tilt:number,yaw:number)=>{const g=new T.SphereGeometry(.3,14,10);g.deleteAttribute('uv');g.scale(s,s*1.3,s*.32).rotateZ(tilt).rotateY(yaw).translate(x,y,z);H=Math.max(H,y+.39*s);parts.push(g);};
 pad(0,.3,0,1,0,r()*3);const n=3+Math.floor(r()*4);
 for(let i=0;i<n;i++){const a=r()*6.283,lv=i<2?1:2,s=.75+r()*.25,y=.3+lv*.42+r()*.1;pad(Math.cos(a)*.22*lv,y,Math.sin(a)*.22*lv,s,(r()-.5)*1.1,a);}
 return {geo:paint(mergeGeometries(parts)!,H,foot,top),h:H,r:.55};
}
// a knob closing the end of a bone (a tube is open at its ends)
function knob(at:T.Vector3,r:number){const g=new T.IcosahedronGeometry(r,1);g.deleteAttribute('uv');return g.translate(at.x,at.y,at.z);}
// a bone that tapers from r0 to r1 along a curve, its ends closed
function bone(pts:T.Vector3[],r0:number,r1:number,out:T.BufferGeometry[]){out.push(knob(pts[0],r0*1.05),knob(pts[pts.length-1],r1*1.25));
 const curve=new T.CatmullRomCurve3(pts),N=14,R=6,g=new T.TubeGeometry(curve,N,1,R,false),p=g.attributes.position as T.BufferAttribute,c=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<=N;i++){curve.getPointAt(i/N,c);const rad=r0+(r1-r0)*Math.pow(i/N,1.2);for(let j=0;j<=R;j++){const k=i*(R+1)+j;v.fromBufferAttribute(p,k).sub(c).multiplyScalar(rad).add(c);p.setXYZ(k,v.x,v.y,v.z);}}
 g.deleteAttribute('uv');g.computeVertexNormals();out.push(g);
}
const IVORY=C('#e4d6b6'),SANDY=C('#a8865c');
// the ribcage of something huge, half sunk in the sand: a spine of vertebrae and pairs of tapering ribs, the ones at the
// ends shorter, a few broken off. Size is the height of the arch in metres.
export function ribcage(size:number,r:Rnd){
 const parts:T.BufferGeometry[]=[],n=6,L=size*2.4,H=size*.95;
 for(let i=0;i<n;i++){const t=i/(n-1),z=-L/2+t*L,k=1-.38*Math.pow(Math.abs(2*t-1),2),W=size*.95*k,h=H*(.85+.15*k);
  for(const side of[-1,1]){if(r()<.12)continue;const broken=r()<.18?.55+r()*.2:1,lean=(r()-.5)*.12*size;
   const pts=[new T.Vector3(0,h,z),new T.Vector3(side*W*.62,h*.98,z+lean*.3),new T.Vector3(side*W*.98,h*.62,z+lean*.7),new T.Vector3(side*W*1.02,h*.18,z+lean),new T.Vector3(side*W*.9,-.25,z+lean)];
   const keep=Math.max(2,Math.round(pts.length*broken));bone(pts.slice(0,keep),size*.075,size*(broken<1?.045:.028),parts);}}
 // spine: one bone along the top of the arch, sinking into the sand at both ends, with a small knob over each rib
 const sp:T.Vector3[]=[];for(let i=0;i<=8;i++){const t=i/8;sp.push(new T.Vector3(0,H*(1.02-.62*Math.pow(Math.abs(2*t-1),2.2))-(t===0||t===1?.3:0),-L*.62+t*L*1.24));}
 bone(sp,size*.1,size*.06,parts);
 for(let i=0;i<n;i++){const t=i/(n-1),z=-L/2+t*L,y=H*(1.02-.62*Math.pow(Math.abs(2*(z/(L*1.24)+.5)-1),2.2)),v=new T.DodecahedronGeometry(size*.075,0);v.deleteAttribute('uv');v.scale(.8,1.2,.9).translate(0,y+size*.08,z);parts.push(v);}
 const g=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p))!;g.computeVertexNormals();
 // ivory above, stained sandy where it meets the ground
 const p=g.attributes.position as T.BufferAttribute,col=new Float32Array(p.count*3),c=new T.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i),t=Math.min(1,Math.max(0,(y+.1)/(size*.55)));c.copy(SANDY).lerp(IVORY,Math.pow(t,.7));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 g.setAttribute('color',new T.BufferAttribute(col,3));return g;
}
