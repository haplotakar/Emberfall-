// The same timeline moves from the old Android app through all three
// play modes. Campaign actions and their rolls must never order AI replies.
const {webview,selectLatest,shot,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const prior=process.argv[2];
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,state,jobs,submit}=controls(p);
 const field=k=>p.locator('[data-field="'+k+'"]');
 const visible=k=>p.locator('[data-act="'+k+'"]:visible').last();
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(prior),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const ready=async()=>{
   await p.locator('#panel').waitFor({state:'hidden'});
   await p.locator('.diceStage').waitFor({state:'hidden'});
   await p.locator('#app[aria-busy]').waitFor({state:'hidden'});
 };
 const manual=async face=>{
   await hit('manualRoll');await field('face').fill(String(face));await hit('enterRoll');await ready();
   await p.locator('.rollRequest').waitFor({state:'hidden'});
 };
 const snap=async name=>{
   await shot(p,name);
   const wide=await p.evaluate(()=>[...document.querySelectorAll('.questStrip,.questStats,.questTactics,.questMove,.questBanner,.pfoot,.pbody')]
      .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className));
   assert.deepEqual(wide,[],name);
 };
 p.setDefaultTimeout(49000);
 try{
   if(prior){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async prior=>{
     if(prior&&!(await (await fetch('./app.js')).text()).includes('Emberfall 0.3.29'))throw Error('Incorrect starting version');
     const {blankConfig,extraPerson}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.player.name='Ren';cfg.encounters='off';cfg.dice='ask';cfg.populationSeed=284;cfg.populationTarget=1000;
     cfg.cast.guest0={...extraPerson(0),name:'Kaede Kuroda',age:22,sharedNumber:true,role:'Student',base:'work',routine:'day',goal:'social',route:'nia',relation:'friend',portrait:'anowelara'};
     const {sceneDefaults,buildScene}=await import('./scenes.js');
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'11:00',place:'home',guests:['guest0']},null,true);
     delete s.config.playStyle;
     s.id='pre-campaign';s.world='coast';s.savedAt=Date.now();s.notes='Bring a ribbon.';
     await (await import('./store.js')).save(s);
   },!!prior);
   if(prior)await p.unroute(origin+'**',old);
   await reload();
   const start=await state();
   assert.equal(await p.locator('.questStrip,.questChip').count(),0);
   await hit('actions');await hit('camp:style');
   assert.equal(await p.locator('.questPicked').count(),1);
   await snap('Play-mode');await hit('camp:style:adventure');
   await visible('camp:prepare:ferry').waitFor();await snap('Campaigns');
   await hit('camp:prepare:ferry');await field('questPath').selectOption('envoy');
   assert.equal(await field('questPath').locator('[value=weaver]').count(),0);
   await field('questPartner').selectOption('guest0');await snap('Prepare');
   await hit('camp:start:ferry');await ready();
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('pre-campaign')).campaign);
   const first=await state();
   assert.equal(first.campaign.partner,'guest0');assert.equal(first.campaign.path,'envoy');
   assert.equal(first.config.romance,start.config.romance);
   await hit('camp:open');await visible('camp:act:together').waitFor();await hit('camp:act:travel');await ready();
   await p.locator('.questStrip').getByText(/Investigate/).waitFor();
   await hit('camp:act:search');await visible('manualRoll').waitFor();
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('pre-campaign')).pendingCheck);
   const preview=await state();assert.equal(preview.campaign.phase,'trail');
   await reload();await snap('Check');await manual(14);
   await p.locator('.questPips').first().waitFor();
   await snap('Adventure');
   await hit('camp:open');await snap('Encounter');
   await p.setViewportSize({width:320,height:632});await snap('Narrow');
   await hit('camp:act:appeal');await manual(8);
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('pre-campaign')).campaign.fight.actions===2);
   const battle=await state();
   assert.ok(await p.evaluate(()=>{
     const el=document.querySelector('#location .eyebrow'),b=el.getBoundingClientRect();
     return b.top>=document.querySelector('header').getBoundingClientRect().bottom&&el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
   }),'World selector should stay visible and tappable above a two-line place name');
   await snap('Narrow-chat');
   await hit('worlds');await hit('camp:style');await hit('camp:style:hybrid');await visible('camp:pause').waitFor();
   await hit('camp:pause');await ready();
   await p.locator('.questChip').filter({hasText:'Resume campaign'}).waitFor();
   await submit('(Where did the ferry go?)');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('pre-campaign')).log.some(x=>x.text.includes('ferry go')));
   await reload();const paused=await state();
   assert.equal(paused.config.playStyle,'hybrid');assert.ok(paused.campaign.paused);
   assert.deepEqual(paused.campaign.fight,battle.campaign.fight);
   await hit('camp:open');await hit('camp:pause');await ready();
   await p.setViewportSize({width:412,height:900});await snap('Hybrid');
   await submit('/guard');await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('pre-campaign')).campaign.fight.guard);
   assert.equal((await state()).campaign.fight.actions,1);
   await hit('camp:open');await hit('camp:act:maneuver');await manual(20);
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('pre-campaign')).campaign.phase==='choice');
   await hit('camp:open');await snap('Decision');await hit('camp:act:choose0');await ready();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('pre-campaign')).campaign.decisions.length===1);
   const chapter2=await state();
   assert.equal(chapter2.coins,start.coins+5);assert.equal(chapter2.notes,start.notes);
   await hit('worlds');await hit('camp:style');await hit('camp:style:life');
   // Closing the chooser starts a turn. Wait for the mode and its
   // matching checkpoint to commit before destroying this document.
   await ready();
   await untilSaved(p,async()=>{
     const db=await import('./store.js');
     return (await db.loadStory('pre-campaign')).config.playStyle==='life';
   });
   const [modePoint]=await p.evaluate(async()=>(await import('./store.js')).checkpointList('pre-campaign'));
   assert.equal(modePoint.turn,chapter2.turn);
   assert.equal(modePoint.label,'Before · Play mode');
   await reload();
   const life=await state();
   assert.equal(life.config.playStyle,'life');assert.equal(life.people.guest0.relation,start.people.guest0.relation);
   assert.deepEqual(life.campaign,chapter2.campaign);
   assert.equal(await p.locator('.questStrip,.questChip').count(),0);
   await hit('actions');await hit('checkpoint');await hit('recover:0');
   await untilSaved(p,async()=>(await (await import('./store.js')).getPref('active'))!=='pre-campaign');
   const branch=await state();
   assert.equal(branch.config.playStyle,'hybrid');
   assert.equal(branch.turn,chapter2.turn);
   assert.deepEqual(branch.campaign,chapter2.campaign);
   const source=await p.evaluate(async()=>(await import('./store.js')).loadStory('pre-campaign'));
   assert.equal(source.config.playStyle,'life');
   assert.equal(source.turn,life.turn);
   assert.equal((await jobs()).length,0);assert.deepEqual(errors,[]);
   console.log('Older save, play styles, companion, manual d20, hybrid downtime, typed guard, branching, progress, reload and Rewind passed.');
 }catch(e){
   await shot(p,'Failed').catch(()=>{});console.error((await p.locator('body').innerText()).slice(-620),errors);throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
