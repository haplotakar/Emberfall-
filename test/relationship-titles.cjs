// Pass a prior Android asset directory to seed an upgrade in the same origin.
const {webview,selectLatest,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(95000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const visible=()=>p.locator('#panel .pbody').innerText();
 const fit=async()=>{
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel[open],.pbody,.connectionInfo,.lifeDetail,.inCall,.phoneList,.smsName,.smsHistory,.handset .phead')]
      .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.scrollWidth-el.clientWidth]));
   assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const origin='https://appassets.androidplatform.net/';
 const serve=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 try{
   if(process.argv[2]){await p.route(origin+'**',serve);await p.reload();}
   await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),{setGender}=await import('./names.js');
     const {save}=await import('./store.js'),{memory}=await import('./world.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='Coffee at noon';cfg.player.name='Ren';setGender(cfg.player,'Male');cfg.populationTarget=4000;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     const id='guest0',card=cfg.cast[id]={...extraPerson(0),name:'Kaede Kuroda',role:'Ceramics student',relation:'partner',commitment:'engaged',sharedNumber:true,
        portrait:'anownia',style:'Wry',dere:'Tsundere',age:24,base:'work',routine:'day',goal:'social',interest:'pottery',personality:'A quiet observer with a dry sense of humor.'};
     setGender(card,'Female');
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'A morning in Tokyo',place:'home',time:'09:07',guests:[id],focus:[id]});
     memory(s,id,'Traveler said: Which café again?','witnessed');
     s.savedAt=Date.now();await save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',serve);
   await p.reload();await selectLatest(p);
   await hit('journal');await hit('characters');
   assert.match(await visible(),/Fiancée/);
   await hit('who:guest0');
   assert.match(await p.locator('.connectionInfo').innerText(),/Fiancée\s+Engaged · You’re her fiancé/);
   await fit();await shot(p,'Fiancee');
   await hit('mind:guest0');
   await p.locator('.lifeDetail:first-of-type summary').click();
   assert.match(await visible(),/Fiancée/);
   assert.equal(await p.locator('.bondSummary').innerText(),'You’re her fiancé');
   assert.match(await visible(),/Ren said: Which café again\?/);
   assert.doesNotMatch(await visible(),/Traveler said:/);
   await p.locator('.bondSummary').evaluate(x=>x.scrollIntoView({block:'center'}));
   await fit();await shot(p,'TitlesMemory');
   await hit('close');await hit('phone');
   assert.equal(await p.locator('.phoneRelation').innerText(),'Fiancée');
   await hit('sms:guest0');assert.match(await p.locator('.smsName').innerText(),/Fiancée/);
   await fit();await shot(p,'TitlesPhone');
   for(const [width,height] of [[320,568],[448,998],[840,350],[412,900]]){
      await p.setViewportSize({width,height});await fit();
   }
   await hit('close');await hit('journal');await hit('characters');await hit('who:guest0');await hit('change:guest0');
   const choices=await p.locator('[data-field=commitment] option').allTextContents();
   assert.deepEqual(choices,['Girlfriend · Dating','Fiancée · Engaged','Wife · Married']);
   await fit();
   for(const [stage,theirs,yours] of [['dating','Girlfriend','boyfriend'],['married','Wife','husband']]){
     await p.locator('[data-field=commitment]').selectOption(stage);
     await hit('mk:doneChar');
     await p.waitForFunction(async key=>{
       const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
       return s.config.cast.guest0.commitment===key;
     },stage);
     await p.reload();await selectLatest(p);
     await hit('journal');await hit('characters');await hit('who:guest0');
     const info=await p.locator('.connectionInfo').innerText();
     assert.ok(info.includes(theirs)&&info.includes('You’re her '+yours),info);
     await fit();await shot(p,theirs);
     await hit('mind:guest0');
     assert.match(await visible(),/Ren said: Which café again\?/);
     assert.doesNotMatch(await visible(),/Traveler said:/);
     if(stage==='dating'){
       await hit('close');await hit('journal');await hit('characters');await hit('who:guest0');await hit('change:guest0');
     }
   }
   console.log('Reciprocal titles, original memory attribution, previous saves, cast, card, phone and creator verified on narrow and wide screens.');
 }catch(e){await shot(p,'TitlesFailure');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
