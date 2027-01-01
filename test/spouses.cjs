const {webview,selectLatest,untilSaved,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 let last='';
 const hit=async k=>{last=k;await p.locator('[data-act="'+k+'"]:visible').last().click();};
 const f=k=>p.locator('[data-field="'+k+'"]');
 const panel=()=>p.locator('#panel').innerText();
 const profile=async id=>{await hit('journal');await hit('characters');await hit('who:'+id);};
 const fit=async()=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.tieStack,.tieFaces,.pastRow,.familyFields,.familySummary,.field')]
       .filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>e.className)),[]);
 };
 p.setDefaultTimeout(11000);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const load=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory('cedar');});
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   await p.evaluate(async()=>{
     const {generateWorld,fillWorld}=await import('./geography.js'),{blankConfig,extraPerson}=await import('./settings.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),{save}=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='The old cedar';cfg.player.name='Ren Aoki';cfg.player.age=23;cfg.populationTarget=1200;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     for(const [n,name,role,gender,age] of [[0,'Kaede Kuroda','Student','Female',21],[1,'Ayako Kuroda','Florist','Female',46],[2,'Toru Kuroda','Teacher','Male',47],[3,'Rika Sato','Student','Female',22]]){
        const c=cfg.cast['guest'+n]={...extraPerson(n%3),name,portrait:['anownia','anowelara','anowmarcus','anownia'][n],worldKey:'cedar'+n,role,age,gender,pronouns:gender==='Female'?'She / her':'He / him',relation:n===0||n===3?'friend':'familiar',base:'work',routine:'day',goal:'social',sharedNumber:false};
        if(n===1||n===2)c.castLinks=[{to:'cedar0',kind:'parent',familyRoles:['my daughter',n===1?'my mother':'my father'],knows:'',knownBy:'',shared:'',quiet:false}];
     }
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Summer holiday',place:'home',time:'15:00',guests:['guest0'],romance:'natural'});
     s.id='cedar';s.world='cedar';s.savedAt=Date.now();await save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',old);
   await p.reload();await selectLatest(p);
   await profile('guest1');await hit('spouse:guest1');
   await f('spouseB').selectOption('0');
   assert.match(await panel(),/already relatives/);
   assert.equal(await p.locator('[data-act="cl:wed"]').isDisabled(),true);
   await f('spouseB').selectOption('2');await fit();
   assert.match(await panel(),/Toru Kuroda’s wife/);assert.match(await panel(),/Ayako Kuroda’s husband/);
   await shot(p,'Spouses');
   await hit('cl:done');assert.ok(!(await load()).people.guest1.life.partnerId);
   await p.setViewportSize({width:320,height:568});
   await hit('spouse:guest1');await f('spouseB').selectOption('2');await fit();
   await hit('cl:wed');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('cedar')).people.guest1.life.partnerId==='guest2');
   await p.locator('[data-act="spouse:guest1"]').waitFor();
   assert.match(await panel(),/Husband · Toru Kuroda/);
   await hit('background:guest1');await hit('past:pair:0');
   await f('through').selectOption('0');await f('years').fill('12');await hit('past:generate');
   await p.locator('.pastRow summary').first().click();await fit();
   assert.match(await panel(),/talkative/);assert.match(await panel(),/which peg/);
   await p.setViewportSize({width:412,height:900});
   await p.locator('.pastRow').first().evaluate(e=>e.scrollIntoView({block:'start'}));await shot(p,'TwoViews');
   await hit('past:edit:0');await f('event').fill('Ren met Ayako at Kaede’s graduation.');await hit('past:keep');
   await hit('past:save');await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('cedar')).config.cast.guest1.playerPast);
   const s=await load(),past=s.config.cast.guest1.playerPast;
   assert.equal(past.via.name,'Kaede Kuroda');assert.equal(past.events[0].views,undefined);
   assert.ok(past.events.at(-1).views);
   await p.reload();await selectLatest(p);await profile('guest2');
   assert.match(await panel(),/Wife · Ayako Kuroda/);await hit('close');
   await profile('guest3');await hit('family:guest3');await f('role').selectOption('mother');
   await f('name').fill('Emi Sato');await hit('fm:home');await hit('fm:history');await hit('fm:add');
   assert.equal(await f('kind').inputValue(),'friendParent');
   await f('years').fill('9');await hit('fm:preview');await fit();await hit('past:save');await hit('fm:keep');await hit('fm:save');
   await p.locator('[data-act="family:guest4"]').waitFor();
   assert.match(await panel(),/Rika Sato’s mother/);await hit('close');
   await profile('guest3');await hit('family:guest3');await f('role').selectOption('father');
   await hit('fm:home');await hit('fm:history');await hit('fm:marry');
   assert.equal(await f('kind').inputValue(),'kin:husband');
   await hit('fm:keep');await fit();await hit('fm:save');
   await p.locator('[data-act="family:guest5"]').waitFor();
   const next=await load();
   assert.equal(next.people.guest4.life.partnerId,'guest5');assert.equal(next.people.guest5.life.partnerId,'guest4');
   assert.equal(next.config.cast.guest4.playerPast.years,9);
   assert.equal(next.people.guest5.relation,'stranger');
   const check=await p.evaluate(async()=>{
      const db=await import('./store.js'),s=await db.loadStory('cedar'),cards=(await db.worldCast(s)).cards;
      return [cards.length,cards.some(c=>c.castLinks?.some(t=>t.kind==='married')),(await db.checkpoints('cedar')).some(x=>!x.people.guest1.life.partnerId)];
   });
   assert.deepEqual(check,[4,false,true]);assert.deepEqual(errors,[]);
   console.log('PASS • both cards, private notes, older family ties, co-parents, shared past, backups, phone sizes');
 }catch(e){console.error('Last action',last,(await panel()).slice(-650));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
