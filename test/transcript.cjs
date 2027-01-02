const {webview,selectLatest,shot,errors}=require('./mobile.cjs');
const {controls,bridge}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(70000);
 const {jobs,hit,state,submit,wait,finish,settled}=controls(p);
 const {city,saved}=await import('./decision-scene.mjs');
 const {markPhone}=await import('../dist/phone.js');
 const s=city({guests:['guest0'],target:1000,seed:914});
 const latest=()=>p.locator('#reading [data-history="latest"]').click();
 const find=async()=>{await hit('actions');await hit('findScene');};
 const query=p.locator('#sceneQuery'),who=p.locator('#sceneSpeaker'),results=p.locator('#historyMatches');
 const matches=results.locator('.historyHit'),story=p.locator('#story');
 const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
 const rowCount=()=>story.locator('[data-log]').count();
 const mark=()=>p.evaluate(async()=>{
   const {readingMark}=await import('./keyboard.js');
   const mark=readingMark(document.querySelector('#story'));
   return mark&&{index:mark.index,text:mark.el.textContent,offset:Math.round(mark.offset)};
 });
 const same=async previous=>{
   await settle();
   const after=await mark();
   assert.equal(after?.text,previous.text);
   assert.ok(Math.abs(after.offset-previous.offset)<=2,JSON.stringify({previous,after}));
 };
 const check=async name=>{
   await settle();
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.pbody,.historyFields,.historyHit,#story,#reading,.historyPaging')]
     .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
   assert.deepEqual(bad,[]);
   const size=await p.evaluate(()=>[...document.querySelectorAll('.historyHit,[data-history]')].filter(el=>el.offsetWidth&&el.getBoundingClientRect().height<44).map(e=>e.dataset.history));
   assert.deepEqual(size,[]);
   if(name)await shot(p,name);
 };
 const log=Array.from({length:450},(_,i)=>({
   who:i%2?'guest0':'you',time:s.time-450+i,literal:true,
   text:(i%2?'“I’ll keep the kiln warm. Look for table '+i+'.”':'The number on the door is '+i+'.')
 }));
 log[0].text='On the first morning, the key was missing.';
 log[4]={who:'thought',time:215,text:'hidden721'};
 log[17]={who:'guest0',time:227,source:{backend:'openrouter',model:'example/creative',id:'gen-beginnings'},
   text:'“Sunday?” Kaede balances a cup on one finger. “The rain check is yours.”',
   beats:[{kind:'speech',text:'Sunday?'},{kind:'action',text:'Kaede balances a cup on one finger.'},{kind:'speech',text:'The rain check is yours.'}]};
 log[31]={who:'you',time:241,segments:[{kind:'think',text:'hidden722'},{kind:'say',text:'Paper cranes.'}],text:'Paper cranes.'};
 log[50]={who:'guest1',time:260,literal:true,text:'Please keep <img src=x onerror=alert(1)> as words.'};
 log[51]={who:'guest0',time:261,literal:true,text:'Don’t forget the thermos.',channel:'call',peer:'guest0'};
 log[55]=markPhone(s,{who:'you',time:265,literal:true,text:'hidden723'},'guest0','text');
 s.log=log;s.id='scroll';s.world='pottery';s.scene.title='First firing';
 try{
   await p.evaluate(async s=>{
     const db=await import('./store.js');
     const other=structuredClone(s);
     other.id='tea';other.scene.title='Tea break';other.log=[{who:'you',literal:true,text:'hidden724',time:other.time}];
     await db.save(other);await db.save(s);
   },saved(s));
   await p.reload();await selectLatest(p);
   assert.equal((await state()).id,s.id);
   assert.equal((await state()).log.length,450);assert.equal(await rowCount(),40);
   assert.ok(await story.locator('*').count()<700);
   assert.equal(await story.locator('[data-log]').first().getAttribute('data-log'),'410');
   await story.locator('[data-history=earlier]').click();
   assert.equal(await rowCount(),40);
   assert.equal(await story.locator('[data-log]').first().getAttribute('data-log'),'371');
   await story.locator('[data-history=newer]').click();
   assert.equal(await story.locator('[data-log]').first().getAttribute('data-log'),'410');
   await latest();await find();await query.fill('first morning');
   await matches.first().click();
   assert.equal(await story.locator('.foundLine').getAttribute('data-log'),'0');
   await latest();await find();await query.fill('hidden72');
   assert.equal(await matches.count(),0);
   await query.fill('<img');assert.equal(await matches.count(),1);assert.equal(await results.locator('img').count(),0);
   await query.fill('thermos');assert.match(await matches.first().innerText(),/Call/);
   await query.fill('table');await who.selectOption('guest0');
   assert.equal(await matches.count(),10);const before=await matches.first().innerText();
   await results.locator('[data-step="1"]').click();assert.notEqual(await matches.first().innerText(),before);
   await results.locator('[data-step="-1"]').click();assert.equal(await matches.first().innerText(),before);
   await query.fill('rain check');assert.equal(await matches.count(),1);
   await check('Find');await matches.first().click();
   assert.equal(await story.locator('.foundLine .prose').innerText(),'The rain check is yours.');
   await check('Found');await hit('receipt:17');
   assert.match(await p.locator('#panel').innerText(),/gen-beginnings/);
   await hit('close');
   await p.locator('#reading [data-history=find]').click();
   assert.equal(await who.inputValue(),'guest0');assert.equal(await query.inputValue(),'rain check');
   await who.selectOption('narrator');assert.equal(await matches.count(),0);
   await query.fill('balances');await p.setViewportSize({width:320,height:632});await check('SmallFind');
   await matches.first().click();await check('SmallLine');
   assert.match(await story.locator('.foundLine').innerText(),/balances/);
   await latest();
   await p.setViewportSize({width:412,height:900});
   await submit('Kaede, will the kiln be warm by tonight?');await wait(1);
   await story.locator('[data-history=earlier]').click();
   await story.evaluate(el=>el.scrollTop=1185);await settle();
   const anchor=await mark();
   await p.locator('#input').focus();await p.setViewportSize({width:412,height:470});await same(anchor);
   await p.setViewportSize({width:412,height:900});await same(anchor);
   await finish(0,{text:'“By six. Could you bring a pair of gloves?”',model:'example/dialogue'});
   await settled(1);await same(anchor);
   assert.match(await p.locator('#reading').innerText(),/New reply/);
   assert.equal((await jobs()).length,1);
   await latest();await settle();assert.match(await story.innerText(),/gloves/);
   assert.ok(await story.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<3));
   await find();await who.selectOption('');await query.fill('gloves');assert.equal(await matches.count(),1);
   await hit('close');
   assert.equal((await state()).log.length,450);
   // The engine drops the oldest rows at capacity. Redraw a cloned
   // full save with head eviction and a live pending roll while reading.
   await story.evaluate(el=>el.scrollTop=760);await settle();
   const reading=await mark();
   await p.evaluate(async()=>{
     const db=await import('./store.js'),{refresh}=await import('./screen.js');
     const copy=await db.loadStory('scroll');
     copy.log.splice(0,3);
     for(const text of ['A gust.','Then another.','Silence.'])copy.log.push({who:'event',literal:true,text,time:copy.time});
     refresh(copy,'say',null,false,'cloud');
   });
   await same(reading);
   await p.evaluate(async()=>{
     const db=await import('./store.js'),{refresh}=await import('./screen.js');
     const copy=await db.loadStory('scroll');
     copy.pendingCheck={turn:{text:'*I try the latch*',mode:'say'},title:'Dexterity',dc:11,bonus:1};
     refresh(copy,'say',null,false,'cloud');
   });
   assert.equal(await p.locator('.rollRequest [data-act=rollCheck]').count(),1);
   await latest();
   await hit('worlds');await hit('selectScene');await hit('load:tea');
   await story.getByText('hidden724').waitFor();
   await find();assert.equal(await query.inputValue(),'');assert.equal(await who.inputValue(),'');
   assert.equal(await matches.count(),1);await query.fill('kiln');assert.equal(await matches.count(),0);
   assert.deepEqual(errors,[]);
   console.log('450 rows, bounded rendering, private text, paging, search, old receipt, multiple speakers, anchoring across keyboard and reply, and another scene verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
