import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b} from './decision-scene.mjs';
import {extraPerson,activate,defaultConfig} from '../dist/settings.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {memory} from '../dist/world.js';
import {approachResident} from '../dist/encounters.js';
import {peopleHere} from '../dist/residents.js';
import {hasNumber,knownToPlayer} from '../dist/connections.js';
import {registerSite} from '../dist/discovery.js';
import {addTown} from '../dist/towns.js';
import {initialCards,defaultCard,worldId,worldKey,defaultLimit,startingCard,matchCard,inWorld,prepareCast,addToScene} from '../dist/world-cast.js';

const story=(extra={})=>city({count:1,seed:744,target:1000,...extra});
const design=(name='Rin',extras={})=>({...extraPerson(0),name,base:'work',routine:'day',goal:'social',worldKey:'design-'+name,...extras});
test('Only authored starting characters seed an unedited world, with no sample cast',()=>{
 const empty=story({count:0});
 assert.deepEqual(initialCards(empty.config),[]);
 const s=story({count:3});s.id='scene7';
 s.config.cast.guest1.generated=true;s.config.cast.guest2.sceneOnly=true;
 assert.equal(worldId(s),'scene7');s.world='group';assert.equal(worldId(s),'group');
 const cards=initialCards(s.config);
 assert.deepEqual(cards.map(c=>c.name),['Kaede']);
 assert.equal(cards[0].worldKey,worldKey(a,s.config.cast[a]));
 cards[0].name='Other';assert.equal(s.config.cast[a].name,'Kaede');
 assert.equal(prepareCast(s.config,[],true).config.cast.guest0,undefined);
 const old=defaultConfig();assert.equal(defaultLimit(old),60);
 assert.deepEqual(Object.keys(prepareCast(old,[design()],true).config.cast),['elara','marcus','nia','darius','guest0']);
});
test('Joining a running scene leaves time, memories, identity, relationships and whereabouts intact',()=>{
 const s=story({relation:'partner',guests:[a]});
 memory(s,a,'Nobody else knows about the parcel.','private',null);
 s.lastReply={index:0};const before=JSON.stringify(s);
 const card=design('Mio',{worldKey:'from-a-different-guest0',mainCharacter:true,relation:'friend',sharedNumber:true,history:'We studied music together.',wallet:{mode:'exact',units:54},mana:792,maxMana:900});
 const next=addToScene(s,card);assert.equal(JSON.stringify(s),before);
 assert.equal(next.time,s.time);assert.equal(next.turn,s.turn);
 assert.equal(next.last,s.last);assert.equal(next.lastReply,undefined);assert.deepEqual(next.log,s.log);
 assert.deepEqual(next.scene.guests,s.scene.guests);assert.equal(next.people[a].dating,true);
 assert.deepEqual(next.people[a].memories,s.people[a].memories);
 const p=next.people[b];assert.ok(p&&knownToPlayer(p)&&p.knownName===s.name&&hasNumber(next,b));
 assert.equal(p.mana,792);assert.equal(p.life.money,54);assert.equal(p.visit,undefined);
 assert.deepEqual(p.memories.map(m=>m.text),['We studied music together.']);
 assert.equal(p.life.contacts[a],38);assert.equal(next.people[a].life.contacts[b],38);
 assert.throws(()=>addToScene(next,card),/already/);
 assert.equal(saved(next).config.cast[b].mainCharacter,true);
});
test('An offstage stranger is never automatically introduced, invited or given a number',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
    const s=story({count:0,preset});
    const next=addToScene(s,design('Elle',{species:'Dragon',hidden:true,form:'Human',awareness:'unaware',maxMana:50000,mana:46000}));
    assert.equal(next.people[a].met,false);assert.ok(!knownToPlayer(next.people[a]));
    assert.ok(!next.people[a].knownName&&!hasNumber(next,a));
    assert.deepEqual(next.scene.guests,[]);assert.deepEqual(next.people[a].memories,[]);
    assert.equal(saved(next).people[a].mana,46000);
 }
});
test('A continuation preserves renamed actors. Fresh scenes take the revised card and independent bonds',()=>{
 const s=story({relation:'partner'}),cards=initialCards(s.config);
 const live=s.config.cast[a];
 live.worldKey=cards[0].worldKey;live.name='Kaede today';
 cards[0].name='Kaede later';cards[0].commitment='engaged';
 const follow=prepareCast(s.config,cards,false);
 assert.deepEqual(follow.added,[]);assert.equal(follow.config.cast[a].name,'Kaede today');
 const fresh=prepareCast(s.config,cards,true);
 const newer=buildScene(fresh.config,{...sceneDefaults(fresh.config),kind:'daily',place:'home',time:'11:00'});
 assert.equal(newer.config.cast[a].name,'Kaede later');assert.equal(newer.people[a].engagedAt,0);
 assert.equal(s.people[a].engagedAt,undefined);assert.ok(s.people[a].dating);
 assert.notEqual(newer.people[a].memories,s.people[a].memories);
 const sibling=story();sibling.config.cast[a].name='Aoi';
 const addition=prepareCast(sibling.config,cards,false);
 assert.deepEqual(addition.added,[b]);assert.equal(addition.config.cast[b].name,'Kaede later');
});
test('Different people with matching names, the player, and the 64th seat are handled without replacement',()=>{
 const s=story();
 for(const name of ['Kaede','ｋａｅｄｅ','  KAEDE ','ren']){
   assert.ok(matchCard(s.config,design(name)).reason);
   assert.equal(prepareCast(s.config,[design(name)],false).skipped.length,1);
 }
 const all=Array.from({length:65},(_,i)=>design('Person '+i));
 const {config,added,skipped}=prepareCast(s.config,all,true);
 assert.equal(added.length,64);assert.equal(Object.keys(config.cast).length,64);
 assert.deepEqual(skipped,[{name:'Person 64',reason:'Scene cast is full'}]);
 assert.equal(matchCard(config,all[63]).id,'guest63');
 const full=story({count:64});assert.throws(()=>addToScene(full,design('One extra')),/full/);
});
test('Pending conversations, dice and travel cannot be silently altered',()=>{
 const s=story();
 for(const prop of [{pending:'job'},{pendingCheck:{}},{trip:{}},{invite:{}},{phone:{active:{mode:'call'}}}]){
    assert.throws(()=>addToScene({...s,...prop},design()),/Finish/);
 }
 assert.equal(Object.keys(s.people).length,1);
});
test('A changed or missing address and another branch’s town never assign an unrelated home',()=>{
 const cfg=story().config;
 const first=registerSite(cfg,{name:'Rin’s apartment',kind:'apartment'});
 const second=registerSite(cfg,{name:'A different apartment',kind:'apartment'});
 assert.equal(first.key,second.key);
 const card=defaultCard(first.cfg,design('Rin',{homeKey:first.key}));
 assert.equal(inWorld(first.cfg,card).homeKey,first.key);
 assert.equal(inWorld(second.cfg,card).homeKey,undefined);
 assert.equal(inWorld(cfg,card).homeKey,undefined);
 const {cfg:expanded,town,arrival}=addTown(cfg,{name:'Nagoya',target:4000});
 const away=defaultCard(expanded,design('Sam',{base:arrival,town}));
 assert.equal(inWorld(expanded,away).town,town);
 const local=inWorld(cfg,away);assert.equal(local.town,undefined);assert.equal(local.base,'work');
});
test('A promoted resident keeps one identity and gets no stale job or references from another branch',()=>{
 const s=story({count:0,time:'10:30',target:4000});
 s.place=s.scene.place='work';s.scene.closed=false;s.config.encounters='ask';activate(s.config);
 const id=peopleHere(s)[0];assert.ok(id>=0);const key=approachResident(s,id);
 const card=startingCard(s.config,key);
 const target=story({count:0,target:4000});
 const next=addToScene(target,card);
 assert.equal(next.population.linked[id],a);assert.equal(target.population.linked[id],undefined);
 assert.equal(matchCard(next.config,card).id,a);
 assert.ok(!next.people[a].life.localHistory);assert.equal(saved(next).config.cast[a].residentId,id);
 const overflow=inWorld(next.config,{...card,residentId:4500});
 assert.equal(overflow.residentJob,undefined);assert.equal(overflow.residentId,undefined);
});
test('Save import verifies default cards and restores only the same person’s shared pictures',()=>{
 const s=story();s.config.cast[a].portrait='data:image/webp;base64,QUJD';
 const card=startingCard(s.config,a);
 const file={...s,defaultCast:[{...card,portrait:null,reuseArt:a}]};
 const copy=saved(file);
 assert.equal(copy.defaultCast[0].portrait,s.config.cast[a].portrait);
 assert.equal(copy.defaultCast[0].reuseArt,undefined);
 for(const bad of [{name:''},{worldKey:''},{mana:-1},{outfits:{wear1:{}}},{commitment:'dating'},{portrait:'http://example.invalid'}, {reuseArt:'guest2'}]){
   assert.throws(()=>saved({...s,defaultCast:[{...card,...bad}]}),/Invalid save/);
 }
 assert.throws(()=>saved({...s,defaultCast:[card,card]}),/Invalid save/);
 assert.throws(()=>saved({...s,defaultCast:Array(65).fill(card)}),/Invalid save/);
});
