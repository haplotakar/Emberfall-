const {webview,selectLatest,untilSaved,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 let last='';
 const hit=async key=>{last=key;await p.locator('[data-act="'+key+'"]:visible').last().click();};
 const field=key=>p.locator('[data-field="'+key+'"]');
 const choose=(key,label)=>field('fit_'+key).selectOption({label});
 const shape=async key=>{
   const widths=await p.evaluate(()=>Array.from(document.querySelectorAll('#panel,.pbody,.pfoot,.fitEditor,.fitCard,.fitFields,.fitField,.fitTabs,.tieStack'))
     .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>el.className));
   assert.deepEqual(widths,[]);assert.deepEqual(errors,[]);
   if(key)await shot(p,key);
 };
 const profile=async()=>{await hit('journal');await hit('characters');await hit('who:guest0');await hit('change:guest0');};
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const assets='https://appassets.androidplatform.net/**';
 const load=()=>p.evaluate(async()=>(await (await import('./store.js')).loadStory('attire-test')).config);
 p.setDefaultTimeout(12000);
 try{
   if(process.argv[2]){await p.route(assets,old);await p.reload();}
   const {city}=await import('./decision-scene.mjs');
   const s=city({preset:'arcane',target:1000,count:1,guests:['guest0']});
   s.id=s.world='attire-test';s.savedAt=Date.now();
   Object.assign(s.config.player,{name:'Ren Aoki',age:25,gender:'Male',pronouns:'He / him',portrait:'anowmarcus',appearance:'A silver scar on one wrist.'});
   Object.assign(s.config.cast.guest0,{name:'Kaede Kuroda',age:22,species:'Kitsune',gender:'Female',pronouns:'She / her',portrait:'anownia',appearance:'Freckles on her left cheek.'});
   await p.evaluate(async s=>{
     const {applyLook}=await import('./appearance.js');
     applyLook(s.config.cast.guest0,{vessel:'Human',publicTrait:'None',trait0:'Nine silver tails',eyes:'Teal',bust:'Full',outfit:'A pleated skirt and blouse'});
     await (await import('./store.js')).save(s);
   },s);
   if(process.argv[2])await p.unroute(assets,old);
   await p.reload();await selectLatest(p);
   await hit('player');await hit('playerEdit');await hit('mk:fit');
   assert.equal(await field('fit_bust').count(),0);
   await choose('shoulders','Broad shoulders');await choose('build','Athletic');
   await choose('grooming','Short boxed beard');await choose('waist','Athletic taper');
   await hit('mk:fitFill');await shape('Male');
   await hit('mk:fitTab:clothes');assert.equal(await field('fit_outfit').inputValue(),'');
   await choose('outfit','A tailored suit and tie');await choose('shoes','Oxford shoes');
   await field('fit_layer').selectOption('other');await field('own_layer').fill('An olive overcoat with silver buttons');
   await hit('mk:fitTab:shape');await hit('mk:fitTab:clothes');
   assert.match(await field('own_layer').inputValue(),/silver buttons/);
   await hit('mk:fitSave');
   await hit('mk:portraits');await hit('mk:generate');await field('framing').selectOption('full');
   const brief=await field('prompt').inputValue();
   for(const phrase of ['Broad shoulders','silver buttons','silver scar','Oxford shoes'])assert.ok(brief.includes(phrase),phrase);
   await hit('mk:portraits');await hit('mk:editBack');await hit('mk:wardrobe');await hit('closet:ideas');
   assert.equal(await p.locator('[data-act^="closet:idea:"]').count(),12);
   await shape('WardrobeIdeas');await hit('closet:idea:4');
   assert.equal(await field('occasion').inputValue(),'sleep');assert.match(await field('outfitInfo').inputValue(),/navy pajama/);
   await field('outfitName').fill('Quiet night');await hit('closet:save');await hit('closet:list');await hit('closet:back');
   await hit('mk:savePlayer');await untilSaved(p,async()=>(await (await import('./store.js')).loadStory('attire-test')).config.player.look?.waist==='Athletic taper');
   await p.reload();await selectLatest(p);await profile();await hit('mk:fit');
   assert.equal(await field('fit_shoulders').count(),0);assert.equal(await field('fit_bust').locator(':checked').innerText(),'Full');
   await choose('build','Curvy');await choose('grooming','Soft eyeliner and tinted lips');
   await field('fit_hips').selectOption('other');await field('own_hips').fill('Rounded hip line');
   await hit('mk:fitFill');await shape('Female');
   await hit('mk:fitTab:clothes');await choose('palette','Black and red');await choose('legwear','Sheer thigh-high stockings');
   await choose('shoes','Ankle boots');await hit('mk:fitFill');await shape('Clothes');
   await p.setViewportSize({width:320,height:568});await shape('ClothesShort');
   await hit('mk:fitTab:shape');await shape('FemaleShort');await hit('mk:fitSave');
   await hit('mk:fit');await choose('build','Athletic');await hit('mk:fitClose');
   await hit('mk:wardrobe');await hit('closet:ideas');await shape();await hit('closet:idea:5');
   assert.equal(await field('occasion').inputValue(),'swim');assert.match(await field('outfitInfo').inputValue(),/one-piece swimsuit/);
   await hit('closet:save');await hit('closet:list');await hit('closet:back');await hit('mk:doneChar');
   await untilSaved(p,async()=>!!(await (await import('./store.js')).loadStory('attire-test')).config.cast.guest0.outfits?.wear1);
   await p.reload();await selectLatest(p);const {player,cast}=await load(),c=cast.guest0;
   assert.equal(player.look.shoulders,'Broad shoulders');assert.match(player.appearance,/silver scar/);
   assert.equal(player.outfits.wear1.name,'Quiet night');assert.equal(player.outfits.wear1.portrait,undefined);
   assert.equal(c.look.bust,'Full');assert.equal(c.look.build,'Curvy');assert.equal(c.look.hips,'Rounded hip line');
   assert.equal(c.look.legwear,'Sheer thigh-high stockings');assert.match(c.appearance,/Freckles/);assert.match(c.appearance,/Teal eyes/);
   assert.equal(c.hidden,true);assert.equal(c.form,'Human');assert.match(c.trueLook,/Nine silver tails/);assert.doesNotMatch(c.appearance,/Nine silver tails/);
   await profile();await hit('mk:gender:Male');await hit('mk:fit');
   assert.equal(await field('fit_bust').count(),0);assert.equal(await field('fit_shoulders').count(),1);
   await hit('mk:fitTab:clothes');assert.equal(await field('fit_legwear').inputValue(),'');
   await hit('mk:fitClose');await hit('close');assert.equal((await load()).cast.guest0.gender,'Female');
   assert.deepEqual(errors,[]);
   console.log('PASS • older designs, male and female editors, custom answers, cancellation, disguised NPC, prompts and two outfits');
 }catch(e){console.error('Last action',last,(await p.locator('#panel').innerText()).slice(-380));await shot(p,'Error');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
