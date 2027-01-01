import test from 'node:test';
import assert from 'node:assert/strict';
import {city,say,text,context,a,b,saved} from './decision-scene.mjs';
import {feel} from '../dist/feelings.js';
import {characterChanges,inclination,learnFrom,privateHabit} from '../dist/temperament.js';
import {writeCharacter,readCharacter,useCharacter} from '../dist/card-file.js';
import {exampleCard} from '../dist/portrait-card.js';
import {relationshipOptions} from '../dist/bonds.js';
const inner={public:'A calm host',private:'Wry riddles4483',ambition:'Build a glider4490',care:'Thoughtful gifts',fear:'A missed connection'};
test('A private self is distinct from a public manner and a private worry only matters under pressure',()=>{
 const s=city({guests:[a],target:1000});
 s.config.cast[a].temperament=inner;
 const single=context(say(saved(s),'How was your morning?'));
 assert.equal(single.temperament.manner,inner.private);
 assert.equal(single.temperament.worry,undefined);
 const crowd=city({guests:[a,b],target:1000});crowd.config.cast[a].temperament=inner;
 const group=context(say(crowd,'How was your morning?'));
 assert.equal(group.temperament.manner,inner.public);assert.doesNotMatch(JSON.stringify(group),/4483|4490/);
 assert.doesNotMatch(JSON.stringify(context(say(crowd,'Hi Faye!',true,b))),/4483|4490/);
 feel(s,a,'slight');assert.equal(context(say(s,'Are you okay?')).temperament.worry,inner.fear);
});
test('Existing characters can grow slowly, recover, and keep the original card untouched',()=>{
 const s=city({guests:[a],target:1000,seed:65}),p=s.people[a],c=s.config.cast[a];
 const old=JSON.stringify(c);
 for(const kind of ['support','kindness','confidence','kept','met'])feel(s,a,kind);
 assert.equal(p.development.ease,1);assert.deepEqual(characterChanges(p),[]);
 for(const day of [1,2]){s.time+=1440;feel(s,a,'kept');feel(s,a,'support');}
 assert.equal(characterChanges(p).length,3);
 assert.equal(privateHabit(p,c),-1);assert.ok(inclination(p,c,'friend')>0);
 const story=saved(s);assert.deepEqual(story.people[a].development,p.development);
 assert.match(JSON.stringify(context(text(story,'Morning!'))),/after repeated support/);
 for(let i=0;i<3;i++){s.time+=1440;feel(s,a,'slight');}
 assert.deepEqual(characterChanges(p),[]);assert.deepEqual(characterChanges(s.people[b]),[]);
 for(let i=0;i<200;i++)learnFrom(p,'broken',s.time+1440*i);
 assert.equal(p.development.days.length,21);assert.equal(p.development.ease,-12);
 assert.equal(JSON.stringify(c),old);
});
test('Character file and old scene accept optional traits, exclude growth, and change priorities without overriding a boundary',()=>{
 const c={...exampleCard,temperament:inner,development:{confidence:3}};
 const card=readCharacter(writeCharacter(c));
 assert.deepEqual(card.temperament,inner);assert.equal(card.development,undefined);
 assert.equal(useCharacter({},card,true).temperament,undefined);
 assert.throws(()=>writeCharacter({...c,temperament:{public:'1'.repeat(221)}}));
 const s=city({guests:[a],relation:'partner',target:1000});
 const first=relationshipOptions(s,a);
 s.config.cast[a].temperament=inner;
 const next=relationshipOptions(s,a);
 assert.ok(next.some((q,i)=>q.weight>first[i].weight));
 s.people[a].spaceRequested=true;assert.deepEqual(relationshipOptions(s,a),[]);
 s.people[a].development={ease:-999};assert.throws(()=>saved(s));
});
