const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const assets='https://appassets.androidplatform.net/**';
 let last='';
 const hit=async act=>{last=act;await p.locator('[data-act="'+act+'"]:visible').last().click();};
 const body=()=>p.locator('#panel').innerText();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const load=()=>p.evaluate(async()=>(await import('./store.js')).loadStory('orchard'));
 const check=async name=>{
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.netTop,.netPages,.netWheel,.netRows,.townView,.netDetail,.netSummary')]
       .filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>e.className)),[]);
    assert.deepEqual(errors,[]);
    if(name)await shot(p,name);
 };
 const open=async()=>{
   await hit('journal');await hit('network');await hit('network:player:director:all:0:');
   await hit('townMap:directory');
 };
 try{
   p.setDefaultTimeout(14000);
   if(process.argv[2]){await p.route(assets,old);await p.reload();}
   const {city}=await import('./decision-scene.mjs');
   const story=city({time:'08:00',count:8,seed:524,target:4000,numbers:false});
   story.id=story.world='orchard';story.savedAt=Date.now();
   for(const [i,name] of ['Kaede Kuroda','Faye Ito','Jin Honda','Nao Baba','Mei Hayashi','Kei Matsuda','Taichi Yamada','Asuka Aoki'].entries())
     Object.assign(story.config.cast['guest'+i],{name,portrait:['anownia','anowelara','anowmarcus'][i%3]});
   await p.evaluate(async s=>{await (await import('./store.js')).save(s);},story);
   if(process.argv[2])await p.unroute(assets,old);
   await p.reload();await selectLatest(p);const original=await load();
   const {townCircle}=await import('../dist/town-links.js');
   const friend=townCircle(original,'guest0').rows[0];
   const direction=townCircle(original,friend.key).rows.find(r=>r.key==='guest0');
   await hit('journal');await hit('network');
   assert.equal(await p.locator('[data-act^="townMap:"]').count(),0);
   assert.ok(!(await body()).includes(friend.name));
   await hit('network:player:director:all:0:');await hit('townMap:directory');
   await check('Browse');await hit('townMap:start:guest0');await check('Circle');
   assert.equal(await p.locator('.netPerson').count(),3);
   await hit('townMap:pair:0');await check('Recollections');
   assert.ok((await body()).includes(friend.memory));assert.ok((await body()).includes(direction.memory));
   await hit('townMap:go:0');await check('OutsideCast');
   assert.ok((await body()).includes(friend.name));
   await p.setViewportSize({width:320,height:600});await check('Narrow');
   await p.locator('.netPerson:not(.tone-center)').first().click();await check();
   await hit('townMap:list');await hit('townMap:back');await check();
   await hit('network:player:story');assert.ok(!(await body()).includes(friend.name));
   await hit('close');assert.deepEqual(await load(),original);
   await hit('journal');await hit('characters');await hit('strangers');
   await p.locator('[data-act^="resident:"]').first().click();
   await p.locator('[data-act^="residentHistory:"]').first().click();
   await p.locator('[data-act^="townMap:resident:"]').first().click();
   assert.match(await body(),/Director view/);await check();
   await p.locator('.pfoot [data-act^="residentHistory:"]').first().click();await hit('close');
   assert.deepEqual(await load(),original);
   await p.setViewportSize({width:412,height:900});
   for(let i=0;i<2;i++){await hit('wait');await hit('waitFor:360');}
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('orchard')).time>=1200);
   const updated=await load();
   const id=Object.keys(updated.people).find(id=>updated.people[id].life.townContacts?.length);
   assert.ok(id);assert.equal(Object.keys(updated.people).length,8);
   const event=townCircle(updated,id).rows.find(e=>e.record?.where);
   await p.reload();await selectLatest(p);await open();await hit('townMap:start:'+id);
   assert.ok((await body()).includes(event.name));await check('Daily');
   await hit('townMap:pair:0');assert.ok((await body()).includes(event.record.where));
   await check('Meeting');await hit('close');
   await hit('journal');await hit('living');
   assert.ok(await field('townGrowth').isChecked());
   await field('townGrowth').uncheck();await hit('lifeApply');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('orchard')).lifeOptions?.townGrowth===false);
   const after=await load();assert.deepEqual(after.people[id].life.townContacts,updated.people[id].life.townContacts);
   assert.equal(after.people[id].number,undefined);
   assert.deepEqual(errors,[]);console.log('PASS • older town, privacy, two perspectives, two generations of Director navigation, location, growth and pause');
 }catch(e){console.error('Last action',last,(await body()).slice(-450));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
