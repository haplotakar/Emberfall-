const assert=require('node:assert/strict');
const {webview,errors}=require('./mobile.cjs');
(async()=>{
 const {page,browser}=await webview(null,false,true);
 try{
   const result=await page.evaluate(async()=>{
     const {save,loadStory,worldCast,saveWorldCast,checkpoints,erase,readSave,exportSave,withWorldCast,list,getPref}=await import('./store.js');
     const {initialCards,addToScene,prepareCast}=await import('./world-cast.js');
     const {blankConfig,extraPerson}=await import('./settings.js');
     const {fillWorld,generateWorld}=await import('./geography.js');
     const {sceneDefaults,buildScene}=await import('./scenes.js');
     const check=(ok,issue)=>{if(!ok)throw Error(issue);};
     const rejects=async(p,part)=>{try{await p;}catch(e){if(e.message.includes(part))return;throw e;}throw Error('Missing refusal for stale data');};
     const cfg=generateWorld(blankConfig('fantasy'),fillWorld('fantasy',{}));
     cfg.populationTarget=1000;cfg.player.name='Neri';cfg.title='Snow and Stars';
     cfg.player.gender='Male';cfg.player.pronouns='He / him';
     const portrait='data:image/webp;base64,'+'U2Fu'.repeat(1200);
     const card={...extraPerson(0),worldKey:'first',role:'Librarian',name:'Lina',age:26,relation:'friend',portrait,base:'work',routine:'day',
       outfits:{wear1:{key:'wear1',kind:'work',name:'Apron',detail:'Cornflower blue',portrait}}};
     cfg.cast.guest0=card;
     const init=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'11:00',place:'home'});
     Object.assign(init,{id:'first',world:'world',away:'off',savedAt:Date.now()});
     const seed=initialCards(cfg);
     await save(init,null,{initialCast:seed});
     const first=await worldCast(init);check(first.revision&&first.cards.length===1,'initial registration');
     const sibling={...init,id:'second',scene:{...init.scene,title:'Another branch'}};
     await save(sibling);
     const newCard={...extraPerson(1),name:'Seren',role:'Scholar',worldKey:'second',base:'work',routine:'day',relation:'partner',commitment:'engaged'};
     const newer=await saveWorldCast(init,first.revision,[...seed,newCard]);
     check(newer.revision!==(first.revision)&&(await worldCast(sibling)).cards.length===2,'sibling registry');
     await rejects(saveWorldCast(sibling,first.revision,[]),'world changed');
     const original=await loadStory('first'),older=addToScene(original,newCard);
     const prior=await list();
     await rejects(save(older,original,{background:true,castName:'Seren',revision:first.revision}),'defaults changed');
     check(JSON.stringify(await list())===JSON.stringify(prior)&&!(await loadStory('first')).people.guest1,'atomic rollback');
     await save(older,original,{background:true,castName:'Seren',revision:newer.revision});
     check(await getPref('active')==='second'&&(await list())[0].id==='second','active story');
     check((await loadStory('first')).people.guest1.engagedAt===older.time,'starting relationship');
     const history=await checkpoints('first');
     check(history.length===1&&!history[0].people.guest1&&history[0].beforeCastChange==='Before adding Seren','rewind');
     await rejects(save(older,original,{background:true,castName:'Seren',revision:newer.revision}),'scene has changed');
     const archived=await withWorldCast(sibling);
     const backup=compact=>{
       let file='';
       exportSave(archived,{beginSave:()=>true,savePart:chunk=>{file+=chunk;return true;},finishSave:()=>true},compact);
       return readSave(file);
     };
     check(archived.defaultCast[0].reuseArt==='guest0','deduplicate portraits');
     const full=backup(false),lite=backup(true);
     check(full.defaultCast[0].portrait===portrait&&full.defaultCast[0].outfits.wear1.portrait===portrait,'full art');
     check(!lite.defaultCast[0].portrait&&!lite.defaultCast[0].outfits.wear1.portrait,'compact art');
     const restore=full.defaultCast;delete full.defaultCast;
     await save({...full,world:'copy',id:'imported'},null,{initialCast:restore});
     const imported=await loadStory('imported'),data=await worldCast(imported);
     check(data.cards.length===2&&!imported.config.cast.guest1,'offstage defaults imported');
     const fresh=prepareCast(imported.config,data.cards,true);
     check(fresh.config.cast.guest1.name==='Seren','fresh scene');
     await saveWorldCast(imported,data.revision,[]);
     check((await worldCast(imported)).cards.length===0&&(await worldCast(sibling)).cards.length===2,'empty cast and import independence');
     await erase('first');check((await worldCast(sibling)).cards.length===2,'other scene still owns cards');
     await erase('second');check(!(await getPref('defaultCast:world')),'last scene released all cards');
     await rejects(saveWorldCast(sibling,newer.revision,seed),'world changed');
     await erase('imported');check(!(await getPref('defaultCast:copy')),'last imported scene released cards');
     return 'World cast creation, conflicts, atomic rollback, checkpoint, full and compact backup, import isolation and last-scene cleanup passed.';
   });
   assert.deepEqual(errors,[]);console.log(result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
