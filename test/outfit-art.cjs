// All network calls are replaced. No account or paid provider is used.
const {webview,shot,errors}=require('./mobile.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(()=>{
   window.sent=[];window.checked=[];window.cost=.03;
   window.fetch=async(url,o={})=>{
     if(o.method==='GET'&&url.endsWith('/endpoints')){
       if(o.headers||o.body||o.credentials!=='omit'||o.redirect!=='error')throw Error('Unsafe price request.');
       const id=url.split('/models/')[1].split('/endpoints')[0];
       window.checked.push(id);
       const supported_parameters={resolution:{values:['1K']},quality:{values:['medium']},
          aspect_ratio:{values:['2:3','9:16']},input_references:{max:1}};
       const image=(cost_usd,variant)=>({billable:'output_image',unit:'image',cost_usd,variant});
       const token=(cost_usd,billable='output_image')=>({billable,unit:'token',cost_usd});
       const pricing=id.startsWith('openai/')?[token(.00003),token(.000005,'input_text'),token(.000008,'input_image')]:
          id.startsWith('google/')?[token(.00006)]:id.startsWith('black-forest')?[image(.008,'768'),image(.009,'1k')]:
          id.startsWith('bytedance')?[image(.018)]:[image(window.cost),image(.035,'style_references')];
       return {ok:true,json:async()=>({id:window.bad?'other/model':id,endpoints:[{supported_parameters,pricing}]})};
     }
     if(url!=='https://openrouter.ai/api/v1/images'||o.method!=='POST'||o.headers.Authorization!=='Bearer dummy-ui-only')throw Error('Unexpected image request.');
     window.sent.push(JSON.parse(o.body));
     return {ok:!window.fail,status:window.fail?422:200,json:async()=>({data:[{media_type:window.media,b64_json:window.picture}]})};
   };
 },false);
 p.setDefaultTimeout(30000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const model=field('artService'),ratio=field('artRatio'),ref=field('artReference'),prompt=field('drawingPrompt');
 const price=p.locator('#drawingCost'),order=p.locator('[data-act="draw:order"]');
 const open=async()=>{await p.evaluate(()=>location.hash='wardrobe');await model.waitFor();};
 const count=()=>p.evaluate(()=>window.sent.length);
 const shotChecked=async name=>{
   await shot(p,name);
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.pbody,.pfoot,.illInputs,.drawRef')].every(x=>x.scrollWidth<=x.clientWidth+1)),name);
   assert.deepEqual(errors,[]);
 };
 const krea='krea/krea-2-medium',gpt='openai/gpt-image-2',flux='black-forest-labs/flux-3-image-klein';
 const photo=process.env.EXAMPLE_OUTFIT||path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp');
 await open();assert.equal(await model.inputValue(),krea);assert.equal(await ratio.inputValue(),'9:16');
 assert.equal(await model.locator('option').count(),6);assert.equal(await ref.inputValue(),'off');
 assert.equal(await p.evaluate(()=>window.checked.length),0);assert.equal(await count(),0);
 assert.match(await prompt.inputValue(),/head to toes.*standing upright/);assert.match(await prompt.inputValue(),/flat sandals/);
 assert.doesNotMatch(await prompt.inputValue(),/boots|reference|bodice/i);
 await shotChecked('StandingOutfit');
 await ref.selectOption('face');assert.match(await prompt.inputValue(),/Replace the original pose/);
 assert.equal(await p.locator('#drawGuide').getAttribute('src'),'./art/ribbon.webp');
 await shotChecked('OutfitFrame');
 await ref.selectOption('full');assert.equal(await p.locator('#drawGuide').getAttribute('src'),'./art/ribbon-traveler.webp');
 await hit('draw:order');assert.match(await price.innerText(),/\$0\.035/);assert.equal(await count(),0);
 await field('key').fill('dummy-ui-only');await model.selectOption(gpt);
 assert.equal(await ref.inputValue(),'off');assert.equal(await field('key').inputValue(),'dummy-ui-only');
 assert.equal(await order.innerText(),'Check price');
 await ratio.selectOption('2:3');assert.match(await prompt.inputValue(),/^A single vertical 2:3/);
 await ref.selectOption('face');await hit('draw:order');
 assert.match(await price.innerText(),/million tokens.*\$8.00 image input/);assert.equal(await count(),0);
 await prompt.fill('My own wardrobe prompt');await ratio.selectOption('9:16');
 assert.equal(await prompt.inputValue(),'My own wardrobe prompt');assert.equal(await order.innerText(),'Check price');
 await hit('draw:reset');assert.match(await prompt.inputValue(),/9:16.*head to toes/);
 await model.selectOption(flux);await hit('draw:order');assert.match(await price.innerText(),/\$0.009/);
 await p.setViewportSize({width:320,height:650});await price.scrollIntoViewIfNeeded();await shotChecked('OutfitCost');
 await p.setViewportSize({width:412,height:900});
 await hit('close');await p.reload();await open();
 assert.equal(await model.inputValue(),flux);assert.equal(await ref.inputValue(),'off');assert.equal(await field('key').inputValue(),'');
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/dummy-ui-only|sandals|Liora|wardrobe prompt/);
 await p.evaluate(({picture,media})=>{window.picture=picture;window.media=media;},
   {picture:fs.readFileSync(photo).toString('base64'),media:photo.endsWith('png')?'image/png':'image/webp'});
 await model.selectOption(krea);await field('key').fill('dummy-ui-only');
 await hit('draw:order');assert.match(await order.innerText(),/\$0.03/);
 await p.evaluate(()=>window.cost=.04);
 await hit('draw:order');assert.match(await price.innerText(),/Price changed/);assert.equal(await count(),0);
 await p.evaluate(()=>window.bad=true);await hit('draw:order');
 assert.match(await price.innerText(),/exact price match/);assert.equal(await count(),0);assert.equal(await order.innerText(),'Check price');
 await p.evaluate(()=>{window.bad=false;window.fail=true;window.cost=.03;});
 await hit('draw:order');await hit('draw:order');await p.getByText(/No automatic retry/).waitFor();
 assert.equal(await count(),1);assert.equal(await order.innerText(),'Check price');
 const failed=await p.evaluate(()=>window.sent[0]);
 assert.equal(failed.aspect_ratio,'9:16');assert.equal(failed.model,krea);assert.equal(failed.resolution,'1K');assert.match(failed.prompt,/head to toes/);
 assert.doesNotMatch(JSON.stringify(failed),/input_references|boots|dummy-ui-only/);
 await p.evaluate(()=>window.fail=false);
 await field('key').fill('dummy-ui-only');await model.selectOption(gpt);await ref.selectOption('face');
 await hit('draw:order');await hit('draw:order');await p.locator('.fullart').waitFor();
 const img=await p.evaluate(()=>window.sent[1]);assert.equal(await count(),2);
 assert.equal(img.quality,'medium');assert.equal(img.aspect_ratio,'9:16');assert.equal(img.resolution,undefined);
 assert.match(img.input_references[0].image_url.url,/^data:image\/jpeg;base64,/);assert.match(img.prompt,/Replace the original pose/);
 assert.equal(await p.locator('.fullart').evaluate(el=>getComputedStyle(el).objectFit),'contain');
 const fits=()=>p.locator('.fullart').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.pfoot').getBoundingClientRect().top+1);
 assert.ok(await fits());await shotChecked('OutfitPreview');
 await p.setViewportSize({width:320,height:650});await p.waitForTimeout(150);assert.ok(await fits());
 await p.setViewportSize({width:412,height:900});
 const photoSaved=p.waitForEvent('download');await hit('draw:download');assert.equal((await photoSaved).suggestedFilename(),'Liora-gpt-image-2.webp');
 await hit('draw:open');assert.equal(await ref.inputValue(),'off');await hit('draw:back');
 assert.equal(await p.evaluate(async()=>{const db=await import('./store.js');return (await db.list()).length;}),0);
 await hit('settings');await hit('tryOutfit');await model.waitFor();await hit('draw:back');
 assert.equal(await p.locator('[data-act="tryOutfit"]').count(),1);
 await browser.close();assert.deepEqual(errors,[]);
 console.log('Standing wardrobe trial, references, price checks, interrupted request, model preferences, importable full image and private world isolation passed.');
})().catch(e=>{console.error(e,errors);process.exit(1);});
