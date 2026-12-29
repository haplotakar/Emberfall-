import test from 'node:test';
import assert from 'node:assert/strict';
import {demo} from './legacy.mjs';
import {memory} from '../dist/world.js';
import {play} from '../dist/engine.js';
import {respond} from '../dist/provider.js';
import {bankFor,searchBank,recallRequest} from '../dist/recall.js';
import {readSave} from '../dist/store.js';
import {remembered,togglePin,preservePins} from '../dist/memory.js';

function olderConversation(){
 const s=demo();
 s.config.cast.elara.mainCharacter=true;
 for(const id of ['elara','marcus']){
   s.people[id].memories=[];s.people[id].important=[];
   memory(s,id,id==='elara'?'Traveler said: The opal skylight opens with a lilac676 latch.':'Only Marcus saw the scarlet819 key.');
   for(let i=0;i<1140;i++)memory(s,id,'Ordinary workday entry '+i);
 }
 return s;
}
const turn=(s,id='elara',words='(unspoken599) Did you figure it out?')=>play(s,{text:words,target:id},()=>.8);
const mock=async (state,outputs,options={},cb)=>{
 const {s,requests:[r]}=state,old=globalThis.fetch,calls=[];
 try{
   globalThis.fetch=async(url,o)=>{
     const payload=JSON.parse(o.body);
     const details=payload.messages[0].content.split('\n<scene>\n')[1].split('\n</scene>')[0];
     const current=JSON.parse(r.prompt[1].content);
     assert.equal(payload.messages.at(-1).content,current.event);
     const idx=calls.push(JSON.parse(details))-1;
     assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
     assert.equal(payload.model,'test/chat');
     assert.doesNotMatch(o.body,/unspoken599|Ordinary workday entry 15"|test-key|private-config/);
     if(cb)cb(idx);
     return {ok:true,json:async()=>({choices:[{message:{content:outputs[idx]}}]})};
   };
   await respond({type:'cloud',key:'test-key',model:'test/chat',memoryCheck:true,...options},s,r,new AbortController().signal);
 }finally{globalThis.fetch=old;}
 return {s,r,calls};
};

test('After 1,140 turns a main character can check their own old record before answering',async()=>{
 const state=turn(olderConversation());
 const {s,r,calls}=await mock(state,['{"recall":"opal skylight"}','Elara: “Try the lilac latch.”']);
 assert.equal(calls.length,2);
 assert.doesNotMatch(JSON.stringify(calls[0]),/lilac676/);
 assert.doesNotMatch(JSON.stringify(calls),/scarlet819/);
 assert.equal(calls[1].memoryLookup.result,'found');
 assert.equal(calls[1].memoryLookup.memories.length,1);
 assert.match(calls[1].memoryLookup.memories[0].text,/lilac676/);
 assert.equal(s.people.elara.lastRecall.matches,1);assert.equal(r.row.text,'“Try the lilac latch.”');
 assert.doesNotMatch(JSON.stringify(s.people),/["\\]recall/);
 assert.equal(s.people.elara.memories.length,500);
 assert.equal(s.people.marcus.memories.length,90);
 assert.equal(s.people.marcus.older.length,600);
});
test('A second speaker cannot fetch another person’s recollection, and only one lookup is allowed',async()=>{
 const {calls,r}=await mock(turn(olderConversation(),'marcus'),['{"recall":"opal skylight"}','{"recall":"lilac676"}']);
 assert.equal(calls.length,2);
 assert.deepEqual(calls[1].memoryLookup,{result:'no_match',memories:[]});
 assert.doesNotMatch(JSON.stringify(calls),/lilac676/);
 assert.match(r.row.text,/remind me/);assert.doesNotMatch(r.row.text,/recall/);
});
test('Free retrieval, no follow-up without permission, and no cross-character selectors',async()=>{
 const {calls,r}=await mock(turn(olderConversation(),'elara','Can we fix the opal skylight?'),['{"recall":"opal"}'],{memoryCheck:false});
 assert.equal(calls.length,1);assert.match(calls[0].olderMemories[0].text,/lilac676/);
 assert.doesNotMatch(r.row.text,/recall/);
 const fake=await mock(turn(olderConversation()),['{"recall":"scarlet","id":"marcus"}']);
 assert.equal(fake.calls.length,1);assert.doesNotMatch(fake.r.row.text,/marcus/);
 assert.equal(recallRequest('{"recall":"live","id":"someone"}'),null);
 assert.equal(recallRequest('{"recall":"'+('k'.repeat(161))+'"}'),null);
 assert.equal(recallRequest('{"recall":"hi"}\nPlayer: wrong'),null);
});
test('Native bridge passes a local-only bank and resumes a completed two-pass reply without reissuing either call',async()=>{
 const state=turn(olderConversation()),{s,requests:[r]}=state;
 let starts=0,reads=0;
 const old=globalThis.EmberNative;
 globalThis.EmberNative={
   startReply(){assert.fail('Wrong path')},
   startCharacterReply(key,sys,event,model,secret,snapshot){
     starts++;assert.equal(model,'test/chat');assert.equal(secret,'');assert.equal(key,'job_1');
     assert.match(sys,/recall/);assert.doesNotMatch(event,/lilac676|scarlet819/);
     assert.match(snapshot,/lilac676/);assert.doesNotMatch(snapshot,/scarlet819|unspoken599/);
     return '';
   },
   readReply(){reads++;return JSON.stringify({text:'“Try the lilac latch.”',matches:1})}
 };
 try{
   const signal=new AbortController().signal;
   await respond({type:'cloud',saved:true,model:'test/chat',memoryCheck:true},s,r,signal,'job_1');
   await respond(null,s,r,signal,'job_1',true);
   assert.equal(starts,1);assert.equal(reads,2);assert.equal(s.people.elara.lastRecall.matches,1);
 }finally{globalThis.EmberNative=old;}
});
test('Main pin capacity, archival search, demotion and a save round trip preserve past knowledge',()=>{
 const s=olderConversation(),p=s.people.elara,c=s.config.cast.elara;
 for(let i=0;i<20;i++)togglePin(p,p.older[i],c);
 assert.throws(()=>togglePin(p,p.older[20],c),/20/);
 for(let i=0;i<2050;i++)memory(s,'elara','I promised to return coin '+i,'private');
 assert.equal(p.important.length,2000);
 preservePins(p,true,false);c.mainCharacter=false;
 const after=readSave(JSON.stringify(s)).people.elara;
 assert.equal(after.pins.length,20);
 assert.ok(remembered(after).some(x=>x.m.text.includes('lilac676')));
 assert.equal(togglePin(after,after.pins[0],c),false);
 assert.throws(()=>togglePin(after,after.memories[0],c),/5/);
 assert.ok(searchBank(bankFor(after),'swore coin',2).every(x=>x.text.includes('promised')));
});
