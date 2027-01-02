import test from 'node:test';
import assert from 'node:assert/strict';
import {draftWorld,setWorld,stockParty,checkSetup,validCard,canDate,suggestedName,origins,position,venue} from '../dist/anime-cast.js';
import {locations,locationArt} from '../dist/anime-places.js';
import {sceneryId} from '../dist/scenery.js';
import {settings,sets,currentBeat} from '../dist/anime-stories.js';
import {whenFor,relation,romanceActions,overhear,plans} from '../dist/anime-life.js';
import {startGame,nextTurn,checkGame,talkOptions} from '../dist/anime-game.js';
import {trialAt,tactics} from '../dist/anime-adventure.js';
import {mainTurn,quietMoment} from '../dist/anime-main.js';
import {diceFor} from '../dist/names.js';

const create=(n=3,opts={},preset='modern')=>{
 const d=draftWorld(801);
 d.player.name='Yuna Kishi';d.title='Class 2-A';
 setWorld(d,preset);
 Object.assign(d,opts);
 stockParty(d,n);
 d.cast.forEach((c,i)=>Object.assign(c,{name:'Akari '+['Hana','Tomo','Sato','Kado','Kondo','Yagi','Hayashi','Fujino','Hayato','Soma','Maki','Ueno','Ono','Koi','Yako','Tao'][i],
   mood:['dream','guarded','calm'][i]||'clever',role:'friend',section:'A',club:'art',lunch:'cafe'}));
 return d;
};
const read=s=>checkGame(JSON.parse(JSON.stringify(s)));
const go=(s,kind,props={},rng)=>checkGame(nextTurn(s,{kind,...props},rng));
const id='cast0',other='cast1',say=(s,topic,channel='here')=>go(s,'talk',{id,topic,channel});
const talk=(s,topic)=>go(s,'bond',{id,topic});
const warm=s=>['interest','listen','thanks','joke','cheer'].reduce((s,t)=>say(s,t),s);

test('Every setting and backdrop makes an open-ended world. Generated names and art survive validation',()=>{
 const random=diceFor(2345);
 for(const preset of Object.keys(settings)){
   for(const country of origins){
     const d=draftWorld(310);d.country=country;setWorld(d,preset);
     d.player.name=suggestedName(d,d.player,random);
     stockParty(d,16,random);assert.ok(checkSetup(d));
   }
   for(const set of Object.keys(sets)){
     const d=create(0,{set},preset);
     const s=read(startGame(d));
     assert.equal(s.setup.set,set);
     assert.equal(Object.keys(s.people).length,0);
     for(const room of locations){
       assert.ok(sceneryId(locationArt(d,room)));
       assert.ok(venue(d,room));
     }
   }
 }
});
test('Only teens may join. Romantic choices require peers, a mutual decision and separate identities',()=>{
 const d=create(4);
 for(const age of [0,12,18,30,'16',16.5,NaN])assert.equal(validCard({...d.player,age},d.preset),false);
 const bad=structuredClone(d);bad.cast[1].age=18;assert.throws(()=>startGame(bad));
 d.cast[1].role='sibling';d.cast[2].age=13;d.cast[3].role='new';
 let s=startGame(d);
 for(const key of ['cast1','cast2','cast3']){
   assert.equal(canDate(s,key),false);
   assert.throws(()=>go(s,'bond',{id:key,topic:'confess'}));
 }
 const start=s;s=talk(s,'confess');
 assert.equal(s.people[id].partner,undefined);assert.equal(start.people[id].cool,0);
 assert.deepEqual(romanceActions(s,id),{});assert.throws(()=>talk(s,'date'));
 assert.throws(()=>read({...s,setup:bad}));
 const f=create(1,{arc:'off'});
 assert.equal(canDate(startGame(f),id),false);
 assert.throws(()=>startGame({...f,stories:['confession']}));
 const otherWorld=startGame(create(1,{arc:'slow'}));
 const slow=talk(warm(otherWorld),'confess');
 assert.equal(slow.people[id].confessed,undefined);
});
test('Mutual affection, privacy, personal milestones and a breakup survive reloads',()=>{
 let s=startGame(create());
 const s1=say(s,'listen'),s2=say(s1,'listen');
 assert.equal(s1.people[id].interest,s2.people[id].interest);
 assert.notEqual(s2.log.filter(r=>r.who===id).at(-1).text,s1.log.filter(r=>r.who===id).at(-1).text);
 s=talk(warm(s),'confess');assert.equal(relation(s,id),'Mutual crush');
 assert.equal(quietMoment(s,id),false);
 s=talk(s,'date');
 assert.match(relation(read(s),id),/friend$/);
 assert.deepEqual(romanceActions(s,other),{});
 s=talk(s,'hand');
 s=go(s,'wait',{minutes:35});
 s=talk(s,'kiss');
 assert.equal(read(s).people[id].kissed,true);
 assert.throws(()=>go(s,'quiet',{id,agree:true}));
 assert.throws(()=>nextTurn(s,{kind:'quiet',id,agree:false},Math.random,mainTurn));
 const declined=nextTurn(s,{kind:'quiet',id,agree:true},Math.random,mainTurn);
 assert.ok(!declined.people[id].quiet);assert.equal(quietMoment(declined,id),false);
 s=go(declined,'wait',{minutes:1440});
 assert.equal(quietMoment(s,id),true);
 const before=s.people[id].interest;
 s=read(nextTurn(s,{kind:'quiet',id,agree:true},Math.random,mainTurn));
 assert.equal(s.people[id].interest,before);
 assert.match(s.journal.at(-1).recall,/boundaries/);
 assert.ok(s.people[id].milestones.some(m=>m.recall.includes('boundaries')));
 assert.ok(!s.people[other].memories.some(m=>m.recall.includes('boundaries')));
 const room=position(s,id).room;
 if(s.place!==room)s=go(s,'walk',{room});
 s=talk(s,'part');
 assert.equal(relation(read(s),id),'Former partner');
 assert.deepEqual(romanceActions(s,id),{});
});
test('Contacts, thoughts, hearing, kept and missed plans follow the clock and the actual audience',()=>{
 let s=startGame(create());
 assert.throws(()=>say(s,'today','text'));
 s=say(s,'number');
 assert.ok(talkOptions(s,id,'text').today);
 const next=go(s,'think',{topic:'resolve'});
 assert.ok(!JSON.stringify(next.people).includes('something different'));
 s=go(next,'plan',{id,channel:'text',when:'lunch',room:'courtyard'});
 assert.throws(()=>go(s,'plan',{id:other,room:'cafe',when:'lunch'}));
 s=read(s);
 assert.equal(plans(s)[0].time,735);
 s=go(s,'walk',{room:'courtyard'});
 s=go(s,'wait',{minutes:735-s.time});
 assert.equal(s.people[id].arrangements[0].status,'kept');
 assert.equal(position(s,id).room,'courtyard');
 assert.equal(position(s,other).room,'cafe');
 const p=go(s,'plan',{id,channel:'text',room:'library',when:'club'});
 const missed=read(go(p,'wait',{minutes:1440}));
 assert.equal(missed.people[id].arrangements.at(-1).status,'missed');
 assert.equal(missed.people[id].memories.filter(m=>m.recall.includes('missed meeting')).length,1);
 const late=whenFor(missed,'tomorrow');assert.ok(late>missed.time);
 const b=startGame(create());b.place='home';overhear(b,id,'kitchen655',true);
 assert.ok(!JSON.stringify(b.people).includes('kitchen655'));
 b.place='corridor';overhear(b,id,'hall444',true);
 assert.ok(JSON.stringify(b.people[other]).includes('hall444'));
 const stranger=create(1);stranger.cast[0].role='new';
 const met=startGame(stranger);
 assert.deepEqual(Object.keys(talkOptions(met,id)),['intro']);
 assert.ok(say(met,'intro').people[id].known);
});
test('Each challenge uses real dice outcomes, help, mana costs, XP, bounds and rest',()=>{
 for(const set of Object.keys(sets)){
   const d=create(1,{set},'fantasy');
   d.player.species='Dragon in human form';d.player.path='weaver';
   let s=startGame(d);
   if(s.place!==trialAt(s))s=go(s,'walk',{room:trialAt(s),id});
   s=go(s,'challenge');
   assert.equal(s.maxMp,50000);
   assert.throws(()=>go(s,'think',{topic:'pause'}));
   assert.ok(tactics(s)[0].ally);
   for(let i=0;i<2;i++)s=read(go(s,'roll',{path:'weaver'},()=>.999));
   assert.equal(s.mp,49980);assert.equal(s.wins,1);
   assert.equal(s.trial,undefined);
   assert.equal(s.xp,25);
   s=go(s,'challenge');s=go(s,'roll',{path:'scout'},()=>0);
   assert.ok(s.hp<20);
   s=go(s,'retreat');s=go(s,'rest');assert.equal(s.mp,50000);
 }
 assert.throws(()=>go(startGame(create(0,{style:'life'})),'train'));
});
test('Events are optional, a stale action cannot skip ahead, and town relationships continue after the last choice',()=>{
 let s=startGame(create(12,{genres:['school','sport'],tropes:['festival'],stories:['transfer']}));
 const initial=JSON.stringify(s.links);
 while(s.threads.length){
   const b=currentBeat(s.threads[0]);
   if(s.place!==b.room)s=go(s,'walk',{room:b.room});
   s=read(go(s,'beat',{choice:0,id:'transfer'}));
 }
 assert.equal(s.finished.transfer,1);
 assert.throws(()=>go(s,'beat',{choice:0,id:'transfer'}));
 s=go(s,'begin',{id:'festival'});
 for(let i=0;i<8;i++)s=go(s,'wait',{minutes:1440});
 assert.notEqual(initial,JSON.stringify(s.links));assert.equal(s.population.now,s.time);assert.ok(s.population.count>=3000);
 assert.equal(read(s).threads[0].stage,0);assert.deepEqual(read(s).setup.genres,['school','sport']);
});
