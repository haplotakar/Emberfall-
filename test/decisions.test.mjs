import {test} from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,saved,npc,log,until,say,text,context,open} from './decision-scene.mjs';
import {activity,advance,present} from '../dist/world.js';
import {dial,endCall} from '../dist/phone.js';
import {book} from '../dist/plans.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {replaceLine} from '../dist/provider.js';
import {fields,projectOptions,projectById} from '../dist/activities.js';
import {decide,chooseActivity,projectCount,planInfluence} from '../dist/decisions.js';
import {pursue,pursuitWeight,reviewGoal,personalGoal,goalView} from '../dist/pursuits.js';
import {recordDecision,decisionHistory,logFor,freshLog,retained,actions,everyday,decisionLimit} from '../dist/decision-log.js';
import {relationshipOptions,bondIntent,bondMode} from '../dist/bonds.js';
import {personalActivity} from '../dist/decision-memory.js';
import {chooseExchange,recordExchange} from '../dist/shared-choices.js';
import {feel,feelings} from '../dist/feelings.js';
import {considerContact,currentContact,passContact} from '../dist/initiative.js';
import {localDialogue} from '../dist/local-dialogue.js';
const home=()=>[0,'home','Reading at home'];
const meals=()=>[0,'tavern','Taking a lunch break'];
const outdoors=()=>[0,'park','Taking a walk'];
const work=()=>[0,'work','Checking supplies'];
const options=(s,id=a)=>relationshipOptions(s,id).map(o=>actions.get(o.code).key);
const current=(s,id=a)=>[...decisionHistory(s,id,1)][0];
const codes=result=>result.options.map(o=>o.code);
const model=(r,reply='Sure.')=>{replaceLine(r.s,r.requests[0],reply,{backend:'openrouter',model:'test/actor'});return r.s;};
const time=(s,t)=>{s.time=t;return s;};
test('Every option has a distinct id and wording, and all 1,760 ordinary project actions are reachable under real preconditions',()=>{
 const s=city(),p=npc(s),d=logFor(s,a);
 s.time+=45;
 assert.equal(projectOptions.size,2000);
 assert.equal(new Set([...projectOptions.values()].map(o=>o.action)).size,2000);
 assert.equal(projectCount(s,a),1760);
 assert.equal(actions.size,new Set(actions.keys()).size);
 p.life.energy=100;
 const allowed=new Set();
 for(const where of [home,meals,outdoors,work])for(const k of codes(decide(s,a,where,true)))if(k>=100)allowed.add(k);
 for(const f of fields.slice(0,22)){
    const where=f.places.includes('home')?home:f.places.includes('outside')?outdoors:work;
    for(const {key} of f.items){
       d.active={[key]:{step:4,snag:false,time:s.time-25}};
       for(const k of codes(decide(s,a,where,true)))if(k>=100)allowed.add(k);
    }
 }
 assert.equal(allowed.size,1760);
 assert.ok([...allowed].every(k=>['any','modern'].includes(projectOptions.get(k).world)));
 const magical=city({preset:'arcane'});
 magical.config.cast[a].caster=true;
 assert.equal(projectCount(magical,a),1840);
 magical.config.magicAnswers={users:'Only the player'};assert.equal(projectCount(magical,a),1760);
 const medieval=city({preset:'fantasy'});medieval.config.cast[a].caster=false;
 medieval.time+=45;
 const list=codes(decide(medieval,a,home,true)).map(k=>projectOptions.get(k)?.world);
 assert.ok(list.includes('old'));assert.ok(!list.includes('modern'));assert.ok(!list.includes('magic'));
});
test('Only available actions compete. A read does not mutate the actor. Committing twice cannot duplicate a single moment',()=>{
 const s=city(),p=npc(s);s.time+=45;
 const before=structuredClone(s);
 const next=decide(s,a,home,true);
 assert.ok(next.available>=250);
 assert.equal(next.available,next.options.length);
 assert.equal(next.options[0].code,next.code);assert.equal(next.options[1].code,next.alternative);
 assert.equal(next.code,decide(s,a,home).code);
 assert.ok(next.options.every(o=>o.code<100||actions.get(o.code).method<=2));
 assert.deepEqual(s,before);
 const actual=chooseActivity(s,a,home);
 assert.equal(actual.code,next.code);assert.equal(chooseActivity(s,a,home),undefined);
 assert.equal(log(s).total,1);assert.equal(log(s,b),undefined);
 assert.equal(current(s).title,actions.get(next.code).action);
 assert.equal(current(s).alternative,actions.get(next.alternative).action);
 assert.equal(current(s).available,next.available);
 assert.deepEqual([...decisionHistory(saved(s),a)],[...decisionHistory(s,a)]);
 assert.ok(!('options' in p.life.decisions));
});
test('Schedules, travel, classes, ongoing calls, poor energy and appointments have hard priority',()=>{
 const s=city(),p=npc(s);s.time+=40;
 for(const task of ['Sleeping at home','Working as a cook','Picking up extra work','Attending a morning lecture','In an afternoon class','Away','Teaching a morning class','On the way to campus','Visiting','Resting','On patrol']){
    assert.equal(decide(s,a,()=>[0,'work',task]),undefined,task);
 }
 const tooShort=(id,t)=>[0,t===s.time?'home':'park','Reading at home'];
 assert.equal(decide(s,a,tooShort),undefined);
 const talk=structuredClone(s);dial(talk,a,true);assert.equal(decide(talk,a,home),undefined);endCall(talk);
 s.trip={id:a};assert.equal(decide(s,a,home),undefined);delete s.trip;
 const meeting=book(s,a,{place:'park',title:'Lunch',time:720}).a;
 const atMeet=time(structuredClone(s),meeting.arrival);assert.equal(decide(atMeet,a,home),undefined);
 p.life.energy=15;p.life.money=0;
 const offered=codes(decide(s,a,home,true)).map(k=>actions.get(k).key);
 assert.ok(offered.includes('budget'));assert.ok(offered.includes('rest'));
 assert.ok(offered.every(k=>['breathe','rest','pace','budget','stretch','reflect'].includes(k)));
 const coins=s.coins,mana=s.mana;
 chooseActivity(s,a,home);
 assert.ok(p.life.energy>=15);assert.equal(p.life.money,0);
 assert.equal(s.coins,coins);assert.equal(s.mana,mana);
});
test('Thousands of autonomous decisions build skills, reach completion and influence later planning',()=>{
 const s=city(),p=npc(s),d=logFor(s,a),seen=new Set(),outcomes=new Set();
 p.met=false;p.life.money=80;
 for(let i=0;i<2400;i++){
   s.time+=100;
   const next=chooseActivity(s,a,home);
   assert.ok(next);
   const e=current(s);
   seen.add(next.code);outcomes.add(e.result);
   assert.ok(Object.keys(d.active).length<=6);assert.ok(p.life.energy>=0&&p.life.energy<=100);
 }
 assert.ok(d.finished>50,d.finished);
 assert.ok(seen.size>150,'Unique actions '+seen.size);
 assert.ok(Object.values(d.skills).length>=10);
 assert.ok([...outcomes].some(t=>/Completed/.test(t)));
 assert.ok([...outcomes].some(t=>/way forward/.test(t)));
 assert.ok(d.goalsMet>=10);assert.equal(d.pastGoals.length,12);
 assert.equal(d.total,2400);assert.equal(retained(d),2400);
 const previous=saved(s);assert.deepEqual(log(previous),d);
 assert.equal([...decisionHistory(previous,a)].length,2400);
 assert.ok(JSON.stringify(d).length<160000);
 d.budgetAt=s.time;assert.ok(planInfluence(s,a,'income')>0);
});
test('Private project tracking survives a long chat, is recalled on topic and never joins another person’s prompt',()=>{
 const s=city();
 const teapot=projectById.get(24).options[7];
 recordDecision(s,a,{option:teapot.code,why:'finish',outcome:'finish',progress:5,place:'home'});
 for(let i=0;i<350;i++)recordDecision(s,a,{option:'pace',why:'energy',place:'home'});
 s.time+=3*1440;
 const restored=saved(s);
 assert.equal(personalActivity(restored,a,'What happened with your teapot?').code,teapot.code);
 const t=text(restored,'How did your teapot turn out?');
 assert.match(JSON.stringify(context(t).yourDay.project),/glazed teapot/);
 assert.match(JSON.stringify(localDialogue(context(t),'').body.recentProject),/glazed teapot/);
 assert.doesNotMatch(JSON.stringify(context(t)),/runner-up|tallies|"pages"|1,760|utility|potential choices/);
 assert.equal(context(text(restored,'Did you sleep well?')).yourDay?.project,undefined);
 assert.doesNotMatch(JSON.stringify(context(text(restored,'How was your day?',true,b))),/glazed teapot/);
 assert.match(text(restored,'How did your teapot turn out?',false).requests[0].row.text,/finished.*glazed teapot/i);
});
test('Meeting a trusted peer can fix a setback. Their decisions, effects and knowledge are distinct',()=>{
 const s=city({count:3}),d=logFor(s,a);
 d.active[24]={step:2,snag:true,time:s.time-15};
 const topics=[['work'],['music'],['food']];
 const no=chooseExchange(s,a,b,41,1,topics);
 assert.ok(!no.subject);
 npc(s).life.contacts[b]=npc(s,b).life.contacts[a]=60;
 const pair=chooseExchange(s,a,b,41,1,topics);
 assert.equal(pair.topic,'advice');
 assert.equal(pair.subject,24);
 recordExchange(s,pair,'tavern');
 assert.equal(d.active[24].snag,false);assert.equal(d.active[24].step,3);
 assert.equal(current(s).peer,b);assert.equal(current(s,b).peer,a);
 assert.match(current(s).title,/second opinion/);assert.match(current(s,b).title,/Help/);
 assert.equal(log(s,'guest2'),undefined);
 assert.equal(d.skills[2],2);assert.equal(log(s,b).skills[2],1);
 saved(s);
});
test('The same person has different choices before and after a mutual yes, during conflict, after a split and on rewind',()=>{
 const s=city({guests:[a]});
 assert.ok(options(s).includes('friend'));assert.ok(!options(s).includes('date'));
 npc(s).confessed=true;
 const before=saved(s);
 const r=say(s,'Yes, I’d love to.');
 const together=model(r,'“Then we’re together.”');
 assert.equal(npc(together).dating,true);assert.equal(bondMode(together,a),'partner');
 assert.match(context(r).relationshipNow,/both agreed/i);
 assert.equal(current(together).code,everyday.together.code);
 assert.ok(options(together).includes('date'));assert.ok(!options(together).includes('friend'));
 assert.ok(feelings(together,a).meters.attachment>feelings(before,a).meters.attachment);
 assert.equal(npc(before).dating,false);assert.equal(bondMode(before,a),'waiting');
 assert.ok(!options(before).includes('date'));
 const hurt=structuredClone(together);feel(hurt,a,'slight');
 assert.ok(options(hurt).includes('repair'));assert.ok(!options(hurt).includes('date'));
 const split=model(text(together,'I want to break up.'),'I understand.');
 assert.equal(npc(split).dating,false);assert.equal(bondMode(split,a),'ex');
 assert.equal(current(split).code,everyday.part.code);assert.ok(!options(split).includes('future'));
 assert.match(context(text(saved(split),'How do you feel?')).relationshipNow,/former partners/);
 assert.equal(bondMode(together,a),'partner');
});
test('Rejection, a request for space and a later invitation to talk are separate choices. A quote or hypothetical is not consent',()=>{
 let s=city({relation:'partner'});
 for(const words of ['What if we break up?', 'She said, “Let’s break up.”', 'Should we break up?', 'We’re not breaking up.', 'I dreamed we should break up.']){
    const r=text(s,words);assert.equal(bondMode(r.s,a),'partner',words);
 }
 s=model(text(s,'I need some space.'),'I’ll give you space.');
 assert.equal(bondMode(s,a),'space');assert.equal(npc(s).dating,true);assert.deepEqual(options(s),[]);
 const other=npc(s,b);assert.equal(other.spaceRequested,undefined);
 until(s,4*1440+750);
 assert.notEqual(s.outreach?.id,a);s=saved(s);
 s=model(text(s,'We can talk again.'),'Take your time.');
 assert.equal(bondMode(s,a),'partner');
 const f=city({relation:'family'}),off=city({relation:'partner',romance:'off'});
 assert.deepEqual(options(f),['family']);assert.equal(options(off).includes('date'),false);
 let friends=city();npc(friends).confessed=true;
 friends=model(text(friends,'Let’s just be friends.'),'Friends it is.');
 assert.ok(options(friends).includes('friend'));assert.equal(options(friends).includes('date'),false);
});
test('A partner can initiate a private date suggestion, never a guaranteed booking. Stale invitations are rejected and cost no turn',()=>{
 const s=city({relation:'partner',count:1,time:'11:30'}),p=npc(s),d=logFor(s,a);
 s.time=750;
 d.intent={code:everyday.date.code,at:s.time-65};
 p.lastContact=s.time-250;
 assert.equal(bondIntent(s,a),everyday.date.code);
 considerContact(s,[],meals,true);
 assert.equal(s.outreach?.reason,'bond');
 assert.equal(s.outreach.channel,'text');
 const declined=saved(s);assert.ok(passContact(declined));assert.equal(declined.outreach,undefined);assert.ok(npc(declined).dating);
 const rendered=open(s);
 assert.match(context(rendered).reasonToSpeak,/date/);
 assert.equal(log(rendered.s).total,0);
 model(rendered,'Want to grab dinner together sometime?');
 assert.equal(log(rendered.s).total,1);assert.equal(current(rendered.s).code,everyday.bond.code);
 model(rendered,'How about lunch one day?');assert.equal(log(rendered.s).total,1);
 assert.ok(!npc(rendered.s).arrangements?.length);
 const stale=saved(s);npc(stale).dating=false;npc(stale).rejected=true;
 assert.equal(currentContact(stale,[]),undefined);
 assert.throws(()=>open(stale),/moment has passed/);
 const hurt=saved(s);feel(hurt,a,'slight');
 assert.equal(currentContact(hurt,[]),undefined);
});
test('History survives branching, main character changes, and versioned saves. Tampering is rejected',()=>{
 const s=city({main:true});
 for(let n=0;n<300;n++){
    recordDecision(s,a,{option:'rest',why:'energy',place:'home'});
    s.time++;
 }
 const snapshot=saved(s);
 assert.equal(decisionLimit(s.config.cast[a]),8192);
 const follow=buildScene(s.config,{...sceneDefaults(s.config,true),follow:true,time:'same',place:'home',guests:[]},saved(s));
 recordDecision(follow,a,{option:'breathe',why:'rest'});
 assert.equal(log(follow).total,301);
 assert.equal(log(snapshot).total,300);
 s.config.cast[a].mainCharacter=false;
 assert.equal(decisionLimit(s.config.cast[a]),4096);assert.equal(saved(s).people[a].life.decisions.extended,true);
 for(const corrupt of [
    d=>{d.pages[0]='x.y.z';},d=>{d.pages.push(d.pages[0]);},d=>{d.total++;},d=>{d.skills.fake=50;},
    d=>{d.intent={at:50,code:4};},d=>{d.peers.push('someone');},d=>{d.places.push({});},d=>{d.counts[98765]=1;},
    d=>{d.active[999]={time:0,snag:false,step:3};},d=>{d.pages[0]=d.pages[0].replace(/^.+?\./,'zzzzzzzzzz.');}
 ]){
   const copy=structuredClone(snapshot);corrupt(log(copy));assert.throws(()=>saved(copy));
 }
 const old=city();assert.equal(log(saved(old)),undefined);advance(old,1440,false);assert.ok(log(old).total>0);
});


test('Promoting someone whose smaller journal has rolled over keeps the actual pages. Demotion and promotion do not fabricate lost decisions',()=>{
 const s=city({count:1});
 const add=n=>{for(let i=0;i<n;i++){
    s.time+=5;
    recordDecision(s,a,{option:'pace',why:'energy'});
 }};
 add(12341);
 const previous=saved(s);
 assert.equal(retained(log(s)),4096);
 s.config.cast[a].mainCharacter=true;add(1);
 const resumed=saved(s);
 assert.ok(log(resumed).discarded>0);
 assert.equal(retained(log(resumed)),[...decisionHistory(resumed,a)].length);
 assert.ok(retained(log(resumed))>4096&&retained(log(resumed))<=4161);
 assert.deepEqual([...decisionHistory(resumed,a,4097)].slice(1),[...decisionHistory(previous,a)]);
 s.config.cast[a].mainCharacter=false;add(1500);
 s.config.cast[a].mainCharacter=true;add(4100);
 const full=saved(s);
 assert.equal(retained(log(full)),8192);
 assert.equal([...decisionHistory(full,a)].length,8192);
 assert.equal(log(full).total,12341+1+1500+4100);
 log(full).discarded=log(full).total;
 assert.throws(()=>saved(full));
});
test('Twelve rewind points store each unchanged page once and restore independent histories, including points from the previous format',async()=>{
 const {rewindStack,readStack}=await import('../dist/rewind.js');
 const {serialize}=await import('node:v8');
 const s=city({count:1});
 const step=()=>{s.time+=7;recordDecision(s,a,{option:'rest',why:'energy'});};
 for(let i=0;i<4100;i++)step();
 let stack=[structuredClone(s)];
 const plain=[structuredClone(s)];
 for(let n=0;n<14;n++){
   step();
   plain.unshift(structuredClone(s));
   stack=structuredClone(rewindStack(s,stack));
   assert.equal(typeof log(s).pages[0],'string');
 }
 assert.equal(stack.length,12);
 assert.equal(log(stack[1]).pages[2],log(stack[11]).pages[2]);
 assert.notEqual(log(stack[0]).pages[0],log(stack[1]).pages[0]);
 assert.ok(serialize(stack).length<serialize(plain.slice(0,12)).length/3);
 // IndexedDB delivers a fresh structured clone to each reader.
 const restored=readStack(structuredClone(stack));
 assert.deepEqual(restored,plain.slice(0,12));
 recordDecision(restored[1],a,{option:'rest',why:'energy'});
 assert.deepEqual(readStack(stack),plain.slice(0,12));
 assert.deepEqual(restored[0],s);
 assert.deepEqual(readStack([s]),[s]);
});

test('On a phone call or a journey, a character cannot also participate in an independent exchange elsewhere',async()=>{
 const {socialStep}=await import('../dist/social.js');
 const s=city({count:2}),p=npc(s);
 const step=()=>socialStep(s,s.config.cast,()=>[0,'tavern','Taking a break'],()=>{},()=>{},false);
 dial(s,a,true);step();assert.equal(p.life.encounters.length,0);endCall(s);
 s.trip={id:a};step();assert.equal(p.life.encounters.length,0);delete s.trip;
 step();assert.equal(p.life.encounters.length,1);
});

test('An inexperienced character can hit a real setback, revise and finish the same project. This never turns into anger at the player',()=>{
 const s=city(),p=npc(s);p.met=false;
 const d=logFor(s,a);p.life.money=50;
 d.active[24]={step:2,snag:false,time:s.time};
 d.goal={kind:'challenge',field:2,why:'interest',latest:24,started:s.time,last:s.time,steps:1,days:1,finished:[],experiments:0,shared:0,setbacks:0};
 const trial=projectById.get(24).options[4];
 // Examine independent timelines: whether a technique works depends on
 // experience, actor, project and moment. Do not force or stub the result.
 let attempt;
 for(let n=0;n<140;n++){
    const x=structuredClone(s);x.time+=1440+90+n;
    const actual=chooseActivity(x,a,home);
    if(actual?.code===trial.code&&log(x).active[24].snag){attempt=x;break;}
 }
 assert.ok(attempt,'Expected a genuine unsuccessful experiment');
 assert.match(current(attempt).result,/problem/);
 assert.equal(log(attempt).goal.setbacks,1);
 assert.equal(log(attempt).active[24].step,2);
 const seen=new Set();
 for(let i=0;i<60&&log(attempt).active[24];i++){
   attempt.time+=100;
   if(i%12===0)npc(attempt).life.energy=84;
   const pick=chooseActivity(attempt,a,home);
   if(pick&&actions.get(pick.code).key===24)seen.add(current(attempt).result);
 }
 assert.ok([...seen].some(t=>/setback/.test(t)));
 assert.ok([...seen].some(t=>/Completed/.test(t)));
 assert.equal(npc(attempt).anger,p.anger);
});
test('Multi-day aims require real work on different days. Practice, help and setbacks are remembered and a pause is not a success',()=>{
 const s=city(),p=npc(s),card=s.config.cast[a],d=logFor(s,a);
 const step=(key,method,mode,help=false)=>{
   const option=projectById.get(key).options[method];
   if(mode==='finish')d.finished++;
   recordDecision(s,a,{option:option.code,why:'role',outcome:mode});
   return pursue(d,card,a,s.time,option,mode,help);
 };
 step(24,2,'start');assert.equal(d.goal.field,2);d.goal.kind='series';
 step(24,3,'advance');step(24,7,'finish');step(24,7,'finish');
 assert.equal(d.goal.days,1);assert.deepEqual(d.goal.finished,[24]);
 const later=s.time+1440;
 assert.ok(pursuitWeight(d.goal,later,projectById.get(25).options[0])>pursuitWeight(d.goal,s.time,projectById.get(25).options[0]));
 assert.equal(pursuitWeight(d.goal,later,projectById.get(24).options[0]),0);
 s.time=later;
 step(25,2,'start');step(25,4,'snag');step(25,0,'done',true);
 assert.equal(d.goal.days,2);assert.equal(d.goal.shared,1);assert.equal(d.goal.setbacks,1);
 assert.match(goalView(d.goal).progress,/2 of 3 days/);
 assert.equal(personalGoal(s,a,'What are your goals?').status,'Working toward it');
 assert.equal(personalGoal(s,b,'What are your goals?'),undefined);
 assert.equal(personalGoal(s,a,'Did you get any sleep?'),undefined);
 const turn=text(s,'What are your personal goals?');
 assert.match(JSON.stringify(context(turn).yourDay.personalGoal),/Handcrafts/);
 assert.match(localDialogue(context(turn),'').body.personalGoal,/Handcrafts/);
 assert.doesNotMatch(JSON.stringify(context(turn)),/"steps"|"setbacks"|"counts"/);
 const old=saved(s);reviewGoal(log(old),old.time+7*1440);old.time+=7*1440;
 assert.equal(log(saved(old)).pastGoals[0].status,'paused');assert.equal(log(old).goalsMet,undefined);
 s.time+=1440;
 assert.ok(step(25,7,'finish'));assert.equal(d.goal,undefined);
 assert.equal(d.goalsMet,1);assert.equal(d.pastGoals[0].shared,1);
 assert.equal(personalGoal(saved(s),a,'What did you finish?').status,'Reached');
 for(const set of [
   g=>g.finished=[24,24],g=>g.days=99,g=>g.started=s.time+20,g=>g.field=25,g=>g.latest=199,g=>g.status='paused'
 ]){
   const copy=structuredClone(s);set(log(copy).pastGoals[0]);assert.throws(()=>saved(copy));
 }
});
test('An unread message does not freeze the sender. Split and long turns agree when an invitation expires during a shift',()=>{
 const s=city({relation:'family'});s.time=2*1440+500;
 const d=logFor(s,a);d.intent={code:everyday.family.code,at:s.time-2*1440+18};
 const old=structuredClone(s);
 const free=decide(s,a,home);
 s.outreach={id:a,reason:'checkIn',channel:'text',intent:d.intent.code,at:s.time-4,until:s.time+19};
 assert.ok(free);assert.deepEqual(decide(s,a,home),free);
 npc(s).life.plans=[{goal:'income',from:s.time-30,to:s.time+150,task:'Picking up extra work',loc:'market'}];
 assert.equal(decide(s,a,()=>[0,'market','Picking up supplies']),undefined);
 const x=structuredClone(s);
 advance(s,200,false);for(let i=0;i<20;i++)advance(x,10,false);
 assert.deepEqual(log(s),log(x));assert.equal(s.outreach,undefined);assert.equal(x.outreach,undefined);
 assert.equal(old.outreach,undefined);
});

test('Only a visible completion can enter a room. No leaks to another room, no ambient spam and no hints of hidden magic',async()=>{
 const {observedWork}=await import('../dist/observations.js');
 const {memory,add}=await import('../dist/world.js');
 const s=city({guests:[a,b],count:3}),before=s.log.length;
 const notice=pick=>observedWork(s,a,pick,present(s),memory,add);
 const finish={finished:24,code:247,place:'home'};
 assert.equal(notice({...finish,code:243}),undefined);
 assert.equal(notice({...finish,place:'park'}),undefined);
 assert.equal(notice({finished:253,code:2537,place:'home'}),undefined);
 assert.equal(observedWork(s,a,finish,[b],memory,add),undefined);
 assert.equal(s.log.length,before);
 assert.match(notice(finish),/Kaede.*glazed teapot/);
 assert.ok(s.log.at(-1).ambient);assert.equal(s.log.at(-1).who,'narrator');
 assert.match(npc(s,b).memories.at(-1).text,/glazed teapot/);
 assert.doesNotMatch(JSON.stringify(npc(s,'guest2')),/glazed teapot/);
 assert.equal(notice(finish),undefined);
 assert.equal(saved(s).log.length,before+1);
});
