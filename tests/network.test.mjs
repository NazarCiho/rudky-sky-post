import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import WebSocket from 'ws';
import {createFlightServer} from '../server.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function fixture(t){const app=createFlightServer();app.server.listen(0,'127.0.0.1');await once(app.server,'listening');t.after(()=>app.close());const addr='127.0.0.1:'+app.server.address().port;
 async function pilot(n,mode='create',room='',key=''){const ws=new WebSocket('ws://'+addr+'/flight',{origin:'http://'+addr});const seen=[];ws.on('message',data=>seen.push(JSON.parse(data)));
  async function next(pred,timeout=3500){const end=Date.now()+timeout;do{const i=seen.findIndex(pred);if(i>=0)return seen.splice(i,1)[0];await delay(12);}while(Date.now()<end);throw Error('Expected message was not received');}
  await once(ws,'open');ws.send(JSON.stringify({t:'hello',v:1,n,mode,room,key}));let first=await next(m=>m.t==='welcome'||m.t==='error');return {ws,first,seen,next,send:m=>ws.send(JSON.stringify(m))};}
 return {pilot,addr};}
test('page and versioned health are available on the same Node service',async t=>{const {addr}=await fixture(t);const hp=await fetch('http://'+addr+'/health');assert.equal(hp.status,200);assert.equal((await hp.json()).protocol,1);const html=await (await fetch('http://'+addr+'/')).text();assert.match(html,/Летіти з друзями/);for(const name of ['config.js','crew.js','game.js','plane.svg','three.min.js','crew.css'])assert.equal((await fetch('http://'+addr+'/'+name,{method:'HEAD'})).status,200);});
test('two independent pilots meet, exchange flight state, isolate another room, leave, and resume',async t=>{
 const {pilot}=await fixture(t);const a=await pilot('Сапсан');assert.equal(a.first.t,'welcome');const {room,id,key}=a.first;
 const other=await pilot('Інша');assert.notEqual(other.first.room,room);
 const b=await pilot('Яструб','join',room);assert.equal(b.first.players.length,2);assert.equal(b.first.players[0].id,id);const c=await a.next(x=>x.t==='crew');assert.equal(c.players.length,2);
 const s={...a.first.players[0].s};s.x+=4;a.send({t:'move',s});const f=await b.next(x=>x.t==='frame'&&x.p.some(p=>p[0]===id&&p[1]===s.x));assert.equal(f.p.length,2);
 assert.equal(other.seen.some(x=>x.t==='crew'||x.t==='frame'),false);
 a.ws.terminate();await b.next(x=>x.t==='crew'&&x.players.length===1);const again=await pilot('Сапсан','join',room,key);
 assert.equal(again.first.id,id);assert.equal(again.first.players.find(p=>p.id===id).s.x,s.x);
 again.send({t:'reset'});const correct=await again.next(x=>x.t==='correct');assert.equal(correct.s.x,-222);
 again.send({t:'leave'});const left=await b.next(x=>x.t==='crew'&&x.players.length===1);assert.equal(left.players[0].id,b.first.id);
 const gone=await pilot('Ніхто','join','ZZZ999');assert.equal(gone.first.code,'missing');
});
test('server awards a shared stamp only on an actual flight; crew and reconnect receive the same collection',async t=>{
 const {pilot}=await fixture(t);const a=await pilot('Орел');const b=await pilot('Крук','join',a.first.room);
 let p={...a.first.players[0].s};for(let i=0;i<40;i++){const dx=-139-p.x,dz=125-p.z,d=Math.hypot(dx,dz);if(d<27)break;const step=Math.min(5,d);p.x+=dx/d*step;p.z+=dz/d*step;a.send({t:'move',s:{...p}});await delay(90);}
 const award=await b.next(x=>x.t==='stamp');assert.equal(award.i,1);assert.equal(award.by,a.first.id);assert.deepEqual(award.stamps,[1]);
 const extra=await pilot('Ластівка','join',a.first.room);assert.deepEqual(extra.first.stamps,[1]);
});
