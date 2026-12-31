// Exercise a genuine early storage format, before generated maps and
// before versioned scene records. Two branches share an original world.
const {webview,untilSaved,shot,errors}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {browser,page:p}=await webview(null,false,true);
 p.setDefaultTimeout(9500);
 let last='';
 const hit=async k=>{last=k;await p.locator('[data-act="'+k+'"]:visible').last().click();};
 const field=k=>p.locator('[data-field="'+k+'"]');
 const original='https://appassets.androidplatform.net/';
 const fromOld=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(original.length))||'index.html')});
 const read=()=>p.evaluate(async()=>{
    const db=await import('./store.js'),a=await db.loadStory('first'),b=await db.loadStory('second');
    return {a,b,active:await db.getPref('active'),history:await db.checkpoints('first')};
 });
 try{
    if(process.argv[2]){await p.route(original+'**',fromOld);await p.reload();}
    await p.evaluate(async()=>{
       const {defaultConfig}=await import('./settings.js'),{memory}=await import('./world.js');
       const {buildScene,sceneDefaults}=await import('./scenes.js'),{save}=await import('./store.js');
       for(const id of ['first','second']){
          const cfg=defaultConfig('fantasy');
          cfg.player.name='Ren';cfg.cast.elara.name='Mira Vale';
          const scene=buildScene(cfg,{...sceneDefaults(cfg),kind:'custom',opening:'A letter arrived.',title:id==='first'?'A quiet morning':'The harbor',time:'10:00',place:'tavern',guests:['elara']});
          scene.id=id;scene.world='old';scene.away='paused';scene.savedAt=Date.now();
          scene.people.elara.trust=84;
          memory(scene,'elara','Kept a promise on '+id+'.','private',null);
          await save(scene);
       }
    });
    if(process.argv[2])await p.unroute(original+'**',fromOld);
    await p.reload();const prior=await read();
    assert.ok(!prior.a.config.atlas);assert.equal(prior.active,'second');
    await hit('saves:second');await hit('editWorld:second');
    await field('castScene').selectOption('first');
    await p.locator('[data-act="wc:sceneTools"]').filter({hasText:'A quiet morning'}).waitFor();
    await hit('wc:sceneTools');await p.getByText('A quiet morning',{exact:true}).waitFor();
    await hit('wc:scenePast:elara');await hit('past:pair:0');await field('years').fill('11');await hit('past:generate');
    await hit('past:save');await p.locator('.castNotice').waitFor();
    await hit('wc:liveFamily');await field('anchor').selectOption({label:'Mira Vale'});
    await field('role').selectOption('mother');await field('name').fill('Iona Vale');await hit('fm:home');
    await field('address').selectOption('home:new');await field('name').fill('Cedar House');
    await hit('fm:history');await hit('fm:save');await p.locator('.castNotice').waitFor();
    await shot(p,'UpdateLegacy');await hit('wc:liveLinks');
    await hit('cl:new');await field('tie_kind').selectOption('friends');await hit('cl:past');
    await field('years').fill('7');await hit('past:generate');await hit('past:save');
    await hit('cl:save');await p.locator('.castNotice').waitFor();await hit('cl:done');
    const {a,b,active,history}=await read();
    assert.deepEqual(b,prior.b);assert.equal(active,'second');assert.equal(a.turn,prior.a.turn);assert.equal(a.time,prior.a.time);
    assert.deepEqual(a.log,prior.a.log);assert.equal(a.config.cast.elara.playerPast.years,11);
    assert.equal(a.people.elara.castTies.marcus.past.years,7);
    assert.equal(a.people.elara.castTies.guest0.label,'my mother');
    assert.equal(a.config.locations[a.config.cast.guest0.homeKey],'Cedar House');
    assert.deepEqual(a.people.elara.memories,prior.a.people.elara.memories);
    assert.equal(a.people.elara.trust,84);
    assert.ok(history.some(s=>s.beforeCastChange?.includes('Iona')&&!s.config.atlas));
    await p.evaluate(async()=>{
      const db=await import('./store.js'),s=await db.loadStory('first');
      db.readSave(JSON.stringify(await db.withWorldCast(s)));
    });
    await p.reload();await hit('saves:second');await hit('load:first');await p.locator('#story .message').first().waitFor();
    await hit('settings');await hit('checkpoint');
    await p.locator('[data-act^="recover:"]').filter({hasText:'Before adding Iona'}).first().click();
    await untilSaved(p,async()=>{const db=await import('./store.js');return !['first','second'].includes(await db.getPref('active'));});
    const rewind=await p.evaluate(async()=>{
      const db=await import('./store.js');return db.loadStory(await db.getPref('active'));
    });
    assert.ok(!rewind.config.atlas&&!rewind.people.guest0);assert.equal(rewind.config.cast.elara.playerPast.years,11);
    const result=await read();
    assert.equal(result.a.people.elara.castTies.guest0.label,'my mother');assert.deepEqual(result.b,prior.b);
    assert.deepEqual(errors,[]);
    console.log('PASS • original no-map database, selected timeline, house and relatives, old notes, backup, real Rewind, independent branch');
 }catch(e){console.error('Last action',last,(await p.locator('#panel').innerText()).slice(-640));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
