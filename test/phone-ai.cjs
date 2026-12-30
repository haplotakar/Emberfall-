// Stand-in for the Android foreground service. No account or live network.
// Hold both responses, tear down the page, and collect the saved jobs in
// reverse order. Resuming must not launch a second generation.
const {webview,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function bridge(){
 const read=key=>JSON.parse(sessionStorage[key]||'[]');
 const record=(key,obj)=>{sessionStorage[key]=JSON.stringify([...read(key),obj]);};
 localStorage.setItem('openrouter.model','example/dialogue');
 localStorage.setItem('dialogue.backend','openrouter');
 localStorage.setItem('dialogue.memoryCheck','1');
 const start=(id,system,event,model,key,bank)=>{
   if(key!==''||model!=='example/dialogue')throw Error('Unexpected credential or provider.');
   record('requests',{id,system,context:JSON.parse(event),bank:bank?JSON.parse(bank).rows:[]});
   return '';
 };
 window.EmberNative={
   hasModel:()=>false,hasApiKey:p=>p==='openrouter',
   saveApiKey:()=>false,forgetApiKey:()=>false,
   startReply:start,startCharacterReply:start,readReply:id=>sessionStorage[id]||'pending',
   ackReply(id){record('ack',id);sessionStorage.removeItem(id);},
   abortReply(id){record('aborted',id);sessionStorage.removeItem(id);}
 };
}
(async()=>{
 const {page:p,browser}=await webview(bridge,false);p.setDefaultTimeout(34000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const state=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const jobs=()=>p.evaluate(()=>JSON.parse(sessionStorage.requests||'[]'));
 const wait=n=>p.waitForFunction(n=>JSON.parse(sessionStorage.requests||'[]').length===n,n);
 const finish=async(index,data)=>p.evaluate(([n,res])=>{const id=JSON.parse(sessionStorage.requests)[n].id;sessionStorage[id]=JSON.stringify(res);},[index,data]);
 const settled=async n=>p.waitForFunction(n=>JSON.parse(sessionStorage.ack||'[]').length===n&&!document.querySelector('.busy'),n);
 const submit=async text=>{await p.locator('#input').fill(text);await p.locator('#send').click();};
 const queue=async(id,text)=>{await hit('phone');await hit('sms:'+id);await p.locator('#smsInput').fill(text);await hit('attachText:'+id);};
 await p.evaluate(async()=>{
    const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
    const {sceneDefaults,buildScene}=await import('./scenes.js'),{memory}=await import('./world.js'),db=await import('./store.js');
    const cfg=generateWorld(blankConfig('arcane'),fillWorld('arcane',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone'}));
    cfg.title='Rain and fire';cfg.player.name='Ren';cfg.encounters='off';
    for(const [i,name] of ['Mio','Kai','Rin'].entries())cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:true,name,role:'Artist',relation:'friend',base:'market',personality:name+' loves art.'};
    const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Two sides',guests:['guest0','guest1','guest2'],time:'10:05',place:'home',contactMode:'text',contactId:'guest0',contactLine:'Only the violet letter is yours.'});
    for(const id of Object.keys(s.people)){
      memory(s,id,'Isolated '+id+' diary.','private');
      for(let i=0;i<20;i++)memory(s,id,id+' recollection '+i);
    }
    s.id='paired';s.world='magic';s.savedAt=Date.now();await db.save(s);
 });
 await p.reload();await selectLatest(p);
 assert.equal((await jobs()).length,0);
 await queue('guest0','A scarlet moon at midnight.');
 assert.equal((await jobs()).length,0);
 await submit('*I adjust my sleeve.* (A quiet worry.) Kai, how was the piano lesson?');
 await wait(2);const [room,text]=await jobs();
 assert.equal(room.context.characterCard.name,'Kai');assert.equal(text.context.characterCard.name,'Mio');
 assert.equal(text.context.kind,'text');assert.equal(text.context.event,'A scarlet moon at midnight.');
 assert.match(JSON.stringify(room),/piano lesson/);assert.match(JSON.stringify(text),/scarlet moon/);
 assert.doesNotMatch(JSON.stringify(room),/guest0 diary|violet letter|scarlet moon|quiet worry/);
 assert.doesNotMatch(JSON.stringify(text),/guest1 diary|piano lesson|sleeve|quiet worry/);
 const pending=await state();assert.equal(pending.pending,room.id);assert.equal(pending.lastReply.follow.job,text.id);
 assert.equal(await p.locator('#story .newNote').count(),0);
 await p.reload();await finish(1,{text:'Mio: *smiles* “Follow the north star.”'});await finish(0,{text:'Kai: “I learned a new scale.”'});await selectLatest(p);
 await settled(2);assert.equal((await jobs()).length,2);
 const s=await state();assert.equal(s.pending,undefined);assert.equal(s.lastReply.follow,undefined);
 assert.equal(s.phone.book.at(-1).text,'Follow the north star.');assert.match(await p.locator('#story').innerText(),/learned a new scale/);
 assert.doesNotMatch(await p.locator('#story').innerText(),/north star|scarlet moon/);
 assert.doesNotMatch(JSON.stringify(s.people.guest2),/north star|scarlet moon/);
 await hit('regenerate');await wait(3);await finish(2,{text:'Mio: Come to the observatory.'});await settled(3);
 const regen=await state();assert.equal(regen.phone.book.at(-1).text,'Come to the observatory.');assert.equal(regen.phone.book.length,3);assert.equal(regen.turn,s.turn);
 await hit('phone');await hit('sms:guest0');await hit('showText:3');await hit('chooseViewer:3:guest2');
 assert.equal((await jobs()).length,3);await hit('revealText:3:guest2');await wait(4);
 const viewer=(await jobs())[3];assert.equal(viewer.context.characterCard.name,'Rin');assert.match(viewer.context.event,/observatory/);
 assert.doesNotMatch(JSON.stringify(viewer),/north star|scarlet moon|violet letter|guest0 diary/);
 await finish(3,{text:'Rin: “Do you want me to come along?”'});await settled(4);
 await hit('phone');await hit('dial:guest0');await submit('*I put on a coat.* Are you there? (A secret worry.)');await wait(5);
 const call=(await jobs())[4];assert.equal(call.context.kind,'call');assert.equal(call.context.event,'Are you there?');
 assert.doesNotMatch(JSON.stringify(call),/put on a coat|secret worry/);
 await hit('hangup');await settled(5);
 assert.equal((await state()).phone.active,undefined);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(sessionStorage.aborted)),[call.id]);
 await queue('guest0','Have you seen my notebook?');await submit('Kai, do you have an extra pen?');await wait(7);
 await finish(5,{text:'Kai: “Here is a pen.”'});await finish(6,{error:'No cloud reply.'});await settled(7);
 const partial=await state();assert.equal(partial.lastReply.id,'guest0');assert.equal(partial.pending,undefined);
 assert.match(await p.locator('#story').innerText(),/Here is a pen/);assert.equal((await jobs()).length,7);
 await queue('guest0','And a fresh sketchbook?');await submit('Kai, is your lesson tomorrow?');await wait(9);
 await finish(7,{error:'Temporary interruption'});await finish(8,{error:'Temporary interruption'});await settled(9);
 const missed=await state();assert.equal(missed.lastReply.id,'guest1');assert.equal(missed.lastReply.retryNext.id,'guest0');
 assert.equal(await p.locator('.undelivered button').count(),2);
 await hit('retryNext');await wait(10);
 assert.equal((await jobs())[9].context.kind,'text');
 await finish(9,{text:'The green one is still in the desk.'});await settled(10);
 assert.equal((await state()).lastReply.id,'guest1');
 assert.equal(await p.locator('.undelivered button').count(),1);
 await hit('regenerate');await wait(11);
 assert.equal((await jobs())[10].context.characterCard.name,'Kai');
 await finish(10,{text:'It’s Friday this week.'});await settled(11);
 const complete=await state();
 assert.equal(complete.time,missed.time);assert.equal(complete.turn,missed.turn);
 assert.equal(complete.lastReply.retryNext,undefined);
 assert.equal(complete.phone.book.filter(m=>m.text.includes('green one')).length,1);
 assert.equal((await jobs()).length,11);
 assert.deepEqual(errors,[]);await browser.close();
 console.log('Separate AI contexts, finished background jobs on reload without re-billing, in-place regenerate, targeted show, hangup cancellation and one provider failure passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
