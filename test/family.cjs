// Exercise the real Android assets and persistence with a fictional previous
// save. Optional first argument is the extracted previous APK's asset path.
const {webview,errors,shot,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 let last='';
 const hit=async k=>{last=k;await p.locator('[data-act="'+k+'"]:visible').last().click();};
 const f=k=>p.locator('[data-field="'+k+'"]');
 const fit=async()=>{
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#panel,.pbody,.pfoot,.tieStack,.tieFaces,.pastRow,.familySteps,.familyFields,.familyName,.familySummary,.defaultEntry')]
     .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.scrollWidth,el.clientWidth]));
   assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const snap=async n=>{await fit();await shot(p,n);};
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const state=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory('summer');
   return {s,cards:(await db.worldCast(s)).cards,history:await db.checkpoints(s.id)};
 });
 const text=()=>p.locator('#panel').innerText();
 const notice=()=>p.locator('.castNotice').first().waitFor();
 const profile=async id=>{await hit('journal');await hit('characters');await hit('who:'+id);};
 const large={width:412,height:900},small={width:320,height:568};
 p.setDefaultTimeout(8500);
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async()=>{
     const {generateWorld,fillWorld}=await import('./geography.js'),{blankConfig,extraPerson}=await import('./settings.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const {save}=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='A summer in Tokyo';cfg.player.name='Ren Aoki';cfg.player.age=23;cfg.player.gender='Male';cfg.player.pronouns='He / him';cfg.populationTarget=1200;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     for(const [i,name,role,portrait] of [[0,'Kaede Kuroda','Art student','anownia'],[1,'Mio Ito','Bookseller','ribbon']]){
        cfg.cast['guest'+i]={...extraPerson(i),name,role,portrait,age:21,gender:'Female',pronouns:'She / her',relation:i===0?'partner':'friend',base:'work',routine:'day',goal:'social'};
     }
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'The last train',place:'tavern',time:'18:07',guests:['guest0'],romance:'natural'});
     s.id='summer';s.world='summer';s.savedAt=Date.now();s.away='paused';await save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',old);
   await p.reload();await selectLatest(p);
   await profile('guest0');
   assert.match(await text(),/Girlfriend/);
   await hit('background:guest0');await hit('past:pair:0');
   await f('years').fill('31');await hit('past:generate');assert.match(await text(),/0 to 21/);
   await f('years').fill('14');await hit('past:generate');await snap('History');
   await hit('past:edit:0');await f('event').fill('Kaede and Ren filled an old tin with train tickets and buried it by the red gate.');
   await hit('past:keep');await snap('Childhood');
   await hit('past:save');
   await p.locator('[data-act="family:guest0"]').waitFor();
   const start=(await state()).s;
   assert.equal(start.config.cast.guest0.playerPast.years,14);
   assert.equal(start.people.guest0.dating,true);
   await hit('family:guest0');await f('role').selectOption('mother');
   await f('name').fill('Ayako Kuroda');await f('job').fill('Florist');await f('age').fill('30');
   await hit('fm:home');assert.match(await text(),/at least 39/);
   await f('age').fill('47');
   await p.locator('.pbody').evaluate(el=>el.scrollTop=0);await snap('Family');
   await hit('fm:home');await f('address').selectOption('apartment');
   await f('name').fill('Kuroda Apartment');await snap('Home');
   await p.setViewportSize(small);await fit();await hit('fm:history');
   await fit();await hit('fm:past');await fit();await hit('past:back');
   await f('notes').fill('Kaede is saving for a second-hand camera.');
   await hit('fm:add');await f('key').selectOption('player');await f('kind').selectOption('neighbors');await f('years').fill('12');
   await hit('fm:preview');await fit();await hit('past:save');await hit('fm:keep');
   await hit('fm:add');await f('kind').selectOption('coworkers');await f('years').fill('4');await hit('fm:keep');
   await p.setViewportSize(large);await p.locator('.pbody').evaluate(el=>el.scrollTop=0);
   await snap('FamilyTies');
   await hit('fm:save');await p.locator('[data-act="family:guest2"]').waitFor();
   assert.match(await text(),/No phone number/);await snap('Relative');
   await hit('background:guest2');await snap('Relatives');
   assert.match(await text(),/21 years/);assert.match(await text(),/12 years/);assert.match(await text(),/4 years/);
   await p.locator('[data-act^="past:pair:"]').filter({hasText:'Kaede Kuroda'}).click();await hit('past:edit:1');await f('event').fill('Ayako helped Kaede make a blue paper heron.');
   await hit('past:keep');await hit('past:save');
   await p.locator('[data-act="family:guest2"]').waitFor();
   let r=await state(),m=r.s.people.guest2;
   assert.equal(r.s.time,start.time);assert.equal(r.s.turn,start.turn);
   assert.equal(r.s.config.locations[r.s.config.cast.guest2.homeKey],'Kuroda Apartment');
   assert.equal(m.castTies.guest0.label,'my daughter');assert.equal(m.castTies.guest1.kind,'coworkers');
   assert.match(m.castTies.guest0.past.events[1].text,/blue paper/);
   assert.ok(!JSON.stringify(r.s.people.guest0).includes('second-hand camera'));
   assert.equal(r.cards.length,2);assert.equal(r.cards[0].playerPast,undefined);assert.equal(r.s.people.guest0.dating,true);
   assert.ok(r.history.some(x=>x.beforeCastChange?.includes('Ayako')&&!x.people.guest2));
   await p.reload();await selectLatest(p);await profile('guest0');assert.match(await text(),/Girlfriend/);
   await hit('mind:guest0');await hit('background:guest0:memory');await p.locator('[data-act^="past:pair:"]').filter({hasText:'Ayako Kuroda'}).click();
   assert.match(await text(),/blue paper heron/);
   await hit('close');
   await p.reload();await hit('saves:summer');await hit('editWorld:summer');
   await hit('wc:family');await f('anchor').selectOption({index:1});await f('role').selectOption('brother');
   await f('name').fill('Tomo Kuroda');await hit('fm:home');await f('address').selectOption('home:new');
   await hit('fm:history');await hit('fm:save');await notice();
   const untouched=await state();assert.equal(untouched.cards.length,3);assert.ok(!untouched.s.people.guest3);
   await hit('wc:links');await hit('cl:new');await f('tie_kind').selectOption('friends');await hit('cl:past');
   await f('years').fill('6');await hit('past:generate');await hit('past:save');await hit('cl:save');await notice();
   assert.match(await text(),/6 years/);await hit('cl:done');
   await hit('wc:add:2');await hit('wc:confirm:2');await notice();
   r=await state();assert.equal(r.s.people.guest0.castTies.guest3.label,'my brother');
   assert.match(r.s.config.locations[r.s.config.cast.guest3.homeKey],/Tomo/);
   await hit('wc:edit:2');await p.locator('[data-act="mk:doneChar"]').waitFor();
   await hit('mk:doneChar');await notice();
   assert.ok((await state()).cards[2].homePlan);
   await hit('wc:edit:0');await hit('mk:past');await f('years').fill('16');await hit('past:generate');await hit('past:save');
   await hit('mk:doneChar');await notice();
   assert.equal((await state()).s.config.cast.guest0.playerPast.years,14);
   await hit('wc:sceneTools');await hit('wc:usePast:0');await hit('wc:applyPast:0');await notice();
   r=await state();assert.equal(r.s.config.cast.guest0.playerPast.years,16);
   assert.ok(r.s.people.guest0.dating);assert.equal(r.s.people.guest0.trust,start.people.guest0.trust);
   await hit('wc:main');await hit('wc:choose');await hit('wc:use:guest2');await hit('wc:kin:guest2');
   await hit('mk:doneChar');await notice();
   const promoted=(await state()).cards.find(x=>x.name==='Ayako Kuroda');
   assert.ok(promoted.homePlan);assert.equal(promoted.castLinks[0].past.years,21);
   assert.doesNotMatch(JSON.stringify(promoted),/second-hand camera/);
   assert.deepEqual(errors,[]);
   console.log('PASS • upgrade, family wizard, protected notes, earlier memories, editing, default homes and live links');
 }catch(e){console.error('Last action',last,(await text()).slice(-560));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
