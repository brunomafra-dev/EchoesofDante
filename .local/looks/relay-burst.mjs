import {WebSocket} from 'ws';
const U=process.argv[2],o={origin:'https://echosofdante.vercel.app'},prof=c=>({name:'QA',cls:c,look:{},armour:{},level:1});
const a=new WebSocket(U,o);let got=[];
a.on('open',()=>a.send(JSON.stringify({type:'host',profile:prof('astral')})));
a.on('message',d=>{const m=JSON.parse(d);if(m.type!=='room')return;
 const b=new WebSocket(U,o);b.on('open',()=>b.send(JSON.stringify({type:'join',code:m.code,profile:prof('warrior')})));
 b.on('message',async d=>{const x=JSON.parse(d);if(x.type==='event')got.push(x.e.h);if(x.type!=='room')return;
  for(const n of [10,30,60]){await new Promise(r=>setTimeout(r,1500));
   for(let i=0;i<n;i++)a.send(JSON.stringify({type:'state',s:{x:0,z:0,h:0,a:'Idle_Loop',b:'camp',hp:1,t:0}}));
   a.send(JSON.stringify({type:'event',e:{k:'field',x:0,z:0,h:n,w:'fire'}}));
   await new Promise(r=>setTimeout(r,1500));console.log(`rajada de ${n} + evento:`,got.includes(n)?'evento chegou':'evento DESCARTADO');}
  a.close();b.close();});});
setTimeout(()=>process.exit(0),40000).unref();
