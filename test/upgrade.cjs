// Verify previous release assets and new assets share a database and key origin.
// Supply extracted 0.2, 0.3 and 0.3.1 asset directories in that order.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const dirs=process.argv.slice(2);
 assert.equal(dirs.length,3,'Pass three directories of previous release assets.');
 const {page:p,browser}=await webview(undefined,false);
 p.setDefaultTimeout(110000);
 const origin='https://appassets.androidplatform.net/';
 let root;
 const serve=route=>{
   const u=route.request().url();
   return route.fulfill({path:path.join(root,decodeURIComponent(u.slice(origin.length))||'index.html')});
 };
 await p.route(origin+'**',serve);
 const old=async i=>{root=path.resolve(dirs[i]);await p.reload();await p.waitForLoadState('networkidle')};
 await old(0);
 const ids=await p.evaluate(async()=>{
   const db=await import('./store.js'),{mapmakerExample}=await import('./scenes.js'),{memory}=await import('./world.js');
   const s=mapmakerExample();s.config.title='Archived city';s.scene.title='On the bridge';s.mana=73;
   memory(s,'guest0','Only Liora saw the violet ledger.','private');
   await db.save(s);
   const branch=structuredClone(s);branch.id=db.uid();branch.scene.title='Across the river';branch.mana=51;branch.savedAt=Date.now()+1;
   await db.save(branch);
   return [s.id,branch.id];
 });
 await old(1);
 const modern=await p.evaluate(async()=>{
   const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
   const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet'}));
   cfg.player.name='Sora';cfg.title='New arrival';
   const s=buildScene(cfg,sceneDefaults(cfg));s.savedAt=Date.now();await db.save(s);return s.id;
 });
 await old(2);
 await p.evaluate(async()=>{
    const k=await import('./credentials.js');
    await k.remember('openrouter','test-credential-signed-upgrade');
    localStorage.setItem('dialogue.backend','builtin');
 });
 await p.unroute(origin+'**',serve);await p.reload();
 await p.locator('#welcome .enterWorld').first().waitFor();
 assert.equal(await p.locator('#welcome .enterWorld').filter({hasText:'Archived city'}).count(),1);
 assert.equal(await p.locator('#welcome .enterWorld').filter({hasText:'New arrival'}).count(),1);
 await p.locator('#welcome .enterWorld').filter({hasText:'Archived city'}).click();
 assert.equal(await p.locator('#panel .sceneChoice').count(),2);
 await p.locator('#panel .sceneChoice').filter({hasText:'Across the river'}).click();
 await p.locator('#story .message').first().waitFor();
 const state=await p.evaluate(async({ids,modern})=>{
    const db=await import('./store.js'),k=await import('./credentials.js');
    const first=await db.loadStory(ids[0]),second=await db.loadStory(ids[1]),third=await db.loadStory(modern);
    const opened=(await db.getPref('active'))===second.id;
    const read=[first,second,third].map(s=>db.readSave(JSON.stringify(s)));
    const canRead=k.hasKey('openrouter')&&(await k.savedCredential('openrouter'))==='test-credential-signed-upgrade';
    await k.forget('openrouter');
    return {mana:read.slice(0,2).map(s=>s.mana),seen:read[0].people.guest0.important.some(m=>m.text.includes('violet ledger')),
      separate:!JSON.stringify(read[2]).includes('violet ledger'),sameWorld:read[0].world===read[1].world,portrait:read[1].config.cast.guest0.portrait,
      city:read[2].config.atlas.city,canRead,opened,clean:!JSON.stringify(read).includes('test-credential')};
 },{ids,modern});
 assert.deepEqual(state,{mana:[73,51],seen:true,separate:true,sameWorld:true,portrait:'ribbon',city:'Tokyo',canRead:true,opened:true,clean:true});
 await browser.close();assert.deepEqual(errors,[]);
 console.log('Prior signed Android assets from three releases retained two scenes, mana, portrait, private memory, generated world and browser credentials at the same origin.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
