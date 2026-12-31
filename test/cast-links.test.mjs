import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b} from './decision-scene.mjs';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {applyConnection,castKnowledge,connectionAnswer,linksOf,copyLinks,withLinks,keepLinks,validateLinks,kinds} from '../dist/cast-links.js';
import {linkPair,peerContext,peerExchange} from '../dist/peer-bonds.js';
import {initialCards,prepareCast,addToScene,bundleDefaults} from '../dist/world-cast.js';
import {hasNumber,knownToPlayer} from '../dist/connections.js';
import {writeCharacter} from '../dist/card-file.js';
import {play} from '../dist/engine.js';
import {phoneReply} from '../dist/phone.js';
import {memory} from '../dist/world.js';

const c='guest2';
const original=()=>city({count:3,target:1000,seed:52809,guests:[a],time:'08:12'});
const connection=(cards,extras={},i=0,j=1)=>({from:cards[i].worldKey,to:cards[j].worldKey,kind:'childhood',
   knows:'Mio has a secret violet lapel pin.',knownBy:'Kaede paints in Kyoto.',shared:'We grew up near the kiln.',quiet:false,...extras});
const launch=(cfg,guests=[a],prev=null)=>buildScene(cfg,{...sceneDefaults(cfg,!!prev),time:prev?'same':'08:12',
   kind:'daily',title:'A summer morning',place:'home',guests,follow:!!prev},prev,true);
const fixture=(kind='childhood',extra={},guests=[a])=>{
 const s=original(),cards=initialCards(s.config);
 const linked=withLinks(cards,[connection(cards,{kind,...extra})]);
 validateLinks(linked);
 return launch(prepareCast(s.config,linked,true).config,guests);
};
const prompt=(s,id,input='How do you know Faye?',medium='room')=>{
 const turn=medium==='text'?{sms:{id,text:input}}:{text:input,target:id};
 const result=play(s,turn,()=>.9,true);
 const r=result.requests.find(q=>q.id===id);assert.ok(r,'speaker '+id);
 return JSON.parse(r.prompt[1].content);
};
test('prior history creates a real offstage bond, without creating a player introduction or a phone number',()=>{
 const s=original();
 for(const pc of Object.values(s.config.cast)){pc.relation='stranger';pc.sharedNumber=false;}
 const cards=initialCards(s.config);
 copyLinks(s.config,withLinks(cards,[connection(cards)]));
 const live=launch(s.config,[]);
 assert.equal(live.people[a].life.contacts[b],75);
 assert.deepEqual(live.people[b].life.connections[a],live.people[a].life.connections[b]);
 assert.equal(live.people[a].life.connections[b].stage,3);
 assert.ok(!knownToPlayer(live.people[b])&&!hasNumber(live,b));
 assert.equal(live.people[a].castTies[b].knows,'Mio has a secret violet lapel pin.');
 assert.ok(!JSON.stringify(live.people[b]).includes('lapel pin'));
 assert.ok(!JSON.stringify(live.people[c]).includes('kiln'));
 assert.deepEqual(live.scene.guests,[]);
 assert.deepEqual(saved(live).people[a].castTies,live.people[a].castTies);
 assert.ok(!writeCharacter({...live.config.cast[a],gender:'Female'}).includes('lapel pin'));
});
test('the speaker gets only their own facts in person, by text and over the phone',()=>{
 const s=fixture();
 const privateA=prompt(s,a),privateB=prompt(s,b,'How did you meet Kaede?','text');
 assert.match(JSON.stringify(privateA),/violet lapel pin/);
 assert.doesNotMatch(JSON.stringify(privateA),/paints in Kyoto|original:guest/);
 assert.match(JSON.stringify(privateB),/paints in Kyoto/);assert.doesNotMatch(JSON.stringify(privateB),/lapel pin/);
 assert.equal(privateB.castConnections[0].toYou,'my childhood friend');
 assert.equal(prompt(s,c,'Who is Kaede?','text').castConnections,undefined);
 assert.match(phoneReply(s,a,'How do you know Faye?','call'),/childhood friend/);
 const offline=play(s,{text:'Who is Faye?',target:a},()=>.9,false).s.log.at(-1).text;
 assert.match(offline,/childhood friend/);assert.doesNotMatch(offline,/lapel pin|Kyoto/);
});
test('a bystander can hear shared history but receives no private notes or hidden relationships',()=>{
 const s=fixture('friends',{},[a,c]);
 const group=prompt(s,a);
 assert.match(JSON.stringify(group),/grew up near the kiln/);
 assert.doesNotMatch(JSON.stringify(group),/lapel pin|paints in Kyoto/);
 const quiet=prompt(s,a,'*I whisper* How did you meet Faye?');
 assert.match(JSON.stringify(quiet),/lapel pin/);
 const secret=fixture('married',{quiet:true},[a,c]);
 assert.equal(peerContext(secret,a).name,'Faye');
 const body=prompt(secret,a,'How was your day?');
 assert.ok(!body.characterCard.partner&&!body.castConnections);
 assert.doesNotMatch(JSON.stringify(body),/lapel pin|kiln|paints in Kyoto/);
 assert.equal(connectionAnswer(secret,a,'Who is Faye?',false),undefined);
});
test('hearing of another person is one way and does not create a prior meeting',()=>{
 const s=fixture('aware',{shared:'',knownBy:''});
 const entry=prompt(s,a).castConnections[0];
 assert.ok(entry.heardOfOnly&&entry.privateKnowledge);
 assert.equal(prompt(s,b,'Who is Kaede?','text').castConnections,undefined);
 assert.ok(!s.people[a].life.connections?.[b]&&!s.people[b].castTies);
 assert.equal(s.people[b].life.contacts[a],38);
 assert.match(connectionAnswer(s,a,'Who is Faye?',true),/haven’t met/);
 assert.equal(connectionAnswer(s,b,'Who is Kaede?',true),undefined);
 assert.ok(saved(s));
});
test('family cannot drift into romance, while starting partners enter both simulation records',()=>{
 for(const type of ['siblings','cousins','parent','family','mentor']){
    const s=fixture(type);
    s.people[a].life.contacts[b]=s.people[b].life.contacts[a]=95;
    for(let i=0;i<600;i++){s.time+=1440;peerExchange(s,a,b,3);}
    assert.ok(s.people[a].life.connections[b].stage<4);
    assert.ok(!s.people[a].life.partnerId&&!s.people[b].life.partnerId);
 }
 for(const type of ['dating','engaged','married']){
    const s=fixture(type);
    assert.equal(s.people[a].life.partnerId,b);assert.equal(s.people[b].life.partnerId,a);
    assert.equal(s.people[b].life.connections[a].stage,kinds[type][4]);
    assert.ok(!s.people[a].dating&&!s.people[b].dating);
    assert.ok(saved(s));
 }
 const family=fixture('parent');
 assert.match(family.people[a].castTies[b].label,/child/);
 assert.equal(family.people[b].castTies[a].label,'my parent');
});
test('the connection stays with the person through guest slot changes and renames, including in backups',()=>{
 const s=original(),cards=initialCards(s.config);
 const linked=withLinks(cards,[connection(cards)]);
 linked[0].name='Rin';linked[1].name='Mio';
 const scene=launch(prepareCast(s.config,[linked[2],linked[0],linked[1]],true).config,[b]);
 assert.equal(scene.config.cast[b].name,'Rin');
 assert.equal(scene.config.cast[c].name,'Mio');
 const card=prompt(scene,b,'Who is Mio?').castConnections[0];
 assert.equal(card.name,'Mio');assert.match(card.privateKnowledge,/lapel pin/);
 const next=saved(bundleDefaults(scene,linked));
 assert.equal(linksOf(next.defaultCast).length,1);
 assert.deepEqual(next.people[b].castTies,scene.people[b].castTies);
 const removed=keepLinks([linked[0],linked[2]]);
 assert.equal(linksOf(removed).length,0);
 assert.equal(linksOf(linked).length,1);
});
test('explicit application is atomic, reversible, and preserves earned trust and own memories',()=>{
 const s=original(),cards=initialCards(s.config),link=connection(cards);
 memory(s,a,'A secret already in this scene.','private',null);
 linkPair(s,a,b,2,11);s.people[a].life.contacts[b]=89;s.people[b].life.contacts[a]=75;
 const before=JSON.stringify(s);const next=applyConnection(s,link);
 assert.equal(JSON.stringify(s),before);assert.equal(next.time,s.time);assert.equal(next.turn,s.turn);
 assert.deepEqual(next.people[a].memories,s.people[a].memories);
 assert.equal(next.people[a].life.contacts[b],89);assert.equal(next.people[b].life.contacts[a],75);
 assert.equal(next.people[a].life.connections[b].turns,11);
 assert.equal(next.people[b].castTies[a].kind,'childhood');
 assert.ok(saved(next));
 assert.throws(()=>applyConnection({...s,pendingCheck:{}},link),/Finish/);
 assert.throws(()=>applyConnection(s,{...link,to:'missing'}),/both/);
 assert.throws(()=>applyConnection(s,{...link,kind:'aware'}),/already met/);
 const committed=applyConnection(next,{...link,kind:'engaged'});
 assert.throws(()=>applyConnection(committed,{...link,kind:'friends'}),/can’t end/);
 assert.throws(()=>applyConnection(committed,connection(cards,{kind:'married'},0,2)),/already has a partner/);
 assert.ok(saved(committed));
});
test('adding someone later uses the pair design in either insertion order and keeps existing timelines independent',()=>{
 const s=original(),cards=initialCards(s.config);
 const linked=withLinks(cards,[connection(cards)]);
 for(const [first,last] of [[0,1],[1,0]]){
   const alone=launch(prepareCast(s.config,[],true).config,[]);
   const single=addToScene(alone,linked[first],linked);
   assert.ok(!single.people[a].castTies);assert.ok(saved(single));
   const both=addToScene(single,linked[last],linked);
   assert.equal(both.people[a].castTies[b].kind,'childhood');
   assert.ok(saved(both));assert.equal(Object.keys(single.people).length,1);
   const follow=launch(both.config,[],both);
   assert.deepEqual(follow.people[a].castTies,both.people[a].castTies);
 }
});
test('invalid imports, duplicate links, duplicate partners and self links are refused',()=>{
 const s=original(),cards=initialCards(s.config),single=connection(cards);
 for(const change of [{to:single.from},{to:'unknown'},{knows:'x'.repeat(481)},{shared:54},{kind:'invented'},{kind:['childhood']},{kind:'custom'},{kind:'aware'}]){
   const bad=withLinks(cards,[{...single,...change}]);
   assert.throws(()=>validateLinks(bad));assert.throws(()=>saved(bundleDefaults(s,bad)));
 }
 const dupe=withLinks(cards,[single,connection(cards,{},1,0)]);
 assert.throws(()=>validateLinks(dupe),/already/);
 const double=withLinks(cards,[{...single,kind:'engaged'},connection(cards,{kind:'married'},0,2)]);
 assert.throws(()=>validateLinks(double),/partner/);
 const one=fixture();delete one.people[b].castTies[a];assert.throws(()=>saved(one));
});
test('a large connected cast still prioritizes the named person without exposing the rest of the roster',()=>{
 const s=city({count:64,target:1000,seed:9221});
 const cards=initialCards(s.config);
 const links=cards.slice(1).map((_,i)=>connection(cards,{knows:'fact-'+(i+1)+' '+'z'.repeat(390)},0,i+1));
 const linked=validateLinks(withLinks(cards,links));copyLinks(s.config,linked);
 const scene=launch(s.config,[a]);
 const info=castKnowledge(scene,{id:a,input:'Tell me about Character 63',witnesses:[a]});
 assert.equal(info[0].name,'Character 63');assert.match(info[0].privateKnowledge,/fact-63/);
 assert.equal(info.length,6);
 assert.ok(info.reduce((n,x)=>n+(x.privateKnowledge||'').length+(x.sharedHistory||'').length,0)<=1900);
 assert.ok(saved(scene));
});

test('a real meeting ends one-sided familiarity without sharing the original confidence',()=>{
 for(const [who,whom] of [[a,b],[b,a]]){
   const s=fixture('aware',{shared:'',knownBy:''});
   assert.equal(peerExchange(s,who,whom,1),1);
   assert.equal(s.people[b].castTies[a].kind,'familiar');
   assert.equal(s.people[b].castTies[a].knows,'');
   assert.match(s.people[a].castTies[b].knows,/violet/);
   assert.ok(!JSON.stringify(s.people[b]).includes('violet'));
   assert.match(connectionAnswer(s,a,'Who is Faye?',true),/acquaintance/);
   assert.ok(saved(s));
 }
});
test('a growing bond uses its current title and retains its shared history',()=>{
 const s=fixture('childhood');s.config.cast[b].gender='Female';
 for(const [stage,title] of [[5,'girlfriend'],[6,'fiancée'],[7,'wife']]){
    for(const [i,j] of [[a,b],[b,a]]){
      s.people[i].life.connections[j].stage=stage;
      s.people[i].life.partnerId=j;
    }
    const row=prompt(s,a).castConnections[0];
    assert.equal(row.toYou,'my '+title);
    assert.equal(row.originalConnection,'my childhood friend');
    assert.equal(row.sharedHistory,'We grew up near the kiln.');
    assert.ok(connectionAnswer(s,a,'Who is Faye?',true).includes('my '+title));
 }
});
test('a small on-device model receives the same perspective and obeys the compact input budget',async()=>{
 const {localDialogue}=await import('../dist/local-dialogue.js');
 const s=fixture();
 const check=(id,yes,no)=>{
    const ctx=prompt(s,id,'Who do you know?','text'),{body}=localDialogue(ctx);
    assert.ok(body.castConnections?.length);
    assert.ok(JSON.stringify(body).includes(yes));
    assert.ok(!JSON.stringify(body).includes(no));
    assert.ok(Buffer.byteLength(JSON.stringify(body),'utf8')<=7100);
 };
 check(a,'violet lapel pin','paints in Kyoto');
 check(b,'paints in Kyoto','violet lapel pin');
 const group=fixture('friends',{},[a,c]);
 assert.doesNotMatch(JSON.stringify(localDialogue(prompt(group,a))),/violet|Kyoto/);
});
test('a single NPC commitment never quietly supplants an existing player relationship',()=>{
 const s=original(),cards=initialCards(s.config),link=connection(cards,{kind:'engaged'});
 cards[0].relation='partner';
 assert.throws(()=>validateLinks(withLinks(cards,[link])),/partner/);
 s.people[a].dating=true;
 assert.throws(()=>applyConnection(s,link),/partner/);
 assert.ok(s.people[a].dating&&!s.people[b].life.partnerId);
});
