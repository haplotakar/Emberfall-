// Exercise the library with independent timelines, different channels,
// a later rejection, a second world, a pending job and a concurrent edit.
const {webview,errors,shot}=require('./mobile.cjs');
const {bridge,controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(bridge,false,true);
 p.setDefaultTimeout(43000);
 const {hit,jobs}=controls(p);
 const info=()=>p.locator('.bondResults').innerText();
 const open=name=>p.locator('[data-act^="savedMatch:"]').filter({hasText:name}).click();
 const apply=()=>p.locator('[data-act^="applyMatch:"]').click();
 const count=()=>p.locator('[data-act^="savedMatch:"]').count();
 const scan=async()=>{await hit('scanStories');await p.locator('.bondResults').waitFor();};
 const fit=async()=>{
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.bondResults,.bondEvidence,.pbody,.pfoot,#panel[open]')]
      .filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.scrollWidth-x.clientWidth]));
   assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const summary=()=>p.evaluate(async()=>{
   const db=await import('./store.js'),rows=await db.list();
   const result={};for(const row of rows){
     const s=await db.loadStory(row.id);
     result[row.id]={turn:s.turn,time:s.time,saved:s.savedAt,dating:s.people.guest0.dating,love:s.people.guest0.loveDeclaredAt,
                    notes:s.journal.length,channel:s.people.guest0.relationshipTalk?.answers?.dating.channel};
   }
   return {rows,result,active:await db.getPref('active')};
 });
 try{
   await p.evaluate(async()=>{
      const {blankConfig,extraPerson}=await import('./settings.js'),{fillWorld,generateWorld}=await import('./geography.js');
      const {sceneDefaults,buildScene}=await import('./scenes.js'),{setGender}=await import('./names.js'),db=await import('./store.js');
      const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',household:'I live alone'}));
      cfg.title='Tokyo after dark';cfg.player.name='Ren';setGender(cfg.player,'Male');cfg.populationTarget=1000;
      cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
      const id='guest0';
      cfg.cast[id]={...extraPerson(0),name:'Kaede Kuroda',role:'Resident',relation:'stranger',sharedNumber:true,age:19,
        portrait:'anownia',style:'Wry',dere:'Tsundere',base:'work',routine:'day',goal:'social',interest:'pottery',route:'nia'};
      setGender(cfg.cast[id],'Female');
      const base=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place:'home',time:'12:00',guests:[id],focus:[id]},null,true);
      base.config.placeImages={home:'data:image/png;base64,'+'A'.repeat(1500000)};
      Object.assign(base.people[id],{met:true,introduced:10,knownName:'Ren',trust:37,affection:6,memories:[],important:[]});
      for(const [key,title] of Object.entries({garden:'Under the cherry trees',text:'A message at noon',friend:'A different ending',old:'The night market',pending:'A call in progress'})){
         const s=structuredClone(base);s.scene.title=title;s.world='one';s.id=key;s.turn=14;s.savedAt=Date.now();
         const character=s.people[id];
         if(key==='old'){
            s.world='two';s.config.title='Summer lanterns';s.config.cast[id].name='Mio Rika';
            character.older=[{time:38,turn:2,text:'Mio Rika said over the phone: “I love you, Ren.”',kind:'private',speaker:id,partner:id,literal:true}];
         }else if(key==='text'){
            s.phone={serial:2,book:[{key:1,tag:'text',id,who:id,time:80,text:'Can we make it official?'},{key:2,tag:'text',id,who:'you',time:83,text:'Yes!'}]};
         }else{
            s.log.push({who:id,time:542,text:'“I’m in love with you, Ren.”'},{who:'you',time:550,text:'Will you be my girlfriend?',target:id},{who:id,time:550,text:'“Yes, I would love to.”'});
            if(key==='friend')s.log.push({who:'you',time:580,text:'Let’s just be friends.',target:id});
            if(key==='pending')s.pending='unresolved';
         }
         await db.save(s);
      }
   });
   await p.reload();
   await p.locator('#welcome [data-act="scanStories"]').waitFor();
   await shot(p,'ScanWelcome');
   const original=await summary();
   await scan();
   assert.equal(await count(),3);assert.match(await info(),/1 scene skipped/);
   assert.doesNotMatch(await info(),/A different ending/);
   await fit();await shot(p,'SavedMatches');
   const read=await p.evaluate(async()=>{
      const db=await import('./store.js'),s=await db.readConversations('garden');
      return {people:Object.keys(s.people),pages:!!s.population,art:JSON.stringify(s).includes('A'.repeat(1000))};
   });
   assert.deepEqual(read,{people:['guest0'],pages:false,art:false});
   await open('Under the cherry trees');
   await fit();await shot(p,'SavedAgreement');
   await p.setViewportSize({width:320,height:568});await fit();await shot(p,'ScanSmall');
   await hit('backMatches');assert.deepEqual(await summary(),original);
   await p.setViewportSize({width:412,height:900});
   await open('Under the cherry trees');await apply();
   await p.locator('.bondNotice').waitFor();
   const checked=await summary();
   assert.deepEqual(checked.rows,original.rows);assert.equal(checked.active,original.active);
   assert.equal(checked.result.garden.dating,true);assert.equal(checked.result.garden.love,542);
   assert.equal(checked.result.garden.channel,'room');assert.equal(checked.result.garden.time,original.result.garden.time);
   assert.equal(checked.result.garden.saved,original.result.garden.saved);
   for(const key of ['friend','text','old','pending'])assert.deepEqual(checked.result[key],original.result[key]);
   const proof=await p.evaluate(async()=>{
      const db=await import('./store.js');
      const checkpoints=await db.checkpoints('garden'),s=await db.loadStory('garden');
      return [checkpoints[0].beforeRelationship,checkpoints[0].people.guest0.dating,!!s.population,s.config.placeImages.home.length];
   });
   assert.deepEqual(proof,['Before recording a relationship with Kaede Kuroda',false,true,1500022]);
   await open('The night market');assert.match(await p.locator('.bondEvidence').innerText(),/Call/);
   await apply();await p.locator('.bondNotice').waitFor();
   const old=(await summary()).result.old;assert.equal(old.love,38);assert.equal(old.dating,false);
   await hit('close');await p.reload();await scan();assert.equal(await count(),1);
   await open('A message at noon');
   assert.match(await p.locator('.bondEvidence').innerText(),/Text/);
   // A newer boundary in the open save wins over a stale result.
   await p.evaluate(async()=>{const db=await import('./store.js');const s=await db.loadStory('text');s.people.guest0.spaceRequested=true;await db.save(s);});
   await apply();await p.locator('#panel [data-act="scanStories"]').waitFor();
   assert.equal((await summary()).result.text.dating,false);
   await p.locator('#panel [data-act="scanStories"]').click();
   assert.match(await info(),/No unrecorded/);assert.equal(await count(),0);
   const race=await p.evaluate(async()=>{
     const db=await import('./store.js'),prior=await db.loadStory('old'),other=await db.loadStory('old');
     other.scene.title='A newer save';await db.save(other);
     try{await db.save(structuredClone(prior),prior,{background:true,reviewName:'Mio Rika'});}catch{
       return (await db.loadStory('old')).scene.title;
     }
   });
   assert.equal(race,'A newer save');assert.deepEqual(errors,[]);assert.equal((await jobs()).length,0);
   console.log('Scanned five saves across two worlds. Confirmed independently, checked rewinds, no state leaks or network jobs, stale changes rejected.');
 }catch(err){console.error(err,errors,(await p.locator('body').innerText()).slice(-770));throw err;}
 finally{await browser.close();}
})().catch(()=>{process.exitCode=1;});
