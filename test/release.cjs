const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const {out}=require('./mobile.cjs');
(async()=>{
  const {page:p,browser}=await webview();
  p.setDefaultTimeout(70000);
  const snap=async name=>{
    await p.evaluate(async()=>{
      await document.fonts.ready;
      for(const animation of document.getAnimations())if(Number.isFinite(animation.effect.getTiming().iterations))animation.finish();
      await Promise.all([...document.images].map(im=>im.decode()));
    });
    await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  };
  const click=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
  const send=async msg=>{await p.locator('#input').fill(msg);await p.locator('#send').click();};
  const saved=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
  await p.waitForFunction(async()=>!!(await (await import('./store.js')).getPref('active')));
  await snap('Story');
  await require('./mobile.cjs').seedLegacy(p,'mapmakerExample');
  await p.locator('#story .byline').getByText('Traveling cartographer · woman',{exact:true}).last().waitFor({state:'visible'});
  await click('who:guest0');await click('askName:guest0');
  await p.locator('#story .byline').getByText('Liora',{exact:true}).last().waitFor({state:'visible'});
  await snap('Liora');
  await send('*I lean closer.* (That bridge looks familiar.) When did you find this map?');
  await p.locator('#story .retry').waitFor({state:'attached'});
  await snap('Talking');
  const s=await saved();
  assert.equal(s.lastReply.id,'guest0');assert.ok(!JSON.stringify(s.people).includes('That bridge looks familiar.'));
  assert.equal(s.people.guest0.mana,200);
  await click('who:guest0');await click('art:guest0');await p.locator('.fullart').waitFor();await click('close');
  await send('*I cast light*');await p.locator('.rollRequest').waitFor();
  await p.evaluate(()=>{
    // Freeze only the auto-dismiss delay to inspect the real landed animation.
    const timer=window.setTimeout.bind(window);
    window.setTimeout=(fn,n,...args)=>timer(fn,n===1700?60000:n,...args);
  });
  await click('rollCheck');
  await p.locator('.diceStage.landed').waitFor();await snap('Landed');
  const result=await p.locator('.resultText').innerText();
  const state=await saved();
  const rolled=state.log.find(r=>r.die);
  assert.ok(result.includes(rolled.die+' + '+rolled.bonus+' = '+(rolled.die+rolled.bonus)));assert.equal(state.mana,95);
  await p.locator('dialog.diceStage').click();
  await p.reload();await require('./mobile.cjs').selectLatest(p);await p.locator('#story .byline').getByText('Liora',{exact:true}).last().waitFor({state:'visible'});
  assert.equal((await saved()).mana,95);
  await p.setViewportSize({width:1440,height:900});await snap('Wide');
  await browser.close();assert.deepEqual(errors,[]);console.log('Signed assets: gallery character, chat portrait, private thought, full art and matching dice passed');
})().catch(e=>{console.error(e,errors);process.exit(1)});
