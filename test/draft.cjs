const {webview,shot,errors,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
  const {page:p,browser}=await webview();
  p.setDefaultTimeout(60000);
  const hit=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
  const input=k=>p.locator('[data-field="'+k+'"]');
  const next=async()=>{for(let n=0;n<=60;n++){
    if(!await p.locator('[data-act="mk:qSkip"]').count())return;
    await hit('mk:qPick:0');
  }throw Error('Unexpected question history');};
  const state=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
  const draft=()=>p.evaluate(async()=>(await import('./store.js')).getPref('setupDraft'));
  const resume=async(personality=false)=>{
    await hit('close');
    await untilSaved(p,personality?
      async()=>(await (await import('./store.js')).getPref('setupDraft'))?.quiz?.answers?.trigger==='Patient silence':
      async()=>!!(await (await import('./store.js')).getPref('setupDraft')));
    await p.reload();await untilSaved(p,async()=>!!(await (await import('./store.js')).getPref('active')));
    await hit('resumeSetup');
    await p.locator('#panel[open] [data-act^="mk:"]:visible').first().waitFor();
  };
  await hit('worlds');await hit('create');await hit('mk:preset:arcane');await hit('mk:qPick:1');
  await hit('mk:qCustom');await input('custom').fill('The daylight fae');await resume();
  assert.equal(await input('custom').inputValue(),'The daylight fae');await hit('mk:qNext');await next();
  await input('title').fill('Orchard Vale');
  await p.locator('#town summary').click();await input('tavern').fill('The Glasshouse');
  await resume();assert.equal(await input('title').inputValue(),'Orchard Vale');assert.equal(await input('tavern').inputValue(),'The Glasshouse');
  await hit('mk:hero');await hit('mk:gender:Female');await input('name').fill('Sage');
  await hit('mk:portraits');await hit('mk:generate');await input('provider').selectOption('gemini');await input('key').fill('DO-NOT-PERSIST-TEST');
  await resume();assert.ok(!JSON.stringify(await draft()).includes('DO-NOT-PERSIST-TEST'));await hit('mk:editBack');
  assert.equal(await input('name').inputValue(),'Sage');await hit('mk:cast');await hit('mk:add');
  await hit('mk:gender:Female');await input('name').fill('Mika');await input('species').selectOption('Half-elf');await next();await input('relation').selectOption('friend');await next();
  await hit('mk:types');await hit('mk:choose:Dandere');await hit('mk:qPick:2');await resume(true);
  await next();await hit('mk:doneChar');await hit('mk:sceneSetup');await hit('mk:stories');await hit('mk:choose:rain');await next();
  await hit('mk:guest:guest0');await hit('mk:romance');await input('romance').selectOption('off');await hit('mk:play');
  await untilSaved(p,async()=>!(await (await import('./store.js')).getPref('setupDraft')));
  const s=await state();assert.equal(s.config.title,'Orchard Vale');assert.equal(s.config.cast.guest0.dere,'Dandere');assert.equal(s.config.cast.guest0.background.feature,'Fine pointed ears');assert.equal(s.config.cast.guest0.answers.trigger,'Patient silence');assert.equal(s.config.locations.tavern,'The Glasshouse');assert.ok(!JSON.stringify(s).includes('DO-NOT-PERSIST-TEST'));
  await browser.close();assert.deepEqual(errors,[]);console.log('Setup recovery across world, rules, character, voice and final scene passed. No API key in draft.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
