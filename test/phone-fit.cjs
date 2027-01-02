const {webview,selectLatest,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false);
 p.setDefaultTimeout(90000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const keyInput=p.locator('#smsInput');
 const settle=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok)))));
 const viewport=async(width,height)=>{
   await p.setViewportSize({width,height});await settle();
   const off=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel[open],.phoneList,.smsHistory,.phoneReview,.phead,.shareDecision,.smsCompose,.inCall,.phonePerson,#attached,.phoneChoices,#composer,#nav,header,#story')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className||el.id,el.clientWidth,el.scrollWidth]));
   assert.deepEqual(off,[],width+'x'+height+' '+JSON.stringify(off.slice(0,4)));
 };
 const check=async()=>{for(const [x,y] of [[448,998],[393,852],[360,644],[320,570],[932,430],[780,640],[820,1040],[1440,940],[448,998]])await viewport(x,y);};
 const original=await p.evaluate(async()=>{
    const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
    const {sceneDefaults,buildScene}=await import('./scenes.js'),{play}=await import('./engine.js'),db=await import('./store.js');
    const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone'}));
    cfg.title='Tokyo at first light';cfg.player.name='Ren';cfg.encounters='off';
    for(let i=0;i<64;i++)cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:true,name:i?'Friend '+i:'Mio-Seigetsu-Kurokawa-of-the-Hidden-Garden',role:'Journalist',relation:'friend',base:'market'};
    const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Contacts',guests:['guest1','guest2'],time:'10:05',place:'home',closed:true,contactMode:'text',contactId:'guest0',contactLine:'Take a look at this. '+'山'.repeat(845)});
    s.id='edge';s.world='world';s.savedAt=Date.now();
    const result=play(s,{sms:{id:'guest0',text:'<script>window.NOPE=true</script> 🐉\n'+'X'.repeat(1750)}}).s;
    db.readSave(JSON.stringify(result));await db.save(result);return result.phone.book[1].text;
 });
 await p.reload();await selectLatest(p);await check();await hit('phone');await check();
 const filter=p.locator('#findContact');assert.equal(await p.locator('.phonePerson:visible').count(),64);
 await filter.fill('garden');assert.equal(await p.locator('.phonePerson:visible').count(),1);
 await filter.fill('missing');await p.locator('#noContact').waitFor();
 await filter.fill('Mio');await hit('sms:guest0');await check();assert.equal(await p.locator('#sms-2 .smsWords').textContent(),original);
 assert.equal(await p.evaluate(()=>!!window.NOPE),false);
 await keyInput.fill('Y'.repeat(1800));await keyInput.focus();await p.evaluate(()=>window.onEmberKeyboard(true));
 for(const [x,y] of [[448,526],[393,420],[320,315],[824,286]]){
   await viewport(x,y);
   const v=await p.evaluate(()=>{
     const f=document.getElementById('smsInput'),a=document.querySelector('.smsHistory'),b=document.querySelector('.smsFooter button');
     return [f.getBoundingClientRect().bottom<=innerHeight,b.getBoundingClientRect().bottom<=innerHeight,a.clientHeight,a.scrollHeight-a.scrollTop-a.clientHeight];
   });assert.ok(v[0]&&v[1]&&v[2]>80&&Math.abs(v[3])<4,JSON.stringify([x,y,v]));
 }
 await p.evaluate(()=>window.onEmberKeyboard(false));await viewport(448,998);
 await hit('attachText:guest0');await check();await hit('detach');
 await hit('phone');await hit('sms:guest0');await hit('showText:2');await check();await hit('chooseViewer:2:guest1');await check();
 assert.doesNotMatch(await p.locator('#panel').innerText(),/Take a look/);
 await hit('close');await hit('phone');await hit('dial:guest0');await check();
 await p.locator('.inCall').waitFor();
 await hit('hangup');
 await p.locator('.inCall').waitFor({state:'detached'});
 const connected=await p.evaluate(async()=>{
   const db=await import('./store.js');
   return !!(await db.loadStory('edge')).phone.active;
 });
 assert.equal(connected,false);assert.deepEqual(errors,[]);
 console.log('64 contacts, contact search, literal markup, 1,800-character texts, phone keyboard anchoring, preview privacy and 9 screen sizes pass.');await browser.close();
})().catch(e=>{console.error(e,errors);process.exit(1)});
