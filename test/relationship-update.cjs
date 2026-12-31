// Optional argument: extracted assets of the last version, for a true
// old-build save. Everything after the first reload runs the new release.
const {webview,untilSaved,selectLatest,errors,shot}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(45000);
 const {hit,state,jobs,wait,finish,settled,submit,queue}=controls(p);
 const id='guest0',card=async()=>{await hit('journal');await hit('characters');await hit('who:'+id);};
 const info=()=>p.locator('.connectionInfo').innerText();
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const fit=async()=>{
    const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel[open],.pbody,.connectionInfo,.recordBond,.datingChip')]
       .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id));
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async legacy=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),{setGender}=await import('./names.js');
     const {save}=await import('./store.js'),{play}=await import('./engine.js');
     const {perform}=await import('./performance.js'),{replaceLine}=await import('./provider.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='A day in Tokyo';cfg.player.name='Ren';setGender(cfg.player,'Male');cfg.populationTarget=1000;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';cfg.populationSeed=341;
     const id='guest0',card=cfg.cast[id]={...extraPerson(0),name:'Kaede Kuroda',role:'Resident',relation:'stranger',sharedNumber:true,
        portrait:'anownia',style:'Wry',dere:'Tsundere',age:19,base:'work',routine:'day',goal:'social',interest:'pottery',route:'nia'};
     setGender(card,'Female');
     let s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Coffee for two',place:'home',time:'11:00',guests:[id],focus:[id],romance:'natural'},null,true);
     Object.assign(s.people[id],{met:true,introduced:s.time,knownName:'Ren',trust:37,affection:6});
     if(legacy){
       for(const [line,response] of [['What did you want to tell me?','I’m in love with you, Ren.'],['Will you be my girlfriend?','Yes, I’d love to be your girlfriend.']]){
         const result=play(s,{text:line,target:id},()=>.9,true);s=result.s;
         const r=result.requests[0],{text,beats}=perform(response,s,id,false);
         replaceLine(s,r,text,{backend:'openrouter'},beats);
       }
       if(s.people[id].dating||s.people[id].loveDeclaredAt!=null)throw Error('Expected an unrecognized agreement in the previous version');
     }
     s.id='coffee';s.world='tokyo';s.savedAt=Date.now();await save(s);
   },!!process.argv[2]);
   if(process.argv[2])await p.unroute(origin+'**',old);
   await reload();await card();
   assert.match(await info(),/Acquaintance\s+Curious/);
   const original=await state();
   await fit();await shot(p,'KaedeProfile');
   if(process.argv[2]){
     await hit('reviewHistory:'+id);
     assert.equal(await p.locator('.bondEvidence blockquote').count(),3);
     await fit();await shot(p,'KaedeReview');
     await hit('confirmHistory:'+id);
     await p.locator('.connectionInfo b').filter({hasText:'Girlfriend'}).waitFor();
     assert.match(await info(),/Strong feelings/);
     assert.equal((await state()).people[id].togetherSince,original.time-1);
     assert.equal((await jobs()).length,0);
     await hit('close');await hit('actions');await hit('undo');await card();
     assert.match(await info(),/Acquaintance\s+Curious/);
   }
   await hit('recordRelationship:'+id);
   await fit();await shot(p,'RecordRelationship');
   await p.setViewportSize({width:320,height:568});await fit();
   await hit('who:'+id);assert.match(await info(),/Acquaintance/);await fit();
   await p.setViewportSize({width:412,height:900});
   await hit('recordRelationship:'+id);await hit('recordDating:'+id);
   await p.locator('.connectionInfo b').filter({hasText:'Girlfriend'}).waitFor();
   assert.match(await info(),/Girlfriend\s+Dating · You’re her boyfriend/);
   await fit();await shot(p,'KaedeDating');
   assert.equal((await jobs()).length,0);
   const fixed=await state();
   assert.equal(fixed.time,original.time);assert.equal(fixed.people[id].dating,true);
   assert.deepEqual(fixed.config.cast[id],original.config.cast[id]);
   await hit('close');await hit('actions');await hit('undo');
   await card();assert.match(await info(),/Acquaintance\s+Curious/);await hit('close');
   console.log('Repaired an existing scene, checked the two titles and undid the correction.');
   await submit('What are you feeling right now?');await wait(1);
   await finish(0,{text:'Kaede: *She looks up.* “Ren, I’ve fallen in love with you. I wanted you to hear it from me.”'});await settled(1);
   const chip=p.locator('#story .datingChip').last();
   assert.match(await chip.innerText(),/Confessed feelings/);
   await chip.click();assert.match(await info(),/Confessed feelings\s+Strong feelings/);await hit('close');
   await submit('*I take her hand.* Kaede, will you be my girlfriend?');await wait(2);
   assert.equal((await state()).people[id].dating,false);
   assert.match((await jobs())[1].context.outcome,/start dating/);
   await p.reload();await finish(1,{text:'Kaede: “Absolutely! I want to be your girlfriend.”'});await selectLatest(p);await settled(2);
   assert.equal((await jobs()).length,2);assert.match(await chip.innerText(),/Started dating/);
   await fit();await shot(p,'KaedeAnswer');
   await reload();await card();assert.match(await info(),/Girlfriend\s+Dating · You’re her boyfriend/);await hit('close');
   await hit('regenerate');await wait(3);await finish(2,{text:'Kaede: “I’m not ready yet.”'});await settled(3);
   await card();assert.match(await info(),/Confessed feelings/);await hit('close');
   assert.equal((await state()).people[id].dating,false);
   await hit('regenerate');await wait(4);await finish(3,{text:'Kaede: “Of course I will!”'});await settled(4);
   await reload();await card();assert.match(await info(),/Girlfriend\s+Dating · You’re her boyfriend/);
   await fit();await shot(p,'KaedeConfirmed');await hit('close');
   await submit('What would you like to do together?');await wait(5);
   assert.match((await jobs())[4].context.relationship,/girlfriend.*boyfriend/);
   await finish(4,{text:'Kaede: “Tea in the garden?”'});await settled(5);
   assert.equal((await state()).people[id].dating,true);
   assert.deepEqual(errors,[]);
   console.log('Verified background delivery, refresh, reroll in both directions and next model context.');
   // Recover the earlier turn, leaving the accepted version in its own save.
   await hit('actions');await hit('checkpoint');
   const rewind=p.locator('#panel [data-act^="recover:"]').filter({hasText:'Turn '+(original.turn+1)}).first();
   await rewind.click();
   await untilSaved(p,async()=>{const db=await import('./store.js'),id=await db.getPref('active');return id&&id!=='coffee';});
   const branch=await state();
   assert.notEqual(branch.id,original.id);
   assert.equal(branch.turn,original.turn+1);
   assert.equal(branch.people[id].dating,false);
   assert.ok(branch.people[id].loveDeclaredAt!=null);
   await card();assert.match(await info(),/Confessed feelings/);await hit('close');
   await queue(id,'Can we make it official?');await submit('');await wait(6);
   assert.equal((await jobs())[5].context.kind,'text');
   await finish(5,{text:'Yes, Ren. I’ve wanted this for years.'});await settled(6);
   const copy=await state();assert.equal(copy.people[id].dating,true);
   assert.equal(copy.people[id].relationshipTalk.answers.dating.channel,'text');
   await hit('phone');await hit('sms:'+id);
   assert.match(await p.locator('.smsName').innerText(),/Girlfriend/);
   assert.match(await p.locator('#panel .datingChip').last().innerText(),/Started dating/);
   await fit();await shot(p,'KaedeText');await hit('close');
   const first=await p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory('coffee');});
   assert.equal(first.people[id].relationshipTalk.answers.dating.channel,'room');
   console.log('Rewind kept the original scene. A text agreement on the new branch changed the phone contact and the card.');
 }catch(err){
   console.error(err,errors,(await p.locator('body').innerText()).slice(-800));throw err;
 }finally{await browser.close();}
})().catch(()=>{process.exitCode=1;});
