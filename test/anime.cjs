const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const origin='https://appassets.androidplatform.net/**';
 const older=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last();
 const field=k=>p.locator('[data-field="'+k+'"]');
 let last='';
 const hit=async k=>{last=k;await el(k).click();};
 const select=(f,v)=>field(f).selectOption(v);
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js');return db.readSave(JSON.stringify(await db.loadStory(await db.getPref('active'))));
 });
 const check=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:670});
     assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.mixChoices,.mixChoices button,.mixTabs,.bell,.row,label.field')]
       .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className+': '+e.textContent.slice(0,25))),[]);
   }
   await shot(p,name);
 };
 try{
   p.setDefaultTimeout(19000);
   if(process.argv[2]){
     await p.route(origin,older);await p.reload();
     await p.evaluate(async()=>{
       const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
       const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
       const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',job:'Office work'}));
       cfg.player.name='Returning player';cfg.title='Earlier story';cfg.encounters='off';
       const s=buildScene(cfg,{...sceneDefaults(cfg),time:'08:00',guests:[]});
       s.id=s.world='prior';s.savedAt=Date.now();await db.save(s);
     });
     await p.unroute(origin,older);await p.reload();await selectLatest(p);
     await hit('worlds');await hit('episodes:open');await hit('episodes:world');
     await hit('weave:pick:food');await hit('weave:apply');
     await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('prior'))?.config.anime?.genres.includes('food'));
     await p.reload();await selectLatest(p);
     assert.equal((await read()).config.player.name,'Returning player');
     await hit('worlds');await hit('home');
   }
   await hit('create');await check('World');
   await hit('mk:preset:modern');
   for(let i=0;i<38&&await el('mk:qSkip').count();i++){
     const pick=p.getByText('Final year of high school (18+)',{exact:true});
     if(await pick.count())await pick.first().click();else await hit('mk:qPick:0');
   }
   await el('mk:worldMix').waitFor();await field('title').fill('The club after class');
   await select('playStyle','hybrid');
   await hit('mk:worldMix');await hit('weave:pick:school');await hit('weave:pick:mystery');
   await hit('weave:pick:romcom');await p.locator('.pbody').evaluate(e=>e.scrollTop=0);await check('Genres');
   await hit('weave:tab:tropes');await hit('weave:pick:transfer');await hit('weave:pick:club');
   await check('Tropes');
   await p.fill('#mixSearch','umbrella');assert.equal(await p.locator('#mixPicks button').count(),1);await hit('weave:pick:umbrella');
   await hit('weave:tab:tone');await hit('weave:pick:shojo');await hit('weave:apply');
   assert.equal(await field('title').inputValue(),'The club after class');
   assert.equal(await field('playStyle').inputValue(),'hybrid');
   await hit('mk:hero');await hit('mk:gender:Female');await field('name').fill('Kaede');await field('age').fill('18');
   await p.locator('#schoolLife summary').click();await select('club','music');await select('lunch','courtyard');
   await hit('mk:cast');await hit('mk:add');await hit('mk:gender:Male');await field('name').fill('Ren');await field('role').fill('Classmate');await field('age').fill('18');
   await p.locator('#schoolLife summary').click();await select('club','art');await hit('mk:doneChar');
   await hit('mk:sceneSetup');
   assert.match(await el('mk:sceneMix').innerText(),/School life/);
   await select('place','work');await select('time','08:30');await select('startRoom','lecture');
   await hit('mk:sceneMix');await hit('weave:pick:quest');await hit('weave:apply');
   assert.equal(await field('startRoom').inputValue(),'lecture');await check('Scene');
   await hit('mk:playDefault');
   await untilSaved(p,async()=>{const db=await import('./store.js'),id=await db.getPref('active');return id&&id!=='prior'&&(await db.loadStory(id))?.room==='lecture';});
   let s=await read();assert.equal(s.config.playStyle,'hybrid');
   assert.equal(s.config.anime.genres.includes('quest'),false);
   assert.equal(s.scene.anime.genres.includes('quest'),true);
   assert.equal(s.config.player.club,'music');assert.equal(Object.values(s.config.cast)[0].club,'art');
   await check('Homeroom');
   await hit('journal');await hit('episodes:school');await check('School');
   await hit('journal');await hit('episodes:open');await hit('episodes:find');await hit('episodes:read:transfer');
   await hit('episodes:start:transfer');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).episodes?.active.length===1;});
   await hit('journal');await hit('episodes:open');await hit('episodes:read:transfer');await check('Choices');
   await hit('episodes:pick:transfer:1');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).episodes.active[0].stage===1;});
   await p.reload();await selectLatest(p);
   s=await read();assert.equal(s.episodes.active[0].stage,1);
   assert.match(s.log.at(-2).text,/second note/i);assert.equal(s.config.anime.tone,'shojo');
   await hit('worlds');await hit('episodes:open');await hit('episodes:scene');await hit('weave:inherit');
   await untilSaved(p,async()=>{const db=await import('./store.js');return !(await db.loadStory(await db.getPref('active'))).scene.anime;});
   assert.deepEqual(errors,[]);console.log('Integrated world, school, cast, genres, scene, event and earlier save verified.');
 }catch(e){console.error('After '+last,errors,(await p.locator('#panel').innerText().catch(()=>'')).slice(0,420));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
