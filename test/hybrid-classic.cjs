// Pass an extracted pre-atlas build to have its own code create the save.
const {webview,selectLatest,untilSaved,shot,errors}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(18000);
 let last='';
 const hit=async key=>{last=key;await p.locator('[data-act="'+key+'"]:visible').last().click();};
 const origin='https://appassets.androidplatform.net/';
 const prior=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),route.request().url().slice(origin.length)||'index.html')});
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js');
   return {s:await db.loadStory('classic'),list:await db.list(),points:await db.checkpoints('classic')};
 });
 try{
    if(process.argv[2]){await p.route(origin+'**',prior);await p.reload();}
    await p.evaluate(async()=>{
       const {defaultConfig}=await import('./settings.js'),{memory}=await import('./world.js');
       const {buildScene,sceneDefaults}=await import('./scenes.js'),{save}=await import('./store.js');
       const cfg=defaultConfig('fantasy');
       cfg.player.name='Ren';cfg.cast.elara.name='Mira Vale';
       const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'custom',opening:'A letter arrived.',title:'The harbor',time:'10:00',place:'tavern',guests:['elara']});
       s.id='classic';s.world='old';s.away='paused';s.savedAt=Date.now();
       s.people.elara.trust=84;
       memory(s,'elara','Kept a promise at the harbor.','private',null);
       await save(s);
    });
    if(process.argv[2])await p.unroute(origin+'**',prior);
    await p.reload();await selectLatest(p);
    const before=await read();
    assert.ok(!before.s.population&&!before.s.config.atlas);
    await hit('settings');await hit('townEngine');await hit('legacyTown');
    await shot(p,'AddResidents');
    await hit('close');assert.deepEqual(await read(),before);
    await hit('settings');await hit('townEngine');await hit('legacyTown');
    await p.locator('[data-field="legacyTarget"]').selectOption('4000');
    await hit('populateLegacy');
    await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('classic')).population);
    const {s,list,points}=await read();
    assert.deepEqual(list.map(x=>x.id).sort(),before.list.map(x=>x.id).sort());assert.equal(s.population.now,before.s.time);
    assert.equal(s.time,before.s.time);assert.equal(s.turn,before.s.turn);
    assert.equal(s.population.count,3600);assert.equal(s.population.target,4000);
    assert.deepEqual(s.log,before.s.log);assert.deepEqual(s.people.elara.memories,before.s.people.elara.memories);
    assert.equal(s.people.elara.trust,before.s.people.elara.trust);
    assert.equal(points[0].beforeMapChange,'Before adding town residents');
    assert.ok(!points[0].config.atlas&&!points[0].population);
    assert.deepEqual(Object.keys(s.config.locations),['tavern','market','docks']);
    await p.reload();await selectLatest(p);
    await hit('settings');await hit('townEngine');assert.equal(await p.locator('[data-act="legacyTown"]').count(),0);
    await hit('close');await hit('wait');await hit('waitFor:120');
    await untilSaved(p,async()=>{const s=await (await import('./store.js')).loadStory('classic');return s.population.now>=s.population.start+120;});
    assert.equal(await p.evaluate(async()=>(await import('./population.js')).townEngine.status().last.engine),'blood');
    await hit('actions');await hit('checkpoint');await p.getByText('Before adding town residents',{exact:true}).click();
    await untilSaved(p,async()=>{
      const db=await import('./store.js'),id=await db.getPref('active');
      if(!id||id==='classic')return false;
      const s=await db.loadStory(id);return s&&!s.config.atlas&&!s.population;
    });
    const resumed=await read();assert.equal(resumed.list.length,before.list.length+1);assert.equal(resumed.s.population.target,4000);
    assert.deepEqual(errors,[]);console.log('Classic scene retained its cast, memories, transcript and clock. Cancellation, growth and Rewind passed.');
 }catch(e){await shot(p,'ClassicFailure');console.error(last,errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
