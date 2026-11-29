import {coopEndpoint} from '../network/CoopEndpoint';
import type {Look} from './character';
import type {Armour} from './outfit';
import type {BiomeId} from './biomes';

// Client of the 3D rooms (server/relay3d.mjs). The same address as the 2D rooms, on the path /coop3d. Each player
// sends who they are (profile) once and where they are (state) a few times a second; the others are drawn by this
// game with its own characters, armour and animations.
export interface Profile{name:string;cls:string;look:Look;armour:Armour;pet?:string;level:number}
// the tamer's beast walks beside its owner on the other screens: place, facing, height (leap) and motion
export interface PetState{x:number;z:number;h:number;y:number;a:string}
export interface State{x:number;z:number;h:number;a:string;b:BiomeId;hp:number;t:number;p?:PetState}
// what the others see of a fight: a projectile (shot: kind w, speed v, life l, height y), a melee swing (slash, r=1 flips),
// the hunter's beam, the astral field (element w, after l seconds), the warrior's whirl (radius r, l seconds), a lunge
// (dash) and the beast's leap landing or ground slam (pet, w=land|slam)
export type EventKind='attack'|'skill'|'dash'|'down'|'up'|'emote'|'shot'|'slash'|'beam'|'field'|'twist'|'pet';
export interface NetEvent{k:EventKind;x:number;z:number;h:number;y?:number;w?:string;r?:number;v?:number;l?:number}
// shared creatures. The room service names one keeper per region (who has been there longest); that game runs the
// creatures and sends Mobs: l = moments [id,x,z,heading,state,life,flags], d = who they are [id,kind,habitat,homeX,homeZ]
// (with d the list is complete), e = attacks being prepared and deaths. The others send Ask to the keeper.
export type MobRow=number[];export type MobDef=[number,string,number,number,number];
export interface MobEvent{k:'wind'|'die';i:number;m?:number;x?:number;z?:number;h?:number;g?:number;t?:number[]}
export interface Mobs{l:MobRow[];d?:MobDef[];e?:MobEvent[]}
export interface Ask{k:'hit'|'boss'|'spawn';i?:number;d?:number;x:number;z:number;p?:number;q?:number;s?:number;w?:string}
type Msg={type:'keeper';b:BiomeId;id:string}|{type:'mobs';id:string;m:Mobs}|{type:'ask';id:string;a:Ask[]}|{type:'room';code:string;id:string;members:{id:string;profile:Profile}[];keepers?:Record<string,string>}|{type:'joined'|'profile';id:string;profile:Profile}|{type:'left';id:string}
 |{type:'state';id:string;s:State}|{type:'event';id:string;e:NetEvent}|{type:'error';message:string};
export interface NetHandlers{room(code:string,members:{id:string;profile:Profile}[]):void;joined(id:string,p:Profile):void;profile(id:string,p:Profile):void;left(id:string):void;state(id:string,s:State):void;event(id:string,e:NetEvent):void;error(text:string):void;closed():void;slow?():void;keeper(b:BiomeId,id:string):void;mobs(id:string,m:Mobs):void;ask(id:string,a:Ask[]):void}

async function roomsUrl(){
 const q=new URLSearchParams(location.search).get('relay');
 const base=q??await coopEndpoint();
 const u=new URL(base,location.href);if(u.protocol==='http:')u.protocol='ws:';if(u.protocol==='https:')u.protocol='wss:';
 u.pathname=u.pathname.replace(/\/?(coop)?\/?$/,'')+'/coop3d';return u.href;
}
export class Net{
 ws:WebSocket|null=null;code='';id='';private lastSend=0;
 constructor(private h:NetHandlers){}
 get on(){return this.ws?.readyState===WebSocket.OPEN&&!!this.code;}
 async connect(kind:'host'|'join',profile:Profile,code=''){
  this.close();
  let url:string;try{url=await roomsUrl();}catch(e){console.warn('coop3d endpoint',e);this.h.error('O serviço de salas não respondeu. Tente de novo em instantes.');return;}
  const ws=new WebSocket(url);this.ws=ws;
  // the free room service sleeps when idle and takes up to a minute to wake
  const slow=setTimeout(()=>{if(ws.readyState===WebSocket.CONNECTING)this.h.slow?.();},4000);
  const timer=setTimeout(()=>{if(ws.readyState!==WebSocket.OPEN){ws.close();this.h.error('Não foi possível conectar ao servidor de salas do 3D.');}},75000);
  ws.onopen=()=>{clearTimeout(timer);clearTimeout(slow);ws.send(JSON.stringify(kind==='host'?{type:'host',profile,v:2}:{type:'join',code,profile,v:2}));};
  ws.onmessage=e=>{let m:Msg;try{m=JSON.parse(String(e.data));}catch{return;}
   if(m.type==='room'){this.code=m.code;this.id=m.id;this.h.room(m.code,m.members.filter(x=>x.id!==m.id));for(const [b,id] of Object.entries(m.keepers??{}))this.h.keeper(b as BiomeId,id);}
   else if(m.type==='keeper')this.h.keeper(m.b,m.id);else if(m.type==='mobs')this.h.mobs(m.id,m.m);else if(m.type==='ask')this.h.ask(m.id,m.a);
   else if(m.type==='joined')this.h.joined(m.id,m.profile);else if(m.type==='profile')this.h.profile(m.id,m.profile);
   else if(m.type==='left')this.h.left(m.id);else if(m.type==='state')this.h.state(m.id,m.s);
   else if(m.type==='event')this.h.event(m.id,m.e);else if(m.type==='error')this.h.error(m.message);};
  ws.onclose=()=>{clearTimeout(timer);clearTimeout(slow);if(this.ws===ws){const was=!!this.code;this.ws=null;this.code='';if(was)this.h.closed();}};
 }
 /** about ten times a second (real time) is enough: the other screens smooth the movement between two moments */
 state(s:Omit<State,'t'>,now:number){if(!this.on||now-this.lastSend<.1)return;this.lastSend=now;this.ws!.send(JSON.stringify({type:'state',s:{...s,t:Date.now()}}));}
 profile(p:Profile){if(this.on)this.ws!.send(JSON.stringify({type:'profile',profile:p}));}
 /** this game is about to sleep (hidden tab): the creatures it keeps pass to another player at once */
 away(){if(this.on)this.ws!.send(JSON.stringify({type:'away'}));}
 mobs(m:Mobs){if(this.on)this.ws!.send(JSON.stringify({type:'mobs',m}));}
 ask(a:Ask[]){if(this.on)this.ws!.send(JSON.stringify({type:'ask',a}));}
 event(e:NetEvent){if(this.on)this.ws!.send(JSON.stringify({type:'event',e}));}
 close(){const ws=this.ws;this.ws=null;this.code='';if(ws){try{ws.send(JSON.stringify({type:'leave'}));}catch{/* closing */}ws.close();}}
}
