// Use the actual Android assets against the local WebView origin. No model or network.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(undefined,false);p.setDefaultTimeout(30000);
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last();
 const hit=async k=>{await el(k).click();};
 const field=k=>p.locator('[data-field="'+k+'"]');
 const resident=id=>p.locator('[data-resident="'+id+'"]');
 const save=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const panel=()=>p.locator('#panel').innerText();
 const fit=async(label='')=>assert.deepEqual(await p.evaluate(()=>{
   let bad=[];for(const e of document.querySelectorAll('#panel,.pbody,.pfoot,.areaChoice,.householdList,label,.roomLink,.mapcards,.byline,.inputline')){
      if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)bad.push([e.nodeName,e.className,e.clientWidth,e.scrollWidth]);
   }return bad;
 }),[],label);
 const snap=async name=>{await shot(p,name);await fit(name);console.log(name);};
 const widths=async label=>{
   for(const width of [320,360,412,448,768]){await p.setViewportSize({width,height:760});await fit(label+' '+width);}
   await p.setViewportSize({width:412,height:900});
 };
 try{
 await p.evaluate(async()=>{
   const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
   const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet'}));
   cfg.title='Tokyo';cfg.player.name='Ren';cfg.dice='story';cfg.player.portrait='anowmarcus';
   cfg.cast.guest0={...extraPerson(0),name:'Kaede Ito',age:23,role:'Ceramics student',relation:'friend',base:'work',routine:'day',mainCharacter:true,gender:'Female',dere:'Tsundere',style:'Wry',portrait:'anownia'};
   cfg.cast.guest1={...extraPerson(1),name:'Mio Aoki',age:24,role:'Illustrator',relation:'friend',gender:'Female',base:'market',portrait:'anowelara',generated:true};
   const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'A quiet evening',guests:[],time:'19:50',place:'market',opening:'The shutters have come down at the market. A light drizzle softens the lights along the street.'});
   s.id='visit';s.world='tokyo';s.savedAt=Date.now();await db.save(s);
 });
 await p.reload();await selectLatest(p);
 await hit('travel');await hit('places');await el('sites:new').waitFor();await snap('Places');
 await hit('sites:new');await field('placeKind').selectOption('apartment');
 assert.ok(await resident('guest0').isVisible());await resident('guest0').check();
 assert.match(await panel(),/Kaede Ito’s Apartment/);
 await field('placeDetail').fill('Warm light spills onto a tiled landing. A little blue cat guards the umbrella stand.');
 await widths('residence form');await snap('ResidenceForm');
 await hit('sites:save');await el('sites:rooms').waitFor();assert.match(await panel(),/Kaede Ito’s Apartment/);await snap('Apartment');
 let s=await save();assert.equal(s.config.cast.guest0.homeKey,'site1');assert.equal(s.config.locations.home,'Studio apartment');
 assert.equal(s.config.locations.site1,'Kaede Ito’s Apartment');assert.equal(s.time,1190);
 await hit('sites:rooms');await el('sites:room:living').waitFor();await hit('sites:room:living');
 await field('roomName').fill('Window lounge');await field('roomDetail').fill('A paper crane hangs from the curtain rail. Below it, two floor cushions face the rain-streaked window.');
 await widths('room form');await snap('RoomEditor');await hit('sites:roomSave');await el('sites:roomNew').waitFor();
 await hit('sites:roomNew');await field('roomName').fill('Pottery corner');await field('roomDetail').fill('Rows of blue-glazed cups sit on a drying rack.');
 await hit('sites:roomSave');await el('sites:room:area1').waitFor();await snap('ApartmentRooms');await widths('room list');
 await hit('sites:room:balcony');await hit('sites:roomRemove');await hit('sites:roomDelete');await hit('sites:roomRestore:balcony');
 await el('sites:room:balcony').waitFor();await hit('sites:view:site1');await hit('go:site1');await p.waitForFunction(()=>document.querySelector('.roomLink')?.textContent==='Front door');
 await snap('Doorstep');s=await save();assert.equal(s.place,'site1');assert.equal(s.config.cast.guest0.homeKey,'site1');assert.equal(Object.keys(s.people).length,2);
 await p.locator('#suggestions button').filter({hasText:'Knock'}).click();await p.getByText(/Kaede Ito opens the door/).last().waitFor();await snap('Knock');
 await hit('rooms');await hit('walkRoom:area1');await p.waitForFunction(()=>document.querySelector('.roomLink').textContent==='Pottery corner');
 assert.match(await p.locator('#story').innerText(),/blue-glazed cups/);
 await p.reload();await selectLatest(p);assert.equal((await save()).room,'area1');
 await hit('rooms');await hit('editRooms');await hit('sites:room:area1');await field('roomName').fill('Clay studio');await hit('sites:roomSave');
 await el('sites:room:area1').waitFor();await hit('close');assert.equal(await p.locator('.roomLink').innerText(),'Clay studio');
 await hit('rooms');await hit('editRooms');await hit('sites:room:area1');await hit('sites:roomRemove');assert.match(await panel(),/You, visitors/);await hit('sites:roomDelete');
 await el('sites:roomNew').waitFor();assert.equal((await save()).room,'main');await hit('close');
 await hit('actions');await hit('characters');await hit('change:guest0');await p.locator('#persona summary').click();
 assert.equal(await field('livingAt').inputValue(),'site1');await field('livingAt').scrollIntoViewIfNeeded();await snap('HomeAddress');await hit('mk:doneChar');
 await p.waitForFunction(()=>!document.querySelector('#panel').open);assert.equal((await save()).config.cast.guest0.homeKey,'site1');
 await hit('travel');await hit('places');await hit('sites:home');await field('placeLabel').fill('Mio’s garden house');await resident('guest1').check();
 await hit('sites:save');await el('sites:rooms').waitFor();await hit('sites:edit');
 assert.ok(await resident('guest1').isChecked());await resident('guest0').check();assert.match(await panel(),/Moves from Kaede/);await hit('sites:save');await el('sites:rooms').waitFor();
 s=await save();assert.equal(s.config.cast.guest0.homeKey,'site2');assert.equal(s.config.cast.guest1.homeKey,'site2');
 await hit('sites:list');await hit('sites:view:work');await hit('sites:rooms');await hit('sites:room:lecture');
 await field('roomName').fill('West lecture hall');await hit('sites:roomSave');await el('sites:room:lecture').waitFor();await hit('close');
 await p.reload();await selectLatest(p);
 const result=await p.evaluate(async()=>{
   const db=await import('./store.js'),{roomTitle}=await import('./rooms.js');
   const s=db.readSave(JSON.stringify(await db.loadStory(await db.getPref('active'))));
   return [roomTitle(s,'work','lecture'),roomTitle(s,'site1','living'),s.config.cast.guest0.homeKey,roomTitle(s,'home','main')];
 });
 assert.deepEqual(result,['West lecture hall','Window lounge','site2','Living room']);
 assert.deepEqual(errors,[]);console.log('Map, custom residences, private visits, profiles, independent room changes, reload, backup and narrow layouts passed.');
 }catch(e){console.error('Panel',String(await panel().catch(()=>'' )).slice(0,520),errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
