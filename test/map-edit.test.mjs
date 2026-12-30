import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson,activate} from '../dist/settings.js';
import {fillWorld,generateWorld,placeArt,placeKeys} from '../dist/geography.js';
import {playerHome,placeKind,roleKey,startKey,isAddress} from '../dist/map.js';
import {savePlace,removePlace,removalPreview,applyMapChange} from '../dist/map-changes.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {activity,advance,present,spots,cast,memory,moveRoom,travel,note} from '../dist/world.js';
import {areas,areaKey,roomTitle,editRoom,reconcileRooms,createRoom,roomNotes} from '../dist/rooms.js';
import {makeSite,registerSite,describeSite} from '../dist/discovery.js';
import {setHousehold,homeOf,household,homeReference,residence} from '../dist/residences.js';
import {canMeet} from '../dist/encounters.js';
import {book,planContext,wherePlan,ongoing} from '../dist/plans.js';
import {activePlans} from '../dist/agenda.js';
import {planPlace} from '../dist/plan-language.js';
import {decide,stepTrip,propose} from '../dist/journey.js';
import {readSave} from '../dist/store.js';
import {play,suggestions} from '../dist/engine.js';
import {togglePin} from '../dist/memory.js';
import {atShop} from '../dist/wardrobe.js';
import {missions,objective,questMoves} from '../dist/adventure.js';
import {environmentPrompt} from '../dist/environment.js';

const id='guest0',other='guest1',site='site1',photo='data:image/png;base64,dGVzdA==';
const setting=(preset='modern')=>{
 let cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',home:'My apartment',household:'I live alone',people:'Nobody yet'}));
 cfg.player.name='Ren';cfg.dice='story';cfg.encounters='natural';
 for(const [i,name] of ['Kaede Ito','Mio Kato'].entries())cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:['modern','arcane'].includes(cfg.preset),name,age:25,base:i?'market':'work',role:'Artist',goal:'social',relation:'friend',resides:false,routine:'day'};
 const a=registerSite(cfg,makeSite(cfg,'Rosewood 402','landmark'));
 return {...a.cfg,placeImages:{[site]:photo,market:photo}};
};
const start=(cfg=setting(),place=site,guests=[id])=>buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place,time:'10:00',guests,closed:false});
const restore=s=>readSave(JSON.stringify(s));
const change=(s,key,values)=>{
 const {cfg,key:k}=savePlace(s.config,key,values);
 return applyMapChange(s,cfg,{key:k});
};
const remove=(s,key,continueAt)=>applyMapChange(s,removePlace(s.config,key),{removed:true,key,continueAt});
const bookAt=(s,place,room='main',minutes=180,who=id)=>{
 const r=book(s,who,{time:s.time+minutes,place,room,title:'Pottery lesson',channel:'text',from:'npc'});
 assert.equal(r.error,undefined);return r.a;
};
test('Convert a pre-existing venue, keep its picture, custom areas, visits and appointments through a rename',()=>{
 let s=start();
 const studio=createRoom(s,'Pottery studio','Blue glaze covers a row of small cups.');
 moveRoom(s,{room:studio},id);
 const a=bookAt(s,site,studio);const before=structuredClone(s),when=s.time;
 const next=change(s,site,{name:'Juniper Apartments 402',kind:'apartment',members:[id],description:'A glass lamp hangs above a blue door.'});
 assert.deepEqual(s,before);assert.equal(s.config.atlas.extra.site1.kind,'landmark');
 s=restore(next);assert.equal(s.place,site);assert.equal(s.room,studio);assert.equal(s.time,when);
 assert.equal(homeOf(s.config,id),site);assert.equal(homeOf(s.config,'player'),'home');
 assert.equal(s.config.placeImages.site1,photo);assert.equal(s.config.atlas.names.site1,s.config.locations.site1);
 assert.equal(roomTitle(s),'Pottery studio');assert.equal(s.people[id].visit.room,studio);
 assert.deepEqual(s.people[id].arrangements[0],a);
 assert.match(planContext(s,id).agreements[0].location,/Juniper Apartments 402 · Pottery studio/);
 assert.match(environmentPrompt(s.config,site),/blue door/);
 assert.ok(areas(s).some(([k])=>k==='balcony'));assert.equal(canMeet(s),false);
 assert.equal(homeReference(s.config,'your apartment',id).key,site);
 const renamed=change(s,site,{name:'Wisteria 402',kind:'apartment',members:[id],description:s.config.atlas.descriptions.site1});
 assert.equal(renamed.config.placeImages.site1,photo);assert.equal(roomTitle(renamed),'Pottery studio');
 assert.equal(planPlace(renamed,'Meet at Wisteria 402').place,site);
 assert.equal(s.config.locations.site1,'Juniper Apartments 402');
 assert.throws(()=>savePlace(s.config,site,{name:s.config.locations.park,kind:'park'}),/already/);
 assert.throws(()=>savePlace(s.config,site,{name:'',kind:'park'}),/name/);
 assert.throws(()=>savePlace(s.config,site,{name:'Park',kind:'park',description:'sk-or-example'}));
});
test('Generated places can become private addresses in every setting. Staff and shoppers stop visiting them',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
   let s=start(setting(preset),'market',[]);
   const custom=createRoom(s,'Gallery','Ink paintings on cedar panels.');
   const old=s.config;
   s=restore(change(s,'market',{kind:'apartment',name:'Lavender Court 5',members:[id]}));
   assert.equal(s.config.cast[other].base,'work');
   assert.equal(activate(s.config),undefined);
   assert.equal(homeOf(s.config,id),'market');assert.equal(residence(s.config,'market'),true);
   assert.equal(placeArt(s.config,'market'),placeArt(s.config,'home'));assert.equal(roomTitle(s),'Front door');
   assert.equal(roleKey(s.config,'market'),null);assert.equal(atShop(s),false);assert.equal(canMeet(s),false);
   assert.ok(!suggestions(s).some(a=>a.label.includes('flower')));
   assert.equal(activity(other,s.time,s)[1],'work');
   for(const t of [440,515,740,970,1030,1230])assert.notEqual(activity(other,t,s)[1],'market');
   assert.equal(areas(s).find(([k])=>k===custom)[1],'Gallery');
   const cfg=structuredClone(s.config);generateWorld(cfg,cfg.answers);assert.equal(cfg.locations.market,'Lavender Court 5');
   assert.equal(homeOf(cfg,id),'market');assert.equal(placeKind(old,'market'),'market');
   s=change(s,'market',{kind:'work',name:'Juniper Academy',members:[]});
   assert.equal(homeOf(s.config,id),null);assert.ok(areas(s).some(([k])=>k==='lecture'));restore(s);
 }
});
test('Deleting the current place keeps personal history, closes plans and removes all live links before a key is reused',()=>{
 let s=start();s=change(s,site,{kind:'apartment',name:'Rosewood 402',members:[id,other]});
 const room=createRoom(s,'Pottery studio','Small blue cups.');moveRoom(s,{room},id);
 const a=bookAt(s,site,room);bookAt(s,'park','main',350);
 const p=s.people[id],m=memory(s,id,'I made a cup here.','important');
 togglePin(p,m,s.config.cast[id]);p.older=[{...m,text:'An old cup.'}];
 p.lastPlace=site;p.lastRoom=room;p.life.encounters.push({other,place:site,time:s.time,topic:'work',outcome:'Had lunch'});
 s.people[other].proposal={time:s.time+60,place:site,room,title:'Tea',from:'npc',updated:s.time,channel:'call'};
 note(s,'Blue cup day.');
 const msg={id,who:id,tag:'text',key:1,time:s.time,text:'Come over later.',visitPlace:site,planChange:{kind:'confirmed',time:a.time,place:site,room}};
 s.phone={serial:1,book:[msg]};
 s.log.push({...msg,peer:id,channel:'text',phoneKey:1,placeOffer:{name:'Rosewood 402',key:site}});
 s.log.push({who:'narrator',time:s.time,text:'A sign.',placeOffer:{name:'Rosewood 402',kind:'landmark',description:'A sign.'}});
 s=restore(s);const snap=JSON.stringify(s);
 const preview=removalPreview(s.config,site,s);
 assert.deepEqual(preview.home,['Kaede Ito','Mio Kato']);assert.equal(preview.plans.length,1);assert.ok(preview.here);
 assert.deepEqual(preview.tentative,['Mio Kato']);assert.equal(JSON.stringify(s),snap);
 assert.throws(()=>remove(s,site,site),/where/);
 let after=restore(remove(s,site,'tavern'));
 assert.equal(JSON.stringify(s),snap);assert.equal(after.time,s.time);assert.equal(after.turn,s.turn);
 assert.equal(after.place,'tavern');assert.equal(areaKey(after),'main');assert.equal(after.scene.place,'tavern');
 assert.deepEqual(after.scene.guests,[]);assert.deepEqual(present(after),[]);
 for(const part of [after.config.atlas.names,after.config.atlas.extra,after.config.atlas.descriptions,after.config.atlas.roomEdits,after.config.locations,after.config.placeImages])assert.ok(!(site in part));
 assert.equal(after.config.placeImages.market,photo);
 const person=after.people[id];
 assert.ok(!person.visit&&!person.lastPlace&&!person.lastRoom&&!after.people[other].proposal);
 assert.equal(person.arrangements[0].status,'cancelled');assert.equal(ongoing(after,person.arrangements[0]),false);
 assert.equal(activePlans(person,s.time).length,1);
 assert.equal(activePlans(person,s.time)[0].place,'park');
 assert.match(wherePlan(after,person.arrangements[0]),/Rosewood 402 · Pottery studio · Removed/);
 for(const row of [after.journal[0],person.pins[0],person.important.at(-1),person.older[0],person.life.encounters.at(-1)]){assert.equal(row.place,null);assert.equal(row.formerPlace,'Rosewood 402');}
 for(const row of [...after.phone.book,...after.log.slice(-2)])assert.ok(!row.visitPlace&&!row.placeOffer&&!row.planChange);
 assert.equal(after.phone.book[0].text,'Come over later.');
 after=restore(change(after,'',{name:'Spice shop',kind:'market'}));
 assert.equal(after.config.locations[site],'Spice shop');
 assert.ok(!areas(after,site).some(([,name])=>name==='Pottery studio'));
 assert.equal(homeOf(after.config,id),null);assert.equal(homeOf(after.config,other),null);
 assert.ok(!after.config.placeImages[site]);assert.equal(person.arrangements[0].place,null);
 assert.ok(!JSON.stringify(planContext(after,id)).includes('Spice shop'));
 advance(after,1440*2,false);restore(after);
});
test('Deleting a room or a venue does not reopen a finished meeting or turn a kept plan into a no-show',()=>{
 let s=start(setting(),'home',[]);
 const a=bookAt(s,'home','main',30);
 advance(s,a.arrival-s.time,true);assert.equal(a.status,'kept');
 s=restore(remove(s,'home'));const past=s.people[id].arrangements[0];
 assert.equal(past.status,'kept');assert.equal(ongoing(s,past),false);assert.equal(past.until,s.time);
 advance(s,300,true);restore(s);assert.equal(past.status,'kept');
});
test('I can move, leave an address unmapped and assign a new home without silently moving old housemates',()=>{
 let s=start(setHousehold(setting(),'home',[id]),'tavern',[]);
 const original=s.config.locations.home;
 s=restore(change(s,site,{name:'Golden Height 24',kind:'apartment',members:[other],livesHere:true}));
 assert.equal(playerHome(s.config),site);assert.equal(homeOf(s.config,id),'home');assert.equal(s.config.cast[id].resides,false);
 assert.equal(homeOf(s.config,other),site);assert.equal(s.config.cast[other].resides,true);
 assert.equal(residence(s.config,'home'),true);assert.equal(residence(s.config,site),false);
 assert.equal(homeReference(s.config,'my place',id).key,site);
 assert.equal(homeReference(s.config,'your place',id).key,'home');
 assert.equal(sceneDefaults(s.config).place,site);
 assert.equal(play(s,{text:'Go home',mode:'do'}).s.place,site);
 s=restore(remove(s,site));assert.equal(playerHome(s.config),null);
 assert.equal(homeOf(s.config,other),null);assert.equal(homeOf(s.config,id),'home');
 assert.equal(s.config.cast[other].resides,false);
 assert.ok(homeReference(s.config,'my place',other).unmapped);
 assert.notEqual(sceneDefaults(s.config).place,site);
 s=restore(change(s,'home',{kind:'home',name:original,livesHere:true,members:[id]}));
 assert.ok(s.config.cast[id].resides);assert.equal(homeOf(s.config,id),'home');assert.equal(homeOf(s.config,'player'),'home');
 const old=s;
 s=restore(change(s,'home',{kind:'tavern',name:'Red Leaf',members:[id]}));
 assert.equal(playerHome(s.config),null);assert.equal(homeOf(s.config,id),null);
 assert.equal(placeKind(s.config,'home'),'tavern');assert.equal(s.config.cast[id].resides,false);
 assert.equal(homeOf(old.config,id),'home');
});
test('A generated workplace or social venue can be removed without stalling the daily planner or an RPG objective',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
   let s=start(setting(preset),'tavern',[]);
   const original=placeKeys(s.config);
   for(const k of original.filter(k=>k!==site)){
     const previousName=s.config.locations[k];s=restore(remove(s,k));
     assert.ok(!placeKeys(s.config).includes(k));assert.ok(!s.config.locations[k]);assert.ok(!spots[k]);
     assert.ok(spots[s.config.atlas.lead.at]);
     assert.ok(!JSON.stringify(suggestions(s)).includes('undefined'));
     for(const who of [id,other]){
       for(const [,where] of cast[who].schedule)assert.ok(!where||spots[where],previousName+' '+where);
       for(const t of [0,470,559,727,875,930,1030,1220,1390]){
         const [,where]=activity(who,t,s);
         assert.ok(!where||spots[where],previousName+' unexpected destination '+where);
       }
       for(const p of s.people[who].life.plans)assert.ok(!p.loc||spots[p.loc]);
     }
     for(const mission of missions)for(const step of [0,1]){
       const story={...s,mission:{key:mission.key,step,tries:0}};
       assert.doesNotMatch(objective(story),/undefined/);assert.ok(questMoves(story).length);
     }
     advance(s,1440,false);restore(s);
     const draft=structuredClone(s.config);generateWorld(draft,draft.answers);
     assert.ok(!draft.locations[k]);assert.ok(draft.locations[draft.atlas.lead.at]);
     assert.ok(placeKeys(draft).length>=1);
   }
   assert.deepEqual(placeKeys(s.config),[site]);assert.throws(()=>remove(s,site),/another place/);
   for(const command of ['Buy a flower','Buy a red coat','Look around','Work one hour','Go home']){
     const result=play(s,{text:command,mode:'do'});s=restore(result.s);
     assert.ok(!s.log.some(r=>r.text.includes('undefined')));
   }
   const next=buildScene(s.config,{...sceneDefaults(s.config),follow:true,place:'market'},s);
   assert.equal(next.place,site);restore(next);
 }
});
test('New shops take over shopping and place aliases, without reusing a converted home as a public market',()=>{
 let s=start(setting(),'tavern',[]);
 s=change(s,'market',{name:'Apartment 17',kind:'home',members:[id]});
 s=change(s,site,{name:'Ginger Lane',kind:'market'});
 assert.equal(roleKey(s.config,'market'),site);
 assert.equal(planPlace(s,'Meet at the market').place,site);
 s=play(s,{text:'Go to the market',mode:'do'}).s;
 assert.equal(s.place,site);assert.equal(atShop(s),true);
 s=play(s,{text:'Buy a flower',mode:'do'}).s;
 assert.equal(s.bag.flower,1);
 s=play(s,{text:'Go to Apartment 17',mode:'do'}).s;assert.equal(s.place,'market');
 assert.equal(atShop(s),false);restore(s);
});
test('Directions to a renamed place update and deleting an invitation does not leave a broken choice',()=>{
 let s=start(setting(),'work',[id]);
 assert.equal(propose(s,id,{key:site,name:s.config.locations[site]},'player'),true);
 s=restore(change(s,site,{kind:'park',name:'Juniper Park'}));
 assert.equal(s.invite.site.name,'Juniper Park');
 const deleted=remove(s,site);
 assert.equal(deleted.invite,undefined);restore(deleted);
 activate(s.config);decide(s,true);assert.ok(s.trip);assert.throws(()=>remove(s,site),/trip/);
 assert.throws(()=>remove(s,'work'),/trip/);s=restore(remove(s,'docks'));
 assert.ok(s.trip);stepTrip(s,true);assert.equal(s.place,site);restore(s);
});
test('Removing a social destination unlinks the two characters without changing their previous encounter or schedules elsewhere',()=>{
 let s=start();
 for(const [a,b] of [[id,other],[other,id]])s.people[a].life.meeting={other:b,time:1125,place:'park',status:'planned'};
 const prev=structuredClone(s.people[id].life.plans);
 s=restore(remove(s,'park'));
 for(const k of [id,other])assert.equal(s.people[k].life.meeting,undefined);
 if(prev[0].loc!=='park')assert.deepEqual(s.people[id].life.plans,prev);
 advance(s,1440*4,false);restore(s);
});
test('User room edits survive layout changes. A retired standard room sends only its visitors to the entrance',()=>{
 let s=start(setting(),'work',[id]);
 s.config=editRoom(s,'work','lecture',{title:'Glazing classroom',description:'Rows of small blue cups.'}).cfg;
 const a=bookAt(s,'work','lecture'),b=bookAt(s,'work','library',370);
 s.room='library';
 s=restore(change(s,'work',{name:'Rosemary Flats',kind:'apartment',members:[other]}));
 assert.equal(s.room,'main');assert.equal(roomTitle(s,'work','lecture'),'Glazing classroom');
 assert.equal(s.people[id].arrangements[0].room,a.room);
 assert.equal(s.people[id].arrangements[1].room,'main');
 assert.equal(roomNotes(s,'work','lecture'),'Rows of small blue cups.');
 assert.equal(s.config.cast[id].base,'');
 assert.equal(activity(id,s.time,s)[2],'Visiting'); // A guest already invited into this scene can stay.
 assert.notEqual(activity(id,s.time+100,s)[1],'work');
 s.config=editRoom(s,'work','lecture',null).cfg;reconcileRooms(s);restore(s);
 assert.equal(s.people[id].arrangements[0].room,'main');
});
test('Edited and retired places survive repeated world generation. Imported maps cannot forge an address, retirement or plan',()=>{
 let s=start();
 s=change(s,'landmark',{kind:'apartment',name:'Rose Lane 22',members:[id],description:'Frosted glass.'});
 s=remove(s,'park');
 for(let i=0;i<2;i++)generateWorld(s.config,s.config.answers);
 s=restore(s);assert.equal(s.config.locations.landmark,'Rose Lane 22');assert.equal(s.config.atlas.descriptions.landmark,'Frosted glass.');
 assert.equal(homeOf(s.config,id),'landmark');assert.ok(!placeKeys(s.config).includes('park'));
 const bad=change=>{const next=structuredClone(s);change(next);assert.throws(()=>restore(next));};
 bad(t=>t.config.atlas.removed.push('site1'));bad(t=>t.config.atlas.removed.push('park'));
 bad(t=>t.config.atlas.kinds.landmark='unknown');bad(t=>t.config.atlas.kinds.site1='market');
 bad(t=>t.config.locations.park='Ghost address');bad(t=>t.config.atlas.playerHome='docks');
 bad(t=>t.config.cast[id].base='landmark');
 bookAt(s,site);s=restore(remove(s,site));
 bad(t=>t.people[id].arrangements[0].status='confirmed');
 bad(t=>t.people[id].arrangements[0].place='docks');
});
test('The original three-place save keeps its story, cast and clock, even after deleting the location of the next clue',async()=>{
 const {demo}=await import('./legacy.mjs');
 const {editableMap}=await import('../dist/settings.js');
 for(const removed of ['docks','market','tavern']){
   const before=demo();before.bag.key=1;before.quest.stage=2;
   const cfg=editableMap(before.config);
   assert.deepEqual(placeKeys(cfg),['tavern','market','docks']);
   let s=restore(applyMapChange(before,removePlace(cfg,removed),{key:removed,removed:true}));
   assert.equal(s.time,before.time);assert.equal(s.quest.stage,2);assert.ok(!s.quest.free);
   assert.equal(before.config.atlas,undefined);
   const to=removed==='docks'?'tavern':'docks';
   if(s.place!==to)travel(s,to);
   s=play(s,{text:'Open the brass box',mode:'do'}).s;
   assert.equal(s.bag.receipt,1);
   advance(s,2000,true);restore(s);
   const branch=buildScene(s.config,{...sceneDefaults(s.config),kind:'letter'});
   assert.ok(spots[branch.place]);restore(branch);
 }
});
test('A room from an older save becomes the only bedroom when a landmark converts to a private apartment',()=>{
 let s=start(setting(),site,[]);
 s.rooms={[site]:[['area1','Bedroom','Rain patters on the sloping roof.']]};
 s.room='area1';bookAt(s,site,'area1');s=restore(s);
 s=restore(change(s,site,{name:'Juniper 402',kind:'apartment',members:[id]}));
 assert.equal(s.rooms,undefined);
 assert.equal(areas(s).filter(([,n])=>n==='Bedroom').length,1);
 assert.equal(roomTitle(s),'Bedroom');assert.equal(roomNotes(s),'Rain patters on the sloping roof.');
 assert.ok(!areas(s).some(([key])=>key==='bedroom'));
 const fresh=buildScene(s.config,{...sceneDefaults(s.config),time:'23:30',place:site,guests:[]});
 assert.equal(areas(fresh).filter(([,n])=>n==='Bedroom').length,1);
 fresh.room='area1';assert.deepEqual(present(fresh),[id]);restore(fresh);
});
test('Converting a magical district into a regular apartment keeps the address when magic is switched off',()=>{
 const cfg=setting('arcane');assert.ok(cfg.locations.veil);
 const s=change(start(cfg),'veil',{kind:'apartment',name:'Fern Studio',members:[id]});
 s.config.magic=false;generateWorld(s.config,s.config.answers);
 assert.ok(placeKeys(s.config).includes('veil'));
 assert.equal(homeOf(s.config,id),'veil');assert.equal(planPlace(s,'Meet at Fern Studio').place,'veil');
 assert.equal(placeKind(s.config,'veil'),'apartment');restore(s);
});
test('The active speaker receives the updated place description. An unrelated phone contact cannot read that room or address',async()=>{
 const {localDialogue}=await import('../dist/local-dialogue.js');
 let s=start(setting(),site,[id]);
 const detail='Sunset filters through an apricot curtain beside the piano.';
 s=change(s,site,{name:'Juniper Suite',kind:'apartment',members:[id],description:detail});
 const inRoom=play(s,{text:'Where did you get that curtain?',target:id},Math.random,true);
 const body=JSON.parse(inRoom.requests[0].prompt[1].content);
 assert.equal(body.placeDetails,detail);assert.equal(body.place,'Juniper Suite');
 assert.equal(body.yourHome.name,'Juniper Suite');
 assert.match(JSON.stringify(localDialogue(body)),/apricot curtain/);
 const remote=play(s,{sms:{id:other,text:'How is your day going?'}},Math.random,true);
 const away=remote.requests.find(r=>r.id===other);assert.ok(away);
 const reply=JSON.parse(away.prompt[1].content);
 assert.doesNotMatch(JSON.stringify(reply),/apricot curtain|Juniper Suite/);
 assert.equal(reply.place,s.config.locations.market);
 assert.equal(reply.placeDetails,s.config.atlas.descriptions.market);
});
test('Going home follows a move even when the previous address is named Home',()=>{
 let s=start(setting(),'park',[]);
 s=change(s,'home',{name:'Home',kind:'home',members:[id]});
 s=change(s,site,{name:'Dawn Terrace',kind:'apartment',members:[other],livesHere:true});
 assert.equal(homeReference(s.config,'Go home',id).key,site);
 assert.equal(homeReference(s.config,'I am at home',id,'npc').key,'home');
 const there=play(s,{text:'Go home',mode:'do'}).s;
 assert.equal(there.place,site);
});
