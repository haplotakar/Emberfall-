const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const origin='https://appassets.androidplatform.net/**';
 const older=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 let last='';
 const el=act=>p.locator('[data-act="'+act+'"]:visible').last();
 const hit=async act=>{last=act;await el(act).click();};
 const field=k=>p.locator('[data-field="'+k+'"]');
 const load=()=>p.evaluate(async()=>(await import('./store.js')).loadStory('house'));
 const check=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:720});
     assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.areaChoice,.row,label.field,.currentRoom')]
       .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className)),[]);
   }
   assert.deepEqual(errors,[]);
   await shot(p,name);
 };
 try{
   p.setDefaultTimeout(14000);
   if(process.argv[2]){await p.route(origin,older);await p.reload();}
   await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet'}));
     cfg.title='Tokyo';cfg.player.name='Ren Hayashi';cfg.dice='story';cfg.encounters='off';cfg.player.portrait='anowmarcus';
     for(const [n,name] of ['Kaede Ito','Mio Aoki'].entries())cfg.cast['guest'+n]={...extraPerson(n),resides:true,name,age:24,role:'Artist',relation:'friend',base:'work',routine:'day',gender:'Female',portrait:n?'anowelara':'anownia'};
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Home for dinner',guests:[],closed:false,time:'19:00',place:'home',opening:'Warm light spills in from the kitchen.'});
     s.id=s.world='house';s.savedAt=Date.now();await db.save(s);
   });
   if(process.argv[2])await p.unroute(origin,older);
   await p.reload();await selectLatest(p);
   await hit('travel');await hit('rooms');await el('walkRoom:bed3').waitFor();
   assert.match(await el('walkRoom:kitchen').innerText(),/Within earshot/);
   await check('Home');
   await hit('editRooms');await el('sites:roomPeople').waitFor();
   assert.match(await el('sites:room:bed2').innerText(),/Kaede/);
   await check('Uses');
   await hit('sites:roomPeople');assert.equal(await field('bed_player').inputValue(),'bedroom');
   assert.equal(await field('bed_guest0').inputValue(),'bed2');assert.equal(await field('bed_guest1').inputValue(),'bed3');
   await check('Bedrooms');await field('bed_guest1').selectOption('bed2');
   await hit('sites:roomAssign');await el('sites:roomPeople').waitFor();
   assert.match(await el('sites:room:bed2').innerText(),/Mio/);
   await hit('sites:room:bed2');await field('roomName').fill('Upstairs loft');
   assert.match(await field('roomUse').innerText(),/Default · Sleeping/);
   await field('roomSound').selectOption('silent');await check('Sound');
   await hit('sites:roomSave');await el('sites:roomPeople').waitFor();await hit('close');
   await hit('travel');await hit('rooms');assert.match(await el('walkRoom:bed2').innerText(),/Out of earshot/);
   await hit('roomDoor:closed');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('house')).houseDoors?.home?.main==='closed');
   await p.reload();await selectLatest(p);
   await hit('travel');await hit('rooms');
   assert.match(await el('walkRoom:kitchen').innerText(),/Call out/);
   assert.match(await el('walkRoom:bed2').innerText(),/Upstairs loft/);
   await hit('close');
   await p.fill('#input','*I call out* Kaede, can you come here? (Keep the gift a surprise.)');
   await p.click('#send');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('house')).people.guest0.visit?.room==='main');
   const story=await load();
   assert.ok(!story.people.guest1.visit);assert.ok(story.log.some(x=>x.text.includes('comes in from the kitchen')));
   assert.doesNotMatch(JSON.stringify(story.people),/Keep the gift/);
   assert.match(story.log.findLast(x=>x.who==='guest0').text,/clear the table/);
   const result=await p.evaluate(async s=>{
     const {readSave}=await import('./store.js'),{actorRoom}=await import('./rooms.js');
     const saved=readSave(JSON.stringify(s));
     return [actorRoom(saved,'guest0',1410,'home'),actorRoom(saved,'guest1',1410,'home')];
   },story);
   assert.deepEqual(result,['bed2','bed2']);await check('CallOut');
   console.log('Household upgrade, room sound, saved shared bedrooms and an audible call passed.');
 }catch(e){console.error(last,(await p.locator('body').innerText()).slice(-360));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
