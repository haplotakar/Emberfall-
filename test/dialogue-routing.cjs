// A mock of the two Android credential slots and foreground service. No
// real OpenRouter requests. Keep counters across a WebView reload.
const {webview,selectLatest,shot,errors}=require('./mobile.cjs');
const {controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
function service(){
 const store=(name,value)=>{sessionStorage[name]=JSON.stringify([...JSON.parse(sessionStorage[name]||'[]'),value]);};
 localStorage.setItem('dialogue.backend','openrouter');
 localStorage.setItem('openrouter.model','example/creative');
 localStorage.setItem('dialogue.memoryCheck','1');
 const submit=(slot,id,system,event,model,key,bank)=>{
   if(key!=='')throw Error('Expected an encrypted key reference');
   store('requests',{id,slot,model,context:JSON.parse(event),bank:!!bank});
   return '';
 };
 window.EmberNative={
   hasModel:()=>false,
   hasApiKey:p=>p==='openrouter'||p==='openrouter2'&&sessionStorage.second==='yes',
   saveApiKey(p,key){
     if(p!=='openrouter2'||key!=='ephemeral-test-value')return false;
     sessionStorage.second='yes';return true;
   },
   forgetApiKey(p){if(p==='openrouter2')delete sessionStorage.second;return true;},
   startReply:(id,sys,event,model,key)=>submit('main',id,sys,event,model,key),
   startCharacterReply:(...args)=>submit('main',...args),
   startAlternateReply:(id,sys,event,model,bank)=>submit('secondary',id,sys,event,model,'',bank),
   readReply:id=>sessionStorage[id]||'pending',
   ackReply(id){store('ack',id);delete sessionStorage[id];},
   abortReply:id=>store('aborted',id)
 };
}
(async()=>{
 const {page:p,browser}=await webview(service,false,true);
 const {hit,state,submit,jobs,wait,finish,settled,queue}=controls(p);
 const field=k=>p.locator('[data-field='+k+']');
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const done=()=>p.locator('#panel').waitFor({state:'hidden'});
 const snap=async name=>{
   await shot(p,name);
   const wide=await p.evaluate(()=>[...document.querySelectorAll('.pbody,.pfoot,.routeIntro,.routeLink,.modes,.modelchoices,.replyDetails')]
     .filter(el=>el.clientWidth&&el.clientWidth+2<el.scrollWidth).map(el=>el.className));
   assert.deepEqual(wide,[],name);
 };
 const settings=async()=>{await hit('settings');await hit('route:setup');};
 const model=k=>'example/'+k;
 const receipt=async(text,index)=>{await finish(index,{text,model:(await jobs())[index].model,id:'gen-mock-'+index});await settled(index+1);};
 p.setDefaultTimeout(42000);
 try{
   const {city,a}=await import('./decision-scene.mjs');
   const start=city({target:1000,guests:[a],seed:284});
   start.config.intimacy='adult';start.config.player.age=26;
   start.id='two-model-test';start.savedAt=Date.now();
   await p.evaluate(async s=>{await (await import('./store.js')).save(s);},start);
   await reload();
   await hit('settings');await hit('ai');await hit('route:setup');
   const aion='aion-labs/aion-3.5';
   assert.equal(await field('model').inputValue(),aion);
   assert.equal(await field('keySlot').inputValue(),'shared');
   assert.equal(await field('adult').isChecked(),false);
   await field('adult').check();
   await field('model').fill(model('creative'));await hit('route:save');
   assert.ok(await field('model').isVisible());
   await p.getByRole('button',{name:'Aion 3.5',exact:true}).click();
   assert.equal(await field('model').inputValue(),aion);
   await field('model').scrollIntoViewIfNeeded();await snap('Select-model');
   await field('adult').scrollIntoViewIfNeeded();await snap('Triggers');
   await hit('route:save');await done();await reload();
   assert.equal(await p.locator('.dialogueMode').innerText(),'Auto · 1');
   await submit('Kaede, shall we get lunch? (I draw my sword.)');await wait(1);
   const first=(await jobs())[0];assert.equal(first.model,model('creative'));assert.doesNotMatch(first.context.event,/sword/);
   await receipt('“I could go for a bowl of noodles. Shall we split some dumplings?”',0);
   await p.locator('#input').fill('*I draw my sword.* Stay close, Kaede.');
   assert.equal(await p.locator('.dialogueMode').innerText(),'Auto · 2');
   await hit('route:next');await snap('Override');await hit('route:primary');
   assert.equal(await p.locator('.dialogueMode').innerText(),'Next · 1');
   await p.locator('#send').click();await wait(2);
   assert.equal((await jobs())[1].model,model('creative'));
   await receipt('“I’ll stay here by the door.”',1);
   await submit('Kaede, take cover!');await wait(3);
   assert.equal((await jobs())[2].model,aion);assert.equal((await jobs())[2].slot,'main');
   await reload();assert.equal((await jobs()).length,3);
   await receipt('“Down here, behind the counter!”',2);
   const withAnswer=await state();
   assert.equal(withAnswer.log.at(-1).source?.route,'action');
   await p.locator('#story .viaModel').filter({hasText:'OpenRouter · 2'}).last().click();
   const info=await p.locator('#panel').innerText();
   assert.match(info,/Second · Action/);assert.ok(info.includes(aion));
   await snap('Receipt');await hit('close');
   await settings();await field('model').fill(model('drama'));await field('keySlot').selectOption('separate');
   await field('key').fill('ephemeral-test-value');await hit('route:save');await done();
   await reload();await settings();
   assert.equal(await field('model').inputValue(),model('drama'));
   assert.equal(await field('keySlot').inputValue(),'separate');
   assert.equal(await field('key').inputValue(),'');
   await p.setViewportSize({width:320,height:632});
   await field('key').scrollIntoViewIfNeeded();await snap('Narrow-key');
   await hit('close');
   await queue('guest1','A gunman is chasing me!');
   await p.locator('#input').fill('(The knife.) Kaede, shall we get lunch?');
   assert.equal(await p.locator('.dialogueMode').innerText(),'Auto · 1+2');
   await snap('Mixed');
   await p.locator('#send').click();await wait(5);
   const [out,phone]=(await jobs()).slice(3);
   assert.equal(out.slot,'main');assert.equal(out.model,model('creative'));
   assert.equal(phone.slot,'secondary');assert.equal(phone.model,model('drama'));
   assert.doesNotMatch(JSON.stringify(out.context),/gunman|The knife/);
   assert.doesNotMatch(JSON.stringify(phone.context),/shall we get lunch|The knife/i);
   await finish(4,{text:'I’m by the front desk. I’ll get help.',model:phone.model});
   await finish(3,{text:'“I can get away for half an hour if we leave now.”',model:out.model});
   await settled(5);
   await p.setViewportSize({width:412,height:900});
   await hit('phone');await hit('sms:guest1');
   assert.equal(await p.locator('.smsHistory .viaModel').last().innerText(),'OpenRouter · 2');
   await hit('close');
   await hit('route:next');await hit('route:alternate');
   await submit('Kaede, have a minute?');await wait(6);
   assert.equal((await jobs())[5].slot,'secondary');
   await finish(5,{error:'Scripted rate limit.'});await settled(6);
   assert.equal((await jobs()).length,6);
   assert.ok((await state()).log.some(x=>x.delivery==='failed'&&x.source?.route==='alternate'));
   await p.locator('.undelivered [data-act=regenerate]').click();await wait(7);
   assert.equal((await jobs())[6].slot,'secondary');
   await receipt('“Just let me put this cup down and I’m all yours.”',6);
   // Losing access to a separate saved key must never use the main key.
   await p.evaluate(()=>{delete sessionStorage.second;});await reload();
   await submit('Kaede, I see a trail of blood.');
   await p.getByText(/Reconnect your second OpenRouter key/).first().waitFor();
   assert.equal((await jobs()).length,7);
   await settings();await hit('route:off');await hit('close');await reload();
   assert.equal(await p.locator('.dialogueMode').innerText(),'OpenRouter');
   assert.equal(await p.evaluate(()=>localStorage.getItem('dialogue.routes.v1')),null);
   assert.doesNotMatch(JSON.stringify(await state()),/ephemeral-test-value|dialogue.routes.v1|credential|alternateKey/);
   assert.doesNotMatch(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage])),/ephemeral-test-value/);
   assert.deepEqual(errors,[]);
   console.log('Per-speaker routing, both key slots, manual override, source, resume, missing credential and no provider fallback passed.');
 }catch(e){
   await shot(p,'Failed').catch(()=>{});console.error((await p.locator('body').innerText()).slice(-450),errors);throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
