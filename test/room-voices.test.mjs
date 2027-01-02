import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,context,text} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {present,partWays} from '../dist/world.js';
import {replaceLine} from '../dist/provider.js';
import {groupPolicy,availableGroup,automaticSpeaker,setGroupPolicy} from '../dist/group-talk.js';
import {chatMessages} from '../dist/conversation.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {peopleHere} from '../dist/residents.js';

const jin='guest2',nao='guest3';
const dinner=()=>city({count:4,guests:[a,b,jin,nao],target:1000,seed:413});
const speak=(s,line,opts={})=>play(s,{text:line,...opts},()=>.9,true);
function delivered({s,requests:[r]},line){
 replaceLine(s,r,line,{backend:'openrouter'});
 s.lastReply={...r,row:undefined,index:s.log.indexOf(r.row)};
 return s;
}
const next=s=>play(s,{lead:{id:automaticSpeaker(s),group:true}},()=>.9,true);
function policy(mode,run){
 setGroupPolicy(mode);
 try{return run();}finally{setGroupPolicy('ask');}
}

test('Volunteers hear the same question and the last reply, with no second player turn',()=>policy('four',()=>{
 const s=dinner(),before=s.time;
 const first=speak(s,'*I set down a menu.* We could order pizza. What sounds good? (hide623)');
 const current=delivered(first,'“Thin crust. Jin, what do you think?”');
 assert.equal(current.time>before,true);
 assert.equal(automaticSpeaker(current),jin);
 const second=next(current);
 assert.equal(second.requests[0].id,jin);
 const c=context(second),wire=chatMessages(second.requests[0].prompt),local=localDialogue(c,6144);
 assert.match(c.roomExchange.original,/order pizza/);
 assert.match(c.roomExchange.heard[0].line,/Thin crust/);
 assert.match(wire.at(-1).content,/Thin crust/);
 assert.match(JSON.stringify(local.body),/Thin crust/);
 assert.doesNotMatch(JSON.stringify([wire,local]),/hide623|The player has not spoken|Speak first as/);
 const voices=new Set([current.lastReply.id,jin]);
 let room=delivered(second,'“I was thinking about mushrooms.”');
 while(automaticSpeaker(room)){
   assert.ok(!voices.has(automaticSpeaker(room)));
   const continuation=next(room);
   assert.equal(context(continuation).roomExchange.heard.length,voices.size);
   voices.add(continuation.requests[0].id);
   room=delivered(continuation,'“My vote is for olives.”');
   assert.ok(voices.size<=4);
 }
 assert.equal(room.time,current.time);assert.equal(room.turn,s.turn+1);
 assert.equal(room.log.filter(x=>x.who==='you').length,s.log.filter(x=>x.who==='you').length+1);
 for(const id of present(room)){
   assert.equal(room.people[id].memories.filter(m=>m.text.includes('order pizza')).length,1);
 }
}));

test('Topic fit lets an unfamiliar witness volunteer. Energy, a request for space and a change of room matter',()=>policy('three',()=>{
 const s=dinner();
 for(const id of [b,jin,nao]){
   Object.assign(s.people[id],{relation:'stranger',met:false,trust:12});
   delete s.people[id].introduced;
   s.people[id].life.energy=85;
 }
 s.config.cast[jin].interest='growing orchids';
 s.people[nao].spaceRequested=true;s.people[b].life.energy=4;
 const room=delivered(speak(s,'I just planted a few orchids. Any tips?',{target:a}),'“No luck on my balcony.”');
 assert.equal(automaticSpeaker(room),jin);
 assert.equal(context(next(room)).characterCard.name,'Jin');
 assert.deepEqual(availableGroup(room),[jin]);
 partWays(room,jin);
 assert.deepEqual(availableGroup(room),[]);
 assert.throws(()=>play(room,{lead:{id:jin,group:true}}),/moved on/);
}));

test('An ordinary comment can draw a response without summoning the whole room',()=>policy('three',()=>{
 const s=dinner();
 s.config.cast[b].temperament={public:'Open enthusiasm'};
 s.people[jin].spaceRequested=true;s.people[nao].life.energy=0;
 const first=delivered(speak(s,'My flowers are opening!'), '“Already?”');
 assert.equal(automaticSpeaker(first),b);
 assert.equal(automaticSpeaker(delivered(next(first),'“I want to see them.”')),undefined);
 const named=delivered(speak(s,'Faye and Kaede, which one would you choose?'),'“Either works.”');
 assert.equal(named.lastReply.id,b);assert.deepEqual(availableGroup(named),[a]);
}));

test('The budget is a ceiling. Private channels, an aside, commands and a new arrival cannot extend it',()=>policy('four',()=>{
 const s=dinner();
 for(const msg of ['*I whisper* Anyone want food?', 'Faye, did Jin forget?', '(Anyone for pizza?)', '*I nod to everyone.*','Bye, everyone.']){
   assert.equal(speak(s,msg).requests[0]?.circle,undefined,msg);
 }
 const privateLine=speak(s,'*I lower my voice.* Does anyone else know?');
 assert.deepEqual(privateLine.requests[0].witnesses,[a]);
 assert.equal(text(s,'Who else likes orchids?').requests[0].circle,undefined);
 const room=delivered(speak(s,'Everyone, who has a key?'),'“I do.”');
 room.lastReply.circle.audience=room.lastReply.circle.audience.filter(id=>id!==nao);
 const response=next(room);
 assert.ok(!response.requests[0].witnesses.includes(nao));
 assert.equal(automaticSpeaker({...room,pending:'hold'}),undefined);
 const all=delivered(speak(s,'Everyone, where do we sit?'),'“Anywhere.”');
 const second=delivered(next(all),'“By the window.”');
 const third=delivered(next(second),'“I need a chair.”');
 const fourth=delivered(next(third),'“Here.”');
 assert.equal(automaticSpeaker(fourth),undefined);
 assert.deepEqual(availableGroup(fourth),[]);
 const reply=all.log[all.lastReply.index];reply.delivery='failed';
 assert.equal(automaticSpeaker(all),undefined);
}));

test('Only a real local in this area can answer an open call in a public space',()=>{
 const s=city({count:0,target:2400,seed:422,time:'12:15'});
 s.config.encounters='natural';s.scene.closed=false;
 s.place='market';delete s.room;
 const locals=peopleHere(s);
 assert.ok(locals.length);
 const calls='Does anyone here know where to buy rice?';
 const result=speak(s,calls);
 assert.equal(result.requests.length,1);
 const {id}=result.requests[0];
 assert.ok(locals.includes(result.s.config.cast[id].residentId));
 assert.equal(Object.keys(s.config.cast).length,0);
 for(const opt of ['ask','off']){
    s.config.encounters=opt;assert.equal(speak(s,calls).requests.length,0);
 }
 s.config.encounters='natural';
 assert.equal(speak(s,'*I whisper* '+calls).requests.length,0);
 assert.equal(speak(s,'I don’t know anyone here.').requests.length,0);
});

test('AI group replies require a choice independent of the free, built-in option',()=>{
 assert.equal(groupPolicy(true),'ask');assert.equal(groupPolicy(false),'three');
 assert.throws(()=>setGroupPolicy('unlimited'));
 const free=play(dinner(),{text:'What do you want for dinner?'},()=>.9);
 const r=free.requests[0];
 free.s.lastReply={...r,index:free.s.log.indexOf(r.row)};
 assert.ok(automaticSpeaker(free.s));
});
