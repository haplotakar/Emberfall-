const {webview,shot,errors,selectLatest,untilSaved}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const origin='https://appassets.androidplatform.net/';
 const older=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const outgoing=[];
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))outgoing.push(r.url());});
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last();
 let last='';
 const hit=async k=>{last=k;await el(k).click();};
 const rooms=async()=>{await hit('travel');await hit('rooms');};
 const picture=()=>p.locator('#hero').evaluate(e=>e.style.backgroundImage);
 const read=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory('scenery');
   return db.readSave(JSON.stringify(s)).config;
 });
 const check=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:710});
     assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#panel,.pbody,.pfoot,.galleryTiles,.galleryTiles button,.galleryPager,.areaChoice,.roomRow,.row,.sceneryNow,label.field')]
       .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className+': '+e.textContent.slice(0,25))),[]);
   }
   await shot(p,name);
 };
 try{
   p.setDefaultTimeout(15000);
   if(process.argv[2]){await p.route(origin+'**',older);await p.reload();}
   await p.evaluate(async()=>{
     const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'An apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet'}));
     cfg.title='Tokyo';cfg.player.name='Ren';cfg.dice='story';cfg.encounters='off';cfg.player.portrait='anowmarcus';
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Tea at home',guests:[],time:'10:00',place:'home',opening:'The kettle is singing in the kitchen.'});
     const picture=await fetch('./art/japanhome.webp').then(r=>r.blob());
     const image=await new Promise((ok,fail)=>{const f=new FileReader();f.onerror=fail;f.onload=()=>ok(f.result);f.readAsDataURL(picture);});
     s.config.placeImages={work:image};
     s.id=s.world='scenery';s.savedAt=Date.now();await db.save(s);
   });
   if(process.argv[2])await p.unroute(origin+'**',older);
   await p.reload();await selectLatest(p);
   assert.match(await picture(),/bg-jlounge\.webp/);
   const saved=(await read()).placeImages.work;
   await rooms();await hit('walkRoom:kitchen');
   await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('scenery')).room==='kitchen');
   assert.match(await picture(),/bg-jkitchen\.webp/);
   await rooms();await hit('editRooms');await el('sites:gallery:kitchen').waitFor();await check('Rooms');
   await hit('sites:gallery:kitchen');await check('Library');
   assert.equal(await p.locator('.galleryTiles button').count(),16);
   assert.match(await p.locator('#sceneryCount').innerText(),/256/);
   await hit('sites:galleryNext');await hit('sites:galleryPrev');
   await p.fill('#scenerySearch','unmatched');assert.equal(await p.locator('.galleryTiles button').count(),0);
   await p.fill('#scenerySearch','kitchen');await check('Kitchens');
   await hit('sites:galleryView:pantry');await hit('sites:galleryReturn');
   assert.equal(await p.locator('#scenerySearch').inputValue(),'kitchen');
   await hit('sites:galleryView:kitchen');await check('Apply');await hit('sites:gallerySave');
   await el('sites:room:kitchen').waitFor();await hit('close');
   assert.match(await picture(),/bg-kitchen\.webp/);
   await p.reload();await selectLatest(p);
   assert.match(await picture(),/bg-kitchen\.webp/);await check('Kitchen');
   await hit('travel');await hit('places');await hit('sites:view:work');await hit('sites:gallery');
   await p.selectOption('[data-field="galleryGroup"]','school');
   await hit('sites:galleryView:class');await hit('sites:gallerySave');await el('sites:rooms').waitFor();
   assert.match(await p.locator('#panel .scenery').getAttribute('src'),/bg-class\.webp/);
   assert.equal((await read()).placeImages.work,saved);
   await hit('sites:gallery');await hit('sites:galleryRestore');await hit('sites:gallerySave');
   await el('sites:rooms').waitFor();
   assert.equal(await p.locator('#panel .scenery').getAttribute('src'),saved);
   assert.equal((await read()).atlas.scenery.work,undefined);
   await hit('close');
   await rooms();await hit('editRooms');await hit('sites:gallery:kitchen');await hit('sites:galleryRestore');
   await hit('sites:gallerySave');await el('sites:room:kitchen').waitFor();await hit('close');
   assert.match(await picture(),/bg-jkitchen\.webp/);
   const decoded=await p.evaluate(async()=>{
     const {sceneryTitles,sceneryFile}=await import('./scenery.js');
     const names=Object.keys(sceneryTitles);
     for(let i=0;i<names.length;i+=8)await Promise.all(names.slice(i,i+8).map(async id=>{
       const img=new Image();img.src=sceneryFile(id);await img.decode();
       if(img.naturalWidth<350)throw Error(id);
     }));
     return names.length;
   });
   assert.equal(decoded,256);assert.deepEqual(outgoing,[]);assert.deepEqual(errors,[]);
   console.log('256 local images decoded, room travel, library and saved art verified through reload.');
 }catch(e){console.error('After '+last,errors,await p.locator('#panel').innerText().catch(()=>''));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
