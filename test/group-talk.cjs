const {webview,shot,selectLatest,errors}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(16000);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 try{
    const {city,a,b}=await import('./decision-scene.mjs');
    const s=city({guests:[a,b,'guest2'],count:3,target:1200,seed:414});
    await p.evaluate(async scene=>{
      scene.id='table';scene.savedAt=Date.now();await (await import('./store.js')).save(scene);
    },s);
    await p.reload();await selectLatest(p);
    await submit('Kaede, Faye, what do you both want for dinner? (My secret is moon147.)');
    await wait(1);await finish(0,{text:'“Ramen. Definitely ramen.”'});await settled(1);
    const after=await state();await shot(p,'ChooseSpeaker');
    await hit('groupReply:guest1');await wait(2);
    assert.match(JSON.stringify((await jobs())[1].context.roomExchange),/Definitely ramen/);
    assert.doesNotMatch(JSON.stringify(await jobs()),/moon147/);
    await finish(1,{text:'*She puts down the menu.* “Again, Kaede? That would make four nights in a row.”'});await settled(2);
    const afterBoth=await state();assert.equal(afterBoth.turn,after.turn);assert.equal(afterBoth.time,after.time);
    await shot(p,'AtDinner');
    await hit('settings');await hit('direction');await shot(p,'Settings');
    await p.locator('[data-field=groupPolicy]').selectOption('three');
    await hit('saveDirection');await hit('close');
    await submit('Everyone, are we walking home together?');
    await wait(3);await finish(2,{text:'“Give me a second to grab my coat.”'});
    await wait(4);await finish(3,{text:'“I want the river path.”'});
    await wait(5);await finish(4,{text:'“Too muddy. Can we take the bridge?”'});await settled(5);
    const trio=(await jobs()).slice(2);
    assert.equal(new Set(trio.map(j=>j.context.characterCard.name)).size,3);
    assert.equal(trio.at(-1).context.roomExchange.heard.length,2);
    assert.equal((await state()).turn,after.turn+1);
    await shot(p,'ThreeSpeakers');assert.deepEqual(errors,[]);
    console.log('Opt-in group replies, witness isolation, sequential context, explicit budget and one clock step passed.');
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-500)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
