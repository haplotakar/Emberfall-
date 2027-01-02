const {webview,shot,errors}=require('./mobile.cjs'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview();
 p.setDefaultTimeout(45000);
 const click=act=>p.locator('[data-act="'+act+'"]').first().click(),select=(key,v)=>p.locator('[data-field="'+key+'"]').selectOption(v);
 const answer=async()=>{let n=0;while(await p.locator('[data-act="mk:qSkip"]').count()){if(n++>60)throw Error('Too many questions');await click('mk:qPick:0');}return n;};
 await click('worlds');await click('create');await shot(p,'Worlds');
 await click('mk:preset:fantasy');await shot(p,'Questions');await click("mk:qCustom");await p.locator('[data-field=custom]').fill('The isles above a sea of clouds');await click('mk:qNext');await click('mk:qPick:1');assert.ok(await answer()>=8);assert.ok((await p.locator('[data-field=lore]').inputValue()).includes('The isles above'));await p.locator('[data-field=title]').fill('The Shimmering Isles');await select('playStyle','hybrid');await shot(p,'Magic');
 await p.locator('#worldEvents summary').click();
 await select('interruptPace','rare');await select('hunters','signs');await p.locator('[data-field=risk_robbery]').check();await shot(p,'WorldEvents');
 await click('mk:hero');await click('mk:gender:Female');await p.locator('[data-field=name]').fill('Kaede');await select('species','Dragon');await shot(p,'Origin');assert.equal(await answer(),36);await click('mk:portraits');await p.locator('.gallerySearch input').fill('Pip');await click('mk:pick:askynia');await click('mk:useFace:askynia');await click('mk:generate');await shot(p,'Portrait');await click('mk:portraits');await click('mk:editBack');await shot(p,'Player');
 await click('mk:cast');await shot(p,'Cast');
 for (const n of ['Iris','Fynn']){await click('mk:add');await click('mk:gender:'+(n==='Iris'?'Female':'Male'));await p.locator('[data-field=name]').fill(n);if(n==='Fynn')await click('mk:doneChar');else{await click('mk:types');await shot(p,'Personality');await click('mk:choose:Kuudere');assert.equal(await answer(),4);await click('mk:doneChar');}}
 await click('mk:circle');await p.locator('.circleOptions summary').click();
 await select('circleFriends','0');await click('circle:save');
 await click('mk:sceneSetup');assert.equal(await p.locator('[data-field=playStyle]').inputValue(),'hybrid');await click('mk:stories');await shot(p,'Adventures');await click('mk:choose:quest8');assert.equal(await answer(),4);await shot(p,'Scene');await click('mk:romance');await select('romance','slow');await select('dynamic','harem');await shot(p,'Romance');
 await click('mk:arc:guest0');await shot(p,'Arcs');await click('mk:choose:Childhood friends to lovers');assert.equal(await answer(),3);await click('mk:play');
 await p.locator('#input').fill('*I transform*');await p.locator('#send').click();await shot(p,'Dragon');
 const stats=await p.locator('#side').innerText();assert.ok(stats.includes('4,900'),stats);
 await p.reload();await require('./mobile.cjs').selectLatest(p);await p.getByText('4,900',{exact:false}).first().waitFor({state:'visible'});
 const defaults=await p.evaluate(async()=>{
   const db=await import('./store.js');
   const story=await db.loadStory(await db.getPref('active'));
   const record=await db.worldCast(story);
   return {size:record.cards.length,parents:story.people.guest2.life.partnerId,sibling:story.people.guest4.castTies.guest0.kind,events:story.config.eventRules,style:story.config.playStyle,stored:!!record.revision,names:record.cards.slice(0,2).map(c=>c.name),unique:new Set(record.cards.map(c=>c.worldKey)).size};
 });
 assert.deepEqual(defaults,{size:5,parents:'guest3',sibling:'siblings',events:{pace:'rare',groups:['everyday','travel','robbery'],hunters:'signs'},style:'hybrid',stored:true,names:['Iris','Fynn'],unique:5});
 console.log('Wizard, dragon mana, starting defaults and save passed');await browser.close();assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e,errors);process.exit(1)});
