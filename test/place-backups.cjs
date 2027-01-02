// Walk the database backwards through two places with the same label and
// recycled key. Offline map history must never borrow the new place's art.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(undefined,false);
 try{
 const results=await p.evaluate(async()=>{
   const {blankConfig,editableMap,newStory}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {buildScene,sceneDefaults}=await import('./scenes.js'),db=await import('./store.js');
   const {savePlace,removePlace,applyMapChange}=await import('./map-changes.js');
   const base=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo'}));
   const old='data:image/png;base64,QUFB',recent='data:image/png;base64,QkJC';
   const result=[];
   for(const picture of [old,null]){
     const name='House of Tea';
     const orig=savePlace(base,'',{name,kind:'tavern'}).cfg;
     if(picture)orig.placeImages={site1:picture};
     let s=buildScene(orig,sceneDefaults(orig));await db.save(s);
     const change=async (cfg,removed=false)=>{
       const mutation={key:'site1',removed};
       const next=applyMapChange(s,cfg,mutation);await db.save(next,s,mutation);s=next;
     };
     await change(savePlace(s.config,'site1',{name:'Tea Garden',kind:'park'}).cfg);
     await change(savePlace(s.config,'site1',{name,kind:'home'}).cfg);
     await change(removePlace(s.config,'site1'),true);
     const added=savePlace(s.config,'',{name,kind:'work'});
     added.cfg.placeImages={site1:recent};
     await change(added.cfg);
     const points=await db.checkpoints(s.id);
     const list=await db.checkpointList(s.id);
     for(const [i,point] of points.entries()){
       db.readSave(JSON.stringify(point));
       const copy=await db.checkpointAt(s.id,list[i]);
       if(list[i].label!==point.beforeMapChange||JSON.stringify(copy)!==JSON.stringify(point))throw Error('Wrong earlier map or art at '+i);
     }
     result.push({images:points.map(pt=>pt.config.placeImages?.site1||null),titles:points.map(pt=>pt.beforeMapChange),expected:picture});
   }
   const legacy=newStory();legacy.scene={...sceneDefaults(legacy.config),title:'The letter',since:legacy.time,until:legacy.time};
   await db.save(legacy);
   const change={key:'docks',removed:true},cfg=editableMap(legacy.config);
   const next=applyMapChange(legacy,removePlace(cfg,'docks'),change);
   await db.save(next,legacy,change);
   const label=(await db.checkpoints(legacy.id))[0].beforeMapChange;
   return {label,result};
 });
 for(const row of results.result){
   assert.deepEqual(row.titles,['Before adding House of Tea','Before deleting House of Tea','Before editing Tea Garden','Before editing House of Tea']);
   assert.deepEqual(row.images,[null,row.expected,row.expected,row.expected]);
 }
 assert.equal(results.label,'Before deleting Moonlit Docks');
 assert.deepEqual(errors,[]);console.log('Same-name replacements, earlier map pictures and classic place labels passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
