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
    await submit('*I sit beside Kaede and pick up a blue mug.* What are you drawing?');
    await wait(1);await finish(0,{text:'*She leans against the window and starts sketching a bird.* “Here. I want to get the feathers right.”'});await settled(1);
    await hit('nearby');await hit('physical');await shot(p,'InRoom');
    const copy=await p.locator('#panel').innerText();
    assert.match(copy,/Beside Kaede/);assert.match(copy,/blue mug/);assert.match(copy,/sketching a bird/);
    await hit('editPose:guest0');await p.locator('[data-field=holding]').fill('A pencil');
    await shot(p,'Edit');await hit('poseSave:guest0');
    await untilSaved(p,async()=>{const {loadStory,getPref}=await import('./store.js');return !!(await loadStory(await getPref('active')))?.physical?.poses?.guest0?.holding;});
    await p.reload();await selectLatest(p);
    assert.equal((await state()).physical.poses.guest0.holding,'A pencil');
    assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Problem');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-340)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
