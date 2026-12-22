/* Hand-drawn neon cabinet. All coordinates are illustrative canvas units; no map or 3D city scene is used. */
(()=>{ 'use strict'; const C=['#48e8ce','#7d9eff','#fd79ba','#ffcc68'],D=['#247d81','#494f9a','#8f4380','#ad7145'],TAU=Math.PI*2;
window.createNeonFrame=function(canvas){
 const q=canvas.getContext('2d',{alpha:false}),clamp=NeonRules.clamp;let w=1,h=1,dpr=1,base=null,viewLane=0,spells=[],poke=0,hitT=0,rx=.5,ry=.5,low=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function shape(c,p,fill,stroke=null,wide=1){c.beginPath();for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[i],p[i+1]);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=wide;c.stroke();}}
 function line(c,x,y,xx,yy,color,ww=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=ww;c.stroke();}
 function ellipse(c,x,y,a,b,color,wide=1,fill=false){c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,TAU);if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=wide;c.stroke();}}
 function sky(){base=document.createElement('canvas');base.width=Math.max(1,Math.ceil(w*dpr));base.height=Math.max(1,Math.ceil(h*dpr));const c=base.getContext('2d');c.scale(dpr,dpr);
  const grad=c.createLinearGradient(0,0,w*.16,h);grad.addColorStop(0,'#11172d');grad.addColorStop(.36,'#242643');grad.addColorStop(.61,'#263b4f');grad.addColorStop(.63,'#243847');grad.addColorStop(1,'#0b182b');c.fillStyle=grad;c.fillRect(0,0,w,h);
  const bloom=c.createRadialGradient(w*.5,h*.43,0,w*.5,h*.45,Math.max(w*.54,h*.6));bloom.addColorStop(0,'#40737188');bloom.addColorStop(.55,'#16223718');bloom.addColorStop(1,'#09102070');c.fillStyle=bloom;c.fillRect(0,0,w,h);
  const vx=w*.50,vy=h*.48,bot=h*.635;
  for(const side of [-1,1]){const a=side===-1?0:w;shape(c,[a,0,vx+side*w*.37,h*.12,vx+side*w*.22,h*.34,vx+side*w*.22,h*.56,a,h*.72],'#152338');shape(c,[a,h*.17,vx+side*w*.305,h*.26,vx+side*w*.196,h*.376,vx+side*w*.215,h*.388,a,h*.25],'#384458');line(c,a,h*.28,vx+side*w*.21,h*.40,'#66c6c4aa',2);
   for(let i=0;i<4;i++){const t=i/4,X=vx+side*w*(.21+.33*t),yt=h*(.35-.28*t),yb=h*(.565+.135*t);line(c,X,yt,X,yb,'#0f1d30',6-i*.5);line(c,X+side*3,yt+2,X+side*3,yb-2,'#62808ba6',1.2);}
   for(let i=0;i<3;i++){const x=vx+side*w*(.38+i*.043);line(c,x,h*(.255-i*.017),x+side*w*.022,h*(.234-i*.017),'#61ddcb9b',Math.max(2,w*.003));}
  }
  shape(c,[w*.28,h*.31,w*.385,h*.20,w*.615,h*.20,w*.72,h*.31,w*.72,h*.55,w*.66,bot,w*.34,bot,w*.28,h*.55],'#183040','#416069',2);
  shape(c,[w*.345,h*.34,w*.405,h*.26,w*.595,h*.26,w*.655,h*.34,w*.655,h*.54,w*.602,h*.608,w*.398,h*.608,w*.345,h*.54],'#183b49','#598a8e',1.4);
  for(let i=0;i<10;i++){const ax=w*(.375+i*.027);line(c,ax,h*.315,ax,h*.566,'#498b8a32',1);}
  for(let k=0;k<4;k++)ellipse(c,w*.5,h*.44,w*(.083+.017*k),h*(.095+.014*k),['#416276','#669692','#4c7881','#3c586e'][k],k===1?2:1);
  for(let i=0;i<24;i++){const a=i*TAU/24,x=w*.5+Math.cos(a)*w*.124,y=h*.44+Math.sin(a)*h*.14;line(c,x,y,x+Math.cos(a)*3,y+Math.sin(a)*3,'#9accbfaa',1.5);}
  for(let i=0;i<6;i++){const y=h*(.064+.019*i);line(c,w*(.22+.015*i),y,w*(.78-.015*i),y,i%2?'#41536962':'#42556880',1);}
  for(let i=-13;i<=13;i++){line(c,vx+i*w*.028,bot,vx+i*w*.125,h*1.06,i%3?'#4d7b865a':'#65a1a87a',i%3?1:1.3);}
  for(let i=0;i<13;i++){const f=i/12,Y=bot+(h-bot)*f*f;line(c,0,Y,w,Y,'#49748272',i>8?1.3:.7);}
  for(let side of [-1,1]){line(c,vx+side*w*.16,bot,vx+side*w*.38,h,side===1?'#997bebaa':'#54d0c0aa',2.5);}
  const seed=i=>Math.abs(Math.sin(i*39.91));for(let i=0;i<65;i++){const x=seed(i+4)*w,y=seed(i+93)*h*.61;c.fillStyle=i%3?'#87baca38':'#f0cfa644';c.fillRect(x,y,1.2,1.2);}
  c.textAlign='center';c.font='700 '+Math.max(8,Math.min(w*.014,15))+'px ui-monospace,monospace';c.fillStyle='#8eb2ba';c.fillText('S P E C T R  /  0 4',vx,h*.175);
 }
 function fit(){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;const ratio=Math.min(devicePixelRatio||1,1.4);if(Math.abs(w-b.width)<.5&&Math.abs(h-b.height)<.5&&ratio===dpr&&base)return;w=b.width;h=b.height;dpr=ratio;canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));q.setTransform(dpr,0,0,dpr,0,0);sky();}
 function robot(a,t){const x=a.x*w,y=a.y*h,ax=clamp(w*.047,13,67),ay=clamp(h*.049,12,32),phase=t*.002+a.i*1.8,tilt=low?0:Math.sin(phase*.75)*.064,main=C[a.i],dark=D[a.i];q.save();q.translate(x,y);q.rotate(tilt);q.scale(ax,ay);
  ellipse(q,.03,1.38,1.04,.15,'#07162372',1,true);
  ellipse(q,0,1.01,.55,.11,main,.035);line(q,0,.72,0,1.0,main,.09);
  if(a.i===3){shape(q,[-.94,-.14,-1.23,-.8,-.56,-.48],'#ffb94c','#ffe498',.047);shape(q,[.94,-.14,1.23,-.8,.56,-.48],'#ffb94c','#ffe498',.047);}
  else {shape(q,[-.80,-.26,-1.19,-.36,-1.34,.02,-1.01,.39,-.73,.32],dark,main,.045);shape(q,[.80,-.26,1.19,-.36,1.34,.02,1.01,.39,.73,.32],dark,main,.045);}
  shape(q,[-.74,-.57,-.44,-.85,.43,-.85,.76,-.57,.87,.31,.55,.68,-.52,.68,-.87,.31],'#203347',main,.072);
  shape(q,[-.74,-.57,-.44,-.85,.43,-.85,.76,-.57,.59,-.38,-.58,-.38],dark);shape(q,[-.77,.27,-.54,.58,.50,.58,.77,.29,.53,.38,-.5,.38],dark);
  shape(q,[-.57,-.30,.55,-.30,.67,-.07,.49,.23,-.48,.23,-.67,-.07],'#0c1628');line(q,-.40,-.03,.4,-.03,main,.13);
  if(a.i===3){shape(q,[0,-.31,.20,-.05,0,.19,-.20,-.05],'#fffaaf');}else{ellipse(q,0,-.045,.135,.17,'#dcfff0',1,true);}
  line(q,-.27,.48,-.10,.48,main,.06);line(q,.02,.48,.28,.48,main,.06);q.restore();
 }
 function rig(t,ready,ammo,menu){const size=Math.min(w*.38,h*.44,275),kick=Math.max(0,1-(performance.now()-poke)/170),charging=ready?1-clamp((ready-t)/NeonRules.RELOAD,0,1):0;const bob=low?0:Math.sin(t*.00165)*1.8;
  q.save();q.translate(w*(w<540?.70:.72)+(rx-.5)*5,h*.995+bob+size*(kick*.06+(ready?.11*Math.sin(charging*Math.PI):0)));q.scale(size,size);q.rotate(kick*.048+(ready?.12*Math.sin(charging*Math.PI):0));
  // A sculpted arcade gauntlet with a floating luminous hexagonal pulse prism.
  shape(q,[-.06,.03,.26,-.35,.48,-.30,.74,.02],'#102332','#557986',.012);shape(q,[.10,-.07,.34,-.37,.49,-.30,.37,-.09,.52,.03,.24,.03],'#324558');shape(q,[.36,-.29,.52,-.19,.59,-.02,.47,-.03,.31,-.13],'#ab705c');
  shape(q,[.09,-.51,.30,-.55,.38,-.42,.24,-.22,.02,-.27,-.056,-.37],'#1a293f','#879da5',.012);
  shape(q,[-.17,-.66,-.31,-.79,-.23,-.89,-.055,-.86,.32,-.63,.44,-.45,.27,-.31,.04,-.35],'#25364f','#a2b9c6',.012);
  shape(q,[-.225,-.885,-.055,-.852,.323,-.63,.237,-.51,.078,-.54,-.23,-.77],'#a8bac4');shape(q,[-.23,-.77,.078,-.54,.237,-.51,.195,-.417,-.06,-.47,-.28,-.70],'#526a82');
  shape(q,[.255,-.57,.358,-.606,.444,-.455,.282,-.326,.191,-.416],'#e3d6ae','#273950',.012);shape(q,[.125,-.53,.22,-.52,.14,-.466,.02,-.495],'#172538');
  for(let i=0;i<3;i++){const x=-.115+i*.061,y=-.755+i*.032;line(q,x,y,x+.033,y+.019,ammo>i*2||charging?'#65f5dc':'#4f7780',.022);}
  shape(q,[-.36,-.83,-.30,-.91,-.19,-.897,-.14,-.82,-.22,-.72,-.31,-.74],'#213548','#89bac7',.012);shape(q,[-.334,-.834,-.297,-.886,-.22,-.882,-.182,-.829,-.23,-.761,-.30,-.768],kick?'#eaffcf':'#38ddca');shape(q,[-.307,-.837,-.274,-.866,-.23,-.841,-.256,-.794],'#d8ffed');
  for(let i=0;i<3;i++){const a=i*.054;shape(q,[-.12+a,-.42+a*.6,-.056+a,-.452+a*.6,.002+a,-.397+a*.63,-.077+a,-.356+a*.6],'#bf8973','#624d52',.007);}
  q.restore();
 }
 function event(fx,mine,now){if(!fx)return;if(fx.kind==='pulse'){if(mine)poke=performance.now();spells.push({x:fx.u,y:fx.v,born:performance.now(),mine,hit:fx.i>=0,i:fx.i});if(fx.i>=0&&mine)hitT=performance.now();if(spells.length>24)spells.shift();}}
 function draw(r,p,t,aim,playing){fit();if(!base)return;const rt=performance.now();rx=aim.x;ry=aim.y;viewLane+=(p.lane-viewLane)*.12;q.setTransform(dpr,0,0,dpr,0,0);q.drawImage(base,0,0,w,h);
  const vx=w*.5-viewLane*w*.015;for(let i=0;i<3;i++){let a=(t*.00035+i/3)%1;ellipse(q,vx,h*.634+h*.16*a*a,w*(.08+.19*a),h*.009*(1+a),'rgba(94,217,200,'+.13*(1-a)+')',1);}
  for(const i of [1,0,2,3]){const a=NeonRules.bot(r,i,t,p.lane);if(a.live)robot(a,t);}
  spells=spells.filter(e=>rt-e.born<510);for(const e of spells){const d=(rt-e.born)/510,ex=e.x*w,ey=e.y*h,colour=e.mine?'#93ffe6':'#ddadeb';q.save();q.globalAlpha=1-d;if(d<.37){const sz=Math.min(w*.38,h*.44,275),sx=e.mine?w*(w<540?.70:.72)-sz*.27:w*.13,sy=e.mine?h*.995-sz*.82:h*.78;line(q,sx,sy,ex,ey,colour,3.5*(1-d));line(q,sx,sy,ex,ey,'#fffaff',1);}
   ellipse(q,ex,ey,(4+24*d)*(e.hit?1:.40),(4+24*d)*(e.hit?1:.40),colour,2);if(e.hit)for(let i=0;i<9;i++){const ang=TAU*i/9+e.i*.31,dist=9+d*38;const px=ex+Math.cos(ang)*dist,py=ey+Math.sin(ang)*dist;shape(q,[px-2,py,px+1.8,py-3,px+3.5,py+2],i%2?colour:C[Math.max(0,e.i)]);}q.restore();}
  rig(t,p.ready,p.ammo,!playing);
  if(playing){const x=aim.x*w,y=aim.y*h;let near=false;for(let i=0;i<4;i++){const a=NeonRules.bot(r,i,t,p.lane);if(a.live&&Math.hypot((a.x-aim.x)/.071,(a.y-aim.y)/.083)<1)near=true;}
   const tint=rt-hitT<210?'#ffd57c':near?'#fff4ad':'#bcf6ee';const gap=near?5:7;q.save();q.shadowColor='#101a2e';q.shadowBlur=3;ellipse(q,x,y,gap+4,gap+4,tint,1);line(q,x-gap-7,y,x-gap,y,tint,2);line(q,x+gap,y,x+gap+7,y,tint,2);line(q,x,y-gap-7,x,y-gap,tint,2);line(q,x,y+gap,x,y+gap+7,tint,2);ellipse(q,x,y,1.5,1.5,tint,1,true);q.restore();}
 }
 return {draw,event,reset(){spells=[];poke=0;hitT=0;},fit};
};})();