// A modern magic scene made before per-world event filters existed.
// This seed produces a notice, then an encounter on the next eligible day.
const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,state,submit,jobs,wait,finish,settled}=controls(p);
 const field=k=>p.locator('[data-field='+k+']'),reload=async()=>{await p.reload();await selectLatest(p);};
 const choose=async()=>{await hit('settings');await hit('incident:options');};
 p.setDefaultTimeout(46000);
 try{
   const {city}=await import('./decision-scene.mjs');
   const start=city({target:1000,seed:77,count:0,preset:'arcane'});
   Object.assign(start.config.player,{hidden:true,species:'Dragon',awareness:'aware',trueLook:'secret-scales-014'});
   start.id='chance';start.savedAt=Date.now();start.place='park';start.time=810;start.turn=3;
   delete start.config.playStyle;
   await p.evaluate(async s=>{await (await import('./store.js')).save(s);},start);await reload();
   await choose();assert.equal(await field('interruptPace').inputValue(),'manual');
   await field('interruptPace').selectOption('occasional');
   await field('risk_everyday').uncheck();await field('risk_travel').uncheck();
   await field('hunters').selectOption('signs');await shot(p,'Events');
   await field('hunters').scrollIntoViewIfNeeded();await shot(p,'Hunters');
   await p.setViewportSize({width:320,height:632});await shot(p,'Narrow');
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.chanceFields,.chanceFields>.field,.chanceFields>.toggle')].every(n=>n.scrollWidth<=n.clientWidth+2)));
   await hit('incident:settings');await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('chance')).config.eventRules);
   await reload();assert.deepEqual((await state()).config.eventRules,{pace:'occasional',groups:[],hunters:'signs'});
   await p.setViewportSize({width:412,height:900});
   await submit('*I transform*');await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('chance')).transformed);
   await submit('*I return to human form*');await untilSaved(p,async()=>!(await (await import('./store.js')).loadStory('chance')).transformed);
   await submit('*I wait 60 minutes*');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('chance')).hunterTrail?.warned);
   assert.equal((await state()).incident,undefined);
   await shot(p,'Warning');await reload();
   await choose();await p.locator('[data-act="incident:dismissTrail"]').waitFor();await shot(p,'Lead');await hit('close');
   await submit('*I wait 24 hours*');
   await p.locator('.dangerChoice').waitFor();await shot(p,'Search');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('chance')).incident);
   const x=await state(),id=x.incident.actor;
   assert.equal(x.incident.kind,'hunter');assert.equal(x.incident.automatic,true);
   assert.ok(!x.people[id].knowsForm);assert.equal((await jobs()).length,0);
   await hit('incident');await hit('to:'+id);await submit('What was it you saw here?');
   await wait(1);
   const [req]=await jobs();assert.equal(req.context.incident.yourRole,'Dragon hunter');
   assert.doesNotMatch(JSON.stringify(req.context),/secret-scales-014/);
   await finish(0,{text:'“I found a piece of broken tile. Did anyone else see what landed on the roof?”'});
   await settled(1);await hit('incident');await hit('incident:stop');
   await untilSaved(p,async()=>!(await (await import('./store.js')).loadStory('chance')).incident);
   assert.equal((await state()).incidentLog[0].kind,'hunter');
   assert.deepEqual(errors,[]);
   console.log('Chance filters, saved warning, day-two hunter, private identity, voluntary dialogue and ending passed.');
 }catch(e){
   await shot(p,'Failed').catch(()=>{});console.error((await p.locator('body').innerText()).slice(-540),errors);throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
