import test from 'node:test';
import assert from 'node:assert/strict';
import {extraPerson,blankConfig} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {readSave} from '../dist/store.js';
import {memory,advance,present,awayMinutes,activity} from '../dist/world.js';
import {stageTurn,play,resolveCheck,suggestions} from '../dist/engine.js';
import {connected,hasPhone,canUsePhone,dial,answerCall,endCall,openingIdea,readThread,thread,unreadCount,canShow,messageByKey,phoneLine,messageLimit} from '../dist/phone.js';
import {replaceLine,storyDraft} from '../dist/provider.js';
import {alternateTake} from '../dist/dialogue.js';
import {memoryContext} from '../dist/recall.js';

const R='guest0',L='guest1',W='guest2';
const opener='I have the silver fox tickets. Can we meet tonight?';
const mine='Meet me by the blue clock at eight. Bring the ruby.';
const inRoom='We have a green violin.';
const detail='unheard heartbeat';
const config=(preset='modern')=>{
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',household:'I live alone',home:'Studio apartment',job:'Office work',people:'Nobody yet'}));
 cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';
 for(const [i,name] of ['Mio','Rin','Kai'].entries())cfg.cast['guest'+i]={...extraPerson(i),sharedNumber:['modern','arcane'].includes(cfg.preset),name,role:'Writer',relation:'friend',base:'market'};
 return cfg;
};
function scene(mode='text',preset='modern',overrides={}){
 const cfg=config(preset);
 return buildScene(cfg,{...sceneDefaults(cfg),time:'10:05',place:'home',title:'',kind:'daily',guests:[R,L,W],contactMode:mode,contactId:R,contactLine:opener,...overrides});
}
const input=(s,text=mine,id=R)=>play(s,{sms:{id,text}});
const read=s=>readSave(JSON.stringify(s));
const remembered=(s,id)=>JSON.stringify(s.people[id]);
const body=r=>JSON.parse(r.prompt[1].content);
const packed=(s,r)=>({id:r.id,base:r.row.text,index:s.log.indexOf(r.row),witnesses:r.witnesses,quiet:r.quiet,prompt:r.prompt});
const promptWithHistory=(s,r)=>JSON.stringify(memoryContext(s,r,body(r),true));

test('Modern and modern magic scenes can begin with a private text independently of world rules and guests',async()=>{
 for(const preset of ['modern','arcane']){
   const s=scene('text',preset,{contactFirst:true,kind:'custom'});
   assert.equal(hasPhone(s.config),true);assert.equal(s.scene.title,'Text from Mio');
   assert.equal(s.log[0].text,'Your phone lights up with a new message.');
   assert.equal(s.log.filter(x=>x.channel==='text').length,1);
   assert.equal(s.log.at(-1).who,R);assert.deepEqual(present(s),[L,W]);
   assert.equal(unreadCount(s,R),1);assert.equal(s.phone.book[0].text,opener);
   assert.match(remembered(s,R),/silver fox/);assert.doesNotMatch(remembered(s,L),/silver fox/);
   assert.equal(await storyDraft(null,s.config,s.scene),s.log[0].text);
   assert.ok(readThread(s,R));assert.equal(readThread(s,R),false);
   assert.equal(unreadCount(read(s)),0);assert.equal(s.turn,0);
   const alt=scene('text',preset,{contactLine:' ',kind:'festival'});
   assert.equal(alt.phone.book[0].text,openingIdea(alt.config,alt.scene));
   assert.match(alt.log[0].text,/lantern/i);assert.notEqual(alt.phone.book[0].text,openingIdea(alt.config,alt.scene,1));
 }
 for(const preset of ['fantasy','isekai']){
   const s=scene('text',preset);assert.equal(hasPhone(s.config),false);
   assert.equal(s.phone,undefined);assert.equal(dial(s,R),false);
   assert.throws(()=>input(s));assert.equal(read(s).scene.contactId,undefined);
 }
});
test('A paired turn sends separate room and phone events to the right characters, including memory lookups',()=>{
 const s=scene();const {s:next,requests}=play(s,{text:'*I set down an emerald.* ('+detail+') '+inRoom,target:L,sms:{id:R,text:mine}});
 assert.equal(s.phone.book.length,1);assert.equal(next.turn,s.turn+1);
 assert.equal(requests.length,2);const [room,sms]=requests;
 assert.equal(room.id,L);assert.deepEqual(room.witnesses,[L,W]);
 assert.equal(sms.id,R);assert.deepEqual(sms.witnesses,[R]);
 assert.equal(sms.channel,'text');assert.equal(body(sms).event,mine);
 assert.equal(body(sms).kind,'text');assert.equal(body(sms).visiblePlayer,undefined);
 assert.equal(body(sms).scenePremise,undefined);assert.deepEqual(body(sms).visibleOutcomes,[]);
 assert.ok(!body(sms).travel);assert.notEqual(body(sms).place,s.config.locations.home);
 assert.match(promptWithHistory(next,sms),/blue clock/);assert.doesNotMatch(promptWithHistory(next,sms),/emerald|green violin|unheard heartbeat/);
 assert.match(promptWithHistory(next,room),/green violin/);assert.doesNotMatch(promptWithHistory(next,room),/silver fox|blue clock|unheard heartbeat/);
 for(const id of [L,W]){
   assert.match(remembered(next,id),/green violin/);assert.doesNotMatch(remembered(next,id),/blue clock|silver fox|unheard heartbeat/);
 }
 assert.doesNotMatch(remembered(next,R),/green violin|unheard heartbeat/);assert.match(remembered(next,R),/blue clock/);
 assert.match(thread(next,R).at(-1).text,/eight/i);
 assert.equal(next.last,L);assert.equal(unreadCount(next,R),2);assert.equal(unreadCount(next,L),0);
 assert.equal(read(next).phone.book.length,3);
});
test('A private message is literal, cannot act on the world, and is not a local conversation',()=>{
 const s=scene();const text='*I travel to the market* (private for you) I pay 500 and roll d20. <b>Hi</b>';
 const {s:next,requests}=input(s,text);
 assert.equal(next.time,s.time+1);assert.equal(next.turn,1);assert.equal(next.coins,s.coins);
 assert.equal(next.place,s.place);assert.equal(next.invite,undefined);
 assert.equal(requests.length,1);assert.equal(body(requests[0]).event,text);
 assert.equal(next.phone.book[1].text,text);assert.ok(!next.log.some(r=>r.die));
 assert.doesNotMatch(remembered(next,W),/private for you|travel to the market/);
 assert.throws(()=>input(s,' '));assert.throws(()=>input(s,'Hi','guest9'));assert.throws(()=>input(s,'X'.repeat(1801)));
 assert.doesNotThrow(()=>read(input(s,'X'.repeat(1800)).s));
});
test('Showing an old incoming text includes just the chosen message and creates a durable private memory',()=>{
 const s=input(scene()).s;
 assert.equal(canShow(s,1,L),true);assert.equal(canShow(s,1,R),false);assert.equal(canShow(s,99,W),false);
 const {s:next,requests}=play(s,{show:{id:L,key:1}});
 assert.deepEqual(requests[0].witnesses,[L]);assert.equal(body(requests[0]).kind,'shown text');
 assert.match(promptWithHistory(next,requests[0]),/silver fox/);
 assert.doesNotMatch(promptWithHistory(next,requests[0]),/blue clock|ruby/);
 assert.doesNotMatch(remembered(next,W),/silver fox|blue clock/);
 assert.match(remembered(next,L),/Mio to Ren.*silver fox/);
 assert.deepEqual(messageByKey(next,1).shown,[L]);assert.equal(messageByKey(s,1).shown,undefined);
 assert.equal(canShow(next,1,L),false);assert.equal(canShow(next,1,W),true);
 assert.throws(()=>play(next,{show:{id:R,key:1}}));assert.throws(()=>play(next,{show:{id:L,key:999}}));
 for(let n=0;n<108;n++)memory(next,L,'practice '+n);
 const later=play(read(next),{text:'What was in the text I showed you?',target:L});
 assert.match(later.requests[0].row.text,/silver fox/);
 assert.doesNotMatch(remembered(later.s,W),/silver fox/);
 const again=play(later.s,{show:{id:W,key:2}});
 assert.match(remembered(again.s,W),/Ren to Mio.*blue clock/);
 assert.doesNotMatch(remembered(again.s,W),/silver fox/);
 assert.deepEqual(read(again.s).phone.book[1].shown,[W]);
});
test('A model replacement and regenerate update the actual text thread and the speaker memory without adding a turn',()=>{
 const {s,requests:[r]}=input(scene());
 const item=packed(s,r),old=r.row.text,before=s.turn;
 replaceLine(s,item,'*She waves* “I’m already there.”');
 assert.equal(s.phone.book.at(-1).text,'I’m already there.');assert.equal(s.log[item.index].text,'I’m already there.');
 assert.ok(s.people[R].memories.some(m=>m.text==='Mio texted: I’m already there.'));
 assert.ok(!s.people[R].memories.some(m=>m.text==='Mio texted: '+old));
 assert.doesNotMatch(remembered(s,W),/already there/);
 replaceLine(s,item,alternateTake(s,item,1));assert.equal(s.turn,before);assert.equal(s.phone.book.length,3);
 assert.equal(s.phone.book.at(-1).text,s.log[item.index].text);
 assert.equal(s.invite,undefined);assert.throws(()=>phoneLine('*walks away*','text'));
 replaceLine(s,item,'Shall we go to the market together?');
 assert.equal(s.invite,undefined);assert.equal(s.place,'home');
});
test('Incoming calls can be saved ringing, declined without hearing the line, or answered without adding a visitor',()=>{
 const ringing=scene('call','arcane');assert.equal(connected(ringing).mode,'ring');assert.deepEqual(present(ringing),[L,W]);
 assert.equal(awayMinutes({...ringing,away:'real',savedAt:1}),0);assert.equal(canUsePhone(ringing),false);
 assert.equal(ringing.log.some(r=>r.text.includes('silver fox')),false);
 assert.equal(remembered(ringing,R).includes('silver fox'),false);
 const no=read(ringing);assert.equal(endCall(no,true),true);assert.equal(connected(no),undefined);
 assert.equal(no.phone.book[0].text,'Declined call');assert.doesNotMatch(remembered(no,R),/silver fox/);
 assert.equal(answerCall(no),false);assert.equal(answerCall(ringing),true);assert.equal(answerCall(ringing),false);
 assert.equal(ringing.log.at(-1).channel,'call');assert.match(ringing.log.at(-1).text,/silver fox/);
 assert.match(remembered(ringing,R),/silver fox/);assert.doesNotMatch(remembered(ringing,W),/silver fox/);
 assert.equal(connected(read(ringing)).mode,'call');
 assert.deepEqual(suggestions(ringing),[]);assert.deepEqual(present(ringing),[L,W]);
});
test('Only speech reaches a caller. Thoughts, actions, gestures, local roles and location stay out of the model context',()=>{
 const s=scene('call');answerCall(s);
 const silence=play(s,{text:'(the private vault) *I find a map*'});
 assert.equal(silence.requests.length,0);assert.doesNotMatch(remembered(silence.s,R),/vault|find a map/);
 const {s:next,requests:[r]}=play(silence.s,{text:'*I lock the door.* Can you hear me? (the private vault) Testing.',target:W});
 assert.equal(next.time,s.time+1);assert.equal(body(r).event,'Can you hear me? Testing.');assert.equal(body(r).kind,'call');
 assert.equal(body(r).visiblePlayer,undefined);assert.doesNotMatch(promptWithHistory(next,r),/private vault|lock the door|find a map/);
 assert.doesNotMatch(remembered(next,W),/Testing/);assert.match(remembered(next,R),/Testing/);
 assert.equal(next.last,L);assert.equal(next.phone.book.length,0);assert.equal(dial(next,L),false);
 assert.throws(()=>input(next));assert.equal(endCall(next,true),false);
 replaceLine(next,r,'*waves* “Yes, I hear you.”');assert.equal(r.row.text,'“Yes, I hear you.”');
 const after=play(next,{text:'*I hang up*'}).s;assert.equal(connected(after),undefined);
 assert.deepEqual(present(after),[L,W]);assert.equal(after.phone.book[0].tag,'call');
 assert.match(after.phone.book[0].text,/1 min/);
 const turn=play(after,{text:'Hello',target:L});assert.equal(turn.requests[0].id,L);
 assert.doesNotMatch(remembered(turn.s,R),/Traveler said: Hello/);
});
test('Dialing from a thread respects the scheduled location. Continuations keep messages and fresh timelines clear them',()=>{
 const s=input(scene()).s;const before=activity(R,s.time,s);
 assert.ok(dial(s,R));assert.equal(connected(s).mode,'call');assert.equal(s.people[R].visit,undefined);assert.deepEqual(activity(R,s.time,s),before);
 const active=play(s,{text:'What did I text you?'});assert.match(active.requests[0].row.text,/blue clock/);
 const follow=buildScene(active.s.config,{...sceneDefaults(active.s.config,true),guests:[L,W]},active.s);
 assert.equal(connected(follow),undefined);assert.equal(follow.phone.book.length,4);
 assert.match(follow.phone.book.at(-1).text,/Call ended/);assert.equal(connected(active.s).mode,'call');
 assert.match(read(follow).phone.book[0].text,/silver fox/);
 const fresh=buildScene(follow.config,sceneDefaults(follow.config));assert.equal(fresh.phone,undefined);
});
test('A dice preview holds the text, a resolved roll delivers once, and malformed phone saves are rejected',()=>{
 const s=scene();s.config.dice='ask';
 const t=stageTurn(s,{text:'*I leap over a fence*',sms:{id:R,text:mine}});
 assert.ok(t.waiting);assert.equal(t.s.phone.book.length,1);assert.equal(canUsePhone(t.s),false);
 const accepted=resolveCheck(read(t.s),18);assert.equal(accepted.s.phone.book.length,3);
 assert.equal(accepted.s.log.filter(e=>e.phoneKey===2).length,1);assert.equal(accepted.before.phone.book.length,1);
 for(const edit of [
  v=>v.phone.book[0].id='guest9',v=>v.phone.book[0].who=W,v=>v.phone.book[0].shown=[R],
  v=>v.phone.book[0].key=0,v=>v.phone.book[0].text='',v=>v.scene.guests.push(R),
  v=>v.phone.active={id:W,since:s.time+1,mode:'ring'},v=>v.log.at(-1).peer='__proto__',
  v=>v.phone.book[0].shown=[W,W],v=>v.phone.book[0].tag='dial'
 ]){
   const v=structuredClone(s);edit(v);assert.throws(()=>read(v),/Invalid save/);
 }
 const broken=structuredClone(t.s);broken.pendingCheck.turn.sms.id='guest9';assert.throws(()=>read(broken),/Invalid save/);
});
test('Message history rolls over by key without cross-thread collisions or invalidating older scenes',()=>{
 let s=scene();for(let i=0;i<=messageLimit/2;i++)s=input(s,'Hello '+i,i%2?R:L).s;
 assert.equal(s.phone.book.length,messageLimit);assert.ok(s.phone.book[0].key>1);
 assert.equal(s.log.length,450);assert.equal(messageByKey(s,1),undefined);assert.equal(canShow(s,1,W),false);
 assert.equal(thread(s,R).length+thread(s,L).length,messageLimit);
 const copy=read(s);advance(copy,20);assert.equal(copy.phone.serial,s.phone.serial);
});
