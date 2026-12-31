import {test} from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,saved,npc,log,say,text,context,open} from './decision-scene.mjs';
import {dial,endCall} from '../dist/phone.js';
import {advance} from '../dist/world.js';
import {replaceLine} from '../dist/provider.js';
import {checkReply} from '../dist/conversation.js';
import {agreed,blocker,pendingQuestion,questionPrompt,questionState,spokenQuestion,pickQuestion} from '../dist/relationship-rules.js';
import {answerKind,answerQuestion,hearQuestion} from '../dist/agreements.js';
import {bondMode,relationshipOptions} from '../dist/bonds.js';
import {feel} from '../dist/feelings.js';
import {registerIncident,relationshipHealth,recordBreach,addressBreach} from '../dist/relationship-health.js';
import {questions,topics,groups} from '../dist/relationship-topics.js';
import {actions,everyday,logFor} from '../dist/decision-log.js';
import {considerContact,currentContact} from '../dist/initiative.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {eligible} from '../dist/romance.js';
import {clockPulse} from '../dist/game-time.js';
const day=1440;
const answer=(r,line='I hear you.')=>{replaceLine(r.s,r.requests[0],line,{backend:'openrouter',model:'test/actor'});return r.s;};
const ask=(s,line)=>answer(text(s,'What’s on your mind?'),line);
const reply=(s,line,response)=>answer(text(s,line),response);
const partner=opts=>city({relation:'partner',...opts});
const allowed=(s,key)=>!blocker(questionState(s,a),topics.get(key));
const conflict=(s,id=a)=>relationshipHealth(s,id);
const held=(s,id=a)=>pendingQuestion(s,id);
const proposal=(s,key)=>ask(s,topics.get(key).example);
const plans=s=>relationshipOptions(s,a).map(o=>actions.get(o.code).key);
function pattern(s){
 for(const delta of [0,2,4,7]){
    s.time=600+delta*day;feel(s,a,'broken');
 }
 s.time+=135;
 return s;
}
test('The full relationship catalogue has 139 distinct discussions with real stage gates. Every example can be asked in an eligible situation',()=>{
 assert.equal(questions.length,139);assert.equal(groups.size,12);
 assert.equal(new Set(questions.map(q=>q.example)).size,questions.length);
 const s=partner({dynamic:'poly'}),p=npc(s);
 s.time+=day*21;
 const contexts=[s,city({relation:'rival'}),city({relation:'family'}),city({relation:'ex'}),city(),city({relation:'stranger'})];
 for(const x of contexts)npc(x).met=true;
 const romantic=city();npc(romantic).affection=50;contexts.push(romantic);
 const severe=pattern(partner());feel(severe,a,'rival');contexts.push(severe);
 const former=city({relation:'ex'});npc(former).relationshipTalk={reopen:true,answers:{},history:[]};contexts.push(former);
 for(const answers of [['home','poly'],['marriageTalk'],['marriageTalk','marriage'],['marriageTalk','marriage','wedding']]){
   const informed=structuredClone(s);
   npc(informed).relationshipTalk={answers:Object.fromEntries(answers.map(k=>[k,{status:'yes'}])),history:[]};
   contexts.push(informed);
 }
 const outing=structuredClone(romantic);npc(outing).relationshipTalk={answers:{firstDate:{status:'yes'}},history:[]};npc(outing).arrangements=[{status:'kept'}];contexts.push(outing);
 for(const q of questions){
   const suitable=contexts.find(ctx=>allowed(ctx,q.key));
   assert.ok(suitable,q.key);
   assert.equal(spokenQuestion(suitable,a,questionPrompt(q.key,true),q.key)?.key,q.key,q.key);
   assert.ok(!questionPrompt(q.key).includes(q.example));
 }
 assert.equal(allowed(s,'marriage'),false);assert.equal(allowed(s,'rent'),false);
 assert.equal(allowed(city({relation:'family'}),'dating'),false);
 assert.equal(allowed(city({romance:'off'}),'firstDate'),false);
 assert.equal(allowed(partner({dynamic:'single'}),'poly'),false);
 assert.equal(allowed(city({preset:'fantasy'}),'morningText'),false);
});
test('Only a directed answer counts. Saying yes to another person, thinking it, switching channel or posing a hypothetical cannot agree',()=>{
 const s=saved(proposal(partner({guests:[a]}),'exclusive'));
 assert.equal(held(s).key,'exclusive');
 assert.equal(npc(s,b).relationshipTalk,undefined);
 for(const words of ['(Yes.)','*I draw YES in a notebook.*','She said “yes”','What if I said yes?','Yes?','Yeah but I’m not sure.','Absolutely not a chance of rain.']){
   const r=reply(s,words);
   assert.equal(r.exclusiveWith,undefined,words);
 }
 assert.equal(text(s,'Yes.',true,b).s.exclusiveWith,undefined);
 assert.equal(say(s,'Yes.').s.exclusiveWith,undefined);
 const delayed=reply(s,'What time does the train leave?');
 assert.equal(reply(delayed,'Yes.').exclusiveWith,undefined);
 assert.equal(reply(delayed,'About your question, yes.').exclusiveWith,a);
 const late=structuredClone(s);late.time+=day+1;
 assert.equal(held(late),undefined);assert.equal(reply(late,'Yes.').exclusiveWith,undefined);
});
test('Exclusivity changes available routes immediately, stays private, survives a save and is released on separation',()=>{
 const before=proposal(partner(),'exclusive');
 const current=text(saved(before),'Yes, I do.');
 const after=saved(answer(current,'Just us, then.'));
 assert.equal(after.exclusiveWith,a);assert.equal(before.exclusiveWith,undefined);
 assert.equal(eligible(after,b),false);assert.ok(agreed(npc(after),'exclusive'));
 assert.equal(allowed(after,'open'),false);
 assert.match(JSON.stringify(context(current).relationshipChoices),/exclusive/);
 assert.match(JSON.stringify(localDialogue(context(current),'').body.agreedBoundaries),/exclusive/);
 assert.doesNotMatch(JSON.stringify(context(text(after,'How are you?',true,b))),/exclusive|Just us, then/);
 const ended=reply(after,'Let’s break up.','I respect that.');
 assert.equal(ended.exclusiveWith,undefined);assert.ok(eligible(ended,b));assert.equal(bondMode(ended,a),'ex');
 assert.equal(npc(ended).relationshipTalk.history[0].status,'yes');assert.equal(agreed(npc(ended),'exclusive'),false);
 saved(ended);
});
test('Yes, no, later and alternatives remain different. An answer never spends money, moves people or invents an event',()=>{
 for(const [words,status] of [['Yes.','yes'],['Not now.','later'],['No thanks.','no'],['How about next summer instead?','counter']]){
   const start=partner();start.time+=6*day;
   const proposed=proposal(start,'home');
   const outcome=reply(saved(proposed),words);
   const p=npc(outcome);
   assert.equal(p.relationshipTalk.answers.home.status,status);
   assert.equal(p.relationshipTalk.history.length,1);assert.equal(held(outcome),undefined);
   assert.equal(outcome.place,start.place);assert.equal(p.life.money,npc(start).life.money);
   assert.equal(outcome.coins,start.coins);assert.equal(outcome.config.cast[a].resides,false);
   assert.equal(allowed(outcome,'home'),false);
   assert.equal(allowed(outcome,'rent'),status==='yes');
   if(status==='later'){outcome.time+=day*4;assert.equal(allowed(outcome,'home'),true);}
   if(status==='counter')assert.match(JSON.stringify(context(text(outcome,'What about living together?')).relationshipChoices),/next summer/);
   saved(outcome);
 }
 for(const words of ['Yes, but only if we talk it over first.','I’d rather wait for spring.'])assert.equal(answerKind(words),'counter');
 assert.equal(answerKind('How about '),undefined);
});
test('Regenerating a question withdraws it. An unrelated line, reported speech, a proposal in a group or an unserved draft cannot commit the player',()=>{
 const conversation=text(partner(),'What is it?');
 assert.equal(held(conversation.s),undefined);
 const result=answer(conversation,'Would you like to plan a date with me?');
 assert.equal(held(result).key,'date');
 answer(conversation,'Can we keep our relationship private for now?');assert.equal(held(result).key,'private');
 answer(conversation,'I just wanted to say hello.');assert.equal(held(result),undefined);
 assert.equal(npc(result).relationshipTalk.askedAt,undefined);
 for(const line of ['My friend asked, “Will you marry me?”','What if we became exclusive?','Do you want to be exclusive? Or shall we break up?','Do you think they should move in together?']){
   const s=ask(partner(),line);assert.equal(held(s),undefined,line);
 }
 const group=city({guests:[a,b],relation:'partner'});
 const r=say(group,'What’s up?');
 answer(r,'“Do you want us to be exclusive?”');assert.equal(held(r.s),undefined);
});
test('An actual partner takes a first turn with their chosen question. The player still has to consent explicitly',()=>{
 const s=partner({count:1});s.time=750;
 const p=npc(s);p.lastContact=500;
 logFor(s,a).intent={code:everyday.date.code,at:690};
 considerContact(s,[],()=>[0,'tavern','Taking a lunch break'],true);
 assert.ok(['date','weeklyDate'].includes(s.outreach.question));
 const cloud=open(s,true);assert.match(context(cloud).reasonToSpeak,/date/i);assert.equal(held(cloud.s),undefined);
 answer(cloud,'My afternoon is free.');assert.equal(held(cloud.s),undefined);
 const builtIn=open(saved(s),false);assert.equal(held(builtIn.s).key,s.outreach.question);
 assert.ok(!npc(builtIn.s).arrangements?.length);assert.equal(npc(builtIn.s).relationshipTalk.history.length,0);
 const later=reply(builtIn.s,'Not now.');assert.equal(held(later),undefined);
 assert.equal(pickQuestion(later,a,everyday.date.code),undefined);
});
test('Private proposals work in person and over a call, including a player asking an eligible person to date',()=>{
 const start=city({guests:[a]});npc(start).affection=29;
 const live=say(start,'Will you be my girlfriend?',true);
 // A pending model call can fail, be stopped, or return a refusal.
 assert.equal(npc(live.s).dating,false);assert.match(context(live).outcome,/start dating/);
 const s=answer(live,'“I’d like that.”');
 assert.equal(npc(s).dating,true);
 assert.match(context(say(s,'What are we?')).relationshipNow,/start dating/);
 assert.equal(bondMode(saved(s),a),'partner');
 const question=say(s,'Anything you want to ask?');answer(question,'“Would you like to hold hands?”');
 assert.equal(held(question.s).key,'hand');
 let after=answer(say(question.s,'No thanks.'),'“Okay.”');
 assert.equal(npc(after).relationshipTalk.answers.hand.status,'no');
 dial(after,a,true);
 const call=say(after,'What else?');answer(call,'“Should I text before I call you?”');
 assert.equal(held(call.s).key,'callFirst');
 after=answer(say(call.s,'Yes.'),'“Okay, I’ll check first.”');endCall(after);
 assert.ok(agreed(npc(after),'callFirst'));saved(after);
 const family=city({relation:'family'});npc(family).affection=100;
 assert.equal(npc(text(family,'Will you be my girlfriend?').s).dating,false);
});
test('A bad day, time apart, one insult, jealousy, missed plans and a rumor never authorize a breakup discussion',()=>{
 const s=partner();npc(s).anger=60;npc(s).trust=9;
 for(const kind of ['slight','missed','rival','stoodUp','ownBroken'])feel(s,a,kind);
 const copy=reply(s,'I heard they cheated on you.','I don’t know if that’s true.');
 for(const delta of [0,120,day,8*day,90*day]){
   const later=structuredClone(copy);later.time+=delta;
   assert.equal(conflict(later).serious,false);assert.equal(conflict(later).discuss,false);
   assert.ok(!allowed(later,'breakup'));assert.ok(!allowed(later,'talk'));
   assert.throws(()=>checkReply('We should break up.',{kind:'text',event:'',initiative:true}),/established cause/);
 }
 const clean=partner();assert.equal(spokenQuestion(clean,a,'Should we break up?'),undefined);
 assert.throws(()=>checkReply('You never cared.',{kind:'text',event:'',initiative:true}),/grievance/);
});
test('Several hurts in one argument count once. A sustained unresolved pattern takes a week. Apologies and repair change the result',()=>{
 const s=partner(),p=npc(s);
 for(let i=0;i<10;i++){registerIncident(p,s.time,'slight');s.time+=30;}
 assert.equal(p.hurts.length,1);
 s.time+=day;feel(s,a,'broken');s.time+=120;
 assert.equal(conflict(s).discuss,true);assert.equal(conflict(s).serious,false);
 assert.equal(allowed(s,'talk'),true);assert.equal(allowed(s,'breakup'),false);
 const serious=pattern(partner());
 assert.equal(conflict(serious).serious,true);assert.equal(allowed(serious,'breakup'),true);
 assert.ok(plans(serious).includes('repair'));assert.equal(plans(serious).includes('date'),false);
 const update=context(text(serious,'How are you feeling?'));
 assert.equal(update.unresolved.canDiscussSeparation,true);assert.match(update.unresolved.reason,/broken promises/);
 const recovery=saved(serious);feel(recovery,a,'apology');
 assert.ok(!conflict(recovery).serious);assert.ok(!allowed(recovery,'breakup'));
 const kindness=saved(serious);feel(kindness,a,'kept');feel(kindness,a,'met');
 kindness.time+=day+20;assert.ok(!conflict(kindness).serious);
 const old=saved(serious);old.time+=20*day;assert.equal(conflict(old).discuss,false);
 const proposal=ask(serious,'Do you think we should break up?');
 assert.equal(held(proposal).key,'breakup');assert.ok(npc(proposal).dating);
 const no=reply(proposal,'No.');assert.ok(npc(no).dating);
 const yes=reply(proposal,'Yes.');assert.equal(npc(yes).dating,false);
});
test('A known serious event has a separate path. A direct admission requires the relevant agreement. A discussion alone cannot end the relationship',()=>{
 const committed=reply(proposal(partner(),'exclusive'),'Yes.');
 for(const line of ['What if I cheated on you?', 'I would never say I cheated on you.', 'Someone said “I cheated on you.”','I never cheated on you.','(I cheated on you.)','*I consider saying I cheated on you.*','I heard I cheated on you.']){
   const attempt=reply(committed,line);assert.equal(conflict(attempt).serious,false,line);
 }
 assert.equal(conflict(reply(partner(),'I cheated on you.')).serious,false);
 const turn=text(committed,'I cheated on you.');
 assert.equal(context(turn).unresolved.confirmed,true);
 const issue=saved(answer(turn,'I need a minute.'));
 assert.ok(npc(issue).dating);assert.ok(conflict(issue).serious);assert.ok(allowed(issue,'breakup'));
 assert.equal(npc(issue,b).breach,undefined);assert.equal(allowed(issue,'date'),false);
 assert.equal(recordBreach(issue,a,'danger'),false);
 assert.equal(addressBreach(issue,a),true);
 assert.ok(!conflict(issue).serious);assert.equal(npc(issue).pastBreach.kind,'exclusive');
 const base=partner();
 assert.equal(recordBreach(base,a,'unverified'),false);
 assert.equal(recordBreach(base,a,'deception'),true);
 assert.equal(conflict(saved(base)).major,true);assert.equal(allowed(base,'breakup'),true);
 assert.equal(recordBreach(base,b,'deception'),false);
});
test('Topic records survive a save. Fabricated speakers, question ids, outcomes and future clocks are rejected',()=>{
 const s=reply(proposal(partner(),'exclusive'),'Yes.');
 for(const mutate of [
   x=>x.exclusiveWith=b,x=>npc(x).relationshipTalk.history[0].at=x.time+1,
   x=>npc(x).relationshipTalk.answers.exclusive.status='married',
   x=>npc(x).relationshipTalk.open={key:'invented',channel:'text',text:'Do you?',at:x.time},
   x=>npc(x).breach={at:x.time,source:'guess',kind:'exclusive'},
   x=>npc(x).hurts=[{kind:'slight',at:x.time,units:99}],
   x=>x.clockRate='arbitrary'
 ]){const t=structuredClone(s);mutate(t);assert.throws(()=>saved(t));}
});
test('The optional foreground clock counts active minutes only, stops on decisions or phone calls and never carries time across worlds',()=>{
 const s=city(),track={};s.id='one';s.clockRate='quick';
 assert.equal(clockPulse(track,s,10),0);
 assert.equal(clockPulse(track,s,1510),0);
 assert.equal(clockPulse(track,s,3010),1);
 assert.equal(clockPulse(track,s,15010,true),0);
 assert.equal(clockPulse(track,s,18010),1);
 for(const flag of ['pending','pendingCheck','trip','invite']){
   s[flag]={};assert.equal(clockPulse(track,s,track.at+9000),0);delete s[flag];
 }
 assert.ok(dial(s,a,true));assert.equal(clockPulse(track,s,track.at+9000),0);endCall(s);
 assert.equal(clockPulse(track,s,track.at+90000),0);
 s.id='two';assert.equal(clockPulse(track,s,track.at+15000),0);
 s.clockRate='turns';assert.equal(clockPulse(track,s,track.at+15000),0);
 s.clockRate='live';assert.equal(clockPulse(track,s,track.at+15000),0);
 for(let n=1;n<=4;n++)assert.equal(clockPulse(track,s,track.at+15000),n===4?1:0);
 saved(s);
});


test('Private partners keep dating history and private terms out of a group. A genuine one-to-one conversation retains both',()=>{
 const duo=partner({guests:[a,b]});
 duo.config.cast[a].history='We exchanged matching copper rings at sunrise.';
 const s=reply(proposal(duo,'private'),'Yes.');
 assert.equal(agreed(npc(s),'private'),true);
 const team=say(s,'How do we know each other?');
 const publicData=context(team);
 assert.equal(publicData.othersListening,true);
 assert.equal(publicData.initialRelation,'Friend');
 assert.equal(publicData.romance,'Platonic');assert.equal(publicData.relationshipChoices,undefined);
 assert.doesNotMatch(JSON.stringify(publicData),/copper rings|you are dating|together recently/i);
 assert.match(publicData.relationshipNow,/private/);
 const justUs=context(text(s,'How do we know each other?'));
 assert.match(justUs.sharedHistory,/copper rings/);assert.ok(justUs.relationshipChoices.some(t=>/private/i.test(t.subject)));
 assert.notEqual(justUs.romance,'Platonic');
 const built=say(s,'What are we?',false);assert.match(built.requests[0].row.text,/private/);
});
test('Changing the cast can supersede a current agreement without erasing the past or leaving a ghost boundary',async()=>{
 const {releaseExclusive}=await import('../dist/bonds.js');
 const s=reply(proposal(partner(),'exclusive'),'Yes.');
 assert.equal(s.exclusiveWith,a);
 releaseExclusive(s,b);assert.equal(s.exclusiveWith,a);
 releaseExclusive(s,a);assert.ok(!agreed(npc(s),'exclusive'));
 assert.equal(s.exclusiveWith,undefined);
 assert.equal(npc(saved(s)).relationshipTalk.history[0].key,'exclusive');
});
test('A rejection or a different idea prevents new date prompts. Later can reopen after a pause',()=>{
 for(const line of ['No.','How about a walk instead?','Not now.']){
   const s=reply(proposal(partner(),'date'),line);
   assert.ok(!plans(s).includes('date'));
   assert.ok(!allowed(s,'weeklyDate'));
   s.time+=day*4;
   assert.equal(plans(s).includes('date'),line==='Not now.');
   assert.equal(allowed(s,'weeklyDate'),line==='Not now.');
 }
});
test('A rival and a crush can initiate after real contact and time apart. Strangers and fresh acquaintances stay out of it',()=>{
 for(const rel of ['rival','crush','stranger']){
    const s=city({count:1,relation:rel}),p=npc(s);
    const attempt=()=>{
       for(const minute of [510,750,1125,1220]){
          s.time=day*6+minute;
          considerContact(s,[],()=>[0,'park','Taking a walk'],true);
          if(s.outreach)return s.outreach;
       }
    };
    logFor(s,a).intent={code:everyday[rel==='rival'?'rival':'interest'].code,at:day*6+180};
    assert.equal(attempt(),undefined);
    p.lastContact=day*5+450;
    assert.equal(attempt(),undefined);
    p.lastContact=day+500;
    const cue=attempt();
    if(rel==='stranger'){assert.equal(cue,undefined);continue;}
    assert.equal(cue.reason,'bond');assert.equal(cue.channel,'text');
    assert.equal(cue.intent,logFor(s,a).intent.code);
 }
});
test('Grounded concern can be raised after cooling down. Anger alone never provides a cause. Innocent replies cannot start an abrupt separation',()=>{
 const angry=partner({count:1});npc(angry).anger=29;
 angry.time=750;
 const consider=s=>considerContact(s,[],()=>[0,'park','Taking a walk'],true);
 logFor(angry,a).intent={code:everyday.repair.code,at:640};
 consider(angry);assert.equal(angry.outreach,undefined);
 const week=pattern(partner({count:1}));npc(week).anger=35;
 week.time=7*day+750;
 logFor(week,a).intent={code:everyday.repair.code,at:week.time-80};
 consider(week);assert.equal(week.outreach?.reason,'bond');
 assert.equal(week.outreach.intent,everyday.repair.code);
 const casual={kind:'text',relationshipNow:'You are partners.',event:'Want to have breakfast?'};
 assert.throws(()=>checkReply('I want to break up.',casual),/established cause/);
 assert.throws(()=>checkReply('Should we split up?',casual),/established cause/);
 for(const line of ['I don’t think we should break up.','I never said we should break up.','I want us to stay together.'])assert.equal(checkReply(line,casual),line);
 assert.equal(checkReply('Should we break up?',{...casual,event:'I’m thinking of breaking up.'}),'Should we break up?');
 assert.equal(checkReply('We should break up.',{...casual,unresolved:{canDiscussSeparation:true}}),'We should break up.');
});
