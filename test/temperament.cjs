const {webview,untilSaved,shot,selectLatest,errors}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(12000);
 const {hit,state,wait,finish,settled,submit}=controls(p);
 try{
    const {city,a,b}=await import('./decision-scene.mjs');
    const s=city({guests:[a,b],target:1000,seed:161});
    await p.evaluate(async s=>{s.id='room';s.savedAt=Date.now();await (await import('./store.js')).save(s);},s);
    await p.reload();await selectLatest(p);
    await hit('nearby');await hit('who:guest0');await hit('growth:guest0');await hit('change:guest0');
    await hit('mk:temperament');await shot(p,'Character');
    await hit('mk:qPick:1');
    await p.locator('[data-field=custom]').fill('Banter about old detective films');
    await hit('mk:qNext');await hit('mk:qReview');
    await shot(p,'Review');
    await hit('mk:qJump:6');await hit('mk:qPick:0');await hit('mk:qFinish');
    await hit('mk:doneChar');
    await untilSaved(p,async()=>{const db=await import('./store.js');return !!(await db.loadStory(await db.getPref('active')))?.config.cast.guest0.temperament;});
    await p.reload();await selectLatest(p);
    assert.deepEqual((await state()).config.cast.guest0.temperament,{public:'Quick jokes',private:'Banter about old detective films',limit:'Ask before touching'});
    await hit('nearby');await hit('who:guest0');await hit('growth:guest0');await shot(p,'Growth');
    assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Problem');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-340)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
