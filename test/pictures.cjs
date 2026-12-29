const {webview,shot,errors}=require('./mobile.cjs'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
  const {page:p,browser}=await webview(()=>{
    window.EmberNative={
      hasModel:()=>false,hasArt:()=>true,
      drawPortrait(prompt,steps,full){
        window.lastGeneration={prompt,steps,full};window.onDrawing?.(15,18);
        window.receivePortrait(window.testPhoto);
      },
      openGPT(prompt){window.pasted=prompt;}
    };
  });
  const pic=path.resolve(process.env.APK_ASSETS||'dist','art/ribbon-traveler.webp');
  p.setDefaultTimeout(60000);
  const click=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
  const select=(key,value)=>p.locator('[data-field="'+key+'"]').selectOption(value);
  const input=key=>p.locator('[data-field="'+key+'"]');
  const saved=()=>p.evaluate(async()=>{const store=await import('./store.js');return (await store.loadStory(await store.getPref('active'))).config.player;});
  await p.evaluate(str=>window.testPhoto=str,'data:image/webp;base64,'+fs.readFileSync(pic).toString('base64'));
  await click('player');await click('playerEdit');await input('appearance').fill('Blonde ponytail with red ribbon, blue eyes, black and red pleats.');
  await input('name').fill('Liora');await click('mk:portraits');await click('mk:pick:ribbon');await shot(p,'Gallery');
  await click('mk:viewArt');await shot(p,'Full-art');await click('mk:portraits');
  await click('mk:generate');await select('framing','full');await shot(p,'Local-art');
  await select('provider','chatgpt');await click('mk:chatgpt');assert.ok((await p.evaluate(()=>window.pasted)).includes('Liora'));
  await select('provider','gemini');assert.equal(await input('model').inputValue(),'gemini-3.1-flash-image');
  await select('provider','openai');assert.equal(await input('model').inputValue(),'gpt-image-1');
  await select('provider','local');await click('mk:paint');
  const call=await p.evaluate(()=>window.lastGeneration);
  assert.equal(call.full,true);assert.ok(call.prompt.includes('Blonde ponytail'));assert.equal(call.steps,18);
  await p.locator('#avatarPreview').waitFor();
  await p.locator('[data-crop="0"]').fill('2.18');await shot(p,'Crop');
  await click('mk:keepImage');await click('mk:savePlayer');
  await p.waitForFunction(async()=>{const store=await import('./store.js');return !!(await store.loadStory(await store.getPref('active'))).config.player.illustration;});
  const c=await saved();assert.ok(c.portrait.startsWith('data:image/webp'));assert.ok(c.illustration.length>c.portrait.length);
  await p.reload();await require('./mobile.cjs').selectLatest(p);await p.getByText('Liora',{exact:true}).first().waitFor({state:'attached'});
  await click('player');await shot(p,'Profile');await click('art:player');await p.locator('.fullart').waitFor();
  await click('player');await click('playerEdit');await click('mk:portraits');
  const picker=p.waitForEvent('filechooser');await click('mk:upload');await (await picker).setFiles(pic);
  await p.locator('#avatarPreview').waitFor();await click('mk:keepImage');await click('mk:savePlayer');
  await browser.close();assert.deepEqual(errors,[]);console.log('Portrait configuration, prompt, share callback, framing, crop, original artwork, reload and manual import passed');
})().catch(e=>{console.error(e,errors);process.exit(1)});
