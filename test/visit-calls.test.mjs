import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {dial,endCall,thread} from '../dist/phone.js';
import {hasNumber} from '../dist/connections.js';
import {handset,delayed,setAlias} from '../dist/handset.js';
import {linkPair} from '../dist/peer-bonds.js';
import {sendOnly} from '../dist/phone-photos.js';
import {applyMapChange,removePlace,savePlace} from '../dist/map-changes.js';
import {contactId,relayRequest} from '../dist/visit-calls.js';
import {familyCards,generateRelative,addRelative} from '../dist/family.js';
import {replaceLine} from '../dist/provider.js';
import {book,meetingNow,planContext} from '../dist/plans.js';
import {nextVisitor,beginVisit,visitRoute} from '../dist/visits.js';
import {visitAsk,visitDelay} from '../dist/visit-language.js';
import {activity,advance,present,moveRoom,observe} from '../dist/world.js';
import {travelTime} from '../dist/geography.js';
import {areaKey,actorRoom,createRoom,editRoom,reconcileRooms} from '../dist/rooms.js';
import {snapshot} from '../dist/snapshot.js';
const other='guest2';
const scene=(opts={})=>city({count:3,target:1000,seed:284,...opts});
const turn=(s,line,ai=true,id=null)=>play(s,{text:line,target:id},()=>.9,ai);
const sms=(s,line,ai=true,id=a)=>play(s,{sms:{id,text:line}},()=>.9,ai);
const answer=(result,line)=>{
 const request=result.requests[0];assert.ok(request);
 replaceLine(result.s,request,line,{backend:'openrouter',model:'test/character'});return result.s;
};
const plans=(s,id=a)=>s.people[id].arrangements||[];
const trip=(s,id=a)=>plans(s,id)[0];
const call=(s,id=a)=>{assert.ok(dial(s,id,true));return s;};
const prompt=result=>JSON.parse(result.requests[0].prompt[1].content);
function here(s,id=a){assert.ok(present(s).includes(id));assert.equal(trip(s,id).status,'kept');}
const arrive=(s,id=a)=>{advance(s,trip(s,id).arrival-s.time);here(s,id);};
const come='Can you come over?';

test('The spoken acceptance starts real travel, survives hangup, a save and a change of routine, then arrives exactly once',()=>{
 let s=scene();s.room='kitchen';
 const origin=activity(a,s.time,s)[1];
 const min=travelTime(s.config,origin,s.place);
 const result=turn(call(s),'*I close the window.* Can you come over? (surprise741)');
 const ctx=prompt(result);
 assert.match(ctx.plansWithPlayer.tentative.where,/Kitchen/);
 assert.match(ctx.plansWithPlayer.tentative.when,/leave now/);
 assert.doesNotMatch(JSON.stringify(ctx),/surprise741|close the window/);
 assert.equal(trip(result.s),undefined);assert.equal(trip(s),undefined);
 s=answer(result,'Of course. I’m on my way!');
 const when=trip(s).arrival;
 assert.equal(when,660+min);assert.equal(trip(s).time,when);
 assert.equal(activity(a,s.time,s)[1],null);assert.equal(meetingNow(s,a).status,'traveling');
 assert.ok(endCall(s));
 s=saved(s);
 advance(s,when-s.time-1);assert.ok(!present(s).includes(a));
 arrive(s);assert.equal(trip(s).metAt,when);
 assert.equal(s.people[a].lastRoom,'kitchen');
 s=saved(s);advance(s,10);here(s);
 assert.equal(s.log.filter(r=>r.text==='Kaede arrives.').length,1);
 assert.equal(s.journal.filter(r=>/^Kaede joined you at /.test(r.text)).length,1);
 assert.equal(s.people[a].arrangements.length,1);
});

test('Invitations and replies in everyday language work on calls and texts, even with terse or qualified ETAs',()=>{
 const inputs=[
   ['Come over!',"I'm on my way."],
   ['Could you drop by my apartment?', 'Of course.'],
   ['I need help. Get over here!','OMW'],
   ['Can you join us here now?','Heading over now!'],
   ['Wanna come over right now?', 'Be right there.'],
   ['Please come here.',"I’ll be there in 20 minutes.",20],
   ['Can you head over to my house?', 'Give me fifteen minutes.',15],
   ['Can you come over here now?', 'Sure. See you in half an hour.',30],
   ['Can you come to my place?', 'Yeah, give me 25.',25],
   ['Could you swing by?', 'Absolutely!'],
   ['Can you come over?','I’ll grab my keys. See you soon.'],
   ['Can you come over?','I’d love to!'],
   ['Please come by.','I’m grabbing my jacket.'],
   ['How are you? Can you drop by?','I can head over now.'],
   ['Could you join me here?','I’ll be there in ten.'],
   ['Will you come over now?', '👍'],
   ['Come on over!', 'On my way. Should I bring anything?']
 ];
 for(const [input,reply,minutes] of inputs){
   for(const channel of ['call','text']){
     const s=scene();s.room='kitchen';
     const result=channel==='call'?turn(call(s),input):sms(s,input);
     const next=answer(result,reply);
     const a1=trip(next),test=channel+' '+input+' '+reply;
     assert.equal(a1?.place,'home',test);assert.equal(a1.room,'kitchen',test);assert.equal(a1.channel,channel);
     assert.equal(a1.depart,660,test);
     if(minutes)assert.equal(a1.arrival,660+minutes,test);
     if(channel==='text')assert.equal(thread(next,a).at(-1).planChange.kind,'visiting');
     else endCall(next);
     arrive(saved(next));
   }
 }
 assert.equal(visitDelay('I can be there in twenty-five minutes.'),25);
});

test('No one moves on a thought, unspoken gesture, vague question, rejection, availability check or future invitation',()=>{
 for(const line of ['(Can you come over?)','*I mime come over.*','Do you remember when you came over?','Can I come over?',
  'I’ll come over to your place.', 'Should we invite Faye to come over?', 'Why did you come here?', 'Don’t come over!',
  'Are you on your way?', 'I wish you could come over.', 'Would you come over tomorrow?', 'Could you come over later?',
  'Can you come over after work?', 'Can you come see me tonight?', 'Can you hear me?', 'I see you.','Are you able to see me?']){
   const result=turn(call(scene()),line);
   if(result.requests.length)answer(result,'Sure, sounds good.');
   assert.equal(trip(result.s),undefined,line);
 }
 for(const reply of ["I can't come over.",'Maybe later.','I wish I could.','Do you want me to come over?', 'Not today.', 'What time?', 'I’ll try.', 'If I can make it.', 'I’m not on my way yet.', 'I can’t, sorry.', 'Are you sure?', 'Where are you?', 'I’m on my way to work.']){
   const x=answer(sms(scene(),come),reply);
   assert.equal(trip(x),undefined,reply);
 }
});

test('An NPC asks to visit, the player can decline or invite them in, and changing their own reply does not annul player consent',()=>{
 const offer=answer(sms(scene(),'Want a little company?'),'Can I come over?');
 assert.equal(trip(offer),undefined);assert.equal(offer.people[a].proposal.from,'npc');
 const no=sms(offer,'No, not yet.');assert.equal(trip(no.s),undefined);assert.equal(no.s.people[a].proposal,undefined);
 const yes=turn(call(saved(offer)),'Yes, please do.');
 assert.equal(trip(yes.s)?.from,'npc');assert.equal(trip(yes.s).channel,'text');
 answer(yes,'I’ll bring a sweater.');answer(yes,'All right, I’m leaving now.');
 assert.equal(plans(yes.s).length,1);
 const {s}=yes;endCall(s);arrive(saved(s));
});

test('A counterproposal still requires agreement. Time-specific visits do not start at the time of the call',()=>{
 const next=answer(sms(scene(),come),'How about 3 PM instead?');
 assert.equal(trip(next),undefined);assert.equal(next.people[a].proposal?.time,900);
 const yes=sms(next,'Sure, see you then.').s;
 assert.equal(trip(yes)?.time,900);assert.ok(trip(yes).depart>yes.time);
 const timed=answer(sms(scene(),'Can you come over to my house at 2 PM?'),'Yes, I will.');
 assert.equal(trip(timed)?.time,840);assert.ok(trip(timed).depart>timed.time);
});

test('The last reply can be replaced by a refusal, and a new acceptance creates a single fresh trip and updated text receipt',()=>{
 const result=sms(scene(),come);
 let s=answer(result,'I’m walking out the door now.');
 assert.ok(trip(s));assert.ok(thread(s,a).at(-1).planChange);
 answer(result,'Sorry, I can’t make it.');
 assert.equal(trip(s),undefined);assert.equal(thread(s,a).at(-1).planChange,undefined);
 answer(result,'I’ll be there in twenty minutes.');
 assert.equal(plans(s).length,1);assert.equal(trip(s).arrival,680);
 const second=answer(sms(s,come),'I’m already on my way.');
 assert.equal(plans(second).length,1);assert.equal(trip(second).arrival,680);
 const cancelled=answer(sms(second,'Never mind, cancel our plans.'),'Okay. I’ll go back.');
 assert.equal(trip(cancelled).status,'cancelled');
 advance(cancelled,30);assert.ok(!present(cancelled).includes(a));
});

test('The guest goes to the agreed room, waits there if the player moves, then recognizes them on return',()=>{
 let s=scene();
 const room=createRoom(s,'Music room');
 s.room=room;
 s=answer(sms(s,'Can you come here?'),'Sure.');
 assert.equal(trip(s).room,room);
 const eta=trip(s).arrival;
 moveRoom(s,{room:'kitchen'});
 s=saved(s);advance(s,eta-s.time);
 assert.equal(trip(s).status,'confirmed');assert.equal(meetingNow(s,a).status,'waiting');
 assert.equal(nextVisitor(s),undefined);
 assert.ok(!present(s).includes(a));assert.equal(actorRoom(s,a,s.time,'home'),room);
 const late=saved(s);advance(late,61);assert.equal(trip(late).status,'missed');
 moveRoom(s,{room});here(s);
 assert.equal(actorRoom(s,a,s.time,'home'),room);
});

test('When the player shares a current venue, “come over” follows the invitation, “my house” follows the address',()=>{
 for(const [where,expected,room] of [['Can you join me here?', 'tavern','booth'],['Come over, please.','tavern','booth'],
    ['Can you come over to my place?', 'home','main'],['Can you come to the garden now?', 'park','main']]){
   const s=scene();s.place='tavern';s.room='booth';
   const x=answer(sms(s,where),'I’m on my way.');
   assert.equal(trip(x)?.place,expected,where);assert.equal(trip(x).room,room,where);
 }
});

test('The clock, including a midnight crossing, drives arrivals while other characters and the player can keep talking',()=>{
 let s=scene({time:'23:56',guests:[b]});
 s=answer(sms(s,come),'Give me twenty minutes.');
 const eta=trip(s).arrival;
 s=turn(s,'Have some tea, Faye.',false,b).s;
 assert.equal(trip(s).arrival,eta);assert.ok(present(s).includes(b));assert.ok(!present(s).includes(a));
 const wait=turn(saved(s),'*I wait for Kaede to arrive.*',false);
 assert.equal(wait.s.time,eta);assert.ok(eta>1440);here(saved(wait.s));
});

test('Guests who are already in the room or bound by another commitment cannot be teleported or booked twice',()=>{
 const hereNow=scene({guests:[a]});
 assert.equal(visitRoute(hereNow,a,{place:hereNow.place}).here,true);
 const check=answer(sms(hereNow,come),'I’m right here.');
 assert.equal(trip(check),undefined);
 const busy=scene();
 assert.equal(book(busy,a,{place:'park',room:'main',time:680,title:'Tea'}).kind,'confirmed');
 const request=sms(busy,come);
 assert.ok(prompt(request).plansWithPlayer.tentative.conflict);
 const next=answer(request,'I’m coming.');
 assert.equal(plans(next).length,1);assert.equal(trip(next).place,'park');
 assert.equal(request.requests[0].row.planChange.kind,'conflict');
 const untouched=saved(next);
 assert.equal(beginVisit(untouched,a,{place:'home'}).kind,'conflict');
 assert.deepEqual(plans(untouched),plans(next));
});

const ask='Kaede, can you call Faye and invite her over?';
const called='*Kaede phones Faye.* “Can you come over? We’re in the kitchen.”';
const together=opts=>scene({guests:[a],...opts});
const receipt=(s,id)=>s.people[id].memories.filter(m=>m.visitToken);

test('A companion can actually reach a mutual friend. Only the invitation crosses the private call',()=>{
 const s=together({numbers:false});linkPair(s,a,b,2);
 const result=turn(s,'My secret is mint846. '+ask+' (surprise985)');
 const request=result.requests[0];
 assert.equal(request.id,a);assert.equal(request.relay.guest,b);
 assert.match(request.prompt[0].content,/contact the guest/);
 assert.doesNotMatch(JSON.stringify(request.prompt),/surprise985/);
 assert.equal(trip(result.s,b),undefined);
 const next=answer(result,called);
 assert.ok(!trip(next,a)&&!trip(next,other));
 const q=trip(next,b);
 assert.equal(q.invitedBy,a);assert.equal(q.channel,'call');assert.equal(q.place,'home');
 assert.equal(hasNumber(next,b),false);
 assert.equal(receipt(next,a).length,1);assert.equal(receipt(next,b).length,1);
 assert.match(receipt(next,b)[0].text,/Kaede invited me/);
 assert.doesNotMatch(JSON.stringify(next.people[b].memories),/mint846|surprise985/);
 assert.equal(meetingNow(next,b).status,'traveling');
 assert.equal(planContext(next,b).agreements[0].initiatedBy,'Kaede');
 const again=saved(next);arrive(again,b);assert.ok(present(again).includes(a));
 assert.equal(hasNumber(again,b),false);
 assert.equal(again.log.filter(m=>m.text==='Faye arrives.').length,1);
 assert.equal(trip(s,b),undefined);
});

test('A performed call from the scene or a relay while the player is on the phone resolves only the guest',()=>{
 for(const [input,reply,channel] of [
   ['Who else could join us?','*Kaede phones Faye.* “Can you come over?”','call'],
   ['That sounds nice.','*Kaede texts Faye and invites her over.*','text'],
   [ask,'Just got off the phone with Faye. She’s on her way.','call'],
   ['Can you text Faye to come over?', 'Faye said yes. She’ll be here in twenty minutes.','text']
 ]){
   const result=turn(together(),input,true,a);
   const out=answer(result,reply);
   assert.ok(!out.invite&&!out.trip&&!trip(out),reply);
   const q=trip(out,b);
   assert.equal(q?.channel,channel,reply);assert.equal(q.invitedBy,a);
   if(channel==='text'&&reply.includes('twenty'))assert.equal(q.arrival,680);
   arrive(saved(out),b);
 }
 for(const mode of ['call','text']){
   let s=scene();s.place='tavern';s.room='booth';
   const out=answer(mode==='call'?turn(call(s),ask):sms(s,ask),'Just talked to her. She’s on her way.');
   if(mode==='call')endCall(out);
   assert.equal(trip(out,b)?.room,'booth');assert.equal(trip(out,b).place,'tavern');
   assert.ok(!trip(out));arrive(saved(out),b);
 }
});

test('An unanswered call, a question or a story is not an agreement. Ambiguous names cannot pick a random guest',()=>{
 for(const reply of ['*She calls Faye.* “No answer.”','It went to voicemail.','I’ll give her a call.',
   'I’ll be right there.','I’m heading over myself.', 'Faye isn’t coming.', 'I didn’t call her.', 'She said no.',
   'I called Faye yesterday to invite her over.', 'I might call her.', '*She dials Faye.* “Are you free?”',
   'She’s coming tomorrow.', 'Should I invite her over?', '*She calls Jin and asks him to come over.*',
   'I called Faye to ask whether she wants to come over but she hasn’t answered yet.']){
   const out=answer(turn(together(),ask),reply);
   assert.deepEqual([a,b,other].map(id=>plans(out,id).length),[0,0,0],reply);
   assert.equal(receipt(out,b).length,0);
 }
 const s=together();
 s.config.cast[b].name='Faye Reed';s.config.cast[other].name='Faye Allen';
 assert.ok(!contactId(s,'Faye',a));assert.ok(!relayRequest(s,a,ask));
 assert.equal(contactId(s,'call Faye Allen',a),other);
 assert.equal(trip(answer(turn(s,ask,true,a),called),b),undefined);
});

test('A short two-turn handoff can finish a call after reloading, without carrying it into unrelated conversations',()=>{
 const s=answer(turn(together(),ask),'*She dials Faye.* “Are you free?”');
 assert.equal(trip(s,b),undefined);
 const next=answer(turn(saved(s),'What did she say?',true,a),'She’s on her way!');
 assert.equal(trip(next,b)?.invitedBy,a);
 const stale=saved(s);advance(stale,19);
 assert.equal(trip(answer(turn(stale,'How is your friend?',true,a),'She’s on her way!'),b),undefined);
 const otherThread=answer(sms(saved(s),'How did it go?'),'She’s on her way!');
 assert.ok(!trip(otherThread,b));
});

test('Replacing a relayed answer undoes its trip and both private receipts, preserving existing plans and unrelated facts',()=>{
 const s=together();
 const q=book(s,b,{title:'Tea',time:900,place:'park',room:'main'});
 assert.equal(q.kind,'confirmed');const before=snapshot(s);
 const result=turn(s,ask);
 let out=answer(result,'She said yes. She’ll be here in fifteen minutes.');
 assert.equal(plans(out,b).length,2);
 assert.equal(plans(out,b)[1].arrival,675);
 assert.equal(meetingNow(out,a)?.status,'hosting');
 assert.equal(receipt(out,b).length,1);
 out=answer(result,'It went to voicemail.');
 assert.equal(meetingNow(out,a),undefined);
 assert.deepEqual(plans(out,b),plans(before,b));
 assert.equal(receipt(out,b).length,0);assert.equal(receipt(out,a).length,0);
 assert.equal(result.requests[0].row.planChange.kind,'unavailable');
 out=answer(result,called);
 assert.equal(plans(out,b).length,2);
 assert.equal(receipt(out,b).length,1);assert.equal(receipt(out,a).length,1);
 assert.equal(saved(out).people[b].arrangements[0].title,'Tea');
 assert.deepEqual(plans(s,b),plans(before,b));assert.equal(receipt(s,b).length,0);
});

test('A generated family member can be reached through her daughter without giving the player a private number',()=>{
 const base=together({count:2,numbers:false});
 const me=familyCards(base.config)[0];
 const opts={anchor:me.worldKey,role:'mother',address:'apartment',name:'Family Apartment',
    card:generateRelative(base.config,me,'mother','visit-mom')};
 const s=addRelative(base,opts);
 assert.equal(s.people[a].castTies[other].label,'my mother');
 assert.equal(contactId(s,'your mom',a),other);
 assert.equal(hasNumber(s,other),false);
 const visit=turn(s,'Kaede, could you call your mom and invite her over?',false,a);
 assert.equal(trip(visit.s,other)?.invitedBy,a);
 assert.equal(hasNumber(visit.s,other),false);arrive(saved(visit.s),other);
});

test('The guest is told the specific room even if a companion supplies a different one, without teleporting the player',()=>{
 const out=answer(turn(together(),'Who else could join us?',true,a),called);
 assert.equal(trip(out,b).room,'kitchen');assert.equal(areaKey(out),'main');
 const next=saved(out);
 advance(next,trip(next,b).arrival-next.time);
 assert.equal(meetingNow(next,b).status,'waiting');assert.ok(!present(next).includes(b));
 moveRoom(next,{room:'kitchen'});here(next,b);
});
test('A narrated call or invitation is performed once. Thoughts, nicknames without numbers and other senses of “call” stay local',()=>{
 for(const input of ['*I call Faye and invite her over.*','*I call Faye.* Can you come over?','*I pull out my phone and call Faye.* Come here now.']){
   const result=turn(scene(),input+' (surprise718)');
   assert.equal(result.s.phone.active.id,b);
   assert.doesNotMatch(JSON.stringify(prompt(result)),/surprise718/);
   assert.equal(result.requests.length,1);
   const next=answer(result,'On my way!');
   assert.equal(trip(next,b)?.channel,'call',input);
   assert.ok(endCall(next));arrive(saved(next),b);
 }
 const nick=scene();setAlias(nick,b,'Blue Wind');
 assert.equal(turn(nick,'*I dial Blue Wind.*').s.phone.active.id,b);
 for(const line of ['*I call Faye a genius.*','*I call Faye a taxi.*','*I call out to Faye.*','(I call Faye and invite her over.)',
   'I should call Faye.', 'I call Faye.', '*I pretend to call Faye.*']){
   const result=turn(scene(),line,false);
   assert.ok(!result.s.phone?.active&&!trip(result.s,b),line);
 }
 const unlisted=turn(scene({numbers:false}),'*I call Faye and invite her over.*',false);
 assert.ok(!unlisted.s.phone?.active&&!trip(unlisted.s,b));
 const asking=turn(together(),'*I ask Kaede to call Faye and invite her over.*',false);
 assert.equal(trip(asking.s,b)?.invitedBy,a);
});

test('An invitation delivered later retains the original place and room. A missed call never issues an invitation',()=>{
 const original=scene({time:'02:00'});handset(original).timing='life';original.room='kitchen';
 const noAnswer=turn(original,'*I call Kaede.* Come over now.');
 assert.equal(noAnswer.requests.length,0);
 assert.equal(noAnswer.s.phone.book.at(-1).text,'No answer');
 assert.ok(!trip(noAnswer.s)&&!noAnswer.s.people[a].proposal);
 const queued=sms(original,come);
 assert.equal(queued.requests.length,0);assert.equal(delayed(queued.s,a).length,1);
 let s=saved(queued.s);s.place='tavern';s.room='booth';
 advance(s,300,false);
 assert.ok(!trip(s));assert.ok(delayed(s,a)[0].readAt>s.time-300);
 const reply=play(saved(s),{lead:{id:a,delayed:true}},()=>.9,true);
 assert.match(prompt(reply).plansWithPlayer.tentative.where,/Kitchen/);
 assert.ok(!prompt(reply).delayedMessages.at);
 const guest=answer(reply,'Just saw this. I’m on my way.');
 assert.equal(trip(guest)?.place,'home');assert.equal(trip(guest).room,'kitchen');
 assert.equal(trip(guest).depart,s.time);
 const later=saved(guest);advance(later,trip(later).arrival-later.time);
 assert.ok(!present(later).includes(a));assert.equal(meetingNow(later,a).status,'waiting');
 assert.equal(actorRoom(later,a,later.time,'home'),'kitchen');
});

test('Clarification on the same call, an ETA and a counteroffer each preserve the correct destination and clock',()=>{
 let x=answer(turn(call(scene()),come),'Sure, where are you?');
 assert.equal(trip(x),undefined);
 x=answer(turn(x,'In the kitchen, at my place.'),'I can head over. I should be there by 11:30.');
 assert.equal(trip(x)?.room,'kitchen');assert.equal(trip(x).arrival,690);
 const timed=answer(sms(scene(),come),'I’ll be there at 4.');
 assert.equal(trip(timed),undefined);assert.equal(timed.people[a].proposal.time,960);
 const agree=sms(timed,'Sounds good.').s;assert.equal(trip(agree)?.time,960);
 const later=answer(sms(scene(),come),'I’m on my way. Be there in twenty.');
 assert.equal(trip(later)?.arrival,680);
 const left=answer(sms(scene(),come),'Give me a few minutes.');assert.ok(trip(left));
 const pending=answer(sms(scene(),come),'Where are you?');
 advance(pending,70);
 const stale=answer(sms(pending,'How are you?'),'Sure, yes.');
 assert.equal(trip(stale),undefined);
});

test('Confusing phrases and new topics neither disclose the current room nor turn into a trip',()=>{
 for(const line of ['Can you come up with a movie?','Please get over it.', 'How did you come to this conclusion?',
 'Can you get to know me?', 'Pick me up a coffee, please.', 'Would you come to think of it?',
 'Can you come to my party tomorrow?','No need to come over.']){
   assert.ok(!visitAsk(line,'player')||line.includes('tomorrow'),line);
   const next=sms(scene(),line);
   assert.ok(!next.s.people[a].proposal?.visit,line);
   assert.ok(!trip(answer(next,'Sure.')),line);
 }
 for(const reply of ['Do you want me to be there?', 'I’ll see if I can.', 'I think I can make it.',
 'Can I come over?', 'Would you rather I come by?', 'I was heading to work.']){
   assert.ok(!trip(answer(sms(scene(),come),reply)),reply);
 }
});

test('A visit survives changes to the map and imported saves reject invalid guests, self invitations and bad timing',()=>{
 const scene1=scene();scene1.room=createRoom(scene1,'Workshop');
 const onWay=answer(sms(scene1,come),'I’m on my way.');
 for(const fields of [{visit:1},{invitedBy:a},{invitedBy:'missing'},{arrival:3}]){
   const bad=snapshot(onWay);Object.assign(trip(bad),fields);assert.throws(()=>saved(bad),/Invalid save/);
 }
 onWay.config=editRoom(onWay,'home',onWay.room,null).cfg;
 reconcileRooms(onWay);const restored=saved(onWay);
 assert.equal(trip(restored).room,'main');assert.equal(areaKey(restored),'main');
 arrive(restored);
});

test('An enthusiastic answer plus a quick preparation is different from wanting tea or asking for a rain check',()=>{
 for(const [reply,coming] of [
   ["Aw, that's so sweet of you Ren. I'd love a cuppa. Let me just save this project real quick.",true],
   ["That sounds lovely. Let me lock up.",true],
   ["I’m grabbing my keys now.",true],
   ["I’d love a cuppa.",false],
   ["I just need to save this project.",false],
   ["Sounds lovely. Let me save this project after my shift.",false],
   ["I'd love to, but I can't leave work just yet.",false],
   ["I’ll grab my keys when I get off work.",false],
   ["I’d love to, but I’m busy right now.",false]
 ]){
   const x=turn(call(scene()),'Would you come over here now? I just made some tea.');
   const next=answer(x,reply);
   assert.equal(!!trip(next),coming,reply);
   if(coming){endCall(next);arrive(saved(next));}
 }
});

test('Text only freezes the meeting spot even if the player leaves before asking for a reply from a guest or intermediary',()=>{
 for(const direct of [true,false]){
    const s=scene();s.room='kitchen';
    sendOnly(s,a,direct?come:ask);
    assert.deepEqual(s.phone.book.at(-1).inviteAt,{place:'home',room:'kitchen'});
    s.place='tavern';s.room='booth';
    const result=play(saved(s),{lead:{id:a,delayed:true}},()=>.9,true);
    const out=answer(result,direct?'I’ll be right over.':'I asked Faye and she’s on her way!');
    const a1=trip(out,direct?a:b);
    assert.equal(a1.place,'home');assert.equal(a1.room,'kitchen');
 }
});

test('A narrated invitation on either a new or active call keeps a specific address without sending unspoken details',()=>{
 for(const active of [true,false]){
   const s=scene();s.place='tavern';s.room='booth';
   if(active)call(s);
   const request=turn(s,active?'*I invite her over to my apartment.* (keep285)':'*I call Kaede and invite her over to my apartment.* (keep285)');
   assert.equal(request.requests[0].id,a);
   assert.doesNotMatch(JSON.stringify(prompt(request)),/keep285/);
   const out=answer(request,'On my way.');
   assert.equal(trip(out).place,'home');assert.equal(trip(out).room,'main');
   assert.equal(out.place,'tavern');
 }
});

test('Deleting a meeting place before a text is read never redirects the guest to the player’s new location',()=>{
 const s=scene();
 const {cfg,key}=savePlace(s.config,null,{name:'Falling Leaves Café',kind:'tavern'});
 const added=applyMapChange(s,cfg,{key});
 added.place=key;added.room='main';
 sendOnly(added,a,come);
 const removed=saved(applyMapChange(added,removePlace(added.config,key),{removed:true,key,continueAt:'home'}));
 assert.equal(removed.phone.book.at(-1).inviteAt.unmapped,'Removed from map');
 const result=play(removed,{lead:{id:a,delayed:true}},()=>.9,true);
 assert.ok(!trip(answer(result,'Sure, I’ll come.')));
});

test('A suggestion phrased as “why don’t you” is a visit, and a negative request remains a refusal',()=>{
 const direct=turn(call(scene()),'Why don’t you come over?');
 assert.ok(trip(answer(direct,'Sure, on my way.')));
 const relay=turn(together(),'Why don’t you call Faye and invite her over?');
 assert.equal(trip(answer(relay,'I called and she said yes.'),b).invitedBy,a);
 for(const words of ['Don’t come over.','Why didn’t you come over?', 'Why don’t you ever come over?']){
   assert.ok(!visitAsk(words,'player'),words);
 }
});

test('A narrated invitation on the phone distinguishes the caller, the guest and a third person',()=>{
 for(const [dialing,input] of [
   [false,'*I ask Kaede to call Faye and invite her over.*'],
   [false,'*I ask her to invite Faye over.*'],
   [true,'*I call Kaede and ask her to invite Faye over.*']
 ]){
    const x=turn(dialing?scene():call(scene()),input+' *I secretly move the vase.* (secret710)');
    assert.equal(x.requests[0].relay?.guest,b,input);
    assert.doesNotMatch(JSON.stringify(prompt(x)),/secret710|vase/);
    const next=answer(x,'She said yes and is on her way!');
    assert.ok(!trip(next,a));
    assert.equal(trip(next,b)?.invitedBy,a);
 }
 const mismatch=turn(call(scene()),'*I invite Faye over.*',false);
 assert.ok(!trip(mismatch.s,a)&&!trip(mismatch.s,b));
});
