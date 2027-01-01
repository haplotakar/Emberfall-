import {test} from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,say,text} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {preferences,isSecond,routeFor,selectSession} from '../dist/dialogue-routing.js';
import {respond} from '../dist/provider.js';
import {chooseReview,reviewStatus} from '../dist/reply-review.js';

const primary={type:'cloud',model:'example/creative',key:'regular-test-value',memoryCheck:false};
const options={model:'example/drama',injury:true,action:true,adult:true,separate:false};
const own={...options,separate:true,credential:{key:'separate-test-value',saved:false}};
const scene=()=>city({target:1000,seed:362,guests:[a]});
const line=(event,props={})=>({id:a,witnesses:[a],prompt:[{}, {content:JSON.stringify({event,...props})}]});

test('Ordinary roleplay, romance, figures of speech and unrelated memories stay on the regular model',()=>{
 const s=scene();s.config.intimacy='adult';
 for(const message of [
   'Can you get me a kitchen knife?','Let’s watch an action movie.','You are a dragon in human form.',
   'What did we say about tomorrow?','I take a sip of blood orange juice.','Can we stop fighting about the dishes?',
   'Could you shoot me a text?','I shoot you a smile.','I would kill for a cup of coffee.',
   'I grab her hand.','Could you grab me a glass of water?','I want to kiss you.','I think I love you.',
   'I am not ready to make love.','No, I don’t want to have sex.','Could you stay with me tonight?'
 ]){
   const r=line(message,{pinnedMemories:['gunfire'],characterCard:{past:'stab wound'},conversation:[{content:'I take cover.'}]});
   assert.equal(routeFor(s,r,options),'ordinary',message);
 }
 assert.equal(routeFor(s,{id:a},options),'ordinary');
 assert.equal(routeFor(s,line('I draw my sword.'),null),'');
});

test('Cue switches and manual overrides apply independently to this reply only',()=>{
 const s=scene();
 for(const [category,words] of Object.entries({
   action:['*I draw my sword and lunge at the guard.*','Take cover!','A gunman is chasing me!','I aim my pistol.','I punch him.'],
   injury:['She’s bleeding heavily.','I see a deep wound.','A trail of blood runs past the well.'],
 })){
   for(const message of words){
     const r=line(message);
     assert.equal(routeFor(s,r,options),category,message);
     assert.equal(routeFor(s,r,{...options,[category]:false}),'ordinary');
     assert.equal(selectSession(primary,options,s,r,'primary'),primary);
     assert.equal(r.route,'primary');assert.ok(!isSecond(r.route));
     const second=selectSession(primary,options,s,r);assert.equal(second.model,options.model);
     assert.equal(second.key,primary.key);assert.equal(r.route,category);
     assert.equal(selectSession(primary,null,s,r),primary);assert.equal(r.route,undefined);
   }
 }
 const r=line('Tea?');
 assert.equal(selectSession(primary,own,s,r,'alternate').key,own.credential.key);
 assert.equal(r.route,'alternate');
 const retry={...r,index:0};
 assert.equal(selectSession(primary,own,{...s,log:[{delivery:'failed'}]},retry).model,options.model);
 assert.equal(selectSession(primary,own,{...s,log:[{delivery:'failed'}]},retry,'primary'),primary);
 assert.equal(selectSession(primary,own,s,r),primary);
 assert.equal(selectSession({type:'local'},options,s,r,'alternate').type,'local');
 assert.equal(r.route,undefined);
});

test('Adult routing respects the world, character, ages, private audience and player initiation',()=>{
 const s=scene(),words='I want to make love tonight.';
 const evaluate=r=>routeFor(s,r,options);
 for(const limit of ['romance','fade','adult']){
   s.config.intimacy=limit;
   assert.equal(evaluate(say(s,words).requests[0]),limit==='adult'?'adult':'ordinary');
 }
 assert.equal(evaluate(text(s,words,true,b).requests[0]),'adult');
 assert.equal(routeFor(s,line(words),{...options,adult:false}),'ordinary');
 assert.equal(evaluate(line(words,{initiative:true})),'ordinary');
 assert.equal(evaluate(line(words,{othersListening:true})),'ordinary');
 assert.equal(evaluate({...line(words),witnesses:[a,b]}),'ordinary');
 assert.equal(evaluate({...line(words),groupId:'1'}),'ordinary');
 assert.equal(evaluate({...line(words),shown:true}),'ordinary');
 const age=s.config.cast[a].age;
 s.config.cast[a].age=17;assert.equal(evaluate(line(words)),'ordinary');
 s.config.cast[a].age=age;s.people[a].noRomance=true;assert.equal(evaluate(line(words)),'ordinary');
 s.people[a].noRomance=false;s.people[a].relation='family';assert.equal(evaluate(line(words)),'ordinary');
 s.people[a].relation='friend';s.config.romance='off';assert.equal(evaluate(line(words)),'ordinary');
});

test('Mixed requests use the actual addressee and never inspect player thoughts, remote threats or private drafts',()=>{
 const s=scene(),turn=play(s,{text:'(I draw my sword. There is a deep wound.) Shall we get lunch?',target:a,
    sms:{id:b,text:'A gunman is chasing me!'}},()=>.4,true);
 assert.equal(turn.requests.length,2);
 const [room,phone]=turn.requests;
 assert.equal(routeFor(s,room,options),'ordinary');assert.equal(routeFor(s,phone,options),'action');
 assert.doesNotMatch(room.prompt[1].content,/gunman|draw my sword|deep wound/);
 assert.doesNotMatch(phone.prompt[1].content,/get lunch|draw my sword|deep wound/);
 s.incident={kind:'knife'};
 assert.equal(routeFor(s,line('Wait.',{incident:{event:'Robbery'}}),options),'action');
 assert.equal(routeFor(s,{...line('Wait.'),channel:'call'},options),'ordinary');
 assert.equal(routeFor(s,line('Wait.'),options),'ordinary');
});

test('Configuration allowlist and durable jobs contain no credentials or transient session objects',()=>{
 assert.deepEqual(preferences(own),{...options,separate:true});
 for(const value of [null,{},'x',{...options,model:'abc'},{...options,model:'a/sk-or-hidden'},{...options,injury:'true'}])assert.equal(preferences(value),null);
 const s=scene(),r=say(s,'Take cover!').requests[0];
 selectSession(primary,own,s,r);
 assert.doesNotMatch(JSON.stringify(r),/test-value|credential|alternateKey/);
 assert.equal(r.backend,'cloud');assert.equal(r.model,options.model);
});

test('The selected provider gets one browser request, a receipt and no optional cross-model review',async()=>{
 const old=globalThis.fetch,calls=[];
 try{
   chooseReview('free',1);
   const {s,requests:[r]}=say(scene(),'Take cover!');
   const selected=selectSession(primary,own,s,r);
   globalThis.fetch=async(url,o)=>{
     assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
     assert.equal(o.headers.Authorization,'Bearer separate-test-value');
     const data=JSON.parse(o.body);calls.push(data.model);
     assert.doesNotMatch(o.body,/test-value|dialogue.routes/);
     return {ok:true,json:async()=>({id:'gen-simulated',model:'example/reported',choices:[{message:{content:'“I remember the side entrance. This way.”'}}]})};
   };
   await respond(selected,s,r,new AbortController().signal);
   assert.deepEqual(calls,[options.model]);assert.equal(reviewStatus().remaining,1);
   assert.equal(r.row.source.model,'example/reported');assert.equal(r.row.source.requested,options.model);
   assert.equal(r.row.source.route,'action');
 }finally{chooseReview('off');globalThis.fetch=old;}
});

test('No route fallback, no surprise charge, and a missing secondary credential never selects the primary account',async()=>{
 const old=globalThis.fetch,calls=[];
 try{
   globalThis.fetch=async(url,o)=>{calls.push(JSON.parse(o.body).model);return {ok:false,status:429};};
   const {s,requests:[r]}=say(scene(),'I draw my sword.');
   const run=which=>respond(selectSession(primary,which,s,r),s,r,new AbortController().signal);
   await assert.rejects(run(own));assert.deepEqual(calls,[options.model]);
   await assert.rejects(run({...own,credential:undefined}),/No request/);
   assert.deepEqual(calls,[options.model]);
   globalThis.EmberNative={startReply(){assert.fail('Wrong key slot');}};
   const alt=selectSession(primary,{...own,credential:{saved:true,key:''}},s,r);
   await assert.rejects(respond(alt,s,r,new AbortController().signal,'mock-id'),/separate saved key/);
   assert.deepEqual(calls,[options.model]);
 }finally{delete globalThis.EmberNative;globalThis.fetch=old;}
});
