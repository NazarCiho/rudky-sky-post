/* Independent, dimensionless arcade display: these shapes exist only inside the pixel cabinet. */
(()=>{ 'use strict';
 const MS=60000,CAP=6,RELOAD=1050,GAP=238,spots=[[.23,.46],[.48,.29],[.76,.46],[.49,.64]],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const fresh=(start,seed)=>({start,seed,end:start+MS,score:0,down:[0,0,0,0]});
 const seat=()=>({active:true,ammo:CAP,ready:0,next:0,lane:0,hits:0,shots:0,lastLane:0});
 function bot(r,i,now,lane=0){
  if(i<0||i>3)return null;const t=Math.max(0,now-r.start)/1000,q=(r.seed%199)*.247+i*1.81;
  return {i,x:spots[i][0]+.055*Math.sin(t*(.48+i*.075)+q)-lane*(i===1?.030:.044),y:spots[i][1]+.041*Math.sin(t*(.68+i*.079)+q*1.3),live:r.down[i]<=now,bonus:i===3};
 }
 function fill(p,now){if(p.ready&&now>=p.ready){p.ready=0;p.ammo=CAP;}return p;}
 function command(r,p,m,now){
  if(!p.active||now<r.start||now>=r.end)return null;fill(p,now);
  if(m.op==='reload'){if(p.ready||p.ammo>=CAP)return null;p.ready=now+RELOAD;return {kind:'reload'};}
  if(m.op==='lane'){if(!Number.isInteger(m.lane)||Math.abs(m.lane)>1||now-p.lastLane<155||p.lane===m.lane)return null;p.lane=m.lane;p.lastLane=now;return {kind:'lane'};}
  if(m.op!=='pulse'||p.ready||p.ammo<1||p.next>now||!Number.isFinite(m.u)||!Number.isFinite(m.v)||m.u<0||m.u>1||m.v<0||m.v>1)return null;
  p.ammo--;p.shots++;p.next=now+GAP;let picked=-1,best=1;
  for(let i=0;i<4;i++){const a=bot(r,i,now,p.lane);if(!a.live)continue;const d=((m.u-a.x)/.072)**2+((m.v-a.y)/.085)**2;if(d<best){best=d;picked=i;}}
  if(picked>=0){r.down[picked]=now+1450+picked*95;p.hits++;r.score+=picked===3?25:10;}
  return {kind:'pulse',i:picked,u:Math.round(m.u*1000)/1000,v:Math.round(m.v*1000)/1000};
 }
 globalThis.NeonRules=Object.freeze({MS,CAP,RELOAD,GAP,clamp,fresh,seat,bot,fill,command});
})();