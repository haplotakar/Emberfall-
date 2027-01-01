import {test} from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,until,saved,text,context,say} from './decision-scene.mjs';
import {extraPerson,activate} from '../dist/settings.js';
import {arrivalTime,activePopulation} from '../dist/population.js';
import {introduce} from '../dist/encounters.js';
import {resident} from '../dist/residents.js';
import {hasNumber,knownToPlayer} from '../dist/connections.js';
import {connectionAnswer} from '../dist/cast-links.js';
import {network,edge,sawPair} from '../dist/relationship-map.js';
import {townCircle,localKnowledge} from '../dist/town-links.js';
import {changeLife} from '../dist/community.js';
import {actorRoom,locationLabel} from '../dist/rooms.js';
import {activity} from '../dist/world.js';
import {localDialogue} from '../dist/local-dialogue.js';

const day=1440;
const start=(options={})=>city({time:'08:00',count:8,target:4000,seed:524,...options});
const records=s=>Object.values(s.people).map(p=>p.life.townContacts||[]);
function join(s,n){
 const v=resident(s,n);
 const c={...extraPerson(0),name:v.name,age:v.age,gender:v.gender,role:v.role,interest:v.interest,generated:true,residentId:n,
    residentJob:v.job,relation:'stranger',sharedNumber:false,pronouns:v.gender==='Male'?'He / him':'She / her'};
 return introduce(s,c,{source:'contact',visitor:v,announce:false});
}
test('an earlier cast, several generations of unknown neighbors and a 50,000-person town stay private and read-only',()=>{
 const s=start({target:50000}),before=JSON.stringify(s);
 const who=townCircle(s,a);
 assert.equal(who.rows.length,2);
 const reached=new Set([a]),queue=[a];
 for(let i=0;i<80&&queue.length;i++){
   const id=queue.shift(),view=townCircle(s,id);
   for(const row of view.rows){
      if(!reached.has(row.key)){queue.push(row.key);reached.add(row.key);}
      const back=townCircle(s,row.key).rows.find(x=>x.key===id);
      assert.equal(back.level,row.level);assert.equal(row.record?.at,back.record?.at);
      if(row.record){assert.notEqual(back.memory,row.memory);assert.equal(back.record.event,row.record.event);}
   }
 }
 assert.ok(reached.size>=80);assert.equal(JSON.stringify(s),before);
 assert.equal(network(s,a,true).all.length,9);assert.equal(network(s,a).visible.some(e=>e.name===who.rows[0].name),false);
 assert.equal(townCircle(s,49999),undefined);
 assert.equal(townCircle(s,-1),undefined);assert.equal(townCircle(s,'__proto__'),undefined);
 assert.ok(!s.phone?.threads||!Object.keys(s.phone.threads).length);
});
test('background acquaintances appear by the clock. New arrivals cannot have met before arrival',()=>{
 const s=start({target:1000,count:0}),p=activePopulation(s);
 const initial=townCircle(s,45);
 assert.equal(initial.rows.length,2);
 until(s,7*day);
 const later=townCircle(s,45);
 assert.ok(later.rows.length>initial.rows.length);
 for(const row of initial.rows)assert.equal(later.rows.find(e=>e.key===row.key).memory,row.memory);
 for(let id=0;id<p.count;id+=7)for(const row of townCircle(s,id).rows){
    if(row.record){
       assert.ok(row.record.at>=arrivalTime(p,id)&&row.record.at>=arrivalTime(p,row.n));
       assert.ok(row.record.at<=s.time);
       if(id>=900)assert.equal(row.record.years,0);
    }
 }
 assert.equal(Object.keys(s.people).length,0);
 assert.deepEqual(townCircle(saved(s),45),later);
});
test('at most one actual encounter per person per day with a resident in the same public room, independent of turn size',()=>{
 const s=start(),short=saved(s);
 until(s,6*day);
 activate(short.config);
 for(let t=short.time+115;t<6*day;t+=115)until(short,t);
 until(short,6*day);
 assert.deepEqual(records(short),records(s));assert.deepEqual(s.population,short.population);
 const all=records(s).flat();
 assert.ok(all.length>4);assert.equal(new Set(all.map(e=>e.at)).size>1,true);
 assert.equal(s.people.guest1.life.townContacts,undefined);
 const inspect=start();
 const meetings=Object.entries(s.people).flatMap(([id,p])=>(p.life.townContacts||[]).map(contact=>({id,...contact}))).sort((x,y)=>x.at-y.at);
 for(const meeting of meetings){
   until(inspect,meeting.at);
   const [,place]=activity(meeting.id,inspect.time,inspect),other=resident(inspect,meeting.n);
   assert.equal(other.at.key,place);
   const room=actorRoom(inspect,meeting.id,inspect.time,place);
   assert.equal(other.at.room,room);assert.ok(!other.at.passing);
   assert.equal(meeting.where,locationLabel(inspect,place,room));
 }
 const old=records(s);
 const paused=saved(s);activate(paused.config);
 changeLife(paused,{townGrowth:false});until(paused,12*day);
 assert.deepEqual(records(paused),old);
 assert.equal(saved(paused).lifeOptions.townGrowth,false);
 changeLife(paused,{townGrowth:true});until(paused,18*day);
 assert.ok(records(paused).flat().length>all.length);
 for(const rows of records(paused))assert.ok(rows.length<=8);
 assert.equal(Object.keys(paused.people).length,8);
 assert.deepEqual(records(saved(paused)),records(paused));
});
test('promotion carries a two-sided history into the cast without granting names, phones or a public link',()=>{
 const s=start({count:2,numbers:false});
 const row=townCircle(s,a).rows[0];
 const other=townCircle(s,row.key).rows.find(r=>r.key===a);
 assert.ok(other);assert.notEqual(row.memory,other.memory);
 const id=join(s,row.n),back=saved(s);
 assert.equal(back.config.cast[id].name,row.name);
 assert.equal(back.population.linked[row.n],id);
 assert.equal(knownToPlayer(back.people[id]),false);assert.equal(hasNumber(back,id),false);
 for(const [self,peer,r] of [[a,id,row],[id,a,other]]){
    const entry=townCircle(back,self).rows.find(e=>e.key===peer);
    assert.equal(entry.memory,r.memory);assert.equal(entry.level,r.level);
    assert.equal(entry.record.years,row.record.years);
    assert.equal(back.people[self].life.connections[peer].stage,r.level);
    assert.equal(townCircle(back,self).rows.filter(e=>e.key===peer).length,1);
 }
 assert.equal(edge(back,id,a),undefined);assert.ok(edge(back,id,a,true));
 back.people[id].introduced=back.time;
 assert.equal(edge(back,id,a),undefined);
 sawPair(back,a,id);assert.equal(edge(back,id,a).label,'Seen together');
 const bad=structuredClone(back);
 bad.people[a].life.connections[id].townStory.lead='nonexistent';
 assert.throws(()=>saved(bad));
});
test('two anonymous residents can become detailed characters in either order without losing the relationship',()=>{
 for(const reverse of [false,true]){
   const s=start({count:0}),left=14;
   const first=townCircle(s,left).rows.find(r=>r.record&&r.key===15);
   const right=first.n;
   const x=join(s,reverse?right:left),y=join(s,reverse?left:right);
   const [l,r]=reverse?[y,x]:[x,y],stored=saved(s);
   const restored=townCircle(stored,l).rows.find(e=>e.key===r);
   assert.equal(restored.memory,first.memory);
   assert.equal(stored.people[l].life.connections[r].stage,first.level);
   assert.ok(!stored.people[l].life.partnerId);
 }
});
test('new meetings survive promotion. Impossible contact numbers, dates, duplicate entries and invalid switches fail import',()=>{
 const s=start();
 until(s,6*day);
 const before=townCircle(s,a).rows.find(e=>e.record?.where);
 assert.ok(before);
 for(const corruption of [{town:'town98'},{n:1e7},{n:'1'},{event:-1},{first:2},{at:s.time+2},{town:'__proto__'}]){
   const copy=structuredClone(s);
   Object.assign(copy.people[a].life.townContacts[0],corruption);
   assert.throws(()=>saved(copy));
 }
 const dup=structuredClone(s),list=dup.people[a].life.townContacts;
 list.push(list.at(-1));assert.throws(()=>saved(dup));
 const bad=structuredClone(s);bad.lifeOptions={townGrowth:1};assert.throws(()=>saved(bad));
 const id=join(s,before.n),active=saved(s);
 const after=townCircle(active,a).rows.find(e=>e.key===id);
 assert.equal(after.memory,before.memory);assert.equal(after.record.at,before.record.at);
 assert.equal(after.record.where,before.record.where);assert.equal(after.record.years,0);
});
test('only the speaker can recall a relevant local friend. No directory in general, group or thought prompts',()=>{
 const s=start({count:2,guests:[a]}),row=townCircle(s,a).rows[0];
 const question='How did you meet '+row.name+'?';
 const facts=context(text(s,question,true,a)).localAcquaintances;
 assert.equal(facts.length,1);assert.equal(facts[0].yourMemory,row.memory);
 const local=localDialogue(context(text(s,question,true,a))).body;
 assert.deepEqual(local.localAcquaintances,facts);
 assert.ok(Buffer.byteLength(JSON.stringify(local))<=7100);
 assert.equal(context(say(s,question,true,a)).localAcquaintances[0].name,row.name);
 assert.equal(localKnowledge(s,b,question,true),undefined);
 assert.equal(localKnowledge(s,a,question,false),undefined);
 assert.ok(connectionAnswer(s,a,question,true).includes(row.memory));
 assert.equal(connectionAnswer(s,a,question,false),undefined);
 assert.equal(context(text(s,'How are you?',true,a)).localAcquaintances,undefined);
 assert.equal(context(say(s,'Hi. ('+question+')',true,a)).localAcquaintances,undefined);
 const publicScene=start({count:2,guests:[a,b]});
 assert.equal(context(say(publicScene,question,true,a)).localAcquaintances,undefined);
});
