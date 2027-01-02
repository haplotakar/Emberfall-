const {webview,shot,errors,untilSaved}=require('./mobile.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(undefined,false,true);
 p.setDefaultTimeout(55000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const choose=label=>p.getByText(label,{exact:true}).and(p.locator('#answerList b')).first().click();
 const prompt=()=>p.locator('#panel .question').innerText();
 const human=async()=>{
    assert.equal(await field('species').inputValue(),'Human');
    for(const key of ['hidden','form','awareness','knows','trueLook'])assert.equal(await field(key).count(),0,key);
    assert.equal(await p.locator('[data-act="mk:lineage"]').count(),0);
    assert.doesNotMatch(await p.locator('#panel').innerText(),/true form|true nature|Disguised|Human traits/i);
 };
 const fit=async name=>{
    assert.deepEqual(errors,[]);
    assert.ok(await p.evaluate(()=>['#panel','.pbody','.pfoot','body'].every(k=>{const el=document.querySelector(k);return !el||el.scrollWidth<=el.clientWidth+1;})));
    await shot(p,name);
 };
 const origin='https://appassets.androidplatform.net/**';
 const old=route=>route.fulfill({path:path.join(path.resolve(process.argv[2]),decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html')});
 const resume=async()=>{
    await p.reload();await hit('resumeSetup');
    await p.locator('#panel .question').waitFor();
 };
 try{
    if(process.argv[2]){await p.route(origin,old);await p.reload();}
    await hit('create');await hit('mk:preset:fantasy');await hit('mk:qFill');await hit('mk:qFinish');
    for(let i=0;i<16&&await p.locator('#answerList').count();i++)await hit('mk:qPick:0');
    await hit('mk:hero');await hit('mk:gender:Female');await field('name').fill('Ari');
    if(!process.argv[2])await human();
    await hit('mk:design');
    if(process.argv[2])await choose('An illusion');else await hit('mk:qPick:0');
    for(let i=1;i<9;i++)await hit('mk:qSkip');
    assert.match(await prompt(),/color.*eyes/);
    await field('custom').fill('Teal with a golden ring');
    await hit('close');
    await untilSaved(p,async()=>(await (await import('./store.js')).getPref('setupDraft'))?.quiz?.answers?.eyes==='Teal with a golden ring');
    if(process.argv[2])await p.unroute(origin,old);
    // A previous Human disguise could start an origin quiz. Reopen that
    // step once against the new UI and then resume the actual eye draft.
    if(process.argv[2]){
       const draft=await p.evaluate(async()=>{
         const db=await import('./store.js'),d=await db.getPref('setupDraft');
         const legacy=structuredClone(d);
         legacy.quiz={key:'beginnings',n:3,kind:'lineage',review:false,answers:{}};
         Object.assign(legacy.cfg.player,{hidden:true,form:'Masked painter'});
         await db.setPref('setupDraft',legacy);return d;
       });
       await p.reload();await hit('resumeSetup');await field('species').waitFor();await human();
       await hit('close');
       await untilSaved(p,async()=>(await (await import('./store.js')).getPref('setupDraft'))?.step==='character');
       await p.evaluate(async d=>{await (await import('./store.js')).setPref('setupDraft',d);},draft);
    }
    await p.setViewportSize({width:320,height:632});await resume();
    assert.match(await prompt(),/color.*eyes/);
    assert.equal(await field('custom').inputValue(),'Teal with a golden ring');
    await hit('mk:qReview');await hit('mk:qJump:0');
    assert.match(await prompt(),/eyebrows/);await fit('FacialDetails');
    await choose('Bold angled brows');
    await hit('mk:qJump:2');await choose('A crooked grin');
    await hit('mk:qFinish');await human();
    assert.match(await field('appearance').inputValue(),/Bold angled brows, A crooked grin/);
    await hit('mk:portraits');await hit('mk:generate');
    assert.equal(await field('formArt').count(),0);
    const request=await field('prompt').inputValue();
    assert.match(request,/A crooked grin/);assert.doesNotMatch(request,/illusion|true form/i);
    await hit('mk:portraits');await hit('mk:editBack');
    await hit('mk:cast');await hit('mk:add');await hit('mk:gender:Male');await field('name').fill('Kei');
    await human();
    await field('species').selectOption('Dragon');await hit('mk:qBack');
    assert.equal(await field('hidden').count(),1);
    await field('trueLook').fill('Bright coral scales.');
    await field('species').selectOption('Human');
    assert.match(await p.locator('#answerList').innerText(),/A family business/);
    for(let i=0;i<6;i++)await hit('mk:qSkip');
    assert.match(await prompt(),/eyebrows/);await choose('Thick brows');
    await hit('close');
    await untilSaved(p,async()=>(await (await import('./store.js')).getPref('setupDraft'))?.quiz?.answers?.brows==='Thick brows');
    await p.setViewportSize({width:412,height:892});await resume();assert.match(await prompt(),/nose/);
    await hit('mk:qFill');await fit('Review');await hit('mk:qFinish');
    await human();await fit('HumanCast');
    assert.match(await field('appearance').inputValue(),/Thick brows/);
    await hit('mk:doneChar');await hit('mk:sceneSetup');await hit('mk:playDefault');
    await p.locator('#story .message').first().waitFor();
    await untilSaved(p,async()=>!!(await (await import('./store.js')).getPref('active')));
    const cfg=await p.evaluate(async()=>{const db=await import('./store.js');return (await db.loadStory(await db.getPref('active'))).config;});
    const other=Object.values(cfg.cast).find(c=>c.name==='Kei');
    assert.ok(other);assert.equal(other.trueLook,'');
    for(const c of [cfg.player,other]){
       assert.equal(c.species,'Human');assert.equal(c.form,'Human');assert.ok(!c.hidden);
       assert.ok(c.look.brows);assert.ok(!c.look.vessel);
       assert.doesNotMatch(JSON.stringify(c),/Bright coral scales|An illusion/i);
    }
    assert.deepEqual(errors,[]);
    console.log('Human and dragon editor paths, previous and current drafts, two widths, portrait prompt and saved cast passed.');
 }catch(e){console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-512)));await shot(p,'Failed');throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
