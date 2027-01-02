const {webview,selectLatest,errors,shot,untilSaved}=require('./mobile.cjs');
const {controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');

function service(){
 const record=(name,value)=>sessionStorage[name]=JSON.stringify([...JSON.parse(sessionStorage[name]||'[]'),value]);
 if(!localStorage.getItem('openrouter.model')){
   localStorage.setItem('openrouter.model','deepseek/deepseek-v4.1-flash');
   localStorage.setItem('dialogue.backend','openrouter');
 }
 const start=(id,system,event,model,key,limit)=>{
    if(key!==''||!Number.isInteger(limit))throw Error('Unexpected key or token limit');
    record('requests',{id,system,context:JSON.parse(event),model,limit});return '';
 };
 window.EmberNative={
   hasModel:()=>false,hasApiKey:key=>key==='openrouter',saveApiKey:()=>false,forgetApiKey:()=>false,
   startReply:start,startCharacterReply:(id,sys,event,model,key,bank,limit)=>start(id,sys,event,model,key,limit),
   startAlternateReply(){throw Error('Opening must not use the other profile.');},
   readReply:id=>sessionStorage[id]||'pending',
   ackReply(id){record('ack',id);delete sessionStorage[id];},
   abortReply(id){record('aborted',id);delete sessionStorage[id];}
 };
}

(async()=>{
 const {page:p,browser}=await webview(service,false,true);
 const {hit,jobs,wait,finish,submit,state,settled}=controls(p);
 p.setDefaultTimeout(45000);
 const field=k=>p.locator('[data-field="'+k+'"]');
 const output=field('opening'),receipt=p.locator('#draftActions .openingReceipt');
 const snap=async name=>{
   const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel,.pbody,#draftActions,.openingSource,.openingPreview')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
   assert.deepEqual(overflow,[]);await shot(p,name);
 };
 const open=async()=>{
   await hit('worlds');await hit('selectScene');await hit('startScene:kitchen');await hit('scene:kitchen');
   await p.locator('#opening summary').click();
 };
 const seed=(await import('./decision-scene.mjs')).city({guests:['guest0'],target:1600,seed:50});
 seed.id='kitchen';seed.world='town';seed.scene.title='A weekend in the city';
 const flash='deepseek/deepseek-v4.1-flash';
 try{
   await p.evaluate(async s=>(await import('./store.js')).save(s),seed);
   await p.reload();await selectLatest(p);await hit('settings');await hit('ai');
   await p.locator('#tokenLimits summary').click();
   assert.equal(await field('replyCap').inputValue(),'1024');assert.equal(await field('openingCap').inputValue(),'2048');
   await field('replyCap').selectOption('2048');await field('openingCap').selectOption('4096');
   await field('openingCap').evaluate(e=>e.scrollIntoView({block:'center'}));await snap('Limits');
   await hit('close');await p.reload();await selectLatest(p);
   await open();await field('title').fill('The old music room');await field('premise').fill('The piano plays one note when the lights go out.');
   await field('time').selectOption('19:42');
   const guest=p.locator('[data-act="mk:guest:guest0"]');
   if(!await guest.evaluate(el=>el.classList.contains('active')))await guest.click();
   assert.match(await p.locator('.openingSource').innerText(),/deepseek\/deepseek-v4\.1-flash/);
   await output.fill('My original line.');
   await hit('mk:draft');await wait(1);
   assert.ok(await p.locator('[data-act="mk:playDefault"]').isDisabled());
   const first=(await jobs())[0];
   assert.equal(first.limit,4096);assert.equal(first.model,flash);assert.match(first.id,/^opening-/);
   assert.equal(first.context.time,'Day 1 · 7:42 PM');assert.deepEqual(first.context.guests,['Kaede']);
   assert.match(first.context.sceneNotes,/piano/);assert.doesNotMatch(JSON.stringify(first),/My original line/);
   await finish(0,{error:'The model reached its output limit before writing a reply.'});
   await p.locator('.openingIssue').waitFor();
   assert.match(await p.locator('.openingIssue').innerText(),/No automatic retry/);assert.equal(await output.inputValue(),'My original line.');
   await p.setViewportSize({width:320,height:640});
   await p.locator('.openingIssue').evaluate(e=>e.scrollIntoView({block:'center'}));await snap('NoText');
   await hit('mk:offlineDraft');await p.locator('.openingPreview').waitFor();
   assert.equal((await jobs()).length,1);await hit('mk:keepDraft');assert.equal(await output.inputValue(),'My original line.');
   await p.setViewportSize({width:412,height:900});await output.fill('');
   await hit('mk:draft');await wait(2);await output.fill('New words during the request.');
   const text='A single piano note hangs in the dark. Kaede holds her phone to the keys. One of them is slowly sinking.';
   await finish(1,{text:'<think>private</think>'+text,model:flash+'-20260910',usage:{total_tokens:396}});
   await p.locator('.openingPreview').waitFor();assert.equal(await output.inputValue(),'New words during the request.');
   assert.match(await receipt.innerText(),/flash-20260910.*396/);
   await p.locator('.openingPreview').evaluate(e=>e.scrollIntoView({block:'center'}));await snap('Compare');
   await hit('mk:takeDraft');assert.equal(await output.inputValue(),text);
   await hit('mk:draft');await wait(3);await hit('mk:stopDraft');await p.locator('.openingIssue').waitFor();
   assert.equal(await output.inputValue(),text);
   assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.aborted).length),1);
   await output.fill('');await hit('mk:draft');await wait(4);
   await hit('close');await open();await output.fill('In another scene.');
   await finish(3,{text:'Wrong scene.'});await settled(4);
   assert.equal(await output.inputValue(),'In another scene.');
   if(!await guest.evaluate(el=>el.classList.contains('active')))await guest.click();
   await output.fill('');await hit('mk:draft');await wait(5);
   await finish(4,{text,model:flash,usage:{total_tokens:396}});await receipt.waitFor();
   assert.equal(await output.inputValue(),text);
   await output.evaluate(e=>e.scrollIntoView({block:'center'}));await snap('Opening');
   await hit('mk:playDefault');await p.locator('#story').getByText(text,{exact:true}).waitFor();
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.getPref('active'))!=='kitchen';});
   assert.equal((await state()).scene.opening,text);assert.equal((await jobs()).length,5);
   assert.doesNotMatch(JSON.stringify((await state()).scene),/private|opening-|deepseek|Wrong scene/);
   await p.reload();await selectLatest(p);assert.ok((await state()).log.some(r=>r.who==='narrator'&&r.text===text));

   await submit('Kaede, could that be the wind?');await wait(6);
   const dialogue=(await jobs())[5];
   assert.equal(dialogue.model,flash);assert.equal(dialogue.limit,2048);
   await finish(5,{model:flash,text:'“The window is shut. Watch that key.”'});await settled(6);
   assert.deepEqual(errors,[]);
   console.log('Selected Flash model, saved caps, exact scene inputs, offline preview, safe errors, cancellation, late arrivals, receipts, Play and reopen verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
