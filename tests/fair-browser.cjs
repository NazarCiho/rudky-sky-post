/* Verifies actual walking entrances, the visible festival prompt and its keyboard/touch action. */
const {chromium}=require('playwright'),{once}=require('node:events'),assert=require('node:assert/strict');
(async()=>{
 let app,b;
 try{
  let url=process.argv[2]; if(!url){app=(await import('../server.mjs')).createFlightServer(); app.server.listen(0,'127.0.0.1'); await once(app.server,'listening'); url='http://127.0.0.1:'+app.server.address().port+'/';}
  b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,proxy:process.env.QA_USE_PROXY&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const mobile of [false,true]){
   const ctx=await b.newContext(mobile?{viewport:{width:360,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1152,height:710}});
   const p=await ctx.newPage();p.setDefaultTimeout(60000); const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const button=p.locator('#fairTool'),prompt=p.locator('#fairHow'),score=()=>p.evaluate(()=>RudkyMetrics().partyScore);
   async function facing(){
    await button.waitFor({state:'visible'});
    await p.waitForFunction(()=>{const s=RudkyMetrics(),a=PostShared.actor(1,Date.now()/1000),yaw=Math.atan2(a.x-s.x,-(a.z-s.z)),d=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));return s.rig==='walk'&&s.festival.eligible!=null&&Math.abs(d)<.095&&document.querySelector('#fairTool').dataset.ready==='true';});
    assert.ok(await button.isVisible());assert.match(await prompt.innerText(),mobile?/Торкнись/:/F · запустити/);
   }
   await p.goto(url);await p.locator('#startWalk:enabled').click();await facing();await p.waitForFunction(()=>RudkyMetrics().region.cells>0);
   if(process.env.QA_SHOTS)await p.screenshot({path:process.env.QA_SHOTS+'/'+(mobile?'Rudky-Fair-Phone':'Rudky-Fair-Desktop')+'.jpg',type:'jpeg',quality:88});
   const s=await score();if(mobile)await button.tap();else{await p.locator('#scene').focus();await p.keyboard.press('KeyF');}
   await p.waitForFunction(s=>RudkyMetrics().partyScore===s+1,s);
   await p.locator('#scene').focus();await p.keyboard.press('KeyG');await button.waitFor({state:'hidden'});assert.notEqual(await p.evaluate(()=>RudkyMetrics().rig),'walk');
   await p.locator('#atlasDock').click();await p.locator('#regStation').selectOption('0');await p.locator('#toStation').click();await facing();
   assert.deepEqual(errors,[]);console.log(mobile?'Portrait touch':'Desktop keyboard','→ NPC centered on both entrances, visible action, star credited, flight prompt hidden.');await ctx.close();
  }
 }finally{if(b)await b.close();if(app)await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
