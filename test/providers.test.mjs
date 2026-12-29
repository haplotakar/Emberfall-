import test from 'node:test';
import assert from 'node:assert/strict';
import {play,stageTurn,resolveCheck} from '../dist/engine.js';
import {demo,mapmakerExample} from './legacy.mjs';
import {imagePayload,speakerText,respond,generateImage} from '../dist/provider.js';
import {imageListings,portraitModels,supportsReference,defaultImage,checkCatalog,findModels} from '../dist/router.js';
import {groupWorlds} from '../dist/home.js';
import {memory} from '../dist/world.js';
const run=(s,text,target='elara')=>play(s,{text,target},()=>.84);
test('A mixed message gets a narrator and an independent, grounded reply from the requested speaker',async()=>{
 const s=demo();const c=s.config.cast.elara;
 c.personality='Speaks softly, notices every door in a room.';c.sample='Mind the hinge.';c.dere='Kuudere';c.style='Gentle';c.history='We repaired the lock together.';
 memory(s,'marcus','Only Marcus knows violet971','private');
 memory(s,'elara','Only Elara knows apple429','private');
 const {requests,s:next}=run(s,'*I look around.* (private725) Is the door open?');
 const r=requests[0],{characterCard,...d}=JSON.parse(r.prompt[1].content);
 assert.equal(characterCard.name,c.name);assert.equal(characterCard.personality,c.personality);assert.equal(characterCard.exampleLine,c.sample);
 assert.equal(characterCard.archetype,'Kuudere');assert.equal(characterCard.style,'Gentle');
 assert.equal(d.sharedHistory,c.history);assert.ok(d.visibleOutcomes.length>=1);
 assert.match(JSON.stringify(r.prompt),/apple429/);assert.doesNotMatch(JSON.stringify(r.prompt),/violet971|private725/);
 const scenes=next.log.filter(m=>m.who==='narrator').map(m=>m.text);
 const state=[next.time,next.turn,next.hp,next.mana,next.coins];
 const old=globalThis.fetch;
 try{
  globalThis.fetch=async(url,o)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');assert.equal(o.headers.Authorization,'Bearer stand-in');
    const data=JSON.parse(o.body);assert.ok(data.messages[0].content.includes('single adult speaker'));assert.equal(data.model,'test/chat');
    assert.doesNotMatch(o.body,/violet971|private725|stand-in/);
    return {ok:true,json:async()=>({choices:[{message:{content:'<think>private</think>Elara: “Mind the hinge.”\nNarrator: The ceiling falls in!\nPlayer: I faint.'}}]})};
  };
  await respond({type:'cloud',key:'stand-in',model:'test/chat'},next,r,new AbortController().signal);
 }finally{globalThis.fetch=old;}
 assert.equal(r.row.text,'“Mind the hinge.”');
 assert.deepEqual(next.log.filter(m=>m.who==='narrator').map(m=>m.text),scenes);
 assert.deepEqual([next.time,next.turn,next.hp,next.mana,next.coins],state);
 assert.doesNotMatch(JSON.stringify(next.people),/ceiling falls|I faint|private725/);
 assert.doesNotMatch(JSON.stringify(run(next,'Did you hear?','marcus').requests),/apple429/);
});
test('Mixed skill checks tell the selected speaker the resolved outcome once',()=>{
 const s=demo();s.config.dice='ask';
 const waiting=stageTurn(s,{text:'*I push aside the cabinet.* (private68) What do you think?',target:'elara'});
 assert.equal(waiting.waiting,true);
 const result=resolveCheck(waiting.s,20);
 const payload=JSON.parse(result.requests[0].prompt[1].content);
 assert.ok(payload.visibleOutcomes.includes('The obstruction gives way.'));
 assert.doesNotMatch(JSON.stringify(payload),/private68/);
 assert.equal(result.s.log.filter(x=>x.die).length,1);
});
test('A speaker can use gestures without supplying other roles or internal reasoning',()=>{
 const s=mapmakerExample();
 assert.equal(speakerText('**Liora:** She folds her map. “Here.”\nYou: I leave.',s,'guest0'),'She folds her map. “Here.”');
 assert.throws(()=>speakerText('Narrator: No character responds.',s,'guest0'));
 assert.throws(()=>speakerText('<think>unfinished private text',s,'guest0'));
});
test('Image model discovery uses the dedicated catalog, without auth, story data, or chat-only models',async()=>{
 const old=globalThis.fetch;
 const model={id:'paint/artist',name:'Artist',architecture:{input_modalities:['text','image'],output_modalities:['image']},supported_parameters:{aspect_ratio:{values:['2:3','1:1']},input_references:{min:0,max:2}}};
 const fixture={data:[model,{...model,id:'bad'},{...model,id:'x/slow:batch'},{...model,architecture:{input_modalities:['text','image'],output_modalities:['text']}},{...model,supported_parameters:{input_references:{min:1}}},{...model,supported_parameters:{aspect_ratio:{values:['16:9']}}}]};
 assert.deepEqual(imageListings(fixture),[model]);assert.equal(supportsReference(model),true);assert.ok(portraitModels.find(m=>m.id===defaultImage));
 try{
  globalThis.fetch=async(url,opts)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/images/models');assert.equal(opts.headers,undefined);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');
    return {ok:true,json:async()=>fixture};
  };
  assert.deepEqual(await checkCatalog('image'),[model]);
 }finally{globalThis.fetch=old;}
 assert.equal(findModels(portraitModels,'seedream 5.5').length,1);
});
test('Portrait requests are isolated, include a reference only on request, and never retry a charge',async()=>{
 const o={model:defaultImage,prompt:'A cloaked adult traveler',framing:'full',key:'stand-in'};
 const body=imagePayload(o);
 assert.deepEqual(body,{model:o.model,prompt:o.prompt,aspect_ratio:'2:3',response_format:'b64_json'});
 assert.equal(imagePayload({...o,framing:'head'}).aspect_ratio,'1:1');
 assert.throws(()=>imagePayload({...o,reference:'https://example.com/test'}));
 const ref='data:image/jpeg;base64,ZmFrZQ==';
 assert.equal(imagePayload({...o,reference:ref}).input_references[0].image_url.url,ref);
 let count=0;const old=globalThis.fetch;
 try{
  globalThis.fetch=async(url,opts)=>{
   count++;assert.equal(url,'https://openrouter.ai/api/v1/images');assert.equal(opts.headers.Authorization,'Bearer stand-in');
   assert.deepEqual(JSON.parse(opts.body),body);assert.equal(opts.redirect,'error');
   return {ok:false,status:402};
  };
  await assert.rejects(generateImage(o),/402/);assert.equal(count,1);
 }finally{globalThis.fetch=old;}
});
test('World selection never groups unrelated same-name saves and preserves scenes with no ID migration',()=>{
 const a={world:'a',title:'Twin',id:'a1'},b={world:'b',title:'Twin',id:'b1'},c={...a,id:'a2'},d={title:'Twin',id:'c1'};
 assert.deepEqual(groupWorlds([c,b,a,d]),[[c,a],[b],[d]]);
});

import {checkImagePrice,priceNote} from '../dist/router.js';
import {trialPrice,traveler} from '../dist/tryart.js';
import {providerError} from '../dist/provider.js';
test('The Krea trial reads only the requested model’s public base price without sending anything private',async()=>{
 const prior=globalThis.fetch,id='krea/krea-2-medium';
 const rate={billable:'output_image',unit:'image',cost_usd:.03};
 const body={id,endpoints:[{pricing:[rate,{...rate,variant:'style_references',cost_usd:.035}]}]};
 const calls=[];
 globalThis.fetch=async(url,opts)=>{calls.push({url,...opts});return {ok:true,json:async()=>body}};
 try{
   const note=await checkImagePrice(id);
   assert.match(note,/\$0\.03 per image/);assert.match(note,/style references · \$0\.035/);
   assert.equal(await trialPrice(id),.03);
   assert.match(traveler,/sapphire-blue/);
   for(const request of calls){
     assert.equal(request.url,'https://openrouter.ai/api/v1/images/models/'+id+'/endpoints');
     assert.equal(request.method,'GET');assert.equal(request.headers,undefined);assert.equal(request.credentials,'omit');
     assert.equal(request.body,undefined);assert.equal(request.redirect,'error');
   }
   await assert.rejects(trialPrice('other/model'));await assert.rejects(checkImagePrice('https://invalid.example/path'));
   await assert.rejects(checkImagePrice('here/../abc'));assert.equal(calls.length,2);
   body.id='other/model';await assert.rejects(checkImagePrice(id),/exact/);await assert.rejects(trialPrice(id));
   body.id=id;body.endpoints[0].pricing.push(rate);await assert.rejects(trialPrice(id));
   body.endpoints[0].pricing=[{...rate,unit:'token',cost_usd:.0000015}];await assert.rejects(trialPrice(id));
   assert.match(priceNote(body),/1\.50 per million/);
   body.endpoints=[];assert.throws(()=>priceNote(body));await assert.rejects(trialPrice(id));
 }finally{globalThis.fetch=prior;}
});
test('Provider error feedback is specific without reflecting submitted text or credentials',()=>{
 for(const [status,pattern] of [[401,/API key/],[402,/credits/],[403,/declined/],[429,/rate limiting/],[502,/activity/]])assert.match(providerError(status).message,pattern);
});
