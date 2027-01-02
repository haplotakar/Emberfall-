const assert=require('node:assert/strict');
const {webview,shot,selectLatest,errors}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(25000);
 const {hit,state,jobs,wait,finish,settled,submit}=controls(p);
 const room=p.locator('[data-act="roomTalk"]').first();
 const points=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.checkpointList(await db.getPref('active'));});
 const choose=async mode=>{await hit('roomTalk');await hit('roomMode:'+mode);};
 try{
    const {city,a,b}=await import('./decision-scene.mjs');
    const s=city({guests:[a,b,'guest2','guest3'],count:4,target:1000,seed:413});
    for(const [id,pic] of Object.entries({guest0:'anowelara',guest1:'anownia',guest2:'anowmarcus',guest3:'anowdarius'}))
      s.config.cast[id].portrait=pic;
    await p.evaluate(async story=>{
      story.id='orchids';story.savedAt=Date.now();await (await import('./store.js')).save(story);
    },s);
    await p.reload();await selectLatest(p);
    assert.match(await room.innerText(),/Ask/);
    for(const [width,height] of [[320,632],[412,892]]){
      await p.setViewportSize({width,height});
      await hit('roomTalk');
      await p.locator('[data-act="roomMode:three"]').waitFor();
      const info=await p.locator('#panel').innerText();
      assert.match(info,/OpenRouter/);assert.match(info,/credits/);assert.match(info,/Kaede/);
      assert.ok(await p.evaluate(()=>['.pbody','body'].every(k=>{const el=document.querySelector(k);return el.scrollWidth<=el.clientWidth+1;})));
      await shot(p,'RoomOptions'+width);await hit('close');
    }
    await p.locator('#input').fill('Who would like pizza?');await choose('three');
    assert.equal(await p.locator('#input').inputValue(),'Who would like pizza?');
    await p.reload();await selectLatest(p);
    assert.match(await room.innerText(),/3/);
    assert.equal((await jobs()).length,0);
    const initial=await points();
    const before=await state();
    await submit('*I lay out a menu.* What should we order for dinner? (moon117)');
    await wait(1);const at=(await state()).time;
    await finish(0,{text:'“Curry for me. Jin, what sounds good?”'});
    await wait(2);assert.equal((await jobs())[1].context.characterCard.name,'Jin');
    await shot(p,'AnotherSpeaker');
    await finish(1,{text:'“Can we split a pizza? Half with olives.”'});
    await wait(3);const trio=await jobs();
    assert.equal(new Set(trio.map(j=>j.context.characterCard.name)).size,3);
    const last=trio[2].context.roomExchange;
    assert.match(last.original,/order for dinner/);assert.match(last.heard[1].line,/Half with olives/);
    assert.doesNotMatch(JSON.stringify(trio),/moon117/);
    await finish(2,{text:'“If I get the half without olives, deal.”'});await settled(3);
    const after=await state();
    assert.equal(after.time,at);assert.equal(after.turn,before.turn+1);
    assert.equal((await points()).length,initial.length+1);
    assert.match(await p.locator('[data-act^="groupReply:"]').first().innerText(),/1 AI reply/);
    assert.equal((await jobs()).length,3);
    await shot(p,'Dinner');
    await submit('*I whisper* Do any of you see the receipt?');
    await wait(4);await finish(3,{text:'“It’s under the glass.”'});await settled(4);
    assert.equal((await jobs()).length,4);
    await submit('Everyone, do we have enough chairs?');
    await wait(5);await finish(4,{text:'“We’re short by one.”'});
    await wait(6);await p.locator('#send').click();await settled(6);
    const stopped=await state();
    assert.equal(stopped.log[stopped.lastReply.index].delivery,'failed');
    await hit('regenerate');await wait(7);
    await finish(6,{text:'“I’ll borrow one from next door.”'});await settled(7);
    assert.equal((await jobs()).length,7);
    await submit('Everyone, where should we sit?');
    await wait(8);await finish(7,{text:'“On the balcony.”'});await wait(9);
    await p.reload();await selectLatest(p);
    await finish(8,{text:'“The cushions are still wet.”'});await settled(9);
    assert.equal((await jobs()).length,9);
    await p.locator('[data-act^="groupReply:"]').first().waitFor();
    await choose('solo');
    await submit('Everybody, are you in?');await wait(10);
    await finish(9,{text:'“Absolutely.”'});await settled(10);
    assert.equal((await jobs()).length,10);
    assert.equal(await p.locator('[data-act^="groupReply:"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Room choices at two widths, saved budget, sequential delivery, one checkpoint, stop, retry and resume passed.');
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-425)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
