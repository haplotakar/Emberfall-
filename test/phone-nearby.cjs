// A private SMS and the visible reaction are distinct parts of a single turn.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function bridge(){
 localStorage.setItem('openrouter.model','test/actor');
 localStorage.setItem('dialogue.backend','openrouter');
 const start=(key,sys,event,model,secret)=>{
   if(secret||model!=='test/actor')throw Error('unexpected credentials');
   const jobs=JSON.parse(sessionStorage.sceneCalls||'[]');
   jobs.push({key,body:JSON.parse(event)});sessionStorage.sceneCalls=JSON.stringify(jobs);return '';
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
 const read=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const submit=async text=>{
   await hit('phone');await hit('sms:guest0');
   await p.locator('#smsInput').fill(text);await hit('attachText:guest0');await p.locator('#send').click();
 };
 const receive=async(n,text)=>{
   await p.waitForFunction(n=>JSON.parse(sessionStorage.sceneCalls||'[]').length>=n,n);
   const body=await p.evaluate(([n,text])=>{
     const job=JSON.parse(sessionStorage.sceneCalls)[n-1];
     sessionStorage[job.key]=JSON.stringify({model:'test/actor',id:'gen-fixture-'+n,text});return job.body;
   },[n,text]);
   await p.waitForFunction(n=>Number(sessionStorage.done)>=n,n);
   await p.waitForFunction(()=>!document.querySelector('#app.busy'));
   return body;
 };
 const start=async guests=>{
   const {city}=await import('./decision-scene.mjs');
   const scene=city({guests,target:1000,seed:500+guests.length});
   await p.evaluate(async s=>{s.savedAt=Date.now();await(await import('./store.js')).save(s);},scene);
   await p.reload();await selectLatest(p);
 };
 const story=()=>p.locator('#story').innerText();
 try{
   await start(['guest0','guest1']);
   await submit('Codeword mint142.');
   const ctx=await receive(1,'*Kaede looks over and laughs about mint142* Nice catch!');
   assert.equal(ctx.nearbyPhone.sameRoom,true);assert.equal(ctx.nearbyPhone.canAnswerAloud,false);
   assert.match(await story(),/Kaede looks over at you and laughs/);
   assert.doesNotMatch(await story(),/mint142|Nice catch/);
   const s=await read();assert.equal(s.phone.book.length,2);
   assert.doesNotMatch(JSON.stringify(s.people.guest1),/mint142|Nice catch/);
   assert.match(JSON.stringify(s.people.guest1),/looks over at you and laughs/);
   assert.equal(s.phone.book[1].text,'Nice catch!');
   await shot(p,'NearbyReaction');
   await hit('regenerate');await receive(2,'[grin] You got me.');
   const newOne=await read();assert.equal(newOne.phone.book.length,2);assert.equal(newOne.turn,s.turn);assert.equal(newOne.time,s.time);
   assert.doesNotMatch(await story(),/mint142|You got me|looks over at you and laughs/);
   assert.doesNotMatch(JSON.stringify(newOne.people.guest1),/mint142|You got me|looks over at you and laughs/);
   await p.reload();await selectLatest(p);await hit('phone');await hit('sms:guest0');
   const texts=await p.locator('.smsHistory').innerText();
   assert.match(texts,/mint142/);assert.match(texts,/You got me/);assert.doesNotMatch(texts,/grin|Nice catch/);
   await hit('close');
   await start(['guest0']);await submit('Can you hear me?');
   const alone=await receive(3,'[smile] OUT LOUD: Loud and clear.');
   assert.equal(alone.nearbyPhone.canAnswerAloud,true);
   assert.match(await story(),/Loud and clear/);assert.doesNotMatch(await story(),/Can you hear me|OUT LOUD/);
   assert.equal((await read()).phone.book.length,1);
   await shot(p,'AnswersAloud');assert.deepEqual(errors,[]);
   console.log('In-room messages, observed reaction, private bystander memory, regenerate, reload and responding aloud passed.');
 }catch(e){await shot(p,'PhoneNearbyFailure');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
