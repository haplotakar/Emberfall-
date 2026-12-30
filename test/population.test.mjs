import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved} from './decision-scene.mjs';
import {activePopulation,advancePopulation,arrivalTime,expectedCount,initialCount,localId,nextArrival,peerOf,
 stateAt,scanResidents,ageOf,profession,shiftFor,dayOff,student,faculty} from '../dist/population.js';
import {registry,census,resident,peopleHere,recentFlow,currentTask,mean} from '../dist/residents.js';
import {advance} from '../dist/world.js';
import {areas} from '../dist/rooms.js';
import {approachResident} from '../dist/encounters.js';
import {labelFor,knownToPlayer,hasNumber} from '../dist/connections.js';
import {activate} from '../dist/settings.js';
import {residentLook,residentFace} from '../dist/resident-look.js';
import {worldProfile,tradeLimits,fieldWeight} from '../dist/city-profile.js';
import {blankConfig} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';

const week=7*1440;
const campus=opts=>{
 const s=city({count:0,target:4000,seed:744,time:'10:30',...opts});
 s.place=s.scene.place='work';s.scene.closed=false;s.hereSince=s.time;
 s.config.locations.work='Aoyama University';
 s.config.encounters='ask';activate(s.config);return s;
};
function run(s,minutes){
 s.time+=minutes;advancePopulation(s,s.time);return s;
}
test('A citizen’s job, age, name, district and face are stable across growth, reload and a new schedule',()=>{
 const s=campus({target:12000});
 const start=s.population.now,target=s.population.target,who=registry(s);
 assert.equal(initialCount(s.population),10800);
 assert.deepEqual([who(-1),who(1.5),who(10800)],[undefined,undefined,undefined]);
 const people=new Map(),ages=new Set(),ids=new Set(),shifts=new Set();
 scanResidents(s.population,(id,bits)=>{
    const info=who(id),job=profession(bits,s.population.profile);
    assert.equal(info.id,id);assert.equal(info.job,job);
    assert.equal(info.age,ageOf(bits,job));
    assert.ok(info.age>=18&&info.age<=55&&info.role&&info.name&&info.district);
    if(job===student)assert.ok(info.age<=28);
    if(job===faculty)assert.ok(info.age>=28);
    if(job<=faculty)assert.ok(dayOff(bits,5,job)&&!dayOff(bits,2,job));
    ids.add(id);ages.add(info.age);shifts.add(shiftFor(bits,job));
    if(id%61===0)people.set(id,info);
 });
 assert.equal(ages.size,38);assert.equal(ids.size,10800);
 assert.deepEqual(shifts,new Set([0,-1,4]));
 const next=nextArrival(s.population);
 assert.equal(arrivalTime(s.population,10800),next);
 run(s,next-start-1);assert.equal(s.population.count,10800);
 run(s,1);assert.ok(registry(s)(10800));assert.equal(stateAt(s.population,10800).arrived,next);
 run(s,start+2*week-s.time);assert.equal(s.population.count,target);
 assert.equal(nextArrival(s.population),null);assert.equal(registry(s)(target),undefined);
 const after=saved(s),lookup=registry(after);
 assert.deepEqual(activePopulation(after),s.population);
 for(const [id,info] of people)assert.deepEqual(lookup(id),info);
});
test('One weekly jump and 10,080 minute-sized updates are identical, even with arrivals and an active resident',()=>{
 const s=campus({target:1001});
 const id=peopleHere(s)[0];assert.ok(Number.isInteger(id));
 assert.equal(approachResident(s,id),'guest0');
 const copy=structuredClone(s);
 run(s,week);
 for(let i=0;i<week;i++)run(copy,1);
 assert.deepEqual(copy.population,s.population);
 assert.equal(resident(s,id),undefined);
 assert.equal(census(s).all.count+1,expectedCount(s.population,s.time));
 assert.ok(s.population.turns>70000);
 assert.ok(s.population.meetings>100);
});
test('Crowds reflect who actually attends a campus, with no new cast members or private-room visitors',()=>{
 const s=campus({target:50000});
 const all=census(s),site=all.venues.work;
 assert.ok(site.count>100);
 assert.ok(mean(site)>=18&&mean(site)<=28);
 assert.ok(site.young/site.count>.75);
 assert.equal(Object.values(site.rooms).reduce((n,r)=>n+r.count,0),site.count);
 assert.equal(Object.values(all.zones).reduce((n,r)=>n+r.count,0),all.all.count);
 assert.equal(all.venues.home,undefined);
 assert.deepEqual(Object.keys(s.config.cast),[]);
 assert.ok(new Set(peopleHere(s).map(id=>currentTask(all.pop,id,all.visible.get(id)))).size>=3);
 for(const i of peopleHere(s)){
    const person=resident(s,i);
    assert.deepEqual(person.at,all.visible.get(i));
    assert.doesNotMatch(person.task,/Attending class|Holding classes/);
    assert.equal(person.task,currentTask(all.pop,i,person.at));
    assert.ok(person.at.until>s.time&&person.at.until<=person.next);
 }
 s.scene.since=s.time;s.scene.until=s.time+10;s.scene.closed=true;
 assert.deepEqual(peopleHere(s),[]);
 s.scene.closed=false;s.phone={active:{mode:'call'}};assert.deepEqual(peopleHere(s),[]);delete s.phone;
 s.room='bedroom';assert.deepEqual(peopleHere(s),[]);
 s.place='home';delete s.room;assert.deepEqual(peopleHere(s),[]);
 assert.deepEqual(Object.keys(s.config.cast),[]);
});
test('Each flow counter agrees with room membership on a minute trace including brief corridor crossings',()=>{
 const s=campus({target:3500,time:'09:15'});
 for(let step=0;step<5;step++){
    const trace=[];
    s.hereSince=s.time;
    for(let n=0;n<=15;n++){
       const rooms=census(s).venues.work.rooms;
       trace.push(Object.fromEntries(areas(s).map(([id])=>[id,new Set(rooms[id]?.ids||[])])));
       if(n<15)run(s,1);
    }
    for(const [room] of areas(s)){
       s.room=room;
       const start=trace[0][room],end=trace.at(-1)[room];
       const entered=[...end].filter(id=>!start.has(id)).length;
       const left=[...start].filter(id=>!end.has(id)).length;
       const passed=new Set(trace.flatMap(block=>[...block[room]].filter(id=>!start.has(id)&&!end.has(id)))).size;
       assert.deepEqual(recentFlow(s),{minutes:15,entered,left,passed},room+' at '+s.time);
    }
 }
 assert.equal(Object.keys(s.people).length,0);
});
test('Approaching someone carries the same look, money, skills, work base and private knowledge onto one card',()=>{
 const s=campus();
 run(s,2*week);
 const table=census(s),n=peopleHere(s)[0],info=resident(s,n);
 assert.ok(info);
 const face=residentLook(s.config,info),preview=residentFace({...info,look:face});
 const other=table.venues.work.ids.find(id=>!peopleHere(s).includes(id));assert.ok(other>=0);
 assert.equal(approachResident(s,other),null);
 const id=approachResident(s,n),c=s.config.cast[id],p=s.people[id];
 assert.equal(id,'guest0');assert.equal(c.name,info.name);assert.equal(c.residentId,n);
 assert.equal(residentFace(c),preview);assert.equal(c.look.hair,face.hair);
 assert.ok(c.appearance.includes(face.eyes+' eyes'));
 assert.equal(c.wallet.opening,info.money);assert.equal(c.base,info.workplace);
 assert.equal(p.life.localHistory.skill,info.skill);assert.equal(p.life.energy,info.energy);
 const skill=Math.min(35,Math.floor(info.skill/7)+info.rank*2);
 assert.ok(skill>0&&Object.values(p.life.decisions.skills).includes(skill));
 assert.equal(knownToPlayer(p),false);assert.equal(hasNumber(s,id),false);assert.ok(!labelFor(s,id).includes(c.name));
 assert.equal(localId(s.population,n),false);assert.equal(approachResident(s,n),null);
 assert.equal(census(s).all.count,table.all.count-1);
 assert.deepEqual(saved(s).population.linked,{[n]:id});
 assert.doesNotMatch(residentFace({...c,look:{skin:'"/><script>',hair:'url(bad)',eyes:'onload=x'}}),/script|url\(|onload/);
});
test('Seven-day memories clear while training, work rank, savings and mutual bond progress remain',()=>{
 const s=campus({target:1000});const pop=s.population;
 run(s,week);const first=new Map();
 scanResidents(pop,id=>first.set(id,stateAt(pop,id)));
 run(s,week*5);
 let growing=0,visits=0,training=0,earned=0,ranked=0,romance=0;
 scanResidents(pop,id=>{
   const now=stateAt(pop,id),before=first.get(id),peer=stateAt(pop,peerOf(id));
   assert.ok(now.recent.length<=6&&now.recent.every(r=>r.since>=now.arrived&&r.since<=s.time));
   assert.ok(now.highlights.length<=8&&now.highlights.every(m=>s.time-m.time<week&&m.time<=s.time&&m.summary));
   if(now.peerStage){
     assert.equal(peer.peerStage,now.peerStage);assert.equal(peer.visits,now.visits);
     visits++;if(now.peerStage>3)romance++;
   }
   if(!before)return;
   if(now.visits>before.visits)growing++;
   if(now.skill>before.skill)training++;
   if(now.money>before.money)earned++;
   if(now.rank>before.rank)ranked++;
 });
 assert.ok(visits>500&&growing>300&&training>500&&earned>200&&ranked>250,JSON.stringify({visits,growing,training,earned,ranked}));
 assert.ok(romance<visits*.25);
 const off=campus({target:1000,romance:'off'});
 run(off,12*week);scanResidents(off.population,id=>assert.ok(stateAt(off.population,id).peerStage<=3));
});

test('The wizard changes job distributions, activities, cost of travel, conditions and growth rate',()=>{
 const config=(preset,answers)=>generateWorld(blankConfig(preset),fillWorld(preset,answers));
 const japan={country:'Japan',city:'Tokyo',district:'Shinjuku'};
 const uni=worldProfile(config('modern',{...japan,land:'A university district',season:'Winter',transport:'By train',tension:'An approaching festival'}));
 const rural=worldProfile(config('modern',{...japan,land:'A rural village',season:'Summer',transport:'By bicycle',tension:'Scarce resources'}));
 assert.equal(uni.kind,'campus');assert.ok(uni.modern&&uni.sheltered&&uni.festival&&!uni.arcane);
 assert.equal(rural.kind,'countryside');assert.ok(!rural.sheltered&&rural.scarce);
 assert.equal(rural.fare,0);assert.equal(uni.fare,1);
 assert.ok(fieldWeight(uni,{id:12})>fieldWeight(rural,{id:12}));
 assert.ok(fieldWeight(rural,{id:10,goal:'income'})>fieldWeight(uni,{id:10,goal:'income'}));
 assert.ok(tradeLimits.campus[0]>4*tradeLimits.countryside[0]);
 for(const [kind,limits] of Object.entries(tradeLimits)){
    const count=Array(9).fill(0);
    for(let n=0;n<1000;n++)count[profession(n,{kind})]++;
    assert.deepEqual(count,limits.map((v,i)=>v-(limits[i-1]||0)));
 }
 const frontier=config('fantasy',{land:'A misty frontier',settlement:'Outpost',wild:'Territorial beasts',tension:'A wave of newcomers'});
 frontier.laws.visibility='hidden';frontier.magic=true;
 const p=worldProfile(frontier);
 assert.ok(p.danger&&p.secrecy&&p.arcane&&!p.modern);assert.equal(p.kind,'frontier');
 assert.equal(p.arrivals,7);assert.equal(uni.arrivals,14);
 assert.equal(expectedCount({profile:p,start:0,target:10000},week),10000);
 assert.equal(expectedCount({profile:uni,start:0,target:10000},week),9500);
 frontier.magicAnswers={users:'Only the player'};
 assert.equal(worldProfile(frontier).arcane,false);
 assert.equal(worldProfile(config('isekai',{land:'A kingdom in the clouds',settlement:'Crossroads'})).kind,'crossing');
});
test('Inconsistent partnerships and corrupt population pages cannot replace a save',()=>{
 const s=campus({target:1000});run(s,week);saved(s);
 for(const alter of [
   p=>p.count--,p=>p.pages.pop(),p=>p.pages[66]='!',
   p=>p.profile.kind='unknown',p=>p.profile.fare=-1,p=>p.linked[7]='ghost',
   p=>{const page=Buffer.from(p.pages[0],'base64');page[21]=1;page[22]=page[46]+1;p.pages[0]=page.toString('base64');},
   p=>{const page=Buffer.from(p.pages[1],'base64');page[0]=135;p.pages[1]=page.toString('base64');}
 ]){
   const draft=structuredClone(s);alter(draft.population);
   assert.throws(()=>saved(draft),/Invalid save/);
 }
 assert.deepEqual(saved(s).population,s.population);
});
