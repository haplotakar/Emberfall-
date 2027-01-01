// Test the private app origin against the packaged modules. The Android
// service is scripted so no credentials or network access are needed.
const {webview,selectLatest,shot,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const box=key=>p.locator('[data-field="'+key+'"]');
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const names=async()=>{await hit('actions');await hit('characters');await hit('who:guest0');await hit('names:guest0');};
 const answer=async(i,text)=>{await wait(i+1);await finish(i,{text});await settled(i+1);};
 const fit=async()=>{
    for(const width of [320,360,412]){
       await p.setViewportSize({width,height:width===320?618:900});
       const problem=await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.nameEditor,.nameDirection,.nameExample,.pfoot,.nameDirectory,.nameDirectory button')]
            .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
       assert.deepEqual(problem,[]);
    }
 };
 p.setDefaultTimeout(24000);
 try{
   const {relatives,mom,sis,bro}=await import('./address-scene.mjs');
   const s=relatives();
   // The scene has default art, family roles and existing characters. No
   // names have been entered yet, matching a pre-update scene.
   await p.evaluate(async s=>{
     const db=await import('./store.js');
     (await import('./settings.js')).activate(s.config);
     s.id='names';s.savedAt=Date.now();s.notes='Do not replace the story.';
     const {sceneCards}=await import('./cast-links.js');
     await db.save(s);
     await db.saveWorldCast(s,null,sceneCards(s).map(c=>({...c,sceneOnly:false})));
   },s);
   await reload();
   await names();
   const directory=await p.locator('.nameDirectory').innerText();
   for(const term of ['Mom','Dad','Sis','Bro','my sister','my brother'])assert.ok(directory.includes(term));
   await fit();await shot(p,'Family-titles');
   await hit('cn:edit:'+mom);
   await hit('cn:pick:2');assert.equal(await box('nameDirect').inputValue(),'Mama');
   await box('nameAbout').fill('my mom');
   await fit();await shot(p,'Names-in-dialogue');
   await hit('cn:save');await p.locator('.nameDirectory').waitFor();
   await hit('cn:edit:'+bro);
   const options=()=>p.locator('.nameEditor .pills button').allTextContents();
   assert.deepEqual(await options(),['Bro','Brother','Big Bro','Little Bro']);
   await hit('cn:pick:1');assert.equal(await box('nameDirect').inputValue(),'Brother');
   await fit();await shot(p,'Brother');
   await hit('cn:list');await hit('cn:edit:'+sis);
   assert.deepEqual(await options(),['Sis','Sister','Big Sis','Little Sis']);
   await hit('cn:pick:2');
   assert.match(await p.locator('.nameExample').innerText(),/Hey, Big Sis!/);
   await fit();await shot(p,'Sister');
   await box('nameDirect').fill('Mi-chan');
   await box('namePrivate').check({force:true});
   await shot(p,'Private-nickname');
   await hit('cn:save');
   await p.locator('.nameDirectory').waitFor();
   await reload();
   const original=await state(),nick=original.config.cast.guest0.callNames;
   assert.equal(nick.length,2);
   assert.equal(original.time,s.time);assert.equal(original.turn,s.turn);
   assert.equal(original.config.cast[mom].name,'Reiko Kuroda');
   assert.equal(original.notes,'Do not replace the story.');
   await submit('Kaede, can you call your mom and invite her over?');
   await wait(1);
   const job=(await jobs())[0];
   const form=job.context.formsOfAddress.find(x=>x.person==='Reiko Kuroda');
   assert.equal(form.addressAs,'Mama');
   await answer(0,'*Kaede calls Reiko.* “Mom, can you come over?” *She listens a moment.* “Reiko’s on her way.”');
   const visit=await state(),row=visit.log.findLast(x=>x.who==='guest0');
   assert.match(row.text,/Kaede calls Reiko/);assert.match(row.text,/Mama, can you come over/);
   assert.match(row.text,/My mom’s on her way/);
   assert.equal(visit.people[mom].arrangements.at(-1).invitedBy,'guest0');
   assert.match(await p.locator('#suggestions .waitVisit').innerText(),/Kaede’s mom/);
   await shot(p,'Kaede-calls-mom');
   await p.locator('#suggestions .waitVisit').click();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('names')).people.guest2.arrangements.at(-1).status==='kept');
   await shot(p,'Mom-arrives');
   assert.match(await p.locator('#story').innerText(),/Kaede’s mom arrives/);
   await hit('actions');await hit('characters');await hit('editWorld');await hit('wc:names');
   await box('nameFrom').selectOption('guest0');
   await hit('cn:edit:'+sis);
   assert.equal(await box('nameDirect').inputValue(),'');
   await box('nameDirect').fill('Big Sis');await hit('cn:save');
   await p.locator('.nameDirectory').waitFor();
   await hit('cn:done');await hit('wc:names');await hit('cn:edit:'+sis);
   assert.equal(await box('nameDirect').inputValue(),'Big Sis');
   await reload();
   await names();await hit('cn:edit:'+sis);
   assert.equal(await box('nameDirect').inputValue(),'Mi-chan');
   assert.equal(await box('namePrivate').isChecked(),true);
   await hit('cn:reset');await hit('cn:save');
   await p.locator('.nameDirectory').waitFor();
   assert.equal((await state()).config.cast.guest0.callNames.length,1);
   await hit('cn:done');await hit('close');
   await hit('actions');await hit('plans');await hit('recordVisit');
   await box('visitCaller').selectOption('guest0');
   await box('visitor').selectOption('guest3');
   assert.equal(await box('visitor').locator('option:checked').textContent(),'Kaede’s dad');
   await hit('saveVisit');
   await p.locator('#suggestions .waitVisit').waitFor();
   const repaired=await state();
   assert.equal(repaired.people.guest3.arrangements.at(-1).invitedBy,'guest0');
   assert.equal(repaired.people.guest3.arrangements.at(-1).channel,'manual');
   assert.ok(!repaired.people.guest3.sharedNumber);
   assert.equal((await jobs()).length,1);assert.deepEqual(errors,[]);
   console.log('Family terms, name editing, call, arrival, private nicknames, default cast separation, reset, save and reload passed.');
 }catch(err){
   await shot(p,'Addressing-failed').catch(()=>{});
   console.error((await p.locator('body').innerText()).slice(-680),errors);
   throw err;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
