// Benchmark synthetic turns under IndexedDB, with no network or dialogue.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const {city}=await import('./decision-scene.mjs');
 const base=city({count:64,target:50000,seed:3133,main:true});
 try{
   const result=await p.evaluate(async raw=>{
     const {activate}=await import('./settings.js'),db=await import('./store.js');
     const {advance}=await import('./world.js'),{play}=await import('./engine.js');
     const {census}=await import('./residents.js');
     const {addTown}=await import('./towns.js');
     const {travel}=await import('./world.js');
     const {remembered}=await import('./memory.js');
     let s=raw;activate(s.config);
     const now=()=>performance.now(),round=x=>Math.round(x*10)/10;
     const begin=now();
     for(let i=0;i<3;i++)advance(s,10080,false);
     const week=round((now()-begin)/3);
     if(s.population.count!==50000)throw Error('Empty population');
     const at=now(),count=census(s).all.count,roster=round(now()-at);
     await db.save(s);
     const bytes=new Blob([JSON.stringify(s)]).size;
     const turn=[],save=[],both=[],summarize=a=>{
       const sorted=a.slice(4).sort((a,b)=>a-b);
       return [50,95].map(p=>round(sorted[Math.floor(sorted.length*p/100)]));
     };
     const fingerprint=s=>[s.time,s.turn,s.log.length,s.population.now,s.population.meetings,
       s.population.pages.reduce((sum,page)=>sum+page.length,0),
       Object.values(s.people).reduce((n,p)=>n+remembered(p).length+p.life.decisions.total,0),s.notes];
     const stats=[];
     for(let i=0;i<24;i++){
       const before=s,a=now();
       s=play(s,{text:'Wait 1 minute',mode:'do'},()=>.9,false).s;
       const b=now();
       await db.save(s,before);
       const c=now();
       turn.push(b-a);save.push(c-b);both.push(c-a);
       stats.unshift(fingerprint(before));s.notes='Private note at turn '+i;
     }
     const checkpointAt=now(),points=await db.checkpoints(s.id),rewind=round(now()-checkpointAt);
     if(points.length!==12||JSON.stringify(points.map(fingerprint))!==JSON.stringify(stats.slice(0,12)))throw Error('Rewind mismatch.');
     for(const t of points.slice(0,2))db.readSave(JSON.stringify(t));
     const loaded=await db.loadStory(s.id);
     if(loaded.time!==s.time||loaded.population.now!==s.time)throw Error('Bad time after save');
     const stored=(await navigator.storage.estimate()).usage;
     // Keep several distinct cities while drawing the current one.
     const before=s;
     s=structuredClone(before);
     for(const [i,name] of ['Kobe','Osaka','Sapporo'].entries()){
        const {cfg,arrival}=addTown(s.config,{name,focus:['harbor','market','campus'][i],target:50000,minutes:90});
        s.config=cfg;activate(cfg);travel(s,arrival);advance(s,180,false);
     }
     await db.save(s,before);
     const more=[];
     for(let i=0;i<8;i++){
        const old=s,at=now();
        s=play(s,{text:'Wait 1 minute',mode:'do'},()=>.9,false).s;
        await db.save(s,old);more.push(now()-at);
     }
     const reload=await db.loadStory(s.id);
     if(Object.keys(reload.townPopulations).length!==3)throw Error('Lost city');
     const cp=await db.checkpoints(s.id);
     if(!cp[0].townPopulations.town3||cp[8].townPopulations)throw Error('Mixed timelines');
     const rows=await db.checkpointList(s.id);
     for(const i of [0,8]){
       const copy=await db.checkpointAt(s.id,rows[i]);
       if(JSON.stringify(copy)!==JSON.stringify(cp[i]))throw Error('Lost city or resident history in turn '+i);
     }
     await db.erase(s.id);
     if(await db.loadStory(s.id)||(await db.checkpoints(s.id)).length)throw Error('Cleanup failed');
     return {week,count,bytes,roster,play:summarize(turn),save:summarize(save),total:summarize(both),rewind,stored,fourCities:summarize(more)};
   },base);
   assert.equal(result.count,50000);assert.deepEqual(errors,[]);
   console.log('Chromium engine and IndexedDB, milliseconds [median, p95] and storage in bytes',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
