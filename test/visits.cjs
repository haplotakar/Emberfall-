// No external model. Use the real save, contact, travel and retry logic.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function stub(){
 localStorage.setItem('openrouter.model','example/dialogue');
 localStorage.setItem('dialogue.backend','openrouter');
 const log=(key,value)=>{sessionStorage[key]=JSON.stringify([...JSON.parse(sessionStorage[key]||'[]'),value]);};
 function start(id,system,event,model,key){
   if(key||model!=='example/dialogue')throw Error('Unexpected credentials or model.');
   log('requests',{id,body:JSON.parse(event)});return '';
 }
 window.EmberNative={
   hasApiKey:p=>p==='openrouter',hasModel:()=>false,startReply:start,startCharacterReply:start,
   readReply:id=>sessionStorage[id]||'pending',ackReply:id=>{log('ack',id);sessionStorage.removeItem(id);},
   abortReply:id=>sessionStorage.removeItem(id),saveApiKey:()=>false,forgetApiKey:()=>false
 };
}
(async()=>{
 const {page:p,browser}=await webview(stub,false);p.setDefaultTimeout(85000);
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last(),hit=k=>el(k).click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const save=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const jobs=()=>p.evaluate(()=>JSON.parse(sessionStorage.requests||'[]'));
 const wait=n=>p.waitForFunction(n=>JSON.parse(sessionStorage.requests||'[]').length===n,n);
 const submit=async text=>{await p.locator('#input').fill(text);await p.locator('#send').click();};
 const reply=async(n,text)=>{
   await wait(n);await p.evaluate(([n,line])=>{
     const job=JSON.parse(sessionStorage.requests)[n-1];
     sessionStorage[job.id]=JSON.stringify({model:'example/dialogue',text:line,id:'gen-'+n,usage:{total_tokens:818}});
   },[n,text]);
   await p.waitForFunction(n=>JSON.parse(sessionStorage.ack||'[]').length===n&&!document.querySelector('#app.busy'),n);
 };
 try{
 await p.evaluate(async()=>{
   const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
   const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',people:'Nobody yet'}));
   cfg.title='Tokyo';cfg.player.name='Ren';cfg.dice='story';cfg.player.portrait='anowmarcus';
   cfg.cast.guest0={...extraPerson(0),sharedNumber:true,name:'Kaede Ito',age:23,role:'Ceramics student',relation:'friend',base:'work',routine:'day',gender:'Female',mainCharacter:true,dere:'Tsundere',style:'Wry',portrait:'anownia'};
   const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Dinner for two',guests:[],time:'19:50',place:'market',opening:'The last few shoppers are heading home. You have a bag of fresh peaches.'},null,true);
   s.id='visit';s.world='tokyo';s.savedAt=Date.now();await db.save(s);
 });
 await p.reload();await selectLatest(p);
 await hit('actions');await hit('characters');await hit('who:guest0');await hit('address:guest0');
 assert.ok(await p.locator('[data-resident=guest0]').isChecked());
 await field('placeKind').selectOption('apartment');await field('placeLabel').fill('Hillside 402');await hit('sites:save');
 await hit('sites:rooms');
 for(const [id,name,detail] of [['bedroom','Kaede’s room','Blue stars on the ceiling.'],['kitchen','Tea room','A blue kettle is just beginning to whistle.'],['living','Window lounge','A paper crane hangs above two floor cushions.']]){
   await hit('sites:room:'+id);await field('roomName').fill(name);await field('roomDetail').fill(detail);
   await hit('sites:roomSave');await el('sites:roomNew').waitFor();
 }
 await hit('close');
 await hit('phone');await hit('sms:guest0');await p.locator('#smsInput').fill('I picked up peaches. How about dinner?');await hit('attachText:guest0');await p.locator('#send').click();
 await reply(1,'Come over to my place. I’ve got rice on the stove.');
 assert.equal((await save()).place,'market');assert.equal((await jobs())[0].body.yourHome.name,'Hillside 402');
 await hit('phone');await hit('sms:guest0');await el('places:site1').waitFor();await shot(p,'VisitText');
 await hit('places:site1');await hit('go:site1');await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Front door');
 await p.locator('#suggestions button').filter({hasText:'Knock'}).click();
 await p.getByText(/Kaede Ito opens the door/).last().waitFor();
 await p.locator('#suggestions button').filter({hasText:'Ask to come in'}).click();await wait(2);
 const state=await save();assert.equal(state.invite,undefined);assert.equal(state.lastReply.travelRequest.site.room,'living');
 assert.equal((await jobs())[1].body.proposedTrip.to,'Window lounge');
 await p.reload();await selectLatest(p);
 await reply(2,'“Just a minute. I’m not ready yet.”');
 assert.equal((await save()).invite,undefined);assert.equal((await jobs()).length,2);
 await hit('regenerate');await reply(3,'*Kaede steps aside.* “Come on in. Here, I’ll take the peaches.”');
 await el('road:yes').waitFor();assert.equal((await save()).invite.site.room,'living');await shot(p,'EnterTogether');
 await hit('road:yes');await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Window lounge');
 await submit('What’s that hanging up there? (I hope she likes the peaches.)');await wait(4);
 const body=(await jobs())[3].body;assert.equal(body.room,'Window lounge');assert.match(body.roomDetails,/paper crane/);
 assert.doesNotMatch(JSON.stringify(body),/Blue stars|kettle|hope she likes/);
 await reply(4,'“A paper crane. I made it on the train.”');
 await submit('Can we go to the tea room together?');await wait(5);
 assert.equal((await jobs())[4].body.proposedTrip.to,'Tea room');
 await reply(5,'“Yes. Bring the cups.”');await hit('road:yes');
 await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Tea room');
 const end=await save();assert.equal(end.people.guest0.visit.room,'kitchen');assert.equal(end.place,'site1');
 assert.equal(end.config.locations.home,'Studio apartment');assert.equal((await jobs()).length,5);assert.deepEqual(errors,[]);
 console.log('Assigned an apartment from a profile, edited three rooms, visited by text, resumed a pending door conversation, declined, retried, walked together and kept each room private.');
 }catch(e){
   console.error('On screen',String(await p.locator('#panel').innerText().catch(()=>'' )).slice(0,240),String(await p.locator('#story').innerText().catch(()=>'' )).slice(-340),errors);throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
