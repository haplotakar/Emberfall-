const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false);
 p.setDefaultTimeout(50000);
 const hit=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const input=key=>p.locator('[data-field="'+key+'"]');
 const choose=label=>p.getByText(label,{exact:true}).and(p.locator('#answerList b')).first().click();
 const state=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 await hit('create');await hit('mk:preset:modern');
 for(const v of ['Japan','Tokyo','Shinjuku','A university district','Studio apartment','I live alone','University studies as an adult','Nobody yet','The arts scene','By train','Spring','An approaching festival','No'])await choose(v);
 await hit('mk:hero');await hit('mk:gender:Female');await input('name').fill('Aki');await hit('mk:cast');
 await hit('mk:sceneSetup');assert.ok(await p.locator('[data-act="mk:contactMode:text"]').isDisabled());
 await input('title').fill('The first text');await hit('mk:stories');await hit('mk:choose:phoneText');
 await hit('mk:addContact');await hit('mk:gender:Male');await input('name').fill('Taro');await input('role').fill('Writer');
 await hit('mk:doneChar');assert.equal(await input('contactId').inputValue(),'guest0');
 assert.equal(await input('title').inputValue(),'The first text');
 await input('contactLine').fill('Please meet me by the gate.');
 await hit('close');
 await untilSaved(p,async()=>(await (await import('./store.js')).getPref('setupDraft'))?.sc.contactLine==='Please meet me by the gate.');
 await p.reload();await hit('resumeSetup');assert.equal(await input('contactId').inputValue(),'guest0');
 await hit('mk:playDefault');await p.locator('.newNote').waitFor();
 await untilSaved(p,async()=>!!await (await import('./store.js')).getPref('active'));
 assert.equal((await state()).phone.book[0].text,'Please meet me by the gate.');
 assert.equal(await p.locator('#side .resident').count(),0);
 await hit('phone');await hit('sms:guest0');
 await p.locator('#smsInput').fill('Wait just a moment.');await hit('attachText:guest0');
 await p.locator('#input').fill('*I leap over a fence*');await p.locator('#send').click();
 await p.locator('.rollcard').waitFor();assert.match(await p.locator('.rollcard').innerText(),/Text to Writer · man/);
 assert.doesNotMatch(await p.locator('.rollcard').innerText(),/Taro/);
 assert.equal((await state()).phone.book.length,1);
 // Hold the real write open. The input is filled before the save, while
 // the text attachment is redrawn after the cancellation has committed.
 await p.evaluate(()=>{
   const proto=IDBObjectStore.prototype,put=proto.put;
   proto.put=function(...args){
     const result=put.apply(this,args);
     if(this.name==='scenes'){
       proto.put=put;
       window.holdingCancel=true;
       const hold=()=>{if(window.holdingCancel)this.get('missing').onsuccess=hold;};
       hold();
     }
     return result;
   };
 });
 await hit('cancelRoll');
 await p.waitForFunction(()=>window.holdingCancel);
 assert.equal(await p.locator('#input').inputValue(),'*I leap over a fence*');
 assert.equal(await p.locator('#app').getAttribute('aria-busy'),'true');
 await p.evaluate(()=>window.holdingCancel=false);
 await p.locator('.rollcard').waitFor({state:'hidden'});
 const cancelled=await state();
 assert.ok(!cancelled.pendingCheck);
 assert.equal(cancelled.phone.book.length,1);
 assert.equal(await p.locator('#input').inputValue(),'*I leap over a fence*');
 assert.match(await p.locator('#attached').innerText(),/Writer · man/);
 assert.doesNotMatch(await p.locator('#attached').innerText(),/Taro/);
 await p.locator('#send').click();await hit('manualRoll');await input('face').fill('14');await hit('enterRoll');
 await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).phone.book.length===3;});
 assert.equal((await state()).phone.book.filter(row=>row.text==='Wait just a moment.').length,1);
 await p.reload();await selectLatest(p);await hit('phone');await hit('sms:guest0');
 await p.locator('#smsInput').fill('Only drafted, never attached.');await hit('close');
 await p.locator('#input').fill('(I have a plan.)');await p.locator('#send').click();
 await p.locator('#story .thought').last().waitFor();
 const current=await state();assert.equal(current.phone.book.length,3);assert.doesNotMatch(JSON.stringify(current),/Only drafted/);
 await hit('phone');await hit('sms:guest0');assert.equal(await p.locator('#smsInput').inputValue(),'Only drafted, never attached.');
 await p.evaluate(()=>window.tryBack());await p.locator('.phoneTabs').waitFor();
 await p.evaluate(()=>window.tryBack());assert.equal(await p.locator('#panel[open]').count(),0);
 await hit('worlds');await hit('selectScene');await hit('startScene:'+current.id);await hit('fresh:'+current.id);await hit('mk:contactMode:call');
 await hit('mk:playDefault');await p.locator('.ringCard').waitFor();await hit('decline');await p.locator('#story .message').first().waitFor();
 await untilSaved(p,async()=>{
   const db=await import('./store.js'),id=await db.getPref('active');
   return (await db.loadStory(id))?.phone?.book?.[0]?.text==='Declined call';
 });
 assert.notEqual((await state()).id,current.id);
 assert.deepEqual((await state()).phone.book.map(row=>row.text),['Declined call']);
 await p.evaluate(async()=>{
   const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
   const cfg=generateWorld(blankConfig('fantasy'),fillWorld('fantasy',{}));cfg.player.name='Fae';
   const s=buildScene(cfg,sceneDefaults(cfg));s.id='forest';s.world='forest';await db.save(s);
 });
 await p.reload();await hit('saves:forest');await hit('load:forest');await p.locator('#story .message').first().waitFor();
 assert.equal(await p.locator('[data-act="phone"]').count(),0);
 await hit('worlds');await hit('selectScene');await hit('startScene:forest');await hit('scene:forest');
 assert.equal(await p.locator('.openingPhone').count(),0);await hit('mk:stories');
 assert.equal(await p.locator('[data-act="mk:choose:phoneText"]').count(),0);
 assert.deepEqual(errors,[]);await browser.close();
 console.log('No starting cast, creating sender, setup recovery, dice preview, cancel, one delivery, unsent drafts, back, fresh branch, and fantasy world isolation passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
