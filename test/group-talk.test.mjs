import test from 'node:test';
import assert from 'node:assert/strict';
import {city,say,text,context,a,b} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {partWays} from '../dist/world.js';
import {replaceLine} from '../dist/provider.js';
import {availableGroup,automaticSpeaker,setGroupPolicy} from '../dist/group-talk.js';

const scene=()=>city({count:3,guests:[a,b,'guest2'],target:1000,seed:88});
const speak=(s,id)=>play(s,{lead:{id,group:true}},()=>.9,true);
function deliver({s,requests:[r]},text){
 replaceLine(s,r,text,{backend:'openrouter'});
 s.lastReply={...r,row:undefined,index:s.log.indexOf(r.row)};
 return s;
}
test('Direct address, witnesses and privacy determine who can respond',()=>{
 const s=scene();
 for(const line of ['Kaede, what does Faye want?','*whisper* Both of you wait.','Kaede, Faye, keep this a secret.','*I look at everyone.*']){
   assert.ok(!say(s,line).requests[0]?.circle,line);
 }
 assert.ok(!text(s,'Faye and Kaede, talk?').requests[0].circle);
 const first=say(s,'Kaede and Faye, what do you want? (Never tell them hazel87.)');
 assert.ok(first.requests[0].circle);
 const turn=deliver(first,'“A picnic sounds good.”');
 assert.deepEqual(availableGroup(turn),[b]);assert.equal(automaticSpeaker(turn),undefined);
 const next=speak(turn,b);
 assert.match(JSON.stringify(context(next).roomExchange),/picnic/);
 assert.doesNotMatch(JSON.stringify(context(next)),/hazel87/);
 assert.equal(next.s.turn,turn.turn);assert.equal(next.s.time,turn.time);
 assert.throws(()=>speak(turn,'guest2'),/moved on/);
 partWays(turn,b);
 assert.deepEqual(availableGroup(turn),[]);
});
test('A second speaker can ask the first a question but cannot loop, rejoin a closed room, or speak after a failed delivery',()=>{
 setGroupPolicy('three');
 try{
   const first=deliver(say(scene(),'Kaede and Faye, are you joining?'),'“Yes!”');
   assert.equal(automaticSpeaker(first),b);
   const second=deliver(speak(first,b),'“Kaede, what time is good for you?”');
   assert.equal(automaticSpeaker(second),a);
   setGroupPolicy('two');
   assert.equal(automaticSpeaker(second),undefined);
   const third=deliver(speak(second,a),'“Seven?”');
   assert.deepEqual(availableGroup(third),[]);
   for(const patch of [{room:'hall'},{pending:true},{time:second.time+21},{turn:second.turn+1}]){
     assert.deepEqual(availableGroup({...second,...patch}),[]);
   }
   second.log[second.lastReply.index].delivery='failed';
   assert.deepEqual(availableGroup(second),[]);
   setGroupPolicy('solo');
   assert.equal(say(scene(),'Everybody, are you hungry?').requests[0].circle,undefined);
 }finally{setGroupPolicy('ask');}
});
