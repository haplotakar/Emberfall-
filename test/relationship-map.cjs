const {webview,selectLatest,errors,shot}=require('./mobile.cjs');
const {controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const {hit,state}=controls(p);
 p.setDefaultTimeout(18000);
 const fit=async name=>{
   await shot(p,name);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('html,#panel[open],.netWheel,.pbody,.pfoot,.phead,.netDetail,.netTop')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.tagName));
   assert.deepEqual(bad,[],name);
 };
 try{
  const s=(await import('./map-cast.mjs')).circle();
  await p.evaluate(async scene=>{scene.id='friends';scene.savedAt=Date.now();await (await import('./store.js')).save(scene);},s);
  await p.reload();await selectLatest(p);
  const old=await state();
  await hit('journal');await hit('network');
  await fit('Map');
  assert.equal(await p.locator('.netPerson').count(),7);
  assert.doesNotMatch(await p.locator('#panel').innerText(),/Never show|Liora/);
  await hit('network:player:story:all:1:');assert.equal(await p.locator('.netPerson').count(),3);
  await p.locator('#mapSearch').fill('Liora');assert.equal(await p.locator('.netResults .row').count(),0);
  await p.locator('#mapSearch').fill('Kaede');await p.locator('.netResults .row').click();await fit('Kaede');
  assert.match(await p.locator('#panel').innerText(),/Childhood friend/);
  await hit('network:guest0:story:all:0:guest1');await fit('Shared');
  await hit('network:guest1:story:all:0:');
  await p.setViewportSize({width:320,height:600});await fit('Small');
  await hit('network:guest1:director:all:0:');assert.match(await p.locator('#panel').innerText(),/Liora/);
  await p.locator('#mapSearch').fill('Jin');await p.locator('.netResults .row').click();
  await fit('Director');assert.match(await p.locator('#panel').innerText(),/Private/);
  await hit('network:guest2:story:all:0:');assert.doesNotMatch(await p.locator('#panel').innerText(),/Sora/);
  await hit('network:player:story:all:0:');await hit('network:player:story:romance:0:');
  assert.equal(await p.locator('.netPerson').count(),2);assert.match(await p.locator('#panel').innerText(),/Girlfriend/);
  await p.setViewportSize({width:412,height:900});
  await p.locator('.netPerson.tone-romance').click();await fit('Romance');await hit('who:guest0');
  assert.match(await p.locator('.connectionInfo').innerText(),/Girlfriend/);
  await hit('network:guest0');await hit('characters');await hit('network');
  assert.equal((await state()).turn,old.turn);assert.equal((await state()).time,old.time);
  assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('#panel').innerText().then(t=>t.slice(-360)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
