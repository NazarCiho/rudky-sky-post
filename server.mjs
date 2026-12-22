import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const DOCS=fileURLToPath(new URL('./docs/',import.meta.url));
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS=['#e39667','#76c5c0','#a49ad7','#f0c864','#a9be72','#ea99ab','#7dabe6','#d1ad86'];
const STAMPS=[[9,-8],[-139,125],[333,-239],[65,867]];
const MAX_PLAYERS=8,MAX_ROOMS=120,MAX_SOCKETS=512,GRACE=90000,EMPTY=600000;
const pos=n=>({x:-222+Math.floor((n+1)/2)*(n%2?9:-9),y:81,z:232-(n?7:0),yaw:.77,bank:0,pitch:0});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), q=n=>Math.round(n*100)/100;
function publicPilot(p){return {id:p.id,n:p.n,c:p.c,s:p.s};}
function send(ws,packet){if(ws?.readyState===WebSocket.OPEN){if(ws.bufferedAmount>65536)return ws.close(1013,'slow');ws.send(JSON.stringify(packet));}}
function nickname(v){if(typeof v!=='string')return '';const n=v.normalize('NFC').replace(/[^\p{L}\p{N} ._’'\-]/gu,'').trim().replace(/\s+/g,' ');return [...n].slice(0,18).join('');}
export function createFlightServer({origins=(process.env.ALLOWED_ORIGINS||'https://nazarciho.github.io').split(',').map(s=>s.trim()).filter(Boolean)}={}){
 const rooms=new Map(), wss=new WebSocketServer({noServer:true,maxPayload:768,perMessageDeflate:false});
 const server=http.createServer((req,res)=>{
  let url;try{url=new URL(req.url||'/','http://local');}catch{res.writeHead(400);return res.end();}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
  if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});return res.end(req.method==='HEAD'?undefined:'{"ok":true,"app":"rudky-sky-post","protocol":1}');}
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
  let r={code,people:new Map(),stamps:[],emptySince:0};rooms.set(code,r);return r;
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
    send(ws,{t:'welcome',v:1,room:room.code,id:person.id,key:person.key,players:roster(room),stamps:room.stamps});cast(room,{t:'crew',players:roster(room)},ws);return;
   }
   if(person.ws!==ws)return;
   if(m.t==='leave'){voluntary=true;ws.close(1000,'left');return;}
   if(m.t==='reset'){if(now-(person.reset||0)<1200)return;person.reset=now;person.s=pos(person.slot);person.last=now;person.budget=8;person.vert=12;send(ws,{t:'correct',s:person.s});return;}
   if(m.t!=='move')return;
   const a=m.s;if(!a||!['x','y','z','yaw','bank','pitch'].every(k=>typeof a[k]==='number'&&Number.isFinite(a[k])))return;
   const dt=clamp((now-person.last)/1000,0,1.5);person.last=now;person.budget=Math.min(105,person.budget+64*dt);person.vert=Math.min(110,person.vert+90*dt);
   if(Math.abs(a.x)>1313.2||Math.abs(a.z)>1136.2||a.y<5.9||a.y>370.1){send(ws,{t:'correct',s:person.s});return;}
   const d=Math.hypot(a.x-person.s.x,a.z-person.s.z),v=Math.abs(a.y-person.s.y);
   if(d>person.budget+.18||v>person.vert+.18){if(++miss<=2||miss%8===0)send(ws,{t:'correct',s:person.s});return;}
   miss=0;person.budget=Math.max(0,person.budget-d);person.vert=Math.max(0,person.vert-v);
   person.s={x:q(a.x),y:q(a.y),z:q(a.z),yaw:q(((a.yaw%(2*Math.PI))+2*Math.PI)%(2*Math.PI)),bank:q(clamp(a.bank,-.75,.75)),pitch:q(clamp(a.pitch,-.32,.32))};
   if(a.y>=20&&a.y<=110){STAMPS.forEach(([x,z],i)=>{if(Math.hypot(x-a.x,z-a.z)<30&&!room.stamps.includes(i)){room.stamps.push(i);cast(room,{t:'stamp',i,by:person.id,stamps:room.stamps});}});}
  });
  ws.on('close',()=>{clearTimeout(helloTimer);if(person&&person.ws===ws){
   person.ws=null;person.off=Date.now();if(voluntary)room.people.delete(person.id);const members=roster(room);
   if(!members.length)room.emptySince=Date.now();cast(room,{t:'crew',players:members});
  }});
 });
 const frames=setInterval(()=>{for(const r of rooms.values()){const p=[...r.people.values()].filter(p=>p.ws);if(p.length<2)continue;const packet=JSON.stringify({t:'frame',p:p.map(x=>[x.id,x.s.x,x.s.y,x.s.z,x.s.yaw,x.s.bank,x.s.pitch])});for(const i of p)if(i.ws.readyState===WebSocket.OPEN&&i.ws.bufferedAmount<65536)i.ws.send(packet);}},100);frames.unref();
 const sweep=setInterval(()=>{const now=Date.now();for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping();}}for(const [code,r] of rooms){prune(r,now);if(r.emptySince&&now-r.emptySince>EMPTY)rooms.delete(code);}},25000);sweep.unref();
 return {server, close:async()=>{clearInterval(frames);clearInterval(sweep);for(const ws of wss.clients)ws.terminate();wss.close();if(server.listening)await new Promise(r=>server.close(r));}};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const app=createFlightServer();app.server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Rudky Sky Post online'));
 const stop=()=>app.close().then(()=>process.exit(0));process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
