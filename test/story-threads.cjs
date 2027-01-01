const {webview,shot,errors,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,true,true);
 p.setDefaultTimeout(15000);
 const hit=async key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const story=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 try{
   await hit('journal');await hit('threads');await hit('threads:refresh');
   await p.locator('[data-act="threads:show:1"]').waitFor();await shot(p,'Board');
   await hit('threads:show:1');await hit('threads:start:1');await shot(p,'First');
   const s=await story(),q=s.threads.offers[0];assert.equal(s.threads.active,1);
   if(s.place!==q.first){await hit('go:'+q.first);await hit('threads:show:1');}
   await hit('threads:play:explore');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).threads.offers[0].stage===1;});
   if((await story()).place!==q.next){await hit('threads:show:1');await hit('go:'+q.next);}
   await hit('threads:show:1');await shot(p,'Lead');await hit('threads:play:slow');
   await hit('threads:show:1');await shot(p,'Choice');await hit('threads:play:kind');
   await untilSaved(p,async()=>{const db=await import('./store.js');return !!(await db.loadStory(await db.getPref('active'))).threads.history.length;});
   const done=await story();assert.equal(done.threads.standing.local,1);assert.ok(!done.config.atlas);
   assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-420)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
