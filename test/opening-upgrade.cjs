// Same private WebView origin across a 0.3.40 -> current upgrade. The
// scripted native service retains a key-present flag, never the credential.
const path=require('node:path');
const assert=require('node:assert/strict');
const {webview,selectLatest,errors}=require('./mobile.cjs');
const {controls}=require('./held-replies.cjs');

function device(){
 const write=(k,v)=>{sessionStorage[k]=JSON.stringify([...JSON.parse(sessionStorage[k]||'[]'),v]);};
 window.EmberNative={
   hasModel:()=>false,hasApiKey:p=>p==='openrouter'&&sessionStorage.connected==='yes',
   saveApiKey(p,key){
     if(p!=='openrouter'||key!=='simulated-key')return false;
     sessionStorage.connected='yes';return true;
   },
   forgetApiKey:()=>false,
   startReply(id,sys,message,model,key,limit){
     if(!sessionStorage.connected||key||!id.startsWith('opening-'))throw Error('Wrong credential or job type');
     write('requests',{id,model,limit});
     sessionStorage[id]=JSON.stringify(limit?
       {text:'The lantern beside the departure board flickers twice.',model,usage:{total_tokens:238}}:
       {error:'No cloud reply. Check your connection, model and API key.'});
     return '';
   },
   readReply:id=>sessionStorage[id]||'pending',
   ackReply(id){delete sessionStorage[id];write('ack',id);}
 };
}
(async()=>{
 const previous=process.argv[2];
 assert.ok(previous,'Supply the extracted Emberfall 0.3.40 assets as the first argument.');
 const {page:p,browser}=await webview(device,false,true);
 p.setDefaultTimeout(65000);
 const origin='https://appassets.androidplatform.net/';
 const old=route=>route.fulfill({path:path.join(path.resolve(previous),decodeURIComponent(route.request().url().slice(origin.length))||'index.html')});
 const {hit,jobs,state}=controls(p);
 const flash='deepseek/deepseek-v4.1-flash';
 const opening=async()=>{
   await hit('worlds');await hit('selectScene');await hit('startScene:lantern');await hit('scene:lantern');
   await p.locator('#opening summary').click();
 };
 try{
   await p.route(origin+'**',old);await p.reload();
   await p.evaluate(async()=>{
     if(!(await (await fetch('./app.js')).text()).includes('Emberfall 0.3.40'))throw Error('Wrong upgrade fixture.');
     const {blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
     const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',household:'I live alone',people:'Nobody yet'}));
     cfg.player.name='Aya';cfg.title='After the rain';cfg.encounters='off';cfg.populationTarget=1000;
     const {buildScene,sceneDefaults}=await import('./scenes.js');
     const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'19:42',title:'On the platform'});
     s.id='lantern';s.world='tokyo';s.notes='Old timeline';
     await (await import('./store.js')).save(s);
   });
   await p.reload();await selectLatest(p);await hit('settings');await hit('ai');
   await p.locator('[data-field=model]').fill(flash);
   await p.locator('[data-field=key]').fill('simulated-key');
   await p.locator('[data-field=rememberKey]').check();
   await hit('cloud');await p.locator('#panel').waitFor({state:'hidden'});
   await opening();await hit('mk:draft');
   await p.locator('.pbody .error').filter({hasText:/No cloud reply/}).waitFor();
   const first=(await jobs())[0];
   assert.equal(first.model,flash);assert.equal(first.limit,undefined);

   await p.unroute(origin+'**',old);await p.reload();await selectLatest(p);
   const existing=await state();
   assert.equal(existing.notes,'Old timeline');assert.equal(existing.name,'Aya');
   assert.equal((await jobs()).length,1);
   await opening();
   assert.match(await p.locator('.openingSource').innerText(),/deepseek\/deepseek-v4\.1-flash/);
   await hit('mk:draft');await p.locator('.openingReceipt').waitFor();
   const [_,completed]=await jobs();
   assert.equal(completed.limit,2048);assert.equal(completed.model,first.model);
   assert.notEqual(completed.id,first.id);
   assert.match(await p.locator('[data-field=opening]').inputValue(),/departure board/);
   await hit('mk:playDefault');await p.locator('#story').getByText(/departure board/).waitFor();
   assert.equal((await jobs()).length,2);
   const current=await state();
   assert.notEqual(current.id,existing.id);
   assert.equal(current.world,existing.world);
   assert.doesNotMatch(JSON.stringify(current),/simulated-key/);
   assert.equal(await p.evaluate(async()=>(await (await import('./store.js')).loadStory('lantern')).scene.title),existing.scene.title);
   assert.deepEqual(errors,[]);
   console.log('0.3.40 native credential reference and exact Flash ID survive a simulated old opening error and upgrade. New scene and original are separate.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
