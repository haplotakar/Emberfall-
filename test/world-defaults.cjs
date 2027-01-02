// A prior APK can supply an actual pre-editor database on the same origin.
// No real saves, keys, network requests or paid generation are required.
const {webview,untilSaved,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(60000);
 const hit=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
 const field=key=>p.locator('[data-field="'+key+'"]');
 const match=txt=>p.locator('#panel').getByText(txt,{exact:true}).first().waitFor();
 const cards=()=>p.evaluate(async()=>{const db=await import('./store.js');return (await db.worldCast(await db.loadStory('morning'))).cards;});
 const read=id=>p.evaluate(async id=>(await import('./store.js')).loadStory(id),id);
 const active=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const fit=async()=>assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel[open],.pbody,.pfoot,.defaultEntry,.defaultName,.castHeading,.editWorld')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.clientWidth,el.scrollWidth])),[]);
 const snap=async name=>{await fit();await shot(p,name);console.log(name);};
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const {save}=await import('./store.js'),{memory}=await import('./world.js');
     for(const [world,id,title] of [['other','twin','Other world'],['town','morning','Coffee before class'],['town','evening','Under the lanterns']]){
       const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
       cfg.title='Tokyo after hours';cfg.player.name='Ren Aoki';cfg.player.gender='Male';cfg.player.pronouns='He / him';cfg.populationTarget=1000;
       cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
       if(world==='town'){
         cfg.cast.guest0={...extraPerson(0),name:id==='morning'?'Aoi Sato':'Kaede Kuroda',role:'Ceramics student',relation:'partner',commitment:'dating',sharedNumber:true,portrait:'anownia',style:'Wry',dere:'Tsundere',age:24,base:'work',routine:'day',goal:'social',mainCharacter:true};
         cfg.cast.guest1={...extraPerson(1),name:'Haru Mori',gender:'Male',pronouns:'He / him',relation:'friend',role:'Photographer',generated:true,portrait:'anowmarcus',base:'market',routine:'day',goal:'income'};
       }
       const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title,place:'tavern',time:id==='evening'?'19:42':'09:07',guests:world==='town'?['guest0']:[]});
       s.id=id;s.world=world;s.away='off';s.savedAt=Date.now();
       if(world==='town'){memory(s,'guest0','Our private promise '+id,'private',null);s.people.guest0.trust=89;}
       await save(s);
     }
   });
   if(process.argv[2])await p.unroute(origin+'**',old);
   await p.reload();
   await hit('saves:evening');await snap('WorldPicker');
   const before=await read('evening');
   await hit('editWorld:evening');await match('Default characters');await snap('WorldDefaults');
   assert.deepEqual(await p.locator('.defaultName b').allTextContents(),['Kaede Kuroda']);
   await hit('wc:new');await hit('mk:gender:Female');
   await field('name').fill('Mio Tachibana');await field('role').fill('Bookshop owner');
   await hit('mk:portraits');await hit('mk:pick:ribbon');await hit('mk:useFace:ribbon');await hit('mk:editBack');
   await field('mainCharacter').check();await field('sharedNumber').check();
   await field('relation').selectOption('friend');await hit('mk:qPick:0');await hit('mk:qPick:0');
   await field('personality').fill('Collects handwritten recipes. Patient, dry wit.');
   await p.locator('.pbody').evaluate(el=>el.scrollTop=0);await snap('DefaultDesign');
   await hit('mk:doneChar');await match('Mio Tachibana');await snap('DefaultSaved');
   let record=await cards();assert.equal(record.length,2);const mio=record[1];
   assert.equal(mio.history,'Grew up together. At ease');assert.ok(mio.sharedNumber&&mio.mainCharacter);
   assert.equal(mio.relation,'friend');assert.equal(mio.portrait,'ribbon');
   assert.deepEqual(await read('evening'),before);
   await hit('wc:choose');await match('Haru Mori');await hit('wc:use:guest1');await hit('mk:doneChar');await match('Haru Mori');
   assert.equal((await cards()).length,3);
   await hit('wc:remove:2');await hit('wc:main');await match('Haru Mori');
   await hit('wc:remove:2');await hit('wc:removeNow:2');await match('Default characters');
   assert.equal((await cards()).length,2);assert.ok((await read('evening')).people.guest1);
   await hit('wc:edit:1');await field('name').fill('Discard edits');assert.ok(await p.evaluate(()=>window.tryBack()));
   await match('Mio Tachibana');
   for(const [width,height] of [[320,624],[740,360],[412,900]]){
     await p.setViewportSize({width,height});await fit();
   }
   await field('castScene').selectOption('morning');
   await p.locator('[data-act="wc:add:0"]').waitFor();
   assert.equal(await field('castScene').inputValue(),'morning');
   assert.equal(await p.locator('[data-act="wc:add:0"]').count(),1,'guest0 differs on another branch');
   const first=await read('morning');await hit('wc:add:1');await snap('DefaultJoin');await hit('wc:confirm:1');
   await match('Mio Tachibana added to Coffee before class.');
   const changed=await read('morning');assert.equal((await active()).id,'evening');
   assert.equal(changed.time,first.time);assert.deepEqual(changed.log,first.log);assert.equal(changed.turn,first.turn);
   assert.equal(changed.people.guest0.trust,89);assert.deepEqual(changed.people.guest0.memories,first.people.guest0.memories);
   assert.equal(changed.config.cast.guest2.name,mio.name);assert.ok(!changed.people.guest2.visit&&!changed.scene.guests.includes('guest2'));
   assert.ok(!Object.values(changed.people.guest2.memories).some(m=>m.text.includes('private promise')));
   await p.reload();await hit('saves:twin');await hit('editWorld:twin');await match('No default characters yet');await snap('DefaultEmpty');await hit('wc:done');await hit('close');
   await hit('saves:evening');await hit('load:evening');await p.locator('#story .message').first().waitFor();
   await hit('worlds');await hit('editWorld');await match('Mio Tachibana');
   await hit('wc:add:1');await hit('wc:confirm:1');await match('Mio Tachibana added to Under the lanterns.');
   await hit('wc:edit:1');await field('name').fill('Mio Ito');await hit('mk:doneChar');await match('Mio Ito');
   await snap('DefaultRoster');
   assert.equal(await p.locator('[data-act="wc:add:1"]').count(),0);
   await hit('wc:done');await hit('characters');await match('Mio Tachibana');await hit('close');
   assert.equal((await active()).config.cast.guest2.name,mio.name);
   await hit('worlds');await hit('selectScene');await hit('startScene:evening');await hit('fresh:evening');
   await match('Mio Ito');await snap('DefaultGuests');assert.equal(await p.locator('.castchips button').count(),2);
   await field('title').fill('A different summer');await hit('mk:playDefault');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.list()).length===4;});
   const fresh=await active();assert.equal(fresh.world,'town');assert.equal(fresh.scene.follow,false);
   assert.deepEqual(Object.values(fresh.config.cast).map(c=>c.name),['Kaede Kuroda','Mio Ito']);
   assert.ok(!JSON.stringify(fresh.people).includes('Our private promise'));assert.equal(fresh.scene.guests.length,0);
   await hit('worlds');await hit('selectScene');await hit('load:morning');await untilSaved(p,async()=>await (await import('./store.js')).getPref('active')==='morning');
   await hit('worlds');await hit('selectScene');await hit('startScene:morning');await hit('scene:morning');
   await match('Kaede Kuroda');await field('title').fill('One more cup');await hit('mk:playDefault');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.list()).length===5;});
   const follow=await active();assert.equal(follow.scene.follow,true);
   assert.deepEqual(Object.values(follow.config.cast).map(c=>c.name),['Aoi Sato','Haru Mori','Mio Tachibana','Kaede Kuroda']);
   assert.ok(follow.people.guest0.dating);assert.ok(follow.people.guest0.memories.some(m=>m.text==='Our private promise morning'));
   assert.ok(!follow.people.guest3.memories.some(m=>m.text.includes('private promise')));
   assert.deepEqual(errors,[]);console.log('Default cast verified on upgrade, creation, edit, promotion, removal, explicit inclusion, same-title worlds and both scene paths.');
 }catch(e){
   console.error((await p.locator('#panel').innerText({timeout:2000}).catch(()=>'' )).slice(0,340));
   await shot(p,'WorldFailure');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1)});
