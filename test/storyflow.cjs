// Pixel-sized UI, deterministic local stand-in for the model transport.
// Acknowledgement, retries and all simulation rules use the actual app.
const {webview,shot,errors,selectLatest}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function android(){
 localStorage.setItem('openrouter.model','example/dialogue');
 localStorage.setItem('dialogue.backend','openrouter');
 const log=(key,entry)=>{sessionStorage[key]=JSON.stringify([...JSON.parse(sessionStorage[key]||'[]'),entry]);};
 const start=(id,sys,context,model,key)=>{
   if(key||model!=='example/dialogue')throw Error('Unexpected model or credential.');
   log('requests',{id,sys,body:JSON.parse(context)});
   return '';
 };
 window.EmberNative={
   hasApiKey:p=>p==='openrouter',hasModel:()=>false,
   saveApiKey:()=>false,forgetApiKey:()=>false,startReply:start,startCharacterReply:start,
   readReply:id=>sessionStorage[id]||'pending',
   ackReply:id=>{log('ack',id);sessionStorage.removeItem(id);},
   abortReply:id=>sessionStorage.removeItem(id)
 };
}
(async()=>{
 const {page:p,browser}=await webview(android,false);p.setDefaultTimeout(60000);
 const el=k=>p.locator('[data-act="'+k+'"]:visible').last(),hit=k=>el(k).click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const submit=async text=>{await p.locator('#input').fill(text);await p.locator('#send').click();};
 const save=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const panel=()=>p.locator('#panel').innerText();
 const jobs=()=>p.evaluate(()=>JSON.parse(sessionStorage.requests||'[]'));
 const wait=n=>p.waitForFunction(n=>JSON.parse(sessionStorage.requests||'[]').length===n,n);
 const reply=async(n,text,problem='')=>{
    await wait(n);await p.evaluate(([n,text,error])=>{
      const job=JSON.parse(sessionStorage.requests)[n-1];
      sessionStorage[job.id]=JSON.stringify({model:'example/dialogue',text,error,id:'gen-'+n+'-test',usage:{total_tokens:812}});
    },[n,text,problem]);
    await p.waitForFunction(n=>JSON.parse(sessionStorage.ack||'[]').length>=n&&!document.querySelector('#app.busy'),n);
 };
 const fit=()=>p.evaluate(()=>{
    const bad=[];
    for(const el of document.querySelectorAll('#modes,.pbody,.pfoot,.message,.agendaCard,.castEntry,.byline,.inputline,.smsMeta,#location')){
      if(!el.clientWidth)continue;
      if(el.scrollWidth>el.clientWidth+2)bad.push(el.className+' scroll '+el.clientWidth+' / '+el.scrollWidth);
    }
    return bad;
 });
 const snap=async name=>{await shot(p,name);assert.deepEqual(await fit(),[],name);console.log(name);};
 await p.evaluate(async()=>{
    const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
    const {sceneDefaults,buildScene}=await import('./scenes.js'),{memory}=await import('./world.js'),db=await import('./store.js');
    const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet'}));
    cfg.title='Tokyo';cfg.player.name='Ren';cfg.encounters='off';cfg.player.portrait='anowmarcus';
    cfg.cast.guest0={...extraPerson(0),sharedNumber:true,name:'Kaede Ito',age:22,role:'Ceramics student',relation:'friend',base:'work',personality:'Wry and observant. Makes things to show she cares.',mainCharacter:true,gender:'Female',dere:'Tsundere',style:'Wry',portrait:'anownia'};
    cfg.cast.guest1={...extraPerson(1),sharedNumber:true,name:'Mio Aoki',role:'Illustrator',relation:'friend',base:'market',portrait:'anowelara',generated:true};
    const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'A second firing',guests:['guest0'],time:'11:20',place:'work',opening:'The ceramics club is preparing for its first exhibition. Kaede is waiting by the campus gates, a paper bag tucked under one arm.'},null,true);
    memory(s,'guest0','We painted a blue cup at the studio.','important');
    s.id='continuity';s.world='tokyo';s.savedAt=Date.now();await db.save(s);
 });
 await p.reload();await selectLatest(p);
 assert.equal(await el('ai').innerText(),'OpenRouter');
 await submit('*I take the chipped cup out of the bag.* Worth fixing? (Keep the note hidden.)');await wait(1);
 assert.equal((await jobs())[0].body.event,'*I take the chipped cup out of the bag.* Worth fixing?');
 assert.doesNotMatch(JSON.stringify(await jobs()),/note hidden|suggestedReply/);
 await snap('Sending');
 await p.reload();await selectLatest(p);
 await reply(1,'“Give it here.” *Kaede turns the cup over, her thumb tracing the crack.* “The handle held. I’d keep it.”');
 assert.equal((await jobs()).length,1);
 assert.deepEqual(await p.locator('.performance').last().locator('.byline b').allTextContents(),['Kaede Ito','Narrator','Kaede Ito']);
 assert.doesNotMatch(await p.locator('#suggestions').innerText(),/Get to know|Share a joke/);
 assert.equal(await el('road:together:guest0').count(),1);
 await snap('StoryBeats');
 await p.locator('.performance').last().locator('.viaModel').first().click();
 assert.match(await panel(),/example\/dialogue/);assert.match(await panel(),/gen-1-test/);assert.match(await panel(),/812/);
 await snap('ReplySource');await hit('close');
 await submit('Could we meet at the garden at three?');await wait(2);
 const prior=(await jobs())[1].body;
 assert.ok(prior.conversation.some(x=>x.role==='assistant'&&x.content.includes('thumb tracing')));
 assert.equal(prior.plansWithPlayer.tentative.proposedBy,'player');
 const notYet=await save();assert.equal(notYet.people.guest0.arrangements,undefined);
 await reply(2,'“Yes, I’ll be there at three. Bring the cup.”');
 await p.locator('.planChip').last().click();await snap('Plans');
 assert.match(await panel(),/3:00 PM/);assert.match(await panel(),/Garden/);
 await hit('planEdit:guest0:900');await field('planTitle').fill('Repair the cup');await field('planTime').fill('15:10');await snap('EditPlan');
 await hit('savePlan:guest0:900');await el('planEdit:guest0:910').waitFor();assert.match(await panel(),/3:10 PM/);
 await hit('close');await hit('actions');await hit('characters');await snap('Characters');
 await p.locator('#findCharacter').fill('Mio');assert.equal(await el('change:guest0').count(),0);assert.equal(await el('change:guest1').count(),1);
 await p.locator('#findCharacter').fill('');await hit('change:guest0');
 await field('name').fill('Kaede Mori');await p.locator('#voiceDesign summary').click();
 await field('textStyle').fill('Writes in short lowercase bursts.');await field('callStyle').fill('Warm, with long pauses before she answers.');await field('mannerisms').fill('Turns a silver ring when thinking.');
 await p.locator('#voiceDesign summary').scrollIntoViewIfNeeded();await snap('VoiceEditor');
 await hit('mk:doneChar');await p.waitForFunction(()=>!document.querySelector('#panel').open);
 const edited=await save();
 assert.equal(edited.config.cast.guest0.name,'Kaede Mori');assert.equal(edited.people.guest0.trust,notYet.people.guest0.trust);
 assert.ok(edited.people.guest0.memories.some(m=>m.text.includes('Kaede Mori:')&&m.text.includes('handle held')));
 assert.equal(edited.people.guest0.arrangements[0].time,910);
 await hit('rooms');await snap('CampusRooms');
 await hit('walkRoom:library');await p.waitForFunction(()=>document.querySelector('.roomLink').textContent==='Library');
 const library=await save();assert.equal(library.room,'library');assert.equal(library.last,null);
 await submit('Kaede, are you here?');await p.getByText(/Kaede Mori isn’t here/).waitFor();
 assert.equal((await jobs()).length,2);
 await hit('rooms');await hit('newRoom');await field('newArea').fill('Pottery studio');await hit('saveRoom');
 await p.waitForFunction(()=>document.querySelector('.roomLink').textContent==='Pottery studio');
 await hit('phone');await hit('sms:guest0');await p.locator('#smsInput').fill('Can I bring the saucer too?');await hit('attachText:guest0');await p.locator('#send').click();
 await wait(3);const sms=(await jobs())[2].body;
 assert.match(sms.voice,/lowercase/);assert.doesNotMatch(sms.voice,/silver ring|long pauses/);
 assert.equal(sms.kind,'text');assert.equal(sms.plansWithPlayer.agreements[0].agreedFor,'Day 1 · 3:10 PM');
 await reply(3,'*She grins.* sure, bring both');
 await hit('phone');await hit('sms:guest0');await snap('TextSource');
 assert.match(await panel(),/sure, bring both/);assert.doesNotMatch(await panel(),/grins/);
 await hit('smsReceipt:2');assert.match(await panel(),/gen-3-test/);
 assert.match(await panel(),/Meeting records sent\s+1/);await snap('TextReceipt');await hit('close');
 await hit('phone');await hit('dial:guest0');await submit('What time did we say?');await wait(4);
 const call=(await jobs())[3].body;assert.match(call.voice,/long pauses/);assert.equal(call.kind,'call');
 assert.ok(call.conversation.some(x=>x.content.includes('bring both')));
 await reply(4,'','No cloud reply. Check your connection.');
 await snap('RetryMessage');const failed=await save();assert.equal(failed.log.at(-1).delivery,'failed');
 assert.doesNotMatch(await p.locator('#story').innerText(),/It’s you|about to call|How can I help/);
 await hit('regenerate');await reply(5,'We said three ten. I’ll be at the garden gate.');
 const retried=await save();assert.equal(retried.time,failed.time);assert.equal(retried.turn,failed.turn);
 assert.equal(retried.log.at(-1).source.id,'gen-5-test');assert.match(retried.log.at(-1).text,/garden gate/);
 await hit('hangup');await hit('journal');await hit('plans');await hit('planCancel:guest0:910');await hit('dropPlan:guest0:910');
 await p.getByText('Cancelled',{exact:true}).waitFor();await hit('close');
 await p.reload();await selectLatest(p);assert.equal((await save()).room,'area1');assert.equal((await save()).people.guest0.arrangements[0].status,'cancelled');
 for(const width of [320,355,375,393,412,440]){
    await p.setViewportSize({width,height:760});
    assert.deepEqual(await fit(),[],'Scene width '+width);
    await hit('actions');await hit('characters');assert.deepEqual(await fit(),[],'Characters width '+width);await hit('close');
    await hit('journal');await hit('plans');await hit('planEdit');assert.deepEqual(await fit(),[],'Plan width '+width);
    await hit('close');
 }
 assert.equal((await jobs()).length,5);
 await p.setViewportSize({width:412,height:900});
 await hit('phone');await hit('dial:guest0');await hit('actions');
 const lastInput='Never sent this line';
 await hit('lead:guest0:call');await wait(6);
 assert.equal((await jobs())[5].body.initiative,true);
 await reply(6,'The kiln beeped. I think it’s ready.');
 await hit('hangup');await hit('actions');await hit('characters');
 await hit('who:guest0');await hit('lead:guest0:text');await wait(7);
 await reply(7,'wait\nthere’s a second cup!');
 const led=await save();
 assert.equal(led.phone.book.at(-1).text,'wait\nthere’s a second cup!');
 assert.ok(led.phone.book.at(-1).unread);
 await hit('rooms');await hit('walkRoom:main');
 await p.locator('#input').fill(lastInput);
 await hit('lead:guest0');await wait(8);
 assert.equal((await jobs())[7].body.event,'');
 assert.doesNotMatch(JSON.stringify((await jobs())[7]),/Never sent/);
 await reply(8,'*Kaede carefully unfolds the paper bag.*');
 assert.equal(await p.locator('#input').inputValue(),lastInput);
 assert.equal(await p.locator('.performance').last().locator('article.narrator').count(),1);
 await hit('mode:think');await p.locator('#input').fill('Private thought and unfinished (note.');
 await hit('who:guest0');await hit('whisper:guest0');
 const kept=await p.locator('#input').inputValue();
 assert.match(kept,/^\*whisper\* .*Private thought/);
 await submit(kept+'Could you hold this?');await wait(9);
 assert.doesNotMatch(JSON.stringify((await jobs())[8]),/Private thought|unfinished/);
 assert.equal((await jobs())[8].body.kind,'whisper');
 await reply(9,'“Sure.”');
 assert.deepEqual(errors,[]);await browser.close();
 console.log('Model turns, background restore, narrator, plans, cast editing, rooms, phone continuity and retry passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
