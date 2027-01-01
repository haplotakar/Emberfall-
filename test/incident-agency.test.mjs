// Free-form play must distinguish seeing a way out from using it. A wrong
// match in Story mode would otherwise complete a scene without asking first.
import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,context} from './decision-scene.mjs';
import {stageTurn,resolveCheck} from '../dist/engine.js';
import {incidentKinds} from '../dist/incident-catalog.js';
import {beginIncident} from '../dist/incidents.js';
import {readAction} from '../dist/incident-intents.js';

const scene=(guests=[a,b])=>city({guests,target:1000,seed:481,preset:'arcane'});
const turn=(s,text,ai=true)=>stageTurn(s,{text},()=>.85,ai);
const obstacleCases={
 lost:['look at the trail of loose threads','follow the thread back to its source'],
 blocked:['look around the room','take a detour around the beam'],
 storm:['look up at the overhang','take shelter under the overhang'],
 missing:['watch the witness check the last message','compare the accounts of both witnesses'],
 animal:['point at the dog’s owner','contact the owner using the tag'],
 accident:['glance at the nurse','call for an ambulance'],
 raincheck:['look around the empty room','book another room at the venue next door'],
 outage:['glance toward the exit','follow the emergency lights to the exit'],
 elevator:['listen to the intercom','press the call button and give our location'],
 lastTrain:['stare at the shuttle timetable','book a taxi to get home'],
 deadline:['read the organizer’s message','request an extension from the organizer'],
 rumor:['listen for clues about the source','trace the rumor to its source'],
 beast:['study the shard','lure the creature away from the path'],
 rift:['study the rift','seal the rift between pulses'],
 ward:['watch her fit a piece of the ward','replace the missing piece of the sigil']
};

test('Each obstacle waits for a committed action. Looking around lets the addressed person answer, even in Story mode',()=>{
 const base=scene();
 assert.deepEqual(Object.keys(obstacleCases).sort(),Object.keys(incidentKinds).filter(k=>!incidentKinds[k].role&&k!=='ownProblem').sort());
 for(const [kind,[observe,act]] of Object.entries(obstacleCases)){
   const s=saved(base);beginIncident(s,kind);
   const text='Kaede, what do we do? *I '+observe+'.* (thought881)';
   const look=turn(s,text);
   assert.equal(look.s.incident?.kind,kind,kind+' ended on an observation');
   assert.equal(look.s.incident.attempts,0,kind);
   assert.equal(look.s.time,s.time+1,kind);
   assert.deepEqual(look.requests.map(r=>r.id),[a],kind);
   assert.ok(context(look).event.includes(observe),kind);
   assert.doesNotMatch(JSON.stringify(look.requests[0].prompt),/thought881/);
   const next=saved(s);next.config.dice='ask';
   const attempt=turn(next,'*I '+act+'.*');
   assert.ok(attempt.waiting,kind+' missed deliberate solution');
   const after=resolveCheck(saved(attempt.s),20,()=>.8,true);
   assert.equal(after.s.incident,undefined,kind);
   assert.equal(after.s.incidentLog[0]?.result,'resolved',kind);
 }
});
test('Approaching a control, inspecting it or asking a companion does not press it',()=>{
 const s=scene();s.config.dice='ask';beginIncident(s,'elevator');
 for(const line of ['reach for the emergency button','press my ear against the intercom','ask Kaede to call maintenance',
    'point at the alarm','wonder whether I should push the call button','read the instructions on the intercom',
    'hover my hand over the help button','say “I will press the alarm”','press the intercom if she nods']){
    const r=turn(s,'*I '+line+'.*',false);
    assert.ok(!r.waiting,line);assert.equal(r.s.incident.attempts,0,line);
    assert.equal(r.s.incident.kind,'elevator');assert.ok(saved(r.s));
 }
 for(const line of ['push the emergency call button','radio building staff','call maintenance','use the intercom to get help']){
    assert.ok(turn(s,'*I '+line+'.*').waiting,line);
 }
});
test('Normal gestures and offering a wallet do not start a fight or an escape',()=>{
 const s=scene();s.config.dice='ask';const x=beginIncident(s,'knife',{gender:'Male',name:'Jiro'});
 for(const line of ['take a step back from him','take a breath and look at him','take my wallet out and show it to him',
    'pull my wallet out of my pocket for him','grab my phone and look at him','move my eyes toward the exit',
    'move my hand away from him','move my gaze to the door','take his words seriously','move the chair away',
    'take a closer look at the knife','take my hands out of my pockets','back away slightly','step away from the knife','move away from him','grab her wallet to show him']){
   const t=turn(s,'*I '+line+'.* How much do you need?');
   assert.equal(t.waiting,undefined,line);
   assert.equal(t.s.incident.attempts,0,line);
   assert.deepEqual(t.requests.map(r=>r.id),[x.actor],line);
   assert.equal(t.s.coins,s.coins,line);
   assert.equal(context(t).incident.playerSaid,'How much do you need?',line);
   assert.doesNotMatch(context(t).incident.perspective,/stood down/);
 }
 for(const [line,kind] of [['knock the knife out of his hand','disarm'],['tackle him','intercept'],
      ['grab the attacker’s wrist','disarm'],['grab the robber by the coat','intercept'],
      ['take the knife from him','disarm'],['make a dash for the exit','dash'],['move to safety while Kaede covers me','dash']]){
   const parsed={visible:'*I '+line+'*',actions:['I '+line],spoken:[]};
   assert.equal(readAction(s,parsed,x.actor).code,kind,line);
   assert.ok(turn(s,parsed.visible).waiting,line);
 }
});

test('A witness answers the player who checked on them, even with movement and a question in the same message',()=>{
 const s=scene();beginIncident(s,'knife',{goal:'Keep the fare shortfall hidden until asked.'});
 const result=turn(s,'Kaede, are you okay? *I look over without moving any closer.* (thought747)');
 const q=context(result);
 assert.equal(q.characterCard.name,'Kaede');assert.equal(q.incident.yourRole,'witness');
 assert.match(q.incident.question,/your own condition/);
 assert.equal(q.incident.playerSaid,'Kaede, are you okay?');
 assert.doesNotMatch(JSON.stringify(q),/fare shortfall|thought747/);
 const other=turn(s,'*I whisper to Faye* What do we do?');
 assert.deepEqual(other.requests[0].witnesses,[b]);assert.match(context(other).incident.question,/Only the player hears/);
 const offline=turn(s,'Kaede, what do we do? *I glance at the exit.*',false);
 assert.match(offline.requests[0].row.text,/talking|move with you/);
});
test('A robber can remember a specific amount without access to the player’s wallet. Counts and time are different questions',()=>{
 const s=scene();
 beginIncident(s,'knife',{gender:'Male',goal:'Needs exactly 725 yen for the fare.'});
 const line=turn(s,'How much?',false).requests[0].row;
 assert.match(line.text,/¥725/);
 for(const text of ['How many people have you asked?','How much time do you have?','How many trains have you missed?']){
   const out=turn(s,text);
   assert.equal(context(out).incident.suggestedAmount,undefined,text);
   assert.equal(context(out).incident.question,undefined,text);
   assert.doesNotMatch(turn(s,text,false).requests[0].row.text,/725|¥/,text);
 }
 const first=scene();
 const x=beginIncident(first,'knife',{firstLine:'I need ¥1,650. Keep the rest.',goal:'Only needs train fare.'});
 const quote=first.log.findLast(r=>r.who===x.actor);
 const amount=s=>context(turn(s,'How much do you need again?')).incident.suggestedAmount;
 assert.equal(amount(saved(first)),'¥1,650');
 const asked=turn(first,'Would you accept ¥200 instead?',false);
 assert.equal(amount(saved(asked.s)),'¥1,650');
 quote.beats=[{kind:'speech',text:'I need 960 yen.'}];
 assert.equal(amount(first),'¥960');
 quote.beats=[{kind:'speech',text:'If you have 990 yen, will you help?'}];
 assert.equal(amount(first),'¥400');
 quote.beats=[{kind:'action',text:'He stares at a wallet with ¥725 in it.'}];
 assert.equal(amount(first),'¥400');
});

test('Drawing a phone leaves the choice to call open. A completed call offers a distinct wait for help',()=>{
 const s=scene();beginIncident(s,'knife',{gender:'Male',name:'Jiro'});
 const look=turn(s,'*I take out my phone and look at him.*',false);
 assert.equal(look.s.incident.attempts,0);assert.ok(!look.s.incident.live.used.includes('aid'));
 const no=turn(s,'*I take out my phone and consider calling the police.*',false);
 assert.equal(no.s.incident.attempts,0);
 const call=turn(s,'*I pull out my phone and dial 911.*',false);
 assert.equal(call.s.incident.attempts,1);assert.ok(call.s.incident.live.used.includes('aid'));
 assert.equal(call.s.incident.live.last,'call');
 const wait=turn(saved(call.s),'*I keep my distance until help arrives.*',false);
 assert.equal(wait.s.incidentLog[0].result,'resolved');assert.match(wait.s.incidentLog[0].outcome,/help/i);
});
