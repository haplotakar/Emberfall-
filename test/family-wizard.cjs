const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {browser,page:p}=await webview(null,false,true);
 p.setDefaultTimeout(13000);
 let last='';
 const hit=async k=>{last=k;await p.locator('[data-act="'+k+'"]:visible').last().click();};
 const field=k=>p.locator('[data-field="'+k+'"]');
 const choose=async()=>{let n=0;while(await p.locator('[data-act="mk:qSkip"]').count()){
    assert.ok(++n<65);await hit('mk:qPick:0');
 }};
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
   const {readSave}=db;
   const file=await db.withWorldCast(s);readSave(JSON.stringify(file));
   return {s,cards:file.defaultCast};
 });
 try{
   await hit('create');await hit('mk:preset:fantasy');await choose();
   await field('title').fill('The Glass Islands');
   await hit('mk:hero');await hit('mk:gender:Male');await field('name').fill('Lio Vale');
   await field('age').fill('24');await hit('mk:cast');
   await hit('mk:family');await field('role').selectOption('sister');await field('name').fill('Mira Vale');await field('age').fill('25');
   await hit('fm:home');await field('address').selectOption('home:new');await hit('fm:history');
   await hit('fm:save');await p.locator('[data-act="mk:edit:guest0"]').waitFor();
   await hit('mk:edit:guest0');await hit('mk:past');await field('years').fill('16');await hit('past:generate');
   await hit('past:replace');await hit('past:save');await hit('mk:doneChar');
   await hit('mk:family');await field('anchor').selectOption({index:1});await field('role').selectOption('mother');
   await field('name').fill('Lyra Vale');await hit('fm:home');await field('address').selectOption('site1');await hit('fm:history');
   await hit('fm:add');await field('kind').selectOption('kin:mother');await field('years').fill('20');await hit('fm:keep');
   await hit('fm:save');await p.locator('[data-act="mk:edit:guest1"]').waitFor();
   await shot(p,'FamilyCast');await hit('mk:sceneSetup');await hit('mk:playDefault');
   await p.locator('#story .message').first().waitFor();
   await p.reload();await selectLatest(p);
   const {s,cards}=await read(),[first,second]=Object.values(s.config.cast);
   assert.equal(cards.length,2);assert.equal(first.playerFamily,'Sister');assert.equal(first.playerPast.years,16);
   assert.equal(second.playerFamily,'Mother');assert.equal(second.playerPast.years,20);assert.equal(second.homeKey,first.homeKey);
   assert.equal(s.people.guest1.castTies.guest0.label,'my daughter');
   assert.equal(s.people.guest0.castTies.guest1.label,'my mother');
   assert.ok(s.people.guest0.noRomance&&s.people.guest1.noRomance);
   await hit('player');await shot(p,'PlayerFamily');await hit('family:player');await field('role').selectOption('father');
   await hit('fm:home');await field('address').selectOption('home:new');await hit('fm:history');await hit('fm:backHome');
   await hit('fm:relative');await hit('fm:cancel');
   const unchanged=await read();
   assert.deepEqual(unchanged.s.config,s.config);
   assert.deepEqual(errors,[]);
   console.log('PASS • fantasy wizard, direct and shared relatives, household, edit history, backup, player profile and cancellation');
 }catch(e){console.error('Last action',last,await p.locator('#panel').innerText());await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
