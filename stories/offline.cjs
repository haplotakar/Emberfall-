// This exercises only the assets extracted from the standalone APK.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin='https://appassets.androidplatform.net/';
const policy=fs.readFileSync(path.join(__dirname,'Main.java'),'utf8').match(/headers\.put\("Content-Security-Policy","([^"]+)"\)/)[1];
const assets=path.resolve(process.env.APK_ASSETS);
let installed=process.env.EARLIER_STORIES?path.resolve(process.env.EARLIER_STORIES):assets;
const captures=path.resolve(process.env.CAPTURES);
const errors=[],requests=new Set();
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:412,height:900},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const root=page.locator('#reader');
 const btn=action=>root.locator('[data-act="'+action+'"]:visible').last();
 const set=field=>root.locator('[data-set="'+field+'"]');
 let last='';
 const tap=async action=>{last=action;await btn(action).click();};
 const shot=async name=>{
   for(const width of [320,360,412]){
     await page.setViewportSize({width,height:width===412?900:655});
     const wide=await root.evaluate(h=>[...h.shadowRoot.querySelectorAll('main,footer,.row,.line,.option,.name,.stats,.bar,.atlas,.atlasFields,.atlasPreview,.mapIntro')].filter(
       e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className));
     assert.deepEqual(wide,[]);
   }
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.getElementById('reader').shadowRoot.querySelectorAll('img:not([loading="lazy"])')].map(i=>i.decode()));});
   await page.screenshot({path:path.join(captures,name+'.png'),animations:'disabled'});
 };
 const read=async()=>await page.evaluate(async()=>{
    const store=await import('./anime-store.js');
    return store.openStory((await store.listStories())[0].id);
 });
 try{
   page.setDefaultTimeout(30000);
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250));});
   await page.route('**/*',route=>{
     const url=route.request().url();
     if(!url.startsWith(origin)){errors.push('external request');return route.abort();}
     const file=url.slice(origin.length)||'index.html';
     if(!/^(art\/|fonts\/)?[a-zA-Z0-9-]+[.](js|css|html|svg|woff2|webp)$/.test(file)){
        errors.push('disallowed file '+file);return route.abort();
     }
     requests.add(file);
     return route.fulfill({path:path.join(installed,file),headers:{'Content-Security-Policy':policy,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
   });
   await page.goto(origin);await btn('new').waitFor();await shot('Welcome');
   assert.equal(await page.evaluate(()=>typeof window.EmberNative),'undefined');
   assert.equal(await page.evaluate(async()=>await (await import('./population.js')).townEngine.ready),true);
   await tap('about');await tap('home');await tap('new');await tap('preset:isekai');await tap('next');
   await tap('set:guild');await set('title').fill('Letters from the Sky');
   await set('arc').selectOption('off');
   await tap('next');await tap('blend:quest');await tap('blend:isekai');await tap('tab:tropes');await tap('blend:found');
   await tap('next');
   assert.equal(await root.locator('.faces button').count(),16);
   await tap('face:18');await set('name').fill('Yuki');await set('species').selectOption('Kitsune');
   assert.deepEqual(await set('age').locator('option').allTextContents(),['13','14','15','16','17']);
   await tap('next');await tap('fill');await tap('next');await tap('event');
   assert.equal(await btn('toggle:confession').count(),0);
   await tap('toggle:guild');await tap('start');await tap('begin');
   await btn('choose:say').waitFor();await shot('Guild');
   assert.equal(await btn('inbox').count(),0);
   await tap('person:cast0');await tap('speak:cast0');assert.equal(await btn('relationship').count(),0);
   await tap('line:today');await tap('choose:think');await tap('think:resolve');await btn('choose:say').waitFor();
   const old=await read();
   if(installed!==assets){
     installed=assets;await page.reload();
     await root.locator('[data-act^="open:"]').first().click();
     await btn('choose:say').waitFor();
     assert.deepEqual(await read(),old);
   }
   await tap('travel');await shot('Travel');await tap('map');
   assert.equal(await root.locator('[data-field-map="place"]').inputValue(),old.place);
   await root.locator('[data-field-map="place"]').selectOption('main');
   await shot('Route');
   assert.equal(await root.locator('.atlasRoute').count(),1);
   assert.deepEqual(await read(),old);
   await tap('place:main');assert.deepEqual(await read(),old);await tap('walk:main');
   await btn('choose:say').waitFor();
   assert.ok((await read()).time>old.time);
   await tap('journal');await tap('rpg');await tap('challenge');await tap('roll:weaver');
   await btn('challenge').waitFor();await shot('Roll');await tap('challenge');await tap('retreat');
   await tap('menu');await tap('scenery');await tap('picture:jroom');await btn('choose:say').waitFor();
   {
     const s=await read();
     assert.equal(s.setup.set,'guild');assert.equal(s.pictures.main,'jroom');assert.equal(s.setup.player.species,'Kitsune');
     assert.equal(s.setup.player.face,18);assert.equal(s.setup.arc,'off');assert.ok(!s.setup.cast.some(c=>c.age<13||c.age>17));
   }
   await tap('menu');await tap('rewind');await tap('undo');await btn('choose:say').waitFor();
   assert.equal((await read()).pictures,undefined);
   await tap('menu');await tap('home');await root.locator('[data-act^="open:"]').first().waitFor();
   await shot('Saved');
   await page.reload();await root.locator('[data-act^="open:"]').first().click();await btn('choose:say').waitFor();
   assert.equal((await read()).place,'main');
   assert.deepEqual(await page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name)),['EmberfallAnimeWorlds']);
   for(const file of ['atlas.css','atlas.js','atlas-art.js'])assert.ok(requests.has(file));
   assert.ok(![...requests].some(r=>/^(provider|app|store|anime-main|maker|engine|settings|dialogue)\.js$/.test(r)));
   assert.deepEqual(errors,[]);
   console.log('Standalone offline installation assets passed with its Android policy, isolated library, Blood engine and no external calls.');
 }catch(e){console.error('At '+last,errors,await root.evaluate(el=>el.shadowRoot?.textContent.slice(0,330)).catch(()=>''));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
