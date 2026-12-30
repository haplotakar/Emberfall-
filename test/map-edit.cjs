// Exercise editing, cancellation, deletion and recovery at phone sizes.
// In-memory test browser, synthetic story and local artwork only.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(undefined,false);
 p.setDefaultTimeout(55000);
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last(),hit=async k=>{await el(k).click();};
 const field=k=>p.locator('[data-field="'+k+'"]');
 const person=k=>p.locator('[data-resident="'+k+'"]');
 const panel=()=>p.locator('#panel').innerText();
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js');
   const s=await db.loadStory(await db.getPref('active'));db.readSave(JSON.stringify(s));return s;
 });
 const fit=async label=>assert.deepEqual(await p.evaluate(()=>{
   let bad=[];
   for(const e of document.querySelectorAll('#panel,.pbody,.pfoot,.phead,.placeEffects,.placeRemoval,.householdList,.field,.placeTile,.managePlace,.mapcards,.undoPlace,.row,.toggle')){
     if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)bad.push([e.nodeName,e.className,e.clientWidth,e.scrollWidth]);
   }
   return bad;
 }),[],label);
 const widths=async label=>{
   for(const width of [320,360,412,448,768]){await p.setViewportSize({width,height:745});await fit(label+' '+width);}
   await p.setViewportSize({width:412,height:900});
 };
 const snap=async name=>{await shot(p,name);await fit(name);console.log(name);};
 try{
 await p.evaluate(async()=>{
   const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),{book}=await import('./plans.js'),db=await import('./store.js');
   const {registerSite,makeSite}=await import('./discovery.js'),{editRoom}=await import('./rooms.js');
   let cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet'}));
   cfg.title='Tokyo';cfg.player.name='Ren';cfg.dice='story';cfg.player.portrait='anowmarcus';
   cfg.cast.guest0={...extraPerson(0),name:'Kaede Ito',age:23,role:'Ceramics student',relation:'friend',base:'work',routine:'day',mainCharacter:true,gender:'Female',dere:'Tsundere',style:'Wry',portrait:'anownia'};
   cfg.cast.guest1={...extraPerson(1),name:'Mio Aoki',age:24,role:'Illustrator',relation:'friend',gender:'Female',base:'market',portrait:'anowelara',generated:true};
   for(const [name,type] of [['Rosewood 402','landmark'],['Maple Bakery','tavern']])cfg=registerSite(cfg,makeSite(cfg,name,type)).cfg;
   const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'An afternoon in Shinjuku',guests:['guest0'],time:'12:00',place:'site1',opening:'Light rain blurs the rooftops beyond the window.'});
   s.config=editRoom(s,'site1',null,{title:'Pottery studio',description:'A row of tiny blue cups stands by the window.'}).cfg;
   s.room='area1';s.people.guest0.visit={room:'area1',since:s.time,until:s.time+15,place:'site1',task:'Glazing a small cup'};
   if(book(s,'guest0',{time:s.time+180,place:'site1',room:'area1',title:'Tea after class',channel:'text',from:'npc'}).error)throw Error('Plan setup failed');
   // Use the bundled image in a saved data URI to test picture recovery.
   const picture=await fetch('./art/japanhome.webp').then(r=>r.blob());
   const image=await new Promise((ok,fail)=>{const file=new FileReader();file.onerror=fail;file.onload=()=>ok(file.result);file.readAsDataURL(picture);});
   s.config.placeImages={site1:image};
   s.id='manage';s.world='tokyo';s.savedAt=Date.now();await db.save(s);
 });
 await p.reload();await selectLatest(p);
 const original=await read();
 const list=async()=>{await hit('travel');await hit('places');await el('sites:new').waitFor();};
 await list();await widths('place cards');await snap('ManagePlaces');
 await p.locator('#findPlace').fill('Rosewood');
 assert.equal(await p.locator('.placeTile:visible').count(),1);
 await hit('sites:edit:site1');
 assert.equal(await field('placeKind').inputValue(),'landmark');assert.equal(await field('placeLabel').inputValue(),'Rosewood 402');
 await field('placeKind').selectOption('apartment');
 await field('placeLabel').fill('Kaede’s Apartment');
 await field('placeDetail').fill('A tiny blue cat guards the umbrella stand. Through an open window, you can hear the rain.');
 await person('guest0').check();
 await widths('new address');await snap('EditPlace');
 await hit('sites:remove');await hit('sites:cancelDelete');
 assert.equal(await field('placeKind').inputValue(),'apartment');assert.ok(await person('guest0').isChecked());
 assert.equal(await field('placeLabel').inputValue(),'Kaede’s Apartment');
 assert.match(await field('placeDetail').inputValue(),/blue cat/);
 assert.equal(JSON.stringify((await read()).config),JSON.stringify(original.config));
 await hit('sites:save');await el('sites:rooms').waitFor();
 assert.match(await panel(),/Kaede Ito/);assert.match(await panel(),/Saved scenery/);
 await widths('saved details');await snap('PlaceDetails');
 const saved=await read();
 assert.equal(saved.time,720);assert.equal(saved.room,'area1');
 assert.equal(saved.config.cast.guest0.homeKey,'site1');
 assert.equal(saved.config.placeImages.site1,original.config.placeImages.site1);
 await hit('sites:rooms');assert.match(await panel(),/Pottery studio/);assert.match(await panel(),/Balcony/);
 await hit('sites:view:site1');await hit('sites:list');
 await p.locator('#findPlace').fill('Kaede Ito');assert.equal(await p.locator('.placeTile:visible').count(),1);
 await hit('sites:view:site1');await hit('sites:remove');
 assert.match(await panel(),/Kaede Ito/);assert.match(await panel(),/3:00 PM/);assert.match(await panel(),/Visits end/);
 assert.equal(await field('continueAt').inputValue(),'home');
 await field('continueAt').selectOption('park');
 await widths('delete confirmation');await snap('DeletePlace');
 await hit('sites:view:site1');assert.deepEqual((await read()).config,saved.config);
 await hit('sites:remove');await field('continueAt').selectOption('park');
 await hit('sites:delete');await el('undo').waitFor();await widths('undo');await snap('PlaceUndo');
 assert.equal(await el('sites:view:site1').count(),0);
 const gone=await read();assert.equal(gone.place,'park');assert.equal(gone.time,720);
 assert.equal(gone.config.cast.guest0.homeKey,undefined);assert.equal(gone.people.guest0.arrangements[0].status,'cancelled');
 assert.equal(gone.config.placeImages.site1,undefined);assert.equal(gone.room,undefined);
 await hit('undo');await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Pottery studio');
 const undone=await read();
 assert.deepEqual(undone.config,saved.config);assert.deepEqual(undone.people,saved.people);
 await list();await hit('sites:view:site1');await hit('sites:remove');await hit('sites:delete');await el('undo').waitFor();
 await hit('close');await p.reload();await selectLatest(p);
 assert.equal((await read()).place,'home');await list();
 assert.equal(await el('sites:view:site1').count(),0);
 await hit('sites:edit:work');assert.equal(await field('placeKind').inputValue(),'work');
 await field('placeKind').selectOption('home');await field('placeLabel').fill('Hana House');await person('guest1').check();
 await hit('sites:save');await el('sites:rooms').waitFor();assert.match(await panel(),/Mio Aoki/);
 await hit('sites:list');await hit('sites:view:market');await hit('sites:remove');assert.match(await panel(),/Usual destination/);
 await hit('sites:delete');await el('undo').waitFor();await hit('close');
 await p.reload();await selectLatest(p);const after=await read();
 assert.equal(after.config.locations.work,'Hana House');assert.equal(after.config.cast.guest1.homeKey,'work');
 assert.equal(after.config.locations.market,undefined);assert.equal(after.config.cast.guest0.base,'');
 const points=await p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
   const ps=await db.checkpoints(s.id);
   return ps.map(pt=>{db.readSave(JSON.stringify(pt));return [pt.beforeMapChange,pt.config.placeImages?.site1?.length];});
 });
 assert.ok(points.some(([label,size])=>label==='Before deleting Kaede’s Apartment'&&size===original.config.placeImages.site1.length));
 await hit('actions');await hit('checkpoint');
 const recovery=p.locator('#panel [data-act^="recover:"]').filter({hasText:'Before deleting Kaede’s Apartment'}).first();
 await recovery.click();await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Pottery studio');
 const restored=await read();
 assert.notEqual(restored.id,after.id);assert.equal(restored.place,'site1');assert.equal(restored.config.placeImages.site1,saved.config.placeImages.site1);
 assert.equal(restored.people.guest0.arrangements[0].status,'confirmed');
 await hit('worlds');await hit('home');
 await hit('create');await hit('mk:preset:fantasy');await hit('mk:qFill');await hit('mk:qFinish');
 for(let i=0;i<15&&await p.locator('#answerList').count();i++)await hit('mk:qPick:0');
 await hit('mk:places');await hit('sites:edit:landmark');
 await field('placeKind').selectOption('apartment');await field('placeLabel').fill('Tulip Court');
 await field('livesHere').check();await hit('sites:save');await el('sites:rooms').waitFor();
 await hit('sites:list');await hit('sites:view:tavern');await hit('sites:remove');await hit('sites:delete');
 await el('sites:back').waitFor();await hit('sites:back');
 assert.equal(await field('tavern').count(),0);assert.equal(await field('landmark').inputValue(),'Tulip Court');
 const draft=await p.evaluate(async()=>{const db=await import('./store.js');return (await db.getPref('setupDraft')).cfg;});
 assert.equal(draft.atlas.playerHome,'landmark');assert.equal(draft.locations.tavern,undefined);
 assert.deepEqual(errors,[]);console.log('Old venue conversion, generated addresses, search, cancellation, deletion, undo, rewind with art, reload, wizard and phone layouts passed.');
 }catch(e){console.error('Panel',String(await panel().catch(()=>'' )).slice(0,530),errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
