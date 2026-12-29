// No real API keys or requests. Simulate Android status without putting even
// a dummy token in its storage, then exercise real Web Crypto in a clean profile.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function android(){
 const marked=p=>sessionStorage['mock-'+p]==='yes';
 window.EmberNative={
   hasModel:()=>false,unload(){},
   hasApiKey:marked,saveApiKey(p,key){
     if(key!=='test-credential-'+p)return false;
     sessionStorage['mock-'+p]='yes';return true;
   },forgetApiKey(p){delete sessionStorage['mock-'+p];return true;},
   startReply(id,system,text,model,key){
     if(!model||key!==''||!marked('openrouter'))throw Error('Expected a protected credential');
     window.sent={id,system,context:JSON.parse(text),model};
   },
   readReply:()=>JSON.stringify({text:'Elara: “It was already open.”\nNarrator: Someone else enters.\nPlayer: I get up.'}),
   ackReply(){},abortReply(){},listPictures:()=>sessionStorage.jobs||'[]',
   newPicture(id,payload,key){
     const o=JSON.parse(payload);
     if(key!==''||!marked(o.provider))throw Error('Wrong image provider credential');
     window.picture={id,...o};
     sessionStorage.jobs=JSON.stringify([{id,provider:o.provider,label:o.label,state:'interrupted'}]);return '';
   }
 };
 window.fetch=async(url,opts)=>{
  if(url==='https://openrouter.ai/api/v1/images/models/krea/krea-2-medium/endpoints'&&opts.method==='GET'&&!opts.headers?.Authorization){
   return {ok:true,json:async()=>({id:'krea/krea-2-medium',endpoints:[{pricing:[{billable:'output_image',unit:'image',cost_usd:.03},{billable:'output_image',unit:'image',cost_usd:.035,variant:'style_references'}]}]})};
  }
  if(url!=='https://openrouter.ai/api/v1/images/models'||opts.method!=='GET'||opts.headers?.Authorization)throw Error('Unexpected request');
  const model=(id,outputs)=>({id,name:id,architecture:{input_modalities:['text'],output_modalities:outputs}});
  return {ok:true,json:async()=>({data:[model('example/chat',['text']),model('test/painter',['text','image']),model('example/painter:batch',['image']),model('test/sketch',['image','text'])]})};
 };
}
async function scenario(native){
 const {page:p,browser}=await webview(native?android:undefined);
 p.setDefaultTimeout(100000);
 const click=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const input=k=>p.locator('[data-field="'+k+'"]');
 const active=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const mode=()=>p.locator('#panel [data-act="ai"] small').innerText();
 const home=async()=>{await p.reload();await p.locator('#welcome .enterWorld').first().waitFor();};
 const noCredentials=async()=>{
   assert.doesNotMatch(JSON.stringify(await active()),/test-credential/);
   assert.doesNotMatch(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage])),/test-credential/);
 };
 await home();await click('settings');await click('ai');
 const starting=await p.evaluate(()=>localStorage.getItem('openrouter.model'));
 for(const [i,key] of ['aion-labs/aion-3.5-mini','thedrummer/skyfall-36b-v2','deepseek/deepseek-v4.1-flash'].entries()){
   await click('chatPreset:'+i);
   assert.equal(await input('model').inputValue(),key);
   assert.equal(await p.locator('[data-chat="'+i+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.evaluate(()=>localStorage.getItem('openrouter.model')),starting);
 }
 if(native){
   await click('chatPreset:0');
   await p.locator('[data-chat="0"]').scrollIntoViewIfNeeded();
   await shot(p,'ChatModels');
   await p.setViewportSize({width:320,height:660});
   assert.ok(await p.evaluate(()=>document.querySelector('.modelchoices').scrollWidth<=document.querySelector('.modelchoices').clientWidth+1));
   await p.setViewportSize({width:412,height:900});
 }
 await click('chooseCydonia');
 assert.equal(await input('rememberKey').isChecked(),native);
 if(!native)await input('rememberKey').check();
 await input('key').fill('test-credential-openrouter');await click('cloud');await p.locator('#panel').waitFor({state:'hidden'});
 await noCredentials();await home();await click('settings');
 assert.equal(await mode(),'thedrummer/cydonia-24b-v4.1');
 await click('ai');assert.equal(await input('key').inputValue(),'');
 await p.locator('[data-act="forgetKey:openrouter"]').scrollIntoViewIfNeeded();
 if(native)await shot(p,'Remembered');
 if(!native){
   const safe=await p.evaluate(async()=>{
     const c=await import('./credentials.js');
     const db=await new Promise(resolve=>{const req=indexedDB.open('emberfall-credentials');req.onsuccess=()=>resolve(req.result);});
     const stored=await new Promise(resolve=>{const req=db.transaction('providers').objectStore('providers').get('openrouter');req.onsuccess=()=>resolve(req.result);});
     db.close();
     return [stored.secret.extractable,stored.bytes instanceof ArrayBuffer,(await c.savedCredential('openrouter'))==='test-credential-openrouter'];
   });
   assert.deepEqual(safe,[false,true,true]);
 }else{
   await click('close');await selectLatest(p);
   await p.locator('#input').fill('*I look around.* (I hope she didn’t hear that) Elara, was that window open?');
   await p.locator('#send').click();
   await p.waitForFunction(()=>!!window.sent&&!document.querySelector('#app.busy'));
   const packet=await p.evaluate(()=>window.sent);assert.equal(packet.model,'thedrummer/cydonia-24b-v4.1');
   assert.equal(packet.context.characterCard.name,'Elara');assert.ok(packet.context.characterCard.personality);
   assert.ok(packet.context.visibleOutcomes.length);assert.doesNotMatch(JSON.stringify(packet),/I hope she didn’t hear that/);
   assert.equal(await p.locator('#story .npc .prose').last().innerText(),'It was already open.');
   assert.ok(await p.locator('#story .narrator').count()>1);
   assert.doesNotMatch(await p.locator('#story').innerText(),/Someone else enters|I get up/);
   await shot(p,'Roles');await noCredentials();
   const portraits=async()=>{
     await click('player');await click('playerEdit');await click('mk:portraits');await click('mk:generate');
   };
   await portraits();await input('provider').selectOption('openrouter');
   assert.equal(await input('model').inputValue(),'google/gemini-3.1-flash-image');
   await input('imageChoice').selectOption('openai/gpt-5.4-image-2');
   assert.equal(await input('model').inputValue(),'openai/gpt-5.4-image-2');
   await input('imageChoice').selectOption('krea/krea-2-medium-turbo');
   assert.equal(await input('model').inputValue(),'krea/krea-2-medium-turbo');
   await input('imageChoice').selectOption('krea/krea-2-medium');await click('mk:imagePrice');
   await p.locator('#imagePrice').getByText(/0\.03 per image/).waitFor();
   assert.match(await p.locator('#imagePrice').innerText(),/style references/);
   await input('imageChoice').scrollIntoViewIfNeeded();await shot(p,'Krea');
   await input('imageChoice').selectOption('black-forest-labs/flux-3-image-klein');await input('imageChoice').scrollIntoViewIfNeeded();await shot(p,'RouterArt');
   await click('mk:imageModels');await p.locator('#imageStatus').getByText(/2 image models available/).waitFor();
   assert.equal(await input('model').inputValue(),'black-forest-labs/flux-3-image-klein');
   await input('imageChoice').selectOption('test/painter');await click('mk:makeImage');await p.locator('#renderJobs').waitFor();
   const image=await p.evaluate(()=>window.picture);assert.equal(image.model,'test/painter');assert.equal(image.provider,'openrouter');assert.ok(image.prompt);assert.equal(image.key,undefined);
   await click('studio:back');await click('close');
   await portraits();await input('provider').selectOption('gemini');await input('key').fill('test-credential-gemini');
   await click('mk:makeImage');await p.locator('#renderJobs').waitFor();
   assert.equal(await p.evaluate(()=>window.picture.provider),'gemini');
   await click('studio:back');await click('close');
   await portraits();await input('provider').selectOption('gemini');
   await click('mk:forgetKey');await p.locator('[data-act="mk:forgetKey"]').waitFor({state:'hidden'});
   assert.equal(await p.evaluate(()=>window.EmberNative.hasApiKey('gemini')),false);await click('close');
   await click('settings');assert.equal(await mode(),'thedrummer/cydonia-24b-v4.1');await click('ai');
 }
 await click('builtin');await home();await click('settings');
 assert.equal(await mode(),'Built-in responses');await click('ai');await click('cloud');
 await p.locator('#panel').waitFor({state:'hidden'});await home();await click('settings');assert.equal(await mode(),'thedrummer/cydonia-24b-v4.1');
 await click('clearKey:openrouter');await p.locator('[data-act="clearKey:openrouter"]').waitFor({state:'hidden'});
 await noCredentials();await home();await click('settings');assert.equal(await mode(),'Built-in responses');await click('ai');
 assert.equal(await input('key').inputValue(),'');assert.equal(await p.locator('[data-act="forgetKey:openrouter"]').count(),0);
 await input('rememberKey').uncheck();await input('key').fill('test-credential-openrouter');await click('cloud');await p.locator('#panel').waitFor({state:'hidden'});
 await home();await click('settings');assert.equal(await mode(),'Built-in responses');await noCredentials();
 await browser.close();assert.deepEqual(errors,[]);
 console.log(native?'Simulated Android credential bridge, separate roles, private thoughts, image catalog, provider isolation, restart, forget and session-only behavior passed.':'Browser Web Crypto save and retrieval, non-exportable key, forget, restart and session-only behavior passed.');
}
(async()=>{await scenario(true);await scenario(false);})().catch(e=>{console.error(e,errors);process.exit(1);});
