// Active player companion to the hands-off test. Use fictional data from
// test/blood-month.mjs, never an existing player's save. No external models.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [ref,trial,dir]=process.argv.slice(2);
const load=async dir=>{
 const context={};
 for(const name of ['engine','world','connections','residents','settings','store','rooms','phone']){
   Object.assign(context,await import(pathToFileURL(resolve(dir,name+'.js'))));
 }
 return context;
};
globalThis.fetch=()=>{throw Error('Unexpected request');};
const read=key=>JSON.parse(readFileSync(join(dir,key+'.json'),'utf8'));
const seed=read('Start');
assert.equal(seed.config.preset,'arcane');
assert.equal(seed.id,'emberfall-month');
const sides=await Promise.all([ref,trial].map(async dir=>{
 const s=structuredClone(seed),e=await load(dir);
 s.config.encounters='natural';
 e.activate(s.config);
 return {s,e};
}));
let turns=0,checks=0,reloads=0;
const get=()=>sides[1].s;
const e=sides[1].e;
const verify=why=>{
 const [a,b]=sides.map(v=>v.s);
 if(!isDeepStrictEqual(a,b)){
   const k=Object.keys(a).find(k=>!isDeepStrictEqual(a[k],b[k]));
   throw Error('Mismatch in '+k+' at '+a.time+' after '+why);
 }
 checks++;
};
function act(why,fn){
 for(const side of sides)fn(side);
 verify(why);
}
function pass(until,witness=true){
 assert.ok(get().time<=until);
 if(get().time<until)act('advance',({s,e})=>e.advance(s,until-s.time,witness));
}
function move(place){act('travel',({s,e})=>e.travel(s,place));}
function play(turn){
 act('play',side=>{side.s=side.e.play(side.s,turn,()=>.83,false).s;});
 turns++;
}
const ids=()=>Object.keys(get().people);
const phones=()=>ids().filter(k=>e.hasNumber(get(),k));
const contacts=new Set(phones());
const entered=[],days=[],initial=ids().length;
const zones=['work','market','park','tavern','landmark','docks'];
let passedBy=0;
for(let d=1;d<=30;d++){
 const day=(d-1)*1440;
 pass(day+545,false);
 const place=zones[(d-1+Math.floor((d-1)/zones.length))%zones.length];
 move(place);
 pass(day+630);
 const room=e.areas(get()).find(([room])=>room!=='main');
 if(room&&d%2===0)act('change rooms',({s,e})=>{assert.ok(e.moveRoom(s,{room:room[0]}));});
 const near=e.peopleHere(get());
 passedBy+=near.length;
 const row={d,place:get().config.locations[place],room:e.roomTitle(get()),inRoom:near.length};
 const greet=d%3===1;
 if(greet&&near.length){
    const n=near[d%near.length],preview=e.resident(get(),n);
    const old=new Set(ids());
    play({residentId:n});
    const who=ids().filter(x=>!old.has(x));
    assert.equal(who.length,1);
    const id=who[0],person=get().people[id],card=get().config.cast[id];
    assert.equal(person.life.localHistory.skill,preview.skill);
    assert.equal(card.wallet.opening,preview.money);
    assert.equal(card.name,preview.name);
    assert.equal(card.residentId,n);
    assert.equal(get().population.linked[n],id);
    assert.equal(e.knownToPlayer(person),false);
    assert.equal(e.hasNumber(get(),id),false);
    const k={id,day:d,n,place:row.place,room:row.room,name:card.name,age:card.age,skill:preview.skill,number:false,learned:false};
    if(d%9!==7){
       play({text:'Hi, I’m Ren. What should I call you?',target:id});
       k.learned=e.knownToPlayer(get().people[id]);
       assert.equal(k.learned,true);
       assert.equal(e.hasNumber(get(),id),false);
       if(d%9===1){
         play({text:'Here’s my phone number.',target:id});
         k.number=e.hasNumber(get(),id);assert.equal(k.number,true);
         contacts.add(id);
       }
    }
    entered.push(k);row.greeted=k.name;
 }
 pass(day+745);
 move('tavern');
 pass(day+835);
 move('park');
 pass(day+1040);
 move('home');
 assert.equal(e.peopleHere(get()).length,0);
 if(d%9===2&&entered.at(-1)?.number){
   const contact=entered.at(-1).id;
   play({sms:{id:contact,text:'It was nice meeting you yesterday. How’s your day going?'}});
   const thread=e.thread(get(),contact);
   assert.ok(thread.length>=2);row.texted=contact;
 }
 pass(day+1920,false);
 if(d%5===0){
  act('reload',side=>{side.s=side.e.readSave(JSON.stringify(side.s));side.e.activate(side.s.config);});
  reloads++;
 }
 assert.deepEqual(new Set(phones()),contacts,'Someone gained contact without consent');
 for(const k of entered){
   const card=get().config.cast[k.id],p=get().people[k.id];
   assert.equal(card.name,k.name);
   assert.equal(card.residentId,k.n);
   if(!k.learned){
      const seen=[...p.memories,...(p.important||[]),...(p.older||[])];
      assert.ok(seen.every(m=>get().time-m.time<7*1440));
   }
   assert.equal(get().population.linked[k.n],k.id);
   assert.equal(e.knownToPlayer(p),k.learned);
   assert.equal(e.hasNumber(get(),k.id),k.number);
 }
 Object.assign(row,{population:get().population.count,cast:ids().length,phones:contacts.size});
 days.push(row);
 if(d%5===0)console.log('At day',d,'visitors',entered.length,'cast',ids().length,'phones',contacts.size);
}
assert.equal(get().time,seed.time+30*1440);
assert.ok(entered.length>=5,'Too few in-person interactions to test');
const report={matched:true,days,turns,reloads,checks,entered,roomObservations:passedBy,
  learned:entered.filter(x=>x.learned).length,newNumbers:entered.filter(x=>x.number).length,
  followedUp:days.filter(x=>x.texted).length,additionalCast:ids().length-initial-entered.length,
  cast:ids().length,phones:phones().length,residentDecisions:get().population.turns,
  linked:Object.keys(get().population.linked).length};
writeFileSync(join(dir,'walk.json'),JSON.stringify(report,null,2)+'\n');
console.log('Matched',checks,'checks.',entered.length,'people approached with',report.newNumbers,'new numbers.');
