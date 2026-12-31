// Deliver the actual IndexedDB completion event late. In older builds the
// story was visible during that interval but navigation swallowed input.
const {webview,untilSaved,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(90000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const home=()=>p.locator('#welcome .worldHeading').waitFor();
 const open=async()=>{
   await home();await hit('saves:morning');
   await p.evaluate(()=>{
      const proto=IDBTransaction.prototype,handler=Object.getOwnPropertyDescriptor(proto,'oncomplete');
      Object.defineProperty(proto,'oncomplete',{...handler,set(callback){
         if(this.mode!=='readwrite'||!this.objectStoreNames.contains('scenes'))return handler.set.call(this,callback);
         Object.defineProperty(proto,'oncomplete',handler);
         handler.set.call(this,e=>{window.finishOpening=()=>{delete window.finishOpening;callback.call(this,e);};});
      }});
   });
   await hit('load:morning');
   await p.waitForFunction(()=>!!window.finishOpening);
   const premature=await p.locator('#story .message').first().isVisible();
   if(!premature)await p.locator('#panel .sceneChoice[aria-busy="true"]').getByText('Opening scene…',{exact:true}).waitFor();
   if(!premature)await shot(p,'OpeningScene');
   await p.evaluate(()=>window.finishOpening());
   await p.locator('#story .message').first().waitFor();
   assert.equal(premature,false,'Scene appeared while controls were still blocked by the opening save.');
 };
 try{
   await p.evaluate(async()=>{
     const {blankConfig}=await import('./settings.js'),{generateWorld,fillWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js'),db=await import('./store.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',people:'Nobody yet'}));
     cfg.title='A quiet morning';cfg.player.name='Rin';cfg.dice='story';cfg.encounters='off';cfg.populationTarget=1000;
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'First coffee',place:'home',time:'08:00',guests:[]});
     s.id='morning';s.savedAt=Date.now();s.world='coffee';s.away='off';await db.save(s);
   });
   await p.reload();
   await open();assert.equal(await p.evaluate(()=>window.tryBack()),true);await home();
   await open();await hit('worlds');await p.locator('#panel [data-act="home"]').waitFor();await hit('close');
   await p.locator('#input').fill('I remember this morning.');await p.locator('#send').click();
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('morning')).log.filter(m=>m.who==='you'&&m.text==='I remember this morning.').length===1;});
   await p.reload();await open();
   assert.equal(await p.locator('#story .message.self').getByText('I remember this morning.',{exact:true}).count(),1);
   assert.deepEqual(errors,[]);
   console.log('Slow database opening, first Android Back, first menu, message and reload passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
