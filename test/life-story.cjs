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
    await submit('My favorite dessert is strawberry cake. Our running gag is the invisible fork.');
    await wait(1);await finish(0,{text:'“Then we’ll have to split a slice.”'});await settled(1);
    await hit('nearby');await hit('who:guest0');await hit('album:guest0');
    await shot(p,'Album');
    assert.match(await p.locator('#albumResults').innerText(),/strawberry cake/);
    await p.locator('[data-field=albumSearch]').fill('fork');
    assert.doesNotMatch(await p.locator('#albumResults').innerText(),/strawberry cake/);
    await hit('albumEdit:guest0:0');
    await p.locator('[data-field=eventKind]').selectOption('birthday');
    await p.locator('[data-field=annual]').fill('47');
    await p.locator('[data-field=entryText]').fill('Ren’s birthday.');
    await shot(p,'Birthday');await hit('albumSave:guest0:0');
    await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active')))?.people.guest0.album.entries.some(e=>e.on===47);});
    await p.reload();await selectLatest(p);
    await hit('nearby');await hit('who:guest0');await hit('album:guest0');await shot(p,'Dates');
    assert.match(await p.locator('#albumResults').innerText(),/Ren’s birthday/);
    assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Problem');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-340)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
