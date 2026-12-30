// Run the APK assets in a narrow WebView-shaped browser. The injected
// Android bridge records requests in this tab and never contacts a model.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function bridge(){
 localStorage.setItem('openrouter.model','test/actor');
 localStorage.setItem('dialogue.backend','openrouter');
 const start=(key,sys,event,model,secret)=>{
   if(secret||model!=='test/actor')throw Error('unexpected credentials');
   const jobs=JSON.parse(sessionStorage.storyJobs||'[]');
   jobs.push({key,sys,body:JSON.parse(event)});
   sessionStorage.storyJobs=JSON.stringify(jobs);return '';
 };
 window.EmberNative={hasModel:()=>false,hasApiKey:k=>k==='openrouter',saveApiKey:()=>false,forgetApiKey:()=>false,
   startReply:start,startCharacterReply:start,readReply:k=>sessionStorage[k]||'pending',
   ackReply:k=>{sessionStorage.removeItem(k);sessionStorage.done=String(1+Number(sessionStorage.done||0));},
   abortReply:k=>sessionStorage.removeItem(k)};
}
(async()=>{
 const {page:p,browser}=await webview(bridge,false);
 p.setDefaultTimeout(90000);
 const hit=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const jobs=()=>p.evaluate(()=>JSON.parse(sessionStorage.storyJobs||'[]'));
 const body=()=>p.locator('#panel .pbody').innerText();
 const read=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const fit=async()=>{
    const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#story,.outreach,.pbody,.promiseCard,.heartMeters,.evidence')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id||el.tagName));
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const result=async(n,text)=>{
   await p.waitForFunction(n=>JSON.parse(sessionStorage.storyJobs||'[]').length===n,n);
   const entry=await p.evaluate(([n,text])=>{
     const job=JSON.parse(sessionStorage.storyJobs)[n-1];
     sessionStorage[job.key]=JSON.stringify({model:'test/actor',id:'gen-fixture-'+n,text});return job;
   },[n,text]);
   await p.waitForFunction(n=>Number(sessionStorage.done)>=n,n);
   await p.waitForFunction(()=>!document.querySelector('#app.busy'));
   return entry.body;
 };
 const setup=async(mode)=>{
    await p.evaluate(async mode=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),db=await import('./store.js');
     const {advance}=await import('./world.js'),{play}=await import('./engine.js');
     const {replaceLine}=await import('./provider.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='A summer in Tokyo';cfg.encounters='off';cfg.dice='story';cfg.player.name='Ren Hayashi';
     const id='guest0';
     cfg.cast[id]={...extraPerson(0),sharedNumber:true,name:'Kaede Kuroda',role:'Artist',relation:'friend',goal:'social',base:'work',routine:'day',style:'Wry',dere:'Tsundere',portrait:'anownia'};
     const opening=mode==='call'?'I’ll call you later.':'Would you meet me at the garden at 3?';
     let s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'The garden gate',place:'home',time:'11:00',guests:[],contactMode:'text',contactId:id,contactLine:opening});
     if(mode==='text'){
       s=play(s,{sms:{id,text:'Yes. See you there!'}}).s;
       const r=play(s,{sms:{id,text:'Thanks. My favorite color is teal. I’ll introduce you to my sister sometime.'}},()=>.9,true);
       s=r.s;replaceLine(s,r.requests[0],'I’d love that. We should go shopping this weekend.',{backend:'openrouter',model:'test/actor'});
       advance(s,910-s.time,false);
     }else advance(s,750-s.time,false);
     if(s.outreach?.channel!==mode)throw Error('Missing invitation for '+mode);
     s.savedAt=Date.now();await db.save(s);
    },mode);
    await p.reload();await selectLatest(p);await p.locator('.outreach').waitFor();
 };
 await setup('text');
 assert.equal((await jobs()).length,0);assert.match(await p.locator('.outreach').innerText(),/1 OpenRouter reply/);
 await fit();await shot(p,'CharacterContact');
 await p.setViewportSize({width:320,height:660});await fit();
 await p.locator('#input').fill('An unsent scene draft.');
 await hit('acceptContact:guest0:910');
 await p.waitForFunction(()=>JSON.parse(sessionStorage.storyJobs||'[]').length===1);
 assert.equal((await read()).phone.book.length,5);
 await p.reload();await selectLatest(p);
 const ctx=await result(1,'I’m at the garden’s main gate, by the clock. Are you close?');
 assert.equal(ctx.initiative,true);assert.match(ctx.reasonToSpeak,/precise spot/);
 assert.equal(ctx.currentMeeting.status,'waiting');assert.equal(ctx.event,'');
 assert.equal((await jobs()).length,1);assert.equal((await read()).phone.book.length,6);
 await hit('journal');await hit('promises');
 assert.equal(await p.locator('.promiseCard').count(),2);
 assert.match(await body(),/sister/);assert.match(await body(),/shopping/);await fit();
 await p.setViewportSize({width:412,height:900});await shot(p,'Promises');
 await p.locator('.promiseCard').filter({hasText:'sister'}).click();
 await hit('sms:guest0:4');
 await p.locator('#sms-4').waitFor();assert.match(await p.locator('#sms-4').innerText(),/my sister/);
 await hit('close');await hit('journal');await hit('promises');
 await p.locator('.promiseCard').filter({hasText:'sister'}).click();
 await hit('editPromise:guest0:1:');
 await p.locator('[data-field=words]').fill('I’ll introduce you to my sister at the summer festival.');
 await hit('storePromise:guest0:1:');
 await p.locator('.promiseCard').filter({hasText:'summer festival'}).click();
 await hit('finishPromise:guest0:3::kept');
 await p.locator('#promisePast summary').click();assert.match(await body(),/Kept/);
 assert.equal((await read()).people.guest0.promises.find(a=>a.key===3).status,'kept');
 await hit('newPromise:');
 await p.locator('[data-field=by]').selectOption('npc');
 await p.locator('[data-field=words]').fill('I’ll bring the old photo album tomorrow.');
 await hit('storePromise:::');
 await p.locator('.promiseCard').filter({hasText:'photo album'}).click();
 await hit('finishPromise:guest0:4::remove');await p.locator('#promisePast').waitFor();
 assert.doesNotMatch(await body(),/album/);
 await hit('close');await hit('journal');await hit('characters');await hit('who:guest0');await hit('mind:guest0');
 assert.equal(await p.locator('.bondSummary:visible').count(),0);
 await p.locator('.lifeDetail:first-of-type summary').click();
 assert.equal(await p.locator('.bondSummary:visible').count(),1);
 assert.equal(await p.locator('.lifeDetail meter,.heartMeters').count(),0);
 assert.doesNotMatch((await p.locator('.lifeDetail').allTextContents()).join(' '),/\d+ trust|trust \d+|attraction \d+/i);
 await p.locator('.bondSummary').evaluate(el=>el.scrollIntoView({block:'center'}));await fit();await shot(p,'RelationshipMemory');
 await p.locator('.evidence summary').click();assert.match(await body(),/favorite color is teal/);
 await p.setViewportSize({width:320,height:650});await fit();
 await hit('promises:guest0');await p.locator('#promisePast summary').click();await fit();
 assert.match(await body(),/summer festival/);
 await hit('close');await hit('settings');
 await p.locator('[data-field=contactPace]').selectOption('off');await hit('saveSettings');
 assert.equal((await read()).contactPace,'off');assert.equal((await jobs()).length,1);
 await p.setViewportSize({width:412,height:900});
 await setup('call');await p.locator('#input').fill('A draft to restore.');
 assert.equal((await jobs()).length,1);assert.equal((await read()).phone.active,undefined);
 await hit('acceptContact:guest0:750');
 const call=await result(2,'I promised I’d call. Do you have a minute?');
 assert.equal(call.kind,'call');assert.match(call.reasonToSpeak,/call you promised/);
 assert.equal((await read()).phone.active.id,'guest0');
 await hit('hangup');await p.locator('#app.onCall').waitFor({state:'detached'});
 assert.equal(await p.locator('#input').inputValue(),'A draft to restore.');
 await setup('call');
 await hit('passContact:guest0:750');await p.locator('.outreach').waitFor({state:'detached'});
 assert.equal((await jobs()).length,2);assert.equal((await read()).phone.active,undefined);
 await p.reload();await selectLatest(p);assert.equal(await p.locator('.outreach').count(),0);
 assert.equal((await jobs()).length,2);await fit();
 await browser.close();assert.deepEqual(errors,[]);
 console.log('First contact, pending resume, no unsolicited model requests, phone draft, personal memory, promises, journal corrections and 320 px layouts verified.');
})().catch(e=>{console.error(e,errors);process.exit(1);});
