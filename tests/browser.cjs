/* Optional real-browser QA. Needs Playwright and Chromium; see README. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');const {once}=require('node:events');const os=require('node:os');const path=require('node:path');
(async()=>{let app,browser;try{
 const supplied=process.argv[2];let base=supplied;
 if(!base){app=(await import('../server.mjs')).createFlightServer();app.server.listen(0,'127.0.0.1');await once(app.server,'listening');base='http://127.0.0.1:'+app.server.address().port+'/';}
 const executable=process.env.CHROMIUM_PATH||undefined;
 browser=await chromium.launch({executablePath:executable,headless:true,args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const ca=await browser.newContext({viewport:{width:1120,height:720}}), cb=await browser.newContext({viewport:{width:412,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const errors=[];const packet=new Map();
 async function page(ctx){let p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));const con={incoming:[],outgoing:[]};packet.set(p,con);p.on('websocket',ws=>{for(const [dir,key] of [['framereceived','incoming'],['framesent','outgoing']])ws.on(dir,e=>{try{con[key].push(JSON.parse(e.payload.toString()));}catch{}});});
 await p.addInitScript(()=>{window.mapNames={};const original=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...args){if(this.canvas.id==='chart'||this.canvas.id==='mini')window.mapNames[s]=(window.mapNames[s]||0)+1;return original.call(this,s,...args);};});
 return p;}
 const a=await page(ca),b=await page(cb);await a.goto(base,{waitUntil:'load'});await a.locator('#crewOnline:enabled').waitFor();
 console.log('Ready: desktop 3D + original city');await a.locator('#crewOnline').click();await a.locator('#crewNick').fill('Сапсан');await a.locator('#crewSubmit').click();
 await a.locator('#crewBadge:visible').waitFor({timeout:110000});await a.locator('#crewBadge').click();await a.locator('#crewRoom:visible').waitFor();
 const invite=await a.locator('#crewLink').inputValue(),code=await a.locator('#crewRoomCode').innerText();assert.ok(invite.includes('room='+code));assert.equal(await a.locator('#crewCount').innerText(),'1 / 8');await a.locator('#crewBack').click();
 await b.goto(invite,{waitUntil:'load'});await b.locator('#crewForm:visible').waitFor();assert.equal(await b.locator('#crewCode').inputValue(),code);
 assert.ok(await b.locator('#crewDialog').evaluate(el=>el.getBoundingClientRect().width<=innerWidth));await b.locator('#crewNick').fill('Ластівка');await b.locator('#crewSubmit').click();
 await b.locator('#crewBadge:visible').waitFor({timeout:110000});await b.locator('#crewBadge').click();await b.waitForFunction(()=>document.querySelector('#crewCount').textContent==='2 / 8');assert.match(await b.locator('#crewList').innerText(),/Сапсан/);await b.locator('#crewBack').click();console.log('Ready: independent mobile browser joined desktop invite. Both names in room.');
 await a.bringToFront();if(await a.locator('#resume').isVisible())await a.locator('#resume').click();await a.locator('#scene').focus();await a.keyboard.down('KeyW');await a.waitForTimeout(2500);await a.keyboard.up('KeyW');
 const ia=packet.get(a).incoming.find(m=>m.t==='welcome').id;
 const observed=packet.get(b).incoming.filter(m=>m.t==='frame').flatMap(m=>m.p.filter(row=>row[0]===ia));
 assert.ok(observed.length>1,'mobile received two or more live frames');assert.ok(observed.some(row=>Math.hypot(row[1]-observed[0][1],row[3]-observed[0][3])>2.5),'mobile saw desktop move more than 2.5 metres');
 await b.bringToFront();if(await b.locator('#resume').isVisible())await b.locator('#resume').click();await b.locator('#miniBtn').click();await b.waitForFunction(()=>window.mapNames['Сапсан']>0);await b.locator('#mapOverlay [data-close]').click();console.log('Ready: actual keyboard flight received by mobile and remote callsign is drawn on its map.');
 await b.locator('#crewBadge').click();await b.locator('#crewLeave').click();await a.locator('#crewBadge').click();await a.waitForFunction(()=>document.querySelector('#crewCount').textContent==='1 / 8');await a.locator('#crewLeave').click();
 assert.ok(await a.locator('#flightHUD').evaluate(el=>!el.hidden));assert.ok(await a.locator('#miniBtn').isVisible());assert.equal(new URL(a.url()).searchParams.has('room'),false);assert.deepEqual(errors,[]);console.log('Ready: leaving removes aircraft + room URL; solo still flies; no uncaught errors.');
 }finally{if(browser)await browser.close();if(app)await app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
