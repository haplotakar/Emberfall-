// DialogueWire captures what Android would send. Generate actual per-speaker
// requests here so a role, a private exchange or a player thought cannot
// accidentally leak while turning the scene into a chat history.
import assert from 'node:assert/strict';
import {city,a,b,saved,context} from './decision-scene.mjs';
import {beginIncident} from '../dist/incidents.js';
import {incidentKinds,allowedIncident} from '../dist/incident-catalog.js';
import {openWithModel} from '../dist/incident-chat.js';
import {stageTurn} from '../dist/engine.js';
import {perform} from '../dist/performance.js';
import {memory} from '../dist/world.js';
import {replaceLine} from '../dist/provider.js';
import {setIncidentPolicy,automaticSpeaker} from '../dist/group-talk.js';
import {chatMessages} from '../dist/conversation.js';

const turn=(s,text,params={})=>stageTurn(s,{text,...params},()=>.9,true);
function deliver({s,requests:[r]},reply){
 const {text,beats}=perform(reply,s,r.id);
 const key={...r,index:s.log.indexOf(r.row)};delete key.row;
 s.lastReply=key;
 replaceLine(s,key,text,{backend:'local'},beats);
 return s;
}
export function incidentRequests(){
 const tests=[];
 const capture=(state,whisperFor)=>{
    assert.equal(state.requests.length,1);
    const [request]=state.requests;
    const [head,last]=request.prompt;
    assert.equal(head.role,'system'); assert.equal(last.role,'user');
    const who=request.id;const ctx=context(state);
    assert.equal(ctx.characterCard.name,state.s.config.cast[who].name);
    // Check the whole serialized payload, not only selected context keys.
    for(const m of [request.prompt,chatMessages(request.prompt)]){
       const all=JSON.stringify(m);
       assert.doesNotMatch(all,/garden955|thought422|surprise762/);
       if(who!==state.s.incident.actor)assert.doesNotMatch(all,/secret868|Aki Mori/);
       if(who!==whisperFor)assert.doesNotMatch(all,/safe774|side door|Door716/);
    }
    tests.push({system:head.content,event:last.content});
 }
 setIncidentPolicy('three');
 const s=city({guests:[a,b],target:1000,count:3,preset:'arcane',seed:361});
 memory(s,'guest2','Unexpected confidential detail garden955','private');
 const {actor:id}=beginIncident(s,'knife',{name:'Aki Mori',gender:'Male',goal:'needs train fare secret868',modelFirst:true});
 const opening={s,requests:openWithModel(s)};capture(opening);
 const begun=deliver(opening,'*He keeps looking at the clock.* “Cash. Now.”');
 const whisper=turn(begun,'*I whisper to Kaede* Take the side door safe774. (thought422)');capture(whisper,a);
 const quiet=deliver(whisper,'*She nods discreetly.* “Door716.”');
 assert.equal(automaticSpeaker(quiet),undefined);
 const offer=turn(quiet,'*I raise both hands.* How much will get you home? (thought422)');
 capture(offer,a);assert.equal(offer.requests[0].id,id);
 const heard=deliver(offer,'*He backs away.* “Just enough to get home.”');
 let next=automaticSpeaker(heard);assert.ok([a,b].includes(next));
 const reply=turn(heard,'',{lead:{id:next,group:true}});capture(reply,a);
 const after=deliver(reply,'*She reaches for her phone.* “Can I call someone for you?”');
 const onlooker=automaticSpeaker(after);assert.ok([a,b].includes(onlooker));assert.notEqual(onlooker,next);
 const witness=turn(after,'',{lead:{id:onlooker,group:true}});capture(witness,a);
 assert.match(JSON.stringify(context(witness)),/call someone for you/);
 const done=deliver(witness,'*She listens.*');
 assert.equal(automaticSpeaker(done),undefined);
 assert.equal(done.time,heard.time);
 assert.ok(saved(done));
 setIncidentPolicy('ask');
 // Check both representations of the private order, including an old save
 // in which the person was waiting for the player to give a signal.
 const question=turn(begun,'Kaede, should we call the police?');capture(question);
 assert.match(context(question).incident.question,/opinion/);
 const hold=turn(begun,'*I whisper to Kaede.* Don’t call security yet. safe774 (thought422)');
 capture(hold,a);assert.match(context(hold).incident.question,/hold off/);
 const paused=saved(deliver(hold,'*She nods.* “Door716. I’ll wait.”'));
 const waiting=turn(paused,'',{lead:{id:a}});capture(waiting,a);
 assert.match(context(waiting).incident.thisMoment,/hold off/);
 const signal=turn(paused,'*I whisper.* Please call for help now.',{target:a});capture(signal,a);
 const privateCall=saved(deliver(signal,'*She turns away and dials 110.*'));
 const unaware=turn(privateCall,'What happened tonight?');capture(unaware);
 assert.doesNotMatch(JSON.stringify(unaware.requests[0].prompt),/dials 110|hold off|already called|call security/i);
 let kinds=0;
 const base=city({guests:[a,b],target:1000,count:3,preset:'arcane',seed:361});
 for(const [kind,t] of Object.entries(incidentKinds)){
   if(!allowedIncident(base.config,kind))continue;
   const scene=saved(base);
   beginIncident(scene,kind,{modelFirst:true,gender:'Male',name:'Aki Mori',goal:'secret868',...(t.group==='own'?{hook:'A stranger blocks the theater doors.'}:{})});
   capture({s:scene,requests:openWithModel(scene)});
   const talk=turn(scene,'Kaede, what do we do? *I glance toward the exit.* (surprise762)');
   assert.deepEqual(talk.requests.map(req=>req.id),[a],kind);capture(talk);
   kinds++;
 }
 console.log(kinds,'types,',tests.length,'live scene prompts, including directed group replies, unshared motives and private turn checks.');
 assert.equal(kinds,Object.keys(incidentKinds).length);
 return tests;
}
