import http from 'node:http';
import {makeArcade} from './arcade-server.mjs';
import {gunzipSync} from 'node:zlib';
import './docs/atlas-index.js';import './docs/post-shared.js';
import { createReadStream, statSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const DOCS=fileURLToPath(new URL('./docs/',import.meta.url));
// The old seven pose fields remain in order. The optional eighth value is a civilian rig.
const modes=new Set(['paper','sail','post','walk','comet']);
const geo=JSON.parse(readFileSync(path.join(DOCS,'geodata.json'),'utf8')),footprints=new Map();
for(const b of geo.b){const rings=b[3],r=rings[0],xs=r.filter((_,i)=>i%2===0),zs=r.filter((_,i)=>i%2===1);for(let x=Math.floor(Math.min(...xs)/55);x<=Math.floor(Math.max(...xs)/55);x++)for(let z=Math.floor(Math.min(...zs)/55);z<=Math.floor(Math.max(...zs)/55);z++){const k=x+','+z;if(!footprints.has(k))footprints.set(k,[]);footprints.get(k).push(rings);}}
function inside(x,z,r){let hit=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const a=r[j],b=r[j+1],c=r[i],d=r[i+1];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;}
function inBuilding(x,z){for(const rings of(footprints.get(Math.floor(x/55)+','+Math.floor(z/55))||[]))if(inside(x,z,rings[0])&&!rings.slice(1).some(r=>inside(x,z,r)))return true;return false;}
const packCache=new Map(),A=PostAtlas,C=A.c;
function regionBucket(k){if(packCache.has(k)){const a=packCache.get(k);return a;}if(!A.packs[k])return null;let pak;try{pak=JSON.parse(gunzipSync(readFileSync(path.join(DOCS,'atlas',k+'.gz'))));}catch{return null;}const sh=new Map();for(const [key,cell] of Object.entries(pak)){const [i,j]=key.split(',').map(Number),ox=i*C,oz=j*C;for(const item of cell.b){const r=item[2];let x0=1e8,z0=1e8,x1=-1e8,z1=-1e8;for(let n=0;n<r.length;n+=2){x0=Math.min(x0,r[n]);x1=Math.max(x1,r[n]);z0=Math.min(z0,r[n+1]);z1=Math.max(z1,r[n+1]);}const rec={ox,oz,r,holes:item[3]||[],x0:x0+ox,x1:x1+ox,z0:z0+oz,z1:z1+oz};for(let a=Math.floor(rec.x0/64);a<=Math.floor(rec.x1/64);a++)for(let b=Math.floor(rec.z0/64);b<=Math.floor(rec.z1/64);b++){let g=a+','+b;if(!sh.has(g))sh.set(g,[]);sh.get(g).push(rec);}}}packCache.set(k,sh);if(packCache.size>9)packCache.delete(packCache.keys().next().value);return sh;}
function regionalInside(x,z){const s=Math.floor(x/64)+','+Math.floor(z/64),width=C*A.k;for(let i=Math.floor((x-190)/width);i<=Math.floor((x+190)/width);i++)for(let j=Math.floor((z-190)/width);j<=Math.floor((z+190)/width);j++){const row=regionBucket(i+'_'+j)?.get(s);if(!row)continue;for(const r of row)if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1&&inside(x-r.ox,z-r.oz,r.r)&&!r.holes.some(h=>inside(x-r.ox,z-r.oz,h)))return true;}return false;}
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS=['#e39667','#76c5c0','#a49ad7','#f0c864','#a9be72','#ea99ab','#7dabe6','#d1ad86'];
const STAMPS=[[9,-8],[-139,125],[333,-239],[65,867]];
const MAX_PLAYERS=8,MAX_ROOMS=120,MAX_SOCKETS=512,GRACE=90000,EMPTY=600000;
const pos=n=>({rig:'paper',x:-222+Math.floor((n+1)/2)*(n%2?9:-9),y:81,z:232-(n?7:0),yaw:.77,bank:0,pitch:0});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.gz':'application/octet-stream','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), q=n=>Math.round(n*100)/100;
function publicPilot(p){return {id:p.id,n:p.n,c:p.c,s:p.s};}
function send(ws,packet){if(ws?.readyState===WebSocket.OPEN){if(ws.bufferedAmount>65536)return ws.close(1013,'slow');ws.send(JSON.stringify(packet));}}
function nickname(v){if(typeof v!=='string')return '';const n=v.normalize('NFC').replace(/[^\p{L}\p{N} ._’'\-]/gu,'').trim().replace(/\s+/g,' ');return [...n].slice(0,18).join('');}
export function createFlightServer({origins=(process.env.ALLOWED_ORIGINS||'https://nazarciho.github.io').split(',').map(s=>s.trim()).filter(Boolean)}={}){
 const arcade=makeArcade(send),rooms=new Map(), wss=new WebSocketServer({noServer:true,maxPayload:768,perMessageDeflate:false});
 const server=http.createServer((req,res)=>{
  let url;try{url=new URL(req.url||'/','http://local');}catch{res.writeHead(400);return res.end();}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
  if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});return res.end(req.method==='HEAD'?undefined:'{"ok":true,"app":"rudky-sky-post","protocol":1,"city":"4","arcade":1}');}
  const wanted=url.pathname==='/'?'/index.html':url.pathname;
  if(!/^\/[a-zA-Z0-9_/.-]+$/.test(wanted)||wanted.split('/').some(s=>s.startsWith('.')||s==='..')){res.writeHead(404);return res.end();}
  const file=path.join(DOCS,wanted);let st;try{st=statSync(file);}catch{}
  if(!st?.isFile()){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':st.size,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'no-cache'});
  if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 });
 server.on('upgrade',(req,sock,head)=>{
  const origin=req.headers.origin; let pass=origins.includes(origin);
  try{const u=new URL(origin);if((u.protocol==='https:'||u.protocol==='http:')&&u.host===req.headers.host)pass=true;}catch{}
  if(req.url!=='/flight'||!pass||wss.clients.size>=MAX_SOCKETS){sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
  wss.handleUpgrade(req,sock,head,ws=>wss.emit('connection',ws));
 });
 function roomNew(){let code;do{code=Array.from({length:6},()=>ABC[randomInt(ABC.length)]).join('');}while(rooms.has(code));
  let r={code,people:new Map(),stamps:[],emptySince:0,partyScore:0,recent:new Map()};rooms.set(code,r);return r;
 }
 function roster(r){return [...r.people.values()].filter(p=>p.ws).map(publicPilot);}
 function cast(r,msg,except){for(const p of r.people.values())if(p.ws!==except)send(p.ws,msg);}
 function prune(r,now){for(const [id,p] of r.people)if(!p.ws&&now-p.off>GRACE)r.people.delete(id);}
 wss.on('connection',ws=>{
  ws.alive=true;let person=null,room=null,quota=36,lastQuota=Date.now(),miss=0,voluntary=false;
  const helloTimer=setTimeout(()=>{if(!person)ws.close(1008,'hello timeout');},12000);helloTimer.unref();
  const refuse=(code)=>{send(ws,{t:'error',code});ws.close(1008,code);};
  ws.on('pong',()=>{ws.alive=true;});
  ws.on('error',()=>{});
  ws.on('message',(raw,binary)=>{
   let now=Date.now();quota=Math.min(36,quota+(now-lastQuota)*.025);lastQuota=now;if(--quota<0)return ws.close(1008,'rate');
   let m;try{if(binary)return ws.close(1003,'text');m=JSON.parse(raw.toString());}catch{return ws.close(1007,'json');}
   if(!m||typeof m!=='object'||Array.isArray(m))return ws.close(1008,'shape');
   if(!person){
    if(m.t!=='hello'||m.v!==1||!['create','join'].includes(m.mode))return refuse('version');
    if(!nickname(m.n))return refuse('name');
    if(m.mode==='create'){if(rooms.size>=MAX_ROOMS)return refuse('busy');room=roomNew();}
    else{if(typeof m.room!=='string'||!/^[A-Z2-9]{6}$/.test(m.room)||!rooms.has(m.room))return refuse('missing');room=rooms.get(m.room);}
    prune(room,now);
    if(typeof m.key==='string'&&/^[0-9a-f]{32}$/.test(m.key))person=[...room.people.values()].find(p=>p.key===m.key);
    if(person?.ws){const old=person.ws;person.ws=null;old.close(1000,'replaced');}
    if(!person){
     if(room.people.size>=MAX_PLAYERS)return refuse('full');
     const used=new Set([...room.people.values()].map(p=>p.slot));const slot=COLORS.findIndex((_,i)=>!used.has(i));
     person={id:randomUUID(),key:randomBytes(16).toString('hex'),slot,n:nickname(m.n),c:COLORS[slot],s:pos(slot),stampTime:now,ws:null,off:0};
     room.people.set(person.id,person);
    }
    person.ws=ws;person.last=now;person.budget=10;person.vert=12;person.off=0;room.emptySince=0;clearTimeout(helloTimer);
    send(ws,{t:'welcome',v:1,features:['rig','agl','station','festival','arcade'],partyScore:room.partyScore,clock:now,room:room.code,id:person.id,key:person.key,players:roster(room),stamps:room.stamps});cast(room,{t:'crew',players:roster(room)},ws);return;
   }
   if(person.ws!==ws)return;
   if(m.t==='leave'){voluntary=true;ws.close(1000,'left');return;}
   if(m.t==='arcade'){arcade.handle(room,person,m,now);return;}
   if(m.t==='reset'){ if(now-(person.reset||0)<1200)return;person.reset=now;person.s=pos(person.slot);person.last=now;person.budget=8;person.vert=12;send(ws,{t:'correct',s:person.s});return;}
   if(m.t==='station'){const s=PostShared.stops[m.i];if(!Number.isInteger(m.i)||!s||now-(person.stationAt||0)<2400)return;person.stationAt=now;const st=PostShared.base(m.i);let x=st.x,z=st.z,ok=false;for(const [a,b] of [[0,0],[2,0],[-2,0],[0,2],[0,-2],[4,0],[0,4],[5,5],[-5,-5],[8,0]])if(!inBuilding(x+a,z+b)&&!regionalInside(x+a,z+b)){x+=a;z+=b;ok=true;break;}person.s={rig:ok?'walk':'paper',x,z,y:ok?1.72:81,yaw:st.yaw,bank:0,pitch:0};person.last=now;person.budget=7;person.vert=15;send(ws,{t:'station',i:m.i,s:person.s});return;}
   if(m.t==='confetti'){const actor=PostShared.actor(m.i,now/1000);if(!actor||person.s.rig!=='walk'||Math.hypot(person.s.x-actor.x,person.s.z-actor.z)>15||now-(person.partyAt||0)<800||now-(room.recent.get(m.i)||0)<1300)return;person.partyAt=now;room.recent.set(m.i,now);room.partyScore=Math.min(999999,room.partyScore+1);cast(room,{t:'confetti',i:m.i,score:room.partyScore});return;}
   if(m.t!=='move')return;
   const a=m.s;if(!a||!['x','y','z','yaw','bank','pitch'].every(k=>typeof a[k]==='number'&&Number.isFinite(a[k])))return;
   const rig=modes.has(a.rig)?a.rig:'paper',old=person.s.rig||'paper',walk=rig==='walk',changed=rig!==old,dt=clamp((now-person.last)/1000,0,1.5);person.last=now;
   const maxRate=walk?7.6:rig==='comet'?455:rig==='post'?75:rig==='sail'?63:64,capacity=walk?12:rig==='comet'?670:112;person.budget=Math.min(capacity,person.budget+maxRate*dt);person.vert=Math.min(110,person.vert+95*dt);
   const d=Math.hypot(a.x-person.s.x,a.z-person.s.z),vertical=Math.abs(a.y-person.s.y);
   const transition=changed&&(now-(person.modeAt||0)>280)&&d<10.5;
   let ok=a.x>=A.extent[0]+18&&a.x<=A.extent[2]-18&&a.z>=A.extent[1]+18&&a.z<=A.extent[3]-18&&(walk?(Math.abs(a.y-1.72)<.25&&!inBuilding(a.x,a.z)&&!regionalInside(a.x,a.z)):(a.y>=5.9&&a.y<=370.2));
   if(changed&&!transition)ok=false;
   const stepAllowed=walk&&old!=='walk'&&transition?Math.max(person.budget,10):person.budget;
   if(d>stepAllowed+.20||vertical>person.vert+.2&&!(transition&&(walk||old==='walk')))ok=false;
   if(!ok){if(++miss<=2||miss%8===0)send(ws,{t:'correct',s:person.s});return;}
   miss=0;if(changed)person.modeAt=now;person.budget=Math.max(0,person.budget-d);person.vert=Math.max(0,person.vert-vertical);
   person.s={rig,x:q(a.x),y:walk?1.72:q(a.y),z:q(a.z),yaw:q(((a.yaw%(2*Math.PI))+2*Math.PI)%(2*Math.PI)),bank:walk?0:q(clamp(a.bank,-.75,.75)),pitch:walk?0:q(clamp(a.pitch,-.32,.32))};
   if(walk||a.y>=20&&a.y<=110){STAMPS.forEach(([x,z],i)=>{if(Math.hypot(x-a.x,z-a.z)<30&&!room.stamps.includes(i)){room.stamps.push(i);cast(room,{t:'stamp',i,by:person.id,stamps:room.stamps});}});}
  });
  ws.on('close',()=>{clearTimeout(helloTimer);if(person&&person.ws===ws){
   person.ws=null;person.off=Date.now();arcade.leave(room,person,person.off);if(voluntary)room.people.delete(person.id);const members=roster(room);
   if(!members.length)room.emptySince=Date.now();cast(room,{t:'crew',players:members});
  }});
 });
 const frames=setInterval(()=>{for(const r of rooms.values()){const p=[...r.people.values()].filter(p=>p.ws);if(p.length<2)continue;const packet=JSON.stringify({t:'frame',p:p.map(x=>[x.id,x.s.x,x.s.y,x.s.z,x.s.yaw,x.s.bank,x.s.pitch,x.s.rig])});for(const i of p)if(i.ws.readyState===WebSocket.OPEN&&i.ws.bufferedAmount<65536)i.ws.send(packet);}},100);frames.unref();
 const sweep=setInterval(()=>{const now=Date.now();for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping();}}for(const [code,r] of rooms){prune(r,now);if(r.emptySince&&now-r.emptySince>EMPTY)rooms.delete(code);}},25000);sweep.unref();
 return {server, close:async()=>{clearInterval(frames);clearInterval(sweep);for(const ws of wss.clients)ws.terminate();wss.close();if(server.listening)await new Promise(r=>server.close(r));}};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const app=createFlightServer();app.server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Rudky Sky Post online'));
 const stop=()=>app.close().then(()=>process.exit(0));process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
