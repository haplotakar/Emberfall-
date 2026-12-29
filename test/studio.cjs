const {webview,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const {page:p,browser}=await webview(()=>{
   const dummyCore=()=>JSON.parse(sessionStorage.render||'[]');
   window.EmberNative={
     hasModel:()=>false,studioRequested:()=>false,notifications:()=>{},
     listPictures:()=>JSON.stringify(dummyCore()),
     newPicture(id,data,key){
       const o=JSON.parse(data);
       sessionStorage.render=JSON.stringify([{id,label:o.label,state:'working',progress:3,steps:o.steps,provider:o.provider}]);
       window.sentPrompt=o.prompt;return '';
     },
     readPicture:()=>window.picture,
     startReply:(id,sys,event,model,key)=>{window.sent={id,sys,event,model,hasKey:key==='FAKE_CREDENTIAL'};},
     readReply:()=>JSON.stringify({text:'“I remember that map.”'}),ackReply(){},abortReply(){}
   };
   window.fetch=async(url,opts)=>{
     if(url!=='https://openrouter.ai/api/v1/models'||opts.method!=='GET'||opts.headers?.Authorization)throw Error('Unexpected request');
     return {ok:true,json:async()=>({data:[{id:'thedrummer/cydonia-24b-v4.1',name:'TheDrummer: Cydonia 24B V4.1',pricing:{prompt:'0.0000003',completion:'0.0000005'}}]})};
   };
 });
 p.setDefaultTimeout(90000);
 const click=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const snapshot=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 await click('ai');await field('model').fill('thedrummer/cydonia-24b-v4.3-absolute-heresy');await click('models');
 await p.locator('#modelHits button').first().waitFor();assert.match(await p.locator('#modelList').innerText(),/isn’t listed/);
 await shot(p,'OpenRouter');await click('routerModel:0');assert.equal(await field('model').inputValue(),'thedrummer/cydonia-24b-v4.1');
 await field('key').fill('FAKE_CREDENTIAL');await click('cloud');
 await p.locator('#input').fill('*I wave at Elara.* (private37) Good morning!');await p.locator('#send').click();
 await p.waitForFunction(()=>!!window.sent&&!document.querySelector('#app.busy'));
 const sent=await p.evaluate(()=>window.sent);
 assert.equal(sent.model,'thedrummer/cydonia-24b-v4.1');assert.ok(sent.hasKey);assert.doesNotMatch(sent.event,/private37/);
 assert.doesNotMatch(JSON.stringify(await snapshot()),/FAKE_CREDENTIAL/);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/FAKE_CREDENTIAL/);
 await click('player');await click('playerEdit');await click('mk:portraits');await click('mk:generate');assert.equal(await field('provider').inputValue(),'openrouter');
 await field('key').fill('FAKE_CREDENTIAL');await click('mk:makeImage');
 await p.locator('#renderJobs progress').waitFor();await shot(p,'StudioProgress');await click('studio:back');await click('close');
 await p.evaluate(()=>{const [j]=JSON.parse(sessionStorage.render);j.state='ready';sessionStorage.render=JSON.stringify([j]);});
 await p.reload();await p.locator('#studioBadge').waitFor();
 const pic=path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp');
 await p.evaluate(str=>window.picture=str,'data:image/webp;base64,'+fs.readFileSync(pic).toString('base64'));
 await click('studio');await shot(p,'StudioReady');
 await p.locator('[data-act^="studio:open:"]').first().click();await p.locator('img.fullart').first().waitFor();
 await click('studio:list');await click('studio:back');await require('./mobile.cjs').selectLatest(p);
 await click('player');await click('playerEdit');await click('mk:portraits');await click('mk:studio');
 await p.locator('[data-act^="studio:open:"]').first().click();await p.locator('#avatarPreview').waitFor();await click('mk:keepImage');await click('mk:savePlayer');
 await p.waitForFunction(async()=>{const d=await import('./store.js');return !!(await d.loadStory(await d.getPref('active'))).config.player.illustration;});
 const s=await snapshot();assert.match(s.config.player.portrait,/^data:image/);
 await browser.close();assert.deepEqual(errors,[]);console.log('OpenRouter model selection, simulated native reply and private render studio resume, reload and crop passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
