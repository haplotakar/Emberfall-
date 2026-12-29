import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultConfig,newStory,activate,extraPerson} from '../dist/settings.js';
import {day,clock,activity,present,advance,observe,parseWait,cast} from '../dist/world.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {demo} from './legacy.mjs';
import {dynamics,routeNames,dereNames} from '../dist/romance.js';
import {interpret,play,suggestions} from '../dist/engine.js';
import {readSave} from '../dist/store.js';
import {missions,objective} from '../dist/adventure.js';
import {seenForm} from '../dist/magic.js';
import {respond,portraitPrompt} from '../dist/provider.js';
const turn=(s,text,target,mode='say',random=()=>.99)=>play(s,{mode,target,text},random);
const say=(s,text,target)=>turn(s,text,target).s;
const act=(s,text,target)=>turn(s,text,target,'do').s;
const restore=s=>readSave(JSON.stringify(s));
const knows=(p,text)=>JSON.stringify([p.important,p.memories]).includes(text);
const run=(s,arr)=>arr.reduce((s,text)=>say(s,text),s);
const custom=(changes={},prep=()=>{})=>{const cfg=defaultConfig();prep(cfg);return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',...changes});};
test('All world types support the mystery, inventory and save restoration',()=>{
 for(const key of ['modern','fantasy','arcane','isekai']){
  let s=newStory(defaultConfig(key));s.scene={...sceneDefaults(s.config),title:'A letter'};
  for(const msg of ['What’s in the letter?',cast.marcus.name+', have you heard of a receipt?','*Walk to the docks*','Can I have the key?','*Open the box*','*Return to the tavern*','*Show the receipt*']){
   s=restore(say(s,msg));
  }
  assert.equal(s.quest.resolved,true);assert.equal(s.bag.token,1);assert.equal(s.bag.receipt,undefined);
  const initial=s.coins;s=act(s,'Order a drink');assert.equal(s.coins,initial);
 }
});
test('Genuine thought isolation even with nested, incomplete and mixed forms',()=>{
 for(const msg of ['(rose712)','(rose712 is (his) answer)','(rose712','*I lean over (rose712) and wink* Hello, Elara','*I smile* (rose712) I’m here.']){
  const initial=demo(),{s,requests}=turn(initial,msg);
  assert.ok(!JSON.stringify(s.people).includes('rose712'));assert.ok(!JSON.stringify(requests).includes('rose712'));
  if(msg[0]==='('){assert.equal(s.time,initial.time);assert.equal(requests.length,0);}
 }
 const state=turn(demo(),'/do attack Marcus',null,'think').s;assert.equal(state.turn,0);assert.equal(state.hp,10);
 assert.deepEqual(interpret('Hi *wave* (secret)').actions,['wave']);
 assert.equal(say(demo(),'I walk to the docks').place,'tavern');
 assert.equal(say(demo(),'*I walk to the docks*').place,'docks');
});
test('Private speech remains isolated on reload and after scene changes',()=>{
 let s=say(demo(),'*whisper* Remember this secret violet7','elara');
 assert.ok(knows(s.people.elara,'violet7'));assert.ok(!knows(s.people.marcus,'violet7'));
 s=restore(s);
 const fresh=buildScene(s.config,sceneDefaults(s.config,true),s);
 assert.ok(knows(fresh.people.elara,'violet7'));
 assert.ok(!JSON.stringify(turn(fresh,'How are you?','marcus').requests).includes('violet7'));
 assert.ok(JSON.stringify(turn(fresh,'How are you?','elara').requests).includes('violet7'));
 assert.ok(!knows(demo().people.elara,'violet7'));
});
test('When an AI speaks, the actual dialogue replaces draft replies for witnesses only',async()=>{
 const t=turn(demo(),'*whisper* hello','elara');
 const old=global.fetch;
 try{
  global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:'“The sky is violet.”'}}]})});
  await respond({key:'mock',model:'unit'},t.s,t.requests[0],new AbortController().signal);
  assert.ok(knows(t.s.people.elara,'The sky is violet'));assert.ok(!knows(t.s.people.marcus,'The sky is violet'));assert.equal(t.s.log.at(-1).text,'“The sky is violet.”');
 }finally{global.fetch=old;}
});
test('Different witnesses, individual mana, cloak and form, no hidden species in prompts',()=>{
 let s=custom({},cfg=>Object.assign(cfg.player,{hidden:true,species:'Dragon',form:'Human',mana:5000,maxMana:5000,trueLook:'opal scales'}));
 assert.ok(!JSON.stringify(turn(s,'Hello','elara').requests).includes('Dragon'));
 s=act(s,'Reveal my identity to Elara','elara');assert.equal(seenForm(s,'elara').nature,'Dragon');assert.equal(seenForm(s,'marcus').nature,'Human');
 s=act(s,'Transform');assert.equal(s.mana,4900);s=act(s,'Shift back');assert.ok(s.people.marcus.knowsForm);assert.ok(!s.people.nia.knowsForm);
 s=say(s,'Elara, heal me','elara');assert.equal(s.mana,4900);assert.equal(s.people.elara.mana,285);
 s=act(s,'Wait one hour');assert.equal(s.mana,5000);assert.equal(s.people.elara.mana,300);
});
test('Offscreen events have sources and consequences',()=>{
 let s=demo();s.place='market';advance(s,45);
 assert.equal(s.quest.visit,true);assert.ok(!JSON.stringify(s.log).includes('contract'));
 assert.equal(s.people.marcus.life.facts.at(-1).from,'nia');
 assert.ok(!s.people.darius.life.facts.length);
 advance(s,40);assert.equal(s.quest.taken,true);assert.ok(!s.quest.knownTaken);
 s=act(s,'Go to tavern');s=say(s,'Tell me about the debt','elara');assert.ok(s.quest.knownTaken);
 const other=demo();other.people.nia.life.contacts.marcus=20;advance(other,45);
 assert.ok(!other.people.marcus.life.facts.some(f=>f.from==='nia'));
});
test('Time advances to the minute, including midnight and schedule overrides',()=>{
 assert.equal(parseWait('Wait until 00:00',1182),258);assert.equal(parseWait('wait for 2 hours 20 min',0),140);
 const s=demo();advance(s,1440+52,false);assert.equal(day(s.time),2);assert.equal(clock(s.time),'8:34 PM');assert.equal(activity('nia',s.time,s)[1],'docks');
 advance(s,90);assert.equal(activity('nia',s.time,s)[1],'tavern');
});
test('All RPG quests reach both distinct endings, even with guaranteed failed first rolls',()=>{
 for(const preset of ['fantasy','modern','arcane','isekai'])for(const m of missions)for(const choice of [0,1]){
   const cfg=defaultConfig(preset);if(!cfg.magic&&m.genre==='Magic')continue;
   let s=buildScene(cfg,{...sceneDefaults(cfg),kind:m.key,romance:'off'});
   for(let i=0;i<12&&s.mission.step<3;i++){
    let t=suggestions(s)[s.mission.step===2?choice:0];s=play(s,t,()=>0).s;
   }
   assert.equal(s.mission.step,3,m.title);assert.equal(objective(s),choice?m.outB:m.outA);
 }
});
test('Pace, opting out, family and declining affect romantic behavior independently',()=>{
 for(const pace of ['off','natural','slow','bold']){
  const s=custom({romance:pace},cfg=>cfg.cast.elara.relation='friend');
  const a=run(s,['I like you','You are beautiful','I wink','I flirt','I love you']);
  if(pace==='off'){assert.equal(a.people.elara.affection,0);assert.ok(!a.people.elara.confessed);}
  else{
    if(pace==='slow')assert.ok(!a.people.elara.confessed);
    else assert.ok(a.people.elara.confessed);
    const rejected=run(a,['Just friends','I like you']);assert.equal(rejected.people.elara.affection,0);assert.ok(!rejected.people.elara.dating);
  }
 }
 const s=custom({},cfg=>cfg.cast.elara.relation='family');assert.equal(say(s,'I love you').people.elara.affection,0);
});
test('Every dere and arc can enter a scene and preserve its own options on reload',()=>{
 assert.equal(routeNames.length,66);assert.equal(dereNames.length,31);
 for(const [idx,arc] of routeNames.entries()){
   const s=custom({arcs:{elara:arc}},cfg=>{cfg.cast.elara.dere=dereNames[idx%dereNames.length];cfg.cast.guest0=extraPerson(0);});
   assert.equal(restore(s).scene.arcs.elara,arc);assert.ok(s.people.guest0.life);
 }
});
test('A corrupt save cannot replace a campaign',()=>{
 for(const breakIt of [s=>s.place='elsewhere',s=>s.config.cast.elara.portrait='bad',s=>s.time=-1,s=>s.config.player.age=12,s=>speople(s)]) {
   const s=demo();breakIt(s);assert.throws(()=>restore(s));
 }
 function speople(s){delete s.people.marcus;}
});
