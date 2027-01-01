// Exercise the full private-origin Android UI. The test service holds each
// independent reply until the test explicitly delivers it. No network.
const {webview,shot,selectLatest,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(50000);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const field=k=>p.locator('[data-field="'+k+'"]');
 const box=p.locator('#input');
 const capture=async name=>{
    await shot(p,name);
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('html,#story,#suggestions,.sceneBar,.scenePlan,.sceneCast,#composer,.sceneConfirm,#panel[open]')]
         .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className||el.id,el.scrollWidth,el.clientWidth])),[],name);
    assert.deepEqual(errors,[]);
 };
 try{
   const {city,a,b}=await import('./decision-scene.mjs');
   const start=city({guests:[a,b],target:1000,seed:901});start.config.dice='ask';start.config.animateDice=false;
   await p.evaluate(async scene=>{scene.id='live';scene.savedAt=Date.now();await (await import('./store.js')).save(scene);},start);
   await p.reload();await selectLatest(p);
   await hit('actions');await hit('incident');await hit('incident:prepare:knife');
   await field('adversaryGender').selectOption('Male');await field('adversaryName').fill('Aki Mori');
   await field('adversaryGoal').fill('Has to cover the last train fare. Hidden motive849.');
   await field('firstAI').check();await hit('incident:begin:knife');await wait(1);
   assert.equal((await jobs())[0].context.characterCard.name,'Aki Mori');
   assert.match((await jobs())[0].context.incident.presentGoal,/motive849/);
   await finish(0,{text:'*He glances over one shoulder.* “Just the cash. Keep the wallet.”'});await settled(1);
   const first=await state(),id=first.incident.actor;assert.equal(first.time,start.time);
   assert.equal(first.log.filter(r=>r.who==='you').length,0);
   await capture('Opening');
   await hit('spot:cast');await capture('Cast');
   assert.equal(await p.locator('.sceneCast strong').count(),3);
   await p.setViewportSize({width:320,height:672});await capture('SmallCast');
   await hit('whisper:'+a);
   assert.match(await box.inputValue(),/whisper/);
   await submit('*I whisper to Kaede* Give me a moment. (thought948)');await wait(2);
   const friend=(await jobs())[1];
   assert.equal(friend.context.kind,'whisper');assert.equal(friend.context.characterCard.name,'Kaede');
   assert.doesNotMatch(JSON.stringify(friend),/Aki Mori|motive849|thought948/);
   await finish(1,{text:'*She gives a barely visible nod.* “All right. I’ll wait.”'});await settled(2);
   assert.equal((await jobs()).length,2);
   await p.setViewportSize({width:412,height:900});
   await hit('spot:draft:0');assert.match(await box.inputValue(),/hands/);
   assert.equal((await jobs()).length,2);
   await box.fill('*I step between Kaede and the robber.* How much do you need? (thought543)');
   await capture('Draft');await p.locator('#send').click();await wait(3);
   const q=(await jobs())[2];assert.doesNotMatch(JSON.stringify(q),/thought543|thought948|Give me a moment|I’ll wait/);
   assert.match(q.context.event,/how much/i);assert.doesNotMatch(q.context.event,/hands/);
   assert.equal(q.context.incident.shielded,'Kaede');
   // Closing mid-request must collect the original reply and never submit a duplicate.
   await p.reload();await selectLatest(p);await p.locator('#app.busy').waitFor();
   await finish(2,{text:'“Enough for a ticket.” *He loosens his grip on the knife.* “I just want to get home.”'});
   await settled(3);await capture('Reply');
   assert.equal((await jobs()).length,3);
   const latest=await state();assert.deepEqual(latest.log[latest.lastReply.index].beats.map(b=>b.kind),['speech','action','speech']);
   await hit('spot:cast');await hit('groupReply:'+b);await wait(4);
   const last=(await jobs())[3];
   assert.match(JSON.stringify(last.context.roomExchange),/Enough for a ticket/);
   assert.doesNotMatch(JSON.stringify(last),/motive849|Aki Mori|thought543|Give me a moment|I’ll wait/);
   await finish(3,{text:'*She takes out her phone and dials.*'});await settled(4);
   assert.equal((await state()).time,latest.time);await capture('Onlooker');
   assert.match(await p.locator('.sceneIdeas').innerText(),/Wait for help/);
   await hit('spot:plan');
   await field('moveSkill').selectOption('Sleight of hand');await field('moveGoal').selectOption('edge');
   await p.locator('.scenePlan summary').click();await field('moveWin').fill('The bell rings at the other end of the room.');
   await field('moveMiss').fill('The cord is caught.');await capture('Plan');await hit('spot:apply');
   await submit('*I tug the bell cord with the toe of my shoe.* (thought323)');
   await p.locator('.rollRequest').waitFor();await capture('Ask');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('live')).pendingCheck);
   await p.reload();await selectLatest(p);await hit('cancelRoll');
   assert.match(await box.inputValue(),/toe of my shoe/);assert.match(await p.locator('.chosenMove').innerText(),/Sleight of hand/);
   await p.locator('#send').click();await hit('manualRoll');await field('face').fill('18');await hit('enterRoll');await wait(5);
   const risk=(await jobs())[4];assert.match(risk.context.outcome,/bell rings/);
   assert.doesNotMatch(JSON.stringify(risk),/thought323/);
   await finish(4,{text:'*He drops the knife on the floor and backs up.* “Okay. Don’t come any closer.”'});await settled(5);
   assert.match(await p.locator('.sceneIdeas').innerText(),/Let them go/);await capture('Surrender');
   await hit('regenerate');await wait(6);
   await finish(5,{text:'*He puts the knife down on the ground.* “I’m done. Can I leave?”'});await settled(6);
   assert.equal((await state()).log.filter(e=>e.die).length,1);
   await hit('spot:draft:0');assert.match(await box.inputValue(),/let them leave/);
   await p.locator('#send').click();await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('live')).incidentLog?.length);
   const end=await state();assert.equal(end.incident,undefined);assert.equal(end.coins,first.coins);
   assert.equal((await jobs()).length,6);
   await capture('Clear');
   await hit('actions');await hit('undo');await p.locator('.dangerChoice').waitFor();
   assert.match(await p.locator('.sceneIdeas').innerText(),/Let them go/);
   await hit('spot:end');await hit('incident:stop');await p.locator('.dangerChoice').waitFor({state:'detached'});
   assert.deepEqual(errors,[]);
   console.log('AI opening, cast, privacy, editable move, reload, held replies, custom stakes, cancel, replay and surrender passed.');
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-420)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
