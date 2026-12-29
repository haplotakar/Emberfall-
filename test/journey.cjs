// Browser requests stay on the synthetic WebView origin. The tiny controlled
// fixture below stands in for an image provider. No key or paid image needed.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false);p.setDefaultTimeout(80000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click(),input=k=>p.locator('[data-field="'+k+'"]');
 const snap=async name=>{await shot(p,name);assert.deepEqual(errors,[]);
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.pbody,.ticket,#story')].every(e=>e.scrollWidth<=e.clientWidth+1)),name+' overflows');
 };
 const send=async t=>{await p.locator('#input').fill(t);await p.locator('#send').click();};
 const saved=()=>p.evaluate(async()=>{const db=await import('./store.js');return await db.loadStory(await db.getPref('active'));});
 const resume=async()=>{await p.reload();await selectLatest(p);};
 await p.evaluate(async()=>{
   const {extraPerson,blankConfig}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
   const {sceneDefaults,buildScene}=await import('./scenes.js');
   const cfg=generateWorld(blankConfig('fantasy'),fillWorld('fantasy',{land:'Floating islands',transport:'On foot',season:'Spring'}));
   cfg.title='Aster Reach';cfg.player.name='Aren';cfg.encounters='off';cfg.magic=true;cfg.laws.cost='mana';
   Object.assign(cfg.player,{species:'Dragon',hidden:true,form:'Human',awareness:'unaware',knows:'Nobody',mana:5000,maxMana:5000,
     roots:{token:'A cracked fragment of shell',memory:'A lullaby in a forgotten language',guardians:'A human family',beginnings:'Abandoned and raised by humans',truth:'They never knew',clue:'An impossible reflection'}});
   cfg.cast.guest0={...extraPerson(0),name:'Liora',portrait:'ribbon',role:'Traveling cartographer',relation:'friend'};
   const scene=buildScene(cfg,{...sceneDefaults(cfg),time:'10:10',guests:['guest0'],place:'tavern'});
   const db=await import('./store.js');scene.savedAt=Date.now();await db.save(scene);
 });
 await resume();
 await send('Liora, let’s ride horses to Silverleaf Observatory. (The secret of Red Moon Garden.)');
 await input('travelMethod').waitFor();
 assert.equal(await input('travelMethod').inputValue(),'On horseback');
 assert.doesNotMatch(await input('travelMethod').innerText(),/Dragon flight/);
 await snap('TravelInvite');
 await hit('road:no');assert.equal((await saved()).place,'tavern');
 await hit('player');await snap('Unaware');await hit('nature:player');await p.getByText(/a reason to look closer/).waitFor();
 await hit('player');await hit('nature:player');await p.getByText(/recognize your true nature/).waitFor();
 await snap('TrueNature');
 await send('Will you come with me to Silverleaf Observatory?');
 await input('travelMethod').selectOption('Dragon flight');
 await p.locator('#travelCost').getByText(/learn you’re a dragon/).waitFor();
 await snap('DragonFlight');assert.ok(await p.locator('[data-act="road:yes"]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'Yes fully visible');await p.setViewportSize({width:320,height:650});await snap('TravelNarrow');await p.setViewportSize({width:412,height:900});
 await hit('road:yes');await p.locator('[data-act="road:finish"]').waitFor();await snap('InFlight');
 let s=await saved();assert.equal(s.trip.mode,'Dragon flight');assert.equal(s.mana,4900);
 assert.deepEqual(Object.keys(s.config.locations).filter(k=>k.startsWith('site')),['site1']);
 assert.ok(!JSON.stringify(s.config).includes('Red Moon Garden'));
 await resume();
 assert.ok((await saved()).trip);
 await send('I can see a tower at Emerald Coast Village. (Nothing to worry about.)');
 if(await p.locator('[data-act="road:finish"]').count())await hit('road:finish');
 await p.locator('#location h1').getByText('Silverleaf Observatory').waitFor();await snap('Together');
 s=await saved();assert.equal(s.place,'site1');assert.equal(s.people.guest0.visit.place,s.place);assert.ok(!s.trip);
 await hit('travel');await hit('places');await snap('Scenery');
 await hit('sites:roll');assert.ok((await input('placeLabel').inputValue()).length);await input('placeLabel').fill('Jade Falls');
 await input('placeKind').selectOption('park');await input('placeDetail').fill('A bright stream spills into a pool between two stone lanterns.');
 await snap('NewPlace');await hit('sites:save');await hit('draw:open');await snap('LandscapeBrief');
 const brief=await input('drawingPrompt').inputValue();
 assert.match(brief,/Jade Falls/);assert.match(brief,/stone lanterns/);assert.doesNotMatch(brief,/Liora|Dragon|lullaby|Red Moon Garden/);
 const fake=path.resolve(process.env.APK_ASSETS||'dist','art/realmpark.webp');
 const body=fs.readFileSync(fake).toString('base64');
 let prices=0,requests=0;
 await p.route('https://openrouter.ai/**',route=>{
   const req=route.request();
   if(req.method()==='GET'){
     prices++;assert.ok(!req.headers().authorization);
     return route.fulfill({json:{id:'krea/krea-2-medium',endpoints:[{supported_parameters:{aspect_ratio:{values:['16:9']},resolution:{values:['1K']}},pricing:[{cost_usd:0.03,billable:'output_image',unit:'image'}]}]}});
   }
   requests++;assert.equal(JSON.parse(req.postData()).aspect_ratio,'16:9');
   return route.fulfill({json:{data:[{media_type:'image/webp',b64_json:body}]}});
 });
 assert.equal(requests,0);await input('key').fill('dummy-local-ui-test');
 await hit('draw:order');await p.locator('[data-act="draw:order"]').getByText(/Generate one/).waitFor();
 assert.equal(prices,1);assert.equal(requests,0);
 await hit('draw:order');await p.locator('[data-act="draw:apply"]').waitFor();assert.equal(prices,2);assert.equal(requests,1);
 await hit('draw:apply');await snap('SavedScenery');
 await hit('go:site2');await p.locator('#location h1').getByText('Jade Falls').waitFor();
 await resume();assert.ok((await p.locator('#hero').getAttribute('style')).includes('data:image/webp'));
 s=await saved();assert.ok(!JSON.stringify(s).includes('dummy-local-ui-test'));
 assert.equal(s.place,'site2');assert.equal(requests,1);
 const checkpoints=await p.evaluate(async()=>{
   const db=await import('./store.js'),id=await db.getPref('active');
   const raw=await db.getPref('auto:'+id),restored=await db.checkpoints(id);
   return [raw.every(p=>!p.config.placeImages),restored.some(p=>p.config.placeImages?.site2)];
 });
 assert.deepEqual(checkpoints,[true,true]);assert.deepEqual(errors,[]);
 await browser.close();console.log('Invitation, decline, discovery, private flight, in-transit reload, companion arrival, map, mock art pricing, persistence and rewinds passed.');
})().catch(e=>{console.error(e,errors);process.exit(1);});
