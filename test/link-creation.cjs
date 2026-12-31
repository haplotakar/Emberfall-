// Start with an empty library and do the entire new-world flow, including
// interrupted creation and an independent fresh scene from the same world.
const {webview,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const f=k=>p.locator('[data-field="'+k+'"]');
 const choose=label=>p.getByText(label,{exact:true}).and(p.locator('#answerList b')).first().click();
 const active=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
   const {cards}=await db.worldCast(s);
   return {s,cards};
 });
 const panel=()=>p.locator('#panel').innerText();
 const shotOnce=async name=>{
    assert.deepEqual(errors,[]);await shot(p,name);
    assert.ok(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.pbody,.pfoot,.tieStack,.tieRow')]
      .every(e=>e.scrollWidth<=e.clientWidth+2)));
 };
 p.setDefaultTimeout(26000);
 try{
   await hit('create');await hit('mk:preset:modern');
   for(const v of ['Japan','Tokyo','Shinjuku','A university district','Studio apartment','I live alone','University studies as an adult','Nobody yet','The arts scene','By train','Spring','An approaching festival','No'])await choose(v);
   await f('title').fill('A summer in Tokyo');await hit('mk:hero');await hit('mk:gender:Male');await f('name').fill('Ren Aoki');await hit('mk:cast');
   for(const [who,role] of [['Kaede Kuroda','Art student'],['Mio Ito','Bookseller'],['Kei Ito','Journalist']]){
      await hit('mk:add');await hit('mk:gender:'+(who==='Kei Ito'?'Male':'Female'));
      await f('name').fill(who);await f('role').fill(role);
      if(who==='Mio Ito'){
        await hit('mk:links');await hit('cl:new');
        assert.equal(await f('tie_first').locator(':checked').innerText(),who);
        await f('tie_kind').selectOption('coworkers');
        await f('tie_shared').fill('They worked at a bookshop one summer.');
        await f('tie_knows').fill('Kaede left her sketchbook behind.');
        await f('tie_knownBy').fill('Mio kept a yellow umbrella for a customer.');
        await hit('cl:save');await p.locator('.castNotice').waitFor();
        // Interrupt while the connections panel is still open.
        await p.waitForFunction(async()=>(await (await import('./store.js')).getPref('setupDraft'))?.cfg?.cast?.guest1?.castLinks?.[0]?.kind==='coworkers');
        await p.reload();await hit('resumeSetup');
        assert.equal(await f('name').inputValue(),who);assert.equal(await f('role').inputValue(),role);
        await hit('mk:links');await hit('cl:edit:0');assert.match(await f('tie_knows').inputValue(),/sketchbook/);
        await hit('cl:list');await hit('cl:done');
      }
      await hit('mk:doneChar');
   }
   await shotOnce('LinksCast');
   await hit('mk:network');await hit('cl:new');
   await f('tie_first').selectOption('2');await f('tie_second').selectOption('1');
   await f('tie_kind').selectOption('siblings');await f('tie_shared').fill('They grew up over a bakery.');
   await hit('cl:save');await p.locator('.castNotice').waitFor();await shotOnce('LinksNetwork');await hit('cl:done');
   await hit('close');await p.waitForFunction(async()=>(await (await import('./store.js')).getPref('setupDraft'))?.step==='cast');
   await p.reload();await hit('resumeSetup');await hit('mk:network');
   assert.equal(await p.locator('.tieRow').count(),2);await hit('cl:done');
   await hit('mk:sceneSetup');await f('title').fill('A morning walk');await hit('mk:playDefault');
   await p.locator('#story .message').first().waitFor();
   const verify=({s,cards})=>{
     assert.equal(cards.length,3);assert.equal(cards[2].castLinks[0].kind,'siblings');
     assert.equal(s.people.guest2.castTies.guest1.label,'my sibling');
     assert.match(s.people.guest0.castTies.guest1.knows,/umbrella/);
     assert.match(s.people.guest1.castTies.guest0.knows,/sketchbook/);
     assert.equal(s.people.guest0.castTies.guest2,undefined);
     assert.ok(!JSON.stringify(s.people.guest2).includes('sketchbook'));
   };
   const first=await active();verify(first);
   await hit('worlds');await hit('selectScene');await hit('startScene:'+first.s.id);await hit('fresh:'+first.s.id);
   await f('title').fill('Summer rain');await hit('mk:playDefault');
   await p.waitForFunction(async id=>(await (await import('./store.js')).getPref('active'))!==id,first.s.id);
   const second=await active();verify(second);assert.equal(second.s.world,first.s.world);
   assert.deepEqual(errors,[]);
   console.log('New world, connections inside the wizard, recovery from two interruptions, 3-person history and fresh-scene setup passed.');
 }catch(e){console.error((await panel().catch(()=>'' )).slice(0,400));await shot(p,'LinksCreationFailure');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
