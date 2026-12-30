import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson,activate} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {activity,advance,present,moveRoom,observe,clock,memory} from '../dist/world.js';
import {areas,areaKey,roomTitle,actorRoom} from '../dist/rooms.js';
import {restoreTextPlans,book,planContext} from '../dist/plans.js';
import {planTime} from '../dist/plan-language.js';
import {dial,endCall} from '../dist/phone.js';
import {decide} from '../dist/journey.js';
import {readSave} from '../dist/store.js';
import {play,suggestions,interpret,addressedDraft} from '../dist/engine.js';
import {respond,replaceLine} from '../dist/provider.js';
import {chatMessages,checkReply} from '../dist/conversation.js';

const k='guest0',b='guest1',u='guest2';
function scene({line,time='11:00',place='home',guests=[],encounters='off',count=2,closed=false}={}){
 const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',household:'I live alone',people:'Nobody yet'}));
 cfg.player.name='Ren Hayashi';cfg.encounters=encounters;cfg.dice='story';
 for(let i=0;i<count;i++)cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:['modern','arcane'].includes(cfg.preset),name:['Kaede Ito','Jin Tomo','Akira Hayashi'][i],role:i?'Artist':'Classmate',base:i?'market':'work',goal:'social',style:i?'Direct':'Wry',dere:i?'Kuudere':'Tsundere',relation:'friend',personality:'A ceramicist with a quick sense of humor',history:'The pottery club.'};
 return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place,time,guests,closed,...(line?{contactMode:'text',contactId:k,contactLine:line}:{})});
}
const recover=s=>readSave(JSON.stringify(s));
const npc=s=>s.people[k];
const sms=(s,text,model=false,id=k)=>play(s,{sms:{id,text}},Math.random,model);
const speak=(s,text,model=false,target=null)=>play(s,{text,target},Math.random,model);
const act=(s,text)=>play(s,{text,mode:'do'}).s;
const body=r=>JSON.parse(r.prompt[1].content);
const sentScene=messages=>JSON.parse(messages[0].content.split('\n<scene>\n')[1].split('\n</scene>')[0]);
const invitation='Would you meet me at the garden at 3?';
const until=(s,t,visible=true)=>advance(s,t-s.time,visible);
const plan=s=>npc(s).arrangements?.[0];
const scripted=(r,line)=>{replaceLine(r.s,r.requests[0],line,{backend:'openrouter',model:'test/dialogue'});return r.s;};

test('A garden invitation by text survives the 3 PM routine switch, and the caller still knows about it at 3:18',()=>{
 let s=scene({line:invitation});
 assert.equal(npc(s).proposal.time,900);assert.equal(plan(s),undefined);
 s=recover(sms(s,"Yes. See you there!").s);
 assert.equal(plan(s).status,'confirmed');assert.equal(plan(s).place,'park');assert.equal(plan(s).from,'npc');
 until(s,plan(s).depart);assert.match(activity(k,s.time,s)[2],/way to/);
 until(s,918);assert.equal(activity(k,918,s)[1],'park');
 assert.equal(present(s).includes(k),false);
 const before=s.log.length;assert.ok(dial(s,k,true));assert.equal(s.log.length,before+1);assert.equal(s.log.at(-1).who,'event');
 const line="I can't find you in the garden. It's 318 already. Where are you? You're 18 minutes late.";
 const r=speak(s,line,true),ctx=body(r.requests[0]);
 assert.match(ctx.place,/Garden/);assert.equal(ctx.room,'Main gate');
 assert.equal(ctx.event,line);assert.ok(ctx.conversation.some(x=>x.content===invitation));assert.equal(ctx.suggestedReply,undefined);
 assert.equal(ctx.plansWithPlayer.agreements[0].status,'Waiting');assert.equal(ctx.plansWithPlayer.agreements[0].initiatedBy,'you');
 assert.equal(ctx.plansWithPlayer.agreements[0].via,'text');
 assert.equal(r.requests[0].row.text,'');assert.equal(r.requests[0].row.delivery,'pending');
 assert.doesNotMatch(JSON.stringify(npc(r.s)),/What’s up|chatting with friends/i);
 assert.match(speak(s,line).requests[0].row.text,/Garden.*3:00 PM/);
 const after=scripted(r,'I’m by the main gate, just under the clock. I came at three.');
 assert.ok(endCall(after));assert.equal(plan(after).status,'confirmed');
 const contact=sms(after,'Will you be there?',true,b);
 assert.equal(body(contact.requests[0]).plansWithPlayer,undefined);
 assert.doesNotMatch(JSON.stringify(contact.requests[0].prompt),/I came at three|18 minutes late/);
});
test('A character accepts, declines, or counters in their actual reply. Regenerate does not duplicate or retain a replaced promise',()=>{
 const prior=scene(),msg='Can we meet in the library tomorrow at 3:15 PM?';
 const first=sms(prior,msg,true),r=first.requests[0],s=first.s;
 assert.equal(plan(s),undefined);assert.equal(s.phone.book.length,1);
 assert.equal(body(r).plansWithPlayer.tentative.proposedBy,'player');
 scripted(first,'Sounds good. I’ll see you there.');
 assert.equal(plan(s).room,'library');assert.equal(plan(s).time,1440+915);
 const time=s.time;
 scripted(first,'Sorry, I can’t do that time.');
 assert.equal(plan(s),undefined);assert.equal(npc(s).proposal,undefined);assert.equal(s.phone.book.length,2);
 scripted(first,'How about 4:30 PM instead?');
 assert.equal(plan(s),undefined);assert.equal(npc(s).proposal.time,1440+990);assert.equal(npc(s).proposal.room,'library');
 assert.equal(s.time,time);assert.equal(s.phone.book.length,2);
 assert.doesNotMatch(JSON.stringify(npc(s)),/Sounds good|can’t do that time/);
 const accepted=sms(recover(s),'Sure!').s;
 assert.equal(plan(accepted).time,1440+990);assert.equal(npc(accepted).arrangements.length,1);
 assert.equal(plan(prior),undefined);
});
test('Agree over multiple channels, change a time and cancel. Asking where or quoting a past meeting is not a new booking',()=>{
 let s=sms(scene(),'How about lunch tomorrow?').s;
 s=sms(s,'At 3').s;
 assert.equal(plan(s),undefined);assert.ok(dial(s,k));
 s=speak(s,'The college library.').s;
 assert.equal(plan(s).time,2340);assert.equal(plan(s).room,'library');
 s=speak(s,'What time are we meeting again?').s;
 assert.match(s.log.at(-1).text,/3:00 PM/);
 s=speak(s,'Can we move it to 4 instead?').s;
 assert.equal(plan(s).time,2400);assert.equal(npc(s).arrangements.length,1);
 s=speak(s,'I can’t make it.').s;
 assert.equal(plan(s).status,'cancelled');assert.ok(endCall(s));until(s,2400);
 assert.notEqual(activity(k,s.time,s)[1],'work');
 const fresh=sms(scene(),'You said last week we would meet at the park at 4. Are you at the café?').s;
 assert.equal(plan(fresh),undefined);assert.equal(npc(fresh).proposal,undefined);
});
test('When entering early, a scheduled person reaches the right room on the minute. Waiting elsewhere does not count as meeting',()=>{
 let s=sms(scene(),'Can we study together at the library at 3:07 pm?').s;
 assert.equal(plan(s).room,'library');assert.equal(plan(s).place,'work');
 s=act(s,'Go to the college');s=act(s,'I head to the library');
 assert.equal(areaKey(s),'library');
 const branch=recover(s);assert.ok(moveRoom(branch,{room:'gym'}));
 until(s,907);assert.ok(present(s).includes(k));assert.equal(plan(s).status,'kept');assert.equal(plan(s).metAt,907);
 until(branch,925);assert.ok(!present(branch).includes(k));assert.equal(plan(branch).status,'confirmed');
 assert.doesNotMatch(JSON.stringify(branch.log.slice(-1)),/Kaede/);
 const late=recover(branch);moveRoom(late,{room:'library'});assert.equal(plan(late).status,'kept');assert.equal(plan(late).metAt,927);
 until(branch,967);assert.equal(plan(branch).status,'missed');assert.ok(npc(branch).important.at(-1).text.includes('missed'));
 assert.equal(plan(recover(branch)).status,'missed');assert.equal(plan(recover(s)).status,'kept');
});
test('Older phone history is recovered once, only between the two people who made the appointment',()=>{
 const s=scene({time:'15:18'});delete s.calendarVersion;
 s.phone={serial:5,book:[{key:1,id:k,who:k,time:655,text:invitation,tag:'text'},{key:2,id:b,who:b,time:656,text:'Maybe lunch at the café at noon?',tag:'text'},
 {key:3,id:k,who:'you',time:657,text:'Sure, see you then.',tag:'text'},
 {key:4,id:k,who:k,time:657,text:'Great!',tag:'text'},{key:5,id:b,who:'you',time:658,text:'No, sorry.',tag:'text'}]};
 const old=recover(s);assert.equal(restoreTextPlans(old),1);
 assert.equal(plan(old).time,900);assert.ok(plan(old).restored);assert.equal(activity(k,918,old)[1],'park');
 assert.equal(old.people[b].arrangements,undefined);assert.equal(restoreTextPlans(old),0);
 assert.equal(npc(recover(old)).arrangements.length,1);
});
test('A future in-person meeting does not prompt immediate travel, a thought or a shown message never books someone else',()=>{
 const s=scene({guests:[k,b]});
 const r=speak(s,"Let's meet at the garden at three.");
 assert.equal(r.s.invite,undefined);assert.equal(plan(r.s).time,900);
 const thought=speak(s,'(I should meet at the garden at three.)').s;
 assert.equal(plan(thought),undefined);
 const shown=scene({line:invitation,guests:[b]});
 const result=play(shown,{show:{id:b,key:1}});
 assert.equal(result.s.people[b].proposal,undefined);assert.equal(result.s.people[b].arrangements,undefined);
 assert.equal(result.s.invite,undefined);
});
test('Time expressions resolve in world time, avoiding room numbers and incidental counts',()=>{
 for(const [text,now,expected] of [['tomorrow at three',800,2340],['at 3 pm',600,900],['at 15:18',800,918],['in half an hour',590,620],['by noon',400,720],['at midnight',700,1440],['at 7:30 tomorrow morning',800,1890],['in 15 minutes',710,725],['Room 302',600,undefined],['I have 3 tickets',600,undefined]])assert.equal(planTime(text,now),expected,text);
});

test('Goodbye clears focus, ends the exchange and protects nearby strangers from the next address. Thoughts and calls do not move bystanders',()=>{
 let s=scene({place:'work',guests:[k,b]});
 assert.equal(areaKey(s),'main');
 s=speak(s,'(Maybe I should say goodbye.)').s;
 assert.deepEqual(present(s),[k,b]);
 s=speak(s,'I don’t want to say goodbye.').s;
 assert.ok(present(s).includes(k));
 s=speak(s,'Goodbye, Kaede!').s;
 assert.deepEqual(present(s),[b]);assert.equal(s.last,null);
 const after=speak(recover(s),'Kaede, are you still here?');
 assert.equal(after.requests.length,0);assert.doesNotMatch(JSON.stringify(after.s.people[b]),/still here/);
 assert.equal(speak(s,'Wait, one more thing.').requests.length,0);
 assert.equal(speak(s,'Jin, how are you?').requests[0].id,b);
 const onPhone=scene({guests:[k,b]});
 assert.ok(dial(onPhone,k));const remote=speak(onPhone,'Bye, Kaede.').s;
 assert.deepEqual(present(remote),[k,b]);assert.ok(endCall(remote));
 const byText=sms(remote,'Goodnight!').s;assert.deepEqual(present(byText),[k,b]);
});
test('Separate college rooms control audiences, distant addresses and background events. A custom club room survives restoring',()=>{
 let s=scene({place:'work',guests:[k,b,u],count:3,time:'12:22'});
 assert.ok(areas(s).length>=9);assert.ok(areas(s).some(([key])=>key==='lecture'));
 const result=speak(s,'Bye, Kaede! *I walk to the library*',true);
 s=result.s;assert.equal(result.requests[0].id,k);assert.equal(body(result.requests[0]).room,'Campus entrance');
 assert.equal(areaKey(s),'library');assert.deepEqual(present(s),[]);assert.equal(s.last,null);
 assert.deepEqual(result.requests[0].witnesses,[k,b,u]);assert.ok(!s.invite);
 scripted(result,'“I have a class soon anyway. See you!”');
 assert.equal(npc(s).visit,undefined);assert.equal(actorRoom(s,b,s.time,s.place),'main');
 s=speak(s,'Jin, this is secret-peony.').s;
 assert.ok(!JSON.stringify(s.people[b]).includes('secret-peony'));
 until(s,750);assert.ok(s.people[b].life.encounters.length);assert.ok(!s.log.some(m=>m.ambient));
 let moved=act(s,'I go to Room 302');assert.match(roomTitle(moved),/Room 302/);
 moved=act(moved,'Go to the lecture hall');assert.equal(areaKey(moved),'lecture');
 moved=act(recover(moved),'Go to room 302');assert.equal(areas(moved,'work').filter(([,name])=>name==='Room 302').length,1);assert.equal(roomTitle(moved),'Room 302');
 moved=act(moved,'Go to the park');assert.equal(moved.place,'park');assert.equal(areaKey(moved),'main');
 assert.equal(present(moved).includes(k),false);assert.equal(present(moved).includes(b),false);
});
test('A room invitation offers a choice. Only the companion walks with you and stays through the conversation',()=>{
 const s=scene({place:'work',guests:[k,b]});
 const r=speak(s,'Kaede, shall we go to the library together?').s;
 assert.equal(r.invite.site.room,'library');assert.equal(areaKey(r),'main');
 const declined=recover(r);assert.ok(decide(declined,false));assert.equal(areaKey(declined),'main');
 const go=recover(r);assert.ok(decide(go,true));assert.equal(areaKey(go),'library');assert.deepEqual(present(go),[k]);
 const privateRoom=speak(go,'Did you bring the violet book?',true);
 assert.equal(body(privateRoom.requests[0]).room,'Library');
 scripted(privateRoom,'“I left it on the bus.”');assert.doesNotMatch(JSON.stringify(privateRoom.s.people[b]),/violet book|left it on the bus/);
 const left=act(privateRoom.s,'I walk to the cafeteria');assert.equal(areaKey(left),'cafe');assert.ok(!present(left).includes(k));
 const returned=act(left,'I head back to the library');assert.ok(present(returned).includes(k));
});
test('An unplanned visit or looking around is usually quiet, including during a meeting. Seeking a specific person still works',()=>{
 let s=scene({count:0,encounters:'natural',time:'08:00'});
 for(const command of ['Look around','Go to the café','Look around','Go to the park','Look around','Go to campus']){
   s=act(s,command);if(s.place!=='work')assert.deepEqual(Object.keys(s.people),[]);
 }
 assert.equal(s.config.cast.guest0.role,'Classmate');
 const arrival=s.log.find(x=>x.who==='narrator'&&x.text.includes('Classmate')).text;
 assert.match(arrival,/Komorebi University/);
 if(s.config.cast.guest0.residentId!=null){
    assert.match(arrival,/You cross paths at Campus entrance/);
    assert.ok(arrival.includes(s.config.cast.guest0.detail));
 }else assert.match(arrival,/timetable/);
 s=speak(s,'Goodbye.').s;
 for(const command of ['Go to the café','Go to the market','Go to the station','Go to the park','Look around','Return to the university','Look around']){
   s=act(s,command);assert.equal(Object.keys(s.people).length,1,command);
 }
 s=act(s,'I walk to the library');s=act(s,'Meet someone new');
 assert.equal(Object.keys(s.people).length,2);assert.ok(present(s).includes(b));
 const meeting=scene({place:'home',encounters:'natural',count:1});
 book(meeting,k,{title:'Lunch',time:meeting.time+20,place:'work',room:'library'});
 assert.equal(Object.keys(act(meeting,'Go to college').people).length,1);
});
test('A personal plan blocks ambient booking, survives a continuation and cannot be duplicated into the same hour',()=>{
 let s=scene({guests:[k,b],time:'08:25'});
 const a=book(s,k,{title:'Tea',time:1125,place:'tavern',room:'booth'});
 assert.ok(a.a);assert.ok(book(s,k,{title:'Dinner',time:1140,place:'home'}).error);
 s.people[k].life.contacts[b]=90;s.people[b].life.contacts[k]=90;until(s,510);
 assert.equal(npc(s).life.meeting,undefined);
 const fresh=buildScene(s.config,{...sceneDefaults(s.config,true),place:'park'},s);
 assert.equal(plan(fresh).title,'Tea');assert.notEqual(plan(fresh),plan(s));
 until(fresh,1125);assert.equal(activity(k,1125,fresh)[1],'tavern');
 assert.equal(actorRoom(fresh,k,1125,'tavern'),'booth');
 const bad=structuredClone(fresh);plan(bad).room='library';assert.throws(()=>recover(bad));
 const badArea=structuredClone(fresh);badArea.room='gym';assert.throws(()=>recover(badArea));
});
test('Chat roles carry the actual last answer with no draft or thoughts. Provider metadata survives. An echo or repeated line is rejected before saving',async()=>{
 let s=scene({guests:[k,b]});const requests=[],replies=[
    'Kaede Ito: “It’s eleven. The pottery studio should be open.”',
    '“My sister taught me to throw clay when I was eight.”',
    '“My sister taught me to throw clay when I was eight.”',
    '“And what happened to your sister?”'];
 const oldFetch=global.fetch;
 global.fetch=async(url,{body,headers})=>{
   assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');assert.ok(headers.Authorization);
   const payload=JSON.parse(body); requests.push(payload);
   return {ok:true,json:async()=>({choices:[{message:{content:replies.shift()}}],id:'gen-105-abc',model:'actual/dialogue',usage:{total_tokens:990}})};
 };
 const run=async text=>{
   const result=speak(s,text,true,k),r=result.requests[0];s=result.s;
   r.backend='cloud';r.model='test/dialogue';
   assert.equal(r.row.text,'');assert.equal(r.row.delivery,'pending');
   await respond({type:'cloud',key:'fake-unit-string',model:'test/dialogue'},s,r,new AbortController().signal);
   return r;
 };
 try{
   const first=await run('What time is it? (caraway122)');
   assert.equal(first.row.source.backend,'openrouter');assert.equal(first.row.source.id,'gen-105-abc');assert.equal(first.row.source.tokens,990);
   assert.equal(first.row.source.model,'actual/dialogue');assert.equal(first.row.delivery,undefined);
   assert.doesNotMatch(JSON.stringify(s.people),/I lose track myself|caraway122|fake-unit-string/);
   const second=await run('Who taught you?');assert.equal(requests.length,2);
   assert.deepEqual(requests[1].messages.map(x=>x.role),['system','user','assistant','user']);
   assert.match(requests[1].messages[2].content,/pottery studio/);
   const payload=sentScene(requests[1].messages);
   assert.equal(payload.characterCard.style,'Wry');assert.equal(payload.characterCard.archetype,'Tsundere');assert.equal(requests[1].messages.at(-1).content,'Who taught you?');assert.ok(!('event' in payload));
   assert.doesNotMatch(JSON.stringify(requests[1]),/suggestedReply|caraway122|I lose track myself|fake-unit-string/);
   assert.match(second.row.text,/sister/);
   assert.equal(second.row.source.lines,body(second).conversation.length);assert.ok(second.row.source.lines>=2);assert.equal(second.row.source.agreements,0);
   await assert.rejects(()=>run('How long did it take?'),/repeated/);
   assert.equal(npc(s).memories.filter(m=>m.text.includes('when I was eight')).length,1);
   await assert.rejects(()=>run('And what happened to your sister?'),/echoed/);
   assert.equal(requests.length,4);
 }finally{global.fetch=oldFetch;}
});
test('Private channels retain context about their own past, without showing text as room speech or transmitting thoughts',()=>{
 const first=sms(scene({line:invitation}),"Sure, I'll be there.").s;
 const more=sms(first,'Bring your violet notebook, too.').s;dial(more,k,true);
 const a=speak(more,'Have you left yet? (listen for the wind)',true);
 const next=scripted(a,'I’m packing up. I’ll be out the door in a minute.');
 const call=speak(next,'Do we have everything?',true),messages=chatMessages(call.requests[0].prompt);
 assert.deepEqual(messages.map(x=>x.role),['system','user','assistant','user']);
 assert.doesNotMatch(messages[1].content,/notebook|listen for the wind/);
 assert.doesNotMatch(JSON.stringify(messages),/listen for the wind/);
 assert.ok(sentScene(messages).relatedHistory.some(m=>m.channel==='text'&&m.content.includes('violet notebook')));
 assert.throws(()=>checkReply('“Where are you?”',{event:'Where are you?'}),/echoed/);
 assert.doesNotThrow(()=>checkReply('Yes.',{event:'Can we go?'}));
});

import {perform} from '../dist/performance.js';
import {renameVoice} from '../dist/memory.js';
import {writeCharacter,readCharacter} from '../dist/card-file.js';
test('A single model turn can be a gesture, speech, or either in any order, with no extra generated narration job',async()=>{
 const s=scene({guests:[k,b]});
 const samples=[
   ['*Kaede tugs at her sleeve.*',['action']],
   ['Kaede: “Blue, definitely.”',['speech']],
   ['There’s still time. *She hands over a pencil.*',['speech','action']],
   ['*Kaede tilts her head.* “Try that again.”',['action','speech']],
   ['“Not that one.” *Her fingers hover over the blue mug.* “This one.”',['speech','action','speech']],
   ['Kaede: You kept it?\nNarrator: She turns the cup in her hands.\nKaede Ito: “I thought I broke this one.”',['speech','action','speech']],
   ['She slides the box closer. "Open it." Her hand lingers on the ribbon.',['action','speech','action']],
   ['**Kaede Ito:** *nods*',['action']],
   ['{"beats":[{"kind":"action","text":"She takes the cup."},{"kind":"speech","text":"Thanks."}]}',['action','speech']]
 ];
 for(const [text,expected] of samples){
    const result=perform(text,s,k);
    assert.deepEqual(result.beats.map(b=>b.kind),expected,text);
 }
 const raw='Kaede: “Wait.” *She glances at the handle.* “I can fix this.”';
 let calls=0;const old=global.EmberNative;
 global.EmberNative={startReply:()=>{calls++;return '';},readReply:()=>JSON.stringify({text:raw})};
 try{
    const result=speak(s,'*I hold up the broken cup.*',true,k);
    assert.equal(result.requests.length,1);
    const r=result.requests[0];r.backend='local';
    await respond({type:'local'},result.s,r,new AbortController().signal,'beat');
    const saved=recover(result.s);
    assert.equal(saved.log.at(-1).beats.length,3);assert.equal(saved.time,s.time+1);assert.equal(calls,1);
    assert.equal(saved.people[b].memories.filter(m=>m.text.includes('can fix this')).length,1);
    global.EmberNative.readReply=()=>JSON.stringify({text:'*She shakes her head once.*'});
    await respond({type:'local'},result.s,r,new AbortController().signal,'other');
    const second=recover(result.s);
    assert.deepEqual(second.log.at(-1).beats,[{kind:'action',text:'She shakes her head once.'}]);
    assert.doesNotMatch(JSON.stringify(second.people),/can fix this|glances at the handle/);
    assert.equal(second.turn,saved.turn);assert.equal(calls,2);
 }finally{global.EmberNative=old;}
});
test('The narrator does not grant items, use thoughts or speak on behalf of another actor. A phone has no visual actions',()=>{
 const s=scene({guests:[k,b]});
 const input='<think>scratch</think>*She secretly wonders if you like her.* “All set.” *You nod in agreement.* (hidden reaction) *Jin Tomo waves.* *You receive 400 gold.* *She glances up.*\nJin: See you.\nNarrator: Everyone leaves.';
 const result=perform(input,s,k);
 assert.deepEqual(result.beats.map(p=>p.text),['All set.','She glances up.']);
 assert.equal(perform('“I’m here.” *She smiles.* “Go on.”',s,k,true).text,'I’m here. Go on.');
 assert.throws(()=>perform('*She raises her hand.*',s,k,true),/spoken/);
 assert.throws(()=>perform('Narrator: The ceiling falls in!\nPlayer: I faint.',s,k),/character reply/);
});
test('Channel-specific mannerisms follow their card, keep the character’s identity after a rename and do not leak between channels',()=>{
 const s=scene({guests:[k,b]});
 const c=s.config.cast[k];Object.assign(c,{mannerisms:'Turns a silver ring',textStyle:'tiny lowercase bursts',callStyle:'warm contralto, spaced pauses'});
 const cc=readCharacter(writeCharacter(c));assert.equal(cc.textStyle,c.textStyle);assert.equal(cc.callStyle,c.callStyle);assert.equal(cc.mannerisms,c.mannerisms);
 const room=speak(s,'Do you still make those cups?',true,k);
 assert.match(body(room.requests[0]).voice,/silver ring/);
 const next=scripted(room,'“On my days off, yes.”');
 const who=next.config.cast[k];renameVoice(next,k,who.name,'Kae Mori');who.name='Kae Mori';activate(next.config);
 const r=speak(next,'And on Sundays?',true,k);
 assert.ok(body(r.requests[0]).conversation.some(x=>x.role==='assistant'&&x.content.includes('days off')));
 const txt=body(sms(next,'Are you free tonight?',true).requests[0]);
 assert.match(txt.voice,/tiny lowercase bursts/);assert.doesNotMatch(txt.voice,/silver ring|contralto/);
 dial(next,k,true);
 const call=body(speak(next,'Can we talk?',true).requests[0]);
 assert.match(call.voice,/warm contralto/);assert.doesNotMatch(call.voice,/silver ring|tiny lowercase/);
});
test('Built-in answers use actual activities and human questions without turning ordinary words into romance',()=>{
 const s=scene({guests:[k,b],place:'work'});
 const r=speak(s,'No thanks, I already had some coffee.',false,k);
 assert.ok(!npc(r.s).rejected);
 const day=speak(r.s,'What time do you get off work?',false,k);
 assert.doesNotMatch(day.requests[0].row.text,/lose track|11:01 AM/);
 const years=sms(s,'How old are you?');assert.ok(years.requests[0].row.text.includes(String(s.config.cast[k].age)));
 const voice=speak(s,'I love pottery.',false,k);
 assert.doesNotMatch(voice.requests[0].row.text,/I’m glad we can be friends|confess|keep it that way/);
 assert.equal(npc(voice.s).affection,npc(s).affection);
});
test('No stock greetings or ambient replies are presented as model dialogue while exploring',()=>{
 const s=scene({count:0,encounters:'natural'});
 const turn=speak(s,'*I go to campus*',true);
 assert.equal(turn.requests.length,0);assert.equal(Object.keys(turn.s.people).length,1);
 assert.ok(!turn.s.log.some(r=>r.who===k));
 const newOne=speak(turn.s,'*Meet someone new*',true);
 assert.equal(newOne.requests.length,1);assert.equal(newOne.requests[0].id,b);
 assert.equal(newOne.requests[0].row.delivery,'pending');
 assert.equal(newOne.s.log.filter(row=>row.who===b).length,1);
});

test('A shortened confirmation at the gate keeps the garden and its time. Transit gates are not substituted for it',()=>{
 const line='Want to meet by the garden gate at three? I finished firing the cup.';
 for(const answer of ['Yes, see you at the gate at 3.','Sure, see you at the gate.','Okay, the garden gate at three it is.']){
   const r=sms(scene({line}),answer,true);
   const s=recover(scripted(r,'I’ll bring your cup. See you then.'));
   assert.equal(plan(s)?.from,'npc',answer);
   assert.equal(plan(s).place,'park');assert.equal(plan(s).time,900);
   until(s,918);assert.equal(activity(k,918,s)[1],'park');
   assert.equal(npc(s).proposal,undefined);
 }
 assert.equal(planTime('Gate 3',660,true),undefined);
 assert.equal(planTime('Meet at gate at 3.',660),900);
 const r=sms(scene({line}),'How about the station gate at 4 instead?',true);
 assert.equal(npc(r.s).proposal.place,'docks');
 assert.equal(npc(r.s).proposal.time,960);
});

test('Let a character lead without a fake player message, a repeated sample greeting or an automatic request',()=>{
 const first=scene({guests:[k,b]}),sample='I have said this before.';
 first.config.cast[k].sample=sample;
 const s=buildScene(first.config,first.scene,null,true);
 assert.equal(s.log.some(r=>r.who===k),false);
 assert.doesNotMatch(JSON.stringify(npc(s)),/I have said this before/);
 const lead=play(s,{lead:{id:k}},Math.random,true),r=lead.requests[0];
 assert.equal(lead.requests.length,1);assert.equal(lead.s.time,s.time+1);
 assert.equal(body(r).characterCard.exampleLine,sample);
 assert.equal(body(r).initiative,true);assert.equal(body(r).event,'');
 assert.match(r.prompt[0].content,/take the initiative/);
 assert.equal(lead.s.log.some(m=>m.who==='you'),false);
 assert.doesNotMatch(JSON.stringify(npc(lead.s)),/Traveler (?:said|acted)/);
 scripted(lead,'The kiln is cool enough to open.');
 assert.ok(lead.s.people[b].memories.some(m=>m.text.includes('kiln')));
 const other=play(lead.s,{lead:{id:b}},Math.random,true);
 assert.match(other.requests[0].prompt[1].content,/kiln/);
 assert.throws(()=>play(s,{lead:{id:k}}));
 const elsewhere=scene();
 assert.throws(()=>play(elsewhere,{lead:{id:k}},Math.random,true));
 const text=play(elsewhere,{lead:{channel:'text',id:k}},Math.random,true);
 assert.equal(text.s.phone?.book?.length||0,0);
 const answer=scripted(text,'Want to meet at the garden at three?');
 assert.equal(answer.phone.book.length,1);assert.equal(answer.phone.book[0].who,k);
 assert.equal(!!answer.phone.book[0].unread,true);
 assert.doesNotMatch(JSON.stringify(answer.people[b]),/Want to meet/);
 assert.equal(npc(answer).proposal.time,900);
 dial(answer,k,true);
 assert.throws(()=>play(answer,{lead:{channel:'call',id:b}},Math.random,true));
 const call=play(answer,{lead:{channel:'call',id:k}},Math.random,true);
 assert.equal(body(call.requests[0]).kind,'call');
 assert.equal(body(call.requests[0]).visiblePlayer,undefined);
 assert.ok(body(call.requests[0]).conversation.some(m=>m.content.includes('garden')));
});
import {localDialogue} from '../dist/local-dialogue.js';
test('Long on-device histories reserve space for personality, last exchange, agreements and current question',()=>{
 const p=body(sms(scene({line:invitation}),'Sure!',true).requests[0]);
 const original=structuredClone(p);
 p.characterCard.appearance='magenta '.repeat(800);
 p.lastingMemories=p.pinnedMemories=Array(20).fill('opal '.repeat(120));
 p.conversation=Array.from({length:18},(_,i)=>({role:i%2?'assistant':'user',content:'part '+i+' '+('filler '.repeat(110)),channel:'text',time:i}));
 p.event='Where are you?';
 const {system,body:q}=localDialogue(p,'Keep scenes non-explicit.');
 assert.ok(JSON.stringify(q).length<7200);
 assert.match(system,/Kaede/);assert.match(q.character,/ceramicist/);
 assert.match(q.agreements[0],/Garden.*3:00 PM/);
 assert.ok(q.conversation.at(-1).content.includes('part 17'));
 assert.equal(q.event,p.event);
 assert.equal(p.voice,original.voice);
});

test('A speaker carries a thought across a change of channel. A quiet question remains separate from a simultaneous text',()=>{
 const a=speak(scene({guests:[k]}),'The third cup has a blue handle.',true,k);
 const s=scripted(a,'“I put that one on the top shelf.”');
 const smsResult=sms(s,'Will you bring that one?',true);
 assert.ok(body(smsResult.requests[0]).conversation.some(x=>x.channel==='room'&&x.content.includes('top shelf')));
 const answer=scripted(smsResult,'I’ll bring it in a plum-colored bag.');
 const follow=speak(answer,'Did you find it?',true,k);
 assert.ok(body(follow.requests[0]).conversation.some(x=>x.channel==='text'&&x.content.includes('plum-colored')));
 const delayed=recover(answer);until(delayed,delayed.time+60);
 const later=sms(delayed,'What did we decide?',true);
 assert.ok(body(later.requests[0]).conversation.some(x=>x.channel==='text'&&x.earlier));
 assert.equal(chatMessages(later.requests[0].prompt).length,2);
 const paired=play(s,{text:'*I lift a gold necklace.* Look at this!',target:k,sms:{id:k,text:'Where did you put it?'}},Math.random,true);
 assert.ok(!body(paired.requests[1]).conversation.some(x=>x.content.includes('gold necklace')));
 const other=sms(s,'Can you remember it?',true,b);
 assert.doesNotMatch(JSON.stringify(other.requests[0].prompt),/blue handle|top shelf|plum-colored/);
});
test('Ordinary remarks are not insults, names, crushes, commitments or automatic confessions',()=>{
 let s=scene({guests:[k]});
 const before=npc(s).affection;
 for(const sentence of ['I am such an idiot.','This stupid project took all day.','She called me ugly.','You are not stupid.',"I don't hate you.",'I feel like you missed something.','I love pottery.','I don’t want to kiss you.','Call me when you get home.','Can you help me remember my lines?','My boss said “I love you.”']){
    s=speak(s,sentence,true,k).s;assert.equal(npc(s).anger,0,sentence);
    assert.equal(npc(s).affection,before,sentence);assert.equal(!!npc(s).confessed,false,sentence);
 }
 assert.equal(npc(s).knownName,s.name);
 const insult=sms(s,'You are such an idiot!',true).s;
 assert.ok(npc(insult).anger>=15);
 const boundary=body(speak(insult,'Can we talk?',true,k).requests[0]);
 assert.match(boundary.voice,/upset/);assert.equal(boundary.outcome,undefined);
 dial(insult,k,true);
 const apologized=speak(insult,"I'm sorry for what I said.",true).s;
 assert.ok(npc(apologized).anger<15);endCall(apologized);
 npc(apologized).confessed=true;
 const yes=sms(apologized,'Yes, I have class today.',true).s;
 assert.ok(!npc(yes).dating);assert.ok(npc(yes).confessed);
 const no=sms(yes,'I like you as a friend.',true).s;
 assert.ok(npc(no).rejected);assert.ok(!npc(no).dating);assert.equal(npc(no).affection,0);
 assert.equal(body(speak(no,'Hey.',true,k).requests[0]).romance,'Platonic');
});
test('Text rhythm, emoji, speech quotes and a direct question survive rendering. Contradictions and rote replays do not',()=>{
 const s=scene({guests:[k]});
 for(const example of ['👍','🫶','oh hey\nthat’s my “good” cup 😅','I saved one (the blue one).','You wrote “wait”']){
    const {text}=perform(example,s,k,'text');
    assert.equal(text,example);assert.doesNotThrow(()=>checkReply(text,{kind:'text',event:'You there?'}));
 }
 assert.equal(perform('“Here.” I pause, then add, “By the gate.”',s,k,'call').text,'Here. By the gate.');
 assert.throws(()=>checkReply('“Where are you?”',{kind:'speech',event:'*I wave.* Where are you?'}),/echoed/);
 assert.throws(()=>checkReply('What about you?',{kind:'text',event:'I left.',conversation:[{role:'assistant',content:'What about you?'}]}),/repeated/);
 const garden=sms(scene({line:invitation}),'Yes!',true).s;
 until(garden,918);dial(garden,k,true);
 const r=speak(garden,'Where are you? You are late.',true);
 const facts=body(r.requests[0]);assert.equal(facts.currentMeeting.minutes,18);
 assert.match(facts.currentMeeting.fact,/Main gate.*on time.*3:00 PM/);
 for(const wrong of ['I’m still in traffic.','I’ll be there in a minute!','You know how traffic is. Could you pick me up?','Sorry, I’m running late.'])assert.throws(()=>checkReply(wrong,facts),/conflicts/);
 assert.doesNotThrow(()=>checkReply('I got here at three. Main gate, near the signs.',facts));
});

test('Only a direct acceptance settles an earlier invitation after changing the subject',()=>{
 for(const aside of ['Are you okay?', 'Who made the blue mug?', 'My shift ends at 4.', 'I’m sure you’ll do well.']){
   const a=sms(scene({line:invitation}),aside,true);
   const changed=recover(scripted(a,'Yes, I am. Are you?'));
   assert.ok(npc(changed).proposal?.paused,aside);
   assert.equal(plan(changed),undefined,aside);
   const yes=sms(changed,'Yeah!',true);
   assert.equal(plan(yes.s),undefined,aside);
   assert.equal(npc(yes.s).proposal?.time,900);
   const confirm=sms(yes.s,'About the garden, I’ll meet you there at three.',true).s;
   assert.equal(plan(confirm)?.place,'park',aside);
 }
 const r=sms(scene(),'Shall we meet by the garden gate at 3?',true);
 const q=scripted(r,'What color was that glaze?');
 assert.equal(npc(q).proposal.paused,true);
 assert.equal(plan(scripted(r,'Yes. At the garden gate.')).time,900);
});
test('Natural time phrases, time off work and later errands do not override a yes',()=>{
 for(const [phrase,when] of [['at half past three',930],['tomorrow at a quarter to four',2385],['at three thirty',930],['at a quarter after 4',975]]){
    assert.equal(planTime(phrase,660),when,phrase);
 }
 for(const answer of ['Sounds like a plan!', 'Let’s do that.', 'Three works for me. I get off work at 2.', 'Sure. I’ll be there. My class ends at two.', 'The garden at three it is!', 'That works!']){
    const s=sms(scene({line:invitation}),answer,true).s;
    assert.equal(plan(s)?.time,900,answer);
    assert.equal(plan(s)?.place,'park',answer);
    const cancelOrder=sms(s,'I have to cancel my order.',true).s;
    assert.equal(plan(cancelOrder).status,'confirmed');
 }
});
test('Unmarked stage directions and unspoken thoughts cannot stand in for phone dialogue',()=>{
 const s=scene({guests:[k]});
 const direction="I check my watch again, irritated. Ren said 3 o'clock sharp. I get here on time and now they're late? Typical.";
 assert.throws(()=>perform(direction,s,k,'call'),/No spoken/);
 for(const raw of [direction+'\n\n"Main gate."',direction+' “Main gate.”','Kaede glances at her watch.\n“Main gate.”','I think to myself that they must be lost. “Main gate.”']){
    assert.equal(perform(raw,s,k,'call').text,'Main gate.',raw);
 }
 assert.equal(perform("I'll check my watch when we get there.",s,k,'call').text,"I'll check my watch when we get there.");
 assert.equal(perform('She said the shop closes at four.',s,k,'call').text,'She said the shop closes at four.');
});
test('Ordinary actions do not create clues, wages, forced reactions or a second clock tick',()=>{
 const s=scene({guests:[k]});
 for(const line of ['*I pick up the chipped cup.* Did you make this?', '*I lean over to see your work.* How is that coming along?', '*I check my watch.* What time do you have?']){
    const a=speak(s,line,true,k);
    assert.equal(a.requests.length,1,line);assert.equal(a.s.coins,s.coins);
    assert.equal(a.s.time,s.time+1);
    assert.ok(!a.s.log.slice(s.log.length).some(r=>r.who==='narrator'||r.who==='roll'),line);
    assert.ok(!body(a.requests[0]).outcome);
 }
 const alone=scene(),r=speak(alone,'*I sit down.*',true);
 assert.equal(r.requests.length,0);assert.equal(r.s.log.length,alone.log.length+1);
 assert.equal(r.s.log.at(-1).who,'you');
});
test('When asked about today, send the speaker’s own schedule, with no other person’s private plans',()=>{
 const s=scene({time:'09:15'});
 book(s,b,{title:'Private gallery showing',place:'tavern',room:'main',time:970});
 const ask=sms(s,'What are you doing today after class?',true);
 const ctx=body(ask.requests[0]);
 assert.match(ctx.activity,/class|lectur|stud/i);
 assert.ok(ctx.yourDay?.laterToday?.length);
 assert.ok(ctx.yourDay.laterToday.some(a=>/lunch/i.test(a.activity)));
 assert.doesNotMatch(JSON.stringify(ctx),/Private gallery showing|Working as Classmate/);
 const packed=localDialogue(ctx,'Keep it short.');
 assert.match(packed.body.today,/lunch/i);
});


test('A map with only a nature trail cannot turn a garden invitation into a trip to the trail',()=>{
 const s=scene();
 s.config.locations.park='Shinjuku Nature Trail';
 const first=sms(s,invitation,true);
 assert.equal(npc(first.s).proposal.place,undefined);
 assert.equal(npc(first.s).proposal.unmapped,'Garden');
 const yes=scripted(first,'Sure, see you then!');
 assert.equal(plan(yes),undefined);
 assert.equal(npc(yes).proposal.unmapped,'Garden');
 const alt=sms(yes,"Let's meet at Shinjuku Nature Trail at 3 instead.",true);
 assert.equal(npc(alt.s).proposal.place,'park');
 assert.equal(plan(scripted(alt,'I’ll be there.')).place,'park');
});


test('A speaker change preserves unsent actions and protects private thoughts when whispering',()=>{
 for(const [text,mode] of [['still-private','think'],['a) still-private (b','think'],['/think half) still-private','say'],['I look up (still-private)','do'],['*I shrug.* (still-private) Why?','say']]){
   const draft=addressedDraft(text,mode,true);
   const parsed=interpret(draft+' Is this yours?');
   assert.match(parsed.thoughts.join(' '),/still-private/);
   assert.doesNotMatch(parsed.visible,/still-private/);
   assert.match(parsed.visible,/whisper.*Is this yours/);
   assert.equal(addressedDraft(draft,'say',true),draft);
 }
 const s=speak(scene({guests:[k]}),'Did we go over this already?',true).s;
 assert.doesNotMatch(JSON.stringify(suggestions(s)),/Get to know|Share a joke|Work for 1 hour/);
});
test('Model calls and texts keep reported feelings out of the simulated relationship',()=>{
 const s=scene();
 const initial=npc(s).affection;
 const r=sms(s,'She told me “I love you” in the recording.',true);
 assert.equal(npc(r.s).affection,initial);
 assert.equal(r.requests[0].row.text,'');
 assert.equal(body(r.requests[0]).outcome,undefined);
 const next=sms(s,'My name is Miyu.',true);
 assert.equal(npc(next.s).knownName,'Miyu');
 assert.equal(body(next.requests[0]).nameToldToYou,'Miyu');
});


test('Changing a meeting preserves who invited whom and which clock is current',()=>{
 let s=scripted(sms(scene({line:invitation}),'Yes, see you then.',true),'I’ll bring a book.');
 const changed=book(s,k,{time:930,place:'park',title:'Tea',channel:'manual'},s.time,plan(s));
 assert.equal(changed.kind,'rescheduled');
 s=recover(s);
 const record=planContext(s,k).agreements[0];
 assert.equal(record.initiatedBy,'you');assert.equal(record.via,'text');
 assert.equal(record.revisedVia,'journal');assert.match(record.originalTime,/3:00 PM/);
 assert.match(record.agreedFor,/3:30 PM/);
 until(s,939);dial(s,k,true);
 const c=body(speak(s,'Who came up with this plan?',true).requests[0]);
 assert.match(c.currentMeeting.agreed,/You suggested this meeting by text.*updated time is 3:30 PM/);
 assert.equal(c.currentMeeting.minutes,9);
});


test('When someone is waiting, an answer to a location question must help the caller find them',()=>{
 const s=scripted(sms(scene({line:invitation}),'Yes, see you at the gate.',true),'I’ll bring a copy.');
 until(s,918);
 const text=body(sms(s,'where r u?',true).requests[0]);
 assert.equal(localDialogue(text,'').body.meetingSpot,'Main gate');
 assert.throws(()=>checkReply('🤷',text),/directions/);
 dial(s,k,true);
 const c=body(speak(s,"Where are you? I can't see you, and you’re late.",true).requests[0]);
 assert.equal(localDialogue(c,'').body.meetingSpot,'Main gate');
 for(const reply of ['You’re late. Again.', '...','I’m doing something else.','I’m not at the main gate.',"I'm at "+s.config.locations.tavern+". Were we meeting at the garden?"]){
    assert.throws(()=>checkReply(reply,c),/directions|conflicts/,reply);
 }
 for(const reply of ['Right by the main gate.','Look behind you.','At the garden, near the fountain.','Under the oak. See me?']){
    assert.doesNotThrow(()=>checkReply(reply,c));
 }
 for(const event of ['Where are you going after lunch?', 'What did you bring?', 'Where are you from?', 'Did you get the letter?']){
    const other={...c,event};
    assert.equal(localDialogue(other,'').body.meetingSpot,undefined,event);
    assert.doesNotThrow(()=>checkReply('I was just thinking about that.',other));
 }
});
test('A meeting does not teach the other person a name the player has never given them',()=>{
 const s=scene();delete npc(s).knownName;s.name='NeverGivenName';
 book(s,k,{time:900,place:'park',title:'Exchange a book'});
 until(s,905);
 dial(s,k,true);
 const c=body(speak(s,'Can you see me yet?',true).requests[0]);
 assert.doesNotMatch(JSON.stringify(c),/NeverGivenName/);
});

test('Only the current spoken words are in the live user message after a long, unrelated exchange',()=>{
 let s=scene({guests:[k]});
 for(let i=0;i<24;i++){
    s=scripted(speak(s,'Have you glazed cup '+i+' yet?',true,k),'“That one is cooling on shelf '+i+'.”');
 }
 const words='What made you change your mind about Saturday?';
 const current=speak(s,words+' (keep my guess private)',true,k);
 const messages=chatMessages(current.requests[0].prompt);
 assert.deepEqual(messages.at(-1),{role:'user',content:words});
 assert.equal(messages.at(-2).role,'assistant');assert.match(messages.at(-2).content,/shelf 23/);
 assert.equal(messages.filter(x=>x.role==='system').length,1);
 assert.doesNotMatch(JSON.stringify(messages.slice(0,-1)),/change your mind about Saturday/);
 assert.doesNotMatch(JSON.stringify(messages),/keep my guess private/);
 assert.equal(sentScene(messages).characterCard.name,'Kaede Ito');
 const lead=play(s,{lead:{id:k}},Math.random,true);
 const initiative=chatMessages(lead.requests[0].prompt);
 assert.equal(initiative.at(-1).content,'[Your turn. No new player input.]');
 assert.equal(sentScene(initiative).initiative,true);
});

test('Lost speaker boundaries never turn an invented player response into a character memory',async()=>{
 const s=scene({guests:[k,b]});
 const drift='*Ren looks over the cup.* “I like it.”\n\n*She passes it back to me.* “Definitely keep it.”\n\n*I take the cup.* “You are right. I will keep it.”\n*Ren’s eyes light up at';
 assert.throws(()=>perform(drift,s,k),/another person/);
 const safe='*Kaede offers the cup.* “Keep it.”';
 const expected=['Kaede offers the cup.','Keep it.'];
 for(const footer of [
    '*Ren takes it.* “I will.”','*You accept.* “All right.”','*I take it.* “I will.”','Ren Hayashi: Here you go.',
    '*Ren’s eyes light up at','“I decide to take the'
 ]){
   assert.deepEqual(perform(safe+' '+footer,s,k).beats.map(x=>x.text),expected,footer);
 }
 assert.deepEqual(perform('*I turn the handle.* “Look.” *I lift it.*',s,k).beats.map(x=>x.kind),['action','speech','action']);
 assert.equal(perform('“Ren, are you free at 3:18?” *She waves at Ren.*',s,k).beats.length,2);
 assert.equal(perform('“Keep it.”\n\n*She tucks the spare handle away.*\n\n“I know a repair shop.”',s,k).beats.length,3);
 const old=global.EmberNative;
 try{
    global.EmberNative={startReply:()=>'',readReply:()=>JSON.stringify({text:drift})};
    const result=speak(s,'Would you keep this cup or start over?',true,k);
    const r=result.requests[0];r.backend='local';
    await assert.rejects(()=>respond({type:'local'},result.s,r,new AbortController().signal,'drift'),/another person/);
    assert.equal(r.row.text,'');
    assert.doesNotMatch(JSON.stringify(result.s.people),/I will keep it|eyes light up|passes it back/);
 }finally{global.EmberNative=old;}
});

test('Follow-ups never force a news report or a species answer in a conversation',()=>{
 const s=scene({guests:[k,b]});
 for(const line of ['What did you tell me about the cup?', 'Who am I meeting at the garden?', 'What am I to you?', 'What am I supposed to do now?', 'What did you tell Jin about me?', 'What do I look like in this coat?', 'Who were we talking about?']){
   const r=speak(s,line,true,k).requests[0];
   assert.equal(body(r).outcome,undefined,line);
   assert.equal(chatMessages(r.prompt).at(-1).content,line);
 }
});
