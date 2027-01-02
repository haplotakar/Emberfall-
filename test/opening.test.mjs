import test from 'node:test';
import assert from 'node:assert/strict';
import {city} from './decision-scene.mjs';
import {openingPrompt,openingProse} from '../dist/opening.js';
import {completion,limits,answer,saveLimits} from '../dist/completion.js';
import {storyDraft} from '../dist/provider.js';
import {sceneDefaults,openingNarration} from '../dist/scenes.js';

const flash='deepseek/deepseek-v4.1-flash';
test('Flash uses a visible answer, exact ID and chosen limit without changing other models',()=>{
 for(const model of [flash,flash+'-20260910',flash+':free']){
   const out=completion(model,[],2048);
   assert.deepEqual(out,{model,messages:[],max_tokens:2048,temperature:.82,reasoning:{effort:'none'}});
 }
 for(const model of ['mock/flash',flash+'-new',flash+':thinking','deepseek/deepseek-v4.1-pro']){
   assert.deepEqual(completion(model,[],1024),{model,messages:[],max_tokens:1024,temperature:.82});
 }
});
test('Caps remain local, with a bounded fallback when storage is corrupt or unavailable',()=>{
 const before=globalThis.localStorage;
 try{
   let data='bad';
   globalThis.localStorage={setItem(k,v){data=v;},getItem(){return data;}};
   assert.deepEqual(limits(),{reply:1024,opening:2048});
   assert.ok(saveLimits(350,4096));
   assert.deepEqual(limits(),{reply:350,opening:4096});
   data='{"reply":1048576,"opening":-1}';
   assert.deepEqual(limits(),{reply:1024,opening:2048});
   globalThis.localStorage={setItem(){throw Error('blocked');},getItem(){throw Error('disabled');}};
   assert.equal(saveLimits(1024,2048),false);
   assert.deepEqual(limits(),{reply:1024,opening:2048});
 }finally{globalThis.localStorage=before;}
});
test('Story direction includes local time and present guests without exposing a remote person or private notes',()=>{
 const s=city(),cfg=s.config;
 const sc={...sceneDefaults(cfg,true),title:'A kiln at midnight',time:'00:00',premise:'A wind chime rings.',guests:['guest0','guest1'],
   contactMode:'text',contactId:'guest1',contactLine:'private825',opening:'privateDraft168'};
 cfg.cast.guest0.history='secret182';
 const [header,user]=openingPrompt(cfg,sc,15*60);
 const data=JSON.parse(user.content);
 assert.equal(data.time,'Day 2 · 12:00 AM');
 assert.equal(data.city,'Tokyo');assert.equal(data.title,sc.title);
 assert.equal(data.sceneNotes,sc.premise);assert.equal(data.player,'Ren');
 assert.deepEqual(data.guests,['Kaede']);assert.equal(data.incoming,'text');
 assert.match(header.content,/phone signals a text/);
 assert.doesNotMatch(user.content,/Faye|private825|privateDraft168|secret182/);
 sc.time='same';
 assert.equal(JSON.parse(openingPrompt(cfg,sc,1497)[1].content).time,'Day 2 · 12:57 AM');
});
test('Provider failures do not leak text or reasoning. Text parts alone make up the opening.',()=>{
 const choice=(content,finish_reason)=>({choices:[{message:{content,reasoning:'secret'},finish_reason}]});
 for(const [obj,re] of [[choice(null,'length'),/output limit/],[choice([],'content_filter'),/declined/],
   [choice('  '),/no visible text/],[{error:{message:'secret',code:402}},/credits/],[{choices:[{error:{code:429}}]},/rate limiting/]]){
   assert.throws(()=>answer(obj),e=>re.test(e.message)&&!e.message.includes('secret'));
 }
 assert.equal(answer(choice([{type:'text',text:'The '},{type:'reasoning',text:'secret'},{type:'text',text:'gate.'}])),'The gate.');
 assert.equal(openingProse('<think>secret</think>Narrator: The lantern sways.'),'The lantern sways.');
 assert.throws(()=>openingProse('<think>unfinished'),/no visible opening/);
 const long='Rain. '.repeat(210);
 assert.ok(openingProse(long).length<=1200);assert.match(openingProse(long),/\.$/);
});
test('A browser request uses the connected model once. Receipts distinguish missing model IDs and protect credentials.',async()=>{
 const cfg=city().config,sc=sceneDefaults(cfg),before=globalThis.fetch;
 const session={type:'cloud',key:'test-only',model:flash};
 let posted=[],report;
 try{
   globalThis.fetch=async(url,req)=>{
     posted.push(JSON.parse(req.body));assert.doesNotMatch(req.body,/test-only/);
     assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
     const data=posted.length===1?{choices:[{message:{content:'“Too late.”'}}]}:{error:{code:429,message:'private'}};
     return {ok:true,json:async()=>data};
   };
   const value=await storyDraft(session,cfg,sc,0,info=>{report=info;});
   assert.equal(value,'“Too late.”');assert.equal(report.model,'');
   assert.equal(posted[0].model,flash);assert.equal(posted[0].max_tokens,2048);assert.deepEqual(posted[0].reasoning,{effort:'none'});
   assert.equal(posted[0].messages.length,2);
   await assert.rejects(storyDraft(session,cfg,sc),/rate limiting/);
   assert.equal(await storyDraft(null,cfg,sc),openingNarration(cfg,sc));
   assert.equal(posted.length,2);
 }finally{globalThis.fetch=before;}
});
test('An unsaved native key stays out of the prompt and uses the chosen model instead of a browser fetch',async()=>{
 const cfg=city().config,sc=sceneDefaults(cfg),before=globalThis.EmberNative;
 const session={type:'cloud',key:'stand-in',model:'test/selected',saved:false};
 let started=0,closed=0,report;
 try{
   globalThis.EmberNative={
     startReply(id,sys,msg,model,key,limit){
       started++;assert.match(id,/^opening-/);assert.equal(limit,2048);
       assert.doesNotMatch(sys+msg,/stand-in/);assert.equal(key,session.key);assert.equal(model,session.model);
     },
     readReply:()=>JSON.stringify({model:'test/returned',text:'Wind sweeps through the doorway.'}),
     ackReply(){closed++;}
   };
   assert.match(await storyDraft(session,cfg,sc,null,r=>{report=r;}),/^Wind/);
   assert.equal(started,1);assert.equal(closed,1);assert.equal(report.model,'test/returned');
 }finally{globalThis.EmberNative=before;}
});
