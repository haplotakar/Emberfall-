// Real Chromium IndexedDB. Exercise crash rollback, cache tokens, bounded
// recovery history and deletion with two independent copies of the module.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 try{
  const {city}=await import('./decision-scene.mjs');
  const original=city({count:4,target:4000,seed:403});
  const keys=await p.evaluate(async s=>{
    const store=await import('./store.js'),{play}=await import('./engine.js');
    s.config.title='Database test';
    s.config.player.illustration='data:image/png;base64,'+'A'.repeat(8192);
    const check=(v,m)=>{if(!v)throw Error(m);};
    await store.save(s);
    const second=structuredClone(s);second.id=store.uid();second.config.title='Other';
    await store.save(second);
    await store.loadStory(s.id);
    const open=()=>new Promise((ok,fail)=>{
      const req=indexedDB.open('fableweave-worlds',1);
      req.onerror=()=>fail(req.error);req.onsuccess=()=>ok(req.result);
    });
    const inspect=async id=>{
      const db=await open();
      try{
        const tx=db.transaction(['memories','scenes']);
        const read=q=>new Promise((ok,fail)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error);});
        const [header,parts]=await Promise.all([read(tx.objectStore('scenes').get(id)),
          read(tx.objectStore('memories').getAll(IDBKeyRange.bound([id,''],[id,'\uffff'])))]);
        const required=new Set();
        for(const snapshot of [header.head,...header.earlier]){
          for(const [key,version] of Object.entries(snapshot))required.add(key+'#'+version);
        }
        check(required.size===parts.length,'Unreferenced rows');
        for(const row of parts)check(required.delete(row.key+'#'+row.version),'Missing or duplicate row');
        return {header,images:parts.filter(row=>row.key.startsWith('image.')).length};
      }finally{db.close();}
    };
    for(let i=0;i<22;i++){
      const next=play(s,{text:'Wait 1 minute',mode:'do'},()=>.93,false).s;
      await store.save(next,s);
      s=next;
      const {header,images}=await inspect(s.id);
      check(header.earlier.length===Math.min(12,i+1),'Wrong history depth');
      check(images===1,'Art copied with every turn');
    }
    const before=await inspect(s.id);
    const altered=structuredClone(s);altered.config.title='Failed write';altered.mana=0;
    const proto=IDBObjectStore.prototype,put=proto.put;
    let failed=false;
    try{
      proto.put=function(...args){
        if(this.name==='library')throw new DOMException('Test abort','QuotaExceededError');
        return put.apply(this,args);
      };
      await store.save(altered,s);
    }catch(e){failed=e.name==='QuotaExceededError';}
    finally{proto.put=put;}
    check(failed,'Injected failure did not propagate');
    check(JSON.stringify(await inspect(s.id))===JSON.stringify(before),'Aborted write changed part references');
    check((await store.list()).find(v=>v.id===s.id).title==='Database test','Aborted write changed library');
    // Fragment-only URL loads an independent module with its own DB cache.
    const other=await import('./store.js#another-tab');
    const n=await other.loadStory(s.id);n.config.title='Another tab';n.coins=43;
    await other.save(n);
    // This instance still has the old cache. The current head token must
    // invalidate it before reuse even when the old data matches our edits.
    s.coins=51;
    await store.save(s,n);
    const value=await other.loadStory(s.id);
    check(value.config.title===s.config.title&&value.coins===51,'Reused a stale header');
    check((await store.checkpoints(s.id))[0].coins===43,'Missing latest rewind');
    await inspect(s.id);
    return {id:s.id,other:second.id,time:s.time};
  },original);
  await p.reload();
  const result=await p.evaluate(async ({id,other,time})=>{
    const db=await import('./store.js');
    const s=await db.loadStory(id),stack=await db.checkpoints(id);
    const result=[s.time===time,stack.length===12,stack[0].config.title==='Another tab',
      stack[1].time===time-1,stack[11].time===time-11,stack.every(x=>x.config.player.illustration===s.config.player.illustration)];
    await db.erase(id);
    result.push(!(await db.getPref('active')),!(await db.loadStory(id)),(await db.list()).length===1,
      (await db.loadStory(other)).config.title==='Other');
    const raw=await new Promise(resolve=>{
      const q=indexedDB.open('fableweave-worlds');q.onsuccess=()=>resolve(q.result);
    });
    const count=id=>new Promise(resolve=>{
      const q=raw.transaction('memories').objectStore('memories').count(id?IDBKeyRange.bound([id,''],[id,'\uffff']):undefined);
      q.onsuccess=()=>resolve(q.result);
    });
    result.push(await count(id)===0,await count(other)>0);
    await db.erase(other);
    result.push(await count()===0,(await db.list()).length===0);
    raw.close();return result;
  },keys);
  assert.deepEqual(result,Array(14).fill(true));assert.deepEqual(errors,[]);
  console.log('IndexedDB atomic abort, 12 rewinds, shared art, independent caches, reload, single-world erase and full cleanup passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
