const {webview,shot,selectLatest,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(13000);
 const {hit,state,wait,finish,settled,submit,jobs}=controls(p);
 const field=k=>p.locator('[data-field="'+k+'"]');
 try{
   const {city,a}=await import('./decision-scene.mjs');
   const s=city({guests:[a],seed:90,target:1000});s.config.dice='ask';s.config.animateDice=true;
   await p.evaluate(async scene=>{scene.id='interruption';scene.savedAt=Date.now();await (await import('./store.js')).save(scene);},s);
   await p.reload();await selectLatest(p);
   await hit('actions');await hit('incident');await shot(p,'Menu');
   await hit('incident:prepare:knife');await shot(p,'Robbery');
   await field('adversaryGoal').fill('Needs rent money. Afraid of being recognized.');await field('adversaryName').fill('Sora');
   await hit('incident:begin:knife');await p.locator('.dangerChoice').waitFor();
   await shot(p,'Story');await hit('incident');await shot(p,'Choices');
   await hit('to:guest2');await submit('What is it you need? (I keep my eyes on the exit.)');
   await wait(1);const [job]=await jobs();assert.equal(job.context.incident.yourRole,'Armed robber');
   assert.doesNotMatch(JSON.stringify(job.context),/eyes on the exit/);
   await finish(0,{text:'*His voice catches.* “Just enough to cover tonight.”'});await settled(1);
   await hit('incident');await hit('incident:try:talk');
   await p.locator('.rollRequest').waitFor();await shot(p,'Roll');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('interruption')).pendingCheck);
   await p.reload();await selectLatest(p);await p.locator('.rollRequest').waitFor();
   await hit('manualRoll');await field('face').fill('18');await hit('enterRoll');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('interruption')).incidentLog?.length);
   await p.locator('.diceStage').waitFor({state:'detached'});await shot(p,'Resolution');
   const result=await state();assert.equal(result.incidentLog[0].result,'resolved');assert.equal(result.coins,s.coins);
   assert.equal((await jobs()).length,1);
   await hit('journal');await hit('incident');await field('incidentGroup').selectOption('own');await hit('incident:prepare:ownProblem');
   await field('incidentName').fill('A gate that never opens');await field('hook').fill('A delivery truck has blocked the gate to the courtyard.');
   await hit('incident:begin:ownProblem');await hit('incident');await hit('incident:stop');
   await untilSaved(p,async()=> (await (await import('./store.js')).loadStory('interruption')).incidentLog?.length===2);
   assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-400)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
