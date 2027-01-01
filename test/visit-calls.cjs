// Call -> resume the background reply -> hang up -> reload while traveling.
// Then ask the new arrival to invite another guest. Everything stays on
// the test WebView origin. The bridge uses scripted model turns, no keys.
const {webview,shot,selectLatest,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const update=process.argv[2],origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(update),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const receive=async(index,text)=>{await wait(index+1);await finish(index,{text});await settled(index+1);};
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const fit=async()=>{
   const overflow=await p.evaluate(()=>{
     const onScreen=el=>el.getBoundingClientRect().width&&el.getBoundingClientRect().height;
     const outside=el=>{const b=el.getBoundingClientRect();return b.x< -1||b.right>innerWidth+1;};
     return [...document.querySelectorAll('.inCall,.inCall button,.visitChip,.smsCompose,.waitVisit,#panel[open] .agendaCard')]
       .filter(onScreen).filter(outside).map(el=>el.textContent);
   });
   assert.deepEqual(overflow,[]);
 };
 p.setDefaultTimeout(36000);
 try{
   const {city,a,b}=await import('./decision-scene.mjs');
   const s=city({target:1000,count:3,seed:284});
   s.room='kitchen';
   for(const [id,key] of [[a,'anowelara'],[b,'anownia']])s.config.cast[id].portrait=key;
   if(update){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async start=>{
     (await import('./settings.js')).activate(start.config);
     const db=await import('./store.js');
     start.id='old-scene';start.savedAt=Date.now();
     start.notes='Saved before the call.';
     if(!(await import('./phone.js')).dial(start,'guest0',true))throw Error('No connection');
     await db.save(start);
   },s);
   if(update)await p.unroute(origin+'**',old);
   await reload();
   const input=p.locator('#input');
   await hit('inviteHere:call');
   assert.match(await input.inputValue(),/come over here now/i);
   await input.fill('Could you come over? (I hope she says yes)');
   await hit('inviteHere:call');
   assert.match(await input.inputValue(),/I hope she says yes/);
   assert.equal((await jobs()).length,0);
   await p.locator('#send').click();await wait(1);
   const job=(await jobs())[0].context;
   assert.match(job.plansWithPlayer.tentative.where,/Kitchen/);
   assert.doesNotMatch(JSON.stringify(job),/I hope she says yes/);
   await finish(0,{text:'I’m on my way. Leave the kettle on for me.'});
   await reload();await settled(1);
   const before=await state(),trip=before.people[a].arrangements[0];
   assert.equal(trip.visit,true);assert.equal(trip.room,'kitchen');
   assert.equal(trip.status,'confirmed');assert.ok(before.time<trip.arrival);
   assert.equal(before.notes,'Saved before the call.');
   assert.equal((await jobs()).length,1);
   const chip=p.locator('#story .visitChip').last();
   assert.match(await chip.innerText(),/On the way.*ETA.*Kitchen/s);
   for(const width of [320,340,375,412]){
      await p.setViewportSize({width,height:900});await fit();
   }
   await shot(p,'Call-accepted');
   await hit('hangup');
   await untilSaved(p,async()=>{const db=await import('./store.js');return !(await db.loadStory('old-scene')).phone.active;});
   await reload();
   await p.locator('#suggestions .waitVisit').waitFor();await fit();
   await shot(p,'Waiting');
   await chip.click();await fit();await shot(p,'Arrivals');
   await p.locator('#panel .waitVisit').click();
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('old-scene')).people.guest0.arrangements[0].status==='kept';});
   const first=await state();
   assert.equal(first.people[a].arrangements[0].metAt,trip.arrival);
   assert.equal(first.time,trip.arrival);
   assert.equal(await p.locator('#suggestions .waitVisit').count(),0);
   await submit('Kaede, can you call Faye and ask her to come over?');
   await receive(1,'*Kaede calls Faye and asks her to join us.* “She’s on her way. She’ll be here in fifteen minutes.”');
   let second=await state();
   assert.equal(second.people[b].arrangements[0].invitedBy,a);
   assert.equal(second.people[b].arrangements[0].arrival,first.time+15);
   await shot(p,'Friend-invited');
   await hit('regenerate');
   await receive(2,'*She puts down her phone.* “No answer. It went to voicemail.”');
   assert.equal((await state()).people[b].arrangements?.length||0,0);
   assert.equal(await p.locator('#suggestions .waitVisit').count(),0);
   await hit('regenerate');
   await receive(3,'*She taps Faye’s number and asks her to come over.* “She said yes. Give her ten minutes.”');
   await reload();
   await p.locator('#suggestions .waitVisit').click();
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('old-scene')).people.guest1.arrangements[0].status==='kept';});
   second=await state();
   assert.equal(second.people[b].arrangements.length,1);
   assert.equal(second.people[b].lastRoom,'kitchen');
   assert.equal(second.people[a].lastRoom,'kitchen');
   assert.equal(second.log.filter(r=>r.text==='Faye arrives.').length,1);
   await shot(p,'Here');
   await hit('phone');await hit('sms:guest2');
   await hit('inviteHere:text');
   assert.match(await p.locator('#smsInput').inputValue(),/come over here now/i);
   await hit('mobile:drop:guest2');await hit('mobile:reply:guest2');await receive(4,'I’ll head over now. Is there anything I should bring?');
   await hit('phone');await hit('sms:guest2');await fit();
   await p.locator('#panel .visitChip').waitFor();
   await shot(p,'Text-invitation');
   assert.equal((await jobs()).length,5);
   assert.deepEqual(errors,[]);
   console.log('Upgraded an active call, resumed once, traveled, reloaded, met both guests, regenerated twice and sent an editable text invitation.');
 }catch(err){
   await shot(p,'Visit-failed').catch(()=>{});
   console.error('Last screen:',(await p.locator('body').innerText()).slice(-673),errors);
   throw err;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
