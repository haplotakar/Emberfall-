const {webview,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(value,key){
     if(this.name==='states'&&window.loseWrite){
       window.loseWrite=false;this.transaction.abort();return;
     }
     return put.apply(this,arguments);
   };
 },false,true);
 const outside=[];
 p.on('request',r=>{if(!r.url().startsWith('https://appassets.androidplatform.net/'))outside.push(new URL(r.url()).hostname);});
 const r=p.locator('#reader'),button=k=>r.locator('[data-act="'+k+'"]:visible').last();
 const field=k=>r.locator('[data-set="'+k+'"]');
 let last='create';
 p.setDefaultTimeout(25000);
 const tap=async key=>{last=key;await button(key).click();};
 const enter=async()=>{
   await p.locator('#welcome [data-act=create]').click();
   await p.locator('#castAges').selectOption('teens');
   await button('preset:modern').waitFor();
 };
 const open=async()=>{
   await p.locator('#welcome [data-act^="teenStory:"]').first().click();
   await button('choose:say').waitFor();
 };
 const picture=async name=>{
   for(const width of [320,360,412]){
     await p.setViewportSize({width,height:width===412?900:650});
     const mismatch=await r.evaluate(host=>[...host.shadowRoot.querySelectorAll('main,footer,.grid,.row,.option,.wrap,.stats,.name,.line,.bar,#mix,.timeline,button.chip,.atlas,.atlasFields,.atlasPreview,.mapIntro')].filter(el=>
       el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth-el.clientWidth,el.textContent.slice(0,30)]));
     assert.deepEqual(mismatch,[]);
   }
   await shot(p,name);
 };
 const state=()=>p.evaluate(async()=>{
    const m=await import('./anime-store.js'),[row]=await m.listStories();
    return row?m.openStory(row.id):null;
 });
 const idle=()=>r.locator('#shell:not([aria-busy])').waitFor();
 try{
   await enter();await picture('NewWorld');
   await tap('preset:arcane');await tap('next');await tap('set:school');
   await field('title').fill('Days at Starlight');await picture('Academy');await tap('next');
   await tap('blend:school');await tap('blend:mystery');await tap('tab:tropes');
   await field('filter').fill('club');await tap('blend:club');await tap('tab:tone');await tap('blend:shojo');
   await tap('next');await field('name').fill('Yuna');
   await field('species').selectOption('Dragon in human form');await field('age').selectOption('15');await picture('Hero');
   await tap('leave');
   await p.locator('#welcome [data-act=teenDraft]').waitFor();
   assert.equal(await p.locator('#welcome [data-act=resumeSetup]').count(),0);
   await p.reload();await p.locator('#welcome [data-act=teenDraft]').click();
   assert.equal(await field('name').inputValue(),'Yuna');
   assert.equal(await field('age').inputValue(),'15');
   await tap('next');await tap('person:new');
   await field('gender').selectOption('Male');
   await field('name').fill('Ren');await field('role').selectOption('friend');
   await tap('keep');await tap('fill');await picture('Friends');await tap('next');
   await tap('event');await tap('toggle:transfer');await tap('start');await picture('Scene');
   await tap('begin');await button('choose:say').waitFor();await picture('Chat');
   const opened=await state();
   assert.match(await r.locator('.stats').innerText(),/50,000/);
   assert.equal(opened.maxMp,50000);assert.equal(opened.setup.player.age,15);
   assert.equal(opened.setup.cast.length,4);assert.equal(opened.setup.cast[0].name,'Ren');
   assert.ok(opened.setup.tropes.includes('club'));
   await tap('person:cast0');await tap('speak:cast0');await picture('Conversation');
   await tap('line:number');await tap('inbox');await tap('text:cast0');await tap('compose');await tap('line:today');
   await idle();await picture('Phone');
   assert.match((await state()).log.findLast(x=>x.who==='cast0').text,/homeroom|petal|window|worse/i);await tap('compose');await tap('meeting:cast0:text');await tap('when:courtyard');await tap('confirmPlan:lunch');
   await button('choose:say').waitFor();assert.ok((await state()).people.cast0.contact);
   await tap('journal');await picture('Journal');await tap('calendar');await tap('planDetail:cast0:735');await tap('place:courtyard');await tap('walk:courtyard');
   await tap('calendar');await tap('planDetail:cast0:735');
   const wait=r.locator('[data-act^="wait:"]').first();await wait.click();await idle();
   assert.equal((await state()).people.cast0.arrangements[0].status,'kept');
   await tap('time');await tap('wait:15');await idle();
   const before=await state();await tap('choose:think');
   await p.evaluate(()=>window.loseWrite=true);await tap('think:resolve');await idle();
   assert.ok(await r.locator('#error').isVisible());assert.equal((await state()).revision,before.revision);
   await tap('think:resolve');await idle();assert.equal((await state()).revision,before.revision+1);
   await tap('menu');await tap('rewind');await tap('undo');await idle();
   assert.equal((await state()).time,before.time);
   await tap('journal');await tap('read:transfer');await tap('place:lecture');await tap('walk:lecture');
   await tap('read:transfer');await tap('beat:transfer:1');await idle();
   assert.equal((await state()).threads[0].stage,1);
   await tap('travel');await tap('map');
   assert.ok(await r.locator('.mapPin.isHere').count());
   await r.locator('[data-field-map="place"]').selectOption('gym');
   assert.equal(await r.locator('.atlasRoute').count(),1);
   await picture('Campus');
   assert.equal((await state()).place,'lecture');
   await tap('place:gym');await tap('walk:gym');await idle();
   assert.equal((await state()).place,'gym');
   await tap('journal');await tap('rpg');await tap('challenge');await picture('Challenge');
   await tap('roll:weaver');await idle();assert.equal((await state()).mp,49990);
   await tap('challenge');await tap('retreat');await tap('menu');await tap('home');
   await p.locator('#welcome [data-act^="teenStory:"]').first().waitFor();await shot(p,'Saved');
   await p.reload();await open();assert.equal((await state()).threads[0].stage,1);
   assert.equal(await p.evaluate(async()=>(await (await import('./store.js')).list()).length),0);
   const stale=await p.evaluate(async()=>{
     const db=await import('./anime-store.js'),g=await import('./anime-game.js'),[row]=await db.listStories();
     const s=await db.openStory(row.id);
     const move={kind:'wait',minutes:1};
     let current=s;
     for(let i=0;i<11;i++)current=await db.commitStory(g.nextTurn(current,move));
     let blocked=false;try{await db.commitStory(g.nextTurn(s,move));}catch{blocked=true;}
     return [blocked,(await db.listStories())[0].history.length];
   });
   assert.deepEqual(stale,[true,8]);
   await p.reload();await open();
   await tap('menu');await tap('delete');await tap('deleteNow');
   await p.locator('#welcome [data-act=create]').waitFor();
   assert.equal(await state(),null);
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   console.log('Teen story creation, schedule, texts, private actions, RPG, failed writes, rewind and isolation verified.');
 }catch(e){
   console.error(last,errors.slice(-1),await r.evaluate(h=>h.shadowRoot.textContent.slice(0,380)).catch(()=>'No story reader'));
   throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
