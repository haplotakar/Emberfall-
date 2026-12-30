import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson,activate} from '../dist/settings.js';
import {fillWorld,generateWorld,placeArt,placeKeys} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {activity,advance,present,moveRoom,travel,knock} from '../dist/world.js';
import {areas,areaKey,roomTitle,actorRoom,editRoom,reconcileRooms,roomNotes,roomMove} from '../dist/rooms.js';
import {makeSite,registerSite,classifyPlace,offerSite} from '../dist/discovery.js';
import {setHousehold,homeOf,household,suggestedAddress,homeReference,residence} from '../dist/residences.js';
import {canMeet,meet} from '../dist/encounters.js';
import {book} from '../dist/plans.js';
import {planPlace} from '../dist/plan-language.js';
import {dial,endCall} from '../dist/phone.js';
import {decide,stepTrip} from '../dist/journey.js';
import {readSave} from '../dist/store.js';
import {play,suggestions} from '../dist/engine.js';
import {replaceLine} from '../dist/provider.js';
import {localDialogue} from '../dist/local-dialogue.js';
const k='guest0',j='guest1',apt='site1',house='site2';
const config=(preset='modern')=>{
 let cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',home:'My apartment',household:'I live alone',people:'Nobody yet'}));
 cfg.player.name='Ren Hayashi';cfg.dice='story';cfg.encounters='natural';
 for(const [i,name] of ['Kaede Ito','Jin Mori'].entries())cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:['modern','arcane'].includes(cfg.preset),name,age:25,base:'work',role:'Artist',goal:'social',relation:'friend',resides:false,routine:'day'};
 cfg=registerSite(cfg,makeSite(cfg,'University Heights 402','apartment')).cfg;
 cfg=registerSite(cfg,makeSite(cfg,'Rose Arbor','home')).cfg;
 cfg=setHousehold(cfg,apt,[k]);return setHousehold(cfg,house,[j]);
};
function start({cfg=config(),time='19:50',place='market',guests=[],line=''}={}){
 return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place,time,guests,closed:false,...(line?{contactMode:'text',contactId:k,contactLine:line}:{})});
}
const restore=s=>readSave(JSON.stringify(s));
const act=(s,text)=>play(s,{text,mode:'do'}).s;
const talk=(s,text,target=k,model=true)=>play(s,{text,target},Math.random,model);
const sms=(s,text,id=k,model=true)=>play(s,{sms:{id,text}},Math.random,model);
const ctx=r=>JSON.parse(r.requests[0].prompt[1].content);
const reply=(r,text)=>{replaceLine(r.s,r.requests[0],text,{backend:'openrouter',model:'test/dialogue'});return r.s;};
function apply(s,place,id,change){
 const edit=editRoom(s,place,id,change);s.config=edit.cfg;reconcileRooms(s);activate(s.config);return edit.room;
}
test('Home and apartment are independent place types across all four settings',()=>{
 for(const [place,kind] of [['Rose Cottage','home'],['Mori’s House','home'],['Moss Apartment','apartment'],['Hanami Flat','apartment'],['Crane Tea House','tavern'],['Lotus Bathhouse','landmark']])assert.equal(classifyPlace(place),kind);
 for(const preset of ['modern','arcane','isekai','fantasy']){
   const cfg=config(preset),s=start({cfg});
   assert.equal(homeOf(cfg,'player'),'home');assert.equal(homeOf(cfg,k),apt);
   assert.deepEqual(household(cfg,house),[j]);
   assert.equal(placeArt(cfg,apt),placeArt(cfg,'home'));
   assert.equal(roomTitle(s,apt,'main'),'Front door');
   assert.ok(areas(s,apt).some(([id])=>id==='balcony'));
   assert.ok(areas(s,house).some(([id])=>id==='yard'));
   assert.equal(areas(s,'home')[0][1],'Living room');
   assert.equal(suggestedAddress(cfg,'apartment',[k]),'Kaede Ito’s Apartment');
   assert.ok(!['home','apartment'].includes(offerSite(cfg).kind));restore(s);
 }
});
test('One move updates a household without changing the original configuration or player address',()=>{
 const original=config();const cfg=setHousehold(original,apt,[j,k]);
 assert.equal(homeOf(original,j),house);assert.equal(homeOf(cfg,j),apt);assert.deepEqual(household(cfg,house),[]);
 const withPlayer=setHousehold(cfg,'home',[j]);
 assert.equal(withPlayer.cast[j].resides,true);assert.equal(homeOf(withPlayer,j),'home');assert.equal(homeOf(withPlayer,k),apt);
 const empty=setHousehold(withPlayer,apt,[]);assert.equal(homeOf(empty,k),null);
 assert.equal(homeOf(setHousehold(withPlayer,house,[j]),j),house);
 assert.throws(()=>setHousehold(cfg,'park',[k]));assert.throws(()=>setHousehold(cfg,apt,['absent']));
 const before=cfg.locations[apt];generateWorld(cfg,cfg.answers);assert.equal(cfg.locations[apt],before);assert.equal(homeOf(cfg,k),apt);
 cfg.cast[k].name='Kaede Mori';assert.equal(homeOf(cfg,k),apt);
 const corrupt=start({cfg});corrupt.config.cast[k].homeKey='park';assert.throws(()=>restore(corrupt),/Invalid save/);
});
test('Residents follow their schedules. A knock never summons strangers, sleepers or someone at work',()=>{
 let s=start({time:'10:30',place:apt});
 assert.equal(activity(k,s.time,s)[1],'work');
 assert.equal(canMeet(s),false);assert.equal(meet(s,'Meet someone new',true),null);assert.equal(Object.keys(s.people).length,2);
 assert.ok(suggestions(s).some(t=>t.label==='Knock'));
 const before=s.time;s=act(s,'Knock on the door');assert.equal(s.time,before+1);assert.match(s.log.at(-1).text,/No one answers/);assert.deepEqual(present(s),[]);
 advance(s,1190-s.time,false);assert.equal(activity(k,s.time,s)[1],apt);assert.equal(actorRoom(s,k,s.time,apt),'living');assert.deepEqual(present(s),[]);
 const result=play(s,{text:'*I ring the doorbell*'},Math.random,true);
 assert.equal(result.requests.length,0);s=restore(result.s);assert.deepEqual(present(s),[k]);
 assert.ok(!suggestions(s).some(t=>t.label==='Knock'));assert.ok(moveRoom(s,{room:'living'},k));
 assert.deepEqual(present(s),[k]);assert.equal(roomTitle(s),'Living room');
 assert.ok(moveRoom(s,{room:'kitchen'}));assert.deepEqual(present(s),[]);
 s=start({time:'23:40',place:apt});assert.equal(actorRoom(s,k,s.time,apt),'bedroom');knock(s);assert.deepEqual(present(s),[]);
 assert.equal(activity(k,s.time,s)[1],apt);assert.equal(activity(j,s.time,s)[1],house);
});
test('My, your, mine, come over and named addresses follow the speaker and never default an unknown address to mine',()=>{
 const cfg=config();
 for(const [who,line,expected] of [['player','Can I come over?',apt],['npc','Come over!',apt],['player','Let’s head to your place.',apt],
 ['npc','Want to come to my apartment?',apt],['npc','Can I come over?', 'home'],['player','Come over to my apartment','home'],['npc','Meet me at yours','home'],
 ['npc','Meet me at mine',apt],['player','Let’s meet at Jin’s house',house],['player',"At Kaede Ito's flat",apt],['player','Meet me at Rose Arbor',house]]){
   const s=start({cfg});assert.equal(planPlace(s,line,false,null,k,who).place,expected,line);
 }
 const other=setHousehold(cfg,apt,[]);assert.ok(homeReference(other,'to your place',k).unmapped);
 assert.ok(planPlace(start({cfg:other}),'Meet me at your apartment at 6',false,null,k,'player').unmapped);
 cfg.cast[j].name='Kaede Mori';assert.ok(homeReference(cfg,'to Kaede’s house',null).unmapped);
 assert.equal(homeReference(cfg,'to Kaede Mori’s house',null).key,house);
 assert.equal(homeReference(cfg,'What is your favorite place?',k),null);
});
test('Player actions, map taps and trips with an invited resident use separate addresses',()=>{
 let s=start();s=act(s,'I go to Kaede’s apartment');assert.equal(s.place,apt);
 s=act(s,'I go home');assert.equal(s.place,'home');
 s=act(s,'I go to Jin’s house');assert.equal(s.place,house);
 s=play(s,{text:'Go to University Heights 402',mode:'do',routeKey:apt}).s;assert.equal(s.place,apt);
 s=start({guests:[k]});
 const t=talk(s,'Let’s go to your apartment.');assert.equal(t.s.invite,undefined);
 assert.equal(ctx(t).proposedTrip.to,s.config.locations[apt]);assert.equal(ctx(t).outcome,undefined);
 s=reply(t,'“Yes, let’s.”');
 assert.equal(s.invite?.site.key,apt);assert.equal(s.place,'market');assert.equal(s.trip,undefined);
 assert.ok(decide(s,true,'On foot'));stepTrip(s,true);assert.equal(s.place,apt);assert.deepEqual(present(s),[k]);
 s=start({guests:[k]});s=reply(talk(s,'Where should we head next?'),'“Come over to my place?”');
 assert.equal(s.invite?.site.key,apt);decide(s,false);assert.equal(s.place,'market');
 s=start();s=play(s,{text:'(I could go to Kaede’s place.)'}).s;assert.equal(s.place,'market');assert.ok(!s.invite);
});
test('An invitation in a text or call is a map link, never a joint trip or an automatic move',()=>{
 let s=start({time:'11:00',line:'Come over to my apartment at 7 PM?'});
 assert.equal(s.phone.book[0].visitPlace,apt);assert.equal(s.people[k].proposal.place,apt);
 s=restore(sms(s,'Yes, see you then.',k,false).s);
 const plan=s.people[k].arrangements[0];assert.equal(plan.place,apt);assert.equal(plan.time,1140);
 assert.equal(s.invite,undefined);assert.equal(s.place,'market');
 s=start({time:'11:00'});s=reply(sms(s,'Any ideas about dinner?'),'Want to come over to my place at 7 PM?');
 assert.equal(s.phone.book.at(-1).visitPlace,apt);assert.ok(!s.trip&&!s.invite);
 assert.ok(dial(s,k,true));s=reply(talk(s,'Where shall we have tea?'),'Come over to mine.');
 assert.equal(s.log.filter(r=>r.channel==='call').at(-1).visitPlace,apt);
 assert.ok(endCall(s));s=restore(s);assert.equal(s.place,'market');assert.ok(!s.invite&&!s.trip);
 s=start();s=reply(sms(s,'Where shall we eat?'),"Don't come over to my place.");
 assert.equal(s.phone.book.at(-1).visitPlace,undefined);
});
test('Both dialogue paths know the active character’s address, without a directory of strangers’ homes',()=>{
 const s=start({time:'10:30'}),r=sms(s,'Where do you live?'),body=ctx(r);
 assert.equal(body.yourHome.name,s.config.locations[apt]);assert.equal(body.yourHome.sharedWithPlayer,false);
 assert.ok(!body.neighborhood[house]&&!body.neighborhood[apt]&&!body.neighborhood.home);assert.doesNotMatch(JSON.stringify(body),/Rose Arbor/);
 assert.match(JSON.stringify(localDialogue(body,'Keep it short.')),/University Heights 402/);
 assert.match(sms(s,'Where do you live?',k,false).s.phone.book.at(-1).text,/University Heights 402/);
});
test('Each place supports its own edited arrival, interior rooms, recovery and a new independent scene',()=>{
 let s=start();
 for(const key of placeKeys(s.config)){
   const id=apply(s,key,null,{title:'Reading nook',description:'The paper smells like cedar at '+key+'.'});
   assert.equal(id,'area1');assert.ok(areas(s,key).some(([id])=>id==='area1'));
   apply(s,key,'main',{title:'Welcome mat',description:'Soft green wool.'});
   assert.equal(roomTitle(s,key,'main'),'Welcome mat');
   assert.throws(()=>apply(s,key,'main',null));assert.throws(()=>apply(s,key,null,{title:'READING NOOK'}));
 }
 s=restore(s);const fresh=start({cfg:s.config,place:house});
 assert.equal(roomNotes(fresh,house,'area1'),'The paper smells like cedar at site2.');
 assert.equal(roomTitle(fresh,apt,'main'),'Welcome mat');
 assert.equal(roomMove(fresh,'Go to the reading nook').room,'area1');
 assert.ok(moveRoom(fresh,{room:'area1'}));assert.match(fresh.log.at(-1).text,/cedar at site2/);
 travel(fresh,apt);assert.match(fresh.log.at(-1).text,/Soft green wool/);
 const one=structuredClone(fresh);apply(fresh,apt,'area1',{title:'Art studio',description:'Paint and clay.'});
 assert.equal(roomTitle(one,apt,'area1'),'Reading nook');assert.equal(roomTitle(fresh,house,'area1'),'Reading nook');
 generateWorld(fresh.config,fresh.config.answers);assert.equal(roomTitle(fresh,apt,'area1'),'Art studio');
});
test('Renaming honors existing plans, visits and dialogue. Deletion reconciles them and default rooms can be restored',()=>{
 let s=start({place:apt,guests:[k]});assert.ok(moveRoom(s,{room:'kitchen'},k));
 const a=book(s,k,{place:apt,room:'kitchen',time:s.time+120,title:'Dinner'});assert.equal(a.kind,'confirmed');
 apply(s,apt,'kitchen',{title:'Tea room',description:'A paper crane hangs over the kettle.'});
 assert.equal(roomTitle(s),'Tea room');assert.equal(areaKey(s),'kitchen');assert.equal(a.a.room,'kitchen');assert.deepEqual(present(s),[k]);
 const body=ctx(talk(s,'How do you make tea?'));assert.equal(body.room,'Tea room');assert.match(body.roomDetails,/paper crane/);
 assert.equal(planPlace(s,'Meet in the tea room at your place',true,null,k,'player').room,'kitchen');
 apply(s,apt,'kitchen',null);s=restore(s);
 assert.equal(areaKey(s),'main');assert.equal(s.people[k].visit.room,'main');assert.equal(s.people[k].arrangements[0].room,'main');
 assert.ok(!areas(s).some(([id])=>id==='kitchen'));apply(s,apt,'kitchen','restore');assert.equal(roomTitle(s,apt,'kitchen'),'Kitchen');
 const id=apply(s,apt,null,{title:'Art room'});const other=apply(s,apt,null,{title:'Reading nook'});
 apply(s,apt,id,null);assert.equal(roomTitle(s,apt,other),'Reading nook');
 assert.equal(apply(s,apt,null,{title:'Plant room'}),id);assert.equal(roomTitle(s,apt,other),'Reading nook');
 restore(s);
});
test('Legacy extra rooms can be edited. Malformed rooms are rejected and room limits are local to a place',()=>{
 let s=start({place:'work'});s.rooms={work:[['area1','Ceramics studio','Fresh clay.']]};s.room='area1';
 s=restore(s);assert.equal(roomTitle(s),'Ceramics studio');
 apply(s,'work','area1',{title:'Pottery lab',description:'A well used kiln.'});assert.ok(!s.rooms);
 assert.equal(roomTitle(restore(s)),'Pottery lab');
 for(let n=2;n<=24;n++)apply(s,'work',null,{title:'Studio '+n});
 assert.throws(()=>apply(s,'work',null,{title:'Attic'}),/24/);
 apply(s,apt,null,{title:'Attic'});restore(s);
 const invalid=structuredClone(s);invalid.config.atlas.roomEdits[apt].main=null;assert.throws(()=>restore(invalid),/Invalid save/);
 for(const id of ['area25','unknown','area0']){const bad=structuredClone(s);bad.config.atlas.roomEdits[apt][id]=['Bad','Room'];assert.throws(()=>restore(bad),/Invalid save/);}
});

test('After a knock only an actual invitation can lead to a joint entry, including a changed decision on retry',()=>{
 let s=start({place:apt});knock(s);apply(s,apt,'living',{title:'Window lounge',description:'Plants on the sill.'});
 const r=talk(s,'May I come in?');assert.equal(ctx(r).proposedTrip.to,'Window lounge');assert.ok(!r.s.invite);
 s=reply(r,'“Not today. I’m busy.”');assert.ok(!s.invite);
 s=reply(r,'“Of course. Come on in.”');assert.equal(s.invite.site.room,'living');
 s=reply(r,'“Actually, I can’t today.”');assert.ok(!s.invite);
 s=reply(r,'“Sure.”');assert.equal(s.invite.site.room,'living');
 s=restore(s);assert.equal(areaKey(s),'main');assert.ok(decide(s,true));assert.equal(roomTitle(s),'Window lounge');
 assert.deepEqual(present(s),[k]);assert.equal(s.trip,undefined);
});
test('Clear refusals leave the map still. Suggestions and named custom rooms travel with the right person',()=>{
 let s=start({guests:[k]});const r=talk(s,'Shall we walk to your apartment together?');
 s=reply(r,'“I’d rather stay here today.”');assert.equal(s.invite,undefined);
 s=reply(r,'“Let’s go to the market instead.”');assert.equal(s.invite,undefined);
 s=reply(r,'“Let’s go to the park instead.”');assert.equal(s.invite.site.key,'park');
 s=reply(r,'“Sure!”');assert.equal(s.invite.site.key,apt);assert.equal(s.invite.mode,'On foot');
 s=reply(r,'“I didn’t mean to agree. No.”');assert.equal(s.invite,undefined);
 apply(s,'market',null,{title:'Pottery Studio',description:'A dusty wheel.'});
 const invitation=talk(s,'Would you come with me to the Pottery Studio?');
 assert.equal(invitation.requests[0].travelRequest.site.room,'area1');
 assert.equal(invitation.s.log.filter(r=>r.who==='you').at(-1).placeOffer,undefined);
 s=reply(invitation,'“Yes!”');assert.ok(decide(s,true));assert.equal(s.place,'market');assert.equal(areaKey(s),'area1');
});
test('An ordinary stop by the café never gets reinterpreted as a private invitation',()=>{
 const s=start();
 assert.equal(homeReference(s.config,'Stop by the café please.',k,'npc'),null);
 assert.equal(homeReference(s.config,'Feel free to drop by tonight.',k,'npc').key,apt);
 assert.equal(!!homeReference(s.config,'Have you been to the tea house?',k,'player'),false);
});
