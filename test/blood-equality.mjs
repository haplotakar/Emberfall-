// Pass the unzipped assets directory from the stable APK to make this
// independent of the frozen control bundled for the on-device comparison.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as now from '../dist/population.js';
import * as control from '../dist/control-town.js';
import {runTown} from '../dist/blood-town.js';
import {tradeLimits} from '../dist/city-profile.js';
const source=process.argv.slice(2).find(v=>!v.startsWith('--'));
const old=source?await import(pathToFileURL(resolve(source,'population.js'))):control;
const stress=process.argv.includes('--stress');
const timed=fn=>{const t=performance.now();fn();return performance.now()-t;};
function repeat(pop,end,romance){
 if(old===control)return control.runReference(pop,end,romance);
 old.advancePopulation({population:pop,config:{romance:romance?'natural':'off'}},end,'local');
}
let all=0,checks=0;
const ms=n=>Math.round(n*10)/10;
for(const [i,kind] of Object.keys(tradeLimits).entries()){
 const profile={kind,modern:i<7,arcane:i>5,secrecy:true,sheltered:!!(i%3),festival:!!(i%2),
   danger:i>=5,scarce:i!==0&&i!==6,fare:i%2,arrivals:i%2?7:14};
 const target=[1000,50000,1047,4000,1297,12000,1099,4999,4071,1000][i];
 const start=[0,421,23,11,13,1440,1439,3355,22,640][i];
 const seed=(Math.imul(i,0x94584efb)^0xffffffff)>>>0;
 const count=Math.floor(target*.9),linked={0:'A',120:'B',241:'C',[count-2]:'D'};
 const ref={seed,profile,target,start,now:start,count,linked,turns:0,meetings:0,pages:Array(120).fill('')};
 const copy=structuredClone(ref),extra=structuredClone(ref);
 let a=0,b=0;
 for(let id=0;id<target;id++){
   const bits=now.residentSeed(copy,id),job=now.profession(bits,profile);
   assert.equal(bits,old.residentSeed(ref,id));assert.equal(job,old.profession(bits,profile));
   assert.equal(now.ageOf(bits,job),old.ageOf(bits,job));assert.equal(now.shiftFor(bits,job),old.shiftFor(bits,job));
   assert.equal(now.dayOff(bits,id-400,job),old.dayOff(bits,id-400,job));
 }
 const path=[1,2,19,59,60,63,119,120,121,124,611,855,1221,1440,3388,10080,20160];
 if(i===0)path.push(35375,65050,145970,410920);
 if(i===1&&stress)path.push(30240,43089);
 for(const delta of path){
   const end=start+delta,romance=i%3!==2;
   a+=timed(()=>repeat(ref,end,romance));
   b+=timed(()=>runTown(copy,end,romance));
   if(old!==control)control.runReference(extra,end,romance);
   for(let g=0;g<120;g++){
     const msg=kind+' after '+delta+' min, group '+g;
     if(copy.pages[g]!==ref.pages[g]){
       const x=Buffer.from(copy.pages[g],'base64'),y=Buffer.from(ref.pages[g],'base64');
       const pos=x.findIndex((v,i)=>v!==y[i]);
       throw Error(msg+' differs at '+pos+' got '+x[pos]+' expected '+y[pos]+' bytes '+x.length+' / '+y.length);
     }
     if(old!==control)assert.ok(extra.pages[g]===ref.pages[g],msg+' JS control');
   }
   assert.deepEqual(copy,ref);
   if(old!==control)assert.deepEqual(extra,ref);
   if(old.stateAt)for(const id of [1,35,81,count-1,copy.count-1])assert.deepEqual(now.stateAt(copy,id),old.stateAt(ref,id));
   checks++;
 }
 console.log(kind,target,ref.turns,'turns',ref.meetings,'meetings',ms(a),'ms JS',ms(b),'ms Blood');
 all+=ref.turns;
}
console.log('Identical population state across',checks,'checkpoints and',all,'resident turns.');
