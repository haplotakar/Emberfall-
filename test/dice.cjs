const {webview,untilSaved,shot,errors}=require('./mobile.cjs'),assert=require('node:assert/strict');
(async()=>{
  const {page:p,browser}=await webview();
  p.setDefaultTimeout(60000);
  const act=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
  const send=async text=>{
    // Saving settings and closing the sheet is asynchronous. A click while
    // the sheet still owns focus can be lost on a slow Android WebView.
    await p.locator('#panel[open]').waitFor({state:'detached'});
    await p.locator('#input').fill(text);await p.locator('#send').click();
  };
  const save=()=>p.evaluate(async()=>{
    const db=await import('./store.js');return db.loadStory(await db.getPref('active'));
  });
  await untilSaved(p,async()=>!!(await (await import('./store.js')).getPref('active')));
  const a=await save();await send('*I cast a light spell* (Keep this secret.)');
  await p.locator('.rollRequest').waitFor();await shot(p,'Check');
  await untilSaved(p,async()=>{const db=await import('./store.js');return !!(await db.loadStory(await db.getPref('active'))).pendingCheck;});
  const q=await save();assert.ok(q.pendingCheck);assert.equal(q.mana,a.mana);assert.equal(q.turn,a.turn);
  await p.reload();await require('./mobile.cjs').selectLatest(p);await p.locator('.rollRequest').waitFor();
  await act('manualRoll');await p.locator('[data-field=face]').fill('16');await shot(p,'Manual');await act('enterRoll');
  await p.locator('.diceStage.landed').waitFor();
  // Show a stable frame, independent of the simulator’s screenshot speed.
  await p.evaluate(async()=>{
    const {showRoll}=await import('./dice.js');
    document.querySelector('.diceStage')?.click();showRoll({title:'Magic',die:16,dc:10,bonus:4,ok:true},false,30000);
  });
  await shot(p,'Landed');await p.locator('.diceStage').click();
  await p.locator('.diceStage').waitFor({state:'detached'});
  const b=await save();
  assert.equal(b.mana,a.mana-5);assert.equal(b.turn,1);
  assert.ok(!b.pendingCheck);assert.deepEqual(b.log.filter(r=>r.die).map(r=>r.die),[16]);
  assert.ok(!JSON.stringify(b.people).includes('Keep this secret'));
  assert.ok(!JSON.stringify(b.lastReply).includes('Keep this secret'));
  await act('regenerate');const c=await save();assert.equal(c.mana,b.mana);assert.equal(c.time,b.time);assert.equal(c.log.filter(r=>r.die).length,1);
  await send('*I cast another spell*');await act('cancelRoll');assert.equal(await p.locator('#input').inputValue(),'*I cast another spell*');
  assert.equal((await save()).mana,b.mana);
  await send('*I jump over a fallen log*');await act('rollCheck');await p.locator('.diceStage').waitFor({state:'attached'});
  await p.locator('.diceStage').waitFor({state:'detached'});assert.equal((await save()).log.filter(r=>r.die).length,2);
  await act('settings');await p.locator('[data-field=dice]').selectOption('auto');await p.locator('[data-field=animation]').selectOption('off');await act('saveSettings');
  await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).config.dice==='auto';});
  await send('*I cast another light spell*');
  await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).mana===90;});
  assert.equal(await p.locator('.diceStage').count(),0);assert.equal((await save()).log.filter(r=>r.die).length,3);
  await act('settings');await p.locator('[data-field=dice]').selectOption('story');await act('saveSettings');await send('*I cast light*');
  await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).mana===85;});
  assert.equal((await save()).log.filter(r=>r.die).length,3);
  await p.setViewportSize({width:1020,height:920});
  await p.evaluate(async()=>{
    const {drawFrame}=await import('./dice.js');
    const stage=document.createElement('section');stage.style.cssText='display:flex;flex-wrap:wrap;background:#1B2534;position:absolute;inset:0;z-index:500';document.body.append(stage);
    for(const [sides,target,t] of [[4,2,1],[6,4,1],[8,8,1],[10,5,1],[12,11,1],[20,16,1],[100,28,1],[100,100,1],[20,13,.15],[20,7,.45],[20,13,.72],[20,13,1]]){
      const c=document.createElement('canvas');c.width=340;c.height=230;stage.append(c);
      drawFrame(c.getContext('2d'),target,sides,t);
    }
  });
  await shot(p,'Dice');
  await browser.close();assert.deepEqual(errors,[]);console.log('Narrator prompt, reload, roll entry, cancel, animation, regenerate, auto and story modes passed');
})().catch(e=>{console.error(e,errors);process.exit(1)});
