/* Transient, cooperating players in one fictional cabinet; independent of geographic poses and city NPCs. */
import './docs/arcade-rules.js';
import {randomInt} from 'node:crypto';
const R=globalThis.NeonRules;
export function makeArcade(send){
 const peers=r=>[...r.people.values()].filter(p=>p.ws&&p.arc?.active&&p.arcRound===r.arc?.start);
 function publish(r,now,fx){if(!r.arc)return;const crew=peers(r),players=crew.map(p=>({id:p.id,n:p.n,h:p.arc.hits,l:p.arc.lane}));for(const p of crew){R.fill(p.arc,now);send(p.ws,{t:'arcade',r:r.arc,now,players,me:{id:p.id,ammo:p.arc.ammo,ready:p.arc.ready,lane:p.arc.lane,hits:p.arc.hits,shots:p.arc.shots,next:p.arc.next},fx});}}
 function leave(r,p,now){if(p?.arc?.active){p.arc.active=false;publish(r,now);}}
 function handle(r,p,m,now){
  if(m.op==='enter'){
   if(now-(p.arcEnter||0)<520&&p.arc?.active)return;p.arcEnter=now;
   if(!r.arc||r.arc.end<=now){const previous=peers(r);r.arc=R.fresh(now,randomInt(1,999983));for(const q of previous){q.arc=R.seat();q.arcRound=now;}}
   if(p.arcRound!==r.arc.start||!p.arc){p.arc=R.seat();p.arcRound=r.arc.start;}p.arc.active=true;publish(r,now);return;
  }
  if(m.op==='leave'){leave(r,p,now);return;}
  if(!r.arc||p.arcRound!==r.arc.start||!p.arc?.active)return;
  const fx=R.command(r.arc,p.arc,m,now);if(fx)publish(r,now,{...fx,id:p.id});
 }
 return {handle,leave};
}