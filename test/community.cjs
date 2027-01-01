const {webview,untilSaved,shot,selectLatest,errors}=require('./mobile.cjs');
const {controls}=require('./held-replies.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(14500);
 const {hit,state}=controls(p);
 try{
   const {city,a,b}=await import('./decision-scene.mjs');
   const {advance,activity,present,add,memory}=await import('../dist/world.js');
   const {linkPair}=await import('../dist/cast-links.js');
   const {editLife}=await import('../dist/life-story.js');
   const {stepCommunity,changeLife}=await import('../dist/community.js');
   let s=city({seed:20,count:4,target:1000,guests:[a]});
   const seed=async()=>{await p.evaluate(async scene=>{scene.id='town';scene.savedAt=Date.now();await (await import('./store.js')).save(scene);},s);
      await p.reload();await selectLatest(p);};
   await seed();await hit('journal');await hit('living');
   for(const key of ['society','changes','giveGifts'])await p.locator('[data-field='+key+']').check();
   await shot(p,'Choices');await hit('lifeApply');
   await untilSaved(p,async()=>{const db=await import('./store.js');return !!(await db.loadStory('town')).lifeOptions?.changes;});
   s=await state();
   for(const id of [b,'guest2','guest3']){linkPair(s,a,id,3);s.people[a].life.contacts[id]=s.people[id].life.contacts[a]=80;}
   editLife(s,a,0,{kind:'birthday',text:'Ren’s birthday',on:1});
   s.people[a].met=true;advance(s,90);
   const e=s.community.gatherings[0];await seed();
   await hit('journal');await hit('socialLog');await hit('outing:'+e.id);await shot(p,'Invite');
   await hit('inviteReply:'+e.id+':yes');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('town')).community.gatherings[0].rsvp==='going';});
   s=await state();s.config.cast[a].temperament={ambition:'Start a business'};s.people[a].life.money=90;
   s.community.careers[a]={shifts:21,rank:0};s.time=15*1440;
   stepCommunity(s,activity,present(s),add,memory,false);
   const proposal=s.community.ideas.find(e=>e.type==='business');await seed();
   await hit('journal');await hit('socialLog');await hit('socialLog:private');await hit('pendingIdea:'+proposal.key);await shot(p,'Review');
   await hit('ideaReply:'+proposal.key+':yes');
   await untilSaved(p,async()=>{const db=await import('./store.js');return (await db.loadStory('town')).config.cast.guest0.role==='Shop owner';});
   assert.equal((await state()).people[a].life.money,60);assert.deepEqual(errors,[]);
 }catch(e){await shot(p,'Failed');console.error(errors,await p.locator('body').innerText().then(t=>t.slice(-380)));throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
