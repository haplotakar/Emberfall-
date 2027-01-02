const {webview,errors,selectLatest,shot,untilSaved}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,true,true);
 const external=[];
 p.on('request',r=>{if(!r.url().startsWith('https://appassets.androidplatform.net/'))external.push(r.url().slice(0,60));});
 const el=key=>p.locator('[data-act="'+key+'"]:visible').last();
 const search=p.locator('.gallerySearch input');
 const set=(key,value)=>p.locator('[data-filter="'+key+'"]').selectOption(value);
 const selected=()=>p.locator('.galleryHeader img').getAttribute('src');
 let last='ready';
 const click=async k=>{last=k;await el(k).click();};
 const enter=async()=>{await click('player');await click('playerEdit');await click('mk:portraits');};
 const snap=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:654});
     assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.pbody,.pfoot,.galleryHeader,.galleryTools,.faceFilters,.galleryPreview,.faceCounts,.portraitGrid')]
       .filter(n=>n.clientWidth+1<n.scrollWidth).map(n=>n.className)),[]);
   }
   await shot(p,name);
 };
 const tile='.portraitTile';
 try{
   p.setDefaultTimeout(32000);
   await enter();
   assert.equal(await p.locator(tile).count(),16);
   const seen=[];
   for(let i=0;i<10;i++){
     seen.push(...await p.locator(tile+' img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{
       await img.decode();
       if(!img.naturalWidth||img.src.includes('face-')&&(img.naturalWidth<270||img.naturalWidth!==img.naturalHeight))throw Error(img.src);
       return img.getAttribute('src');
     }))));
     if(!await p.getByLabel('Next portraits').isEnabled())break;
     await p.getByLabel('Next portraits').click();
   }
   assert.equal(seen.length,129);assert.equal(new Set(seen).size,129);
   await p.getByLabel('Previous portraits').click();
   await set('set','wild');await set('gender','Female');assert.equal(await p.locator(tile).count(),8);
   await snap('Otherworld');
   await search.fill('red ribbon');assert.equal(await p.locator(tile).count(),1);
   await click('mk:pick:face-wild10');await snap('Preview');
   await click('mk:favorite:face-wild10');
   await click('mk:portraits');
   assert.equal(await search.inputValue(),'red ribbon');
   await click('mk:pick:face-wild10');await click('mk:useFace:face-wild10');
   assert.equal(await selected(),'./art/face-wild10.webp');
   await search.fill('nothing matches this');assert.equal(await p.locator(tile).count(),0);
   await p.locator('[data-filter=clear]').click();
   await snap('Library');await click('mk:editBack');await click('mk:savePlayer');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active')))?.config.player.portrait==='face-wild10';});
   await p.reload();await selectLatest(p);await enter();
   assert.equal(await selected(),'./art/face-wild10.webp');
   await set('set','saved');assert.equal(await p.locator(tile).count(),1);
   await click('mk:pick:face-wild10');await click('mk:favorite:face-wild10');await click('mk:portraits');
   assert.equal(await p.locator(tile).count(),0);
   await p.locator('[data-filter=clear]').click();
   const choose=p.waitForEvent('filechooser');await click('mk:upload');
   await (await choose).setFiles(path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp'));
   await p.locator('#avatarPreview').waitFor();await click('mk:keepImage');await click('mk:portraits');
   const upload=await selected();assert.ok(upload.startsWith('data:image/'));
   await search.fill('silver hair blue eyes');await click('mk:pick:face-heart06');
   assert.match(await p.locator('.galleryPreview').innerText(),/replace your custom portrait/);
   await snap('Replace');await click('mk:portraits');
   assert.equal((await selected())===upload,true);
   await click('mk:viewArt');assert.ok(await p.locator('.fullart').isVisible());await click('mk:portraits');
   await click('mk:pick:face-heart06');await click('mk:useFace:face-heart06');
   assert.equal(await selected(),'./art/face-heart06.webp');
   assert.equal(await el('mk:viewArt').count(),0);
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('All 129 portraits decoded. Verified previews, filtering, favorites, persistence, offline use and protection of custom artwork.');
 }catch(e){console.error('After',last,errors,(await p.locator('#panel').innerText()).slice(0,240));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
