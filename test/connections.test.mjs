import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,text,context,say} from './decision-scene.mjs';
import {hasNumber,knownToPlayer,labelFor,playerStage,displayFor,interestLevel,contactRequest,restoreNumbers} from '../dist/connections.js';
import {activate} from '../dist/settings.js';
import {peerExchange} from '../dist/peer-bonds.js';
import {dial,acceptIncoming,thread} from '../dist/phone.js';
import {answerQuestion} from '../dist/agreements.js';
import {recordWedding,canRecordWedding} from '../dist/wedding.js';
import {roles} from '../dist/relationship-titles.js';
import {setGender} from '../dist/names.js';
import {relationshipChanged} from '../dist/bonds.js';
import {replaceLine} from '../dist/provider.js';
import {advance,memory} from '../dist/world.js';
import {decisionHistory} from '../dist/decision-log.js';
import {addPromise} from '../dist/commitments.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {feelings} from '../dist/feelings.js';
import {modernWorld} from '../dist/regions.js';

const base=o=>city({target:1000,seed:146,relation:'stranger',guests:[a],numbers:false,...o});
function replace(r,words){
 replaceLine(r.s,r.requests[0],words,{backend:'openrouter',model:'test/actor'});
 return r.s;
}
const p=s=>s.people[a];
test('Meeting and asking a name never grant a number. The reply must actually disclose the name',()=>{
 const s=base();
 assert.equal(knownToPlayer(p(s)),false);
 assert.doesNotMatch(labelFor(s,a),/Kaede/);
 assert.doesNotMatch(displayFor(s,'Kaede looks at you.'),/Kaede/);
 assert.equal(hasNumber(s,a),false);
 assert.equal(dial(s,a),false);
 assert.equal(acceptIncoming(s,a),false);
 assert.throws(()=>text(s,'Hello?'));
 const r=say(s,'What should I call you?');
 assert.equal(r.requests[0].contactRequest,'name');
 assert.equal(context(r).acquaintance.theyKnowYourName,false);
 assert.equal(knownToPlayer(p(replace(r,'I’d rather not say.'))),false);
 replace(r,'My name is Kaede. What’s yours?');
 assert.equal(knownToPlayer(p(r.s)),true);
 assert.equal(labelFor(r.s,a),'Kaede');
 assert.equal(playerStage(p(r.s)),'Acquaintance');
 assert.equal(hasNumber(saved(r.s),a),false);
 replace(r,'Not now, please.');
 assert.equal(knownToPlayer(p(r.s)),false);
});
test('A successful exchange on the actual turn grants contact. Regeneration retracts exactly the changed reply',()=>{
 const s=base({relation:'friend'});
 const r=say(s,'Could I have your phone number?');
 assert.equal(hasNumber(r.s,a),false);
 assert.equal(r.requests[0].contactRequest,'ask');
 replace(r,'Not today, maybe later.');
 assert.equal(hasNumber(r.s,a),false);
 replace(r,'Sure. Here’s my number.');
 assert.equal(hasNumber(saved(r.s),a),true);
 assert.equal(p(r.s).number.how,'received');
 replace(r,'I don’t give out my number.');
 assert.equal(hasNumber(r.s,a),false);
 const gave=say(s,'Here’s my phone number.');
 assert.equal(hasNumber(gave.s,a),true);
 replace(gave,'Thank you!');replace(gave,'I’ll keep it safe.');
 assert.equal(p(gave.s).number.how,'gave');
 const out=text(gave.s,'Good morning.',false);
 assert.equal(thread(out.s,a)[0].text,'Good morning.');
 assert.equal(hasNumber(out.s,b),false);
});
test('A room number, a thought, and hypothetical or declined offers are never contacts',()=>{
 const s=base();
 for(const msg of ['my room number is 48','Here’s my flight number.','I don’t give people my number.', 'If I give you my number, would you text me?', 'Here’s my order number.']){
    assert.equal(contactRequest(s,a,msg),undefined,msg);
 }
 const thought=say(s,'(Here’s my phone number.)',false);
 assert.equal(hasNumber(thought.s,a),false);
 const r=say(s,'May I have your number?');
 for(const line of ['Sorry. Not yet.','No, I’m not comfortable giving you my number.','Maybe we can swap numbers later.','Sure, we can exchange numbers next time.']){
    replace(r,line);assert.equal(hasNumber(r.s,a),false,line);
 }
});
test('Only previous real conversations and an actual phone opener migrate to contacts',()=>{
 const s=base({numbers:true,relation:'friend'});
 const old=text(s,'Meet at the library?',false).s;
 for(const c of Object.values(old.config.cast))delete c.sharedNumber;
 restoreNumbers(old);restoreNumbers(old);
 assert.ok(hasNumber(old,a));assert.equal(hasNumber(old,b),false);
 assert.equal(p(saved(old)).number.how,'earlier');
 const c=base({relation:'friend'}).config;
 const scene=buildScene(c,{...sceneDefaults(c),kind:'daily',contactMode:'text',contactFirst:true,contactLine:'See you at noon?',contactId:b},null,true);
 assert.equal(hasNumber(scene,b),true);
 assert.equal(hasNumber(scene,a),false);
 assert.equal(scene.people[b].number.how,'opening');
 saved(scene);
 for(const preset of ['fantasy','isekai']){
    const s=base({preset});assert.equal(modernWorld(preset),false);
    assert.equal(dial(s,a),false);
    assert.equal(hasNumber(s,a),false);
 }
});
test('An anonymous encounter can become an acquaintance, friend or close friend without romance',()=>{
 const s=base();
 const intro=say(s,'What should I call you?',false);
 assert.equal(knownToPlayer(p(intro.s)),true);
 assert.equal(hasNumber(intro.s,a),false);
 assert.equal(playerStage(p(intro.s)),'Acquaintance');
 let current=intro.s;
 for(let i=0;i<4;i++){
    if(i)advance(current,1440-(current.time%1440)+660,false);
    p(current).visit={since:current.time,until:current.time+30,place:current.place,room:'main',task:'Visiting'};
    for(let j=0;j<3;j++)current=say(current,'How was your work today?',false).s;
    p(current).trust=70;
    if(i===1)assert.equal(playerStage(p(current)),'Friend');
 }
 assert.equal(playerStage(p(saved(current))),'Close friend');
 assert.equal(p(current).dating,false);
 assert.equal(hasNumber(current,a),false);
});
test('Interest is separate from trust or agreement and never exposes scores to the dialogue model',()=>{
 const s=base({relation:'friend'}),actor=p(s);
 actor.trust=99;actor.affection=0;actor.heart={attraction:0};
 assert.equal(interestLevel(s,a).value,0);
 actor.heart.attraction=30;
 assert.equal(feelings(s,a).meters.attraction,30);
 assert.ok(interestLevel(s,a).value>=3);
 assert.equal(actor.dating,false);
 const ctx=context(say(s,'Hello!'));
 assert.doesNotMatch(JSON.stringify(ctx),/"(?:meters|trust|affection|attraction|interestLevel|score)"\s*:\s*\d/);
 assert.equal(interestLevel(base({relation:'family'}),a).label,'Platonic');
});
test('Only mutual agreement followed by a separately recorded ceremony can marry a couple in play',()=>{
 const s=base({relation:'partner'});
 setGender(s.config.player,'Male');
 setGender(s.config.cast[a],'Female');
 assert.deepEqual(roles(s,a),{character:'Girlfriend',player:'Boyfriend',stage:'Dating'});
 assert.equal(playerStage(p(s)),'Dating');
 assert.equal(recordWedding(s,a),false);
 assert.match(answerQuestion(s,a,'Will you marry me?',null,true).outcome,/No new agreement/);
 assert.equal(playerStage(p(s)),'Dating');
 advance(s,7*1440,false);
 p(s).visit={since:s.time,until:s.time+60,place:s.place,room:'main'};
 assert.ok(answerQuestion(s,a,'Can we talk about marriage?',null,true));
 assert.equal(playerStage(p(s)),'Dating');
 assert.ok(answerQuestion(s,a,'Will you marry me?',null,true));
 assert.equal(playerStage(p(s)),'Engaged');
 assert.equal(canRecordWedding(s,a),false);
 const beforeWedding=saved(s);
 assert.deepEqual(roles(beforeWedding,a),{character:'Fiancée',player:'Fiancé',stage:'Engaged'});
 activate(s.config);
 assert.ok(answerQuestion(s,a,'Shall we plan our wedding?',null,true));
 assert.equal(canRecordWedding(s,a),true);
 assert.equal(playerStage(p(s)),'Engaged');
 assert.equal(recordWedding(s,a),true);
 assert.equal(recordWedding(s,a),false);
 assert.equal(playerStage(p(saved(s))),'Married');
 assert.deepEqual(roles(saved(s),a),{character:'Wife',player:'Husband',stage:'Married'});
 assert.equal(roles(beforeWedding,a).character,'Fiancée');
 activate(s.config);
 p(s).dating=false;relationshipChanged(s,a,'part');
 assert.equal(roles(s,a),undefined);
 assert.equal(playerStage(p(s)),'Former partner');
 assert.equal(p(s).marriedAt,undefined);assert.equal(p(s).engagedAt,undefined);
});
test('The editor can specify an existing relationship. An independent scene resets to that starting relationship',()=>{
 for(const value of ['dating','engaged','married']){
    const cfg=base({relation:'partner'}).config;
    cfg.cast[a].commitment=value;activate(cfg);
    const scene=buildScene(cfg,sceneDefaults(cfg));
    assert.equal(playerStage(p(saved(scene))).toLowerCase(),value);
 }
});
test('Only a real exchange creates a peer connection and both people must retain the same shared status',()=>{
 const s=base({romance:'off'});
 assert.equal(p(s).life.connections,undefined);
 p(s).life.contacts[b]=s.people[b].life.contacts[a]=80;
 assert.equal(peerExchange(s,a,b,1),1);
 for(let i=0;i<20;i++){
    s.time+=1440;peerExchange(s,a,b,2);
 }
 assert.equal(p(s).life.connections[b].stage,3);
 assert.deepEqual(p(s).life.connections[b],s.people[b].life.connections[a]);
 saved(s);
 p(s).life.connections[b].stage=5;
 assert.throws(()=>saved(s));
});
test('The last week rolls forward for strangers. A promise or lasting change to their sheet survives',()=>{
 const s=base();
 const start=s.time;
 memory(s,a,'This afternoon I carried a blue umbrella.');
 memory(s,b,'A known friend carried a blue umbrella.');
 addPromise(s,a,{text:'Return the ceramic sample.',by:'npc'});
 p(s).knowsForm=true;
 advance(s,7*1440-1,false);
 assert.ok(p(s).memories.some(m=>m.text.includes('blue umbrella')));
 advance(s,1,false);
 assert.ok(!p(s).memories.some(m=>m.text.includes('blue umbrella')));
 assert.ok(s.people[b].memories.some(m=>m.text.includes('blue umbrella')));
 assert.equal(p(s).promises[0].text,'Return the ceramic sample.');
 assert.ok(p(s).knowsForm);
 advance(s,7*1440,false);
 assert.ok([...decisionHistory(s,a)].every(m=>m.time>s.time-7*1440));
 assert.ok([...decisionHistory(s,b)].some(m=>m.time<=s.time-7*1440));
 assert.equal(start+14*1440,s.time);
 saved(s);
});
test('A short or punctuated undisclosed name is masked only as a whole name',()=>{
 const s=base(),card=s.config.cast[a],label=labelFor(s,a);
 card.name='Al';
 assert.equal(displayFor(s,'Alex and Al. Al’s turn.'),'Alex and '+label+'. '+label+'’s turn.');
 card.name='A.L.';
 assert.equal(displayFor(s,'A.L. and ALL.'),label+' and ALL.');
});
