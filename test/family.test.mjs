import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,context,say,text} from './decision-scene.mjs';
import {familyCards,generateRelative,familyTypes,addRelative,familyDesign} from '../dist/family.js';
import {generatePast,checkPast,pastFacts,yearLimit} from '../dist/shared-past.js';
import {withScenePast} from '../dist/past-ui.js';
import {homeOf,household} from '../dist/residences.js';
import {roomDefaults} from '../dist/rooms.js';
import {playerStage,hasNumber,knownToPlayer} from '../dist/connections.js';
import {titleAnswer,roleNote} from '../dist/relationship-titles.js';
import {setGender} from '../dist/names.js';
import {initialCards,addToScene,prepareCast,bundleDefaults} from '../dist/world-cast.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {connectionAnswer,castKnowledge,linksOf,applyConnection,matchesScene,blocksRomance,validateLinks} from '../dist/cast-links.js';
import {pastRelationship} from '../dist/relationship-history.js';
import {peerExchange} from '../dist/peer-bonds.js';
import {activate} from '../dist/settings.js';
import {writeCharacter} from '../dist/card-file.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {phoneReply} from '../dist/phone.js';
import {savePlace} from '../dist/map-changes.js';
const d='guest2';
function world(extra={}){
 const s=city({target:1000,guests:[a],seed:414,...extra});
 s.config.cast[a].name='Kaede Kuroda';s.config.cast[a].age=21;
 s.config.player.age=23;
 setGender(s.config.player,'Male');
 activate(s.config);return s;
}
function options(cfg,anchor=familyCards(cfg)[0].worldKey,role='mother'){
 const base=anchor==='player'?cfg.player:familyCards(cfg).find(c=>c.worldKey===anchor);
 const card=generateRelative(cfg,base,role,'fixed-family-'+role);
 const past=generatePast(cfg,base,card,yearLimit(base,card),role,11);
 return {card,anchor,role,past,address:'apartment',name:'Kuroda Apartment'};
}
const launch=(cfg,guests=[])=>buildScene(cfg,{...sceneDefaults(cfg),time:'10:11',kind:'daily',title:'At home',place:'home',guests,romance:'natural'},null,true);
test('a friend’s mother is an independent adult, linked both ways with her own home and offstage schedule',()=>{
 const s=world(),cfg=s.config,original=structuredClone(s),opts=options(cfg);
 opts.notes='Kaede won a prize under a pen name.';
 const x=addRelative(s,opts),mother=x.people[d],kid=x.people[a],member=x.config.cast[d],key=homeOf(x.config,d);
 assert.deepEqual(s,original);
 assert.equal(x.time,s.time);assert.equal(x.turn,s.turn);assert.deepEqual(x.log,s.log);
 assert.equal(x.scene.guests.includes(d),false);assert.equal(member.sceneOnly,true);
 assert.equal(initialCards(x.config).length,2);assert.ok(!hasNumber(x,d)&&!knownToPlayer(mother));
 assert.ok(!mother.visit&&!mother.dating);assert.ok(member.age>=39);assert.match(member.name,/ Kuroda$/);
 assert.ok(member.appearance&&member.personality&&member.sample&&member.look);
 assert.equal(x.config.locations[key],'Kuroda Apartment');
 assert.deepEqual(household(x.config,key),[d]);assert.ok(roomDefaults(x.config,key).length>3);
 assert.equal(mother.castTies[a].label,'my daughter');assert.equal(kid.castTies[d].label,'my mother');
 assert.match(mother.castTies[a].knows,/prize/);
 assert.ok(!JSON.stringify(kid).includes('pen name'));
 assert.deepEqual(mother.life.connections[a],kid.life.connections[d]);assert.ok(blocksRomance(mother,a));
 assert.ok(mother.castTies[a].past.events.length>=8);
 assert.notEqual(mother.castTies[a].past,kid.castTies[d].past);
 assert.deepEqual(mother.castTies[a].past,kid.castTies[d].past);
 assert.equal(mother.castTies[a].past.events[0].ago,21);
 assert.equal(mother.castTies[a].past.events.at(-1).ago,0);
 for(let i=0;i<60;i++){x.time+=1440;peerExchange(x,d,a,3);}
 assert.equal(mother.life.connections[a].stage,3);
 assert.deepEqual(saved(x).people[d].castTies,mother.castTies);
});
test('player family gets an explicit title, can share the home, and has no dating eligibility or automatic phone number',()=>{
 const s=world(),cfg=s.config,opts=options(cfg,'player','father');
 opts.address=homeOf(cfg,'player');
 const x=saved(addRelative(s,opts)),c=x.config.cast[d],p=x.people[d];
 assert.equal(playerStage(p,c),'Father');assert.equal(p.relation,'family');
 assert.ok(p.noRomance);assert.ok(!p.dating);assert.ok(!hasNumber(x,d));
 assert.equal(homeOf(x.config,d),homeOf(cfg,'player'));assert.ok(p.knownName);
 assert.equal(c.playerPast.years,23);
 assert.match(roleNote(x,d),/father.*son/);assert.match(titleAnswer(x,d,'Are you my dad?'),/father/);
 assert.match(titleAnswer(x,d,'Who am I to you?'),/my son/);
 assert.equal(pastRelationship(x,d),undefined);
 assert.deepEqual(p.castTies,undefined);
 assert.ok(!writeCharacter(c).includes('playerPast'));
});
test('each selected person receives their own years, events and private notes, with no third-party inference',()=>{
 const s=world(),cfg=s.config,o=options(cfg),cards=familyCards(cfg);
 o.card.name='Ayako Kuroda';o.other=[
   {key:cards[1].worldKey,kind:'coworkers',past:generatePast(cfg,cards[1],o.card,4),notes:'Faye used a borrowed name.',quiet:true},
   {key:'player',kind:'neighbors',past:generatePast(cfg,cfg.player,o.card,12)}];
 const x=saved(addRelative(s,o)),p=x.people[d],c=x.config.cast[d];
 assert.equal(c.playerPast.years,12);assert.equal(p.castTies[a].past.years,21);
 assert.equal(p.castTies[b].past.years,4);assert.equal(p.castTies[b].label,'my coworker');
 assert.equal(x.people[b].castTies[d].knows,'');
 assert.ok(!x.people[b].castTies[a]);
 assert.ok(!JSON.stringify(x.people[a]).includes('borrowed name'));
 assert.equal(connectionAnswer(x,d,'Who is Faye?',false),undefined);
 assert.match(connectionAnswer(x,d,'How long have you known Kaede?',true),/21 years/);
 assert.match(connectionAnswer(x,d,'How long have you known me?',true),/12 years/);
 assert.throws(()=>addRelative(s,{...o,other:[o.other[0],o.other[0]]}),/different/);
});
test('defaults bring a house into a new timeline once, independent of card order, site reuse, and previous scenes',()=>{
 const s=world(),cfg=s.config,o=options(cfg),original=structuredClone(cfg);
 const {cards,design}=familyDesign(cfg,o);
 assert.deepEqual(original,cfg);assert.ok(design.homePlan);
 const bundle=saved(bundleDefaults(s,cards));
 const old=savePlace(cfg,null,{name:'Different house',kind:'home',members:[]}).cfg;
 const setup=prepareCast(old,[...bundle.defaultCast].reverse(),true);
 const x=saved(launch(setup.config));
 const id=Object.keys(x.config.cast).find(k=>x.config.cast[k].worldKey===o.card.worldKey);
 assert.equal(x.config.locations.site1,'Different house');
 assert.equal(homeOf(x.config,id),'site2');
 assert.ok(Object.values(x.people[id].castTies).some(t=>t.label==='my daughter'&&t.past.years===21));
 const next=prepareCast(x.config,cards,true);
 assert.equal(Object.keys(next.config.atlas.extra).length,2);
 const first=addToScene(s,design,cards);
 assert.equal(first.config.locations[homeOf(first.config,d)],o.name);
 assert.equal(first.people[a].castTies[d].label,'my mother');
 assert.equal(s.people[a].castTies,undefined);
 const conflict=savePlace(cfg,null,{name:o.name,kind:'home',members:[]}).cfg;
 assert.throws(()=>addToScene({...s,config:conflict},design,cards),/different place/);
 assert.equal(prepareCast(conflict,cards,true).skipped.length,1);
});
test('a timeline never extends beyond a life, uses bounded ordered dates, and keeps an infant’s account secondhand',()=>{
 const cfg={preset:'fantasy'},p={name:'Rio',age:10000},c={name:'Elle',age:20000};
 for(const age of [18,21,22,34,99,10000]){
    p.age=age;
    for(const years of [0,1,2,3,4,5,8,16,17,18,age]){
      const past=generatePast(cfg,p,c,years,'friends',10);
      assert.deepEqual(past,generatePast(cfg,p,c,years,'friends',10));
      checkPast(past,p,c);
      assert.ok(past.events.length<=12&&past.events.length>0);
      assert.equal(past.events[0].ago,years);assert.equal(past.events.at(-1).ago,0);
      assert.equal(new Set(past.events.map(e=>e.ago)).size,past.events.length);
      assert.doesNotMatch(JSON.stringify(past),/phone|ticket|train|bus /);
      if(age===years)assert.equal(pastFacts(past,p,c,false,'What is the earliest memory?').memories[0].source,'family story');
    }
 }
 for(const bad of [-2,10001,NaN,1.1])assert.throws(()=>generatePast(cfg,p,c,bad),/whole number/);
});
test('valid roles work in all four settings, respect age gaps and never copy hidden identities',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
    const s=world({preset}),cfg=s.config,c=cfg.cast[a];Object.assign(c,{hidden:true,species:'Dragon',age:48});
    for(const role of Object.keys(familyTypes(c))){
       const o=options(cfg,undefined,role),r=familyDesign(cfg,o);
       assert.equal(r.card.species,'Human');
       assert.ok(r.card.age>=18&&r.card.age<=99999);
       assert.equal(r.links.length,1);
       if(['daughter','son'].includes(role))assert.ok(r.card.age<=c.age-18);
       if(role==='mother')assert.equal(r.links[0].familyRoles[1],'my mother');
       if(role==='father')assert.equal(r.links[0].familyRoles[1],'my father');
    }
 }
});
test('a live edit never resets dating or trust, invents a proposal, changes defaults, or retains stale model retries',()=>{
 const s=world({relation:'partner'}),original=structuredClone(s),past={years:12,events:[{ago:3,text:'Yes, I would love to be your girlfriend.'}]};
 const next=withScenePast(s,a,'player',past);
 assert.deepEqual(s,original);assert.equal(next.lastReply,undefined);
 assert.equal(next.people[a].trust,s.people[a].trust);
 assert.equal(playerStage(next.people[a],next.config.cast[a]),'Girlfriend');
 assert.ok(!pastRelationship(next,a));
 const x=addRelative(next,options(next.config));
 const newHistory=withScenePast(x,d,a,past);
 assert.deepEqual(newHistory.people[a].castTies[d].past,past);
 assert.deepEqual(newHistory.people[d].castTies[a].past,past);
 assert.notEqual(newHistory.people[d].castTies[a].past,x.people[d].castTies[a].past);
 assert.deepEqual(saved(newHistory).people[d].castTies[a].past,past);
 const removed=withScenePast(newHistory,d,a);
 assert.equal(removed.people[d].castTies[a].past,undefined);assert.equal(removed.people[a].castTies[d].past,undefined);
 const ordinary=world();
 assert.equal(pastRelationship(withScenePast(ordinary,a,'player',past),a),undefined);
});
test('bad dates, mismatched records, invalid homes and misleading relatives cannot enter a save',()=>{
 const s=world(),o=options(s.config);
 const x=addRelative(s,o);
 for(const change of [
   s=>s.people[d].castTies[a].past.years=70,
   s=>s.people[d].castTies[a].past.events[0].text='Something only one of them knows.',
   s=>s.people[a].castTies[d].past.events[0].ago=-1,
   s=>s.config.cast[d].playerPast={years:1,events:[{ago:2,text:'early'}]},
   s=>s.config.cast[d].homePlan={id:'h',name:'Tea Room',kind:'market',description:''}
 ]){
   const bad=structuredClone(x);change(bad);assert.throws(()=>saved(bad));
 }
 assert.throws(()=>addRelative(s,{...o,card:{...o.card,age:23}}),/at least/);
 assert.throws(()=>addRelative({...s,trip:{}},o),/Finish/);
 assert.throws(()=>addRelative(s,{...o,address:'market'}),/address/);
 assert.throws(()=>addRelative(s,{...o,card:{...o.card,name:'Kaede Kuroda'}}),/already/);
});
test('relevant history reaches the intended speaker over chat, calls, text, and the on-device prompt only',()=>{
 const s=world(),cfg=s.config,o=options(cfg),card=o.card;
 o.card.name='Ayako Kuroda';o.notes='A hidden key in a pottery jar.';
 o.past={years:21,events:[
   {ago:15,text:'{b} and {a} made a blue paper heron by the red gate.'},
   {ago:8,text:'{b} and {a} watched a meteor shower.'},
   {ago:1,text:'{b} framed a landscape drawn by {a}.'}
 ]};
 o.other=[{key:'player',kind:'neighbors',past:{years:10,events:[{ago:5,text:'Ren and Ayako shared a silver umbrella.'}]}}];
 const {cards}=familyDesign(cfg,o),prepared=prepareCast(cfg,cards,true).config;
 prepared.cast[d].sharedNumber=true;
 const x=launch(prepared,[d]);
 const input='What was Kaede like when she was six? I remember a paper heron.';
 const room=context(say(x,input,true,d)),sms=context(text(x,input,true,d));
 for(const r of [room,sms]){
   const k=r.castConnections[0];assert.equal(k.toYou,'my daughter');
   assert.equal(k.knownBeforeDay1,'21 years');
   assert.match(k.memories[0].text,/Ayako Kuroda and Kaede Kuroda/);
   assert.equal(k.memories[0].theirAge,6);
   assert.match(k.privateKnowledge,/pottery/);
   assert.equal(r.pastWithPlayer.knownBeforeDay1,'10 years');
   const short=localDialogue(r);
   assert.match(JSON.stringify(short.body),/paper heron/);
   assert.ok(Buffer.byteLength(JSON.stringify(short.body))<=7100);
 }
 assert.match(phoneReply(x,d,input,'call'),/paper heron/);
 const throughTitle=context(text(x,'What was your daughter like as a child?',true,d));
 assert.match(JSON.stringify(throughTitle.castConnections),/paper heron/);
 assert.match(connectionAnswer(x,d,'What was your daughter like as a child?',true),/paper heron/);
 const reverse=context(text(x,'What does your mother remember about that heron?',true,a));
 assert.match(JSON.stringify(reverse.castConnections),/paper heron/);
 assert.doesNotMatch(JSON.stringify(reverse),/pottery jar|silver umbrella/);
 const outsider=context(text(x,'Who is Ayako Kuroda?',true,b));
 assert.doesNotMatch(JSON.stringify(outsider),/paper heron|pottery jar|silver umbrella/);
 const group=launch(prepared,[d,b]);
 const publicAnswer=context(say(group,input,true,d));
 assert.doesNotMatch(JSON.stringify(publicAnswer),/pottery jar|silver umbrella/);
 assert.equal(connectionAnswer(x,d,'How long is the train ride with Kaede?',true),undefined);
});
test('updating the duration on a default and applying it does not reset progressed social history',()=>{
 const s=world(),o=options(s.config),{cards,design}=familyDesign(s.config,o);
 const x=addToScene(s,design,cards),[link]=linksOf(cards);
 for(let i=0;i<17;i++)peerExchange(x,a,d,1);
 x.people[a].life.contacts[d]=81;
 assert.ok(matchesScene(x,link,d,a));
 const change={...link,past:{years:11,events:[{ago:7,text:'They wrote a song together.'}]}};
 assert.ok(!matchesScene(x,change,d,a));
 const y=applyConnection(x,change);
 assert.ok(matchesScene(y,change,d,a));
 assert.deepEqual(y.people[a].life,x.people[a].life);
 assert.equal(y.people[a].castTies[d].past.years,11);
 assert.ok(!matchesScene(y,{...change,past:undefined},d,a));
 const invalid=structuredClone(cards);
 invalid.at(-1).castLinks[0].past.years=9999;
 assert.throws(()=>validateLinks(invalid));
});
test('family titles handle nicknames and ask for clarification when two people share one',()=>{
 const s=world(),o=options(s.config);
 o.card.name='Ayako Kuroda';
 const x=addRelative(s,o);
 assert.match(connectionAnswer(x,a,'Who is your mom?',true),/Ayako/);
 const base=x.config.cast[d],second=options(x.config,base.worldKey,'daughter');
 second.card.name='Nanami Kuroda';second.address=homeOf(x.config,d);
 const y=addRelative(x,second);
 const query='What was your daughter like as a child?';
 const records=castKnowledge(y,{witnesses:[d],id:d,input:query});
 assert.equal(records.length,2);
 assert.ok(records.every(r=>r.clarifyWhichPerson&&!r.memories));
 assert.match(connectionAnswer(y,d,query,true),/Which one/);
 const specific=castKnowledge(y,{witnesses:[d],id:d,input:'What was your daughter Nanami like as a child?'});
 assert.equal(specific[0].name,'Nanami Kuroda');assert.equal(specific[0].memories.length,2);
 assert.ok(!specific[1].memories);
});
