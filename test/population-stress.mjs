// Measure the real world clock and reporting costs separately. A baseline
// for changes, not a prediction for any specific mobile device.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {city,saved} from './decision-scene.mjs';
import {advance,present} from '../dist/world.js';
import {advancePopulation,scanResidents,stateAt,ageOf,profession,peerOf} from '../dist/population.js';
import {census,mean,resident} from '../dist/residents.js';
import {rewindStack,readStack} from '../dist/rewind.js';
import {snapshot as turnSnapshot} from '../dist/snapshot.js';
import {serialize} from 'node:v8';

const timed=(label,f)=>{
 const start=performance.now(),result=f();
 console.log(label,(performance.now()-start).toFixed(1),'ms');
 return result;
};
const s=city({count:64,main:true});
s.config.locations.work='River University';
const initial=structuredClone(s);
const week=7*1440;
assert.equal(s.population.count,45000);
timed('Full world, first week',()=>advance(s,week,false));
const stepped=structuredClone(initial);
timed('City alone, 10080 individual minutes',()=>{
 for(let i=0;i<week;i++)advancePopulation(stepped,++stepped.time);
});
assert.deepEqual(s.population,stepped.population);
console.log('All 120 pages agree. After a week',s.population.count,s.population.turns,s.population.meetings);
timed('Full world, second week',()=>advance(s,week,false));
assert.equal(s.population.count,50000);
const before=s.population.turns;
timed('Full world, week at capacity',()=>advance(s,week,false));
assert.equal(s.population.turns-before,50000*84);
const bytes=Buffer.byteLength(JSON.stringify(s.population)),saveBytes=Buffer.byteLength(JSON.stringify(s));
console.log('City bytes',bytes,'full save',saveBytes);
assert.ok(bytes<1800000);
const result=timed('Roster and venues at capacity',()=>census(s));
console.log('On campus',result.venues.work.count,'mean',mean(result.venues.work),'18–28',result.venues.work.young);
assert.ok(mean(result.venues.work)>=18&&mean(result.venues.work)<28);
assert.equal(result.all.count,50000);
let ages=new Set(),count=0;
scanResidents(s.population,(id,bits)=>{
 const age=ageOf(bits,profession(bits,s.population.profile));
 assert.ok(age>=18&&age<=55);
 ages.add(age);count++;
});
assert.equal(ages.size,38);assert.equal(count,50000);
let links=0;
for(let id=0;id<50000;id+=73){
 const a=stateAt(s.population,id);
 assert.ok(a.energy<=100&&a.money>=0&&a.morale<=100);
 assert.ok(a.highlights.length<=8&&a.highlights.every(m=>s.time-m.time<week&&s.time>=m.time));
 if(a.peerStage){
   const peer=stateAt(s.population,peerOf(id));
   assert.equal(peer.peerStage,a.peerStage);assert.equal(peer.visits,a.visits);
   links++;
 }
}
assert.ok(links>100);
timed('JSON save and validation',()=>assert.deepEqual(saved(s).population,s.population));
const times=[],elapsed=[],points=[];
for(let n=0;n<160;n++){
 const start=performance.now();
 const snapshot=turnSnapshot(s,null);
 const t=performance.now();
 advance(s,1,false);
 const end=performance.now();
 times.push(end-t);elapsed.push(end-start);
 if(n>=148)points.unshift(snapshot);
}
function summary(values){
 const a=values.slice(24).sort((a,b)=>a-b);
 return [50,95,99].map(n=>a[Math.floor(a.length*n/100)].toFixed(2)).join(' / ')+' ms';
}
console.log('Engine p50/95/99',summary(times));
console.log('With turn clone p50/95/99',summary(elapsed));
const stack=rewindStack(points[0],points.slice(1));
assert.deepEqual(readStack(structuredClone(stack)),points);
console.log('Twelve points, bytes',serialize(stack).length,'without sharing',serialize(points).length);
console.log('PASS',s.population.count,'city residents',Object.keys(s.people).length,'detailed,',present(s).length,'in room,',links,'sampled connections.');
