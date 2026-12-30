import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b,say,text,context} from './decision-scene.mjs';
import {play} from '../dist/engine.js';
import {book} from '../dist/plans.js';
import {dial,endCall} from '../dist/phone.js';
import {advance,activity,moveRoom,partWays,present,travel} from '../dist/world.js';
import {remaining,participating,activityOptions,exchangeMinutes} from '../dist/pastimes.js';
import {activityCommand} from '../dist/leisure.js';
import {replaceLine} from '../dist/provider.js';

const room=opts=>city({target:1000,seed:105,guests:[a],...opts});
const step=(s,words)=>play(s,{text:words,target:a},()=>.94,false).s;
const movie=(opts={})=>step(room(opts),'*We start a 90-minute movie called “Violet Train”*');
const control=(s,type)=>activityCommand(s,{type});
const start=660;
test('A movie, conversation, a quick aside, and a pause finish at the exact minute, including save and reload',()=>{
 let s=movie();
 assert.equal(s.time,start);
 assert.equal(remaining(s),90);
 assert.ok(participating(s,a));
 assert.equal(s.pastime.title,'Violet Train');
 s=step(s,'Have you seen this part?');
 assert.equal(s.time,start+4);
 s=step(s,'*I whisper* Did you see that?');
 assert.equal(remaining(s),85);
 s=step(s,'*Pause the movie*');
 assert.ok(s.pastime.paused);
 s=step(s,'*wait 12 minutes*');
 assert.equal(remaining(s),85);
 s=step(saved(s),'*resume it*');
 s=step(s,'*we watch the rest*');
 assert.equal(s.time,start+102);
 assert.equal(s.pastime,undefined);
 assert.ok(present(s).includes(a));
 assert.match(s.log.at(-1).text,/Violet Train finished/);
 assert.equal(s.people[a].memories.some(m=>m.text.includes('We finished Violet Train')),true);
 saved(s);
});
test('Only visible actions start a timer. An offer, a refusal, a thought or future plan never starts it',()=>{
 const s=room();
 for(const words of ['Do you want to watch a movie?', '(We watch a movie)', '*I ask about watching a movie*',
    '*I don’t start the movie*','*I plan to watch a movie tomorrow*','*I practice my spell*','*I read the text on my phone*']){
    assert.equal(step(s,words).pastime,undefined,words);
 }
 assert.equal(step(s,'*we watch the whole film*').time,start+120);
 assert.equal(step(s,'*watch a movie for 20 min*').time,start+20);
 assert.equal(step(s,'*we sit down to watch a film*').pastime.duration,120);
 const next=step(s,'*We begin an episode*');
 assert.equal(remaining(next),24);
 assert.equal(exchangeMinutes(next),2);
});
test('A message attached to room speech uses one activity turn. A remote recipient cannot know about the movie',()=>{
 let s=movie();
 const live=play(s,{text:'Do you like the lead?',target:a,sms:{id:b,text:'How was work?'}},()=>.9,true);
 assert.equal(live.s.time,start+4);
 assert.equal(live.requests.length,2);
 assert.equal(context(live).sharedActivity.title,'Violet Train');
 assert.equal(context(live).sharedActivity.elapsedMinutes,0);
 const remote=JSON.parse(live.requests.find(r=>r.id===b).prompt[1].content);
 assert.equal(remote.sharedActivity,undefined);
 assert.doesNotMatch(JSON.stringify(remote),/Violet Train/);
 for(const r of live.requests)replaceLine(live.s,r,r.channel?'We finished early.':'“I like her voice.”',{backend:'openrouter',model:'test/mock'});
 s=saved(live.s);
 assert.equal(text(s,'Good.',false,b).s.time,start+8);
 const call=movie();
 dial(call,b,false);assert.equal(call.phone.active.mode,'call');
 const after=say(call,'Good news?',true,b);
 assert.equal(after.s.time,call.time+4);
 assert.doesNotMatch(JSON.stringify(context(after)),/Violet Train/);
 endCall(after.s);
});
test('A short aside near the end cannot overrun the runtime. Ending, pausing and resuming do not invent a second turn',()=>{
 const s=movie({time:'23:45'});
 const then=s.time;
 advance(s,89);
 const complete=step(saved(s),'How was that ending?');
 assert.equal(complete.time,then+90);
 assert.equal(complete.pastime,undefined);
 assert.equal(complete.log.filter(r=>/Violet Train finished/.test(r.text)).length,1);
 assert.ok(present(complete).includes(a));
 const s2=movie();advance(s2,13);
 assert.equal(control(s2,'stop'),true);
 assert.equal(s2.time,start+13);
 assert.match(s2.log.at(-1).text,/13 min in/);
 assert.equal(control(s2,'finish'),false);
});
test('The activity yields to other plans, long pauses, farewells, travel and changing rooms',()=>{
 const base=room();
 const plan=book(base,a,{place:'park',time:base.time+60,title:'Meet in the park'}).a;
 assert.ok(plan);
 const s=step(base,'*We start a 2-hour movie*');
 assert.equal(s.pastime.duration,120);
 advance(s,plan.time-s.time);
 assert.equal(activity(a,s.time,s)[1],'park');
 assert.equal(participating(s,a),false);
 assert.equal(remaining(s),60);saved(s);
 const split=movie();
 partWays(split,a);
 assert.equal(participating(split,a),false);
 assert.equal(present(split).includes(a),false);
 const away=movie();travel(away,'tavern');assert.equal(away.pastime,undefined);saved(away);
 const inside=movie();assert.equal(moveRoom(inside,{room:'kitchen'}),true);
 assert.equal(inside.pastime,undefined);saved(inside);
 const paused=movie();control(paused,'pause');advance(paused,60);
 assert.equal(remaining(paused),90);
 control(paused,'resume');assert.equal(participating(paused,a),false);
});
test('Different activities, explicit durations, private time and magic settings use the same clock',()=>{
 for(const [words,kind,duration] of [['*Start cooking dinner*','cooking',45],['*Eat lunch*','meal',35],
   ['*I begin a training session*','training',60],['*Read a book alone*','reading',45],['*Study for 10 minutes*','study',60]]){
   const s=step(room(),words);
   assert.equal(s.pastime?.kind,kind,words);
   assert.equal(s.pastime?.duration,duration);
   if(kind==='reading')assert.equal(participating(s,a),false);
   assert.ok(control(s,'finish'));
   assert.equal(s.time,start+duration);
   saved(s);
 }
 const s=room({preset:'fantasy'});
 assert.equal(activityOptions(s.config).movie,undefined);
 assert.equal(step(s,'*We watch a movie*').pastime,undefined);
 assert.equal(step(s,'*we watch the whole performance*').time,start+90);
});
test('Bad durations, other-room companions and forged timers are refused',()=>{
 for(const duration of [0,-1,Infinity,721,1.5])assert.throws(()=>activityCommand(room(),{type:'begin',kind:'custom',duration}));
 assert.throws(()=>activityCommand(room(),{type:'begin',kind:'custom',duration:12,participants:[b]}));
 const s=movie();
 for(const change of [{elapsed:100},{duration:1000},{place:'market'},{room:'bathroom'},{since:s.time+1},{companions:{unknown:s.time}}]){
   const copy=structuredClone(s);Object.assign(copy.pastime,change);assert.throws(()=>saved(copy));
 }
});

test('Activities have appropriate answers and prompts. General actions never reserve a companion',async()=>{
 const {suggestions}=await import('../dist/engine.js');
 const s=movie();
 const now=step(s,'How are you liking the movie?');
 assert.match(now.log.at(-1).text,/phone away/);
 const whisper=step(now,'*I whisper* That’s the same key, isn’t it?');
 assert.match(whisper.log.at(-1).text,/turn up again/);
 assert.match(step(whisper,'How much time do we have left?').log.at(-1).text,/85 minutes/);
 assert.ok(suggestions(s).some(o=>o.label==='Pause'));
 assert.equal(step(room(),'*I put on a movie*').pastime.companions[a],undefined);
 for(const sentence of ['I study the map','I practice a smile','I study her eyes','I make my way to lunch',
   'We start making plans for dinner','We have a movie ticket','I play guitar','I read a movie review',
   'I prepare an invitation to dinner','I start a 0-minute movie','I turn on a 900-minute film']){
    assert.equal(step(room(),'*'+sentence+'*').pastime,undefined,sentence);
 }
 assert.equal(step(room(),'*We begin a half hour show episode*').pastime.duration,30);
 assert.equal(step(room(),'*We watch a film for an hour and a half*').time,start+90);
 assert.equal(step(room(),'*Start a two and a half hour movie*').pastime.duration,150);
});
