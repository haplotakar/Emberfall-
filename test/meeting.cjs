// Reproduce the missed connection in one real scene. There is no external
// provider. A simulated transport deliberately returns two unusable replies.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const local=process.env.LOCAL_MEETING_REPLY;
const useCloud=()=>{
 localStorage.setItem('openrouter.model','example/scene');
 localStorage.setItem('dialogue.backend','openrouter');
};
const useLocal=()=>{
 localStorage.setItem('useLocal','1');
 localStorage.setItem('dialogue.backend','local');
};
function bridge(){
 const local=localStorage.getItem('dialogue.backend')==='local';
 const start=(id,sys,event,model,key)=>{
   const list=JSON.parse(sessionStorage.meeting||'[]');
   const expected=local?'':list.length<3?'example/scene':'aion-labs/aion-3.5-mini';
   if(key||model!==expected)throw Error('Unexpected credentials or model.');
   list.push({id,sys,model,body:JSON.parse(event)});
   sessionStorage.meeting=JSON.stringify(list);
   return '';
 };
 window.EmberNative={
    saveApiKey:()=>false,forgetApiKey:()=>false,
    hasApiKey:k=>!local&&k==='openrouter',hasModel:()=>local,
    modelName:()=>'Host vocabulary test',startReply:start,startCharacterReply:start,
    readReply:id=>sessionStorage[id]||'pending',
    ackReply:id=>{sessionStorage.removeItem(id);sessionStorage.done=String(1+Number(sessionStorage.done||0));},
    abortReply:id=>sessionStorage.removeItem(id)
 };
}
(async()=>{
 const {page:p,browser}=await webview(local?useLocal:useCloud,false);
 p.setDefaultTimeout(100000);
 await p.addInitScript(bridge);
 const hit=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js');
   return db.loadStory(await db.getPref('active'));
 });
 const complete=async(n,text)=>{
    await p.waitForFunction(n=>JSON.parse(sessionStorage.meeting||'[]').length===n,n);
    const captured=await p.evaluate(([n,text])=>{
      const {id,body,model}=JSON.parse(sessionStorage.meeting)[n-1];
      sessionStorage[id]=JSON.stringify(localStorage.getItem('dialogue.backend')==='local'?{text}:{model,id:'gen-fixture-'+n,text});
      return body;
    },[n,text]);
    await p.waitForFunction(n=>Number(sessionStorage.done)===n&&!document.querySelector('#app.busy'),n);
    return captured;
 };
 const cafe=await p.evaluate(async()=>{
   const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),{moveRoom,advance,observe}=await import('./world.js');
   const {play}=await import('./engine.js'),{replaceLine}=await import('./provider.js'),{save}=await import('./store.js');
   const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',land:'A university district',people:'Nobody yet'}));
   cfg.title='Tokyo';cfg.player.name='Ren';cfg.encounters='off';cfg.player.portrait='anowmarcus';
   cfg.cast.guest0={...extraPerson(0),sharedNumber:true,name:'Kaede Ito',role:'Ceramics student',relation:'friend',base:'work',portrait:'anowelara'};
   const first=buildScene(cfg,{...sceneDefaults(cfg),title:'The garden gate',kind:'daily',time:'11:00',place:'park',contactMode:'text',contactId:'guest0',contactLine:'Meet me at the garden gate at three?'},null,true);
   const {s,requests}=play(first,{sms:{id:'guest0',text:'Yes. See you at three.'}},Math.random,true);
   replaceLine(s,requests[0],'I’ll bring the cup.');
   if(!moveRoom(s,{room:'bench'}))throw Error('Bench missing');
   advance(s,918-s.time);observe(s);
   s.savedAt=Date.now();await save(s);
   return cfg.locations.tavern;
 });
 await p.reload();await selectLatest(p);
 assert.match(await p.locator('[data-act="ai"]:visible').last().innerText(),local?/Local AI/:/OpenRouter/);
 await hit('phone');await hit('dial:guest0');
 await p.locator('#input').fill('Where are you? It’s 3:18. Are you late? *I look around.* (Maybe I picked the wrong gate.)');
 await p.locator('#send').click();
 const wire=await complete(1,'“You’re late. Again.”');
 assert.doesNotMatch(JSON.stringify(wire),/look around|picked the wrong gate|Shaded bench/);
 if(local){
    assert.equal(wire.meetingSpot,'Main gate');assert.match(wire.yourReality,/18 minutes/);
 }else{
    assert.equal(wire.currentMeeting.minutes,18);assert.match(wire.currentMeeting.agreed,/You suggested.*by text/);
    assert.equal(wire.room,'Main gate');assert.equal(wire.plansWithPlayer.agreements[0].initiatedBy,'you');
    assert.ok(wire.conversation.some(x=>x.earlier&&x.channel==='text'&&x.content.includes('at three')));
 }
 const missed=await read();
 assert.equal(missed.room,'bench');assert.equal(missed.log.at(-1).delivery,'failed');
 assert.equal(missed.people.guest0.arrangements[0].status,'confirmed');
 assert.match(await p.locator('.undelivered').last().innerText(),/no directions/);
 await hit('regenerate');await complete(2,"I'm at "+cafe+". Are you by the garden gate?");
 assert.match(await p.locator('.undelivered').last().innerText(),/conflicts/);
 const actual=local?fs.readFileSync(local,'utf8'):'“Right by the main gate. See the paper bag? I’m holding it up.”';
 await hit('regenerate');await complete(3,actual);
 const found=await read();
 assert.equal(found.time,missed.time);assert.equal(found.turn,missed.turn);
 assert.match(found.log.at(-1).text,/main gate/i);
 assert.equal(found.log.at(-1).source.backend,local?'local':'openrouter');
 assert.doesNotMatch(JSON.stringify(found.people.guest0),/You’re late. Again.|picked the wrong gate|Are you by the garden gate/);
 assert.equal(found.people.guest0.arrangements[0].status,'confirmed');
 await shot(p,local?'LocalMeeting':'GardenCall');
 await p.locator('button.viaModel:visible').last().click();
 const receipt=await p.locator('.replyDetails').innerText();
 assert.match(receipt,/Where are you\? It’s 3:18. Are you late\?/);
 assert.doesNotMatch(receipt,/picked the wrong gate|I look around/);
 await hit('close');
 if(!local){
   await hit('ai');await hit('chatPreset:0');
   assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.meeting).length),3);
   await hit('cloud');
   assert.equal(await p.evaluate(()=>localStorage.getItem('openrouter.model')),'aion-labs/aion-3.5-mini');
   assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.meeting).length),3);
   await hit('regenerate');
   const again=await complete(4,'“At the main gate, facing the bridge. I can see the benches from here.”');
   assert.equal(again.event,wire.event);assert.match(again.avoidRepeating,/paper bag/);
   const other=await read();
   assert.equal(other.time,found.time);assert.equal(other.turn,found.turn);
   assert.equal(other.log.length,found.log.length);
   assert.equal(other.log.at(-1).source.model,'aion-labs/aion-3.5-mini');
   assert.equal(other.people.guest0.arrangements.length,1);
   assert.doesNotMatch(JSON.stringify(other.people.guest0),/paper bag/);
   assert.equal(other.people.guest0.memories.filter(m=>m.text.includes('facing the bridge')).length,1);
 }
 await hit('hangup');await hit('rooms');await hit('walkRoom:main');
 await p.waitForFunction(async()=>{
   const db=await import('./store.js');return (await db.loadStory(await db.getPref('active')))?.people.guest0.arrangements[0].status==='kept';
 });
 const met=await read();assert.equal(met.room,'main');assert.equal(met.people.guest0.arrangements.length,1);
 assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.meeting).length),local?3:4);
 assert.deepEqual(errors,[]);await browser.close();
 console.log('Separate rooms, missing directions, wrong venue, two deliberate retries, one saved reply and an actual meeting verified.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
