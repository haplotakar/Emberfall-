import test from 'node:test';
import assert from 'node:assert/strict';
import {play,stageTurn,resolveCheck} from '../dist/engine.js';
import {pose,solid} from '../dist/dice.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {mapmakerExample,demo} from './legacy.mjs';
import {readSave} from '../dist/store.js';
import {defaultConfig,activate,newStory,extraPerson} from '../dist/settings.js';
import {advance,activity,present} from '../dist/world.js';
import {respond,replaceLine,portraitPrompt} from '../dist/provider.js';
import {mayCast,seenForm} from '../dist/magic.js';
import {alternateTake} from '../dist/dialogue.js';
import {worldQuestions,sceneNotes,personalityQuestions,speciesQuestions,castQuestions,arcQuestions,magicQuestions} from '../dist/questions.js';
const restore=s=>readSave(JSON.stringify(s));
const chat=(s,text,target)=>play(s,{text,target},()=>.95);
const start=(prefs={},setup=()=>{})=>{
  const cfg=defaultConfig();setup(cfg);return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',...prefs});
};
test('The software 3D renderer lands on the chosen side for all polyhedra',()=>{
  for(const n of [4,6,8,10,12,20]){
    assert.equal(solid(n).length,n);
    for(let k=1;k<=n;k++){
      const f=pose(n,k,1).sort((a,b)=>b.normal[2]-a.normal[2])[0];
      assert.equal(f.value,k);
      assert.ok(f.vertices.length>=3&&f.radius>.1&&Number.isFinite(f.center[0]));
    }
  }
});
test('Preview, reload and one physical d20 charge exactly once',()=>{
  let s=demo();s.config.dice='ask';
  const snapshot=JSON.stringify(s);
  const turn=stageTurn(s,{text:'*I cast light* (A private memory.)'},()=>assert.fail('Unrequested randomness'));
  assert.ok(turn.waiting);assert.equal(JSON.stringify(s),snapshot);
  assert.equal(s.mana,100);assert.equal(s.turn,0);assert.equal(s.time,1182);
  s=restore(turn.s);
  for(const v of [0,21,-1,2.5,'',NaN,Infinity])assert.throws(()=>resolveCheck(s,v));
  assert.throws(()=>stageTurn(s,{text:'*I mess with the state*'}));
  advance(s,120);assert.equal(s.time,1182);
  const result=resolveCheck(s,15);
  assert.equal(result.s.mana,95);assert.equal(result.s.time,1183);assert.equal(result.s.turn,1);
  assert.equal(result.s.log.filter(e=>e.die).length,1);assert.equal(result.s.log.find(e=>e.die).die,15);
  assert.equal(result.s.log.find(e=>e.die).bonus,4);assert.equal(result.s.pendingCheck,undefined);
  assert.ok(!JSON.stringify(result.s.people).includes('private memory'));assert.ok(!JSON.stringify(result.requests).includes('private memory'));
  const x=result.requests[0];
  const alt=alternateTake(result.s,{base:x.row.text,id:x.id,fixed:true},1);
  replaceLine(result.s,x,alt);
  assert.equal(result.s.mana,95);assert.equal(result.s.time,1183);assert.equal(result.s.log.at(-1).text,alt);
  assert.throws(()=>resolveCheck(result.s,4));
});
test('Automatic, explicit, story and no-cost rolls stay distinct',()=>{
  const s=demo();
  for(const a of ['Hello','(I cast light)','I jump over the wall','*I smile* Good morning.'])assert.ok(!stageTurn(s,{text:a}).waiting);
  for(const a of ['*I cast light*','*I leap over a fence*','*I bluff with a story*','*I sneak past a guard*'])assert.ok(stageTurn(s,{text:a}).waiting);
  for(const n of [4,6,8,10,12,20,100]){
    const t=stageTurn(s,{text:'Roll d'+n,mode:'do'},()=>.9999);assert.equal(t.s.log.at(-1).die,n);assert.equal(t.s.time,s.time);
  }
  s.config.dice='auto';
  const t=stageTurn(s,{text:'*I cast light*'},()=>0);assert.equal(t.s.log.find(r=>r.die).ok,false);assert.equal(t.s.mana,95);
  s.config.dice='story';
  const u=stageTurn(s,{text:'*I cast light*'},()=>assert.fail());assert.ok(!u.s.log.some(r=>r.die));assert.equal(u.s.mana,95);
});
test('A spell after a manual roll and a jump spends mana once and retains all three rolls',()=>{
  const spell=stageTurn(demo(),{text:'*I cast a light spell*'}).s;
  const jump=stageTurn(resolveCheck(restore(spell),16).s,{text:'*I jump over a fallen log*'}).s;
  for(let first=1;first<=20;first++){
    const before=resolveCheck(jump,first).s;
    before.config={...before.config,dice:'auto',animateDice:false};
    for(let second=1;second<=20;second++){
      const {s}=stageTurn(before,{text:'*I cast another light spell*'},()=>(second-.5)/20);
      assert.equal(s.mana,90);
      assert.deepEqual(s.log.filter(r=>r.die).map(r=>r.die),[16,first,second]);
      assert.equal(s.turn,3);
    }
  }
});
test('Private scenes take priority over a competing off-screen plan',()=>{
  let s=start({time:'16:00',place:'docks',closed:true,guests:['nia']});
  assert.deepEqual(present(s),['nia']);assert.equal(activity('marcus',s.time,s)[1],null);
  advance(s,90);assert.equal(activity('marcus',s.time,s)[1],'market');
  s=mapmakerExample();assert.deepEqual(present(s),['guest0']);assert.equal(restore(s).config.cast.guest0.portrait,'ribbon');
  assert.ok(chat(s,'When did you find your map?').s.log.at(-1).text.includes('Two years ago'));
});
test('New scenes carry knowledge but do not reuse the previous dialogue or trigger its deadline',()=>{
  const s=chat(demo(),'Hello again!').s;
  s.lastReply={id:'elara',index:1};s.pending='old-ticket';
  const scene=buildScene(s.config,{...sceneDefaults(s.config,true),place:'market',time:'same'},s);
  assert.equal(scene.lastReply,undefined);assert.equal(scene.pending,undefined);assert.ok(scene.quest.free);
  advance(scene,120);assert.ok(!scene.quest.visit);assert.ok(!scene.people.elara.memories.some(m=>m.text.includes('lays a contract')));
  assert.ok(scene.people.elara.memories.some(m=>m.text.includes('Hello again!')));
});
test('World, secrecy and romance answers change behavior and relevant prompts',()=>{
  const s=start({arcs:{elara:'Childhood friends to lovers'},arcAnswers:{elara:{shared:'Our silver treehouse',first:'They fall first'}},arcNotes:{elara:'A reunion at midnight'}},cfg=>{
    cfg.magicAnswers={users:'Only the player'};
    Object.assign(cfg.player,{hidden:true,species:'Dragon',form:'Human',knows:'My family'});
    cfg.cast.marcus.relation='family';
  });
  assert.equal(seenForm(s,'elara').nature,'Human');assert.equal(seenForm(s,'marcus').nature,'Dragon');
  assert.ok(!mayCast(s.config,s.config.cast.elara));assert.ok(mayCast(s.config,s.config.player));
  assert.ok(s.people.elara.affection>=16);
  const t=chat(s,'Do you remember our childhood?','elara');
  assert.ok(t.s.log.at(-1).text.includes('Our silver treehouse'));assert.ok(JSON.stringify(t.requests[0].prompt).includes('A reunion at midnight'));
  assert.ok(!JSON.stringify(chat(s,'Hello Marcus','marcus').requests).includes('Our silver treehouse'));
});
test('Unambiguous character addressing and true-form privacy',()=>{
  const s=start({},cfg=>Object.assign(cfg.player,{species:'Dragon',hidden:true,form:'Human',knows:'Nobody'}));
  let a=chat(s,'Hi, Marcus!');assert.equal(a.requests[0].id,'marcus');
  let b=chat(a.s,'*whisper* I am a dragon.','elara').s;assert.ok(b.people.elara.knowsForm);assert.ok(!b.people.marcus.knowsForm);
  let c=chat(b,'Welcome, Elara.');assert.equal(c.requests[0].id,'elara');
});
test('Regeneration replaces earlier private lines even after a save-load cycle',()=>{
  const t=chat(demo(),'*whisper* I was here last night','elara');
  const r=t.requests[0],s=restore(t.s);
  let ref={id:r.id,index:t.s.log.indexOf(r.row),witnesses:r.witnesses};
  replaceLine(s,ref,'“I promise to keep the lantern lit.”');
  const restored=restore(s);
  replaceLine(restored,ref,'“I’ll keep the candle burning.”');
  assert.ok(!JSON.stringify(restored.people).includes('keep the lantern lit'));
  assert.ok(restored.people.elara.important.some(m=>m.text.includes('keep the candle burning')));
  assert.ok(!JSON.stringify(restored.people.marcus).includes('keep the candle burning'));
});
test('Prompts include the requested art framing, character and style',()=>{
  const cfg=mapmakerExample().config;
  const c=cfg.cast.guest0;
  assert.match(portraitPrompt(cfg,c,true),/red ribbon/);
  assert.match(portraitPrompt(cfg,c,true),/full body/);
  assert.match(portraitPrompt(cfg,c),/Shōjo/);
  assert.doesNotMatch(portraitPrompt(cfg,c,true),/headshot/);
});
import {resolveChoices} from '../dist/questions.js';
test('Every guided type offers several possible responses, including an open custom path in the UI',()=>{
  const pages=[...['modern','arcane','fantasy','isekai'].map(worldQuestions),magicQuestions(),castQuestions('Half-elf','Liora'),speciesQuestions('Dragon'),personalityQuestions('Dandere'),arcQuestions('Childhood friends to lovers')];
  for(const page of pages)for(const item of page)assert.ok(resolveChoices(item,{}).length>=2);
  assert.equal(sceneNotes({setup:'The hills are on fire',complication:'Nothing, let it unfold'}),'The hills are on fire.');
});
