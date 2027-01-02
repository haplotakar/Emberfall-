// Interrupt the same IndexedDB transaction that records a model job. The
// scripted service counts every start, acknowledgement and cancellation.
const {webview,selectLatest,shot,errors}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 const {jobs,wait,hit,submit,queue,state,finish,settled}=controls(p);
 const {city}=await import('./decision-scene.mjs');
 const story=city({guests:['guest0'],target:1000,seed:284});
 p.setDefaultTimeout(48000);
 const saved=()=>p.locator('#saveProblem').waitFor({state:'hidden'});
 const blocked=()=>p.locator('#saveProblem').waitFor();
 const failWrites=flag=>p.evaluate(flag=>{window.failSave=flag;},flag);
 const spends=async(starts,acks)=>{
   assert.equal((await jobs()).length,starts);
   assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.ack||'[]').length),acks);
 };
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const history=()=>p.evaluate(async()=>{
   const db=await import('./store.js');
   return (await db.checkpoints(await db.getPref('active'))).map(q=>q.turn);
 });
 const again=async()=>{await failWrites(false);await hit('saveAgain');await saved();};
 try{
   await p.evaluate(async s=>{
     s.id='winter';s.world='river';s.savedAt=Date.now();
     await (await import('./store.js')).save(s);
   },story);
   await reload();
   await p.evaluate(()=>{
     const put=IDBObjectStore.prototype.put;
     window.failures=0;
     IDBObjectStore.prototype.put=function(...args){
       if(window.failSave&&this.name==='library'){
          window.failures++;
          throw new DOMException('Test full','QuotaExceededError');
       }
       return put.apply(this,args);
     };
     window.EmberNative.exportSave=data=>window.backup=JSON.parse(data);
   });
   await failWrites(true);
   await submit('Kaede, are you taking the train?');
   await blocked();await spends(0,0);
   assert.equal((await state()).turn,0);
   assert.equal(await p.evaluate(()=>window.tryBack()),true);
   assert.equal(await p.locator('#saveProblem').isVisible(),true);
   await hit('saveAgain');await p.waitForFunction(()=>window.failures>=2&&!document.querySelector('#saveProblem .primary').disabled);
   await spends(0,0);
   await hit('export');await p.waitForFunction(()=>window.backup?.turn===1);
   assert.equal(await p.evaluate(()=>window.backup.pending),undefined);
   assert.equal(await p.evaluate(()=>window.backup.log.at(-1).delivery),'failed');
   await p.setViewportSize({width:320,height:555});
   assert.ok(await p.evaluate(()=>document.querySelector('#saveProblem').scrollWidth<=document.querySelector('#saveProblem').clientWidth));
   assert.match(await p.locator('#saveProblem').innerText(),/Storage is unavailable/);
   assert.equal(await p.locator('#toast').isVisible(),false);
   await shot(p,'No-request');
   await again();await spends(0,0);
   assert.deepEqual(await history(),[0]);
   await p.setViewportSize({width:412,height:900});
   await hit('regenerate');await wait(1);
   const first=(await jobs())[0];
   assert.equal((await state()).pending,first.id);
   await p.locator('#input').fill('A thought for later');
   await p.locator('#input').press('Enter');
   assert.ok(await p.locator('#app.busy').count());
   assert.equal(await p.locator('#input').inputValue(),'A thought for later');
   assert.equal(await p.evaluate(()=>sessionStorage.aborted),undefined);
   await failWrites(true);
   await finish(0,{text:'I saved you the window seat.'});
   await blocked();await spends(1,0);
   assert.equal((await state()).pending,first.id);
   assert.match(await p.locator('#story').innerText(),/window seat/);
   await p.locator('#input').blur();
   assert.match(await p.locator('#saveProblem').innerText(),/won’t request another reply/);
   assert.equal(await p.locator('#toast').isVisible(),false);
   await shot(p,'Reply-held');
   await again();await settled(1);await spends(1,1);
   assert.equal((await state()).pending,undefined);
   assert.deepEqual(await history(),[0]);

   // Both jobs must be durable before starting either half of a turn.
   await queue('guest1','Blue ticket by the fountain.');
   await failWrites(true);
   await submit('Kaede, what platform? (Keep the envelope hidden.)');
   await blocked();await spends(1,1);
   assert.equal((await state()).turn,1);
   await again();await spends(1,1);
   const pair=await state();
   assert.equal(pair.turn,2);assert.equal(pair.pending,undefined);
   assert.deepEqual(await history(),[1,0]);
   assert.equal(await p.locator('.undelivered button').count(),2);
   await hit('retryNext');await wait(2);
   assert.match((await jobs())[1].context.event,/Blue ticket/);
   await finish(1,{text:'I found the ticket.'});await settled(2);
   assert.equal((await state()).lastReply.id,'guest0');
   await hit('regenerate');await wait(3);
   assert.match((await jobs())[2].context.event,/platform/);
   assert.doesNotMatch(JSON.stringify((await jobs())[2]),/envelope hidden|Blue ticket/);
   await finish(2,{text:'Platform eight.'});await settled(3);
   assert.deepEqual(await history(),[1,0]);

   // Close with two completed jobs still on Android. On reopen collect
   // both results once, without submitting their prompts a second time.
   await queue('guest1','Meet at the stairs.');
   await submit('Kaede, last stop?');await wait(5);
   const active=await state();
   assert.equal(active.pending,(await jobs())[3].id);
   assert.equal(active.lastReply.follow.job,(await jobs())[4].id);
   const nextLine='What did the sign say? (Check the letter.)';
   await p.locator('#input').fill(nextLine);
   await failWrites(true);
   await finish(4,{text:'I can see the stairs.'});await finish(3,{text:'Last stop is Central.'});
   await blocked();await spends(5,3);
   await reload();await settled(5);await spends(5,5);
   const after=await state();
   assert.equal(await p.locator('#input').inputValue(),nextLine);
   assert.ok(!JSON.stringify([after,await jobs()]).includes('Check the letter'));
   assert.equal(await p.locator('#attached button').count(),0);
   await hit('phone');await hit('sms:guest1');
   assert.equal(await p.locator('#smsInput').inputValue(),'');
   assert.equal(after.turn,3);assert.equal(after.pending,undefined);
   assert.equal(after.log.filter(x=>x.text?.includes('Last stop is Central')).length,1);
   assert.equal(after.phone.book.filter(x=>x.text?.includes('see the stairs')).length,1);
   assert.deepEqual(await history(),[2,1,0]);
   assert.deepEqual(errors,[]);
   console.log('Failed job save, backup, storage-only retry, Enter, paired retries and reload of two finished Android jobs passed.');
 }catch(e){
   await shot(p,'Failed').catch(()=>{});
   console.error((await p.locator('body').innerText()).slice(-500),errors);
   throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
