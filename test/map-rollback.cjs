// Abort an actual IndexedDB transaction after scene and memory writes are
// queued. These changes affect one synthetic browser profile only.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview();
 p.setDefaultTimeout(65000);
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last(),hit=k=>el(k).click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const warning=p.locator('#panel [role=alert]');
 const snapshot=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),{spots}=await import('./world.js');
   const id=await db.getPref('active');
   return {story:await db.loadStory(id),library:await db.list(),points:await db.checkpoints(id),
     places:Object.fromEntries(Object.entries(spots).map(([k,v])=>[k,v.name]))};
 });
 const interrupt=()=>p.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){
     const q=put.apply(this,args);
     if(this.name==='library'){
       IDBObjectStore.prototype.put=put;
       q.addEventListener('success',()=>this.transaction.abort());
     }
     return q;
   };
 });
 const visibleWarning=async message=>{
   await warning.filter({hasText:message}).waitFor();
   assert.ok(await warning.evaluate(element=>{
     const {x,y,width,height}=element.getBoundingClientRect();
     return y>=0&&y+height<=innerHeight+1&&element.scrollWidth<=element.clientWidth+1&&
       document.elementFromPoint(x+width/2,y+height/2)===element;
   }));
 };
 try{
   await p.setViewportSize({width:320,height:568});
   await hit('travel');await hit('places');await hit('sites:edit:docks');
   const initial=await snapshot();
   await field('placeLabel').fill(initial.places.market);await hit('sites:save');
   await visibleWarning(/already/);assert.deepEqual(await snapshot(),initial);
   await field('placeLabel').fill('Riverbank House');await field('placeKind').selectOption('home');
   await p.locator('[data-resident]').first().check();assert.equal(await warning.count(),0);
   await interrupt();await hit('sites:save');await visibleWarning(/map is unchanged/);
   assert.equal(await field('placeLabel').inputValue(),'Riverbank House');
   assert.ok(await p.locator('[data-resident]').first().isChecked());assert.deepEqual(await snapshot(),initial);
   await hit('sites:save');await el('sites:rooms').waitFor();
   const saved=await snapshot();
   assert.equal(saved.places.docks,'Riverbank House');assert.equal(saved.points.length,initial.points.length+1);
   assert.equal(saved.story.config.locations.docks,'Riverbank House');
   await hit('sites:rooms');await hit('sites:roomNew');await field('roomName').fill('Kitchen');
   await hit('sites:roomSave');await visibleWarning(/already/);await hit('sites:rooms');await hit('sites:view:docks');
   await hit('sites:remove');await interrupt();await hit('sites:delete');await visibleWarning(/map is unchanged/);
   assert.deepEqual(await snapshot(),saved);
   await hit('sites:delete');await el('undo').waitFor();
   const after=await snapshot();assert.equal(after.places.docks,undefined);
   assert.equal(after.points.length,saved.points.length+1);
   await hit('sites:view:market');await hit('sites:remove');await hit('sites:delete');
   await el('sites:view:tavern').waitFor();await hit('sites:view:tavern');await hit('sites:remove');
   await visibleWarning(/another place first/);
   assert.equal(await el('sites:delete').count(),0);assert.deepEqual(Object.keys((await snapshot()).places),['tavern']);
   assert.deepEqual(errors,[]);
   console.log('Interrupted edits and deletions rolled back completely. Retrying, duplicate warnings and last-place protection passed at 320px.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
