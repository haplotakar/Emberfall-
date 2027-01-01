// Open two stories with an old release. Test the installed app's own database
// path, branch isolation, a one-shot trigger, private motives and real Rewind.
const {webview,untilSaved,selectLatest,errors,shot}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(20000);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const {hit,state,jobs,submit,wait,finish,settled}=controls(p);
 const field=k=>p.locator('[data-field="'+k+'"]');
 const snap=async name=>{
   await shot(p,name);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('html,#panel[open],.phead,.pbody,.pfoot')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.tagName));
   assert.deepEqual(bad,[],name);
 };
 try{
   if(process.argv[2]){await p.route(origin+'**',old);await p.reload();}
   const original=await p.evaluate(async()=>{
      const db=await import('./store.js'),{blankConfig,extraPerson}=await import('./settings.js');
      const {generateWorld,fillWorld}=await import('./geography.js'),{memory}=await import('./world.js');
      const {buildScene,sceneDefaults}=await import('./scenes.js');
      const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',people:'Nobody yet'}));
      cfg.title='Tokyo after dark';cfg.player.name='Ren';cfg.populationTarget=1000;cfg.populationSeed=391;cfg.encounters='off';cfg.dice='story';
      for(const [n,name] of ['Kaede','Yuki'].entries())cfg.cast['guest'+n]={...extraPerson(n),name,role:'Student',age:22,relation:'friend',sharedNumber:true,portrait:n?'anownia':'anowelara',base:'work',routine:'day',goal:'social',route:'nia'};
      const out=[];
      for(const id of ['untouched','test']){
        const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place:'home',title:id==='test'?'Coming home':'Different day',time:'10:30',guests:[],focus:['guest0']},null,true);
        memory(s,'guest0','Traveler said: My favorite dessert is strawberry cake.','private',null);
        s.notes=id+' · Keep the scarf.';s.id=id;s.world='tokyo';s.savedAt=Date.now()+(id==='test'?100:0);await db.save(s);
        out.push(JSON.stringify(await db.loadStory(id)));
      }
      return out;
   });
   if(process.argv[2])await p.unroute(origin+'**',old);
   await p.reload();await selectLatest(p);
   assert.equal((await state()).id,'test');
   await hit('actions');await hit('incident');await hit('incident:prepare:knife');
   await field('adversaryName').fill('Sora Matsui');await field('adversaryGoal').fill('Needs money to leave town. Hiding a secret452.');
   await hit('incident:save:knife');
   const room=await field('atArea').locator('option').nth(1).getAttribute('value');
   await field('atArea').selectOption(room);await hit('incident:arm:1');await snap('Ready');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('test')).incidentIdeas?.[0].trigger);
   assert.equal((await state()).incident,undefined);assert.equal((await jobs()).length,0);
   await p.reload();await selectLatest(p);await hit('travel');await hit('rooms');await hit('walkRoom:'+room);
   await p.locator('.dangerChoice').waitFor();await snap('Arrival');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('test')).incident);
   const active=await state(),id=active.incident.actor;
   assert.ok(id);assert.equal(active.config.cast[id].name,'Sora Matsui');
   assert.equal(active.incidentIdeas[0].trigger,undefined);assert.equal((await jobs()).length,0);
   assert.match(active.notes,/scarf/);assert.match(JSON.stringify(active.people.guest0),/strawberry cake/);
   await hit('incident');await hit('to:'+id);await submit('*I assess the situation* What’s wrong? (Hidden thought293.)');await wait(1);
   const job=(await jobs())[0];assert.match(job.context.event,/What’s wrong/);assert.match(job.context.incident.presentGoal,/secret452/);
   assert.doesNotMatch(JSON.stringify(job),/thought293|strawberry cake/);
   await finish(0,{text:'*His hand shakes.* “I need the fare out of town.”'});await settled(1);
   await hit('incident');await hit('incident:try:talk');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('test')).incidentLog?.length);
   await snap('Resolved');assert.equal((await state()).incidentLog[0].result,'resolved');
   await hit('actions');await hit('undo');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('test')).incident);
   await hit('incident');await hit('incident:stop');
   await p.setViewportSize({width:360,height:752});
   await hit('actions');await hit('incident');await hit('incident:saved');await hit('incident:idea:1');
   await hit('incident:run:1');await p.locator('.dangerChoice').waitFor();
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('test')).incident);
   const copy=await state();assert.equal(copy.incident.actor,id);
   assert.equal(Object.keys(copy.people).length,3);assert.match(JSON.stringify(copy.people[id]),/fare out of town/);
   assert.equal(copy.notes,JSON.parse(original[1]).notes);
   const other=await p.evaluate(async()=>{const db=await import('./store.js');db.readSave(JSON.stringify(await db.loadStory('test')));return JSON.stringify(await db.loadStory('untouched'));});
   assert.deepEqual(JSON.parse(other),JSON.parse(original[0]));
   assert.equal((await jobs()).length,1);
   assert.deepEqual(errors,[]);
   console.log('Two saves, one-shot trigger, preserved notes and memories, mixed action, one requested reply, resolution, rewind, returning antagonist and unaffected sibling scene passed.');
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-430)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
