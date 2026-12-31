// Exercise the actual prior save code on the Android private origin. Upgrade
// in place, switch engines and simulate an older WebView without Wasm.
const {webview,selectLatest,untilSaved,shot,errors}=require('./mobile.cjs');
const {existsSync}=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(18000);
 let last='';
 const hit=async key=>{last=key;await p.locator('[data-act="'+key+'"]:visible').last().click();};
 const mode=()=>p.locator('[data-field="townMode"]');
 const engine=async()=>{await hit('settings');await hit('townEngine');await mode().waitFor();};
 const origin='https://appassets.androidplatform.net/';
 const prior=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),route.request().url().slice(origin.length)||'index.html')});
 const family=!process.argv[2]||existsSync(path.join(process.argv[2],'family.js'));
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js');return db.loadStory(await db.getPref('active'));
 });
 const reload=async()=>{await p.reload();await selectLatest(p);};
 const fit=async()=>{
   assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#engineChoice,.testStats,#panel,.pbody,.pfoot')]
     .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.scrollWidth,el.clientWidth])),[]);
   assert.deepEqual(errors,[]);
 };
 async function wait(backend){
   // Compute the reference outside the WebView so the comparison cannot
   // change its saved preference or its in-app counters.
   const {townEngine,advancePopulation}=await import('../dist/population.js');
   townEngine.select('standard');
   const reference=await read();
   await p.evaluate(t=>{window.previousTime=t;},reference.time);
   advancePopulation(reference,reference.time+120);
   const expected=reference.population;
   await hit('wait');await hit('waitFor:120');
   await untilSaved(p,async()=>{
      const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).time>window.previousTime;
   });
   const s=await read();
   const log=await p.evaluate(async()=>(await import('./population.js')).townEngine.status());
   assert.equal(log.last.engine,backend);assert.equal(s.time,expected.now);
   assert.deepEqual(s.population,expected);return s;
 }
 try{
   if(process.argv[2]){await p.route(origin+'**',prior);await p.reload();}
   const before=await p.evaluate(async family=>{
     const {generateWorld,fillWorld}=await import('./geography.js'),{blankConfig,extraPerson,activate}=await import('./settings.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js'),{save,loadStory}=await import('./store.js');
     const {advance,memory}=await import('./world.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='An August afternoon';cfg.player.name='Ren';cfg.player.age=23;cfg.populationTarget=4000;cfg.populationSeed=631;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     cfg.cast.guest0={...extraPerson(0),name:'Kaede Kuroda',role:'Potter',age:21,gender:'Female',pronouns:'She / her',relation:'partner',base:'work',routine:'day',goal:'social'};
     let s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'An afternoon out',place:'tavern',time:'09:00',guests:['guest0'],romance:'natural'});
     if(family){
       const {familyCards,generateRelative,addRelative}=await import('./family.js'),{generatePast}=await import('./shared-past.js');
       const child=familyCards(s.config)[0],card=generateRelative(s.config,child,'mother','kaede-mother');
       const past=generatePast(s.config,child,card,21,'mother',7);
       s=addRelative(s,{card,anchor:child.worldKey,role:'mother',past,address:'apartment',name:'Kuroda Apartment'});
       activate(s.config);
     }
     s.id='summer';s.world='festival';s.away='paused';s.savedAt=Date.now();
     advance(s,781,false);
     memory(s,'guest0','We promised to meet at the harbor.','private',null);
     await save(s);return loadStory(s.id);
   },family);
   const transfer=process.argv.includes('--transfer');
   const portable=transfer&&await p.evaluate(async()=>{
      const db=await import('./store.js'),scene=await db.loadStory('summer');
      let file='';
      db.exportSave(await db.withWorldCast(scene),{beginSave:()=>true,savePart:chunk=>{file+=chunk;return true;},finishSave:()=>true});
      return file;
   });
   if(process.argv[2])await p.unroute(origin+'**',prior);
   if(transfer){
      await p.reload();
      const [chooser]=await Promise.all([p.waitForEvent('filechooser'),hit('import')]);
      await chooser.setFiles({name:'saved-scene.json',mimeType:'application/json',buffer:Buffer.from(portable)});
      await p.locator('#story .message').first().waitFor();
      await untilSaved(p,async()=>{const id=await (await import('./store.js')).getPref('active');return id&&id!=='summer';});
   }else await reload();
   const original=await read();
   if(transfer){
      assert.notEqual(original.world,before.world);assert.notEqual(original.id,before.id);
      const count=await p.evaluate(async()=>{const db=await import('./store.js');return (await db.worldCast(await db.loadStory(await db.getPref('active')))).cards.length;});
      assert.equal(count,JSON.parse(portable).defaultCast.length);
   }
   assert.deepEqual(original.population,before.population);
   assert.deepEqual(original.log,before.log);
   assert.deepEqual(original.people.guest0.memories,before.people.guest0.memories);
   if(family)assert.equal(original.people.guest0.castTies.guest1.past.years,21);
   await engine();assert.equal(await mode().inputValue(),'auto');
   assert.match(await p.locator('#engineChoice').innerText(),/Hybrid ready/);
   await p.setViewportSize({width:320,height:568});await fit();
   await mode().selectOption('standard');await hit('saveEngine');await hit('close');
   await reload();await engine();assert.equal(await mode().inputValue(),'standard');
   await hit('close');await wait('standard');await fit();
   await engine();await mode().selectOption('auto');await hit('saveEngine');await hit('close');
   await p.setViewportSize({width:412,height:900});
   const hybrid=await wait('blood');await engine();await fit();await shot(p,'WorldEngine');
   assert.match(await p.locator('#engineChoice').innerText(),/Blood · 120 game minutes/);
   await hit('close');await reload();const restored=await read();
   assert.deepEqual(restored.population,hybrid.population);
   if(family)assert.deepEqual(restored.people.guest0.castTies.guest1.past,before.people.guest0.castTies.guest1.past);
   assert.ok(restored.people.guest0.memories.some(m=>m.text.includes('meet at the harbor')));
   await p.addInitScript(()=>Object.defineProperty(window,'WebAssembly',{value:undefined}));
   await reload();await engine();assert.match(await p.locator('#engineChoice').innerText(),/Standard active/);
   await shot(p,'StandardActive');await hit('close');await wait('standard');
   await fit();
   console.log('Existing town, family, old memories, hot switch, reload and unavailable WebAssembly passed.');
 }catch(e){await shot(p,'HybridFailure');console.error(last,errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
