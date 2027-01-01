// Verify previous release assets and new assets share a database and key origin.
// Supply extracted 0.2, 0.3, 0.3.1 and optionally 0.3.5, 0.3.8, 0.3.9, 0.3.10, 0.3.11 and 0.3.12 in that order.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const dirs=process.argv.slice(2);
 assert.ok([3,4,5,6,7,8,9].includes(dirs.length),'Pass three to nine directories of previous release assets.');
 const {page:p,browser}=await webview(undefined,false);
 p.setDefaultTimeout(110000);
 const origin='https://appassets.androidplatform.net/';
 let root;
 const serve=route=>{
   const u=route.request().url();
   return route.fulfill({path:path.join(root,decodeURIComponent(u.slice(origin.length))||'index.html')});
 };
 await p.route(origin+'**',serve);
 const old=async i=>{root=path.resolve(dirs[i]);await p.reload();await p.waitForLoadState('networkidle')};
 await old(0);
 const ids=await p.evaluate(async()=>{
   const db=await import('./store.js'),{mapmakerExample}=await import('./scenes.js'),{memory}=await import('./world.js');
   const s=mapmakerExample();s.config.title='Archived city';s.scene.title='On the bridge';s.mana=73;
   memory(s,'guest0','Only Liora saw the violet ledger.','private');
   await db.save(s);
   const branch=structuredClone(s);branch.id=db.uid();branch.scene.title='Across the river';branch.mana=51;branch.savedAt=Date.now()+1;
   await db.save(branch);
   return [s.id,branch.id];
 });
 await old(1);
 const modern=await p.evaluate(async()=>{
   const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
   const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',land:'A university district',people:'Nobody yet'}));
   cfg.player.name='Sora';cfg.title='New arrival';
   const s=buildScene(cfg,sceneDefaults(cfg));s.savedAt=Date.now();await db.save(s);return s.id;
 });
 await old(2);
 await p.evaluate(async()=>{
    const k=await import('./credentials.js');
    await k.remember('openrouter','test-credential-signed-upgrade');
    localStorage.setItem('dialogue.backend','builtin');
 });
 // The optional last fixture tests real pre-wallet data, including a spent
 // opening balance. Loading and replanning must never replenish those funds.
 let priorId;
 if(dirs[3]){
   await old(3);
   priorId=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {makeOutfit,addOutfit}=await import('./wardrobe.js');
     const cfg=generateWorld(blankConfig('fantasy'),fillWorld('fantasy',{job:'A merchant',home:'Family estate'}));
     cfg.title='Before wallets';cfg.player.name='Kiri';
     const c={...extraPerson(0),name:'Perry',role:'Merchant',mainCharacter:true};
     cfg.cast.guest0=addOutfit(c,makeOutfit(c,{name:'Night coat',kind:'daily',detail:'Fine wool'}));
     const s=buildScene(cfg,{...sceneDefaults(cfg),guests:['guest0'],place:'market',time:'11:00'});
     s.coins=0;s.people.guest0.life.money=2;
     await db.save(s);return s.id;
   });
 }
 // Exercise the 0.3.8 phone and store, then load the same scene through
 // the new UI. This specifically covers a pre-calendar NPC invitation.
 let garden;
 if(dirs[4]){
   await old(4);
   garden=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {play}=await import('./engine.js'),{advance}=await import('./world.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',land:'A university district',people:'Nobody yet'}));
     if(!/Garden/.test(cfg.locations.park))throw Error('Choose the campus garden fixture.');
     cfg.title='Before calendars';cfg.player.name='Ren';cfg.encounters='off';
     cfg.cast.guest0={...extraPerson(0),name:'Kaede Ito',role:'Classmate',relation:'friend',base:'work'};
     const opened=buildScene(cfg,{...sceneDefaults(cfg),title:'A promise',kind:'daily',time:'11:00',place:'home',contactMode:'text',contactId:'guest0',contactLine:'Want to meet at the garden gate today at 3?'});
     const s=play(opened,{sms:{id:'guest0',text:'Yes, see you there at three.'}}).s;
     advance(s,918-s.time);s.savedAt=Date.now();
     if(s.calendarVersion||s.phone.book.length<2)throw Error('Use the previous phone release for this fixture.');
     await db.save(s);return {id:s.id,texts:s.phone.book.map(m=>m.text)};
   });
 }
 let studio;
 if(dirs[5]){
   await old(5);
   studio=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {play}=await import('./engine.js'),{replaceLine}=await import('./provider.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',people:'Nobody yet'}));
     cfg.title='Old studio';cfg.player.name='Ren';cfg.encounters='off';
     const id='guest0';
     cfg.cast[id]={...extraPerson(0),name:'Kaede Ito',role:'Student',textStyle:'One thought per line',relation:'friend',base:'work'};
     const first=buildScene(cfg,{...sceneDefaults(cfg),title:'Chipped cup',time:'11:00',place:'work',guests:[id]},null,true);
     const {s,requests:[r]}=play(first,{text:'Red clay or white? (silent813)',target:id},Math.random,true);
     replaceLine(s,r,'“Red. I kept a piece of the first one.”',{backend:'openrouter',model:'example/old',id:'gen-previous'});
     s.lastReply={id,index:s.log.indexOf(r.row),witnesses:r.witnesses,prompt:r.prompt,backend:'cloud',started:true,model:'example/old'};
     s.savedAt=Date.now();await db.save(s);
     return {id:s.id,time:s.time};
   });
 }
 let beforeRooms;
 if(dirs[6]){
   await old(6);
   beforeRooms=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {moveRoom}=await import('./world.js'),{book}=await import('./plans.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',job:'University studies as an adult',people:'Nobody yet'}));
     cfg.title='Before room editing';cfg.player.name='Ren';cfg.encounters='off';
     const id='guest0';cfg.cast[id]={...extraPerson(0),name:'Kaede Ito',role:'Student',relation:'friend',base:'work',resides:true};
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Open studio',time:'11:00',place:'work',guests:[id]});
     if(!moveRoom(s,{title:'Pottery studio'},id))throw Error('Could not set up original room.');
     if(book(s,id,{time:s.time+180,place:'work',room:'area1',title:'Glazing'}).error)throw Error('Original plan failed.');
     s.savedAt=Date.now();await db.save(s);
     return {id:s.id,time:s.time};
   });
 }
 let beforePlaces;
 if(dirs[7]){
   await old(7);
   beforePlaces=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {registerSite,makeSite}=await import('./discovery.js'),{setHousehold}=await import('./residences.js');
     const {editRoom}=await import('./rooms.js'),{book}=await import('./plans.js');
     let cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',job:'University studies as an adult',people:'Nobody yet'}));
     cfg.title='Before place management';cfg.player.name='Ren';cfg.encounters='off';
     const id='guest0';cfg.cast[id]={...extraPerson(0),name:'Kaede Ito',role:'Student',relation:'friend',base:'work'};
     cfg=registerSite(cfg,makeSite(cfg,'Kiku 402','apartment')).cfg;
     cfg=setHousehold(cfg,'site1',[id]);
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Afternoon tea',time:'11:00',place:'site1',guests:[id]});
     s.config=editRoom(s,'site1','living',{title:'Tea room',description:'A clay teapot.'}).cfg;s.room='living';
     if(book(s,id,{time:s.time+180,place:'site1',room:'living',title:'Tea'}).error)throw Error('Original plan failed.');
     s.savedAt=Date.now();await db.save(s);
     return {id:s.id,time:s.time};
   });
 }
 let beforeBonds;
 if(dirs[8]){
   await old(8);
   beforeBonds=await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const {play}=await import('./engine.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',people:'Nobody yet'}));
     cfg.title='Before promises';cfg.player.name='Ren';cfg.encounters='off';
     cfg.cast.guest0={...extraPerson(0),name:'Kaede Ito',relation:'friend'};
     cfg.cast.guest1={...extraPerson(1),name:'Jin Ito',relation:'friend'};
     const prior=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Summer break',time:'11:00',place:'home',guests:[]});
     const s=play(prior,{sms:{id:'guest0',text:'I’ll introduce you to my sister sometime.'}}).s;
     s.savedAt=Date.now();await db.save(s);
     return {id:s.id,time:s.time,trust:s.people.guest0.trust};
   });
 }
 await p.unroute(origin+'**',serve);await p.reload();
 await p.locator('#welcome .enterWorld').first().waitFor();
 assert.equal(await p.locator('#welcome .enterWorld').filter({hasText:'Archived city'}).count(),1);
 assert.equal(await p.locator('#welcome .enterWorld').filter({hasText:'New arrival'}).count(),1);
 await p.locator('#welcome .enterWorld').filter({hasText:'Archived city'}).click();
 await p.locator('#panel .worldBanner').filter({hasText:'Archived city'}).waitFor();
 assert.equal(await p.locator('#panel .sceneChoice').count(),2);
 await p.locator('#panel .sceneChoice').filter({hasText:'Across the river'}).click();
 await p.locator('#story .message').first().waitFor();
 const state=await p.evaluate(async({ids,modern})=>{
    const db=await import('./store.js'),k=await import('./credentials.js');
    const first=await db.loadStory(ids[0]),second=await db.loadStory(ids[1]),third=await db.loadStory(modern);
    const opened=(await db.getPref('active'))===second.id;
    const read=[first,second,third].map(s=>db.readSave(JSON.stringify(s)));
    const canRead=k.hasKey('openrouter')&&(await k.savedCredential('openrouter'))==='test-credential-signed-upgrade';
    await k.forget('openrouter');
    return {mana:read.slice(0,2).map(s=>s.mana),seen:read[0].people.guest0.important.some(m=>m.text.includes('violet ledger')),
      separate:!JSON.stringify(read[2]).includes('violet ledger'),sameWorld:read[0].world===read[1].world,portrait:read[1].config.cast.guest0.portrait,
      city:read[2].config.atlas.city,canRead,opened,clean:!JSON.stringify(read).includes('test-credential')};
 },{ids,modern});
 assert.deepEqual(state,{mana:[73,51],seen:true,separate:true,sameWorld:true,portrait:'ribbon',city:'Tokyo',canRead:true,opened:true,clean:true});
 if(priorId){
   const balances=await p.evaluate(async id=>{
     const db=await import('./store.js'),{buildScene,sceneDefaults}=await import('./scenes.js');
     const s=db.readSave(JSON.stringify(await db.loadStory(id)));
     const next=buildScene(s.config,{...sceneDefaults(s.config),time:'same',follow:true},s);
     await db.save(next);
     const resumed=await db.loadStory(next.id);
     return [resumed.coins,resumed.people.guest0.life.money,resumed.config.cast.guest0.outfits.wear1.name,resumed.config.cast.guest0.mainCharacter];
   },priorId);
   assert.deepEqual(balances,[0,2,'Night coat',true]);
   console.log('0.3.5 cash, zero player balance, main cast and wardrobe survived import, continuation and resave.');
 }
 if(studio){
   const saved=await p.evaluate(async id=>{
     const db=await import('./store.js'),{play}=await import('./engine.js'),{chatMessages}=await import('./conversation.js');
     // An in-place update uses loadStory. Importing a backup deliberately
     // discards live retry jobs so it can never replay a paid generation.
     const s=await db.loadStory(id);
     const imported=db.readSave(JSON.stringify(s));
     if(imported.lastReply||imported.pending||imported.log.at(-1).source?.id!=='gen-previous')throw Error('Unsafe or lossy import.');
     const follow=play(s,{text:'Why that one? (silent917)',target:'guest0'},Math.random,true);
     const messages=chatMessages(follow.requests[0].prompt);
     return {time:s.time,style:s.config.cast.guest0.textStyle,source:s.log[s.lastReply.index].source,
       original:chatMessages(s.lastReply.prompt).at(-1).content,latest:messages.at(-1).content,
       previous:messages.at(-2).content,private:/silent813|silent917/.test(JSON.stringify(messages))};
   },studio.id);
   assert.deepEqual(saved,{time:studio.time,style:'One thought per line',source:{backend:'openrouter',model:'example/old',id:'gen-previous'},
       original:'Red clay or white?',latest:'Why that one?',previous:'“Red. I kept a piece of the first one.”',private:false});
   console.log('0.3.9 retained its receipt, voice, last reply and clock. The new turn only sent visible input.');
 }
 if(beforeRooms){
   const saved=await p.evaluate(async id=>{
     const db=await import('./store.js'),{editRoom,roomTitle,reconcileRooms}=await import('./rooms.js');
     const {registerSite,makeSite}=await import('./discovery.js'),{setHousehold,homeOf}=await import('./residences.js');
     let s=db.readSave(JSON.stringify(await db.loadStory(id)));
     if(roomTitle(s)!=='Pottery studio'||homeOf(s.config,'guest0')!=='home')throw Error('Original room or household disappeared.');
     s.config=editRoom(s,'work','area1',{title:'Art studio',description:'Soft clay on the wheel.'}).cfg;
     reconcileRooms(s);
     const apartment=registerSite(s.config,makeSite(s.config,'Ito 203','apartment'));
     s.config=setHousehold(apartment.cfg,apartment.key,['guest0']);
     await db.save(s);s=db.readSave(JSON.stringify(await db.loadStory(id)));
     return [s.time,roomTitle(s),s.room,s.people.guest0.visit.room,s.people.guest0.arrangements[0].room,homeOf(s.config,'guest0'),homeOf(s.config,'player')];
   },beforeRooms.id);
   assert.deepEqual(saved,[beforeRooms.time,'Art studio','area1','area1','area1','site1','home']);
   console.log('0.3.10 extra room, visit, appointment and shared address survived an edit, move, export and reload.');
 }
 if(beforePlaces){
   const saved=await p.evaluate(async id=>{
     const db=await import('./store.js'),{roomTitle}=await import('./rooms.js'),{homeOf}=await import('./residences.js');
     const {savePlace,removePlace,applyMapChange}=await import('./map-changes.js');
     let s=await db.loadStory(id);
     const edit=savePlace(s.config,'site1',{name:'Hana House',kind:'home',members:['guest0']});
     s=applyMapChange(s,edit.cfg,{key:'site1'});
     await db.save(s);s=db.readSave(JSON.stringify(await db.loadStory(id)));
     const before=[roomTitle(s),s.config.locations.site1,homeOf(s.config,'guest0'),s.people.guest0.arrangements[0].room];
     const change={key:'site1',removed:true,continueAt:'market'};
     const next=applyMapChange(s,removePlace(s.config,'site1'),change);await db.save(next,s,change);
     const after=db.readSave(JSON.stringify(await db.loadStory(id))),[point]=await db.checkpoints(id);
     return [before,after.time,after.place,homeOf(after.config,'guest0'),after.people.guest0.arrangements[0].status,roomTitle(point)];
   },beforePlaces.id);
   assert.deepEqual(saved,[['Tea room','Hana House','site1','living'],beforePlaces.time,'market',null,'cancelled','Tea room']);
   console.log('0.3.11 private apartment, room and plan survived editing. Deletion, transfer, plan cancellation and rewind verified.');
 }
 if(beforeBonds){
   for(let i=0;i<2;i++){
     await p.reload();
     await p.locator('#welcome .enterWorld').filter({hasText:'Before promises'}).click();
     await p.locator('#panel .sceneChoice').filter({hasText:'Summer break'}).click();
     await p.locator('#story .message').first().waitFor();
     await p.locator('#nav [data-act="journal"]:visible').click();await p.locator('[data-act="promises"]:visible').click();
     assert.equal(await p.locator('.promiseCard').count(),1);
     assert.match(await p.locator('.promiseCard').innerText(),/sister/);
     const result=await p.evaluate(async id=>{
       const db=await import('./store.js'),raw=await db.loadStory(id),s=db.readSave(JSON.stringify(raw));
       const {guest0:a,guest1:b}=s.people;
       return [s.time,a.trust,a.promises[0].by,a.promises[0].restored,b.promises?.length||0];
     },beforeBonds.id);
     assert.deepEqual(result,[beforeBonds.time,beforeBonds.trust,'player',true,0]);
   }
   console.log('0.3.12 delivered text recovered exactly once. Private ownership, clock, trust and reload verified.');
 }
 if(garden){
   for(let load=1;load<=2;load++){
     await p.reload();
     await p.locator('#welcome .enterWorld').filter({hasText:'Before calendars'}).click();
     await p.locator('#panel .sceneChoice').filter({hasText:'A promise'}).click();
     await p.locator('#story .message').first().waitFor();
     await p.waitForFunction(async id=>{
       const db=await import('./store.js');
       return (await db.loadStory(id))?.calendarVersion===1;
     },garden.id);
     const state=await p.evaluate(async id=>{
       const db=await import('./store.js'),{activity}=await import('./world.js');
       const s=db.readSave(JSON.stringify(await db.loadStory(id)));
       const rows=s.people.guest0.arrangements||[];
       return {texts:s.phone.book.map(m=>m.text),count:rows.length,at:rows[0]?.time,
        by:rows[0]?.from,where:activity('guest0',s.time,s)[1],time:s.time};
     },garden.id);
     assert.deepEqual(state,{texts:garden.texts,count:1,at:900,by:'npc',where:'park',time:918});
     await p.locator('[data-act="journal"]:visible').last().click();
     await p.locator('[data-act="plans"]:visible').last().click();
     assert.match(await p.locator('#panel').innerText(),/Garden/);
   }
   console.log('0.3.8 invitation recovered once. The 3 PM garden meeting, text history and 3:18 PM clock survived two scene loads.');
 }
 await browser.close();assert.deepEqual(errors,[]);
 console.log('Prior signed Android assets from three releases retained two scenes, mana, portrait, private memory, generated world and browser credentials at the same origin.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
