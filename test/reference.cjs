// Whole browser flows against a local picture and simulated OpenRouter endpoints.
// No API key or network is required.
const {webview,shot,errors,seedLegacy}=require('./mobile.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const art=require('node:fs').readFileSync(path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp')).toString('base64');
function mock(){
 window.posts=[];window.lookups=[];window.prices=[.03,.03];window.mockStatus=200;
 window.fetch=async(url,o)=>{
   if(o.method==='GET'&&url.endsWith('/endpoints')){
     if(o.headers?.Authorization||o.credentials!=='omit')throw Error('Key leaked on read');
     const id=url.split('/models/')[1].split('/endpoints')[0];
     window.lookups.push(id);const n=window.prices.shift()??.03;
     return {ok:true,json:async()=>({id,endpoints:[{pricing:[{billable:'output_image',unit:'image',cost_usd:n}]}]})};
   }
   if(url!=='https://openrouter.ai/api/v1/images'||o.method!=='POST'||o.headers.Authorization!=='Bearer test-credential'||o.credentials!=='omit'||o.redirect!=='error'||o.body.includes('test-credential'))throw Error('Unexpected request');
   window.posts.push(JSON.parse(o.body));
   return {ok:window.mockStatus===200,status:window.mockStatus,json:async()=>({data:[{b64_json:window.image,media_type:'image/webp'}]})};
 };
}
(async()=>{
 const {page:p,browser}=await webview(mock,false);
 p.setDefaultTimeout(100000);
 const click=a=>p.locator('[data-act="'+a+'"]:visible').last().click();
 const input=a=>p.locator('[data-field="'+a+'"]');
 const count=()=>p.evaluate(()=>window.posts.length);
 const image=()=>p.evaluate(a=>{window.image=a;},art);
 const result=()=>p.locator('#panel .fullart').waitFor();
 await image();await click('settings');await click('trial:open');await shot(p,'RibbonTraveler');
 assert.equal(await count(),0);assert.equal(await input('artist').inputValue(),'krea/krea-2-medium');
 assert.match(await input('artBrief').inputValue(),/sapphire-blue eyes/);
 await click('trial:go');await p.locator('#trialRate').getByText(/0\.03 USD/).waitFor();await shot(p,'TryKrea');
 await click('trial:go');await p.getByText(/Enter your OpenRouter key first/).waitFor();
 await input('key').fill('test-credential');
 await p.evaluate(()=>{window.prices=[.05,.05];});await click('trial:go');
 await p.getByText(/Price changed/).waitFor();assert.equal(await count(),0);
 await input('artist').selectOption('krea/krea-2-medium-turbo');
 await p.evaluate(()=>{window.prices=[.015,.015]});
 await click('trial:go');await p.locator('#trialRate').getByText(/0\.015 USD/).waitFor();assert.equal(await count(),0);
 await p.evaluate(()=>{const b=document.querySelector('[data-act="trial:go"]');b.click();b.click()});
 await p.waitForFunction(()=>document.querySelector('#panel .fullart')||document.querySelector('#trialRate')&&document.querySelector('[data-act="trial:go"]')?.textContent==='Check price');
 if(!await p.locator('#panel .fullart').count())throw Error(await p.locator('#trialRate').innerText());
 await result();assert.equal(await count(),1);
 let body=await p.evaluate(()=>window.posts[0]);
 assert.deepEqual(Object.keys(body).sort(),['aspect_ratio','model','prompt','response_format']);
 assert.equal(body.model,'krea/krea-2-medium-turbo');assert.equal(body.aspect_ratio,'2:3');assert.match(body.prompt,/half-elf/);
 assert.equal(await p.evaluate(async()=>{const db=await import('./store.js');return (await db.list()).length}),0);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify([sessionStorage,localStorage])),/test-credential/);
 await click('close');
 await p.goto('https://appassets.androidplatform.net/#portrait');
 await input('artBrief').waitFor();assert.equal(await count(),1);assert.equal(new URL(p.url()).hash,'');await click('close');
 await seedLegacy(p,'mapmakerExample');await image();
 await click('player');await click('playerEdit');await click('mk:portraits');await click('mk:pick:ribbon');
 if(!await p.locator('[data-act="mk:generate"]').count())await click('mk:portraits');
 await click('mk:generate');await input('provider').selectOption('openrouter');
 await input('imageChoice').selectOption('krea/krea-2-medium');
 assert.equal(await input('useReference').isChecked(),false);
 await input('useReference').check();await input('imageChoice').selectOption('black-forest-labs/flux-3-image-klein');
 assert.equal(await input('useReference').isChecked(),false);
 await input('useReference').check();await input('useReference').scrollIntoViewIfNeeded();await shot(p,'Reference');
 await input('key').fill('test-credential');await click('mk:makeImage');
 await p.locator('#avatarPreview').waitFor();assert.equal(await count(),1);
 body=await p.evaluate(()=>window.posts[0]);assert.equal(body.model,'black-forest-labs/flux-3-image-klein');
 assert.equal(body.input_references.length,1);assert.match(body.input_references[0].image_url.url,/^data:image\/jpeg;base64,/);
 await click('mk:generate');assert.equal(await input('useReference').isChecked(),false);
 assert.doesNotMatch(await input('prompt').inputValue(),/consistent with the reference/);
 await input('key').fill('test-credential');await click('mk:makeImage');await p.locator('#avatarPreview').waitFor();
 assert.equal(await count(),2);assert.equal(await p.evaluate(()=>window.posts[1].input_references),undefined);
 await browser.close();assert.deepEqual(errors,[]);
 console.log('Direct portrait, price change, credit guard, no double charge request or story, reference opt-in, resubmit without reference and cropping passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
