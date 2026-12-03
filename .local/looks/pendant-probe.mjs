import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.addInitScript(()=>{localStorage.setItem('dante3d.help','1')});
await p.goto('http://localhost:5199/3d.html?auto=1&cls=warrior&nome=P',{waitUntil:'domcontentloaded',timeout:240000});
await p.waitForFunction(()=>window.__d3&&!document.getElementById('loading'),null,{timeout:240000});await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const g=__d3.gear();g.take('glacier-focus');g.equip(g.bag[0].uid);__d3.refreshGear();__d3.advance(.05);
 const h=__d3.hero,m=h.model;m.updateMatrixWorld(true);const res=[];const V=(o)=>{const v=o.getWorldPosition(new o.position.constructor());return[v.x.toFixed(3),v.y.toFixed(3),v.z.toFixed(3)].join(',')};
 m.traverse(o=>{if(o.isMesh&&o.geometry.type==='OctahedronGeometry')res.push('gem '+V(o)+' vis '+o.visible);});
 const c=m.getObjectByName('spine_03');res.push('chest '+V(c));res.push('rot '+m.rotation.y.toFixed(2)+' heading');
 // farthest plate vertex in front
 let maxF=-9;m.traverse(o=>{if(o.isMesh&&o.parent===c&&o.geometry.attributes.position){const pa=o.geometry.attributes.position;const v=new o.position.constructor();for(let i=0;i<pa.count;i+=7){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);maxF=Math.max(maxF,-v.z);}}});res.push('plate front (-z) '+maxF.toFixed(3));
 return res.join('\n');}));
await b.close();
