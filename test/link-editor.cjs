// Edit a pre-connections world, then use the same editor inside the character
// wizard. No model, real-world data, app account or network access is used.
const {webview,untilSaved,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const f=k=>p.locator('[data-field="'+k+'"]');
 const fit=async()=>{
   const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel,.pbody,.pfoot,.tieStack,.tieFaces,.tieRow,.tiePick,.defaultEntry')]
     .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.scrollWidth,el.clientWidth]));
   assert.deepEqual(overflow,[]);assert.deepEqual(errors,[]);
 };
 const snap=async n=>{await fit();await shot(p,n);};
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const state=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory('old');
   return {s,cards:(await db.worldCast(s)).cards,history:await db.checkpoints(s.id)};
 });
 const panel=()=>p.locator('#panel').innerText();
 const notice=()=>p.locator('.castNotice').first().waitFor();
 p.setDefaultTimeout(30000);
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async()=>{
     const {generateWorld,fillWorld}=await import('./geography.js'),{blankConfig,extraPerson}=await import('./settings.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const {save}=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='A summer in Tokyo';cfg.player.name='Ren Aoki';cfg.player.gender='Male';cfg.player.pronouns='He / him';cfg.populationTarget=1287;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     for(const [i,name,role,portrait] of [[0,'Kaede Kuroda','Art student','anownia'],[1,'Mio Ito','Bookseller','ribbon']]){
        cfg.cast['guest'+i]={...extraPerson(i),name,role,portrait,age:24,gender:'Female',pronouns:'She / her',relation:'friend',base:'work',routine:'day',goal:'social'};
     }
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'The last train',place:'tavern',time:'18:07',guests:['guest0']});
     s.id='old';s.world='summer';s.away='paused';s.savedAt=Date.now();await save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',old);
   await p.reload();await hit('saves:old');await hit('editWorld:old');
   const oldStory=(await state()).s;
   await snap('LinksWorld');
   await hit('wc:links');await hit('cl:new');await f('tie_kind').selectOption('childhood');
   await f('tie_shared').fill('They grew up in the same building and made a time capsule on the roof.');
   await f('tie_knows').fill('Mio writes adventure novels under a pen name.');
   await f('tie_knownBy').fill('Kaede plans to apply to art school in Kyoto.');
   await p.locator('.pbody').evaluate(el=>el.scrollTop=0);await snap('LinksForm');
   await p.locator('.pbody').evaluate(el=>el.scrollTop=el.scrollHeight);await snap('LinksNotes');
   await hit('cl:save');await notice();await snap('LinksPairs');
   assert.deepEqual((await state()).s,oldStory);
   await hit('cl:new');await f('tie_kind').selectOption('friends');await hit('cl:save');
   assert.match(await panel(),/already have a connection/);await hit('cl:list');
   await hit('cl:apply:0');await hit('cl:confirm:0');await notice();
   let result=await state();
   const pair=result.s.people.guest0;
   assert.match(await panel(),/In this scene/);assert.equal(await p.locator('[data-act="cl:apply:0"]').count(),0);
   assert.equal(pair.castTies.guest1.kind,'childhood');
   assert.equal(pair.life.connections.guest1.stage,3);
   assert.ok(!JSON.stringify(pair).includes('Kyoto'));
   assert.ok(result.history.some(s=>s.beforeCastChange?.includes('Before connecting')&&!s.people.guest0.castTies));
   assert.equal(result.s.time,oldStory.time);
   await hit('cl:done');await hit('wc:new');await hit('mk:gender:Male');
   await f('name').fill('Haru Mori');await f('role').fill('Illustrator');await hit('mk:links');await hit('cl:new');
   assert.match(await panel(),/Haru Mori/);
   await f('tie_kind').selectOption('aware');assert.equal(await f('tie_knownBy').count(),0);
   await f('tie_knows').fill('He recognizes her work from a magazine.');
   await f('tie_quiet').check();await hit('cl:save');await hit('cl:done');
   assert.equal(await f('name').inputValue(),'Haru Mori');await hit('mk:doneChar');await notice();
   result=await state();
   assert.equal(result.cards.length,3);assert.equal(result.cards[2].castLinks[0].kind,'aware');
   await hit('wc:add:2');await hit('wc:confirm:2');await notice();
   result=await state();assert.equal(result.s.people.guest2.castTies.guest0.kind,'aware');
   assert.equal(result.s.people.guest0.castTies.guest2,undefined);
   await hit('wc:edit:1');await f('name').fill('Mio Tanaka');await hit('mk:links');
   assert.match(await panel(),/Kaede Kuroda & Mio Tanaka/);
   await hit('cl:edit:0');await f('tie_knownBy').fill('Kaede paints in watercolor.');await hit('cl:save');await hit('cl:done');
   await hit('mk:doneChar');await notice();
   result=await state();
   assert.equal(result.cards[0].castLinks[0].knownBy,'Kaede paints in watercolor.');
   assert.equal(result.s.people.guest1.castTies.guest0.knows,'Kaede plans to apply to art school in Kyoto.');
   await hit('wc:links');await snap('LinksSaved');await p.setViewportSize({width:320,height:640});await fit();
   await hit('cl:edit:0');await f('tie_kind').selectOption('custom');await fit();await hit('cl:save');
   assert.match(await panel(),/both viewpoints/);await f('tie_label').fill('My coach');await f('tie_theirLabel').fill('My pupil');
   await hit('cl:save');await notice();await fit();await hit('cl:done');
   await hit('wc:remove:1');assert.match(await panel(),/connections and notes/);await hit('wc:removeNow:1');await notice();
   result=await state();assert.equal(result.cards[0].castLinks,undefined);assert.ok(result.cards[1].castLinks);
   assert.equal(result.s.people.guest0.castTies.guest1.kind,'childhood');
   await p.reload();await hit('saves:old');await hit('editWorld:old');await hit('wc:links');
   assert.equal(await p.locator('.tieRow').count(),1);await hit('cl:edit:0');await hit('cl:remove');await hit('cl:erase');await notice();
   assert.equal(await p.locator('.tieRow').count(),0);await fit();
   await hit('cl:done');await hit('wc:done');await hit('load:old');
   await p.locator('#story .message').first().waitFor();await hit('actions');await hit('checkpoint');
   const restore=p.locator('#panel [data-act^="recover:"]').filter({hasText:'Before connecting'}).first();
   await restore.click();
   await untilSaved(p,async()=>{const db=await import('./store.js'),id=await db.getPref('active');return id&&id!=='old';});
   const restored=await p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
   assert.ok(!restored.people.guest0.castTies&&!restored.people.guest2);
   assert.equal(restored.time,oldStory.time);
   assert.equal((await state()).s.people.guest0.castTies.guest1.kind,'childhood');
   assert.deepEqual(errors,[]);
   console.log('Cast link creation, per-character notes, duplicates, selective application, rewind, one-way familiarity, rename, removal and reload passed.');
 }catch(e){
   console.error((await panel().catch(()=>'' )).slice(0,520));await shot(p,'LinksFailure');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
