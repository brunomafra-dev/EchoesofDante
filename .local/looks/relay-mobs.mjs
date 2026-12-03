import {WebSocket} from 'ws';
// rules of the room service for shared creatures, with bare clients. Usage: node relay-mobs.mjs ws://localhost:5211/coop3d
const U=process.argv[2],o={origin:'https://echosofdante.vercel.app'},prof={name:'QA',cls:'warrior',look:{},armour:{},level:1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const ok=(l,c,x='')=>{if(!c)bad++;console.log(c?'ok   ':'FALHA',l,x);};
async function client(code,v=2){const ws=new WebSocket(U,o),c={ws,got:[],keepers:{},b:'',live:true};
 ws.on('message',d=>{const m=JSON.parse(d);c.got.push(m);if(m.type==='room'){c.id=m.id;c.code=m.code;Object.assign(c.keepers,m.keepers);}if(m.type==='keeper')c.keepers[m.b]=m.id;});
 await new Promise(r=>ws.on('open',r));ws.send(JSON.stringify(code?{type:'join',code,profile:prof,...(v>1?{v}:{})}:{type:'host',profile:prof,...(v>1?{v}:{})}));
 c.timer=setInterval(()=>{if(c.b&&c.live)ws.send(JSON.stringify({type:'state',s:{x:0,z:0,h:0,a:'I',b:c.b,hp:1,t:0}}));},100);
 c.send=m=>ws.send(JSON.stringify(m));c.count=t=>c.got.filter(m=>m.type===t).length;c.close=()=>{clearInterval(c.timer);ws.close();};await wait(300);return c;}
const mobs={type:'mobs',m:{l:[[1,2,3,0,1,50,0]],d:[[1,'crawler',0,2,3]],e:[{k:'die',i:9}]}};
const old=await client(null,1);old.b='dunes';await wait(400);
ok('jogo antigo (sem a novidade) nunca vira dono',!old.keepers.dunes);
const A=await client(old.code),B=await client(old.code),C=await client(old.code);
A.b='dunes';await wait(400);B.b='dunes';await wait(300);C.b='frost';await wait(400);
ok('dono das dunas é quem chegou primeiro',A.keepers.dunes===A.id&&B.keepers.dunes===A.id);ok('cada região tem o seu dono',B.keepers.frost===C.id);
A.send(mobs);await wait(300);ok('criaturas chegam a quem está na região',B.count('mobs')===1);ok('e não a quem está em outra',C.count('mobs')===0);
B.send(mobs);await wait(300);ok('quem não é dono não consegue mandar criaturas',A.count('mobs')===0);
B.send({type:'ask',a:[{k:'hit',i:1,d:99999,x:0,z:0},{k:'nada'},{k:'hit',i:'x',d:NaN}]});await wait(300);
const ask=A.got.find(m=>m.type==='ask');ok('acerto chega só ao dono, limitado e limpo',!!ask&&ask.a.length===2&&ask.a[0].d===600&&ask.a[1].d===0&&C.count('ask')===0,JSON.stringify(ask?.a));
A.send({type:'away'});A.live=false;await wait(400);ok('aba escondida passa as criaturas na hora',B.keepers.dunes===B.id);
A.live=true;await wait(600);ok('ao voltar, não toma de volta',B.keepers.dunes===B.id&&A.keepers.dunes===B.id);
B.close();await wait(500);ok('dono fecha o jogo: o outro assume',A.keepers.dunes===A.id);
if(process.argv[3]==='stale'){const D=await client(old.code).catch(()=>null);if(D){D.b='dunes';await wait(500);A.live=false;const t=Date.now();while(D.keepers.dunes!==D.id&&Date.now()-t<9000)await wait(100);ok('dono travado perde a região em ~5 s',D.keepers.dunes===D.id,`${Date.now()-t} ms`);D.close();}}
for(const c of [old,A,C])c.close();console.log('FIM · falhas',bad);setTimeout(()=>process.exit(0),300);
