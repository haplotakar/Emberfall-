// Offline application workload on the rendered Android assets. Report
// every result without applying any assumed phone performance multiplier.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page,browser}=await webview(null,false);
 try{
  const pairs=process.argv.slice(2);
  for(const spec of pairs.length?pairs:['4000:8','12000:16','24000:32','50000:64']){
    const [target,count,preset='modern']=spec.split(':');
    const result=await page.evaluate(args=>new Promise((resolve,reject)=>{
       const worker=new Worker('./device-worker.js',{type:'module'});
       worker.onerror=e=>{worker.terminate();reject(Error(e.message));};
       worker.onmessage=e=>{
          if(e.data.failed){worker.terminate();reject(Error(e.data.failed));}
          if(e.data.result){worker.terminate();resolve(e.data.result);}
       };
       worker.postMessage(args);
    }),{target:+target,count:+count,preset});
    console.log(JSON.stringify(result));
    assert.equal(result.count,+count);
    assert.equal(result.target,+target);
    assert.equal(result.turns,20);
    assert.equal(result.dayEngine,'blood');
    assert.equal(result.comparison.state,'ready');
    assert.ok(result.comparison.standard>=0&&result.comparison.blood>=0);
  }
  await page.evaluate(async()=>{
    const db=await import('./store.js');
    if((await db.list()).length||await db.getPref('active'))throw Error('Sample left a live story');
    indexedDB.deleteDatabase(db.testStoreName);
  });
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
