// Two different workloads. The first lets the real clock choose every
// action. The second fills every journal past capacity with synthetic
// events to measure worst-case retention, export size, and old-page reuse.
import assert from 'node:assert/strict';
import {city,saved,a,log} from './decision-scene.mjs';
import {decisionQueue} from '../dist/decisions.js';
import {decisionHistory,recordDecision,retained,decisionLimit} from '../dist/decision-log.js';
import {projectOptions} from '../dist/activities.js';
import {advance} from '../dist/world.js';
globalThis.fetch=()=>{throw Error('Unexpected network request');};
const day=1440;
function years(){
 let s=city({count:8,main:true,target:1000,seed:372});
 const ids=Object.keys(s.people),start=s.time;
 const same=Object.fromEntries(ids.map(id=>[id,{routine:'day'}]));
 const ticks=decisionQueue(same,ids,1,0,day*2);
 assert.ok(ticks.size>32);
 assert.deepEqual([...ticks].sort(),[...new Map([...decisionQueue(same,ids,1,0,day+720),...decisionQueue(same,ids,1,day+720,day*2)])].sort());
 const now=performance.now();
 for(let week=1;week<=104;week++){
   advance(s,7*day,false);
   if(week%13===0)s=saved(s);
 }
 assert.equal(s.time,start+104*7*day);
 const sims=ids.map(id=>{
   const d=log(s,id);
   assert.ok(d.total>1400);
   assert.ok(d.finished>0);
   assert.ok(Object.keys(d.active).length<=6);
   assert.ok(Object.keys(d.skills).length>5);
   assert.equal(Object.values(d.counts).reduce((a,b)=>a+b),d.total);
   assert.ok([...decisionHistory(s,id,5)].every(e=>e.time<=s.time&&e.time>start));
   return [id,d.total,Object.keys(d.counts).length,d.finished];
 });
 console.log('728 simulated days. Actor, choices, distinct actions and projects finished',JSON.stringify(sims));
 console.log('Simulation and eight save round trips took',Math.round(performance.now()-now),'ms.');
}
function overflow(){
 const s=city({count:64});
 const ids=Object.keys(s.people),start=s.time,codes=Array.from(projectOptions.keys());
 let n=0,rows=0;
 const now=performance.now();
 for(const [i,id] of ids.entries()){
   s.config.cast[id].mainCharacter=i%8===0;
   const full=decisionLimit(s.config.cast[id]);
   const rounds=full+130+i;
   for(let j=1;j<=rounds;j++){
     s.time=start+j*101;
     recordDecision(s,id,{option:codes[j%codes.length],why:'progress',place:'home',outcome:'advance',energy:-1,skill:2,progress:3,
       alternative:codes[(j+11)%codes.length],available:189});
   }
   assert.equal(retained(log(s,id)),full);
   n+=rounds;rows+=full;
 }
 s.time=start+8500*101;
 const bytes=Buffer.byteLength(JSON.stringify(s));
 assert.ok(bytes<25000000);
 const copy=saved(s);
 for(const id of ids){
   const d=log(copy,id),limit=decisionLimit(copy.config.cast[id]);
   assert.equal(Object.values(d.counts).reduce((a,b)=>a+b),d.total);
   const entries=[...decisionHistory(copy,id)];
   assert.equal(entries.length,limit);
   assert.equal(entries[0].time,d.at);
   assert.equal(entries.at(-1).time,d.at-101*(limit-1));
   assert.equal(entries.at(-1).energy,-1);
   assert.ok(entries.every((e,i)=>e.time===d.at-101*i&&e.available===189&&e.title&&e.alternative));
 }
 recordDecision(copy,a,{option:'breathe',why:'rest'});
 assert.equal(log(copy).total,log(s).total+1);
 assert.notEqual(log(copy).pages[0],log(s).pages[0]);
 assert.equal(log(copy).pages.at(-1),log(s).pages.at(-1));
 assert.equal(retained(log(copy)),8192);
 console.log('64 residents,',n,'synthetic decisions,',rows,'searchable. Backup size',bytes,'bytes. Full validation and readback passed in',Math.round(performance.now()-now),'ms.');
}
years();
overflow();
