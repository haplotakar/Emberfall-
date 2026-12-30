// Compare the same four weeks processed by a single clock jump per week
// and by small foreground/background steps. No internet, credentials,
// phone permissions or actual people are involved.
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance,useModel} from '../dist/world.js';
import {decisionHistory} from '../dist/decision-log.js';
import {book} from '../dist/plans.js';
import {readSave} from '../dist/store.js';
import {feel,feelings} from '../dist/feelings.js';
import {hearFacts} from '../dist/knowledge.js';
import {addPromise,resolvePromise} from '../dist/commitments.js';
const day=1440;
function simulate(type,count){
 const cfg=generateWorld(blankConfig(type),fillWorld(type,{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet'}));
 cfg.populationTarget=4000;cfg.populationSeed=7574;cfg.encounters='off';cfg.player.name='Ren';
 for(let i=0;i<count;i++){
   cfg.cast['guest'+i]={...extraPerson(i%3),sharedNumber:['modern','arcane'].includes(cfg.preset),name:'Resident '+(i+1),role:'Designer',base:'work',goal:['social','rest','duty','income'][i%4],routine:'day',relation:i%9===0?'family':'friend',mainCharacter:i%12===0};
 }
 const keys=Object.keys(cfg.cast),size=keys.length;
 let s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'08:00',place:'home',guests:[]});
 const before=s.log.length;
 for(let i=0;i<count;i++){
   const id=keys[i],p=s.people[id];
   p.lastContact=s.time;
   hearFacts(s,id,'My secret is codeword'+String(i).padStart(3,'0')+'.',[id],true);
   hearFacts(s,id,'You can tell everyone that the lantern festival opens at sunset.',[id],true);
   for(const other of Object.keys(p.life.contacts))p.life.contacts[other]=51;
   for(let n=0;n<4;n++)addPromise(s,id,{text:'Return the letter marked '+n+' to the studio.',by:n%2?'npc':'player',privateMatter:true});
   if(i===0&&['modern','arcane'].includes(type)){
      const item=addPromise(s,id,{kind:'text',by:'npc',text:'I’ll text you at 12:17 PM.'});
      assert.equal(item.scheduledAt,737);
   }
   if(i%3===0)feel(s,id,'slight');
   if(i%6===0)feel(s,id,'apology');
   if(i%4===0)feel(s,id,'vulnerability','a private worry');
 }
 const check=s=>readSave(JSON.stringify(s));
 for(let week=0;week<4;week++){
   const first=keys[week%size];
   const plan=book(s,first,{time:s.time+420,place:'park',title:'Lunch after work'});
   assert.ok(plan.a);
   for(const id of keys)assert.ok(resolvePromise(s,id,week+1,['kept','broken','released','kept'][week]));
   const small=structuredClone(s);
   useModel(s,true);useModel(small,true);
   advance(s,day*7,false);
   for(let n=0;n<day*7;){
      const step=Math.min(day*7-n,[3,147,254,12,60,221][n%6]);advance(small,step,false);n+=step;
   }
   assert.equal(s.time,small.time);
   const different=[];
   for(const id of keys){
     if(JSON.stringify(s.people[id].life.decisions)===JSON.stringify(small.people[id].life.decisions))continue;
     const a=[...decisionHistory(s,id)].reverse(),b=[...decisionHistory(small,id)].reverse();
     for(let j=0;j<Math.max(a.length,b.length);j++)if(JSON.stringify(a[j])!==JSON.stringify(b[j])){
       different.push({id,at:Math.min(a[j]?.time??Infinity,b[j]?.time??Infinity),long:a[j],short:b[j]});break;
     }
   }
   assert.equal(different.length,0,JSON.stringify(different.sort((a,b)=>a.at-b.at)[0]));
   assert.equal(s.lastInitiative,small.lastInitiative);
   assert.deepEqual(s.outreach,small.outreach);
   for(const id of keys){
     const p=s.people[id],q=small.people[id];
     for(const field of ['heart','facts','lastContact','lastInitiative','promises','arrangements','trust','anger','affection'])assert.deepEqual(p[field],q[field],type+' '+id+' '+field);
     assert.deepEqual(p.life.connections,q.life.connections);
     assert.deepEqual(p.life.decisions,q.life.decisions,type+' '+id+' decisions after week '+week);
     const score=feelings(s,id);
     for(const n of Object.values(score.meters))assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=100);
     if(p.relation==='family')assert.equal(score.meters.attraction+score.meters.jealousy,0);
     assert.ok((p.heart?.moments.length||0)<=16);
     const tokens=JSON.stringify(p).match(/codeword\d+/g)||[];
     assert.deepEqual(tokens,['codeword'+id.slice(5).padStart(3,'0')]);
     assert.equal(p.promises.length,id===keys[0]&&['modern','arcane'].includes(type)?5:4);
   }
   assert.equal(s.log.length,before);
   assert.equal(s.phone?.book?.length||0,0);
   assert.ok(s.outreach==null||['modern','arcane'].includes(type));
   s=check(s);
 }
 const mb=Buffer.byteLength(JSON.stringify(s))/1024**2;
 console.log(type,size,'characters, 28 days,',mb.toFixed(2),'MiB with history. Time slicing, isolation, bounded state and backup round trips passed.');
}
globalThis.fetch=()=>{throw Error('A background tick attempted to access the network.');};
for(const type of ['modern','arcane','fantasy','isekai'])simulate(type,type==='modern'?64:12);
