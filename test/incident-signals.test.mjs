import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,context} from './decision-scene.mjs';
import {stageTurn} from '../dist/engine.js';
import {beginIncident,endIncident} from '../dist/incidents.js';
import {aidIntent,waitingForSignal} from '../dist/incident-aid.js';
import {seenMove} from '../dist/incident-cast.js';
import {incidentDrafts} from '../dist/incident-intents.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {replaceLine} from '../dist/provider.js';
import {perform} from '../dist/performance.js';

function sample(preset='modern',guests=[a,b]){
 const s=city({preset,guests,target:1000,count:guests.length+1,seed:481});
 const x=beginIncident(s,'knife',{goal:'Keep the fare shortfall hidden secret912.'});
 return {s,id:x.actor};
}
const turn=(s,text,ai=false,extra={})=>stageTurn(s,{text,...extra},()=>.9,ai);
const cue=(s,id,ai=false)=>turn(s,'',ai,{lead:{id}});
const text=r=>r.requests[0].row.text;
const rescue=s=>incidentDrafts(s).some(d=>d.label==='Wait for help');
function deliver({s,requests:[r]},response){
 const {text,beats}=perform(response,s,r.id);
 const spec={...r,index:s.log.indexOf(r.row)};delete spec.row;s.lastReply=spec;
 replaceLine(s,spec,text,{backend:'local'},beats);
 return s;
}

test('Distinguish a real appeal from advice, questions, negative instructions, conditionals, quotations and reports',()=>{
 for(const [intent,lines] of Object.entries({
    ask:['Kaede, call the police!', 'Could you please phone an ambulance?', 'Would you get help?', 'Someone call 911!', 'Go for the guards.', 'Will you summon a healer?', 'Can someone get help?'],
    advice:['Should we call the police?', 'Shall I get help?', 'Do you think I should call the guards?', 'Is it safe to call 911?', 'What if we call security?'],
    hold:['Please don’t call the police.', 'Could you not call the police?', 'Don’t call anyone.', 'You must not call security.', 'We can’t get help.', 'Call an ambulance only if I fall.', 'Wait for my signal before you call the guards.', 'No one call for help.', 'Call on my signal. Don’t call the police yet.'],
    status:['Did you call the police?', 'Have you called for help?', 'Is help coming?', 'Did anyone get help?', 'Are the guards on their way?', 'Did you call them?'],
    mention:['I can call the police.', 'I’ll get help.', 'I heard her say “Call the police!”', 'She already called an ambulance.', 'Pretend to call the guards.']
 }))for(const line of lines)assert.equal(aidIntent(line),intent,line);
 assert.equal(aidIntent('Now.'),undefined);
 assert.equal(aidIntent('Now.',true),'ask');
 assert.equal(aidIntent('Did you call them?',true),'status');
 assert.notEqual(aidIntent('What if he calls the police?'),'ask');
});
test('Words take precedence over a wave, the scene stays open and a status check cannot call for help',()=>{
 const {s}=sample();
 for(const line of ['*I wave to Kaede.* Should we call the police?', '*I signal to Kaede.* Don’t call the police.', 'Kaede, we can’t call 911.', 'Kaede, did you call security?', '*I shake my head at Kaede.* Call the police only if he gets closer.']){
    const result=turn(s,line);
    assert.equal(result.requests[0].id,a);assert.equal(result.s.incident.attempts,0);
    assert.equal(seenMove(result.s,'aid'),undefined,line);assert.equal(rescue(result.s),false);
    assert.doesNotMatch(text(result),/dials|calling now/i);
    const ai=turn(s,line,true);assert.equal(context(ai).incident.yourRole,'witness');
    assert.match(context(ai).incident.question,/opinion|hold off|checking/i,line);
    assert.match(localDialogue(context(ai),'').body.replyAs,/opinion|hold off|checking/i,line);
    assert.equal(context(ai).incident.aid,undefined);
    assert.doesNotMatch(JSON.stringify(context(ai)),/secret912/);
 }
 const check=turn(s,'*I wave at Kaede.* Are you okay?');
 assert.match(text(check),/I’m okay|I’m fine/i);
 const next=turn(saved(check.s),'Kaede, are you okay?');
 assert.notEqual(text(next),text(check));
});
test('A private instruction survives a reload. Only its recipient waits. The editable signal can be cancelled or acted on',()=>{
 const {s,id}=sample();
 const wait=turn(s,'*I whisper to Kaede.* Don’t call the police yet. (thought778)');
 assert.deepEqual(wait.requests[0].witnesses,[a]);
 const state=saved(wait.s);
 assert.equal(waitingForSignal(state.incident,a),true);
 assert.equal(waitingForSignal(state.incident,b),false);
 assert.equal(waitingForSignal(state.incident,id),false);
 assert.equal(waitingForSignal(s.incident,a),false);
 assert.equal(rescue(state),false);
 assert.doesNotMatch(JSON.stringify(context(cue(state,b,true))),/thought778|hold off|signal before|Don’t call the police/);
 assert.doesNotMatch(JSON.stringify(context(cue(state,id,true))),/thought778|hold off|signal before|Don’t call the police/);
 const kaede=cue(state,a,true);
 assert.match(context(kaede).incident.thisMoment,/hold off/);
 assert.doesNotMatch(JSON.stringify(context(kaede)),/thought778/);
 const paused=cue(state,a);
 assert.doesNotMatch(text(paused),/dials|calling now/);
 const signal=incidentDrafts(paused.s).find(d=>d.label.includes('the signal'));
 assert.equal(signal.target,a);
 const edit=turn(paused.s,'*I whisper.* Did you call them?',false,{target:signal.target});
 assert.match(text(edit),/haven’t called/i);assert.equal(rescue(edit.s),false);
 assert.ok(waitingForSignal(edit.s.incident,a));
 const go=turn(saved(edit.s),signal.text,false,{target:signal.target});
 assert.equal(go.requests[0].quiet,true);
 assert.equal(seenMove(go.s,'aid'),a);
 assert.equal(seenMove(go.s,'aid',id),undefined);
 assert.equal(seenMove(go.s,'aid',b),undefined);
 assert.equal(waitingForSignal(go.s.incident,a),false);
 assert.equal(rescue(go.s),true);
 assert.equal(rescue(saved(state)),false);
 assert.doesNotMatch(JSON.stringify(context(cue(go.s,id,true))),/claimed|already called|police|calling now/i);
 const done=turn(saved(go.s),'*I keep my distance until help arrives.*');
 assert.equal(done.s.incidentLog[0].result,'resolved');
});
test('Permission is local to a single scene. One public call is enough and no second witness calls again',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai']){
   const {s}=sample(preset);
   const service=['modern','arcane'].includes(preset)?'police':'guards';
   const wait=turn(s,'Kaede, don’t call the '+service+' yet.').s;
   assert.ok(waitingForSignal(wait.incident,a));
   assert.ok(waitingForSignal(wait.incident,b));
   assert.equal(rescue(cue(wait,b).s),false);
   const now=turn(saved(wait),'Kaede, now.');
   assert.equal(seenMove(now.s,'aid'),a,preset);
   assert.equal(rescue(now.s),true);
   const other=turn(saved(now.s),'Faye, can you call the '+service+'?');
   assert.doesNotMatch(text(other),/dials|calls for help|calling now/);
   assert.equal(seenMove(other.s,'aid'),a);
   assert.match(text(other),/called|waiting/);
   const fresh=saved(wait);endIncident(fresh);beginIncident(fresh,'knife');
   assert.ok(!waitingForSignal(fresh.incident,a));
   assert.equal(rescue(fresh),false);
 }
});
test('A model can hesitate or refuse. Advice, a promised call, miming, and a failed call cannot create a rescue',()=>{
 const {s}=sample();
 for(const line of ['“I’ll call the police.”','*She takes out her phone but doesn’t dial 911.*','*She almost calls for help.*','*She mimes a call to the police.*','*She pretends to dial 911.*','*She stops herself before she dials 911.*','*She dials 911 but there is no signal.*','*She dials her sister.*','*She debates whether to call the police.*']){
    const heard=deliver(turn(s,'Kaede, could you call the police?',true),line);
    assert.equal(rescue(heard),false,line);
 }
 for(const line of ['*She dials 911.*','*She calls for help.*','*She texts security.*']){
    const heard=deliver(turn(s,'Kaede, could you call the police?',true),line);
    assert.equal(rescue(heard),true,line);
    const key=heard.lastReply;
    const {text,beats}=perform('*She lowers her phone, hesitating.*',heard,a);
    replaceLine(heard,key,text,{backend:'local'},beats);
    assert.equal(rescue(heard),false);
 }
});
test('A busy room lets every present character answer while a person across town sees none of it',()=>{
 const guests=Array.from({length:5},(_,n)=>'guest'+n);
 let {s,id}=sample('modern',guests);
 const unseen=JSON.stringify(s.people.guest5.memories);
 const focus=turn(s,'*I whisper.* Don’t let go. private733 (thought661)',false,{target:guests[2]});
 assert.match(text(focus),/I’m right here|not going anywhere|Together|I’m still here/);
 s=saved(focus.s);
 const performed=new Set();
 for(const who of guests.concat(id)){
    const answer=cue(s,who);
    assert.equal(answer.requests[0].id,who);
    assert.ok(answer.requests[0].row.beats?.length);
    performed.add(text(answer));s=saved(answer.s);
    if(who!==guests[2])assert.doesNotMatch(JSON.stringify(s.people[who].memories),/private733|thought661/);
 }
 assert.equal(performed.size,6);
 assert.equal(JSON.stringify(s.people.guest5.memories),unseen);
 assert.throws(()=>cue(s,'guest5'),/no longer/);
});

test('A witness can explain what they hear in a stalled lift without replaying the opening or inventing a connection',()=>{
 const s=city({guests:[a],target:1000,seed:225});beginIncident(s,'elevator');
 const line='Kaede, can you hear a voice over that speaker?';
 const ai=turn(s,line,true);
 const prompt=context(ai);
 assert.match(prompt.incident.question,/make out a voice|just noise/);
 assert.match(localDialogue(prompt,'').body.replyAs,/Listen to the speaker/);
 const reply=turn(s,line);
 assert.notEqual(text(reply),s.log.at(-1).text);
 assert.match(text(reply),/static|crackle|words/);
 assert.equal(rescue(reply.s),false);
 assert.equal(reply.s.incident.attempts,0);
 const custom=city({guests:[a],target:1000,seed:264});
 beginIncident(custom,'elevator',{hook:'The stage floor creaks beneath us, then stops.'});
 assert.doesNotMatch(context(turn(custom,'Kaede, what can you hear?',true)).incident.question,/speaker|call light/);
});

test('A short answer goes back to the actual speaker of a recent offer, never to a bystander who did not offer',()=>{
 const {s,id}=sample();
 const open=turn(s,'Kaede, should we call the police?').s;
 const choices=incidentDrafts(open);
 const ask=choices.find(d=>d.label==='Ask Kaede to call'),wait=choices.find(d=>d.label==='Tell them to wait');
 assert.equal(ask.target,a);assert.equal(wait.target,a);
 assert.equal(rescue(open),false);
 const accepted=turn(saved(open),'Yes, please.');
 assert.equal(accepted.requests[0].id,a);
 assert.equal(seenMove(accepted.s,'aid'),a);
 assert.equal(accepted.s.log.findLast(m=>m.who==='you').target,a);
 const decline=turn(saved(open),'Not yet.');
 assert.equal(decline.requests[0].id,a);assert.equal(rescue(decline.s),false);
 assert.ok(waitingForSignal(decline.s.incident,a));
 const after=turn(open,'What do you need?',false,{target:id});
 assert.equal(turn(saved(after.s),'Yes, please.').requests[0].id,id);
 assert.equal(turn(open,'Yes.',false,{target:b}).requests[0].id,b);
 const separate=deliver(turn(s,'Kaede, what do you see?',true),'“I can call the police. Are you hurt?”');
 assert.equal(rescue(turn(separate,'Yes.').s),false);
 const original=deliver(turn(s,'Kaede, what do you see?',true),'“Shall I call security?”');
 assert.equal(turn(saved(original),'Go ahead.').requests[0].id,a);
 const key=original.lastReply;
 const replacement=perform('“Do you see the exit?”',original,a);
 replaceLine(original,key,replacement.text,{backend:'local'},replacement.beats);
 assert.ok(!incidentDrafts(original).some(d=>d.label==='Ask Kaede to call'));
 assert.equal(rescue(turn(original,'Yes.').s),false);
});
test('Private offers keep short answers private, including the prompt and the resulting call',()=>{
 const {s,id}=sample();
 const ask=turn(s,'*I whisper to Faye.* Should we get help?',true);
 const offer=deliver(ask,'*She nods slowly.* “Want me to call the police?”');
 const short=turn(saved(offer),'Yes, please.',true);
 assert.equal(short.requests[0].id,b);
 assert.equal(short.requests[0].quiet,true);
 assert.deepEqual(short.requests[0].witnesses,[b]);
 assert.equal(context(short).kind,'whisper');
 assert.match(context(short).incident.question,/asked you to get help/);
 const placed=deliver(short,'*She dials 110 discreetly.*');
 assert.equal(seenMove(placed,'aid'),b);
 assert.equal(seenMove(placed,'aid',a),undefined);
 assert.equal(seenMove(placed,'aid',id),undefined);
 assert.doesNotMatch(JSON.stringify(context(cue(placed,id,true))),/dials 110|Yes, please|call the police|Should we get help/);
});
test('If the line fails after dialing, the option to wait for help disappears until another witness gets through',()=>{
 const {s}=sample();
 const out=deliver(turn(s,'Kaede, call 911!',true),'*She dials 911.* “Hello?” *The call fails.*');
 assert.equal(rescue(out),false);
 const retry=deliver(turn(saved(out),'Faye, call the police!',true),'*She calls the police.*');
 assert.equal(seenMove(retry,'aid'),b);
 assert.equal(rescue(retry),true);
});
