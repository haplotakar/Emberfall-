// Set up the family entirely in an older APK, then resume in the candidate.
// Neither a new scene nor a phone-number exchange should be required.
const {webview,selectLatest,shot,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const path=require('node:path'),assert=require('node:assert/strict');

(async()=>{
 const previous=process.argv[2];
 if(!previous)throw Error('Provide the extracted 0.3.26 assets.');
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,jobs,submit,wait,finish,settled,state}=controls(p);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(previous),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const panel=()=>p.locator('#panel').innerText();
 const box=k=>p.locator('[data-field="'+k+'"]');
 p.setDefaultTimeout(27000);
 try{
   await p.route(origin+'**',old);await p.reload();
   await p.evaluate(async()=>{
     if(!(await (await fetch('./app.js')).text()).includes('Emberfall 0.3.26'))throw Error('Incorrect starting version');
     const {blankConfig,extraPerson,activate}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.player.name='Ren';cfg.player.age=22;cfg.encounters='off';cfg.dice='story';cfg.populationSeed=284;cfg.populationTarget=1000;
     cfg.cast.guest0={...extraPerson(0),name:'Kaede Kuroda',age:21,sharedNumber:true,role:'Ceramics student',base:'work',routine:'day',goal:'social',route:'nia',resides:false,relation:'friend',style:'Wry',dere:'Tsundere',portrait:'anowelara'};
     const {sceneDefaults,buildScene}=await import('./scenes.js');
     const {familyCards,generateRelative,addRelative}=await import('./family.js');
     let s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'11:00',place:'home',guests:['guest0'],focus:['guest0']},null,true);
     for(const [role,name] of [['mother','Reiko Kuroda'],['brother','Sota Kuroda']]){
       const anchor=familyCards(s.config)[0];
       const card=generateRelative(s.config,anchor,role,role+'-before');
       card.name=name;card.routine='day';
       s=addRelative(s,{anchor:anchor.worldKey,role,card,address:'apartment',name:'Apartment '+role});
       activate(s.config);
     }
     s.id='before-names';s.savedAt=Date.now();s.notes='At the table.';
     await (await import('./store.js')).save(s);
   });
   await p.unroute(origin+'**',old);await reload();
   const initial=await state();
   assert.equal(initial.people.guest0.castTies.guest1.label,'my mother');
   assert.equal(initial.config.cast.guest0.callNames,undefined);
   await hit('player');await hit('names:player');await hit('cn:edit:guest0');
   await box('nameDirect').fill('Kae');await hit('cn:save');
   await p.locator('.nameDirectory').waitFor();
   await hit('cn:done');await hit('close');
   await hit('actions');await hit('characters');await hit('who:guest0');await hit('names:guest0');
   assert.match(await panel(),/Mom · my mom/);assert.match(await panel(),/Bro · my brother/);
   await hit('cn:edit:guest1');await hit('cn:pick:2');await hit('cn:save');
   await p.locator('.nameDirectory').waitFor();
   await reload();
   const saved=await state();
   assert.equal(saved.config.player.callNames[0].direct,'Kae');
   assert.equal(saved.config.cast.guest0.callNames[0].direct,'Mama');
   assert.equal(saved.time,initial.time);
   await submit('Kae, can you call your mom and invite her over?');
   await wait(1);
   const job=(await jobs())[0];
   assert.equal(job.context.invitationRequest.guest,'Reiko Kuroda');
   assert.equal(job.context.formsOfAddress[0].addressAs,'Mama');
   await finish(0,{text:'*Kaede dials her mother’s number.* “Hey Mom, why don’t you come over for lunch today?” *She listens.* “Yeah, around 1 PM works. See you then!” *She hangs up.* “All set! My mom’s coming over.”'});
   await settled(1);
   const scheduled=await state(),trip=scheduled.people.guest1.arrangements.at(-1);
   assert.equal(trip.invitedBy,'guest0');assert.equal(trip.arrival,780);
   assert.ok(trip.depart>scheduled.time);
   assert.match(await p.locator('#story').innerText(),/Hey Mama/);
   assert.ok(trip.host);
   // 0.3.27 saved the guest's agreement without a host reservation.
   await p.evaluate(async()=>{
     const db=await import('./store.js'),s=await db.loadStory('before-names');
     delete s.people.guest1.arrangements.at(-1).host;
     await db.save(s);
   });
   await reload();
   const chip=p.locator('#story .visitChip').last();
   assert.match(await chip.innerText(),/Kaede’s mom.*1:00 PM/);
   await hit('journal');
   assert.match(await panel(),/Kaede’s mom/);
   assert.doesNotMatch(await panel(),/Reiko Kuroda/);await hit('plans');
   assert.doesNotMatch(await panel(),/Reiko Kuroda/);
   await shot(p,'Lunch-plans');
   await hit('planEdit:guest1:780');assert.doesNotMatch(await panel(),/Reiko Kuroda/);
   await hit('plans');await hit('planCancel:guest1:780');assert.doesNotMatch(await panel(),/Reiko Kuroda/);
   await hit('plans');
   await p.locator('#panel .waitVisit').click();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('before-names')).people.guest1.arrangements.at(-1).status==='kept');
   await reload();
   const lunch=await state();
   assert.equal(lunch.time,780);assert.equal(lunch.notes,'At the table.');
   assert.equal(lunch.people.guest1.arrangements.length,1);
   assert.equal(lunch.people.guest1.arrangements[0].metAt,780);
   const story=await p.locator('#story').innerText();
   assert.match(story,/Kaede’s mom arrives/);
   assert.doesNotMatch(story,/Kaede Kuroda leaves/);
   assert.ok(lunch.people.guest1.arrangements[0].host);
   const attendees=await p.evaluate(async()=>{
     const s=await (await import('./store.js')).loadStory('before-names');
     return (await import('./world.js')).present(s);
   });
   assert.ok(attendees.includes('guest0')&&attendees.includes('guest1'));
   assert.equal(lunch.people.guest2.arrangements?.length||0,0);
   assert.equal(await p.evaluate(async()=>{
      const s=await (await import('./store.js')).loadStory('before-names');
      return (await import('./connections.js')).hasNumber(s,'guest1');
   }),false);
   await shot(p,'Lunch-arrival');
   assert.equal((await jobs()).length,1);
   assert.deepEqual(errors,[]);
   console.log('Old family links, player and speaker names, privacy in Plans and the 1 PM arrival survived the upgrade and reloads.');
 }catch(e){
   await shot(p,'Old-family-failed').catch(()=>{});
   console.error((await p.locator('body').innerText()).slice(-620),errors);
   throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
