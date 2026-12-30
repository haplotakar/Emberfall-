// Reuse a real prior release on the same origin to exercise a pre-upgrade
// save, not a product migration that replaces or edits old memories.
const {webview,selectLatest,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(90000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const open=async()=>{await hit('journal');await hit('characters');await hit('who:guest0');await hit('mind:guest0');};
 const find=value=>p.locator('#findRecall').fill(value);
 const list=p.locator('.recollection p');
 const origin='https://appassets.androidplatform.net/';
 const serve=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 try{
   if(process.argv[2]){await p.route(origin+'**',serve);await p.reload();}
   await p.evaluate(async()=>{
     const {blankConfig,extraPerson}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),{setGender}=await import('./names.js');
     const {save}=await import('./store.js'),{memory}=await import('./world.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='A morning in Tokyo';cfg.player.name='Ren Aoki';setGender(cfg.player,'Male');cfg.populationTarget=1000;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     const id='guest0',c=cfg.cast[id]={...extraPerson(0),name:'Kaede Kuroda',role:'Ceramics student',relation:'partner',commitment:'dating',sharedNumber:true,
        portrait:'anownia',style:'Wry',dere:'Tsundere',age:24,base:'work',routine:'day',goal:'social',interest:'pottery'};
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Coffee at noon',place:'home',time:'09:07',guests:[id],focus:[id]});
     const p=s.people[id];p.memories=[];p.important=[];
     s.time=2*1440+9*60+5;s.away='off';s.scene.since=s.time;
     p.visit={place:s.place,room:s.room||'main',since:s.time,until:s.time+90,task:'Having coffee',reason:'Visiting before class.'};
     memory(s,id,'Traveler texted: I left a book called The Traveler on the table.','private',null);
     s.time++;
     memory(s,id,'Traveler said: See you at noon. Noonish.');
     memory(s,id,'Kaede Kuroda: “Noonish is not noon.” She checks her watch. “I’ll be there at noon anyway.”');
     s.time++;
     memory(s,id,'Traveler said: Yeah. So which café again?');
     memory(s,id,'Kaede Kuroda: “Kiku Night Café. The one with the green awning, two blocks past the arcade.”');
     s.savedAt=Date.now();await save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',serve);
   await p.reload();await selectLatest(p);await open();
   const notes=(await list.allTextContents()).join('\n');
   assert.match(notes,/Ren Aoki said: Yeah\. So which café again\?/);assert.doesNotMatch(notes,/Traveler (said|texted):/);
   assert.match(notes,/Ren Aoki texted: I left a book called The Traveler on the table/);
   await list.filter({hasText:'Kiku Night'}).first().evaluate(el=>el.closest('.recollection').scrollIntoView({block:'start'}));
   await shot(p,'NamedMemories');
   await find('Ren Aoki');assert.equal(await list.count(),3);
   await find('Ren Aoki said');assert.equal(await list.count(),2);
   await find('The Traveler');assert.equal(await list.count(),1);
   await find('Which café');await p.locator('[data-remember]').first().click();
   await p.waitForFunction(async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).people.guest0.pins?.length===1;});
   await hit('close');await hit('player');await hit('playerEdit');
   await p.locator('[data-field=name]').fill('Kai Mori');await hit('mk:savePlayer');
   await p.waitForFunction(async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).name==='Kai Mori';});
   await p.reload();await selectLatest(p);
   assert.equal(await p.evaluate(async()=>{
     const db=await import('./store.js'),{present}=await import('./world.js');
     const s=await db.loadStory(await db.getPref('active'));
     return present(s).includes('guest0')&&s.name==='Kai Mori';
   }),true);
   await p.locator('#input').fill('I found the green awning. (quiet421)');await p.locator('#send').click();
   await p.waitForFunction(async()=>{
     const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
     return s.people.guest0.memories.some(m=>m.text.startsWith('Kai Mori said: I found the green awning.'));
   });
   await open();await p.locator('[data-scope=pinned]').click();
   assert.equal(await list.count(),1);assert.equal(await list.innerText(),'Kai Mori said: Yeah. So which café again?');
   await p.locator('[data-scope=any]').click();await find('Kai Mori said');
   assert.equal(await list.count(),3,JSON.stringify(await list.allTextContents()));
   assert.doesNotMatch((await list.allTextContents()).join('\n'),/quiet421|Ren Aoki/);
   await p.setViewportSize({width:320,height:660});
   assert.equal(await p.locator('.pbody').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
   await p.locator('#findRecall').evaluate(x=>x.scrollIntoView({block:'start'}));await shot(p,'NamedSearch');
   assert.deepEqual(errors,[]);
   console.log('Names verified on existing and new memories, literal quoted text, search, pinning, renaming, reload and 320 px layout.');
 }catch(e){
    console.error(await p.evaluate(async()=>{
      const db=await import('./store.js'),state=await db.loadStory(await db.getPref('active'));
      return state?.people?.guest0?.memories?.map(m=>m.text).slice(-8);
    }).catch(()=>null));
    await shot(p,'NameFailure');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
