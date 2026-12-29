const {webview,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const {page:p,browser}=await webview(()=>{
    window.oldBytes=2132651163;window.clears=0;
    const jobs=[{id:'oldArt',provider:'local',state:'ready',label:'Existing outfit',created:2},
      {id:'partial',provider:'local',state:'interrupted',label:'Interrupted drawing',created:1}];
    window.EmberNative={
      hasModel:()=>true,modelName:()=>'My GGUF',oldImageBytes:()=>window.oldBytes,
      clearOldImageDownload(){window.clears++;window.oldBytes=0;return true;},
      listPictures:()=>JSON.stringify(jobs),studioRequested:()=>false,readPicture:()=>window.oldPicture,
      hasApiKey:p=>p==='openrouter',saveApiKey:()=>false,forgetApiKey:()=>false,
      newPicture:(id,json,key)=>{window.newJob={...JSON.parse(json),keyPassed:!!key};return '';},
      exportPicture:id=>window.exported=id
    };
    window.fetch=async(url,options)=>{
      if(options.method!=='GET'||options.headers||options.body||!url.endsWith('/openai/gpt-image-2/endpoints'))throw Error('Unexpected network');
      const charge=(cost_usd,billable)=>({billable,unit:'token',cost_usd});
      return {ok:true,json:async()=>({id:'openai/gpt-image-2',endpoints:[{
        supported_parameters:{quality:{values:['medium']},aspect_ratio:{values:['9:16']},input_references:{max:1}},
        pricing:[charge(.00003,'output_image'),charge(.000008,'input_image'),charge(.000005,'input_text')]
      }]})};
    };
 },false);
 p.setDefaultTimeout(30000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const file=path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp');
 await p.evaluate(data=>window.oldPicture='data:image/webp;base64,'+data,fs.readFileSync(file).toString('base64'));
 await hit('settings');await hit('oldDownload');await hit('settings');
 assert.equal(await p.evaluate(()=>window.clears),0);
 await hit('oldDownload');await hit('clearDownload');
 assert.equal(await p.evaluate(()=>window.clears),1);assert.equal(await p.locator('[data-act="oldDownload"]').count(),0);
 await hit('ai');assert.match(await p.locator('.pbody').innerText(),/My GGUF/);await hit('close');
 await hit('studio');assert.equal(await p.locator('[data-act^="studio:restart"]').count(),0);
 await hit('studio:open:oldArt');await p.locator('.fullart').waitFor();await hit('studio:save:oldArt');
 assert.equal(await p.evaluate(()=>window.exported),'oldArt');await hit('close');
 await hit('settings');await hit('tryOutfit');await field('artService').selectOption('openai/gpt-image-2');
 await field('artReference').selectOption('face');await hit('draw:order');
 assert.equal(await p.evaluate(()=>window.newJob),undefined);
 await p.locator('#drawingCost').scrollIntoViewIfNeeded();await shot(p,'OutfitRate');await hit('draw:order');
 await p.locator('#renderJobs').waitFor();const job=await p.evaluate(()=>window.newJob);
 assert.equal(job.wardrobe,true);assert.equal(job.full,true);assert.equal(job.landscape,false);assert.equal(job.aspectRatio,'9:16');
 assert.equal(job.model,'openai/gpt-image-2');assert.equal(job.provider,'openrouter');
 assert.match(job.reference,/^data:image\/jpeg;base64,/);assert.equal(job.keyPassed,false);assert.equal(job.key,undefined);
 assert.match(job.prompt,/head to toes/);assert.doesNotMatch(job.prompt,/boots/);
 assert.deepEqual(errors,[]);await browser.close();
 console.log('Opt-in download cleanup, preserved chat, old studio artwork, disabled legacy retry and a new OpenRouter job with a saved native key passed.');
})().catch(e=>{console.error(e,errors);process.exit(1);});
