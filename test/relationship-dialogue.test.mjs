// A formerly unknown resident with a number and a low initial interest
// score. Model delivery is stubbed at the actual actor parsing boundary.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,say,text,context,npc} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {activate} from '../dist/settings.js';
import {roles} from '../dist/relationship-titles.js';
import {playerStage,interestLevel,hasNumber} from '../dist/connections.js';
import {datingProposal,datingAcceptance,declaresLove} from '../dist/relationship-language.js';
import {recordRelationship} from '../dist/relationship-ui.js';
import {agreed,pendingQuestion} from '../dist/relationship-rules.js';
import {decisionHistory,recordDecision} from '../dist/decision-log.js';
import {replaceLine} from '../dist/provider.js';
import {perform} from '../dist/performance.js';
import {thread,dial} from '../dist/phone.js';
import {setGender} from '../dist/names.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {bondMode} from '../dist/bonds.js';
import {advance} from '../dist/world.js';
function setup(opts={}){
 const s=city({count:1,target:1000,seed:341,guests:[a],relation:'stranger',...opts});
 setGender(s.config.player,'Male');setGender(s.config.cast[a],'Female');
 Object.assign(s.config.cast[a],{name:'Kaede Kuroda',age:19,role:'Resident'});
 Object.assign(npc(s),{met:true,introduced:s.time,knownName:'Ren',trust:37,affection:6});
 activate(s.config);
 return s;
}
const status=s=>playerStage(npc(s),s.config.cast[a]);
const official='Will you be my girlfriend?';
function deliver(turn,words,backend='openrouter'){
 const r=turn.requests[0],s=turn.s;
 const {text,beats}=perform(words,s,r.id,r.channel||false);
 replaceLine(s,r,text,{backend},beats);
 return s;
}
const love=s=>deliver(say(s,'What do you really want to tell me?'),'“Ren… I’m in love with you.”');
test('Low interest resident can declare love, then accept without an artificial score gate',()=>{
 const start=setup();
 assert.equal(status(start),'Acquaintance');assert.equal(interestLevel(start,a).label,'Curious');
 const after=saved(love(start));
 assert.equal(npc(after).dating,false);assert.equal(status(after),'Confessed feelings');
 assert.equal(interestLevel(after,a).label,'Strong feelings');
 const q=say(after,'*I hold out my hand.* (This is it.) I love you too, Kaede. Would you be my girlfriend?');
 assert.equal(q.requests[0].datingRequest,true);assert.equal(npc(q.s).dating,false);
 assert.equal(context(q).romance.stage,'Confessed');
 assert.match(context(q).outcome,/start dating/);assert.match(context(q).relationshipNow,/in love/);
 assert.doesNotMatch(JSON.stringify(context(q)),/This is it\./);
 const before=structuredClone(q.s.config.cast[a]);
 const end=saved(deliver(q,'*She smiles.* “Yes, I’d love to be your girlfriend.”'));
 assert.equal(status(end),'Girlfriend');assert.ok(agreed(npc(end),'dating'));
 assert.equal(bondMode(end,a),'partner');
 assert.equal(npc(end).relationshipTalk.history[0].source,'npc');
 assert.deepEqual(roles(end,a),{stage:'Dating',player:'Boyfriend',character:'Girlfriend'});
 assert.deepEqual(end.config.cast[a],before);
 const data=context(say(end,'What are we?'));
 assert.equal(data.initialRelation,undefined);
 assert.equal(data.romance.stage,'Together');
 assert.match(data.relationship,/girlfriend.*boyfriend/);
 assert.match(data.relationshipNow,/both agreed/);
 assert.match(JSON.stringify(localDialogue(data,'').body),/girlfriend/);
 assert.equal(npc(start).dating,false);
});
test('The real proposal and reply can cross channels after the original confession',()=>{
 for(const medium of ['text','call','room']){
    const start=saved(deliver(text(setup(),'What is it?'),'I love you, Ren.','local'));
    if(medium==='call')assert.ok(dial(start,a,true));
    const turn=medium==='text'?text(start,'So, do you want to be my girlfriend?'):say(start,'Kaede, will you be my girlfriend?');
    assert.equal(turn.requests[0].datingRequest,true);
    const result=saved(deliver(turn,'Of course I will!','local'));
    assert.equal(status(result),'Girlfriend',medium);
    assert.equal(npc(result).relationshipTalk.answers.dating.channel,medium);
    if(medium==='text')assert.equal(thread(result,a).at(-1).relationshipChange,'dating');
 }
});
test('Failed, refused, undecided, hypothetical and action-only replies do not commit a relationship',()=>{
 const start=setup();npc(start).trust=80;npc(start).affection=55;
 for(const line of ['No, sorry.','Yes, but I’m not ready.','Yes. On one condition.','I’ve wanted this for years.','I’ll be your girlfriend as a favor.','Yes, I lied.','I’ll be your girlfriend. Just kidding.','Yes, as a friend.','I love you too.','If I said yes, what then?','*She nods.*','I can’t yet.','I want to think about it.','Yes to coffee.','Yes?','Let’s just be friends.']){
    const turn=say(start,official);
    assert.equal(npc(turn.s).dating,false);
    const interrupted=structuredClone(turn.s);
    Object.assign(interrupted.log.at(-1),{delivery:'failed',problem:'Stopped.'});
    assert.equal(npc(saved(interrupted)).dating,false);
    const end=deliver(turn,line);
    assert.equal(npc(end).dating,false,line);
    assert.ok(!agreed(npc(end),'dating'),line);
 }
});
test('Player can accept an actual, direct NPC proposal. A confession or an unanswered question is insufficient',()=>{
 const q=say(setup(),'What did you want to ask?');
 const start=saved(deliver(q,'“I love you. Will you be my boyfriend?”'));
 assert.equal(pendingQuestion(start,a).key,'dating');
 assert.equal(npc(start).dating,false);
 const accepted=say(start,'I’d love to be your boyfriend.');
 assert.equal(npc(accepted.s).dating,true);
 assert.equal(npc(accepted.s).relationshipTalk.answers.dating.source,'player');
 const wrong=text(start,'Yes.');assert.equal(npc(wrong.s).dating,false);
 const yes=say(start,'*I smile* Of course I’ll be your boyfriend!');
 assert.equal(status(yes.s),'Girlfriend');assert.equal(context(yes).acquaintance.status,'Dating');
 assert.equal(npc(saved(deliver(yes,'I’m so happy you said yes.'))).relationshipTalk.answers.dating.source,'player');
 const declined=say(start,'No.').s;
 assert.equal(npc(declined).dating,false);
 assert.equal(npc(say(love(setup()),'Yes.').s).dating,false);
});
test('Rerolling an answer replaces the commitment, question, interest, message and history once',()=>{
 for(const medium of ['text','room']){
    const start=setup();
    const q=medium==='room'?say(start,official):text(start,official);
    const before=structuredClone(npc(q.s).life.decisions);
    const accepted=deliver(q,'Yes. I love you, Ren.');
    assert.equal(status(accepted),'Girlfriend');assert.ok(npc(accepted).loveDeclaredAt!=null);
    const time=accepted.time,turn=accepted.turn;
    const no=deliver(q,'Not yet.');
    assert.equal(npc(no).dating,false);assert.equal(npc(no).loveDeclaredAt,undefined);
    assert.equal(npc(no).relationshipTalk,undefined);
    assert.equal(npc(no).affection,6);assert.equal(q.requests[0].row.relationshipChange,undefined);
    assert.deepEqual(npc(no).life.decisions,before);
    if(medium==='text')assert.equal(thread(no,a).at(-1).relationshipChange,undefined);
    const again=deliver(q,'I’d love to.');
    assert.equal(status(again),'Girlfriend');
    deliver(q,'Yes.');assert.equal(npc(again).relationshipTalk.history.length,1);
    assert.equal(again.turn,turn);assert.equal(again.time,time);
    assert.equal([...decisionHistory(saved(again),a)].filter(x=>x.code===46).length,1);
 }
});
test('Regeneration is reversible even at a decision-page boundary and at retention limits',()=>{
 const state=setup();
 for(const n of [1,62,63,64,65,4095,4096,4159,4160,4161,8192,8255]){
    if(n===8192)state.config.cast[a].mainCharacter=true;
    while((npc(state).life.decisions?.total||0)<n)recordDecision(state,a,{option:'together',why:'mutual'});
    const q=say(state,official),before=structuredClone(npc(q.s).life.decisions);
    deliver(q,'Yes!');
    const r=q.requests[0];
    const packed={id:a,index:q.s.log.indexOf(r.row),witnesses:[a],datingRequest:true,relationshipEdit:r.relationshipEdit};
    // Re-open a pending job through a JSON boundary, with no shared objects.
    const retry=JSON.parse(JSON.stringify({s:q.s,r:packed}));activate(retry.s.config);
    replaceLine(retry.s,retry.r,'“I’m not ready.”',{backend:'local'});
    assert.deepEqual(npc(retry.s).life.decisions,before,'journal with '+n+' records');
    assert.equal(npc(saved(retry.s)).dating,false);
 }
});
test('A private confession can be regenerated without assigning the player any feelings',()=>{
 const q=say(setup(),'What are you thinking?');
 deliver(q,'I’m in love with you.');
 assert.equal(status(q.s),'Confessed feelings');
 deliver(q,'I was thinking about tomorrow.');
 assert.equal(status(q.s),'Acquaintance');assert.equal(interestLevel(q.s,a).label,'Curious');
 assert.equal(q.requests[0].row.relationshipChange,undefined);
});
test('Boundaries, other relationships, group speech and secondhand lines stay outside dating',()=>{
 for(const flags of [{noRomance:true},{rejected:true},{relation:'family'},{spaceRequested:true},{relation:'ex'}]){
    const s=setup();Object.assign(npc(s),flags);
    assert.ok(!recordRelationship(s,a,'dating'));
    assert.equal(npc(deliver(say(s,official),'Yes!')).dating,false);
 }
 for(const setupOther of [s=>s.exclusiveWith=b,s=>npc(s).life.partnerId=b,s=>s.scene.focus=[b],s=>s.config.romance='off']){
    const s=setup({count:2});setupOther(s);
    assert.ok(!recordRelationship(s,a,'dating'));
    assert.equal(npc(deliver(say(s,official),'Yes!')).dating,false);
 }
 const group=setup({count:2,guests:[a,b]});
 const t=say(group,official);
 assert.equal(t.requests[0].witnesses.length,2);assert.equal(npc(deliver(t,'Yes, I love you.')).dating,false);
 const whisper=say(group,'*I whisper* Will you be my girlfriend?');
 assert.equal(status(deliver(whisper,'Yes!')),'Girlfriend');assert.equal(npc(whisper.s,b).dating,false);
 assert.equal(npc(whisper.s,b).loveDeclaredAt,undefined);
});
test('Direct requests in built-in mode use the simulation, never a fabricated AI confirmation',()=>{
 const cold=say(setup(),official,false);assert.equal(npc(cold.s).dating,false);
 const warm=say(love(setup()),'Kaede, would you be my girlfriend?',false);
 assert.equal(status(saved(warm.s)),'Girlfriend');
});
test('Recording a missed agreement fixes only this scene and survives a save without sending a message',()=>{
 const s=setup({numbers:false});const card=structuredClone(s.config.cast[a]);
 assert.equal(recordRelationship(s,a,'feelings'),true);assert.equal(status(s),'Confessed feelings');
 assert.equal(recordRelationship(s,a,'dating'),true);assert.equal(recordRelationship(s,a,'dating'),false);
 const end=saved(s);
 assert.equal(status(end),'Girlfriend');assert.deepEqual(end.config.cast[a],card);
 assert.equal(hasNumber(end,a),false);assert.equal(end.log.at(-1).who,'event');
 assert.ok(npc(end).important.some(m=>m.text.includes('agreed to start dating Ren')));
 assert.equal(npc(end).relationshipTalk.history.length,1);
 const later=saved(end);
 advance(later,1440,false);assert.equal(status(saved(later)),'Girlfriend');
 const away=say(end,'I want to break up.').s;
 assert.equal(status(away),'Former partner');assert.equal(npc(away).loveDeclaredAt,undefined);
});
test('Private thoughts, unrelated quoted requests and a single outing cannot turn an answer into dating',()=>{
 for(const words of ['(Will you be my girlfriend?) Hi.','*Will you be my girlfriend?* Hi.','Could we go on a date?','Are you my girlfriend?','She asked, “Will you be my girlfriend?”','What if I asked you to be my girlfriend?','Will you be my partner?','Will you be my partner for the project?','Do you like me? Will you be my girlfriend?']){
   const q=say(setup(),words);
   assert.ok(!q.requests[0]?.datingRequest,words);
   if(q.requests[0])assert.equal(npc(deliver(q,'Yes.')).dating,false,words);
 }
 const action=play(setup(),{text:'Will you be my girlfriend?',mode:'do',target:a},()=>.4,true);
 assert.ok(!action.requests.some(r=>r.datingRequest));
});
test('Invalid relationship timestamps fail save validation',()=>{
 const s=setup();
 for(const value of [-1,'yesterday',s.time+1]){
   npc(s).loveDeclaredAt=value;assert.throws(()=>saved(s));
 }
});
test('Direct language recognizes names and common styles without reading a third party’s mind',()=>{
 for(const proposal of [official,'Will you be my gf?','Kaede, would you like to be my girlfriend?','I love you, too. Can we make it official?','*I look at her* So... wanna be my girlfriend?','Can I be your boyfriend?','Can I call you my girlfriend?','Would you officially be my girlfriend?','Kuroda-san, would you like to be in a relationship with me?','I wanted to ask you, will you be my girlfriend?','Do you want me to be your boyfriend?','Let’s start dating.','Will you be my girlfriend, Kaede Kuroda?'])assert.ok(datingProposal(proposal,'Kaede Kuroda'),proposal);
 for(const yes of ['Yes!','I’d love to.','Yes, of course I will.','I’d love to be your girlfriend!','I’m your girlfriend now.','I thought you’d never ask. Yes!','Yes, Ren.','Y-yes, Ren-kun. I’ve wanted this for so long!','Yes. I’m in love with you.','Yes, I would absolutely love to be your girlfriend!','Of course! I’ll be your girlfriend.'])assert.ok(datingAcceptance(yes,'Ren'),yes);
 for(const love of ['Ren, I love you.','I’m in love with you.','I’ve been in love with you for years.','I’ve fallen for you.','I-I’m in love with you, Ren-kun.','I’ve been in love with you since the day we met.'])assert.ok(declaresLove(love,'Ren'),love);
 for(const wrong of ['She told me “I love you.”','I love you as a friend.','I love your books.','What if I love you?','*I love you*','(I’m in love with you.)','I don’t love you.','I love you like a brother.','I love you. As friends.','I love you. Just not romantically.'])assert.ok(!declaresLove(wrong,'Ren'),wrong);
});

test('A long declaration and offer survive a name change, export and reload',()=>{
 const t=say(setup(),'You had something to say?');
 const intro='I remember our walks by the river and our late night conversations. '.repeat(7);
 const long=saved(deliver(t,intro+'I love you, Ren. Would you be my boyfriend, Ren?'));
 assert.equal(status(long),'Confessed feelings');
 assert.match(npc(long).relationshipTalk.open.text,/my boyfriend, Ren/);
 npc(long).knownName='Nao';
 const next=say(saved(long),'I’d love to be your boyfriend!');
 assert.equal(status(saved(deliver(next,'I’m happy!'))),'Girlfriend');
});
test('A short acceptance is retained once, replaced on a reroll, and checked on import',()=>{
 const q=say(setup(),official);
 const s=deliver(q,'Yes.');
 assert.equal(npc(s).important.filter(m=>m.speaker===a&&m.text.includes('Yes.')).length,1);
 const wrong=structuredClone(s);
 wrong.log.find(r=>r.relationshipChange).relationshipChange='married';
 assert.throws(()=>saved(wrong));
 deliver(q,'I need time.');
 assert.ok(!npc(s).important.some(m=>m.speaker===a&&m.text.includes('Yes.')));
 const t=text(setup(),official);
 const sms=deliver(t,'Yes.');
 assert.equal(npc(sms).important.filter(m=>m.speaker===a&&m.text.includes('Yes.')).length,1);
 thread(sms,a).at(-1).relationshipChange='married';
 assert.throws(()=>saved(sms));
});
