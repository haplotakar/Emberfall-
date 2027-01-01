import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b,context,text} from './decision-scene.mjs';
import {advance} from '../dist/world.js';
import {handset,delayed,setAlias,readyContacts,availableCallbacks} from '../dist/handset.js';
import {dial,endCall} from '../dist/phone.js';
import {play} from '../dist/engine.js';
import {replaceLine} from '../dist/provider.js';
const scene=()=>{
 const s=city({time:'02:00',target:1000,seed:93});
 handset(s).timing='life';return s;
};
test('An overnight batch has distinct delivery and read times, is private until read, and requests one reply after waking',()=>{
 const s=scene(),first=text(s,'My favorite snack is blueberry900.');
 assert.equal(first.requests.length,0);
 const second=text(first.s,'Do you remember our plan?');
 assert.equal(second.requests.length,0);const next=saved(second.s);
 assert.equal(delayed(next,a).length,2);
 assert.equal(readyContacts(next).length,0);
 assert.doesNotMatch(JSON.stringify(next.people[a].memories),/blueberry900/);
 assert.throws(()=>play(next,{lead:{id:a,delayed:true}}));
 advance(next,300,false);
 assert.equal(delayed(next,a)[0].readAt>delayed(next,a)[0].time,true);assert.deepEqual(readyContacts(next),[a]);
 const later=play(saved(next),{lead:{id:a,delayed:true}},()=>.9,true);
 assert.equal(later.requests.length,1);
 const body=context(later);
 assert.equal(body.delayedMessages.sent.length,2);assert.match(body.event,/blueberry900/);
 replaceLine(later.s,later.requests[0],'Can we make it after lunch?');
 assert.equal(delayed(later.s,a).length,0);
 assert.equal(later.s.people[a].memories.filter(e=>e.text.includes('blueberry900')).length,1);
 assert.doesNotMatch(JSON.stringify(later.s.people[b]),/blueberry900/);
 assert.equal(saved(later.s).phone.book.length,3);
});
test('A late call is missed. Returning it is a one-time user choice and a nickname stays on the phone.',()=>{
 const s=scene();setAlias(s,a,'Morning star');assert.equal(s.config.cast[a].name,'Kaede');
 assert.equal(dial(s,a,true),true);assert.ok(!s.phone.active);assert.equal(s.phone.book.at(-1).text,'No answer');
 advance(s,300);assert.deepEqual(availableCallbacks(s),[a]);
 const returned=play(saved(s),{lead:{id:a,callback:true}},()=>.9,true);
 assert.match(context(returned).reasonToSpeak,/missing their call/i);
 assert.doesNotMatch(JSON.stringify(context(returned)),/Morning star/);
 assert.equal(returned.s.phone.active.id,a);
 replaceLine(returned.s,returned.requests[0],"I saw you tried calling me. Are you okay?");endCall(returned.s);assert.deepEqual(availableCallbacks(returned.s),[]);
 assert.equal(saved(returned.s).phone.aliases[a],'Morning star');
});
test('The default is unchanged and comparisons across elapsed-time slices agree',()=>{
 const s=scene();delete s.phone.timing;assert.equal(text(s,'Good morning').requests.length,1);
 const copy=text(scene(),'I’m still up.').s,next=saved(copy);
 for(let i=0;i<300;i++)advance(copy,1,false);
 advance(next,300,false);assert.deepEqual(copy.phone.book.map(e=>e.readAt),next.phone.book.map(e=>e.readAt));
 assert.equal(copy.phone.book[0].readAt>0,true);
});
test('Different classroom labels stay busy through a lesson and release at the scheduled break',async()=>{
 const {busyActivity}=await import('../dist/handset.js');
 for(const activity of ['Working at a shop','Attending a morning lecture','In an afternoon class','Studying after class','Teaching a morning class','Taking exams','Resting','Sleeping at home'])assert.equal(busyActivity(activity),true,activity);
 for(const activity of ['Having lunch between classes','Getting ready for class','Walking after class','On a break','Off duty at home'])assert.equal(busyActivity(activity),false,activity);
});
