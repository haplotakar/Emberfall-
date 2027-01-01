import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b,context} from './decision-scene.mjs';
import {activity,advance,memory,present} from '../dist/world.js';
import {handset,setAlias} from '../dist/handset.js';
import {newChat,postGroup,groupPlaces,inviteGroup,groupUnread,readGroupThread} from '../dist/group-messages.js';
import {sendPicture,sendOnly} from '../dist/phone-photos.js';
import {splitFrame,joinFrame,nextFrames} from '../dist/frames.js';
import {play} from '../dist/engine.js';
import {replaceLine} from '../dist/provider.js';
import {exportSave} from '../dist/store.js';
import {chatMessages} from '../dist/conversation.js';
const c='guest2';
function scene(options={}){
 const s=city({count:3,seed:93,target:1000,time:'17:00',...options});
 newChat(s,'Weekend plans',[a,b]);
 return s;
}
const ask=(s,id,groupId='g1',ai=true)=>play(s,{lead:{id,groupId}},()=>.86,ai);
test('An in-world group chat requires exchanged numbers. A group answer receives only the group’s own messages.',()=>{
 const t=city({numbers:false,count:2,target:1000});
 assert.throws(()=>newChat(t,'Work',[a,b]));
 const s=scene();assert.throws(()=>newChat(s,'Solo',[a,a]));
 assert.throws(()=>newChat(s,'No such cast member',[a,'absent']));
 newChat(s,'Other',[a,c]);
 memory(s,a,'Private diary!','private');
 setAlias(s,a,'A PRIVATE DEVICE ALIAS');
 s.config.cast[a].temperament={private:'Private manner!',public:'Quick jokes'};
 sendOnly(s,a,'A secret message.');
 postGroup(s,'g2','Other group gossip!');
 postGroup(s,'g1','Who wants coffee?');
 assert.throws(()=>ask(s,c));assert.throws(()=>ask(s,b,'g1',false));
 const result=ask(s,a),body=context(result),r=result.requests[0];
 assert.equal(body.characterCard.publicManner,'Quick jokes');
 for(const messages of [r.prompt,chatMessages(r.prompt)]){
   assert.doesNotMatch(JSON.stringify(messages),/diary!|secret message|gossip|PRIVATE DEVICE|Private manner|Jin/);
   assert.match(JSON.stringify(messages),/Who wants coffee/);
 }
 replaceLine(result.s,r,'Could we go now?');
 const v=saved(result.s);
 assert.equal(groupUnread(v),1);assert.equal(v.phone.book.length,1);
 assert.match(JSON.stringify(v.people[b]),/Could we go now/);
 assert.doesNotMatch(JSON.stringify(v.people[c]),/Could we go now|wants coffee/);
 assert.throws(()=>ask(v,a));
 assert.equal(readGroupThread(v.phone.groups[0]),true);assert.equal(groupUnread(v),0);
 const second=ask(v,b);assert.equal(context(second).conversation.at(-1).from,'Kaede');
 replaceLine(second.s,second.requests[0],"I still have a customer.");
 const index=second.s.log.indexOf(second.requests[0].row);
 const retry=saved(second.s);
 replaceLine(retry,{id:b,index,groupId:'g1'},"Give me five minutes.");
 assert.equal(retry.phone.groups[0].messages.length,3);
 for(const id of [a,b]){
   assert.doesNotMatch(JSON.stringify(retry.people[id]),/a customer/);
   assert.match(JSON.stringify(retry.people[id]),/five minutes/);
 }
 assert.equal(saved(retry).log[index].groupNo,3);
});
test('A late group message waits until each reader has time. After a reload, read receipts and memory are not duplicated.',()=>{
 const s=scene({time:'02:00'});
 handset(s).timing='life';
 postGroup(s,'g1','Private stargazing plans');
 assert.deepEqual(s.phone.groups[0].messages[0].seen,[]);
 assert.throws(()=>ask(s,b));assert.doesNotMatch(JSON.stringify(s.people[b]),/stargazing/);
 const one=saved(s),many=saved(one);advance(one,300,false);
 for(let j=0;j<300;j++)advance(many,1,false);
 assert.deepEqual(one.phone,many.phone);
 assert.deepEqual(one.phone.groups[0].messages[0].seen.sort(),[a,b]);
 for(const id of [a,b])assert.equal(one.people[id].memories.filter(m=>m.text.includes('stargazing')).length,1);
 assert.equal(one.people[c].memories.filter(m=>m.text.includes('stargazing')).length,0);
});
test('An accepted meetup respects newer commitments and ends without moving the player',()=>{
 const s=scene(),place=groupPlaces(s)[0],home=s.place;
 assert.throws(()=>inviteGroup(s,'g1',home,60));
 inviteGroup(s,'g1',place,60);assert.throws(()=>inviteGroup(s,'g1',place,30));
 assert.deepEqual(s.phone.groups[0].invitation.yes,[a,b]);
 const v=saved(s);
 v.people[b].visit={place:'market',since:1070,until:1090,task:'Helping family',reason:'Prior commitment'};
 advance(v,79,false);
 assert.equal(v.place,home);
 assert.deepEqual(v.phone.groups[0].invitation.present,[a]);
 assert.equal(activity(a,v.time,v)[1],place);v.place=place;assert.equal(present(v).includes(a),true);
 const t=saved(v);advance(t,21,false);
 assert.doesNotMatch(activity(a,t.time,t)[2],/Weekend plans/);
});
const sample='data:image/jpeg;base64,'+'AAAB'.repeat(700);
test('Photos are bounded and stored once per frame. Only the caption is available to a text generator.',()=>{
 const s=scene();sendPicture(s,{id:a},'Green scarf',sample);
 const turn=play(s,{lead:{id:a,delayed:true}},()=>.9,true);
 assert.doesNotMatch(JSON.stringify(turn.requests[0].prompt),/data:image|AAABAAAB/);
 assert.match(context(turn).event,/Green scarf/);
 sendPicture(s,{groupId:'g1'},'Sunrise',sample);
 assert.doesNotMatch(JSON.stringify(ask(s,a).requests[0].prompt),/data:image|AAABAAAB/);
 const parts=splitFrame(s);assert.doesNotMatch(parts.core,/data:image|AAABAAAB/);
 const next=joinFrame(parts,k=>parts[k]);assert.deepEqual(next.phone,JSON.parse(JSON.stringify(s.phone)));
 const initial=nextFrames(null,null,'first',parts);
 const again=nextFrames(initial.header,initial.cache,'next',splitFrame(next),parts);
 assert.ok(!again.writes.some(w=>w.key.startsWith('photo.')));
 let compact='';
 exportSave(s,{beginSave:()=>true,savePart:t=>{compact+=t;return true;},finishSave:()=>true},true);
 assert.doesNotMatch(compact,/data:image|AAABAAAB/);
 assert.match(compact,/Green scarf/);
 for(let i=0;i<17;i++)sendPicture(s,{groupId:'g1'},'Photo '+i,sample);
 const latest=saved(s);
 assert.equal(Object.keys(latest.phone.images).length,16);
 assert.ok(!latest.phone.book[0].photo);assert.equal(latest.phone.book[0].text,'[Photo] Green scarf');
 assert.throws(()=>sendPicture(s,{id:a},'Bad','https://example.invalid/'));
 latest.phone.images.p19='file:///tmp/anything';assert.throws(()=>saved(latest));
});
test('Invalid members, duplicate receipts, forged roles and mismatched message counters fail before use.',()=>{
 const good=scene();postGroup(good,'g1','Planning a hike');
 for(const change of [g=>g.members.push(a),g=>g.members[0]='absent',g=>g.messages[0].seen.push(c),g=>g.messages[0].seen.push(b),
     g=>g.messages[0].who=c,g=>g.serial=4,g=>g.messages[0].photo='anything']){
    const s=structuredClone(good);change(s.phone.groups[0]);assert.throws(()=>saved(s));
 }
});
