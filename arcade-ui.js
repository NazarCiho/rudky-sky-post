'use strict';
window.bindNeonArcade=function(api){
 const $=id=>document.getElementById(id),R=NeonRules;
 document.body.insertAdjacentHTML('beforeend',`<button type="button" class="neonDock" id="neonDock"><span><small>БЛАСТЕР · B</small><b>Неонова арена</b></span></button>
 <dialog id="neonModal" aria-labelledby="neonTitle"><div class="neonShell">
 <header class="neonHead"><span class="neonIcon" aria-hidden="true">✣</span><div class="neonHeadTitle"><span class="neonMeta">PIXEL CLUB / 04</span><strong id="neonTitle">Неонова арена</strong></div><span class="neonRoster" id="neonRoster"></span><div class="neonHeadRight"><b class="neonTag" id="neonMode">СОЛО</b><button type="button" class="neonMinor" id="neonSound" aria-label="Звук аркади" aria-pressed="true">♪</button><button type="button" id="neonExit" class="neonMinor" aria-label="Вийти з арени">× <span class="neonExitText">Вийти</span></button></div></header>
 <div class="neonStage"><canvas id="neonScreen" tabindex="0" aria-label="Неонова ігрова зала з чотирма роботами. Наведи приціл або торкнись робота."></canvas>
 <div class="neonStrip"><div class="neonMeter"><small>Таймер</small><b id="neonTime">1:00</b></div><div class="neonMeter"><small id="neonScoreTitle">Очки</small><b id="neonScore">0</b></div></div>
 <div class="neonToast" id="neonToast" aria-live="polite"></div>
 <div class="neonOverlay" id="neonCover"><section class="neonCard"><div class="neonMeta" id="neonEyebrow">ВІРТУАЛЬНИЙ АВТОМАТ · 60 СЕКУНД</div><h2 id="neonHero">Бластер<br><em>«Спектр»</em></h2><p id="neonCopy">Влучай енергоімпульсами в рухомих роботів. Золоте ядро дає 25 очок, решта — 10. У бластері шість зарядів.</p><button type="button" id="neonStart" class="neonStart">Грати соло →</button><p class="neonTip" id="neonTip">Для кооперативу спершу створи ескадрилью, запроси друга й відкрийте арену обоє. Місто та його мешканці залишаються поза грою автомата.</p></section></div></div>
 <footer class="neonFoot"><div class="neonCharge"><small id="neonCharge">ЗАРЯД · 6/6</small><div class="neonCells" id="neonCells" aria-hidden="true"></div></div><div class="neonHelp" id="neonHelp"></div><div class="neonControls"><div class="neonPads"><button type="button" class="neonMinor" id="neonLeft" aria-label="Платформа ліворуч">◀</button><button type="button" class="neonMinor" id="neonRight" aria-label="Платформа праворуч">▶</button></div><button type="button" class="neonMinor neonReload" id="neonReload" aria-label="Перезарядити бластер">↻ Заряд</button><button type="button" class="neonFire" id="neonFire">Імпульс</button></div></footer>
 </div></dialog>`);
 const enter=document.createElement('button');enter.className='neonEntry';enter.type='button';enter.id='neonIntro';enter.textContent='Бластер · Неонова арена';$('startWalk').after(enter);
 const d=$('neonModal'),c=$('neonScreen'),cover=$('neonCover'),drawing=createNeonFrame(c),touch=matchMedia('(pointer: coarse)').matches,play=$('neonStart'),cc=$('neonCells'),cells=[];for(let j=0;j<R.CAP;j++){const a=document.createElement('i');cc.append(a);cells.push(a);}
 let phase='menu',team=false,r=R.fresh(Date.now(),184),p=R.seat(),offset=0,aim={x:.5,y:.45},raf=0,audio=null,mute=false,peers=[],activeRound=0,myId='',notifyUntil=0,lastHud=0,nextLocal=0,down=false,prior=null,conTimer=0,pendingBest=0;
 try{mute=localStorage.getItem('rudky-neon-sound')==='off';pendingBest=Number(localStorage.getItem('rudky-neon-best'))||0;}catch{}
 const clock=()=>Date.now()+(team?offset:0);
 function status(){return window.RudkyCrew.arcadeInfo();}
 function sound(on){mute=!on;$('neonSound').setAttribute('aria-pressed',String(on));$('neonSound').textContent=on?'♪':'♫̸';try{localStorage.setItem('rudky-neon-sound',on?'on':'off');}catch{}}
 function audioReady(){if(mute)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
 function tone(f,to,seconds,type='sine',delay=0,level=.035){if(!audio||mute)return;try{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+seconds);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(level,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+seconds);o.connect(v).connect(audio.destination);o.start(t);o.stop(t+seconds+.012);}catch{}}
 function toast(s,ms=850){$('neonToast').textContent=s;$('neonToast').dataset.on='true';notifyUntil=performance.now()+ms;}
 function fx(e,mine){if(!e)return;if(e.kind==='pulse'){drawing.event(e,mine,clock());if(mine){tone(560,120,.11,'triangle');if(e.i>=0){tone(e.i===3?720:600,e.i===3?1060:820,.10,'sine',.045);toast(e.i===3?'ПРИЗМА +25':'ВЛУЧАННЯ +10',540);}}}else if(e.kind==='reload'&&mine){tone(180,480,.19,'triangle');}}
 function labelMenu(){const s=status(),group=s.online&&s.has;team=group;phase='menu';play.disabled=false;activeRound=0;nextLocal=0;offset=0;peers=[];p=R.seat();r=R.fresh(Date.now()-3300,184);aim={x:.5,y:.45};
  $('neonEyebrow').textContent='ВІРТУАЛЬНИЙ АВТОМАТ · 60 СЕКУНД';$('neonHero').innerHTML='Бластер<br><em>«Спектр»</em>';$('neonCopy').textContent='Влучай енергоімпульсами в рухомих роботів. Золоте ядро дає 25 очок, решта — 10. У бластері шість зарядів.';play.textContent=group?'Грати з ескадрильєю →':'Грати соло →';
  $('neonTip').textContent=group?'У вас спільні роботи, таймер та очки. Друг може приєднатися до раунду зі своєї кнопки «Неонова арена».':s.linked?'Для спільної арени потрібне оновлене з’єднання. Наразі доступний соло-раунд.':'Для кооперативу спершу створи ескадрилью, запроси друга й відкрийте арену обоє. Бластер працює тільки всередині цього автомата.';
  $('neonHelp').textContent=touch?'Торкнись робота для пострілу. Стрілки пересувають платформу.':'Наведи мишу: ЛКМ або пробіл — імпульс, R — заряд, A/D — платформа.';cover.hidden=false;drawing.reset();syncHud(true);
 }
 function show(){if(!api.ready()||api.blocked()||d.open||document.querySelector('dialog[open]'))return;prior=document.activeElement;api.hold(true);d.showModal();labelMenu();lastHud=0;raf=requestAnimationFrame(frame);play.focus({preventScroll:true});}
 function close(){if(!d.open)return;d.close();}
 function closed(){if(team&&(phase==='playing'||phase==='waiting'||phase==='done'))window.RudkyCrew.arcadeSend({op:'leave'});clearTimeout(conTimer);down=false;team=false;phase='menu';cancelAnimationFrame(raf);api.hold(false);if(api.active())$('scene').focus({preventScroll:true});else if(prior?.isConnected)prior.focus({preventScroll:true});}
 function begin(){audioReady();if(team&&!status().online){toast('Відновлюємо зв’язок з ескадрильєю…');return;}if(team&&status().online&&status().has){phase='waiting';play.disabled=true;play.textContent='Під’єднуємо автомат…';window.RudkyCrew.arcadeSend({op:'enter'});clearTimeout(conTimer);conTimer=setTimeout(()=>{if(phase==='waiting'){labelMenu();$('neonCopy').textContent='З’єднання ще не готове. Перевір інтернет і спробуй ще раз.';}},6500);return;}
  team=false;phase='playing';r=R.fresh(Date.now(),Math.floor(Math.random()*999982)+1);p=R.seat();peers=[];activeRound=r.start;offset=0;nextLocal=0;drawing.reset();cover.hidden=true;toast('СПЕКТР · СТАРТ');c.focus({preventScroll:true});tone(240,520,.14);syncHud(true);
 }
 function wire(m){if(!d.open||!team||(!['waiting','playing','done'].includes(phase))||!m.r||!m.me)return;
  clearTimeout(conTimer);const old=activeRound;offset=m.now-Date.now();r=m.r;p=m.me;myId=m.me.id;peers=Array.isArray(m.players)?m.players:[];activeRound=r.start;
  if(phase==='waiting'||old!==activeRound){phase='playing';nextLocal=0;drawing.reset();cover.hidden=true;toast('ЕСКАДРИЛЬЯ · '+peers.length);c.focus({preventScroll:true});tone(260,510,.14);}
  if(m.fx)fx(m.fx,m.fx.id===myId);syncHud(true);
 }
 function reconnect(){if(d.open&&team&&phase==='playing'&&clock()<r.end)window.RudkyCrew.arcadeSend({op:'enter'});}
 function done(){if(phase!=='playing')return;phase='done';down=false;cover.hidden=false;play.disabled=false;
  if(!team&&r.score>pendingBest){pendingBest=r.score;try{localStorage.setItem('rudky-neon-best',String(r.score));}catch{}}
  $('neonEyebrow').textContent=team?'РАУНД ЕСКАДРИЛЬЇ ЗАВЕРШЕНО':'РАУНД ЗАВЕРШЕНО';$('neonHero').textContent=r.score+' очок';$('neonCopy').textContent='Твої влучання: '+p.hits+' з '+p.shots+' імпульсів.'+(team?' Учасники: '+peers.map(a=>a.n+' ('+a.h+')').join(', ')+'.':' Особистий рекорд на цьому пристрої: '+pendingBest+'.');
  $('neonTip').textContent='Залишайся на наступний раунд або натисни ×, щоб повернутися до міста.';play.textContent='Ще один раунд →';play.focus({preventScroll:true});tone(570,370,.2);
 }
 function syncHud(force=false){const perf=performance.now();if(!force&&perf-lastHud<80)return;lastHud=perf;const t=clock();if(phase==='playing')R.fill(p,t);
  const remaining=phase==='menu'||phase==='waiting'?60:Math.ceil(Math.max(0,r.end-t)/1000);$('neonTime').textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');$('neonScore').textContent=String(r.score);$('neonScoreTitle').textContent=team?'Очки команди':'Очки';$('neonMode').textContent=team?(phase==='menu'?'ЕСКАДРИЛЬЯ':!status().online?'ЗВ’ЯЗОК…':'КОМАНДА · '+(peers.length||1)):'СОЛО';
  $('neonRoster').textContent=team?peers.map(a=>a.n+' '+a.h).join(' · '):'';$('neonCharge').textContent=p.ready?'ПЕРЕЗАРЯДКА '+Math.min(99,Math.max(0,Math.round((1-(p.ready-t)/R.RELOAD)*100)))+'%':'ЗАРЯД · '+p.ammo+'/6';cells.forEach((cell,i)=>cell.classList.toggle('on',i<p.ammo&&!p.ready));$('neonReload').classList.toggle('needs',!p.ammo&&!p.ready);
  if(perf>notifyUntil)$('neonToast').dataset.on='false';
 }
 function command(m){if(phase!=='playing')return;const t=clock();R.fill(p,t);if(t>=r.end){done();return;}if(team&&!status().online){toast('Відновлюємо зв’язок…');return;}
  if(m.op==='pulse'){if(p.ready)return;if(!p.ammo){toast(touch?'Натисни ↻ Заряд':'Натисни R для перезарядки');return;}if(performance.now()<nextLocal)return;nextLocal=performance.now()+R.GAP;}
  if(team){window.RudkyCrew.arcadeSend(m);return;}const e=R.command(r,p,m,t);if(e)fx(e,true);syncHud(true);
 }
 const pulse=()=>command({op:'pulse',u:aim.x,v:aim.y}),lane=dx=>command({op:'lane',lane:R.clamp(p.lane+dx,-1,1)});
 function point(e){const b=c.getBoundingClientRect();aim={x:R.clamp((e.clientX-b.left)/b.width,0,1),y:R.clamp((e.clientY-b.top)/b.height,0,1)};}
 c.addEventListener('pointermove',e=>{if(phase==='playing')point(e);});c.addEventListener('pointerdown',e=>{if(phase!=='playing'||e.button>0)return;e.preventDefault();audioReady();c.focus({preventScroll:true});point(e);pulse();});c.addEventListener('contextmenu',e=>{if(d.open)e.preventDefault();});
 function frame(){if(!d.open)return;const t=clock();if(!document.hidden){if(phase==='playing'&&t>=r.end)done();syncHud();drawing.draw(r,p,t,aim,phase==='playing');}raf=requestAnimationFrame(frame);}
 document.addEventListener('keydown',e=>{const code=e.code;if(e.ctrlKey||e.altKey||e.metaKey)return;if(!d.open){if(code==='KeyB'&&!e.repeat&&!e.target.matches?.('input,textarea,select,[contenteditable=true]'))show();return;}
  if(code==='Escape'||(code==='KeyB'&&!e.repeat)){e.preventDefault();e.stopImmediatePropagation();close();return;}
  if(phase!=='playing'||!['Space','KeyR','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(code))return;
  if(code==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;audioReady();if(code==='Space'||code==='Enter')pulse();else if(code==='KeyR')command({op:'reload'});else if(code==='KeyA')lane(-1);else if(code==='KeyD')lane(1);else {const a=code.slice(5);aim.x=R.clamp(aim.x+(a==='Left'?-.035:a==='Right'?.035:0),0,1);aim.y=R.clamp(aim.y+(a==='Up'?-.035:a==='Down'?.035:0),0,1);}
 },true);
 enter.onclick=$('neonDock').onclick=show;play.onclick=begin;$('neonExit').onclick=close;d.addEventListener('close',closed);d.addEventListener('cancel',e=>{e.preventDefault();close();});
 $('neonLeft').onclick=()=>lane(-1);$('neonRight').onclick=()=>lane(1);$('neonFire').onclick=()=>{audioReady();pulse();};$('neonReload').onclick=()=>{audioReady();command({op:'reload'});};$('neonSound').onclick=()=>{sound(mute);audioReady();if(!mute)tone(520,650,.08);};sound(!mute);
 // A direct public cabinet link can be shared; a real room invitation always wins.
 const deep=new URL(location.href);if(deep.searchParams.get('game')==='arena'&&!deep.searchParams.has('room'))requestAnimationFrame(show);
 return {open:()=>d.open,wire,reconnect,stats:()=>({open:d.open,phase,team,score:r.score,hits:p.hits,shots:p.shots,ammo:p.ammo,ready:p.ready,lane:p.lane,peers:peers.length})};
};