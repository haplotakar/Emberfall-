import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved,context,text} from './decision-scene.mjs';
import {demo} from './legacy.mjs';
import {advance} from '../dist/world.js';
import {stageTurn,resolveCheck} from '../dist/engine.js';
import {beginIncident,endIncident} from '../dist/incidents.js';
import {threadPlace,offerStories,chooseThread,currentThread,refreshThreads} from '../dist/story-threads.js';
const play=(s,code)=>stageTurn(s,{text:code,mode:'do',thread:code});
const day=1440,scene=()=>city({preset:'modern',guests:[a],target:1000,seed:15});
test('The town supplies real destinations and genre. Offers do not replace a scene mission or require a new map.',()=>{
 for(const s of [demo(),scene(),city({preset:'arcane',target:1000}),city({preset:'isekai',target:1000})]){
   const mission=s.mission;offerStories(s);
   assert.deepEqual(s.mission,mission);assert.ok(s.threads.offers.length);
   for(const e of s.threads.offers)assert.ok(threadPlace(s,e.first)!==e.first&&threadPlace(s,e.next)!==e.next);
   if(s.config.preset==='modern')assert.ok(s.threads.offers.every(e=>!['veil','crossing','council'].includes(e.key)));
   if(s.config.preset==='arcane')assert.ok(s.threads.offers.some(e=>e.key==='veil'));
   if(s.config.preset==='isekai')assert.ok(s.threads.offers.some(e=>e.key==='crossing'));
   assert.deepEqual(saved(s).threads,s.threads);
 }
});
test('Witness lead uses one real event. Clues belong to people present, and a held roll resolves once in either direction.',()=>{
 let s=scene();s.config.dice='ask';beginIncident(s,'knife',{actor:'narrator'});endIncident(s,'escaped','The robber flees.');
 offerStories(s);const q=s.threads.offers[0];assert.equal(q.key,'witness');assert.match(q.why,/knife/);
 chooseThread(s,q.id,'start');const money=s.coins;
 s.place=q.first;s.people[a].visit={since:s.time,until:s.time+50,place:s.place,room:'main',reason:'Looking around',task:'Investigating'};
 s=play(s,'explore').s;
 assert.equal(currentThread(s).stage,1);
 assert.ok(context(text(s,'Was there a witness?',true,a)).currentLead);
 assert.equal(context(text(s,'Was there a witness?',true,b)).currentLead,undefined);
 s.place=q.next;
 const roll=play(s,'test');assert.ok(roll.waiting);assert.equal(roll.s.time,s.time);
 const miss=resolveCheck(saved(roll.s),1).s;
 assert.equal(currentThread(miss).tries,1);assert.equal(miss.coins,money);
 const good=resolveCheck(play(miss,'test').s,20).s;
 const kind=saved(play(good,'kind').s);
 assert.equal(kind.threads.standing.local,1);assert.equal(kind.coins,money);
 assert.equal(currentThread(kind),undefined);assert.throws(()=>play(kind,'paid'));
 const slow=play(miss,'slow').s;assert.equal(slow.time-miss.time,45);
 assert.equal(play(slow,'paid').s.coins,money+q.pay);
 offerStories(kind);assert.ok(!kind.threads.offers.some(e=>e.event===q.event));
});
test('World events expire even during a time skip. The board can be paused and an obsolete venue closes its thread.',()=>{
 const s=scene();chooseThread(s,0,'toggle');const q=s.threads.offers[0];chooseThread(s,q.id,'start');
 const copy=saved(s);advance(s,7*day,false);
 for(let i=0;i<7;i++)advance(copy,day,false);
 assert.deepEqual(s.threads,copy.threads);
 assert.ok(s.threads.history.some(e=>e.id===q.id&&e.result==='passed'));
 const next=currentThread(s)||s.threads.offers[0];assert.ok(next);
 s.config.atlas.removed=[next.first];refreshThreads(s);
 assert.ok(!s.threads.offers.some(e=>e.id===next.id));
 const invalid=scene();offerStories(invalid);invalid.threads.offers[0].pay=999;assert.throws(()=>saved(invalid));
});
