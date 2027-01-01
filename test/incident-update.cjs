// Reproduce a pending roll from a real 0.3.23 scene. Keep its private
// origin, IndexedDB and mock Android service intact across the update.
const {webview,shot,selectLatest,errors,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 if(!process.argv[2])throw Error('Supply the extracted 0.3.23 assets.');
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(60000);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const line='Kaede, what do we do? *I glance toward the exit.*';
 try{
    const {city,a}=await import('./decision-scene.mjs');
    const start=city({guests:[a],target:1000,seed:192});
    start.config.dice='ask';start.config.animateDice=false;
    await p.route(origin+'**',old);await p.reload();
    await p.evaluate(async({s,line})=>{
       const {beginIncident}=await import('./incidents.js');
       const {stageTurn}=await import('./engine.js');
       s.id='night';s.savedAt=Date.now();s.notes='Keep this scene.';
       beginIncident(s,'outage');
       const next=stageTurn(s,{text:line},()=>.9,true);
       if(!next.waiting)throw Error('Expected the previous release to prompt for Insight.');
       await (await import('./store.js')).save(next.s);
    },{s:start,line});
    await p.unroute(origin+'**',old);await p.reload();await selectLatest(p);
    await p.locator('.rollRequest').waitFor();
    const initial=await state();assert.equal(initial.pendingCheck.turn.text,line);
    await hit('cancelRoll');
    assert.equal(await p.locator('#input').inputValue(),line);
    assert.equal((await jobs()).length,0);
    await p.locator('#send').click();await wait(1);
    const reply=(await jobs())[0].context;
    assert.equal(reply.characterCard.name,'Kaede');
    assert.equal(reply.incident.yourRole,'witness');assert.match(reply.incident.question,/advice/);
    assert.equal(reply.incident.playerSaid,'Kaede, what do we do?');
    assert.match(reply.incident.current,/low emergency lights/);
    await finish(0,{text:'*She points at the strip of green lights.* “Stay close. Can you see the next one?”'});
    await settled(1);
    const observed=await state();
    assert.equal(observed.notes,initial.notes);assert.equal(observed.time,initial.time+1);
    assert.equal(observed.incident.kind,'outage');assert.equal(observed.incident.attempts,0);
    assert.equal(observed.log.filter(r=>r.die).length,0);
    await shot(p,'Blackout');
    await p.reload();await selectLatest(p);
    await submit('*I follow the emergency lights toward the exit.*');
    await p.locator('.rollRequest').waitFor();
    await hit('manualRoll');await p.locator('[data-field="face"]').fill('18');await hit('enterRoll');
    await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('night'))?.incidentLog?.length);
    const final=await state();
    assert.equal(final.incidentLog[0].result,'resolved');assert.equal(final.incident,undefined);
    assert.equal(final.log.filter(r=>r.die).length,1);assert.equal((await jobs()).length,1);
    assert.deepEqual(errors,[]);
    console.log('Older draft, one speaker, observation without a roll, restart and intentional solution passed.');
 }catch(e){await shot(p,'Failed');console.error(e);throw e;}
 finally{await browser.close();}
})().catch(()=>{process.exitCode=1;});
