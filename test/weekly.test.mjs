import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,text,context,saved} from './decision-scene.mjs';
import {weeklyAt,freeDay,dateName} from '../dist/weekly.js';
import {cast,advance,activity} from '../dist/world.js';
import {planDay} from '../dist/life.js';
import {book} from '../dist/plans.js';
import {activate} from '../dist/settings.js';
import {dayOff,profession,residentSeed} from '../dist/population.js';
import {census,peopleHere} from '../dist/residents.js';
import {approachResident} from '../dist/encounters.js';

const fixture=(week='sat',routine='day')=>{
 const s=city({count:1,target:1000,time:'09:30',guests:[],seed:75});
 s.config.locations.work='Morningstar University';
 const c=s.config.cast[a];c.week=week;c.routine=routine;c.role='University student';
 activate(s.config);planDay(s,cast);return s;
};
test('Workweek days, schedule questions and one-off appointments use the same calendar',()=>{
 const s=fixture('auto');
 assert.equal(dateName(0),'Monday');assert.equal(dateName(6*1440+1439),'Sunday');
 assert.equal(dateName(7*1440),'Monday');
 assert.ok(!freeDay(cast[a],s.time));
 assert.equal(activity(a,s.time,s)[1],'work');
 advance(s,5*1440,false);
 assert.ok(freeDay(cast[a],s.time));assert.notEqual(activity(a,s.time,s)[1],'work');
 assert.notEqual(s.people[a].life.plans[0].goal,'duty');
 const msg=context(text(s,'Do you have class today?'));
 assert.equal(msg.yourDay.weekday,'Saturday');assert.ok(msg.yourDay.dayOff);
 assert.doesNotMatch(JSON.stringify(msg.yourDay.laterToday),/morning lecture|afternoon class/);
 const appt=book(s,a,{time:s.time+85,place:'work',title:'Study group'}).a;assert.ok(appt);
 advance(s,appt.arrival-s.time,false);assert.equal(activity(a,s.time,s)[1],'work');
 assert.match(activity(a,s.time,s)[2],/Waiting/);
 const old=saved(s);assert.equal(old.config.cast[a].week,'auto');
 old.config.cast[a].week='now';assert.throws(()=>saved(old));
});
test('Night workers finish the last shift before a day off, and do not report before the next one starts',()=>{
 const s=fixture('sat','late'),c=cast[a];
 assert.equal(weeklyAt(c,5*1440)[0][1],'work');
 assert.notEqual(weeklyAt(c,6*1440)[0][1],'work');
 assert.notEqual(weeklyAt(c,7*1440)[0][1],'work');
 assert.equal(weeklyAt(c,7*1440).at(-1)[1],'work');
 for(let n=0;n<7;n++){
   const times=weeklyAt(c,n*1440).map(([m])=>m);
   assert.deepEqual(times,[...new Set(times)].sort((x,y)=>x-y));
 }
 const same=fixture('daily');assert.equal(freeDay(cast[a],5*1440),false);
 assert.equal(activity(a,same.time+5*1440,same)[1],'work');
});
test('Residents keep their weekly days off when approached and reloaded',()=>{
 const s=city({count:0,target:8000,time:'10:30',seed:4413});
 s.place='market';s.scene.closed=false;s.config.encounters='ask';activate(s.config);
 let seen=0;
 for(const site of Object.keys(census(s).venues)){
   s.place=site;delete s.room;
   for(const number of peopleHere(s).slice(0,4)){
      const bits=residentSeed(s.population,number),job=profession(bits,s.population.profile);
      const id=approachResident(s,number);
      for(let d=0;d<7;d++)assert.equal(freeDay(cast[id],d*1440),dayOff(bits,d,job),cast[id].role+' day '+d);
      seen++;
   }
 }
 assert.ok(seen>=5);
 const before=Object.fromEntries(Object.entries(cast).map(([id,c])=>[id,c.calendar.off]));
 const copy=saved(s);activate(copy.config);
 assert.deepEqual(Object.fromEntries(Object.entries(cast).map(([id,c])=>[id,c.calendar.off])),before);
});
