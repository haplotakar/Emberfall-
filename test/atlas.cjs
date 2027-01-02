const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const origin='https://appassets.androidplatform.net/**';
 const older=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last();
 const tool=k=>p.locator('[data-map="'+k+'"]');
 let last='';
 const tap=async k=>{last=k;await el(k).click();};
 const select=(k,v)=>p.locator('[data-field-map="'+k+'"]').selectOption(v);
 const here=()=>p.evaluate(async()=>{const store=await import('./store.js');const s=await store.loadStory('street');return [s.time,s.place];});
 const check=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:675});
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.atlas,.atlasFields,.atlasPreview,.mapIntro,.atlas .primary')]
        .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className)),[]);
     const problems=await p.evaluate(()=>{
       const bounds=document.querySelector('.viewport').getBoundingClientRect();
       return [...document.querySelectorAll('.mapPin,.atlasLabel')].filter(el=>{
         const box=el.getBoundingClientRect(),label=el.matches('.atlasLabel');
         return box.x<bounds.x-1||box.y<bounds.y-1||box.right>bounds.right+1||box.bottom>bounds.bottom+1||
           !label&&document.elementFromPoint(box.x+22,box.y+22)?.closest('button')!==el;
       }).map(el=>el.dataset.key||el.textContent);
     });
     assert.deepEqual(problems,[]);
     assert.equal(await p.evaluate(()=>!!document.querySelector('.mapPin.isHere,.mapPin[data-keys~="home"][aria-pressed="true"]')||document.querySelector('[data-field-map="town"]').value!=='0'),true);
   }
   await shot(p,name);
 };
 try{
   p.setDefaultTimeout(25000);
   if(process.argv[2]){await p.route(origin,older);await p.reload();}
   const first=await p.evaluate(async()=>{
     const db=await import('./store.js'),{blankConfig,extraPerson}=await import('./settings.js');
     const {fillWorld,generateWorld,travelTime}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const {registerSite}=await import('./discovery.js'),{addTown}=await import('./towns.js');
     let c=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'Office work',people:'Nobody yet'}));
     c.player.name='Aya';c.title='Tokyo on foot';c.encounters='off';c.dice='story';
     c.cast.guest0={...extraPerson(0),name:'Rei',age:23,role:'Friend',relation:'friend'};
     const town=addTown(c,{name:'Yokohama',focus:'campus',target:4000,minutes:48});
     c=town.cfg;
     for(const name of ['Aoi bookshop','Coffee break','Lantern café']){
        const added=registerSite(c,{name,kind:'tavern'});c=added.cfg;
        Object.assign(c.atlas.extra[added.key],{x:5,y:2});
     }
     const s=buildScene(c,{...sceneDefaults(c),time:'09:00',place:'home',guests:['guest0']});
     s.id=s.world='street';s.savedAt=Date.now();await db.save(s);
     return {time:s.time,minutes:travelTime(c,'home','landmark'),arrival:town.arrival};
   });
   if(process.argv[2])await p.unroute(origin,older);
   await p.reload();await selectLatest(p);
   await tap('travel');await tap('streets');
   await check('Map');
   await select('place','landmark');assert.equal(await p.locator('.atlasRoute').count(),1);
   assert.match(await p.locator('.mapIntro').innerText(),new RegExp(first.minutes+' min'));
   await check('Preview');
   const before=await p.locator('.paper').evaluate(el=>el.clientWidth);
   await tool('in').click();assert.ok(await p.locator('.paper').evaluate(el=>el.clientWidth)>before);
   await tool('fit').click();await tool('here').click();
   await select('place','site7');assert.equal(await p.locator('.shared button').count(),3);
   await p.locator('.shared button[data-key=site8]').click();assert.match(await p.locator('.mapIntro').innerText(),/Coffee break/);
   await check('Address');
   for(const key of ['site9','site7','site8']){
     await p.locator('.mapPin.picked').click();
     assert.equal(await p.locator('[data-field-map="place"]').inputValue(),key);
   }
   await select('town','1');assert.match(await p.locator('.atlasPreview').innerText(),/48 min/);
   assert.equal(await p.locator('.atlasRoute').count(),0);
   await check('Elsewhere');
   await tool('here').click();assert.equal(await p.locator('[data-field-map="place"]').inputValue(),'home');
   await p.locator('.mapPin[data-key="market"]').click();
   assert.equal(await p.locator('[data-field-map="place"]').inputValue(),'market');
   assert.deepEqual(await here(),[first.time,'home']);
   await tap('close');
   await tap('travel');await tap('travelWith');await tap('road:together:guest0');await tap('streets:guest0');
   await select('place','park');
   await el('road:invite:guest0:park').waitFor();await shot(p,'Companion');
   assert.deepEqual(await here(),[first.time,'home']);
   await tap('road:invite:guest0:park');
   await el('road:no').waitFor();
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('street'))?.invite?.site?.key==='park');
   assert.deepEqual(await here(),[first.time,'home']);
   await tap('road:no');
   await untilSaved(p,async()=>!(await (await import('./store.js')).loadStory('street'))?.invite);
   assert.deepEqual(await here(),[first.time,'home']);
   await tap('travel');await tap('streets');
   await select('place','landmark');await tap('go:landmark');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('street'))?.place==='landmark');
   assert.deepEqual(await here(),[first.time+first.minutes,'landmark']);
   await tap('travel');await tap('streets');await select('town','1');await select('place',first.arrival);
   await tap('go:'+first.arrival);
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('street'))?.place.startsWith('site');});
   assert.deepEqual(await here(),[first.time+first.minutes+48,first.arrival]);
   await p.reload();await selectLatest(p);await tap('travel');await tap('streets');
   assert.equal(await p.locator('[data-field-map="place"]').inputValue(),first.arrival);
   await check('Arrival');
   assert.deepEqual(errors,[]);console.log('Street map, address selection, town previews, time, travel and reload verified.');
 }catch(e){console.error('After',last,errors,(await p.locator('#panel').innerText()).slice(0,320));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
