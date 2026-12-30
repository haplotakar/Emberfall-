import test from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,context,text,saved,say,npc} from './decision-scene.mjs';
import {dial,thread} from '../dist/phone.js';
import {replaceLine,respond} from '../dist/provider.js';
import {present} from '../dist/world.js';
import {gestureLine} from '../dist/phone-reactions.js';

const room=()=>city({guests:[a,b]});
const alone=()=>city({guests:[a]});
const row=t=>t.requests[0].row;
const bystander=s=>JSON.stringify(npc(s,b));
const moments=s=>npc(s,b).memories.filter(m=>m.moment);
const again=(t,line)=>{
 replaceLine(t.s,t.requests[0],line,{backend:'openrouter',model:'test/actor'});
 return row(t);
};
const contents=s=>thread(s,a).map(item=>item.text);
const secret='Codeword mint142.';
test('A bystander can see a reaction without seeing either half of the text thread',()=>{
 const t=text(room(),secret);
 assert.deepEqual(t.requests[0].witnesses,[a]);
 assert.deepEqual(context(t).nearbyPhone,{sameRoom:true,othersPresent:true,canAnswerAloud:false});
 assert.ok(context(t).visiblePlayer);
 const r=again(t,'*Kaede looks over and laughs about mint142* Nice one, captain!');
 assert.equal(r.glance,'laugh');
 assert.deepEqual(contents(t.s),[secret,'Nice one, captain!']);
 assert.deepEqual(moments(t.s).map(m=>m.text),[gestureLine('Kaede','laugh')]);
 assert.doesNotMatch(bystander(saved(t.s)),/mint142|captain/);
 const watcher=say(t.s,'Did you see anything?',true,b);
 assert.doesNotMatch(JSON.stringify(watcher.requests[0].prompt),/mint142|captain/);
 assert.match(JSON.stringify(watcher.requests[0].prompt),/Kaede looks over at you and laughs/);
});
test('A visible reply can replace a text and vice versa, including pinned moments',()=>{
 const t=text(room(),secret);
 const r=again(t,'[grin] Nice catch.');
 const minutes=t.s.time;
 npc(t.s,b).pins=[{...moments(t.s)[0]}];
 again(t,'*looks up and smiles*');
 assert.equal(r.channel,undefined);assert.equal(r.phoneKey,undefined);assert.equal(r.beats[0].kind,'action');
 assert.deepEqual(contents(t.s),[secret]);
 assert.equal(npc(t.s,b).pins[0].text,gestureLine('Kaede','smile'));
 again(t,'[wave] Hello there.');
 again(t,'Got it.');
 assert.deepEqual(contents(t.s),[secret,'Got it.']);
 assert.equal(r.glance,undefined);assert.equal(r.beats,undefined);
 assert.equal(t.s.time,minutes);assert.equal(moments(t.s).length,0);assert.equal(npc(t.s,b).pins.length,0);
 assert.doesNotMatch(bystander(saved(t.s)),/mint142|Nice catch|Hello there|Got it/);
});
test('Speaking instead of texting is possible with just the two of you',()=>{
 const t=text(alone(),'Can you hear me?');
 assert.equal(context(t).nearbyPhone.canAnswerAloud,true);
 const r=again(t,'[smile] OUT LOUD: Loud and clear.');
 assert.deepEqual(r.beats.map(b=>b.kind),['action','speech']);
 assert.equal(r.beats[1].text,'Loud and clear.');
 assert.deepEqual(contents(saved(t.s)),['Can you hear me?']);
 const crowded=text(room(),secret);
 assert.throws(()=>again(crowded,'“[smile] OUT LOUD: Read me the code.”'),/private/);
 assert.deepEqual(contents(crowded.s),[secret]);
 assert.doesNotMatch(bystander(crowded.s),/mint142|the code/);
});
test('A different room, departure before delivery and remote calls reveal no gesture',()=>{
 const s=alone();s.room='kitchen';
 assert.ok(!present(s).includes(a));
 const remote=text(s,secret);
 assert.equal(context(remote).nearbyPhone,undefined);assert.equal(context(remote).visiblePlayer,undefined);
 assert.equal(again(remote,'*laughs* Nice joke.').glance,undefined);
 const t=text(room(),secret);t.s.room='kitchen';
 assert.ok(!present(t.s).includes(a));
 assert.equal(again(t,'"[laugh] Nice joke."').glance,undefined);
 assert.deepEqual(contents(t.s),[secret,'Nice joke.']);assert.equal(moments(t.s).length,0);
 assert.throws(()=>again(t,'[laugh] OUT LOUD: Really?'),/same room/);
 assert.throws(()=>again(t,'*smiles*'),/same room/);
 assert.deepEqual(contents(t.s),[secret,'Nice joke.']);
});
test('Callers can see actual actions only in the room. A silent wave is a valid action, thoughts stay silent',()=>{
 const s=room();assert.ok(dial(s,a,true));
 const t=say(s,'*I wave.* Can you see me? (secret987)');
 assert.equal(context(t).nearbyPhone.visibleAction,'I wave.');
 assert.equal(context(t).event,'Can you see me?');
 assert.doesNotMatch(JSON.stringify(t.requests[0].prompt),/secret987/);
 const r=again(t,'[wave] I can.');
 assert.equal(r.channel,'call');assert.equal(r.glance,'wave');
 assert.doesNotMatch(bystander(saved(t.s)),/secret987|Can you see me|I can\./);
 assert.equal(say(t.s,'(secret987)').requests.length,0);
 const silent=say(t.s,'*I wave* (secret987)',false);
 assert.equal(context(silent).event,'');
 assert.equal(row(silent).beats[0].text,gestureLine('Kaede','wave'));
 assert.doesNotMatch(JSON.stringify(npc(saved(silent.s))),/secret987/);
 const remote=city();assert.ok(dial(remote,a,true));
 assert.equal(say(remote,'*I wave*').requests.length,0);
 const spoke=say(remote,'*I wave.* Hey. (secret987)');
 assert.equal(context(spoke).nearbyPhone,undefined);
 assert.doesNotMatch(JSON.stringify(spoke.requests[0].prompt),/secret987|I wave/);
});
test('Built-in gestures respect tone and do not habitually fire on every message',()=>{
 const s=text(alone(),'Knock knock!',false);
 assert.equal(row(s).glance,'grin');
 const next=text(s.s,'Haha',false);assert.equal(row(next).glance,undefined);
 const hurt=text(alone(),'I’m hurt. Please don’t laugh.');
 assert.equal(again(hurt,'[laugh] Are you okay?').glance,undefined);
 assert.equal(again(hurt,'[concern] Are you okay?').glance,'concern');
});
test('The on-device provider processes a gesture in a single completion and retains only the spoken text on the phone',async()=>{
 let count=0;
 globalThis.EmberNative={startReply(key,sys,event){
    count++;assert.match(sys+event,/nearbyPhone/);
    return '';
 },readReply:()=>JSON.stringify({text:'"[laugh] You got me."'} )};
 try{
   const t=text(room(),'Knock knock!');
   const request=t.requests[0];request.backend='local';
   await respond({type:'local'},t.s,request,new AbortController().signal,'key');
   assert.equal(row(t).glance,'laugh');
   assert.deepEqual(contents(saved(t.s)),['Knock knock!','You got me.']);
   assert.equal(count,1);
 }finally{delete globalThis.EmberNative;}
});
