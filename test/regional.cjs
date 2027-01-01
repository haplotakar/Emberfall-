const {webview,selectLatest,untilSaved,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const hit=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const field=key=>p.locator('[data-field="'+key+'"]');
 const fit=async name=>{
   assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.field,.namegrid,#townCities')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className)),[]);
   assert.deepEqual(errors,[]);await shot(p,name);
 };
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const assets='https://appassets.androidplatform.net/**';
 const load=()=>p.evaluate(async()=>(await import('./store.js')).loadStory('autumn'));
 p.setDefaultTimeout(15000);
 try{
   if(process.argv[2]){await p.route(assets,old);await p.reload();}
   const before=await p.evaluate(async usePrevious=>{
     const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),{save}=await import('./store.js');
     const {registry,peopleHere,resident}=await import('./residents.js'),{activePopulation}=await import('./population.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     Object.assign(cfg,{title:'Autumn afternoon',encounters:'ask',populationTarget:50000,populationSeed:311,dice:'story'});
     Object.assign(cfg.player,{name:'Ren',age:25,gender:'Male',pronouns:'He / him'});
     cfg.locations.work='Aoyama University';
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place:'work',time:'10:30',guests:[]});
     s.id=s.world='autumn';s.savedAt=Date.now();s.scene.closed=false;
     const pop=activePopulation(s);
     if(!usePrevious)delete pop.namesFrom;
     if(pop.namesFrom!==undefined)throw Error('Expected a legacy town');
     const get=registry(s),all=Array.from({length:pop.count},(_,i)=>get(i).name),id=peopleHere(s)[0];
     const name=resident(s,id).name;
     await save(s);
     return {all,name,id};
   },!!process.argv[2]);
   if(process.argv[2])await p.unroute(assets,old);
   assert.equal(before.all.length,45000);
   await p.reload();await selectLatest(p);
   const after=await p.evaluate(async()=>{
     const s=await (await import('./store.js')).loadStory('autumn');
     const get=(await import('./residents.js')).registry(s);
     return Array.from({length:s.population.count},(_,i)=>get(i).name);
   });
   assert.deepEqual(after,before.all);
   await hit('journal');await hit('townLife');await hit('strangers:here');
   await p.locator('[data-act^="resident:'+before.id+':"]').first().click();
   assert.ok(!(await p.locator('#panel').innerText()).includes(before.name));
   await hit('approach:'+before.id);await hit('who:guest0');await hit('askName:guest0');
   await p.locator('#story').getByText(before.name,{exact:false}).first().waitFor();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('autumn')).config.cast.guest0?.residentId!=null);
   assert.equal((await load()).config.cast.guest0.name,before.name);
   await hit('travel');await hit('towns');await hit('newTown');
   assert.equal(await field('townCountry').inputValue(),'Japan');
   await field('townCountry').selectOption('South Korea');
   await field('presetTown').selectOption('Seoul');await field('townFocus').selectOption('campus');
   await field('townTime').fill('180');await fit('Country');
   await p.setViewportSize({width:320,height:630});await fit('ShortCountry');await hit('createTown');
   await p.locator('#location h1').filter({hasText:'Seoul'}).waitFor();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('autumn')).config.atlas.towns?.town1?.country==='South Korea');
   await p.reload();await selectLatest(p);
   const state=await load();
   assert.ok(state.log.some(row=>/180 min in transit/.test(row.text)));
   assert.equal(state.config.atlas.country,'Japan');assert.equal(state.config.atlas.towns.town1.city,'Seoul');
   assert.equal(state.config.cast.guest0.name,before.name);assert.equal(state.townPopulations.town1.namesFrom,0);
   await hit('player');await hit('playerEdit');await hit('mk:names');
   assert.match(await field('nameStyle').locator(':checked').innerText(),/Japanese/);
   await field('nameFormat').selectOption('full');await field('nameStyle').selectOption('KR');
   const choices=p.locator('[data-act^="mk:pickName:"]');
   assert.equal(await choices.count(),6);
   await fit('NamesSmall');
   await p.setViewportSize({width:412,height:900});await field('nameStyle').selectOption('JP');await fit('Names');
   const name=await choices.first().innerText();await choices.first().click();assert.equal(await field('name').inputValue(),name);
   await hit('close');assert.equal((await load()).config.player.name,'Ren');
   assert.deepEqual(errors,[]);
   console.log('PASS • all 45,000 legacy names, introduced resident, South Korean town, country persistence, regional selector and manual override');
 }catch(e){console.error((await p.locator('#panel').innerText()).slice(-280));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
