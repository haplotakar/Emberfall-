import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,say,context,saved} from './decision-scene.mjs';
import {advance,activity,present,add,memory} from '../dist/world.js';
import {activate} from '../dist/settings.js';
import {linkPair} from '../dist/cast-links.js';
import {changeLife,considerPair,stepCommunity,decideChange,gatherReply,removeCommunityPlace} from '../dist/community.js';
import {homeOf} from '../dist/residences.js';
import {editLife} from '../dist/life-story.js';

const day=1440,host=a,other='guest2';
function social(){
 const s=city({seed:20,count:4,target:1000,guests:[a]});
 for(const id of [b,other,'guest3']){
   linkPair(s,host,id,3);s.people[host].life.contacts[id]=s.people[id].life.contacts[host]=80;
 }
 changeLife(s,{gifts:true,society:true,changes:true});return s;
}
const step=s=>stepCommunity(s,activity,present(s),add,memory,false);
test('A month of schedules, choices, invitations and careers gives the same results across clock slices and old-save reloads',()=>{
 const s=social(),copy=saved(s);
 for(let i=0;i<4;i++)advance(s,7*day,false);advance(s,2*day,false);
 let cursor=copy;
 for(let i=0;i<30;i++){
   for(const n of [70,119,600,640,11])advance(cursor,n,false);
   if(i%5===0)cursor=saved(cursor);
 }
 assert.deepEqual(cursor.community,s.community);
 assert.deepEqual(cursor.people[a].life.connections,s.people[a].life.connections);
 assert.ok(s.community.events.some(e=>e.type==='friends'));
 assert.ok(s.community.events.some(e=>e.type==='introduction'));
 assert.ok(s.community.ideas.length<4);
 assert.equal(s.config.cast[other].role,'Accountant');assert.equal(s.coins,copy.coins);
 const x=saved(s);assert.deepEqual(x.community,s.community);
});
test('A birthday can bring existing friends together with an invitation, while an intervening visit takes priority',()=>{
 const s=social();
 editLife(s,a,0,{kind:'birthday',text:'Ren’s birthday',on:1});
 s.people[a].met=true;advance(s,90);
 const e=s.community.gatherings[0];assert.equal(e.kind,'party');assert.equal(e.host,a);assert.equal(e.invited,true);
 gatherReply(s,e.id,true);
 const absent=e.guests.at(-1);s.people[absent].visit={since:e.at-20,until:e.at+90,place:'home',room:'main',task:'Visiting',reason:'Staying with a friend.'};
 const previous=s.place;advance(s,e.at-s.time);
 assert.ok(!e.attended.includes(absent));assert.equal(s.place,previous);
 assert.ok(e.attended.every(id=>activity(id,s.time,s)[1]===e.place));
 assert.ok(e.attended.every(id=>s.people[id].memories.some(m=>/celebration/.test(m.text))));
 assert.ok(!s.people[absent].memories.some(m=>/celebration/.test(m.text)));
 assert.equal(s.community.events.find(e=>e.type==='party').seen,false);
 assert.doesNotMatch(JSON.stringify(context(say(s,'How was your day?',true,absent)).socialLife||{}),/celebration/);
 removeCommunityPlace(s,e.place);assert.equal(s.community.gatherings.length,0);
});
test('One slight never causes a rivalry. Repeated incidents need different days and improved experience can resolve it.',()=>{
 const s=social();s.people[a].life.contacts[b]=35;
 for(let i=0;i<5;i++)considerPair(s,a,b,-2,'work',false,0,'missed');
 assert.equal(s.community.ties[0].rival,false);
 for(let i=0;i<2;i++){s.time+=day;considerPair(s,a,b,-2,'work',false,0,'missed');}
 assert.equal(s.community.ties[0].rival,true);
 s.people[a].life.contacts[b]=68;
 for(let i=0;i<5;i++){s.time+=day;considerPair(s,a,b,3,'work',false,0,'meeting');}
 assert.equal(s.community.ties[0].rival,false);
 assert.deepEqual(saved(s).community.events.map(e=>e.type),['truce','rivalry']);
});
test('Households, business openings and promotions require review and preserve original designs and player funds',()=>{
 for(const type of ['move','business','career']){
   const s=social(),cfg=s.config,pc=s.coins;
   if(type==='move')linkPair(s,a,b,7);
   if(type==='business'){
      cfg.cast[a].temperament={ambition:'Start a business'};s.people[a].life.money=90;
   }
   if(type==='career'){advance(s,2*day,false);s.people[a].life.decisions.finished=2;}
   if(type!=='move')s.community.careers[a]={shifts:60,rank:0};
   s.time=15*day;step(s);
   const e=s.community.ideas.find(e=>e.type===type);
   assert.ok(e,type);
   const before=saved(s);
   decideChange(s,e.key,true,add,memory);activate(s.config);
   if(type==='move')assert.ok(homeOf(s.config,a)&&homeOf(s.config,b)===homeOf(s.config,a));
   if(type==='business'){
     assert.equal(s.people[a].life.money,60);
     assert.equal(s.config.cast[a].role,'Shop owner');assert.ok(s.config.locations[s.config.cast[a].base].includes('Kaede'));
   }
   if(type==='career')assert.equal(s.config.cast[a].role,'Student research assistant');
   assert.notEqual(s.config,cfg);assert.equal(cfg.cast[a].role,'Ceramics student');
   assert.equal(saved(s).coins,pc);
   assert.throws(()=>decideChange(s,e.key,true,add,memory));
   decideChange(before,e.key,false,add,memory);assert.deepEqual(before.config.cast[a],cfg.cast[a]);
 }
});
test('Independent changes can be paused and imported state is validated',()=>{
 const s=social();changeLife(s,{society:false});advance(s,3*day,false);
 assert.deepEqual(s.community.events,[]);assert.deepEqual(s.community.gatherings,[]);
 s.community.ideas=[{type:'career',role:'invalid',id:'nobody',key:1}];assert.throws(()=>saved(s));
});
