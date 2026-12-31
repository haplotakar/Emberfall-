// Import the month as a user would, then make sure 30 actual IndexedDB
// saves and reloads in the Android-origin Chromium fixture preserve it.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {webview,errors,shot,selectLatest}=require('./mobile.cjs');
const run=process.argv.includes('--run');
const dir=process.argv[2]||process.env.MONTH_DIR;
if(!dir)throw Error('Pass a simulation directory containing Start.json and After.json.');
const copies=process.argv.find(x=>x.startsWith('--copies='))?.slice('--copies='.length);
const file=key=>copies?path.resolve(copies,'Emberfall-Day-'+(key==='After'?31:1)+'.json'):path.resolve(dir,key+'.json');
const expected=JSON.parse(fs.readFileSync(file('After'),'utf8'));
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const visible=()=>p.locator('#panel').innerText();
 const imported=async key=>{
    const picker=p.waitForEvent('filechooser');await hit('import');
    await (await picker).setFiles(file(key));
    await p.locator('#story .message:visible,#panel[open] p').first().waitFor();
    if(!await p.locator('#story .message:visible').count())throw Error((await visible()).slice(0,145));
 };
 const snapshot=()=>p.evaluate(async()=>{
    const store=await import('./store.js');
    const s=await store.loadStory(await store.getPref('active'));
    const cards=(await store.worldCast(s)).cards;
    return {time:s.time,turns:s.population.turns,count:s.population.count,meetings:s.population.meetings,
       pairs:Object.values(s.people).reduce((n,p)=>n+Object.keys(p.life.connections||{}).length,0)/2,
       decisions:Object.values(s.people).reduce((n,p)=>n+(p.life.decisions?.total||0),0),notes:s.people.guest0.castTies?.guest1,
       cards:cards.length,links:cards.reduce((n,p)=>n+(p.castLinks?.length||0),0),world:s.world,
       bookmarks:(await store.checkpoints(s.id)).length,scenes:(await store.list()).length};
 });
 const check=x=>{
    assert.equal(x.count,expected.population.count);
    assert.equal(x.turns,expected.population.turns);
    assert.equal(x.meetings,expected.population.meetings);
    assert.equal(x.time,expected.time);
    assert.equal(x.decisions,Object.values(expected.people).reduce((n,p)=>n+p.life.decisions.total,0));
    assert.deepEqual(x.notes,expected.people.guest0.castTies.guest1);
    assert.equal(x.links,9);assert.equal(x.cards,12);
 };
 p.setDefaultTimeout(70000);
 try{
    if(run){
       await imported('Start');
       const initial=await snapshot();
       await shot(p,'LiveMonthStart');
       const result=await p.evaluate(async()=>{
          const store=await import('./store.js'),world=await import('./world.js');
          const {activate}=await import('./settings.js');
          const {snapshot}=await import('./snapshot.js');
          const {ledger}=await import('./blood.js');
          const id=await store.getPref('active'),read=()=>store.loadStory(id);
          let s=await read(),t=s.time;
          const costs=[];
          for(let n=1;n<=30;n++){
             const before=snapshot(s);
             activate(s.config);world.advance(s,1440,false);
             const now=performance.now();
             await store.save(s,before);const copy=await read();costs.push(performance.now()-now);
             if(copy.time!==t+n*1440||copy.population.turns!==s.population.turns||
               copy.people.guest1.castTies.guest0.knows!==before.people.guest1.castTies.guest0.knows)throw Error('Bad resume on day '+n);
             s=copy;
          }
          return {days:costs.length,medianSaveAndRead:costs.sort((a,b)=>a-b)[15],ledger:{...ledger},
            people:s.people,pages:s.population.pages};
       });
       const {pages,people,...stats}=result;
       assert.ok(stats.ledger.towns>=30&&stats.ledger.turns>4000000);
       assert.ok(pages.every((page,i)=>page===expected.population.pages[i]),'Town pages changed after daily reloads.');
       for(const [id,p] of Object.entries(people)){
          for(const k of ['decisions','connections','money','energy'])assert.deepEqual(p.life[k],expected.people[id].life[k],id+' life '+k);
       }
       const x=await snapshot();check(x);assert.ok(x.bookmarks>0);assert.equal(x.world,initial.world);
       console.log('30 database round trips and all resident pages matched.',JSON.stringify(stats));
       await p.reload();
    }
    await imported('After');const s=await snapshot();check(s);
    assert.equal(s.scenes,run?2:1);
    await p.reload();await selectLatest(p);const after=await snapshot();check(after);
    if(copies)assert.match(await p.locator('#story').innerText(),/Thirty days later/);
    await shot(p,'MonthScene');
    await hit('journal');await hit('townLife');assert.match(await visible(),/12,000/);
    await shot(p,'MonthTown');await hit('close');
    await hit('journal');await hit('characters');await hit('who:guest0');
    await shot(p,'MonthKaede');await hit('close');
    await hit('worlds');await hit('editWorld');await hit('wc:links');
    assert.equal(await p.locator('.tieRow').count(),9);
    await shot(p,'MonthConnections');
    assert.deepEqual(errors,[]);
    console.log('End-of-month save opens, loads, and exposes the full starting cast, contacts and town.');
 }catch(err){
    await shot(p,'MonthProblem');console.error(String(err).slice(0,460),errors);throw err;
 }finally{await browser.close();}
})().catch(err=>{console.error(err.stack.slice(0,650));process.exit(1);});
