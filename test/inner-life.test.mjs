import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance,activity,present,memory,observe} from '../dist/world.js';
import {readSave} from '../dist/store.js';
import {book,cancelPlan} from '../dist/plans.js';
import {dial,endCall,thread} from '../dist/phone.js';
import {play} from '../dist/engine.js';
import {replaceLine,respond} from '../dist/provider.js';
import {memoryContext} from '../dist/recall.js';
import {togglePin} from '../dist/memory.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {checkReply} from '../dist/conversation.js';
import {feel,feelings} from '../dist/feelings.js';
import {addPromise,resolvePromise,restorePromises,promiseLimit} from '../dist/commitments.js';
import {currentContact,passContact} from '../dist/initiative.js';
import {passNews,learn,learnNature} from '../dist/knowledge.js';
const a='guest0',b='guest1',c='guest2';
function world({type='modern',time='11:00',place='home',guests=[a,b],count=3,romance='natural',dynamic='organic',relation='friend',line}={}){
 const cfg=generateWorld(blankConfig(type),fillWorld(type,{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
 cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';cfg.romance=romance;
 if(type==='arcane')Object.assign(cfg.player,{hidden:true,form:'Human',species:'Dragon',knows:'Nobody',awareness:'aware',trueLook:'Jade scales',abilities:'Fire breath',mana:5000,maxMana:5000});
 for(let i=0;i<count;i++)cfg.cast['guest'+i]={...extraPerson(i%3),sharedNumber:['modern','arcane'].includes(cfg.preset),name:['Kaede','Jin','Nao'][i]||'Friend '+i,
   role:'Clerk',base:'work',routine:'day',goal:'social',route:'nia',resides:false,relation:i?'friend':relation,style:i?'Gentle':'Wry',dere:i?'Dandere':'Tsundere'};
 return buildScene(cfg,{...sceneDefaults(cfg),time,place,guests,kind:'daily',romance,dynamic,focus:Object.keys(cfg.cast),
  ...(line?{contactMode:'text',contactId:a,contactLine:line}:{})});
}
const recover=s=>readSave(JSON.stringify(s));
const person=s=>s.people[a];
const say=(s,text,id=a,ai=false)=>play(s,{text,target:id},()=>.9,ai);
const sms=(s,text,id=a,ai=false)=>play(s,{sms:{id,text}},()=>.9,ai);
const model=(result,text,beats)=>{replaceLine(result.s,result.requests[0],text,{backend:'openrouter',model:'test/example'},beats);return result.s;};
const info=result=>JSON.parse(result.requests[0].prompt[1].content);
const until=(s,t,witness=false)=>advance(s,t-s.time,witness);
const cue=s=>currentContact(s,present(s));
const open=(s,ai=false)=>play(s,{lead:{...cue(s),outreach:true}},()=>.9,ai);
const track=(s,id=a)=>feelings(s,id).meters;
const uttered=(result,text)=>result.requests[0].row.text.includes(text);
function remember(s,text){const result=sms(s,text,a,true);return model(result,'Got it.');}

test('A speaker owns the emotional history of an insult, apology and slow repair across calls and texts',()=>{
 const start=world(),baseline=track(start),unaffected=track(start,b);
 const event=sms(start,"You're an idiot.",a,true);
 assert.match(JSON.stringify(info(event).feelings),/hurt/);
 let s=recover(model(event,'Don’t speak to me like that.'));
 assert.equal(track(s,a).respect<baseline.respect,true);
 assert.equal(track(s,a).comfort<baseline.comfort,true);
 assert.deepEqual(track(s,b),unaffected);assert.deepEqual(track(start),baseline);
 assert.ok(track(s).resentment>0);
 assert.equal(dial(s,a,true),true);
 const co=say(s,'I’m really sorry for what I said.',a,true);
 assert.match(JSON.stringify(info(co).feelings),/apology/);
 s=model(co,'Thanks. Give me a minute.');endCall(s);
 assert.ok(track(s).resentment>0&&track(s).resentment<track(event.s).resentment);
 assert.ok(uttered(sms(s,'Are you still mad at me?'),'apology'));
 const split=structuredClone(s);advance(s,1440*3,false);
 for(let i=0;i<3*24;i++)advance(split,60,false);
 assert.deepEqual(s.people,split.people);assert.deepEqual(s.outreach,split.outreach);
 assert.ok(!feelings(s,a).moods.some(e=>e.kind==='slight'||e.kind==='apology'));
 assert.ok(track(s).resentment>0);
 assert.deepEqual(track(recover(s)),track(s));
});
test('A kind action builds more than trust, repeating it in a loop has a cooldown',()=>{
 let s=world();const first=track(s);
 s=say(s,"I'm here for you.").s;
 assert.ok(track(s).attachment>first.attachment);assert.ok(track(s).respect>first.respect);
 const later=track(s).attachment;
 for(let i=0;i<8;i++)s=say(s,"I'm here for you.").s;
 assert.equal(track(s).attachment,later);
 assert.strictEqual(person(s).heart.moments.filter(e=>e.kind==='support').length,1);
});
test('Jealousy needs observed, unmistakable affection, a real connection and an eligible romance',()=>{
 for(const options of [{},{romance:'off'},{dynamic:'poly'},{guests:[a]}]){
   const s=world(options);s.people[b].affection=43;
   const r=say(s,'I love you.',a,true);
   assert.equal(track(r.s,b).jealousy>0,!Object.keys(options).length);
   assert.equal(track(sms(s,'I love you.').s,b).jealousy,0);
   assert.equal(track(say(s,'*whisper* I love you.').s,b).jealousy,0);
   assert.equal(track(say(s,'(I love you.)').s,b).jealousy,0);
   advance(r.s,1440);assert.equal(track(r.s,b).jealousy,0);
 }
 for(const options of [{relation:'family'},{romance:'off'}]){
   const s=world(options);person(s).affection=45;
   assert.equal(track(s).attraction,0);assert.equal(track(s).jealousy,0);
   assert.equal(info(say(s,'Hi',a,true)).romance,'Platonic');
 }
 const x=world({relation:'crush'});
 const r=say(x,"Let's just stay friends.",a,true);
 assert.equal(track(r.s).attraction,0);
});
test('Promises are distinct from appointments, have direction, survive old memory limits and respect private channels',()=>{
 const s=world();
 let result=sms(s,"I'll introduce you to my sister sometime.",a,true);
 assert.equal(person(result.s).promises.length,1);assert.equal(person(result.s).promises[0].by,'player');
 assert.equal(person(result.s).arrangements,undefined);
 const x=model(result,'I’ll tell you the truth when I’m ready.');
 assert.equal(person(x).promises.length,2);assert.equal(person(x).promises[1].by,'npc');
 assert.equal(person(x).promises[1].revisit,undefined);
 for(let i=0;i<200;i++)memory(x,a,'A small moment '+i);
 const revived=recover(x);assert.ok(dial(revived,a,true));
 const q=say(revived,'What did you promise me?',a,true),ctx=info(q);
 assert.equal(ctx.unfinishedBusiness[0].saidBy,'you');assert.match(ctx.unfinishedBusiness[0].words,/truth/);
 assert.match(JSON.stringify(localDialogue(ctx,'').body.unfinishedBusiness),/truth/);
 endCall(revived);
 const question=say(revived,'What did you promise me?',b,true);
 assert.doesNotMatch(JSON.stringify(question.requests),/truth when|my sister/);
 const shared=info(say(revived,'What did I promise?',a,true));
 assert.equal(shared.unfinishedBusiness,undefined);assert.doesNotMatch(JSON.stringify(shared),/my sister|truth when/);
 const oneOnOne=say(revived,'*whisper* What did I promise?',a,true);
 assert.equal(info(oneOnOne).unfinishedBusiness[0].saidBy,'player');
 assert.ok(uttered(sms(revived,'What did I promise?'),'my sister'));
});
test('Ideas are not dates, and delayed promises do not auto-fail or teleport anyone',()=>{
 let s=remember(world(),'We should go shopping this weekend.');
 const a1=person(s).promises[0];assert.equal(a1.kind,'idea');assert.equal(a1.status,'open');
 assert.equal(person(s).arrangements,undefined);
 advance(s,7*1440,false);assert.equal(a1.status,'open');
 assert.match(info(sms(s,'What about shopping?',a,true)).unfinishedBusiness[0].status,/idea only/);
 const trust=person(s).trust;
 assert.equal(resolvePromise(s,a,a1.key,'released'),true);assert.equal(person(s).trust,trust);
 assert.equal(resolvePromise(s,a,a1.key,'broken'),false);
 assert.equal(person(recover(s)).promises[0].status,'released');
});
test('The actor never turns the player’s thoughts, quoted words, roleplayed actions, hypotheticals or an unsent reply into a vow',()=>{
 const s=world();
 for(const text of ['(I promise to save you.)','*I read the words I promise to save you*','She said "I’ll bring your book tomorrow."',
     'If I promise to return your book, will you listen?', 'Imagine I promise to lend you some money.', 'I never promised to call you.',
     "We should go now.","I'll give you a minute.","I'll tell you in a second.","I'll call you that.", "We should get out of here.",
     "She told me I'll bring you the painting tomorrow.", "I’ll make you laugh.", "Let's grab a seat.", 'Did you say I’ll help you?', 'I might promise to help you.', 'I’ll see you at the garden at 3.', 'We should meet at 3 PM at the garden.']){
   const r=say(s,text,a,true);
   assert.equal(person(r.s).promises?.length||0,0,text);
 }
 const turn=sms(s,'Can we talk?',a,true);
 assert.equal(person(turn.s).promises,undefined);assert.equal(turn.requests[0].row.text,'');
 const narrative=say(s,'And then?',a,true);
 model(narrative,'*She reads “I promise to help you.”*',[{kind:'action',text:'She reads “I promise to help you.”'}]);
 assert.equal(person(narrative.s).promises,undefined);
});
test('Regenerating a delivered promise removes only the superseded speaker statement, including after serialization',()=>{
 const result=sms(world(),"I'll introduce you to my sister sometime.",a,true);
 const first=model(result,"I'll bring your violin tomorrow.");
 const r=result.requests[0],ref=structuredClone({id:a,witnesses:[a],quiet:true,index:first.log.indexOf(r.row),promiseEdits:r.promiseEdits});
 let s=recover(first);
 assert.equal(person(s).promises.length,2);
 replaceLine(s,ref,'I’ll send you my notes tonight.');
 assert.equal(person(s).promises.length,2);assert.equal(person(s).promises[0].by,'player');
 assert.doesNotMatch(JSON.stringify(s.people),/violin/);
 replaceLine(s,ref,'Sorry, no.');
 assert.equal(person(s).promises.length,1);assert.equal(person(s).promises[0].by,'player');
 assert.equal(thread(s,a).at(-1).text,'Sorry, no.');
});
test('The journal can resolve a specific promise exactly once without altering unrelated bonds or a previous save',()=>{
 let s=world();const first=track(s),b0=track(s,b);
 const one=addPromise(s,a,{text:'Return the manuscript'}),two=addPromise(s,a,{by:'npc',text:'Prepare the ink'});
 const prior=structuredClone(s);
 assert.ok(resolvePromise(s,a,one.key,'broken'));assert.equal(resolvePromise(s,a,one.key,'kept'),false);
 assert.ok(track(s).trust<first.trust);assert.ok(track(s).resentment>0);assert.ok(track(s).respect<first.respect);
 const before=track(s);
 assert.ok(resolvePromise(s,a,two.key,'kept'));assert.equal(track(s).trust,before.trust);assert.equal(track(s).attachment,before.attachment+2);
 assert.ok(feelings(s,a).moods.some(m=>m.kind==='ownKept'));
 assert.deepEqual(track(s,b),b0);assert.deepEqual(track(prior),first);
 assert.equal(person(recover(prior)).promises[0].status,'open');
 const linked=buildScene(s.config,{...sceneDefaults(s.config,true),follow:true,time:'same'},s);
 assert.equal(person(linked).promises.length,2);assert.equal(person(linked).promises[0].status,'broken');
 assert.equal(person(buildScene(s.config,sceneDefaults(s.config))).promises,undefined);
});
test('A promise to make contact is fulfilled by that person reaching out, on the right day and medium',()=>{
 let s=remember(world(),"I'll call you tomorrow.");
 assert.equal(person(s).promises[0].kind,'call');
 dial(s,a,true);endCall(s);assert.equal(person(s).promises[0].status,'open');
 until(s,1440+530);s=remember(s,'Can I call?');
 assert.equal(person(s).promises[0].status,'open');
 dial(s,a,true);assert.equal(person(s).promises[0].status,'kept');endCall(s);
 assert.equal(person(s).promises[0].closed,s.time);
 s=remember(s,"I'll text you later.");s=remember(s,'Okay then.');
 assert.equal(person(s).promises[1].status,'open');
 advance(s,61,false);s=remember(s,'It’s me.');
 assert.equal(person(s).promises[1].status,'kept');
});
test('A confidential disclosure changes one character’s belief and is not retrievable by an audience or third party',()=>{
 let s=world({type:'arcane'});
 const spoken=say(s,'*I whisper* I am a dragon. Keep this between us. (Hidden746.)',a,true);
 s=model(spoken,'Your secret stays with me.');
 assert.equal(person(s).knowsForm,true);assert.equal(person(s).sawForm,undefined);
 assert.equal(person(s).facts.find(f=>f.topic==='nature').how,'told');
 assert.equal(s.people[b].knowsForm,false);assert.doesNotMatch(JSON.stringify(s.people),/Hidden746/);
 const secret=person(s).memories.find(m=>m.text.includes('I am a dragon'));
 togglePin(person(s),secret);
 const group=say(s,'Can you tell what I am?',a,true);
 const records=memoryContext(group.s,group.requests[0],info(group),true);
 assert.doesNotMatch(JSON.stringify(records),/dragon|fire breath|Jade scales/i);
 const alone=sms(s,'What is my true nature?',a,true);
 assert.match(JSON.stringify(info(alone).personalKnowledge),/dragon/i);
 const different=sms(s,'What am I really?',b,true);
 assert.doesNotMatch(JSON.stringify(different.requests),/dragon|fire breath|Jade scales/i);
 assert.ok(!JSON.stringify(s.people[b]).includes('dragon'));
});
test('Identity claims must be direct. Suspicion, a confidence and an eyewitness account have distinct evidence',()=>{
 const s=world({type:'arcane'});
 for(const text of ["I’m a dragon rider.","I'm a human who saw a dragon.","I am not a dragon.","If I am a dragon, do I need wings?",
   "My sister said I’m a dragon.","I’m reading 'I am a dragon' in a story.",'“I am a dragon.”','(I am a dragon.)']){
   assert.equal(person(say(s,text,a,true).s).knowsForm,false,text);
 }
 learnNature(s,a,'suspected');assert.equal(person(s).knowsForm,false);
 const ctx=info(sms(s,'What do you know about the magic?',a,true));
 assert.match(JSON.stringify(ctx.personalKnowledge),/Suspicion only/);
 assert.doesNotMatch(JSON.stringify(ctx.personalKnowledge),/Dragon|Jade/i);
 const x=remember(s,"I'm actually a dragon.");
 assert.equal(person(x).knowsForm,true);assert.equal(x.people[b].knowsForm,false);
 assert.equal(person(x).facts.filter(f=>f.topic==='nature').length,1);
 x.transformed=true;observe(x);
 assert.equal(person(x).facts.find(f=>f.topic==='nature').how,'witnessed');
 assert.equal(x.people[b].sawForm,true);assert.equal(x.people[c].knowsForm,false);
 learnNature(x,a,'suspected');
 assert.equal(person(recover(x)).facts.find(f=>f.topic==='nature').how,'witnessed');
});
test('A shown message is evidence of one text only. It cannot create a new promise with the reader',()=>{
 let s=remember(world(),"I'll bring you the red notebook.");
 const key=thread(s,a).find(row=>row.who==='you').key;
 s=remember(s,'A second message copper769.');
 const reader=play(s,{show:{key,id:b}},()=>.1,true);
 assert.equal(reader.s.people[b].facts[0].how,'shown');
 assert.match(JSON.stringify(reader.s.people[b]),/red notebook/);
 assert.doesNotMatch(JSON.stringify(reader.s.people[b]),/copper769/);
 assert.equal(reader.s.people[b].promises,undefined);
});
test('Hearsay needs permission, a real conversation and trust, stays secondhand, and cannot travel again',()=>{
 let s=world({time:'08:20',place:'home',guests:[],count:2});
 s=remember(s,'My secret is fern717. Don’t tell anyone.');
 s=remember(s,'You can tell everyone that the club opens Friday.');
 const p=person(s),q=s.people[b];
 assert.equal(p.facts.filter(f=>f.shareable).length,1);
 assert.equal(passNews(s,a,b),undefined);assert.equal(q.facts,undefined);
 p.life.contacts[b]=q.life.contacts[a]=46;
 // A social rather than a planned exchange occurs at 08:30 on this day.
 const before=JSON.stringify(s.people[b]);
 until(s,510);
 assert.ok(!JSON.stringify(s.people[b]).includes('fern717'));
 assert.doesNotMatch(before,/opens Friday/);
 if(!q.facts){until(s,750);}
 assert.equal(q.facts?.[0].how,'rumor');assert.equal(q.facts[0].source,a);
 assert.equal(q.facts[0].shareable,undefined);
 const message=info(sms(s,'Have you heard anything?',b,true));
 assert.match(JSON.stringify(message.personalKnowledge),/Unverified.*Kaede.*club opens Friday/);
 assert.ok(!JSON.stringify(message).includes('fern717'));
 assert.equal(passNews(s,b,a),undefined);
 recover(s);
});
test('Updates to stable facts replace older evidence, while a rumor cannot overwrite evidence from the player',()=>{
 let s=remember(world(),'My favorite color is red.');
 s=remember(s,'My favorite color is teal.');
 assert.equal(person(s).facts.length,1);assert.match(person(s).facts[0].text,/teal/);
 learn(s,a,{topic:'favorite color',text:'It might be blue.',how:'rumor',source:b});
 assert.equal(person(s).facts.length,1);assert.match(person(s).facts[0].text,/teal/);
});

test('In the 3 PM garden case waiting creates a single optional check-in, with no paid call, made-up dialogue or location change',async()=>{
 const s=world({guests:[],line:'Would you meet me at the garden at 3?'});
 let x=sms(s,'Yes. See you there!').s;
 const plan=person(x).arrangements[0];
 const log=x.log.length,mail=thread(x,a).length,old=globalThis.fetch;
 let count=0,request;
 try{
    globalThis.fetch=async(url,opts)=>{
      count++;request=opts.body;
      return {ok:true,json:async()=>({choices:[{message:{content:'I’m at the garden’s main gate, under the clock. Are you nearby?'}}]})};
    };
    until(x,plan.arrival+9);assert.equal(cue(x),undefined);
    until(x,plan.arrival+10);
    assert.equal(count,0);assert.equal(thread(x,a).length,mail);assert.equal(x.log.length,log);
    assert.equal(cue(x).channel,'text');assert.equal(cue(x).reason,'waiting');assert.equal(cue(x).id,a);
    assert.ok(!present(x).includes(a));assert.equal(x.place,'home');assert.equal(activity(a,x.time,x)[1],'park');
    const before=recover(x),turn=open(before,true);
    assert.equal(turn.requests.length,1);assert.equal(turn.requests[0].initiative,true);
    assert.equal(info(turn).event,'');assert.match(info(turn).reasonToSpeak,/precise spot/);
    assert.equal(info(turn).currentMeeting.status,'waiting');assert.equal(turn.requests[0].row.delivery,'pending');
    assert.equal(thread(turn.s,a).length,mail);assert.equal(count,0);
    assert.equal(localDialogue(info(turn),'').body.meetingSpot,'Main gate');
    assert.throws(()=>checkReply('I’m running late, I’ll be there in five.',info(turn)),/conflicts/);
    assert.throws(()=>checkReply('Are you around?',info(turn)),/directions/);
    assert.doesNotThrow(()=>checkReply('I’m at the main gate. Can you see me?',info(turn)));
    await respond({type:'cloud',model:'test/actor',key:'mock'},turn.s,turn.requests[0],new AbortController().signal);
    assert.equal(count,1);assert.match(request,/reasonToSpeak/);assert.match(request,/no new player input/i);
    assert.equal(thread(turn.s,a).length,mail+1);assert.equal(thread(turn.s,a).at(-1).unread,true);
    assert.equal(turn.s.outreach,undefined);assert.ok(!present(turn.s).includes(a));
    assert.equal(turn.s.log.filter(l=>l.who==='you').length,before.log.filter(l=>l.who==='you').length);
    assert.throws(()=>play(turn.s,{lead:{...cue(before),outreach:true}},()=>.9,true));
    const local=open(before,false);assert.match(local.requests[0].row.text,/Garden.*Main gate/i);
    assert.equal(local.requests[0].row.source.backend,'builtin');
    const dismissed=structuredClone(before);assert.ok(passContact(dismissed));assert.equal(cue(dismissed),undefined);
    assert.equal(person(dismissed).arrangements[0].status,'confirmed');assert.equal(track(dismissed).trust,track(before).trust);
    const late=structuredClone(before);until(late,plan.until);
    assert.equal(person(late).arrangements[0].status,'missed');assert.equal(cue(late),undefined);
    assert.ok(feelings(late,a).moods.some(m=>m.kind==='missed'));
    assert.equal(count,1);
 }finally{globalThis.fetch=old;}
});
test('If the player arrives or cancels, a waiting contact disappears. Clocks do not generate meetings or duplicates',()=>{
 const s=world({guests:[]}),plan=book(s,a,{time:900,place:'park',title:'After class'}).a;
 until(s,plan.arrival+10);assert.equal(cue(s).reason,'waiting');
 const choice=structuredClone(s);cancelPlan(person(choice),person(choice).arrangements[0],choice.time);
 assert.equal(cue(choice),undefined);
 s.place='park';observe(s);observe(s);
 assert.equal(plan.status,'kept');assert.equal(cue(s),undefined);
 assert.equal(person(s).heart.moments.filter(m=>m.kind==='met').length,1);
 assert.ok(track(s).attachment>track(choice).attachment);
});
test('A promised incoming call connects only on acceptance. No call, draft, credit use or loss of the pending choice before then',()=>{
 const s=world({guests:[],line:'I’ll call you later.'});
 const first=person(s).promises[0];assert.equal(first.by,'npc');assert.equal(first.kind,'call');
 until(s,750);
 assert.equal(cue(s).channel,'call');
 assert.equal(s.phone.active,undefined);assert.equal(first.status,'open');
 const turn=open(s,true);
 assert.equal(turn.s.phone.active.mode,'call');assert.equal(turn.s.phone.active.id,a);
 assert.equal(person(turn.s).promises[0].status,'kept');assert.equal(info(turn).kind,'call');
 assert.equal(first.status,'open');assert.match(info(turn).reasonToSpeak,/call you promised/);
 const body=info(turn);
 assert.equal(body.promisedContact.daysAgo,0);assert.equal(body.promisedContact.via,'text');
 assert.match(localDialogue(body,'').body.replyAs,/earlier today/);
 assert.throws(()=>checkReply('I promised we’d talk after class yesterday.',body),/today’s promise/);
 assert.equal(checkReply('How was the exhibit yesterday?',body),'How was the exhibit yesterday?');
 model(turn,'I have a couple of minutes before work. How are you?');
 assert.ok(endCall(turn.s));assert.equal(turn.s.phone.active,undefined);recover(turn.s);
 const missed=structuredClone(s);until(missed,780);
 assert.equal(cue(missed),undefined);assert.equal(person(missed).promises[0].status,'open');
});
test('A promised first text is fulfilled on delivery, including retry or regenerate, and never by an ordinary immediate reply',()=>{
 let s=world({guests:[],line:"I'll text you later."});
 s=remember(s,'Sounds good.');
 assert.equal(person(s).promises[0].status,'open');
 until(s,750);assert.equal(cue(s).channel,'text');
 const r=open(s,true),p=person(r.s);
 assert.equal(p.promises[0].status,'open');assert.equal(r.requests[0].row.delivery,'pending');
 const initial=thread(r.s,a).length;
 model(r,'Finally on my break.');assert.equal(p.promises[0].status,'kept');
 const scores=track(r.s);model(r,'I’m on my break at last.');
 assert.deepEqual(track(r.s),scores);
 assert.equal(thread(r.s,a).length,initial+1);
 assert.equal(thread(r.s,a).at(-1).text,'I’m on my break at last.');
});
test('Only nearby people can take an in-person turn. No phones in fantasy and no out-of-room eavesdropping',()=>{
 for(const type of ['fantasy','isekai']){
    const s=world({type,guests:[],time:'10:00',count:1});
    const q=addPromise(s,a,{text:'Introduce my sister sometime',by:'npc',privateMatter:false});
    q.revisit=690;
    const remote=structuredClone(s);until(remote,750);
    assert.equal(cue(remote),undefined);
    person(s).visit={place:'home',room:'main',task:'Taking a break',since:s.time,until:800};
    until(s,750,true);
    assert.equal(cue(s)?.channel,null);assert.equal(cue(s)?.id,a);
    const r=open(s,true);assert.match(info(r).reasonToSpeak,/sister/);
    assert.deepEqual(r.requests[0].witnesses,[a]);
    assert.equal(r.s.phone,undefined);
    const gone=structuredClone(s);delete person(gone).visit;assert.equal(cue(gone),undefined);
    assert.throws(()=>play(gone,{lead:{...cue(s),outreach:true}},()=>.9,true));
 }
});
test('Activity, consent, dismissal and quiet mode gate unsolicited contact. Over a week time slicing gives the same results',()=>{
 const base=world({time:'08:00',guests:[],count:1});
 const a1=addPromise(base,a,{text:'Introduce the people from my class',by:'npc'});
 a1.revisit=500;
 const s=structuredClone(base);until(s,510);assert.equal(cue(s),undefined); // at work
 until(s,750);assert.equal(cue(s).reason,'followUp');assert.ok(!present(s).includes(a));
 const silent=structuredClone(base);silent.contactPace='off';until(silent,750);
 assert.equal(cue(silent),undefined);assert.equal(silent.lastInitiative,undefined);
 const stranger=structuredClone(base);person(stranger).met=false;until(stranger,750);assert.equal(cue(stranger),undefined);
 const blocked=structuredClone(base);person(blocked).dismissed={since:480,until:800};until(blocked,750);assert.equal(cue(blocked),undefined);
 const privateOnly=structuredClone(base);privateOnly.contactPace='quiet';until(privateOnly,750);assert.equal(cue(privateOnly).reason,'followUp');
 const active=structuredClone(base);dial(active,a,true);until(active,750);assert.equal(cue(active),undefined);
 const asleep=structuredClone(base);person(asleep).life.energy=5;until(asleep,750);assert.equal(cue(asleep),undefined);
 const respected=structuredClone(s);passContact(respected);until(respected,1220);assert.equal(cue(respected),undefined);
 const long=structuredClone(base),hourly=structuredClone(base);
 advance(long,7*1440,false);for(let i=0;i<168;i++)advance(hourly,60,false);
 assert.deepEqual(hourly.people,long.people);assert.deepEqual(hourly.outreach,long.outreach);
 assert.equal(hourly.lastInitiative,long.lastInitiative);assert.equal(long.log.length,base.log.length);
 recover(long);
});
test('A confidant never pushes for the truth before the speaker is ready or calls to discuss a secret',()=>{
 const s=remember(world({guests:[],count:1}),"I'll tell you the truth when I'm ready. Don't tell anyone.");
 s.contactPace='quiet';
 assert.equal(person(s).promises.length,2);
 for(let i=0;i<96;i++){advance(s,60,false);assert.equal(cue(s),undefined);}
 assert.equal(person(s).promises[0].status,'open');
});
test('Save import handles old records, main-character capacity, full journals, invalid ids, invalid clocks and fabricated sources',()=>{
 const s=world({count:2});
 for(const p of Object.values(s.people))for(const key of ['heart','facts','promises','promiseSerial','lastContact','lastInitiative'])delete p[key];
 const old=recover(s);assert.ok(!person(old).heart);assert.ok(Number.isFinite(track(old).respect));
 const small=promiseLimit(s.config.cast[a]);s.config.cast[b].mainCharacter=true;
 for(let i=0;i<110;i++){
   addPromise(s,a,{text:'Return letter number '+i});addPromise(s,b,{text:'Return letter number '+i});
   learn(s,a,{text:'Entry '+i,how:'told'});learn(s,b,{text:'Entry '+i,how:'told'});
 }
 assert.equal(person(s).promises.length,small);assert.equal(person(s).promises[0].key,1);
 assert.equal(s.people[b].promises.length,100);assert.ok(s.people[b].facts.length>person(s).facts.length);
 resolvePromise(s,a,2,'released');addPromise(s,a,{text:'Meet my aunt'});assert.equal(person(s).promises.length,small);
 assert.equal(person(s).promises[1].key,3);
 s.config.cast[b].mainCharacter=false;feel(s,a,'apology');recover(s);
 for(const mutate of [
   x=>person(x).promises[0].by='guest2',x=>person(x).promises[0].time=x.time+1,x=>person(x).promises[1].key=1,
   x=>person(x).facts[0].source='guest4',x=>person(x).facts[0].time=-1,x=>person(x).facts[0].shareable=true,
   x=>person(x).heart.moments[0].kind='test',x=>person(x).heart.comfort=Number.MAX_SAFE_INTEGER,
   x=>x.contactPace='daily',x=>x.outreach={id:'absent',channel:'call',at:1,until:2,reason:'checkIn'}
 ]){
    const altered=structuredClone(s);mutate(altered);assert.throws(()=>recover(altered));
 }
});


test('Old saves recover only clear recent texts once, without recasting a spoken exchange or undoing corrections',()=>{
 const s=world({time:'08:00',guests:[]});advance(s,1440,false);
 delete s.personalVersion;
 s.phone={serial:5,book:[
   {id:a,tag:'text',key:1,who:'you',time:s.time-1441,text:'I promise to find your old notebook.'},
   {id:a,tag:'text',key:2,who:a,time:s.time-30,text:'I’ll text you later.'},
   {id:a,tag:'text',key:3,who:'you',time:s.time-10,text:'We should go shopping this weekend.'},
   {id:a,tag:'text',key:4,who:a,time:s.time-8,text:'I’ll introduce you to my sister sometime.'},
   {id:b,tag:'text',key:5,who:b,time:s.time-5,text:'Have you heard about the festival?'}
 ]};
 const t=s.time,base=track(s);
 assert.equal(restorePromises(s),2);
 assert.deepEqual(person(s).promises.map(m=>m.by),['player','npc']);
 assert.ok(person(s).promises.every(m=>m.privateMatter&&m.restored));
 assert.equal(s.people[b].promises,undefined);
 assert.equal(s.time,t);assert.deepEqual(track(s),base);
 resolvePromise(s,a,1,'remove');
 const loaded=recover(s);assert.equal(restorePromises(loaded),0);
 assert.equal(person(loaded).promises.length,1);
});
test('Life events lose intensity over time, and background events do not turn into blame for the player',()=>{
 const s=world({guests:[],time:'08:25',count:2});
 const p=person(s),q=s.people[b];
 p.life.money=0;q.life.money=10;q.life.contacts[a]=66;
 const prior=track(s);
 advance(s,5,false);
 assert.ok(feelings(s,a).moods.some(e=>e.kind==='helped'));
 assert.deepEqual(track(s),prior);
 advance(s,90,false);
 const m=feelings(s,a).moods.find(e=>e.kind==='helped');
 assert.ok(m.strength<100&&m.strength>20);
 const ctx=info(sms(s,'Are you doing okay?',a,true));
 assert.match(JSON.stringify(ctx.feelings),/expense/);
 assert.doesNotMatch(JSON.stringify(ctx.feelings),/attachment|attraction|[0-9]+/);
});
test('A close friend follows up on a personal worry. Ignoring the first move leaves all scores and the player draft alone',()=>{
 const s=remember(world({time:'10:00',guests:[],count:1}),"I'm really worried about my audition tomorrow.");
 const scores=track(s);
 until(s,750);
 assert.equal(cue(s).reason,'concern');
 const r=open(s,true);
 assert.match(JSON.stringify(info(r).feelings),/audition/);
 assert.match(info(r).reasonToSpeak,/worry/);
 assert.equal(r.requests[0].input,'');
 assert.ok(passContact(s));assert.equal(s.outreach,undefined);
 assert.deepEqual(track(s),scores);assert.equal(s.time,750);
});
test('A roommate can notice a change of mood without reading the private reason in the speaker’s context',()=>{
 let s=remember(world(),"I'm really worried about the orange254 ticket.");
 const x=say(s,'How are you?',a,true);
 assert.match(JSON.stringify(info(x).feelings),/concerned/);
 assert.doesNotMatch(JSON.stringify(info(x)),/orange254/);
 assert.doesNotMatch(JSON.stringify(s.people[b]),/orange254/);
 assert.match(JSON.stringify(info(sms(s,'Are you okay?',a,true)).feelings),/orange254/);
});
test('A dismissible check-in requires shared history, uses the actual medium, and stays off when set to important moments only',()=>{
 for(const pace of ['quiet','natural','off']){
   const s=remember(world({time:'10:00',count:1,guests:[]}),"Hello, it’s me.");
   s.contactPace=pace;
   const offers=[];
   for(let i=0;i<7*24;i++){
     advance(s,60,false);
     const q=cue(s);
     if(!q)continue;
     offers.push({...q});passContact(s);
   }
   if(pace==='natural'){
     assert.ok(offers.length>=1&&offers.length<=3);
     assert.ok(offers.every(q=>q.reason==='checkIn'&&q.id===a&&['text','call'].includes(q.channel)));
   }else assert.equal(offers.length,0);
 }
});


test('A promise links to the correct message in a private thread. Tampered links cannot reveal another person’s conversation',()=>{
 const turn=sms(world(),'I promise to bring your book.',a,true);
 let s=model(turn,'I’ll introduce you to my sister sometime.');
 const [first,next]=person(s).promises,privateMessages=thread(s,a);
 assert.equal(first.messageKey,privateMessages[0].key);assert.equal(next.messageKey,privateMessages[1].key);
 model(turn,'I’ll text you tomorrow.');
 assert.equal(person(s).promises[1].messageKey,next.messageKey);
 s=remember(s,'Thank you.');s=sms(s,'Something unrelated.',b).s;recover(s);
 person(s).promises[0].messageKey=thread(s,b)[0].key;
 assert.throws(()=>recover(s));
});
test('A request for discretion stays private and assigns responsibility to the listener',()=>{
 const r=say(world(),"Don't tell anyone what happened.",a,true);
 const p=person(r.s),q=p.promises[0];
 assert.equal(q.kind,'confidence');assert.equal(q.requested,true);
 assert.equal(q.privateMatter,true);assert.equal(q.revisit,undefined);
 assert.equal(r.s.people[b].promises,undefined);
 const trust=track(r.s).trust;
 assert.ok(resolvePromise(r.s,a,q.key,'broken'));assert.equal(track(r.s).trust,trust);
 assert.equal(feelings(r.s,a).moods[0].kind,'ownBroken');
});
test('Group prompts and local searches exclude the content of broken private promises, even when the audience changes',()=>{
 let s=remember(world(),"I'll return your turquoise523 sketchbook tomorrow.");
 const p=person(s);
 resolvePromise(s,a,p.promises[0].key,'broken');
 const group=say(s,'What happened?',a,true);
 assert.doesNotMatch(JSON.stringify(memoryContext(group.s,group.requests[0],info(group),true)),/turquoise523/);
 const call=sms(s,'What happened?',a,true);
 assert.match(JSON.stringify(info(call).feelings),/turquoise523/);
});
test('Direct action, call, text and group knowledge survive a new timeline without revealing a private confidence to a new listener',()=>{
 let s=world({type:'arcane'});
 const room=say(s,'My favorite color is amber.',a,true);
 s=model(room,'I might have a shade like that.');
 assert.equal(person(s).facts[0].how,'told');
 assert.equal(s.people[b].facts[0].how,'heard');
 assert.equal(s.people[c].facts,undefined);
 dial(s,a,true);
 const phone=say(s,'*I show a card.* (Silent879.) My secret is rose132.',a,true);
 s=model(phone,'It’s safe.');endCall(s);
 assert.match(JSON.stringify(person(s).facts),/rose132/);assert.doesNotMatch(JSON.stringify(s.people),/Silent879/);
 const follow=buildScene(s.config,{...sceneDefaults(s.config,true),follow:true,time:'same',place:'home',guests:[b,c]},recover(s));
 assert.doesNotMatch(JSON.stringify(say(follow,'Do you know what I told Kaede?',b,true).requests),/rose132/);
 assert.match(JSON.stringify(info(sms(follow,'Remember my secret?',a,true))),/rose132/);
});


test('A specific callback time can trigger between breaks without making a physical appointment or bypassing player controls',()=>{
 for(const [words,channel,time] of [['I’ll call you at 12:17 PM.','call',737],['I’ll text you in ten minutes.','text',730],['I’ll text you tomorrow at 12:24.','text',2184]]){
   const x=world({time:'12:00',guests:[],count:1,line:words});
   assert.equal(person(x).promises[0].scheduledAt,time);
   assert.equal(person(x).arrangements,undefined);
   until(x,time-1);assert.equal(cue(x),undefined,'premature '+words);
   until(x,time);assert.equal(cue(x)?.channel,channel,words);
   assert.equal(x.phone.active,undefined);
   const restored=recover(x),result=open(restored,true);assert.equal(info(result).initiative,true);
   assert.match(info(result).reasonToSpeak,/you promised/);
   assert.equal(person(restored).promises[0].status,'open');
   model(result,'I finally have a moment.');assert.equal(person(result.s).promises[0].status,'kept');
   assert.equal(person(result.s).arrangements,undefined);
 }
 const no=world({time:'12:00',guests:[],count:1,line:'I’ll call you at 12:13 PM.'});
 no.contactPace='off';until(no,733);assert.equal(no.outreach,undefined);
});
test('Early and ordinary conversation does not accidentally count as the player’s later scheduled call',()=>{
 const x=remember(world({guests:[]}),"I'll call you at 7 PM.");
 assert.equal(person(x).promises[0].scheduledAt,1140);
 until(x,750);dial(x,a,true);endCall(x);
 assert.equal(person(x).promises[0].status,'open');
 until(x,1140);assert.notEqual(cue(x)?.reason,'followUp');
 dial(x,a,true);assert.equal(person(x).promises[0].status,'kept');endCall(x);
 recover(x);
});

test('An unrelated chat does not repeatedly inject a dormant promise. A relevant question brings it back',()=>{
 const x=world({count:1,guests:[]});
 const deferred=addPromise(x,a,{text:'I’ll tell you the truth about the silver bell when I’m ready.',by:'npc'});
 assert.equal(deferred.revisit,undefined);
 for(let i=0;i<20;i++)addPromise(x,a,{text:'Deliver package '+i+' to the studio.',by:'player'});
 advance(x,1440,false);
 assert.equal(info(sms(x,'Morning! How was your dinner?',a,true)).unfinishedBusiness,undefined);
 const result=info(sms(x,'Do you remember the silver bell?',a,true));
 assert.equal(result.unfinishedBusiness.length,1);assert.match(result.unfinishedBusiness[0].words,/silver bell/);
 assert.equal(result.unfinishedBusiness[0].saidBy,'you');
 const many=info(sms(x,'What promises did I make?',a,true));
 assert.equal(many.unfinishedBusiness.length,4);assert.ok(many.unfinishedBusiness.every(m=>m.saidBy==='player'));
});
test('Promises for the same day do not nudge a stranger or invent a second phone request after contact is declined',()=>{
 const s=world({time:'12:00',guests:[],line:'I’ll call you in ten minutes.',count:1});
 addPromise(s,a,{by:'npc',kind:'call',text:'I’ll call you in twenty minutes.'});
 until(s,730);assert.equal(cue(s)?.reason,'followUp');passContact(s);
 until(s,740);assert.equal(cue(s),undefined);assert.equal(s.phone.active,undefined);
 assert.equal(thread(s,a).length,1);
});

test('When someone walks in, an ordinary one-to-one conversation stays out of public history, pins, archives and model search',()=>{
 const alone=world({guests:[a]});
 assert.deepEqual(present(alone),[a]);
 const r=say(alone,'My favorite color is midnight821.',a,true);
 const s=model(r,'“I’ll introduce you to my sister Camellia439 someday.”');
 const p=person(s);
 for(const m of p.memories.filter(m=>/midnight821|Camellia439/.test(m.text))){
   assert.ok(m.oneToOne);
   togglePin(p,m,s.config.cast[a]);
 }
 assert.equal(p.pins.length,2);
 const ask=(s,group)=>{
   const turn=say(s,'What did you promise? What was my favorite color?',a,true);
   const request=turn.requests[0];
   const context=memoryContext(turn.s,request,info(turn),true);
   const actual=JSON.stringify(context);
   if(group){
      assert.ok(context.body.othersListening);
      assert.doesNotMatch(actual,/midnight821|Camellia439/);
      assert.doesNotMatch(JSON.stringify(localDialogue(context.body,'')),/midnight821|Camellia439/);
   }else{
      assert.match(actual,/midnight821/);
      assert.match(actual,/Camellia439/);
      assert.equal(context.body.kind,'speech');
   }
 };
 ask(s,false);
 s.scene.guests.push(b);
 assert.ok(present(s).includes(b));
 ask(recover(s),true);
 for(let i=0;i<115;i++)memory(s,a,'Today, page '+i);
 assert.ok(p.older.some(m=>m.oneToOne));
 ask(recover(s),true);
 s.scene.guests.pop();
 ask(recover(s),false);
});


test('An accepted callback or message resolves exactly the entry behind that invitation, including in built-in mode',()=>{
 for(const kind of ['call','text'])for(const ai of [true,false]){
    const s=world({time:'12:00',guests:[],count:1,line:'I’ll '+kind+' you about the semester.'});
    const due=addPromise(s,a,{kind,by:'npc',text:'I’ll '+kind+' you in ten minutes.'});
    until(s,730);
    assert.equal(cue(s).promise,due.key);
    const result=open(s,ai);
    if(ai){
      assert.equal(result.requests[0].contactPromise,due.key);
      assert.match(info(result).reasonToSpeak,/ten minutes/);
      model(result,'The train is late again. Are you still nearby?');
    }
    assert.deepEqual(person(result.s).promises.map(a=>a.status),['open','kept']);
    recover(result.s);
 }
});
