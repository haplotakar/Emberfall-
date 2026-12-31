// Second pass over the same month. Scan compact resident records every two
// hours. Check whether high energy and morale at 08:00 persist all day.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [source,dir]=process.argv.slice(2);
const {runTown,previewPage}=await import(pathToFileURL(resolve(source,'blood-town.js')));
const {residentSeed,profession,peerOf,stateAt}=await import(pathToFileURL(resolve(source,'population.js')));
const load=file=>JSON.parse(readFileSync(join(dir,file+'.json'),'utf8'));
const start=load('Start').population,end=load('After').population;
assert.equal(end.now-start.now,30*1440);
const round=v=>+v.toFixed(2);
const jobs=Array.from({length:9},()=>({n:0,cash:0,mood:0,energy:0,flat:0,broke:0}));
const seedJobs=Array.from({length:end.count},(_,n)=>profession(residentSeed(end,n),end.profile));
const clock=()=>({times:0,pop:0,mood:0,perfect:0,low:0,energy:0,broke:0});
const hours=Array.from({length:12},clock),days=[];
const slots=[0,24,104,123,318,617,881];
const lives=Object.fromEntries(slots.map(n=>[n,{meanMood:[],cash:[],contacts:[],stages:[],tasks:new Set()}]));
const data=structuredClone(start);
for(let d=1;d<=30;d++){
 const today=clock();
 const census=d>23;
 for(let tick=1;tick<=12;tick++){
    runTown(data,data.now+120,true,'wasm');
    const h=hours[Math.floor(data.now%1440/120)];
    const frame=clock();
    for(let g=0;g<120;g++){
       // As in population.loadPage, include newcomers whose next scheduled
       // update has yet to materialize their record in the saved page.
       const v=data.pages[g].length===Math.ceil((data.count-g)/120)*32?
          Buffer.from(data.pages[g],'base64'):previewPage(data,g);
       for(let pos=0;pos<v.length;pos+=24){
          const n=g+pos/24*120;
          if(data.linked[n])continue;
          const spirit=v[pos+3],energy=v[pos],cash=v[pos+1]+v[pos+2]*256;
          assert.ok(energy<=100&&spirit<=100&&v[pos+21]<8);
          frame.pop++;frame.mood+=spirit;frame.energy+=energy;
          frame.perfect+=+(spirit===100);frame.low+=+(spirit<36);frame.broke+=+(cash===0);
          if(d===30&&tick===12){
             const j=jobs[seedJobs[n]];
             j.n++;j.cash+=cash;j.mood+=spirit;j.energy+=energy;j.flat+=+(spirit===100);j.broke+=+(cash===0);
             const other=peerOf(n);
             if(other<data.count)assert.equal(v[pos+21],v[Math.floor(other/120)*24+21]);
          }
       }
    }
    assert.equal(frame.pop,data.count);
    frame.times=1;
    for(const k of Object.keys(frame)){
       today[k]+=frame[k];
       if(census)h[k]+=frame[k];
    }
    for(const n of slots){
       const info=stateAt(data,n),row=lives[n];
       row.tasks.add(info.recent[0].code);
       assert.ok(info.highlights.every(h=>h.time>data.now-10080&&h.time<=data.now));
       if(tick===12){
          row.meanMood.push(info.morale);row.cash.push(info.money);row.contacts.push(info.visits);row.stages.push(info.peerStage);
       }
    }
 }
 days.push(today);
}
assert.deepEqual(data,end);
const summarize=x=>({count:x.times,observations:x.pop,meanMorale:round(x.mood/x.pop),meanEnergy:round(x.energy/x.pop),
   perfectPct:round(x.perfect/x.pop*100),lowPct:round(x.low/x.pop*100),noCashPct:round(x.broke/x.pop*100)});
const final={matches:true,finalWeek:hours.map((x,i)=>({hour:i*2,...summarize(x)})),days:days.map((x,i)=>({elapsedDays:i+1,...summarize(x)})),
   residents:slots.map(n=>({n,...lives[n],tasks:lives[n].tasks.size})),
   jobs:jobs.map((j,i)=>({job:['Student','Faculty','Office','Trade','Service','Transport','Care','Arts','Outdoor'][i],population:j.n,
       meanMood:round(j.mood/j.n),meanCash:round(j.cash/j.n),atMaxMorale:j.flat,withoutCash:j.broke}))};
writeFileSync(join(dir,'census.json'),JSON.stringify(final,null,2));
console.log('360 updates matched across all pages.');
for(const i of [0,6,13,20,29])console.log('Day',i+1,JSON.stringify(final.days[i]));
console.log('Final-week 2-hour averages',JSON.stringify(final.finalWeek.map(v=>[v.hour,v.meanMorale,v.meanEnergy,v.perfectPct])));
