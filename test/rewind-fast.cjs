// Read a 0.3.45 save in place, then exercise lightweight Rewind under
// the Android origin. Use store method counts rather than machine timings.
const assert=require('node:assert/strict');
const path=require('node:path');
const {webview,errors,shot,selectLatest,untilSaved}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');

(async()=>{
 const previous=process.argv[2];
 assert.ok(previous,'Supply the extracted 0.3.45 assets as the first argument.');
 const {city}=await import('./decision-scene.mjs');
 const original=city({count:8,target:4000,seed:273,guests:['guest0'],main:true});
 const {page:p,browser}=await webview(bridge,false,true);
 const {hit,state,jobs}=controls(p);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(previous),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 p.setDefaultTimeout(55000);
 try{
   await p.route(origin+'**',old);await p.reload();
   await p.evaluate(async s=>{
     const db=await import('./store.js');
     if(db.checkpointList)throw Error('Expected the pre-index Rewind implementation');
     s.id='old-town';s.world='river';s.scene.title='The ferry';
     s.config.player.illustration='data:image/png;base64,'+'A'.repeat(32000);
     await db.save(s);
     for(let i=0;i<3;i++){
       const before=structuredClone(s);
       s.time++;s.turn++;s.notes='Note '+i;
       s.log.push({who:'you',time:s.time,text:'Ticket '+i});
       await db.save(s,before);
     }
   },original);
   await p.unroute(origin+'**',old);await p.reload();
   await p.locator('#welcome .enterWorld').first().waitFor();
   const reads=await p.evaluate(async()=>{
     const db=await import('./store.js'),cold=await import('./store.js#cold');
     const check=(v,m)=>{if(!v)throw Error(m);};
     const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
     const expectFailure=async(promise,pattern)=>{
       try{await promise;}catch(e){if(pattern.test(e.message))return;throw e;}
       throw Error('Expected a rejected selection');
     };
     const id='old-town',proto=IDBObjectStore.prototype,reads=[];
     const get=proto.get,all=proto.getAll;
     proto.get=function(...args){
       if(this.name==='memories')reads.push(args[0]);
       return get.apply(this,args);
     };
     proto.getAll=function(...args){
       if(this.name==='memories')reads.push(['','full']);
       return all.apply(this,args);
     };
     try{
       const legacy=await db.checkpointList(id);
       check(legacy.length===3&&legacy[0].label==='Ticket 1','Lost old label');
       check(reads.length===3&&reads.every(r=>r[1]==='core'),'Read heavy data in an older list');
       const oldCount=reads.length;
       const old=await db.checkpoints(id);
       for(const [i,pick] of legacy.entries())check(same(await cold.checkpointAt(id,pick),old[i]),'Wrong old turn');
       let s=await db.loadStory(id);
       const base=s.turn;
       for(let i=0;i<22;i++){
         const before=structuredClone(s);
         s.time++;s.turn++;
         s.log.push({who:'you',time:s.time,text:'Meet at platform '+i+'.'});
         s.notes='Private note '+i;
         s.people.guest0.life.money+=i;
         s.config.cast.guest0.illustration='data:image/png;base64,'+'A'.repeat(2048)+i;
         s.phone={...s.phone,images:{p1:'photo '+i}};
         await db.save(s,before);
         if(!i){
           reads.length=0;
           const mixed=await cold.checkpointList(id);
           check(mixed[0].label==='Ticket 2'&&mixed[1].label==='Ticket 1'&&reads.length===3,'Aligned previews');
         }
       }
       const source=await db.loadStory(id),expected=await db.checkpoints(id);
       reads.length=0;
       const rows=await cold.checkpointList(id);
       check(rows.length===12&&rows[0].turn===base+21&&rows[11].turn===base+10,'Wrong depth');
       check(reads.length===0,'Picker read records outside the header');
       const currentCount=reads.length;
       check(!/Private note|photo |data:image|population/.test(JSON.stringify(rows)),'Heavy or private preview');
       await expectFailure(cold.checkpointAt(id,legacy[0]),/changed/);
       await expectFailure(cold.checkpointAt('other',rows[0]),/Rewind/);
       check(reads.length===0,'Read stale turn');
       let peak=0;
       for(const [i,row] of rows.entries()){
         reads.length=0;
         const copy=await cold.checkpointAt(id,row);
         check(same(copy,expected[i]),'Wrong snapshot at '+i);
         check(copy.phone.images.p1==='photo '+(20-i),'Wrong private picture');
         check(copy.config.cast.guest0.illustration.endsWith('21'),'Lost latest art');
         check(!reads.some(r=>r[1]==='full'),'Read all versions');
         check(reads.filter(r=>r[1]==='core').length===1,'Read unrelated story');
         check(reads.filter(r=>r[1]==='photo.p1').length===1,'Read unrelated phone photo');
         check(reads.filter(r=>r[1].startsWith('actor.')).length===8,'Read unrelated actors');
         check(new Set(reads.map(r=>JSON.stringify(r))).size===reads.length,'Read a part twice');
         peak=Math.max(peak,reads.length);
       }
       check(same(await db.loadStory(id),source),'Source changed');
       // A missing core must not make other indexed turns unavailable.
       const raw=await new Promise((resolve,reject)=>{
         const q=indexedDB.open('fableweave-worlds');
         q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
       });
       await new Promise((resolve,reject)=>{
         const tx=raw.transaction(['scenes','memories'],'readwrite'),q=tx.objectStore('scenes').get(id);
         q.onsuccess=()=>tx.objectStore('memories').delete([id,'core',q.result.earlier[5].core]);
         tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
       });
       raw.close();
       await expectFailure(cold.checkpointAt(id,rows[5]),/missing/);
       check(same(await cold.checkpointAt(id,rows[11]),expected[11]),'Lost an independent older turn');
       await db.erase(id);
       await expectFailure(cold.checkpointAt(id,rows[0]),/changed/);
       check(!(await db.checkpointList(id)).length,'Deleted previews remain');
       return {oldCount,currentCount,peak};
     }finally{proto.get=get;proto.getAll=all;}
   });
   assert.equal(reads.currentCount,0);assert.equal(reads.oldCount,3);

   // A stale tap, a full disk and a double tap must never change the
   // source slot or create a duplicate scene. Preserve the unsent line.
   await p.evaluate(async s=>{
     const db=await import('./store.js');
     s.id='ferry';s.world='river';s.scene.title='The last ferry';s.away='live';s.savedAt=Date.now();
     await db.save(s);
     const lines=['The lantern on the pier just went out.','I found your ticket in the blue coat.',
       'Kaede, do you remember this place?','We can wait for the next boat.','Meet me at the station.'];
     for(const line of lines){
       const before=structuredClone(s);
       s.time++;s.turn++;s.notes=line;
       s.log.push({who:'you',time:s.time,text:line});
       await db.save(s,before);
     }
   },original);
   await p.reload();await selectLatest(p);
   const box=p.locator('#input'),alert=p.locator('#panel .panelAlert');
   const open=async()=>{await hit('actions');await hit('checkpoint');await p.locator('[data-act="recover:0"]').waitFor();};
   const latest=await state();
   await box.fill('A thought for the ferry');await open();
   await shot(p,'Rewind');
   await p.evaluate(async()=>{
     const db=await import('./store.js#other-tab'),s=await db.loadStory('ferry');
     await db.save(s);
   });
   await hit('recover:0');
   await p.getByText('Refresh turns',{exact:true}).waitFor();
   assert.equal((await state()).id,latest.id);
   await hit('checkpoint');await p.locator('[data-act="recover:2"]').waitFor();
   const token=await p.evaluate(async()=>{
     const db=await import('./store.js'),proto=IDBObjectStore.prototype,put=proto.put;
     window.restoreWrites=()=>{proto.put=put;};
     proto.put=function(...args){
       if(this.name==='library')throw new DOMException('Disk full','QuotaExceededError');
       return put.apply(this,args);
     };
     return (await db.checkpointList('ferry'))[0].token;
   });
   await hit('recover:2');await alert.filter({hasText:'Free some storage'}).waitFor();
   await shot(p,'RetryRewind');
   const failed=await state();
   assert.deepEqual(failed,latest);
   assert.equal(await box.inputValue(),'A thought for the ferry');
   assert.equal(await p.evaluate(async()=>{window.restoreWrites();return (await (await import('./store.js')).list()).length;}),1);
   await p.evaluate(()=>{
     const proto=IDBObjectStore.prototype,put=proto.put;
     proto.put=function(...args){
       const result=put.apply(this,args);
       if(this.name==='scenes'){
         proto.put=put;
         window.held=true;
         const hold=()=>{if(window.held)this.get('missing').onsuccess=hold;};
         hold();
       }
       return result;
     };
   });
   await p.locator('[data-act="recover:2"]').evaluate(el=>{el.click();el.click();});
   await p.waitForFunction(()=>window.held);
   // A return from the background while the branch is saving used to
   // advance the old world and write its ID over the new active scene.
   const guarded=await p.evaluate(()=>{
     const now=Date.now;
     try{
       Object.defineProperty(document,'hidden',{value:true,configurable:true});
       document.dispatchEvent(new Event('visibilitychange'));
       Date.now=()=>now()+180000;
       delete document.hidden;
       document.dispatchEvent(new Event('visibilitychange'));
       document.querySelector('#panel').dispatchEvent(new Event('cancel',{cancelable:true}));
       return document.querySelector('#panel').open;
     }finally{Date.now=now;delete document.hidden;window.held=false;}
   });
   assert.equal(guarded,true);
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.getPref('active'))!=='ferry'&&(await db.list()).length===2;});
   await p.locator('#panel').waitFor({state:'hidden'});
   const copy=await state();
   assert.equal(copy.turn,latest.turn-3);assert.equal(copy.notes,'I found your ticket in the blue coat.');
   assert.equal(copy.scene.title,'The last ferry · Restored');
   assert.equal(await box.inputValue(),'');
   const result=await p.evaluate(async()=>{
     const db=await import('./store.js');
     return {scene:await db.loadStory('ferry'),token:(await db.checkpointList('ferry'))[0].token,count:(await db.list()).length};
   });
   assert.deepEqual(result,{scene:latest,token,count:2});
   await p.reload();await selectLatest(p);
   assert.equal((await state()).id,copy.id);
   await hit('worlds');await hit('selectScene');await hit('load:ferry');
   await p.locator('#panel').waitFor({state:'hidden'});
   assert.equal(await box.inputValue(),'A thought for the ferry');
   assert.deepEqual(await jobs(),[]);assert.deepEqual(errors,[]);
   console.log('Rewind 0.3.45 upgrade, aligned previews, 12 exact copies, cold reads, stale list, quota rollback, double tap and draft isolation passed.',reads);
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
