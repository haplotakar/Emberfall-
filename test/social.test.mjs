import test from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance,activity,present} from '../dist/world.js';
import {readSave} from '../dist/store.js';
import {socialNotes,meetTime,meetEnd} from '../dist/social.js';
import {play} from '../dist/engine.js';
import {formatMoney} from '../dist/regions.js';
function city(n=2,place='work',type='modern'){
  const cfg=generateWorld(blankConfig(type),fillWorld(type,{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet'}));
  cfg.player.name='Sora';cfg.encounters='off';
  for(let i=0;i<n;i++){
    const name=['June','Faye','Ren','Zoe','Aria','Kai'][i]||'Visitor '+i;
    cfg.cast['guest'+i]={...extraPerson(i%3),sharedNumber:['modern','arcane'].includes(cfg.preset),name,role:'Clerk',base:'work',routine:'day',goal:'social',route:'nia',resides:false,relation:'stranger'};
  }
  return buildScene(cfg,{...sceneDefaults(cfg),time:'08:25',place});
}
const life=(s,i=0)=>s.people['guest'+i].life;
const recover=s=>readSave(JSON.stringify(s));
const chat=(s,text,target='guest0')=>play(s,{text,target},()=>.93);
function plan(){
 const s=city();life(s).contacts.guest1=50;life(s,1).contacts.guest0=50;
 advance(s,5);
 return s;
}
test('People in a crowd take turns, rotate partners and only overhear the audible public exchange',()=>{
 const s=city(6);
 const before=s.log.length;
 advance(s,5);
 assert.equal(s.log.length-before>=2,true);
 assert.equal(s.log.slice(before).filter(r=>r.ambient&&r.who!=='narrator').length,2);
 const pair=Object.values(s.people).map(p=>p.life.encounters[0].other);
 assert.equal(new Set(pair).size,6);
 for(let i=0;i<6;i++)assert.equal(s.people[pair[i]].life.encounters[0].other,'guest'+i);
 assert.equal(Object.values(s.people).filter(p=>p.memories.some(m=>m.kind==='overheard')).length,4);
 advance(s,240,false);
 for(let i=0;i<6;i++)assert.notEqual(life(s,i).encounters[0].other,pair[i]);
 const odd=city(5);advance(odd,245,false);
 assert.ok(Object.values(odd.people).every(p=>p.life.encounters.length>0));
});
test('A plan affects location, both memories and the speaker’s answers, surviving reload and a new scene',()=>{
 const s=plan(),e=life(s).meeting;
 assert.equal(e.other,'guest1');assert.equal(e.time,meetTime);assert.equal(e.status,'planned');
 assert.match(socialNotes(s,'guest0')[0],/Faye.*6:45 PM/);
 const turn=chat(s,'Do you have any plans for later? (unspoken violet)');
 assert.match(turn.requests[0].row.text,/Faye.*6:45 PM/);
 const ctx=JSON.parse(turn.requests[0].prompt[1].content);
 assert.match(ctx.commitments[0],/Faye/);assert.doesNotMatch(JSON.stringify(ctx),/unspoken violet/);
 const saved=recover(turn.s);
 const branch=buildScene(saved.config,{...sceneDefaults(saved.config,true),place:'home'},saved);
 advance(branch,meetTime-branch.time,false);
 assert.equal(life(branch).meeting.status,'kept');assert.equal(life(branch,1).meeting.status,'kept');
 assert.equal(life(saved).meeting.status,'planned');
 for(const key of ['guest0','guest1']){
   assert.equal(activity(key,branch.time,branch)[1],e.place);
   assert.match(branch.people[key].important.at(-1).text,/kept their appointment/);
 }
 assert.ok(!branch.log.some(r=>r.text.includes('kept their appointment')));
 advance(branch,meetEnd-branch.time,false);
 assert.equal(life(branch).meeting,undefined);assert.equal(life(branch,1).meeting,undefined);
 recover(branch);
});
test('An invitation takes priority. A missed meeting does not reveal the private visit or the absent person’s new location',()=>{
 const s=plan();
 const spot=life(s).meeting.place;
 advance(s,meetTime-4-s.time,false);
 const scene=buildScene(s.config,{...sceneDefaults(s.config,true),place:'home',closed:true,guests:['guest0']},s);
 advance(scene,4);
 assert.equal(activity('guest0',scene.time,scene)[1],'home');
 assert.equal(life(scene).meeting.status,'missed');
 assert.match(life(scene,1).encounters[0].ownLine,/waited for June/);
 assert.match(life(scene).encounters[0].ownLine,/couldn’t make/);
 assert.ok(life(scene,1).encounters[0].place===spot);
 assert.ok(!JSON.stringify(scene.people.guest1.memories).includes(s.config.locations.home));
 assert.ok(!scene.log.some(r=>r.text.includes('waited for June')));
 recover(scene);
});
test('Asking someone about a third person uses their own last encounter, never a live lookup in another room',()=>{
 const s=city();
 s.people.guest0.visit={since:s.time,until:510,place:'work'};
 s.people.guest1.visit={since:s.time,until:525,place:'home'};
 assert.deepEqual(present(s),['guest0']);
 const answer=chat(s,'Where is Faye?');
 assert.match(answer.requests[0].row.text,/don’t know where Faye/);
 assert.ok(!answer.requests[0].row.text.includes(s.config.locations.home));
 delete s.people.guest1.visit;advance(s,5,false);
 assert.match(chat(s,'Where is Faye?').requests[0].row.text,/right here/);
 s.people.guest1.visit={since:s.time,until:605,place:'home'};
 const msg=chat(s,'Where is Faye?').requests[0].row.text;
 assert.match(msg,/last saw Faye/);assert.ok(msg.includes(s.config.locations.work));assert.ok(!msg.includes(s.config.locations.home));
});
test('A loan is denominated locally, remembered by the two participants and repaid exactly once',()=>{
 const s=city();const x=life(s),y=life(s,1);
 x.money=0;y.money=8;y.contacts.guest0=62;
 advance(s,5);
 assert.equal(x.money,2);assert.equal(y.money,6);assert.equal(x.loan.amount,2);
 assert.ok(x.encounters[0].outcome.includes(formatMoney(s.config,2)));
 assert.match(socialNotes(s,'guest0').join(' '),/Owes Faye/);
 const saved=recover(s);
 life(saved).money=5;advance(saved,240,false);
 assert.equal(life(saved).money,3);assert.equal(life(saved,1).money,8);
 assert.equal(life(saved).loan,undefined);assert.equal(life(saved).encounters[0].topic,'repayment');
 advance(saved,200,false);assert.equal(life(saved).encounters.filter(e=>e.topic==='repayment').length,1);
 assert.equal(life(saved).money+life(saved,1).money,11);
});
test('Whispers and thoughts cannot spread through background events, borrowed money or the player’s absence',()=>{
 const s=city(4);advance(s,5,false);
 const privateTurn=chat(s,'I whisper to June, my secret is vermilion424. (hiddenCobalt643)');
 const x=privateTurn.s;
 advance(x,1440*6,false);
 assert.ok(x.people.guest0.important.some(m=>m.text.includes('vermilion424')));
 for(const key of ['guest1','guest2','guest3'])assert.doesNotMatch(JSON.stringify(x.people[key]),/vermilion424/);
 assert.doesNotMatch(JSON.stringify(x.people),/hiddenCobalt643/);recover(x);
});
test('Appointments must be mutual and loans must name real residents in imported saves',()=>{
 const s=plan();delete life(s,1).meeting;assert.throws(()=>recover(s));
 const other=city();life(other).loan={other:'missing',time:500,amount:2};assert.throws(()=>recover(other));
});
test('Long-running worlds preserve bounded histories and produce the same social state for short or long time steps',()=>{
 for(const type of ['modern','arcane','fantasy','isekai']){
   const s=city(8,'home',type),split=structuredClone(s);
   const untouched=s.log.length;
   advance(s,1440*7,false);
   for(let i=0;i<7*24;i++)advance(split,60,false);
   assert.deepEqual(s.people,split.people);assert.equal(s.log.length,untouched);
   let next=recover(s);
   for(let i=0;i<4;i++){advance(next,1440*7,false);next=recover(next);}
   for(const [id,p] of Object.entries(next.people)){
     assert.ok(p.life.encounters.length>0&&p.life.encounters.length<=25);
     assert.ok(p.life.money>=0);assert.ok(p.life.energy>=0&&p.life.energy<=100);
     assert.ok(p.memories.length<=90&&p.important.length<=500);
     assert.ok(Object.values(p.life.contacts).every(v=>Number.isFinite(v)&&v>=0&&v<=100));
     assert.ok(Object.keys(p.life.contacts).every(k=>k!==id));
   }
 }
});

import {togglePin,remembered} from '../dist/memory.js';
import {replaceLine} from '../dist/provider.js';
import {memory} from '../dist/world.js';
test('Pinning is per character, survives memory trimming, excludes thoughts, and unpinning drops an expired moment',()=>{
 let s=city();advance(s,5);
 const input=chat(s,'*I put a ticket on the table.* (thinking_446) This is my violet tram ticket.');
 s=input.s;const p=s.people.guest0;
 const entry=remembered(p).find(r=>r.m.text.includes('violet tram ticket')).m;
 assert.doesNotMatch(entry.text,/thinking_446/);
 assert.equal(togglePin(p,entry),true);
 assert.throws(()=>togglePin(p,{time:1,text:'invented',kind:'private'}));
 for(let i=0;i<725;i++){
   for(const id of ['guest0','guest1'])memory(s,id,'Background conversation '+i,'witnessed');
 }
 s=recover(s);
 const line=id=>JSON.parse(chat(s,'Hello there!',id).requests[0].prompt[1].content);
 assert.match(line('guest0').pinnedMemories[0],/violet tram ticket/);assert.equal(line('guest1').pinnedMemories,undefined);
 assert.equal(togglePin(s.people.guest0,entry),false);
 assert.equal(line('guest0').pinnedMemories,undefined);
 assert.ok(!remembered(s.people.guest0).some(r=>r.m.text.includes('tram ticket')));
});
test('Pinning a reply follows regeneration across saves, including a whisper',()=>{
 let s=city();advance(s,5);
 const turn=chat(s,'I whisper to June, what brought you here?');
 const r=turn.requests[0];s=turn.s;
 const index=s.log.indexOf(r.row);
 const entry=remembered(s.people.guest0).find(row=>row.m.text.startsWith('June: ')&&row.m.kind==='private').m;
 togglePin(s.people.guest0,entry);
 s=recover(s);replaceLine(s,{...r,row:undefined,index},'“I came to meet someone.”');
 assert.equal(s.people.guest0.pins[0].text,'June: “I came to meet someone.”');
 assert.ok(!JSON.stringify(s.people.guest1).includes('I came to meet someone.'));
 assert.ok(!remembered(s.people.guest0).some(row=>row.m.text===entry.text));
 recover(s);
});
test('Five pins are permitted from real memories, and invalid imported pins are rejected',()=>{
 const s=city(),p=s.people.guest0;
 for(let i=0;i<6;i++){
   memory(s,'guest0','Sketch '+i);
   if(i<5)togglePin(p,p.memories.at(-1));else assert.throws(()=>togglePin(p,p.memories.at(-1)));
 }
 recover(s);p.pins.push({time:s.time,kind:'private',text:'extra'});assert.throws(()=>recover(s));
});
test('A 64-person gathering keeps memory and time bounded while including the whole cast',()=>{
 const s=city(64,'home');
 advance(s,1440*2,false);
 const dup=recover(s);
 for(const [id,p] of Object.entries(dup.people)){
   assert.equal(Object.keys(p.life.contacts).length,63);
   assert.ok(p.life.encounters.length>=5);
   assert.ok(p.life.encounters.every(e=>e.other!==id));
   assert.ok(new Set(p.life.encounters.map(e=>e.other)).size>2);
 }
});

test('Two people find a mutually free time, including before a late shift. A player plan cannot silently displace it',async()=>{
 const {socialTimeFor,meetingSlots}=await import('../dist/social.js');
 const {book}=await import('../dist/plans.js');
 const s=city();
 const slots=new Set();
 for(let day=0;day<10;day++){
   s.time=505+1440*day;
   const at=socialTimeFor(s,'guest0','guest1');
   assert.equal(at,socialTimeFor(s,'guest1','guest0'));
   assert.ok(meetingSlots.includes(at%1440));
   slots.add(at%1440);
 }
 assert.equal(slots.size,5);
 s.config.cast.guest1.routine='late';
 for(let day=0;day<2;day++){
   s.time=505+1440*day;
   const at=socialTimeFor(s,'guest0','guest1');
   assert.ok(at%1440+30<1080);
   slots.add(at%1440);
 }
 assert.equal(slots.size,7);
 const busy=plan();
 const pair=life(busy).meeting;
 assert.match(book(busy,'guest0',{time:pair.time,title:'Lunch',place:'park'}).error,/already has a commitment/);
 assert.ok(!life(busy).arrangements?.length);
 const requested=play(busy,{sms:{id:'guest0',text:'Meet me at the garden today at 6:45 pm?'}},()=>.94,true);
 const prompt=JSON.parse(requested.requests[0].prompt[1].content);
 assert.match(prompt.plansWithPlayer.tentative.conflict,/Do not accept/);
 assert.ok(book(busy,'guest0',{time:pair.time+120,place:'park'}).a);
 assert.equal(life(busy).meeting.time,pair.time);
});
test('A shared aim gives a meeting a real topic. The skill benefit depends on attendance and survives reload',async()=>{
 const {logFor,recordDecision,decisionHistory}=await import('../dist/decision-log.js');
 const {pursue}=await import('../dist/pursuits.js');
 const {projectOptions}=await import('../dist/activities.js');
 const s=city(),a='guest0',b='guest1';
 life(s).contacts[b]=life(s,1).contacts[a]=59;
 const project=projectOptions.get(242);
 for(const id of [a,b]){
   const card=s.config.cast[id],d=logFor(s,id);
   card.interest='pottery and glazing';d.skills[2]=5;
   recordDecision(s,id,{option:242,why:'role',place:'work'});
   pursue(d,card,id,s.time,project,'start');
 }
 advance(s,5,false);
 const before=recover(s),at=life(before).meeting.time;
 assert.equal(life(before).meeting.subject,24);
 assert.match(socialNotes(before,a)[0],/glazed teapot/);
 assert.equal(life(before).decisions.skills[2],5);
 const arrived=structuredClone(before);
 advance(arrived,at-arrived.time-1,false);
 const pre=life(arrived).decisions.skills[2],old=life(arrived).decisions.goal.shared;
 advance(arrived,1,false);
 assert.equal(life(arrived).meeting.status,'kept');
 assert.equal(life(arrived).decisions.skills[2],pre+1);
 assert.equal(life(arrived).decisions.goal.shared,old+1);
 assert.match(life(arrived).encounters[0].ownLine,/glazed teapot/);
 assert.equal([...decisionHistory(recover(arrived),a,1)][0].topic,'a glazed teapot');
 const missing=structuredClone(before);
 missing.people[a].visit={since:at-5,until:at+10,place:'home',room:'main'};
 advance(missing,at-missing.time-1,false);
 const previous=life(missing).decisions.skills[2];
 advance(missing,1,false);
 assert.equal(life(missing).meeting.status,'missed');
 assert.equal(life(missing).decisions.skills[2],previous);
 const fake=structuredClone(s);
 life(fake).meeting.subject=life(fake,1).meeting.subject=259;
 assert.throws(()=>recover(fake));
});
