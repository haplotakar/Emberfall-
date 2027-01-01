// Resume an active 0.3.24 or 0.3.25 confrontation. A suggestion stays editable, the
// other witnesses have no access to whispers, and only real help counts.
const {webview,shot,selectLatest,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict'),path=require('node:path');

(async()=>{
 if(!process.argv[2])throw Error('Provide the extracted 0.3.24 or 0.3.25 assets.');
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(60000);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const idea=label=>p.locator('.sceneIdeas button').filter({hasText:label});
 const box=p.locator('#input');
 const receive=async(index,line)=>{
   await finish(index,{text:line});await settled(index+1);
   assert.equal((await jobs()).length,index+1);
 };
 try{
   const {city,a,b}=await import('./decision-scene.mjs');
   const start=city({guests:[a,b],target:1000,seed:479});
   start.config.dice='ask';
   start.config.cast[a].portrait='anowelara';start.config.cast[b].portrait='anownia';
   await p.route(origin+'**',old);await p.reload();
   await p.evaluate(async scene=>{
      scene.id='checkpoint';scene.savedAt=Date.now();scene.notes='Finish the scene together.';
      (await import('./incidents.js')).beginIncident(scene,'knife',{name:'Aki Mori',gender:'Male',goal:'Get home unseen motive519.'});
      await (await import('./store.js')).save(scene);
   },start);
   await p.unroute(origin+'**',old);await p.reload();await selectLatest(p);
   const before=await state();assert.equal(before.incident.kind,'knife');
   await submit('Kaede, should we call the police?');await wait(1);
   const opinion=(await jobs())[0].context;
   assert.equal(opinion.characterCard.name,'Kaede');
   assert.match(opinion.incident.question,/opinion/i);
   await receive(0,'*She looks at you, her thumb resting on the edge of her phone.* “I think we should. Want me to?”');
   assert.equal(await idea('Wait for help').count(),0);
   await idea('Ask Kaede to call').waitFor();
   assert.equal(await idea('Tell them to wait').count(),1);
   assert.ok(await idea('Tell them to wait').evaluate(b=>b.getBoundingClientRect().right<=window.innerWidth));
   await shot(p,'Offer');
   await hit('spot:cast');await hit('whisper:'+a);
   await submit('*I whisper to Kaede.* Don’t call the police yet. (I watch the door.)');
   await wait(2);
   const hold=(await jobs())[1].context;
   assert.equal(hold.kind,'whisper');assert.match(hold.incident.question,/hold off/i);
   assert.doesNotMatch(JSON.stringify(hold),/motive519|watch the door/);
   await receive(1,'*She slips her phone out of sight.* “All right. Give me a sign.”');
   await idea('Give Kaede the signal').waitFor();await shot(p,'Hold');
   await p.reload();await selectLatest(p);
   assert.deepEqual((await state()).incident.live.holdCall,[a]);
   await idea('Give Kaede the signal').click();
   assert.match(await box.inputValue(),/whisper.*call for help/i);assert.equal((await jobs()).length,2);
   await shot(p,'SignalDraft');
   await submit('*I whisper.* Did you call them?');await wait(3);
   assert.match((await jobs())[2].context.incident.question,/checking/);
   await receive(2,'“Not yet. I’m waiting for you.”');
   assert.equal(await idea('Wait for help').count(),0);
   await idea('Give Kaede the signal').click();await p.locator('#send').click();await wait(4);
   const tell=(await jobs())[3].context;
   assert.equal(tell.kind,'whisper');assert.equal(tell.characterCard.name,'Kaede');
   assert.match(tell.incident.question,/asked you to get help/i);
   await receive(3,'*She turns away and dials 110.* “We need help.”');
   await idea('Wait for help').waitFor();await shot(p,'Call');
   assert.equal(await idea('Give Kaede the signal').count(),0);
   await submit('What happened tonight?');await wait(5);
   const opponent=(await jobs())[4].context;
   assert.equal(opponent.characterCard.name,'Aki Mori');
   assert.equal(opponent.incident.aid,undefined);
   assert.doesNotMatch(JSON.stringify(opponent),/dials 110|Don’t call|Give me a sign|I’m waiting for you|watch the door/);
   await receive(4,'*He steps back.* “I missed the last bus.”');
   await idea('Wait for help').click();await p.locator('#send').click();
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('checkpoint'))?.incidentLog?.length);
   const done=await state();assert.equal(done.incidentLog[0].result,'resolved');
   assert.equal(done.notes,before.notes);assert.equal(done.coins,before.coins);
   assert.equal((await jobs()).length,5);assert.deepEqual(errors,[]);
   console.log('Earlier save, advice, whispered hold, edit, reload, private call and deliberate resolution passed.');
 }catch(e){await shot(p,'Failed');console.error(e);throw e;}
 finally{await browser.close();}
})().catch(()=>{process.exitCode=1;});
