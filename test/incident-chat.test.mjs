import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,context,text} from './decision-scene.mjs';
import {beginIncident,endIncident,incidentActions} from '../dist/incidents.js';
import {openWithModel} from '../dist/incident-chat.js';
import {incidentKinds,allowedIncident} from '../dist/incident-catalog.js';
import {liveScene,seenMove} from '../dist/incident-cast.js';
import {saveIdea,runIdea} from '../dist/incident-ideas.js';
import {incidentDrafts} from '../dist/incident-intents.js';
import {stageTurn,resolveCheck} from '../dist/engine.js';
import {activate} from '../dist/settings.js';
import {add,advance,present,memory,moveRoom} from '../dist/world.js';
import {areas} from '../dist/rooms.js';
import {perform} from '../dist/performance.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {memoryContext} from '../dist/recall.js';
import {replaceLine} from '../dist/provider.js';
import {setIncidentPolicy,availableGroup,automaticSpeaker} from '../dist/group-talk.js';

function sample(guests=[a,b],opts={}){
 const s=city({guests,target:1000,count:3,preset:'arcane',seed:361});
 memory(s,'guest2','Unexpected confidential detail garden955','private');
 const x=beginIncident(s,'knife',{name:'Aki Mori',gender:'Male',goal:'needs train fare secret868',...opts});
 return {s,x,id:x.actor};
}
const turn=(s,text,ai=false,params={})=>stageTurn(s,{text,...params},()=>.9,ai);
const actors=s=>s.log.filter(r=>r.incidentTag&&!r.channel);
const rows=(next,prev)=>next.log.slice(prev.log.length);
function deliver(result,reply){
 const {s,requests:[r]}=result;
 const {text,beats}=perform(reply,s,r.id);
 const key={...r,index:s.log.indexOf(r.row)};delete key.row;
 s.lastReply=key;
 replaceLine(s,key,text,{backend:'local'},beats);
 return s;
}
test('The opening is staged by the opponent and a real witness, without a generated player turn or an API request',()=>{
 const {s,x,id}=sample([a]);
 const before=saved(s);
 assert.deepEqual(actors(s).map(r=>r.who),[id,a]);
 assert.deepEqual(actors(s)[0].beats.map(b=>b.kind),['action','speech']);
 assert.equal(actors(s)[1].source.backend,'builtin');
 assert.ok(s.config.cast[id].look.hair);
 assert.ok(!s.log.some(r=>r.who==='you'));
 assert.ok(!s.people[b].memories.some(m=>m.incidentTag===x.live.tag));
 assert.match(JSON.stringify(s.people[a].memories),/Armed robber/);
 assert.doesNotMatch(JSON.stringify(s.people[a].memories),/Aki Mori|secret868/);
 const q=turn(before,'*I raise both hands.* How much money do you need? (thought502)');
 assert.deepEqual(q.requests.map(r=>r.id),[id]);
 assert.match(q.requests[0].row.text,/tonight/);
 assert.doesNotMatch(JSON.stringify(q.s.people),/thought502/);
 assert.ok(q.s.incident);assert.ok(saved(q.s));
});
test('Typed protection covers the named friend, not another onlooker. An addressed witness can seek help; nobody is teleported in',()=>{
 const {s,id}=sample();
 const first=turn(s,'*I step between Kaede and the robber.* Stay behind me.').s;
 const active=rows(first,s).filter(r=>r.incidentTag);
 assert.deepEqual(active.map(r=>r.who),[a,id]);assert.equal(first.incident.live.cover,a);
 assert.ok(active.every(r=>r.beats.some(b=>b.kind==='action')));
 assert.equal(first.time,s.time+1);assert.equal(first.incident.advantage,2);
 const second=turn(saved(first),'Kaede, can you call the police?').s;
 assert.equal(seenMove(second,'aid'),a);assert.ok(second.incident);
 assert.ok(!second.people.guest2.memories.some(m=>/police/.test(m.text)));
 const end=turn(saved(second),'*I keep my distance until help arrives*').s;
 assert.equal(end.incident,undefined);assert.match(end.incidentLog[0].outcome,/help|answer/i);
 assert.deepEqual(Object.keys(end.people),Object.keys(first.people));
});
test('A real AI opening and each group turn see independent cards, current visible beats and only the correct private material',()=>{
 setIncidentPolicy('three');
 try{
   const {s,id}=sample([a,b],{modelFirst:true});
   assert.ok(!actors(s).some(row=>row.who===id));
   const opening={s,requests:openWithModel(s)};
   assert.equal(opening.requests.length,1);assert.equal(context(opening).initiative,true);
   assert.match(context(opening).incident.presentGoal,/secret868/);
   const opened=deliver(opening,'*He grips the train ticket.* “Just enough for tonight.”');
   assert.equal(automaticSpeaker(opened),undefined);
   const q=turn(opened,'*I step between Kaede and the robber.* Please let her go. (thought221)',true);
   assert.equal(q.requests[0].id,id);assert.equal(context(q).incident.shielded,'Kaede');
   const next=deliver(q,'*He takes a step back.* “I won’t touch her.”');
   const now=next.time;
   assert.equal(automaticSpeaker(next),a);
   const friend=turn(next,'',true,{lead:{group:true,id:a}});
   const view=context(friend);
   assert.equal(friend.s.time,now);assert.equal(view.characterCard.name,'Kaede');
   assert.match(JSON.stringify(view.roomExchange),/touch her/);
   assert.match(JSON.stringify(view.incident.observed),/touch her/);
   assert.doesNotMatch(JSON.stringify(view),/Aki Mori|garden955|secret868|thought221/);
   assert.doesNotMatch(JSON.stringify(memoryContext(friend.s,friend.requests[0],view,true)),/secret868|thought221|garden955|Aki Mori/);
   assert.equal(localDialogue(view,'').body.incident.yourRole,'witness');
   const response=deliver(friend,'*She nods to the other woman.* “I’ve got a phone.”');
   assert.equal(automaticSpeaker(response),b);
   const third=turn(response,'',true,{lead:{id:b,group:true}});
   assert.match(JSON.stringify(context(third).roomExchange),/got a phone/);
   const settled=deliver(third,'“Can you call someone?”');
   assert.equal(automaticSpeaker(settled),undefined);assert.equal(settled.time,now);
   assert.doesNotThrow(()=>saved(settled));
 }finally{setIncidentPolicy('ask');}
});
test('A whisper can never grant a public interruption. Texts, private actions, motives and player thoughts stay separate',()=>{
 const {s,id}=sample();
 const w=turn(s,'*I whisper to Kaede* take the back stairs blue411. (thought711)',true);
 assert.equal(w.requests[0].id,a);assert.equal(w.requests[0].quiet,true);
 assert.deepEqual(w.requests[0].witnesses,[a]);
 const done=deliver(w,'*She nods.* “Back stairs. Blue721.”');
 assert.deepEqual(availableGroup(done),[]);
 for(const other of [b,id,'guest2'])assert.doesNotMatch(JSON.stringify(done.people[other]),/blue411|Blue721|thought711/);
 assert.doesNotMatch(JSON.stringify(context(turn(done,'I’m listening.',true))),/blue411|Blue721|thought711/);
 assert.throws(()=>turn(done,'*I whisper* blue411',true),/Choose the person/);
 const message=text(saved(done),'Are you at work?',true,'guest2');
 assert.ok(!context(message).incident);assert.doesNotMatch(JSON.stringify(context(message)),/blue411|Aki Mori|Blue721|thought711|knife/);
 const quiet=turn(done,'(I disarm him. I call the police.)',true);
 assert.equal(quiet.requests.length,0);assert.equal(quiet.s.time,done.time);assert.deepEqual(quiet.s.incident,done.incident);
});
test('A disarm is not a forced ending. Keep the opponent available, disarmed and open to a choice',()=>{
 const {s,id}=sample();
 s.config.dice='ask';const initial=s.coins;
 const roll=turn(s,'*I knock the knife out of his hand.* Why are you doing this?',true);
 assert.equal(roll.waiting,true);assert.equal(roll.s.pendingCheck.title,'Melee');
 assert.equal(roll.requests.length,0);assert.equal(roll.s.time,s.time);
 const success=resolveCheck(saved(roll.s),20,()=>.9,true);
 assert.equal(success.requests[0].id,id);
 assert.match(context(success).incident.disarmed,/out of reach/);
 const t=deliver(success,'*He stares at his empty hand.* “I need train fare.”');
 assert.equal(seenMove(t,'yield'),id);
 assert.ok(incidentDrafts(t).some(d=>d.label==='Let them go'));
 assert.equal(t.coins,initial);assert.ok(present(t).includes(id));assert.equal(t.log.filter(r=>r.die).length,1);
 const next=turn(saved(t),'*I step aside to let them leave*').s;
 assert.equal(next.incident,undefined);assert.equal(next.incidentLog[0].result,'resolved');assert.ok(!present(next).includes(id));
 const miss=resolveCheck(saved(roll.s),1,()=>.9,false);
 assert.equal(seenMove(miss.s,'yield'),undefined);assert.equal(miss.s.incident.failed,1);
});
test('Only a delivered, observable concession opens a peaceful exit. Regeneration withdraws it without extra time or memories',()=>{
 const {s,id}=sample();
 const state=deliver(turn(s,'What about the knife?',true),'*He puts the knife on the ground.* “Okay.”');
 const r=state.lastReply,at=state.time;
 assert.equal(seenMove(state,'yield'),id);
 for(const line of ['“If I put the knife down, then what?”','*He refuses to put the knife down.*','*He puts the knife against his coat.*']){
   const t=perform(line,state,id);
   replaceLine(state,r,t.text,{backend:'local'},t.beats);
   assert.equal(seenMove(state,'yield'),undefined);
   assert.equal(state.time,at);
   assert.ok(!state.people[a].memories.some(m=>/knife on the ground/.test(m.text)));
 }
 assert.equal(state.log.filter(r=>r.who==='you').length,1);assert.ok(saved(state));
});
test('Any original approach can set stakes. Cancel, failed check, replay, and an earned opening do not double spend',()=>{
 const {s}=sample([a]);
 s.config.dice='ask';
 const customMove={goal:'edge',skill:'Sleight of hand',success:'The bell rings behind the counter.',miss:'The bell catches on its cord.'};
 const p=turn(s,'*I pull the string with my shoe.* (surprise664)',true,{customMove});
 assert.equal(p.waiting,true);assert.deepEqual(p.s.pendingCheck.turn.customMove,customMove);
 assert.deepEqual(p.s.incident,s.incident);assert.equal(p.s.coins,s.coins);assert.deepEqual(p.s.people,s.people);
 const success=resolveCheck(saved(p.s),20,()=>.9,true);
 assert.equal(success.s.incident.advantage,3);
 assert.match(context(success).outcome,/bell rings/);
 assert.doesNotMatch(JSON.stringify(success.requests[0].prompt),/surprise664/);
 const failure=resolveCheck(saved(p.s),1,()=>.9,false);
 assert.match(failure.s.incident.latest,/bell catches/);assert.equal(failure.s.incident.advantage,0);
 const finish=turn(saved(failure.s),'*I point out the gathering crowd*',false,{customMove:{goal:'resolve',skill:'Persuasion',success:'The stranger gives up at the sight of the crowd.'}});
 assert.ok(finish.waiting);
 const complete=resolveCheck(saved(finish.s),20).s;
 assert.match(complete.incidentLog[0].outcome,/sight of the crowd/);assert.ok(saved(complete));
 const bad=structuredClone(p.s);bad.pendingCheck.turn.customMove.goal='other';assert.throws(()=>saved(bad));
 assert.throws(()=>turn(s,'*I try something*',false,{customMove:{goal:'edge',skill:'Luck'}}));
});
test('Turning a typed line into an idea leaves no stale move when the player changes it. A thought or conditional is not a risky act',()=>{
 const {s}=sample();
 s.config.dice='ask';
 assert.ok(incidentDrafts(s).length>=5);
 for(const input of ['I could run for the exit.','*I don’t disarm him.*','*I think about attacking him.*','(I flee) What if we walk away?','If I call for help, what happens?','*I consider whether to grab the knife*','*I tell Kaede to run for the door*']){
   const result=turn(s,input,true);
   assert.ok(!result.waiting,input);assert.ok(result.s.incident,input);assert.equal(result.s.coins,s.coins,input);
   assert.equal(result.s.incident.failed,undefined,input);
 }
});
test('Obstacles and rewritten hooks have their own solutions. No invented cast member when alone in the room',()=>{
 const s=city({guests:[],target:1000,count:1,seed:241});
 const x=beginIncident(s,'elevator');assert.ok(!x.actor);assert.equal(present(s).length,0);
 const step=turn(s,'*I check the panel.*',true);
 assert.match(step.s.incident.latest,/speaker|amber/);assert.equal(step.requests.length,0);
 const exit=turn(saved(step.s),'*I press the emergency call button and tell them the lift number.*',true);
 assert.equal(exit.requests.length,0);assert.match(exit.s.incidentLog[0].outcome,/technician/);
 const custom=saved(exit.s);
 beginIncident(custom,'knife',{name:'Rei',hook:'A courier waves a strange envelope.',firstLine:'Open it, now.',firstMotion:'She taps a wax seal.'});
 const row=actors(custom).at(-1);assert.deepEqual(row.beats.map(p=>p.text),['She taps a wax seal.','Open it, now.']);
 assert.ok(!incidentDrafts(custom).some(d=>/knife|blade/i.test(d.text)));
});
test('Original templates and saved custom openings survive export. Off-site characters do not get turns or earn a new memory',()=>{
 const cfg=city({target:1000,seed:663,preset:'arcane',guests:[a]});
 for(const k of Object.keys(incidentKinds)){
    const s=saved(cfg);if(!allowedIncident(s.config,k))continue;
    const e=saveIdea(s,k,{hook:incidentKinds[k].hook||'The evening performance has been called off.',firstLine:'What happened?',firstMotion:'A slow nod.'});
    const x=runIdea(s,e.key,beginIncident);
    const t=saved(s);assert.ok(incidentDrafts(t).length>0,k);
    assert.throws(()=>turn(t,'',true,{lead:{id:b}}),/no longer/);
    if(x.actor)assert.equal(t.incident.firstLine,'What happened?');
    endIncident(t);assert.ok(saved(t));
 }
});
test('An older active incident lazily adopts chat progress, even in a very long timeline that has already reached the log limit',()=>{
 const {s,id}=sample([a]);delete s.incident.live;
 for(let i=0;i<460;i++)add(s,'event','Older beat '+i);
 const first=turn(saved(s),'*I move between Kaede and the robber*',true);
 assert.equal(first.requests[0].id,id);assert.equal(first.s.log.length,450);
 const d=deliver(first,'*He steps back.* “Take it easy.”');
 const g=availableGroup(d);assert.ok(!g.includes('guest2'));
 assert.equal(liveScene(d).cover,a);
 const room=areas(d)[1][0];moveRoom(d,{room});assert.equal(d.incident,undefined);
 assert.deepEqual(availableGroup(d),[]);assert.doesNotThrow(()=>saved(d));
 activate(d.config);advance(d,1);
});

test('Every role has an explicit viewpoint. A private aside stays with the selected listener, quiet movement is public',()=>{
 const {s,id}=sample([a,b],{modelFirst:true});
 const intro=openWithModel(s)[0],view=JSON.parse(intro.prompt[1].content),local=localDialogue(view,'');
 assert.match(intro.prompt[0].content,/You hold the knife/);
 assert.match(local.system,/You are the robber/);
 assert.match(local.body.roleNow,/you are demanding cash/);
 assert.doesNotMatch(local.body.incident.visible,/A stranger/);
 const state=deliver({s,requests:[intro]},'*Aki Mori raises one hand.* “Wait.”');
 const w=turn(state,'*I whisper* Faye, did you hear that? private887',true,{target:a});
 assert.deepEqual(w.requests[0].witnesses,[a]);
 assert.equal(w.requests[0].id,a);
 assert.match(w.requests[0].prompt[0].content,/You are a witness/);
 assert.doesNotMatch(JSON.stringify(context(w)),/Aki Mori/);
 assert.doesNotMatch(JSON.stringify(w.s.people[id]),/private887/);
 const move=turn(state,'*I quietly step aside.* How much would you need?',true);
 assert.equal(move.requests[0].quiet,false);assert.equal(move.requests[0].id,id);
 assert.ok(move.requests[0].witnesses.includes(b));
 assert.ok(move.s.incident.live.used.includes('space'));
 assert.ok(!incidentDrafts(move.s).some(d=>d.label==='Ask how much'));
 const reassure=turn(state,'*I raise both hands.* I won’t hurt you. We can talk.',true);
 assert.ok(reassure.s.incident.live.used.includes('hands'));
 assert.ok(reassure.s.incident.live.used.includes('ease'));
 assert.ok(!reassure.s.incident.live.used.includes('push'));
});
test('A companion visibly covering you or an actor turning away can help you escape. Nothing is granted by a hypothetical or private line',()=>{
 const {s,id}=sample([a]);
 s.config.dice='ask';
 const escape=state=>turn(state,'*I slip past while there’s room*').s.pendingCheck.bonus;
 const neutral=deliver(turn(s,'Kaede, where can we go?',true),'“I could stand between you and him.”');
 const covered=deliver(turn(s,'Kaede, where can we go?',true),'*She steps between you and the robber.* “Move.”');
 assert.equal(seenMove(covered,'guard'),a);
 assert.equal(escape(covered),escape(neutral)+2);
 const cover=incidentDrafts(covered).find(o=>o.label==='Move with Kaede');
 assert.ok(cover);
 assert.equal(turn(covered,cover.text).s.pendingCheck.title,'Dexterity');
 assert.equal(context(turn(covered,'Is this really what you want?',true)).incident.protectingPlayer,'Kaede');
 const retreat=deliver(turn(covered,'Kaede, stay back!',true),'*She steps aside.*');
 assert.equal(seenMove(retreat,'guard'),undefined);
 const away=deliver(turn(s,'Wait!',true),'*He looks away for a second.*');
 assert.equal(seenMove(away,'gap'),id);
 assert.equal(escape(away),escape(neutral)+2);
 const later=turn(away,'*I wait*',true).s;
 assert.equal(seenMove(later,'gap'),undefined);
 const hidden=deliver(turn(s,'*I whisper to Kaede* What now?',true),'*She shields you.*');
 assert.equal(seenMove(hidden,'guard'),undefined);
 const check=deliver(turn(s,'Kaede, do you have a phone?',true),'*She dials a taxi company.*');
 assert.equal(seenMove(check,'aid'),undefined);
 for(const line of ['*He drops his gaze to the knife.*','*He drops to one knee, knife in hand.*','*He lays his other hand on the knife on the table.*']){
    assert.equal(seenMove(deliver(turn(s,'What is it?',true),line),'yield'),undefined,line);
 }
});
test('Negotiating through a mixed message keeps cash separate. Only a confirmed transfer debits one wallet and credits the other',()=>{
 const {s,id}=sample([a]);
 s.coins=10;
 const before=s.people[id].life.money;
 const offer=turn(s,'*I step between Kaede and the robber.* How much money do you need?',true);
 assert.equal(offer.s.incident.live.cover,a);
 assert.match(context(offer).incident.thisMoment,/Negotiate/);
 assert.ok(!incidentDrafts(offer.s).some(o=>o.label==='Ask how much'));
 assert.equal(offer.s.coins,10);assert.ok(offer.s.incident);
 const play=payment=>turn(s,'I hand over the money.',true,{incident:'pay',mode:'do',payment});
 for(const n of [0,-1,20,0.000003,NaN])assert.throws(()=>play(n));
 const half=play(0.5);assert.equal(half.requests.length,0);
 assert.equal(half.s.coins,9.5);assert.equal(half.s.people[id].life.money,before+0.5);
 assert.equal(half.s.incidentLog[0].result,'paid');assert.ok(saved(half.s));
 const no=deliver(turn(s,'Enough.',true),'*He drops the knife.*');
 assert.ok(!incidentActions(no).some(o=>o.code==='pay'));
});

test('Questions change built-in dialogue. A quiet request can reach one friend without alerting the room',()=>{
 const {s,id}=sample();
 const ask=turn(s,'Kaede, are you all right?');
 assert.equal(ask.requests[0].id,a);assert.match(ask.requests[0].row.text,/fine|okay/i);
 const whisper=turn(s,'*I whisper to Kaede* Can you call the police?');
 assert.equal(whisper.requests[0].id,a);
 assert.equal(seenMove(whisper.s,'aid'),a);
 assert.equal(seenMove(whisper.s,'aid',id),undefined);
 assert.ok(incidentDrafts(whisper.s).some(x=>x.label==='Wait for help'));
 const other=turn(whisper.s,'Can you hear me?',true);
 assert.doesNotMatch(JSON.stringify(context(other)),/calling now|call the police|dials|has already called/i);
 assert.equal(context(other).incident.aid,undefined);
 const no=turn(s,'Kaede, please don’t call the police.');
 assert.equal(seenMove(no.s,'aid'),undefined);
 const question=turn(s,'*I try to talk him down.* Why tonight?',true);
 assert.ok(question.s.incident);assert.equal(question.requests[0].id,id);
 const answer=turn(s,'*I keep my distance.* Why tonight?');
 assert.match(answer.requests[0].row.text,/ticket/);
});
test('Visible action, private motive and a participant’s own speech remain separate',()=>{
 const {s,id}=sample();
 const state=deliver(turn(s,'Why?',true),'*Aki Mori glances at the door, hoping to escape unnoticed729.* “Give me a minute.”');
 assert.match(state.log.at(-1).text,/glances at the door/);
 assert.doesNotMatch(JSON.stringify(state.people[a].memories),/unnoticed729|Aki Mori/);
 const friend=turn(state,'',true,{lead:{id:a,group:true}});
 assert.doesNotMatch(JSON.stringify(context(friend)),/unnoticed729|Aki Mori/);
 assert.match(JSON.stringify(context(friend).roomExchange),/The armed robber glances/);
});
test('Conditional moves do not spend a roll and a real setback gives the opponent only one turn',()=>{
 const {s,id}=sample();s.config.dice='ask';
 const pending=turn(s,'*I defend myself*',true);
 assert.ok(pending.waiting);
 const fail=resolveCheck(pending.s,1,()=>.9,true);
 assert.ok(fail.s.incident);assert.equal(fail.requests[0].id,id);
 assert.equal(rows(fail.s,s).filter(r=>r.who===id).length,1);
 assert.equal(turn(s,'*I call for help if he comes closer*',true).waiting,undefined);
 const spoken=turn(s,'*I step back to give him room* It’s okay.',true);
 assert.equal(spoken.s.room,s.room);assert.ok(spoken.s.incident);
});

test('Every editable catalog idea still works when sent as ordinary chat. Each obstacle has its own way to investigate and resolve it',()=>{
 const cfg=city({guests:[a],target:1000,seed:331,preset:'arcane'});cfg.config.dice='ask';
 const inspections=new Set();
 let tried=0;
 for(const [kind,entry] of Object.entries(incidentKinds)){
   const s=saved(cfg);
   assert.ok(allowedIncident(s.config,kind));
   const x=beginIncident(s,kind,{hook:entry.hook||'The baker refuses to open the door.'});
   const ideas=incidentDrafts(s);
   let resolution=false;
   for(const [index,draft] of ideas.entries()){
     const label=kind+' · '+draft.label;
     const out=turn(s,draft.text,true,{target:draft.target});
     assert.ok(out.s.incident,label);
     assert.equal(out.s.room,s.room,label);
     assert.equal(out.s.coins,s.coins,label);
     tried++;
     if(out.waiting){
       const step=resolveCheck(out.s,20,()=>.9,true);
       const how=step.s.incidentLog?.[0]?.result;
       if(how==='resolved')resolution=true;
       else assert.equal(how,'escaped',label);
     }else{
       assert.notEqual(out.s.incident.live.last,'improvise',label);
       if(!x.role&&index===0){
          assert.equal(out.s.incident.live.last,'read',label);
          assert.equal(out.s.incident.advantage,3,label);
          assert.ok(!inspections.has(draft.text),label);
          inspections.add(draft.text);
       }
     }
   }
   assert.ok(resolution,kind);
 }
 assert.ok(tried>=135);assert.ok(inspections.size>=15);
});

test('A question about the demand stays separate from movement, a bid and thoughts on both backends',()=>{
 const {s,id}=sample([a]);
 const mixed=turn(s,'*I raise both hands.* How much money do you actually need? (thought645)',true);
 const q=context(mixed),small=localDialogue(q,'').body;
 assert.equal(q.kind,'speech');
 assert.equal(q.incident.playerSaid,'How much money do you actually need?');
 assert.equal(small.playerSaid,q.incident.playerSaid);
 assert.equal(small.kind,'speech and visible action');
 assert.equal(small.amountNeeded,'¥400');assert.match(small.replyAs,/how much/i);
 assert.doesNotMatch(JSON.stringify(small),/thought645|yourFunds/);
 const reply=deliver(mixed,'*He hesitates.* “I’m trying to get home.”');
 const witness=context(turn(reply,'',true,{lead:{id:a,group:true}}));
 assert.doesNotMatch(JSON.stringify(witness),/¥400|amountNeeded|secret868|thought645/);
 const authored=sample([a],{goal:'Needs exactly 700 yen for a taxi.'});
 const actual=context(turn(authored.s,'How much?',true));
 assert.equal(actual.incident.suggestedAmount,undefined);assert.match(actual.incident.presentGoal,/700/);
 const yielded=deliver(turn(s,'Put it down.',true),'*He sets the knife on the ground.*');
 const afterward=context(turn(yielded,'What made you do it?',true));
 assert.match(afterward.incident.originalMotive,/secret868/);assert.match(afterward.incident.perspective,/stood down/);
 assert.equal(s.people[id].antagonist,true);
});
test('Inspecting evidence gives the collector a specific response and changes the first editable option',()=>{
 const s=city({target:1000,seed:36,guests:[a,b]});const x=beginIncident(s,'extortion');
 const ideas=incidentDrafts(s);
 assert.ok(!ideas.some(d=>d.label==='Compare the dates'));
 const next=turn(s,ideas.find(d=>d.label==='Inspect the note').text);
 assert.equal(next.requests[0].id,x.actor);
 assert.match(next.requests[0].row.text,/thumb.*corrections/);
 const challenge=incidentDrafts(saved(next.s))[0];
 assert.equal(challenge.label,'Compare the dates');
 assert.equal(turn(next.s,challenge.text).s.incidentLog[0].result,'resolved');
});
