// Exercise a live IndexedDB transaction. Do not mock the game's save or
// arrival code. Stalling only the completion callback cannot detect lost writes.
const {webview,selectLatest,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const {page:p,browser}=await webview(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){
     const result=put.apply(this,args);
     if(this.name==='scenes'){
       if(window.holdNext){
         window.holdNext=false;window.held=true;
         const hold=()=>{if(window.held)this.get('missing').onsuccess=hold;};
         hold();
       }else if(window.rejectNext){
         window.rejectNext=false;
         result.onsuccess=()=>this.transaction.abort();
       }
     }
     return result;
   };
 },false,true);
 const {city}=await import('./decision-scene.mjs');
 const {travelTime}=await import('../dist/geography.js');
 const s=city({seed:4,target:50000,count:0,time:'10:30'});
 const tap=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const state=()=>p.evaluate(async()=>{const db=await import('./store.js'),s=await db.loadStory('late');
    return [s.turn,s.time,s.place,(await db.checkpoints('late')).map(c=>c.turn)];});
 const saveProblem=p.locator('#saveProblem');
 const here=p.locator('#location');
 const reopen=async()=>{await p.reload();await selectLatest(p);};
 try{
   p.setDefaultTimeout(45000);
   s.id='late';s.world='summer';s.savedAt=Date.now();
   await p.evaluate(async s=>(await import('./store.js')).save(s),s);
   await reopen();
   const dest=s.place==='work'?'park':'work';
   const start=s.config.locations[s.place],end=s.config.locations[dest];
   const eta=s.time+travelTime(s.config,s.place,dest);
   await tap('travel');
   await p.evaluate(()=>window.holdNext=true);await tap('go:'+dest);
   await p.locator('#savingTurn').waitFor();
   await p.waitForFunction(()=>window.held===true);
   assert.ok((await here.innerText()).includes(start));
   assert.equal(await p.evaluate(()=>window.tryBack()),true);
   assert.equal(await p.locator('#panel[open]').count(),0);
   await p.evaluate(()=>{
     document.querySelector('#composer').requestSubmit();
     document.querySelector('[data-act="travel"]')?.click();
   });
   assert.equal(await p.locator('#panel[open]').count(),0);
   await shot(p,'Saving');
   await p.evaluate(()=>window.held=false);
   await here.getByText(end,{exact:true}).first().waitFor();
   await reopen();
   assert.deepEqual(await state(),[s.turn+1,eta,dest,[s.turn]]);
   await tap('travel');await p.evaluate(()=>window.rejectNext=true);await tap('go:'+s.place);
   await saveProblem.waitFor();assert.match(await saveProblem.innerText(),/without repeating/);
   assert.deepEqual(await state(),[s.turn+1,eta,dest,[s.turn]]);
   await shot(p,'Retry');
   await tap('saveAgain');await saveProblem.waitFor({state:'hidden'});
   await reopen();
   assert.deepEqual(await state(),[s.turn+2,eta+travelTime(s.config,dest,s.place),s.place,[s.turn+1,s.turn]]);
   // A failed typed turn must remain recoverable until the actual write.
   const input=p.locator('#input'),phrase='A note I have not saved yet';
   await tap('mode:think');await input.fill(phrase);
   await p.evaluate(()=>window.rejectNext=true);await p.locator('#send').click();
   await saveProblem.waitFor();
   await reopen();assert.equal(await input.inputValue(),phrase);
   assert.equal(await p.locator('[data-act="mode:think"]').getAttribute('aria-pressed'),'true');
   await p.locator('#send').click();await p.locator('#app:not([aria-busy])').waitFor();
   await reopen();assert.equal(await input.inputValue(),'');
   // A private thought is saved but does not advance other characters.
   const [turn,time,count]=await p.evaluate(async text=>{
     const s=await (await import('./store.js')).loadStory('late');
     return [s.turn,s.time,s.log.filter(row=>row.who==='thought'&&row.text===text).length];
   },phrase);
   assert.deepEqual([turn,time,count],[s.turn+2,eta+travelTime(s.config,dest,s.place),1]);
   assert.deepEqual(errors,[]);
   console.log('Slow and aborted turns, guarded travel, 50,000 residents, immediate reload, save-only retry and recovery of unsent thoughts verified.');
 }catch(e){console.error('At',await here.innerText(),errors);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
