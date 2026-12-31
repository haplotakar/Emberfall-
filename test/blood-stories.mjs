// Inspect a month independently of the regular-vs-Blood comparison.
// Replay the fictional fixture in day-sized blocks. Capture every social
// event before a stranger's seven-day history expires, without changing it.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [source,dir]=process.argv.slice(2);
const mod=async name=>import(pathToFileURL(resolve(source,name+'.js')));
const {activate}=await mod('settings');
const {advance}=await mod('world');
const {decisionHistory}=await mod('decision-log');
const {strangerWindow}=await mod('stranger-memory');
const {knownToPlayer}=await mod('connections');
const load=file=>JSON.parse(readFileSync(join(dir,file+'.json'),'utf8'));
const s=load('Start'),end=load('After'),r=load('month');
assert.ok(!r.calendar&&r.matched&&r.days===30);
activate(s.config);
const keys=Object.keys(s.people),supplement=Object.fromEntries(keys.map(k=>[k,{
 name:s.config.cast[k].name,known:knownToPlayer(s.people[k]),workplace:s.config.locations[s.config.cast[k].base],
 days:[],events:[],records:[],memories:[],history:[],maxAge:0
}]));
const toRecord=(x)=>({time:x.time,when:x.when,action:x.title,person:x.person,where:x.location,topic:x.topic,why:x.reason,result:x.result});
const day=1440;
const sum=fn=>keys.reduce((n,key)=>n+fn(supplement[key]),0);
for(let d=1;d<=30;d++){
 const before=s.time;
 advance(s,day,false);
 for(const key of keys){
   const p=s.people[key],data=supplement[key],decisions=[...decisionHistory(s,key)];
   const fresh=decisions.filter(x=>x.time>before).reverse(),m=p.memories.filter(x=>x.time>before);
   assert.equal(data.records.length+fresh.length,p.life.decisions.total);
   data.records.push(...fresh);
   data.history.push(...fresh.filter(x=>x.completed).map(toRecord));
   data.events.push(...fresh.filter(x=>x.peer).map(toRecord));
   data.memories.push(...m);
   assert.equal(knownToPlayer(p),data.known);
   for(const list of [p.memories,p.important,p.older,decisions,p.life.encounters]){
      for(const x of list||[]){
         const age=s.time-x.time;
         assert.ok(age>=0&&Number.isInteger(age));
         if(!data.known)assert.ok(age<strangerWindow,'Expired history for '+key);
         data.maxAge=Math.max(data.maxAge,age);
      }
   }
   data.days.push({d,money:p.life.money,energy:p.life.energy,choices:fresh.length,projects:fresh.filter(x=>x.completed).length,
     meetings:fresh.filter(x=>x.peer).length,contacts:Object.keys(p.life.connections||{}).length});
   if(d===30){
     const clean=x=>x.map(({time,text})=>[time,text]);
     assert.deepEqual(clean(p.memories),clean(end.people[key].memories));
     assert.deepEqual(p.life.connections,end.people[key].life.connections);
     assert.deepEqual(p.life.decisions,end.people[key].life.decisions);
   }
 }
}
assert.deepEqual(s.population,end.population);
assert.equal(sum(v=>v.records.length),r.samples.at(-1).castDecisions);
assert.equal(sum(v=>v.history.length),r.samples.at(-1).completedProjects);
const ordered=(rows,key)=>Object.entries(Object.groupBy(rows,key)).sort((a,b)=>b[1].length-a[1].length);
const people=keys.map(key=>{
 const x=supplement[key],repeats=ordered(x.memories,m=>m.text);
 const top=ordered(x.events,e=>e.person);
 const [person,rows]=top[0]||[null,[]];
 const [line,copies]=repeats[0]||['',[]];
 const tied=ordered(rows,e=>e.action);
 const strongest=tied[0];
 const mostRepeated=ordered(x.events,z=>[z.person,z.action,z.topic,z.where].join('|'))[0]?.[1]||[];
 const sameTimes=ordered(x.memories,e=>JSON.stringify([e.time,e.text])).reduce((n,[,v])=>n+v.length-1,0);
 const details={...x,memories:x.memories.length,uniquePhrases:repeats.length,sameTimes,
   repeatedEvent:{event:mostRepeated[0],count:mostRepeated.length},
   commonMemory:{line,times:copies.map(m=>m.time)},
   otherPeople:top.length,closestByActivity:{name:person,events:rows.length,differentActivities:tied.length,
     recurring:strongest?.[0],count:strongest?.[1].length||0},
   soloExample:toRecord(x.records.find(y=>!y.peer&&!y.completed)||x.records[0]),
   recorded:x.records.length,distinct:new Set(x.records.map(y=>y.code)).size};
 delete details.records;
 return details;
});
const strangers=people.filter(p=>!p.known),summary={
 days:30,townAndCastLogsMatch:true,decisions:sum(v=>v.records.length),completed:sum(v=>v.history.length),
 oldestStrangerRecordMinutes:Math.max(...strangers.map(p=>p.maxAge)),strangers:strangers.length,
 sameTextAndTime:people.reduce((n,p)=>n+p.sameTimes,0),totalMemoryEntries:sum(p=>p.memories.length),
 endWithNoCash:people.filter(x=>x.days.at(-1).money===0).map(p=>p.name)
};
writeFileSync(join(dir,'stories.json'),JSON.stringify({summary,people},null,2)+'\n');
console.log(JSON.stringify(summary));
for(const p of people)console.log(p.name,p.closestByActivity.name,p.closestByActivity.events,p.commonMemory.times.length,p.commonMemory.line);
