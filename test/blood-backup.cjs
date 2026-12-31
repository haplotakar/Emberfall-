// Use real exports and two independent WebView origins/IndexedDB stores.
// Only the JSON file is copied between the two app sandboxes.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const origin='https://appassets.androidplatform.net/';
const sourceDir=process.argv[2];
if(!sourceDir)throw Error('Pass an asset directory extracted from regular Emberfall.');
const withLinks=require('node:fs').existsSync(path.join(sourceDir,'cast-links.js'));
function bridge(){
 window.EmberNative={
   beginSave(n){window.parts=[];window.size=n;return true;},
   savePart(text){window.parts.push(text);return true;},
   finishSave(){const raw=window.parts.join('');if(raw.length!==window.size)return false;window.backup=raw;return true;},
   cancelSave(){window.parts=[];},
   hasModel:()=>false,modelName:()=>'',unload(){}
 };
}
async function exportFile(p){
 const hit=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
 await hit('settings');await hit('export');
 await p.waitForFunction(()=>!!window.backup);
 return p.evaluate(()=>window.backup);
}
async function loadFile(p,raw){
 const picker=p.waitForEvent('filechooser');
 await p.locator('[data-act="import"]:visible').last().click();
 await (await picker).setFiles({name:'Test.json',mimeType:'application/json',buffer:Buffer.from(raw)});
 await p.locator('#story .message:visible,#panel[open] p').first().waitFor();
 assert.ok(await p.locator('#story .message:visible').count()>0,await p.locator('#panel').innerText());
}
const active=p=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
   const {cards}=await db.worldCast(s);
   return {id:s.id,world:s.world,turn:s.turn,now:s.time,player:s.name,portrait:s.config.cast.guest0.portrait,
     dating:s.people.guest0.dating,cards:cards.map(x=>x.name),
     defaultLinks:cards.map(c=>c.castLinks),ownNotes:s.people.guest0.castTies,otherNotes:s.people.guest1?.castTies,
     promise:s.people.guest0.memories.some(m=>m.text.includes('Secret lantern code')),
     hidden:JSON.stringify(s.people).includes('private code 104'),
     heard:JSON.stringify(s.people.guest0.memories).includes('I brought the lanterns'),
     pages:s.population.pages,turns:s.population.turns};
});
(async()=>{
 const stable=await webview(bridge,false,true);
 const test=await webview(bridge,false,true);
 const p=stable.page,b=test.page;
 p.setDefaultTimeout(35000);b.setDefaultTimeout(35000);
 try{
   const old=route=>route.fulfill({path:path.join(path.resolve(sourceDir),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
   await p.route(origin+'**',old);await p.reload();
   await p.evaluate(async connected=>{
     const {blankConfig,extraPerson}=await import('./settings.js');
     const {generateWorld,fillWorld}=await import('./geography.js');
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const {save}=await import('./store.js'),{memory,advance}=await import('./world.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
     cfg.title='Lantern season';cfg.player.name='Ren Aoki';cfg.player.gender='Male';cfg.player.pronouns='He / him';cfg.populationTarget=1237;
     cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
     cfg.cast.guest0={...extraPerson(0),name:'Mio Tani',role:'Ceramics student',relation:'partner',commitment:'dating',sharedNumber:true,
       portrait:'anownia',style:'Wry',dere:'Tsundere',age:24,base:'work',routine:'day',goal:'social',mainCharacter:true};
     if(connected){
        const {copyLinks,editableCards,withLinks}=await import('./cast-links.js');
        cfg.cast.guest1={...extraPerson(1),name:'Kaede Matsuda',role:'Design student',relation:'stranger',
           portrait:'ribbon',age:24,base:'work',routine:'day',goal:'social'};
        const cards=editableCards(cfg);
        copyLinks(cfg,withLinks(cards,[{from:cards[0].worldKey,to:cards[1].worldKey,kind:'siblings',quiet:true,
           shared:'They made the paper lanterns.',knows:'Kaede has a hidden studio.',knownBy:'Mio is applying to art school.'}]));
     }
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Lanterns on the river',place:'tavern',time:'09:07',guests:['guest0']});
     s.id='stable-scene';s.world='stable-world';s.away='paused';s.savedAt=Date.now();
     advance(s,5);memory(s,'guest0','Secret lantern code 🔔','private',null);s.people.guest0.trust=89;
     await save(s);
   },withLinks);
   await p.reload();await selectLatest(p);
   const raw=await exportFile(p),original=await active(p);
   assert.equal(original.player,'Ren Aoki');assert.deepEqual(original.cards,withLinks?['Mio Tani','Kaede Matsuda']:['Mio Tani']);
   if(withLinks){
      assert.equal(original.defaultLinks[0][0].kind,'siblings');
      assert.match(original.ownNotes.guest1.knows,/hidden studio/);
      assert.match(original.otherNotes.guest0.knows,/art school/);
      assert.doesNotMatch(JSON.stringify(original.otherNotes),/hidden studio/);
   }
   assert.ok(original.dating&&original.promise&&original.turns>0);
   assert.ok(raw.includes('🔔'));
   assert.equal(await b.locator('.enterWorld').count(),0);
   await loadFile(b,raw);
   const copy=await active(b);
   assert.notEqual(copy.world,original.world);assert.notEqual(copy.id,original.id);
   assert.deepEqual({...copy,id:original.id,world:original.world},original);
   const send=async(text,n)=>{
     await b.locator('#input').fill(text);await b.locator('#send').click();
     await b.waitForFunction(async n=>{
       const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).turn>=n;
     },n);
   };
   await send('I brought the lanterns. *I wave.* (private code 104)',copy.turn+1);
   await send('*I wait 25 minutes*',copy.turn+2);
   const after=await active(b);
   assert.ok(after.turns>copy.turns&&after.now>=copy.now+25&&after.promise&&after.dating&&after.heard&&!after.hidden);
   assert.ok(await b.evaluate(async()=>(await import('./blood.js')).ledger.towns>0));
   await b.reload();await selectLatest(b);assert.deepEqual(await active(b),after);
   await shot(b,'BloodStory');
   const updated=await exportFile(b);assert.ok(updated.includes('private code 104'));
   assert.deepEqual(await active(p),original);
   await p.reload();await p.locator('#welcome .enterWorld').first().waitFor();
   await loadFile(p,updated);
   const restored=await active(p);
   assert.notEqual(restored.world,original.world);
   assert.deepEqual({...restored,id:after.id,world:after.world},after);
   assert.equal(await p.evaluate(async()=>(await (await import('./store.js')).list()).length),2);
   assert.deepEqual(errors,[]);
   console.log('Regular → Blood → regular passed. Separate stores, cast, memory, relationship, portrait, town, privacy and reload.',withLinks?'Including personal connections.':'Pre-connections save.');
 }catch(e){
   await shot(p,'StableBackupFailure');await shot(b,'BloodBackupFailure');
   console.error(await b.locator('#panel').innerText().catch(()=>''));
   throw e;
 }finally{await stable.browser.close();await test.browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1)});
