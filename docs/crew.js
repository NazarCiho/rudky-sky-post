/* Networking client for the original Rudky flight. No accounts, cookies or analytics. */
(() => {
'use strict';
const $=id=>document.getElementById(id), readNick=()=>{try{return localStorage.getItem('rudky-air-nick')||'';}catch{return '';}};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',goodRoom=c=>c.length===6&&[...c].every(k=>alphabet.includes(k));
const prettyRoom=c=>c.trim().toUpperCase().replace(/[\s-]/g,'');
const invited=()=>{const v=new URL(location.href).searchParams.get('room')||'';return goodRoom(prettyRoom(v))?prettyRoom(v):'';};
const labelError={missing:'Цієї кімнати вже немає. Перевір код або створи нову.',full:'Усі 8 місць зайняті. Створи іншу кімнату або спробуй пізніше.',busy:'Сервер зараз заповнений. Можна літати соло або спробувати пізніше.',version:'Онови сторінку: сервер і ця версія гри не збігаються.',name:'Введи позивний: літери або цифри.'};
let g=null,ws=null,wanted=null,id='',key='',room='',page='create',mode='solo',timer=0,connectTimer=0,slowTimer=0,sendTimer=0,tries=0,first=false,openedByHint=false;
let hasArcade=false,pilots=new Map(),stamps=[],wasOpen=null,attempt=0;
const say=s=>{$('crewStatus').textContent=s;};
function changeRoom(code){const u=new URL(location.href);if(code)u.searchParams.set('room',code);else u.searchParams.delete('room');try{history.replaceState(null,'',u);}catch{}}
function invitation(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',room);return u.href;}
function view(){
 const on=!!room,pending=mode==='connecting'||mode==='retry';
 $('crewForm').hidden=on;$('crewRoom').hidden=!on;
 $('crewTitle').textContent=on?'Твоя ескадрилья':(page==='join'?'До друзів у небо':'Літаймо разом');
 $('crewLede').textContent=on?'Це посилання веде просто до вашої кімнати.':'Одна мапа, кольорові літачки друзів і чотири спільні штемпелі.';
 $('crewCodeBox').hidden=page!=='join';$('crewCode').required=page==='join';$('crewTabCreate').setAttribute('aria-pressed',String(page==='create'));$('crewTabJoin').setAttribute('aria-pressed',String(page==='join'));
 $('crewSubmit').disabled=pending||!g?.ready();$('crewSubmitText').textContent=pending?'Під’єднуємося…':page==='join'?'Приєднатися до польоту':'Створити кімнату';$('crewTabCreate').disabled=pending;$('crewTabJoin').disabled=pending;
 $('crewAbort').textContent=pending?'Скасувати з’єднання':'Летіти соло';$('crewBadge').hidden=!g?.active();
 $('crewBadge').className='netpill '+(pending?'wait':room?'':'solo');
 $('crewBadgeText').textContent=pending?'З’єднання…':room?'Ескадрилья · '+pilots.size:'Летіти з друзями';
 $('crewCount').textContent=pilots.size+' / 8';$('crewRoomCode').textContent=room||'';
 $('crewScore').textContent=stamps.length+'/4';$('crewScoreHint').textContent=stamps.length===4?' · Маршрут завершено!':' · Сервер рахує знахідки кожного.';
 const list=$('crewList');list.textContent='';for(const p of pilots.values()){const el=document.createElement('li'),dot=document.createElement('i');dot.style.backgroundColor=p.c;el.append(dot,document.createTextNode(p.n+(p.id===id?' · ти':'')));list.append(el);}
 $('crewLink').value=room?invitation():'';
}
function show(p){if(p&&!room)page=p;if(!room&&page==='join'&&invited())$('crewCode').value=invited();if(!$('crewDialog').open){wasOpen=document.activeElement;g?.hold(true);$('crewDialog').showModal();}view();if(!room&&!$('crewNick').value)$('crewNick').focus();else if(room)$('crewCopy').focus();else $('crewSubmit').focus();}
function hide(){if($('crewDialog').open)$('crewDialog').close();}
function setMode(m){mode=m;view();}
function clean(){clearTimeout(timer);clearTimeout(connectTimer);clearTimeout(slowTimer);clearInterval(sendTimer);timer=connectTimer=slowTimer=sendTimer=0;}
function drop(resetURL=true){attempt++;clean();wanted=null;if(ws){if(ws.readyState===1){try{ws.send('{"t":"leave"}');}catch{}}ws.onclose=ws.onmessage=ws.onopen=ws.onerror=null;try{ws.close(1000,'left');}catch{}ws=null;}room='';id='';key='';hasArcade=false;pilots=new Map();stamps=[];g?.crew([],'');if(resetURL)changeRoom('');mode='solo';tries=0;say('');view();}
function solo(){drop();hide();if(!g?.active())g?.launch();view();}
function choose(p){page=p;say('');view();if(p==='join')$('crewCode').focus();}
function send(data){if(ws?.readyState===1&&ws.bufferedAmount<12000)ws.send(JSON.stringify(data));}
function stopWith(msg){drop(false);say(msg);show(page);}
function connect(){
 if(!wanted)return;clean();const a=++attempt;const reconnect=!!room;
 setMode(reconnect?'retry':'connecting');say(reconnect?'Зв’язок перервався. Відновлюємо той самий політ…':'Шукаємо диспетчерську… Перший запуск сервера може тривати близько хвилини.');
 let url;try{url=new URL(window.SKY_SERVER||location.origin);if(!['https:','http:'].includes(url.protocol))throw Error();url.protocol=url.protocol==='https:'?'wss:':'ws:';url.pathname='/flight';url.search='';url.hash='';ws=new WebSocket(url);}catch{stopWith('Не вдалося відкрити адресу сервера. Відкрий опубліковану версію гри або літай соло.');return;}
 const socket=ws,valid=()=>a===attempt&&ws===socket;
 slowTimer=setTimeout(()=>{if(valid())say('Безкоштовний сервер прокидається. Можна ще трохи зачекати або відразу летіти соло.');},9000);
 connectTimer=setTimeout(()=>{if(valid())socket.close();},75000);
 socket.onopen=()=>{if(!valid())return;send({t:'hello',v:1,mode:room?'join':wanted.mode,room:room||wanted.code,n:wanted.nick,key});};
 socket.onmessage=e=>{if(!valid())return;let m;try{m=JSON.parse(e.data);}catch{return;}
 if(m.t==='error'){stopWith(labelError[m.code]||'Не вдалося увійти до кімнати. Спробуй ще раз.');return;}
 if(m.t==='welcome'){clean();if(!Array.isArray(m.players)||!goodRoom(m.room))return;
   hasArcade=Array.isArray(m.features)&&m.features.includes('arcade');const resumed=room===m.room&&id===m.id;id=m.id;key=m.key;room=m.room;changeRoom(room);pilots=new Map(m.players.map(p=>[p.id,p]));stamps=m.stamps||[];tries=0;mode='online';say('');const me=pilots.get(id);
   if(!g.active())g.launch();if(me)g.snap(me.s);g.crew([...pilots.values()],id);g.festival?.({t:"sync",clock:m.clock,score:m.partyScore||0});hide();view();if(resumed)g.arcadeReconnect?.();
   g.notice(resumed?'Зв’язок відновлено':'Кімната '+room+' · натисни «Ескадрилья», щоб запросити друга');
   sendTimer=setInterval(()=>{if(valid()&&mode==='online'&&!document.hidden)send({t:'move',s:g.state()});},100);return;}
 if(!room)return;
 if(m.t==='arcade'){g.arcade?.(m);return;}
 if(m.t==='confetti'){g.festival?.(m);return;}
 if(m.t==='station'){g.snap(m.s);g.station?.(m.i);return;}
 if(m.t==='crew'){const prev=pilots;pilots=new Map(m.players.map(p=>[p.id,p]));g.crew(m.players,id);
   for(const [pid,p]of pilots)if(pid!==id&&!prev.has(pid))g.notice(p.n+' тепер у небі');for(const [pid,p]of prev)if(pid!==id&&!pilots.has(pid))g.notice(p.n+' залишає політ');view();return;}
 if(m.t==='frame'){for(const [pid,x,y,z,yaw,bank,pitch,rig]of m.p)if(pid!==id)g.pose(pid,{x,y,z,yaw,bank,pitch,rig});return;}
 if(m.t==='correct'){g.snap(m.s);return;}
 if(m.t==='stamp'){stamps=m.stamps;view();g.notice(stamps.length===4?'Ескадрилья зібрала всі чотири штемпелі!':(pilots.get(m.by)?.n||'Пілот')+' · спільний штемпель '+stamps.length+'/4');}
 };
 socket.onerror=()=>{};socket.onclose=()=>{if(!valid())return;clean();ws=null;if(!wanted)return;tries++;
   if(tries>(room?8:2)){stopWith('Не вдалося з’єднатися. Перевір інтернет і натисни кнопку ще раз. Соло працює без сервера.');return;}
   setMode('retry');say('Сервер поки не відповів. Повторне з’єднання…');if(room&&tries===1)g.notice('Зв’язок перервався · відновлюємо…');timer=setTimeout(connect,Math.min(12000,1000*2**Math.min(tries,4)));
 };
}
async function copy(){if(!room)return;try{await navigator.clipboard.writeText(invitation());$('crewCopy').textContent='Скопійовано ✓';setTimeout(()=>{$('crewCopy').textContent='Копіювати';},1800);}catch{const el=$('crewLink');el.hidden=false;el.focus();el.select();say('Скопіюй виділене посилання та надішли другу.');}}
function init(game){g=game;$('crewNick').value=readNick();$('crewOnline').onclick=()=>show(invited()?'join':'create');$('crewBadge').onclick=()=>show(invited()?'join':'create');
 $('crewClose').onclick=hide;$('crewBack').onclick=hide;$('crewDialog').addEventListener('click',e=>{if(e.target===$('crewDialog')){const b=$('crewDialog').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hide();}});
 $('crewDialog').addEventListener('close',()=>{if(!room&&(mode==='connecting'||mode==='retry'))drop(false);g.hold(false);if(g.active())document.getElementById('scene').focus({preventScroll:true});else wasOpen?.focus?.({preventScroll:true});});
 $('crewTabCreate').onclick=()=>choose('create');$('crewTabJoin').onclick=()=>choose('join');$('crewAbort').onclick=()=>{if(mode==='connecting'||mode==='retry'){drop();say('З’єднання скасовано.');}else solo();};
 $('crewCopy').onclick=copy;$('crewLeave').onclick=()=>{drop();hide();g.notice('Ти залишив кімнату · політ триває соло');};$('crewNew').onclick=()=>{drop();choose('create');};
 $('crewForm').addEventListener('submit',e=>{e.preventDefault();const n=$('crewNick').value.trim(),c=prettyRoom($('crewCode').value);if(!/[\p{L}\p{N}]/u.test(n)){say('Введи позивний: хоча б одну літеру або цифру.');$('crewNick').focus();return;}
 if(page==='join'&&!goodRoom(c)){say('Код містить 6 латинських літер і цифр.');$('crewCode').focus();return;}try{localStorage.setItem('rudky-air-nick',n);}catch{}wanted={mode:page,code:c,nick:n};tries=0;connect();});
 $('crewCode').addEventListener('input',e=>{e.target.value=prettyRoom(e.target.value);});view();
}
window.RudkyCrew={init,arcadeInfo:()=>({online:!!room&&mode==='online',linked:!!room,has:hasArcade}),arcadeSend(m){if(!room||mode!=='online'||!hasArcade)return false;send({...m,t:'arcade'});return true;},station(i){if(room&&mode==="online"){send({t:"station",i});return true;}return false;},party(i){if(room&&mode==="online"){send({t:"confetti",i});return true;}return false;},ready(){if(!g)return;$('crewOnline').disabled=false;view();if(invited()&&!openedByHint){openedByHint=true;show('join');}},launched(){if(g)view();},resetHome(){if(room&&mode==='online')send({t:'reset'});},peers:()=>room?pilots.size:0,hold:()=>!!$('crewDialog')?.open};
})();
