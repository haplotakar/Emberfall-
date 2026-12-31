// Legacy conversation records, independent of the active dialogue model.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,npc} from './decision-scene.mjs';
import {pastRelationship,sameFinding} from '../dist/relationship-history.js';
import {recordRelationship} from '../dist/relationship-ui.js';
import {snapshot} from '../dist/snapshot.js';
import {setGender} from '../dist/names.js';
const love='I’m in love with you, Ren.',request='Would you be my girlfriend?',yes='Yes, I would.';
function scene(count=1){
 const s=city({count,target:1000,guests:count===1?[a]:[a,b],relation:'stranger',seed:233});
 s.id='coffee';s.world='tokyo';
 setGender(s.config.cast[a],'Female');
 Object.assign(npc(s),{met:true,introduced:90,knownName:'Ren',trust:37,affection:6,memories:[],important:[]});
 s.log=[];return s;
}
const player=(text,time=120,extra={})=>({who:'you',text,time,target:a,...extra});
const actor=(text,time=120,extra={})=>({who:a,text,time,...extra});
const oldText=(id,who,text,time,key)=>({key,time,tag:'text',id,who,text});
const remembered=(text,time=120,extra={})=>({kind:'witnessed',text,time,partner:a,oneToOne:true,...extra});
const scan=s=>pastRelationship(s,a);
test('A read-only scan matches both speakers, keeps the original date and cannot apply the same match twice',()=>{
 const s=scene();s.log=[actor('“'+love+'”',88),player(request),actor('“'+yes+'”')];
 const before=structuredClone(s),f=scan(s);
 assert.equal(f.kind,'dating');assert.equal(f.answer.who,'npc');assert.equal(f.love.at,88);
 assert.deepEqual(s,before);
 const copy=snapshot(s);assert.ok(recordRelationship(copy,a,f.kind,f));
 const end=saved(copy),p=npc(end);
 assert.equal(p.dating,true);assert.equal(p.loveDeclaredAt,88);assert.equal(p.togetherSince,120);
 assert.equal(p.relationshipTalk.answers.dating.at,120);assert.equal(p.relationshipTalk.answers.dating.source,'npc');
 assert.equal(scan(end),undefined);assert.ok(!recordRelationship(end,a,f.kind,f));
 assert.equal(end.time,s.time);assert.deepEqual(end.log.slice(0,-1),s.log);
 assert.deepEqual(end.config.cast[a],s.config.cast[a]);
 assert.deepEqual(s,before);
});
test('The older memory bank and current memories are one continuous conversation, even with a second cast member',()=>{
 const s=scene(2),p=npc(s);
 p.older=[remembered('Kaede: “'+love+'”',23,{literal:true,speaker:a}),remembered('Traveler said: '+request,46)];
 p.memories=[remembered('Kaede: Kaede smiles. “Of course I will!”',46,{literal:true,speaker:a})];
 const f=scan(s);
 assert.equal(f.kind,'dating');assert.equal(f.love.at,23);assert.equal(f.offer.at,46);
 assert.equal(pastRelationship(s,b),undefined);
 p.older[1].partner=b;assert.equal(scan(s).kind,'feelings');
 p.older[0].oneToOne=false;assert.equal(scan(s),undefined);
});
test('Sparse important memories and pins can recall a confession but cannot pair a stray yes',()=>{
 const s=scene(),p=npc(s);
 p.important=[remembered('Traveler said: '+request),remembered('Kaede: Yes.')];
 assert.equal(scan(s),undefined);
 p.pins=[remembered('Kaede said over the phone: “'+love+'”',86,{kind:'private'})];
 const f=scan(s);assert.equal(f.kind,'feelings');assert.equal(f.love.channel,'call');
 assert.ok(recordRelationship(s,a,'feelings',f));
 assert.equal(npc(s).dating,false);assert.equal(npc(s).loveDeclaredAt,86);assert.equal(scan(s),undefined);
});
test('Texts in two threads cannot share a yes. A character can be the one asking.',()=>{
 const s=scene(2);
 s.phone={serial:2,book:[oldText(a,a,'Can we make it official?',32,1),oldText(b,'you','Yes!',33,2)]};
 assert.equal(scan(s),undefined);assert.equal(pastRelationship(s,b),undefined);
 s.phone.book.push(oldText(a,'you','Yes, Kaede!',34,3));s.phone.serial++;
 const f=scan(s);assert.equal(f.answer.who,'player');assert.equal(f.answer.channel,'text');
 assert.ok(recordRelationship(s,a,'dating',f));
 assert.equal(npc(s).relationshipTalk.answers.dating.askedAt,32);
 assert.equal(npc(s).relationshipTalk.answers.dating.source,'player');
 assert.equal(npc(s).togetherSince,34);assert.equal(npc(s,b).dating,false);
});
test('A call cannot agree to a question in the room, and an unrelated line expires a question',()=>{
 const s=scene();
 const atPhone={channel:'call',peer:a};
 for(const rows of [[player(request),actor(yes,121,atPhone)],[player(request),actor(yes,319)],
     [player(request),actor('Tea?'),player('Yes!')],[player(request),actor('Maybe later.'),actor('Yes!')],
     [player(request),actor('*Nods*')],[player('What if you asked me to be your girlfriend?'),actor(yes)],
     [player(request,56,{action:true}),actor(yes,56)],[player(request),actor(yes,120,{shownKey:1})],
     [player(request),actor(yes,120,{delivery:'failed'})],[{who:'thought',text:request,time:120},actor(yes)]]){
   s.log=rows;assert.equal(scan(s),undefined,JSON.stringify(rows));
 }
 s.log=[player(request,20,atPhone),actor('“Yes.”',21,atPhone)];
 assert.equal(scan(s).answer.channel,'call');
});
test('Later boundaries across channels block stale evidence and save identity is checked again',()=>{
 const s=scene();
 s.log=[actor(love,18),player(request),actor(yes)];
 const f=scan(s);
 for(const change of [s=>s.id='another-save',s=>s.world='elsewhere',s=>s.log.pop(),
    s=>s.phone={book:[oldText(a,a,'Let’s just be friends.',220,1)]},s=>s.log.push(player('I want to break up.',225)),
    s=>s.log.push(actor('We’re not dating anymore.',222)),s=>s.log.push(actor('I think we should just be friends.',230)),
    s=>s.log.push(actor('Let’s break up.',230)),
    s=>npc(s).spaceRequested=true,s=>npc(s).endedAt=123,s=>npc(s).rejected=true,s=>npc(s).noRomance=true,
    s=>s.pending='job',s=>s.pendingCheck={},s=>s.invite={},s=>s.config.romance='off']){
    const copy=structuredClone(s);change(copy);
    assert.ok(!sameFinding(f,scan(copy)));assert.equal(recordRelationship(copy,a,'dating',f),false);
    assert.equal(npc(copy).dating,false);
 }
 s.log.push(player(request,220),actor('Not yet.',220));
 assert.equal(scan(s).kind,'feelings');
});
test('Narrator, player thoughts, secondhand speech, cards and other people are never evidence',()=>{
 const s=scene(2);
 s.config.cast[a].history='I love you.';s.scene.premise='I love you.';
 s.log=[{who:'event',text:love,time:42},player(love,46),{who:b,text:'“I love you.”',time:46}];
 npc(s).memories=[remembered('Kaede: “I love you.”',62,{speaker:b}),
    remembered('Kaede: She said, “I love you.”',63,{speaker:a,literal:true}),
    remembered('Kaede: (I love you.)',65,{speaker:a}),remembered('Kaede: *I love you*',66,{speaker:a})];
 assert.equal(scan(s),undefined);
});
test('Archive filtering keeps short answers, split speech and later boundaries in a large unrelated history',()=>{
 const s=scene(2),p=npc(s);
 p.older=Array.from({length:4000},(_,i)=>remembered('Kaede: “I love this book about friendship. Chapter '+i+' is my favourite.”',50,{speaker:a,literal:true}));
 assert.equal(scan(s),undefined);
 p.older[3921]=remembered('Kaede: “I’m in love” Kaede takes a breath. “with you.”',53,{speaker:a,literal:true});
 p.older[3922]=remembered('Traveler said: Can we go steady?',54);
 p.older[3923]=remembered('Kaede: “Yes!”',54,{speaker:a,literal:true});
 const f=scan(s);assert.ok(f.love);assert.equal(f.kind,'dating');assert.equal(f.answer.text,'Yes!');
 p.memories.push(remembered('Traveler said: I don’t want to be with you anymore.',55));
 assert.equal(scan(s),undefined);
});
test('When a confession and an offer share a line, each timeline still needs its own reply',()=>{
 const s=scene();s.log=[actor('I love you. Would you be my boyfriend?',533)];
 assert.equal(scan(s).kind,'feelings');
 const next=snapshot(s);next.id='a-branch';
 next.log.push(player('Yes!',534));
 const f=scan(next);assert.equal(f.kind,'dating');assert.ok(f.love);
 assert.equal(f.answer.who,'player');assert.equal(scan(s).kind,'feelings');
});
