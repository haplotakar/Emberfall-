const {webview,shot,errors,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(90000);
 const hit=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const fit=async()=>{
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.pbody,#deviceChoice,#testResults,.testStats')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth]));
   assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const storage=()=>p.evaluate(async()=>{
   const db=await import('./store.js');
   return {worlds:await db.list(),active:await db.getPref('active'),flag:await db.getPref('sampleCheck')};
 });
 try{
   const {city}=await import('./decision-scene.mjs');
   const original=city({target:1000,seed:139});
   await p.evaluate(async scene=>{
     const db=await import('./store.js');
     scene.savedAt=Date.now();await db.save(scene);await db.setPref('sampleCheck','unchanged');
     let blocked=false;
     try{db.useTestStore();}catch{blocked=true;}
     if(!blocked)throw Error('Opened test storage on the UI thread.');
   },original);
   const before=await storage();
   await hit('settings');await hit('deviceTest');
   await p.setViewportSize({width:320,height:650});await fit();
   await field('testCast').selectOption('64');await field('testResidents').selectOption('50000');
   await hit('testStart');await hit('testStop');
   assert.match(await p.locator('#deviceChoice').innerText(),/Test stopped/);
   await hit('close');await hit('settings');await hit('deviceTest');
   assert.equal(await field('testResidents').inputValue(),'50000');
   await field('testCast').selectOption('8');await field('testResidents').selectOption('4000');
   await field('testWorld').selectOption('arcane');
   await p.setViewportSize({width:412,height:900});await fit();await shot(p,'DeviceTest');
   await hit('testStart');
   await p.locator('#testResults,#deviceChoice').first().waitFor({timeout:420000});
   const result=await p.locator('.pbody').innerText();
   assert.match(result,/4,000 residents · 8 in cast/);assert.match(result,/Reload verified/);
   assert.match(result,/Identical results/);
   assert.match(result,/Skip one day · Blood/);
   assert.match(result,/20 turns/);assert.doesNotMatch(result,/NaN|Infinity/);
   await fit();await shot(p,'DeviceResults');
   await p.setViewportSize({width:320,height:650});await fit();
   assert.deepEqual(await storage(),before);
   await untilSaved(p,async()=>!(await indexedDB.databases()).some(e=>e.name==='emberfall-device-test'));
   await hit('deviceTest');assert.equal(await field('testResidents').inputValue(),'4000');
   await hit('testStart');await hit('close');assert.deepEqual(await storage(),before);
   await fit();
   console.log('Worker cancellation, isolated storage, sample results and 320 px layout passed.',result.split('\n').slice(0,12).join(' '));
 }catch(e){await shot(p,'DeviceFailure');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
