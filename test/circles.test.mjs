import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved} from './decision-scene.mjs';
import {planCircle,addCircle,circleInWizard} from '../dist/circles.js';
import {castKnowledge,familyConfig,sceneCards,worldKey,linksOf,applyConnection} from '../dist/cast-links.js';
import {addCast,initialCards,bundleDefaults,prepareCast} from '../dist/world-cast.js';
import {knownToPlayer,hasNumber} from '../dist/connections.js';
import {homeOf} from '../dist/residences.js';
import {network} from '../dist/relationship-map.js';
import {sceneDefaults,buildScene} from '../dist/scenes.js';
import {addRelative,familyCards,generateRelative} from '../dist/family.js';
import {setGender} from '../dist/names.js';
import {pastFacts} from '../dist/shared-past.js';
function start(extra={}){
 const s=city({count:1,target:1000,seed:617,...extra});
 Object.assign(s.config.cast[a],{name:'Kaede Kuroda',age:21,interest:'PRIVATE_DIARY',worldKey:'maple'});
 setGender(s.config.cast[a],'Female');
 return s;
}
const proposal=(s,details={})=>planCircle(familyConfig(s),'maple',{seed:'k1',...details},s);
const opening=cfg=>buildScene(cfg,{...sceneDefaults(cfg),title:'First rain',kind:'daily',time:'10:30',place:'home'},null,true);
test('one preview generates a connected family with shared events, individual details and a social circle',()=>{
 const s=start(),before=JSON.stringify(s);
 const p=proposal(s);
 assert.equal(p.added.length,7);assert.equal(p.links.length,17);
 assert.deepEqual(p,proposal(s));assert.equal(JSON.stringify(s),before);
 assert.doesNotMatch(JSON.stringify(p.links),/PRIVATE_DIARY/);
 const after=saved(addCircle(s,p));
 assert.equal(JSON.stringify(s),before);
 assert.equal(after.time,s.time);assert.equal(after.turn,s.turn);assert.deepEqual(after.log,s.log);
 const mom='guest1',dad='guest2',sis='guest3',friend='guest4';
 assert.equal(after.people[mom].life.partnerId,dad);
 assert.equal(after.people[dad].life.partnerId,mom);
 assert.equal(after.people[sis].castTies[mom].label,'my mother');
 assert.equal(after.people[sis].castTies[dad].label,'my father');
 assert.equal(after.people[dad].castTies[a].label,'my daughter');
 assert.equal(after.people[friend].castTies[a].kind,'best');
 assert.equal(after.people[friend].castTies[mom].kind,'familiar');
 assert.equal(after.people[friend].castTies.guest5.kind,'friends');
 assert.ok(homeOf(after.config,mom));assert.equal(homeOf(after.config,mom),homeOf(after.config,sis));
 assert.equal(homeOf(after.config,mom),homeOf(after.config,dad));
 const event=after.people[mom].castTies[a].past.events.at(-1);
 assert.deepEqual(event.text,after.people[dad].castTies[sis].past.events.at(-1).text);
 assert.equal(event.ago,0);
 assert.ok(event.views[0]!==event.views[1]);
 for(const [id,p] of Object.entries(after.people))if(id!==a){
    assert.equal(knownToPlayer(p),false);assert.equal(hasNumber(after,id),false);assert.ok(!p.visit);
    assert.ok(Object.keys(p.castTies).length>=2);
 }
 assert.equal(network(after,a).all.length,2);
 assert.equal(network(after,a,true).all.length,9);
 assert.ok(castKnowledge(after,{id:mom,input:'Who is your husband?',witnesses:[mom]})[0].toYou==='my husband');
 const same=proposal(after,{seed:'k2'});assert.equal(same.added.length+same.links.length,0);
});
test('choose exactly which newcomers know the player and for how long, preserving existing ties on expansion',()=>{
 const s=start({count:2});s.config.cast[b].age=21;
 const savedPeople=structuredClone(s.people[b]),known={'parent-mother':{relation:'familiar',years:13},'sibling-0':{relation:'friend',years:5}};
 const plan=proposal(s,{known});
 assert.equal(plan.added.length,6);assert.ok(plan.members.some(e=>e.existing&&e.card.name===s.config.cast[b].name));
 const next=saved(addCircle(s,plan));
 assert.equal(next.people[b].relation,savedPeople.relation);
 assert.equal(next.people[b].trust,savedPeople.trust);
 assert.equal(next.people.guest2.relation,'familiar');
 assert.equal(next.people.guest3.relation,'stranger');
 assert.equal(next.people.guest4.relation,'friend');
 assert.equal(next.config.cast.guest2.playerPast.years,13);
 const memory=pastFacts(next.config.cast.guest2.playerPast,next.config.player,next.config.cast.guest2,true,'How did we meet?',1);
 assert.match(memory.memories[0].text,/Kaede/);
 assert.equal(hasNumber(next,'guest2'),false);
 const second=proposal(next,{seed:'different',siblings:3,contacts:6});
 assert.equal(second.added.length,4);
 const larger=saved(addCircle(next,second));
 for(const [id,p] of Object.entries(next.people))for(const [key,tie] of Object.entries(p.castTies||{})){
    assert.deepEqual(larger.people[id].castTies[key],tie);
    assert.deepEqual(larger.people[id].life.connections[key],p.life.connections[key]);
 }
 assert.throws(()=>proposal(s,{known:{'parent-father':{years:54,relation:'friend'}}}),/years/);
});
test('surviving relatives are reused and commitments cannot be replaced by the generator',()=>{
 const s=start({count:2}),anchor=familyCards(s.config)[0];
 const c=generateRelative(s.config,anchor,'mother','mom');
 let prior=addRelative(s,{anchor:anchor.worldKey,card:c,role:'mother'});
 const cards=sceneCards(prior);
 prior=applyConnection(prior,{from:c.worldKey,to:cards[1].worldKey,kind:'married',quiet:false,shared:'Our wedding',knows:'',knownBy:''});
 const plan=proposal(prior,{reuse:false,contacts:0,siblings:2});
 assert.equal(plan.added.length,3);
 assert.equal(plan.links.some(t=>t.kind==='married'),false);
 assert.match(plan.notes.join(' '),/commitment/);
 const next=saved(addCircle(prior,plan));
 assert.equal(next.people.guest2.life.partnerId,b);
 assert.equal(next.people.guest2.castTies[b].shared,'Our wedding');
 assert.ok(!next.people.guest3.life.partnerId);
 for(const k of ['guest4','guest5'])for(const parent of ['guest2','guest3']){
   assert.equal(next.people[k].castTies[parent].kind,'parent');
 }
 assert.equal(next.people.guest4.castTies.guest5.kind,'siblings');
});
test('defaults, fresh scenes and backup bundles agree on world identities, households and connections',()=>{
 const s=start(),cfg=s.config,p=planCircle(cfg,'maple',{seed:'world'});
 const ready=circleInWizard(cfg,p);
 assert.equal(Object.keys(cfg.cast).length,1);assert.ok(!cfg.cast[a].castLinks);
 const cards=initialCards(ready);assert.equal(cards.length,8);assert.equal(linksOf(cards).length,17);
 const defaults=prepareCast(cfg,cards,true);
 assert.equal(defaults.skipped.length,0);
 const x=saved(opening(defaults.config)),y=saved(addCast(s,cards.slice(1),linksOf(cards)));
 assert.equal(linksOf(sceneCards(x)).length,17);
 assert.equal(linksOf(sceneCards(y)).length,17);
 for(const [id,c] of Object.entries(x.config.cast)){
    assert.equal(worldKey(id,y.config.cast[id]),c.worldKey);
    assert.equal(homeOf(x.config,id),homeOf(y.config,id));
 }
 assert.equal(saved(bundleDefaults(y,cards)).defaultCast.length,8);
});
test('limits, interruptions and conflicts never leave half a circle',()=>{
 const s=start({count:61}),p=proposal(s,{reuse:false,contacts:6});
 assert.equal(p.added.length,3);assert.match(p.notes.join(' '),/limit/);
 const next=saved(addCircle(s,p));
 assert.equal(Object.keys(next.people).length,64);
 assert.equal(proposal(next,{reuse:false,seed:'new'}).added.length,0);
 for(const change of [{pending:{}},{pendingCheck:{}},{phone:{active:{}}},{trip:{}},{invite:{}}])
    assert.throws(()=>addCircle({...s,...change},p),/Finish/);
 const simple=start(),bad=proposal(simple),before=JSON.stringify(simple);
 bad.added.at(-1).name=bad.added[0].name;
 assert.throws(()=>addCircle(simple,bad),/Name already in use/);
 assert.equal(JSON.stringify(simple),before);
});
test('all settings produce adults and unique identities with no hidden ancestry leaks',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
    const s=start({preset});
    Object.assign(s.config.cast[a],{hidden:true,species:'Dragon'});
    for(let i=0;i<24;i++){
       const p=proposal(s,{seed:'demo'+i,siblings:i%4,contacts:6,married:!!(i%2)});
       const all=p.added;
       assert.equal(new Set(all.map(c=>c.worldKey)).size,all.length);
       assert.equal(new Set(all.map(c=>c.name.toLowerCase())).size,all.length);
       assert.ok(all.every(c=>c.age>=18&&c.age<=99999&&!c.hidden&&c.species!=='Dragon'));
       assert.equal(p.links.filter(t=>t.kind==='married').length,i%2);
       assert.ok(p.links.every(t=>t.past.events.length<=12));
    }
 }
});

test('the player has a circle without a second player or fabricated phone numbers',()=>{
 const s=city({count:0,target:1200});
 const p=planCircle(s.config,'player',{seed:'m1',known:{'parent-mother':{years:17}}},s);
 const next=saved(addCircle(s,p));
 assert.equal(next.config.cast.guest0.playerFamily,'Mother');
 assert.equal(next.config.cast.guest0.playerPast.years,17);
 assert.equal(next.people.guest0.life.partnerId,'guest1');
 assert.equal(next.people.guest1.castTies.guest2.kind,'parent');
 assert.equal(network(next,'player',false,'family').count,3);
 assert.equal(Object.keys(next.people).length,7);
 assert.ok(!next.people.player);
 for(const [id,p] of Object.entries(next.people)){
    assert.ok(knownToPlayer(p));
    assert.equal(hasNumber(next,id),false);
    assert.ok(!p.castTies?.player);
 }
 const replay=planCircle(familyConfig(next),'player',{seed:'m2'},next);
 assert.equal(replay.added.length+replay.links.length,0);
});
test('quiet relatives and commitments cannot leak or propagate into generated histories',()=>{
 let s=start({count:2});
 s.config.cast[b].age=47;
 const cards=sceneCards(s);
 s=applyConnection(s,{from:cards[1].worldKey,to:cards[0].worldKey,kind:'parent',quiet:true,shared:'Secret',knows:'',knownBy:''});
 const p=proposal(s);
 assert.ok(!p.links.some(t=>[t.from,t.to].includes(cards[1].worldKey)));
 assert.ok(!JSON.stringify(p.links).includes(s.config.cast[b].name));
 assert.ok(!JSON.stringify(p.links).includes('Secret'));
 const r=proposal(s,{reserved:new Set(p.added.map(c=>c.name.toLowerCase()))});
 assert.ok(!r.added.some(c=>p.added.some(first=>first.name===c.name)));
});
