import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b,say,context} from './decision-scene.mjs';
import {stageTurn,resolveCheck} from '../dist/engine.js';
import {campaigns} from '../dist/campaign-book.js';
import {beginCampaign,setPlayStyle,playStyle,campaignCommand,campaignContext,campaignMoves,
  campaignSite,campaignView,availablePaths,degree,chooseCompanion} from '../dist/campaign.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {decide,stepTrip} from '../dist/journey.js';
import {arrival,travel} from '../dist/world.js';
import {snapshot} from '../dist/snapshot.js';
import {dial} from '../dist/phone.js';

const scene=(preset='modern')=>city({count:2,target:1000,seed:284,guests:[a],preset});
function start({preset='modern',style='hybrid',story='ferry',path='envoy',difficulty='standard',partner=null}={}){
 const s=scene(preset);
 setPlayStyle(s,style);
 beginCampaign(s,{story,path,difficulty,partner});
 return saved(s);
}
const move=(s,code)=>campaignMoves(s).find(m=>m.code===code);
function take(s,code,face=16){
 const m=move(s,code);
 assert.ok(m,'Expected '+code+' at '+campaignView(s)?.objective+' among '+campaignMoves(s).map(k=>k.code));
 const original=JSON.stringify(s.campaign);
 const result=stageTurn(s,{text:m.label,mode:'do',campaign:m.code},()=>.76,true);
 assert.equal(result.requests.length,0);
 assert.equal(JSON.stringify(s.campaign),original);
 const next=saved(result.s);
 if(!result.waiting)return next;
 const resolved=resolveCheck(next,face,()=>assert.fail('Manual roll used random numbers'),true);
 assert.equal(resolved.requests.length,0);
 return saved(resolved.s);
}
const fight=options=>take(take(start(options),'travel'),'search');

test('Old worlds keep their current relationships. A continuation inherits a campaign, a fresh scene starts empty.',()=>{
 const s=scene();delete s.config.playStyle;
 const before=saved(s),next=snapshot(before);
 assert.equal(playStyle(before),'life');
 assert.throws(()=>beginCampaign(before,{story:'seal',path:'scout'}),/Adventure/);
 assert.throws(()=>setPlayStyle(before,'toString'));
 setPlayStyle(next,'adventure');assert.equal(playStyle(before),'life');
 beginCampaign(next,{story:'seal',path:'scout'});
 assert.throws(()=>beginCampaign(next,{story:'choir',path:'envoy'}),/already/);
 assert.equal(before.campaign,undefined);
 const follow=saved(buildScene(next.config,{...sceneDefaults(next.config,true),playStyle:'hybrid'},next,true));
 assert.deepEqual(follow.campaign,next.campaign);assert.equal(follow.config.playStyle,'hybrid');
 assert.equal(follow.people[a].relation,before.people[a].relation);
 assert.equal(follow.config.romance,before.config.romance);
 const fresh=saved(buildScene(next.config,sceneDefaults(next.config),next,true));
 assert.equal(fresh.campaign,undefined);assert.equal(fresh.config.playStyle,'adventure');
});

for(const [i,story] of Object.keys(campaigns).entries()){
 for(const choice of [0,1]){
   const preset=['modern','arcane','fantasy','isekai'][(i*2+choice)%4];
   test(story+' · '+preset+' · peaceful route and ending '+choice+' survive a save after every action',()=>{
     let s=start({story,preset,style:choice?'adventure':'hybrid',difficulty:choice?'perilous':'standard'});
     const before=s.coins,count=s.bag.tonic||0,book=campaigns[story];
     for(let chapter=0;chapter<book.acts.length;chapter++){
       let v=campaignView(s);
       assert.equal(v.xp,chapter*100);assert.equal(v.level,chapter+1);
       assert.equal(v.trust,choice?0:chapter);assert.equal(v.armor,choice?chapter:0);
       if(!v.here)s=take(s,'travel');
       v=campaignView(s);
       assert.ok(v.here);assert.ok(s.log.some(x=>x.text===v.opening));
       if(chapter)assert.ok(v.opening.includes(book.acts[chapter].echo[choice]));
       s=take(s,choice?'scout':'search');
       assert.equal(campaignView(s).xp,chapter*100+25);
       let steps=0;
       while(s.campaign.phase!=='choice'&&steps++<24){
         const m=['recover','appeal','maneuver','guard','end'].find(code=>move(s,code));
         s=take(s,m);
       }
       assert.equal(campaignView(s).xp,chapter*100+75);
       s=take(s,'choose'+choice);
       assert.ok(s.journal.some(x=>x.text===book.acts[chapter].choices[choice][1]));
     }
     assert.equal(s.campaign.phase,'complete');assert.deepEqual(s.campaign.decisions,[choice,choice,choice]);
     assert.equal(s.bag.tonic,count+1);assert.equal(s.coins,before+30);
     assert.equal(campaignView(s).xp,300);assert.deepEqual(campaignMoves(s),[]);
     assert.ok(!s.log.some(x=>x.who==='roll'));
     beginCampaign(s,{story:'choir',path:'vanguard'});
     assert.equal(campaignView(s).xp,0);assert.equal(saved(s).bag.tonic,count+1);
   });
 }
}

test('Four degrees include natural one and twenty without skipping a degree',()=>{
 assert.deepEqual([3,4,12,13,22,23].map(total=>degree(10,total-10,13)),[0,1,1,2,2,3]);
 assert.equal(degree(1,12,13),1);assert.equal(degree(1,22,13),2);
 assert.equal(degree(20,-8,13),2);assert.equal(degree(20,-17,13),1);
});

test('Negative repeated strikes survive a pending manual roll. A preview cannot mutate the fight.',()=>{
 let s=fight({path:'scout'});s.config.dice='ask';
 s=take(s,'strike',5);s=take(s,'strike',9);
 const initial=snapshot(s);
 assert.equal(move(s,'strike').check.bonus,-5);
 const staged=stageTurn(s,{text:'/strike',mode:'say'},()=>assert.fail('Preview consumed a roll'),true);
 assert.ok(staged.waiting);assert.equal(staged.requests.length,0);
 const next=saved(staged.s);assert.deepEqual(next.campaign,initial.campaign);
 assert.equal(next.time,initial.time);assert.equal(next.hp,initial.hp);assert.equal(next.turn,initial.turn);
 assert.equal(next.pendingCheck.campaignMove,'strike');assert.equal(next.pendingCheck.bonus,-5);
 assert.throws(()=>resolveCheck(next,0),/whole number/);
 assert.throws(()=>resolveCheck({...next,pendingCheck:{...next.pendingCheck,campaignMove:'appeal'}},20),/changed/);
 const result=resolveCheck(next,20);
 assert.equal(result.s.log.filter(r=>r.die===20).length,1);
 assert.equal(result.s.log.find(r=>r.die===20).degree,'Critical success');
 assert.equal(result.s.campaign.fight.round,2);
 assert.equal(result.s.campaign.fight.actions,3);
 assert.equal(result.s.campaign.fight.strikes,0);
 assert.throws(()=>resolveCheck(result.s,20),/No roll/);
 assert.equal(result.before.pendingCheck,undefined);assert.deepEqual(result.before.campaign,initial.campaign);
});

test('Automatic checks consume one roll. Damage, retreat, recovery, protection and study have real costs.',()=>{
 let s=fight({path:'scout'}),calls=0;
 s.config.dice='auto';s.hp=1;
 const lost=stageTurn(s,{text:'/strike'},()=>{calls++;return 0;},true);
 assert.equal(calls,1);assert.equal(lost.requests.length,0);
 s=saved(lost.s);assert.equal(s.campaign.phase,'recover');assert.equal(s.hp,1);
 const now=s.time;
 s=take(s,'recover');assert.equal(s.time,now+60);assert.equal(s.campaign.fight.left,6);
 s=take(s,'mend');assert.equal(s.campaign.kits,1);assert.equal(s.hp,10);
 s=take(s,'guard');assert.equal(campaignView(s).incoming,0);assert.equal(move(s,'guard'),undefined);
 s=take(s,'study');assert.equal(s.hp,10);assert.equal(s.campaign.fight.focus,4);
 s=take(s,'study');assert.equal(s.campaign.fight.focus,8);assert.equal(move(s,'study'),undefined);
 s=take(s,'strike');assert.equal(s.campaign.fight.focus,0);
 assert.equal(take(s,'fallBack').campaign.phase,'recover');
});

test('Travelling with a companion and using the regular map open exactly the same clue once. Aid requires presence.',()=>{
 let s=start({partner:a});
 assert.throws(()=>chooseCompanion(s,b),/familiar/);
 assert.equal(campaignContext(s,a),undefined);
 s=take(s,'together');assert.ok(s.invite);
 assert.deepEqual(campaignMoves(s),[]);
 assert.ok(decide(s,true));if(s.trip)stepTrip(s,true);
 const intro=campaignView(s).opening;
 arrival(s,true);
 assert.equal(s.log.filter(x=>x.text===intro).length,1);
 const solo=start();travel(solo,campaignSite(solo));assert.equal(solo.log.filter(x=>x.text===intro).length,1);
 s=take(s,'scout');
 assert.equal(campaignContext(s,a).ally,true);assert.equal(campaignContext(s,b),undefined);
 const sent=context(say(s,'What do you make of them?'));
 assert.equal(sent.campaign.chapter,campaignView(s).act.name);
 assert.ok(!JSON.stringify(sent.campaign).includes(campaignView(s).act.reveal));
 s=take(s,'aid');assert.equal(s.campaign.fight.left,5);assert.equal(move(s,'aid'),undefined);
 travel(s,'home');assert.equal(campaignContext(s,a),undefined);
 assert.equal(move(s,'strike'),undefined);assert.ok(move(s,'travel'));
});

test('Magic follows world and identity rules and is charged only on a committed move',()=>{
 assert.equal(availablePaths(scene()).weaver,undefined);
 const hidden=scene('isekai');
 Object.assign(hidden.config.player,{species:'Dragon',hidden:true,awareness:'unaware'});
 assert.equal(availablePaths(hidden).weaver,undefined);
 hidden.nature={player:'aware'};assert.ok(availablePaths(hidden).weaver);
 const s=fight({path:'weaver',preset:'fantasy'});
 s.config.dice='ask';const mana=s.mana;
 const wait=stageTurn(s,{text:'/bind'});assert.ok(wait.waiting);
 assert.equal(wait.s.mana,mana);assert.equal(wait.s.campaign.fight.actions,3);
 const bound=resolveCheck(saved(wait.s),9).s;
 assert.equal(bound.mana,mana-5);assert.equal(bound.campaign.fight.actions,1);assert.equal(bound.campaign.fight.left,1);
 assert.equal(move(bound,'bind'),undefined);
 s.mana=0;assert.equal(move(s,'bind'),undefined);
 s.config.laws.cost='coin';const cost=s.coins;
 const paid=take(s,'bind',9);assert.equal(paid.coins,cost-1);
 s.config.laws.cost='fatigue';s.hp=1;assert.equal(move(s,'bind'),undefined);
 s.config.laws.cost='free';s.hp=10;s.config.laws.source='runes';
 const runes=take(s,'bind');assert.equal(runes.time,s.time+5);assert.equal(runes.campaign.fight.left,1);
 s.config.laws.source='pact';
 assert.equal(take(s,'bind',1).hp,s.hp-2);
});

test('A private thought, ordinary chat, a phone call and downtime spend no actions',()=>{
 const s=fight();
 for(const text of ['I strike','(I strike)','*I strike* or should I wait?','How about a strike?'])assert.equal(campaignCommand(s,text,'say'),undefined);
 assert.equal(campaignCommand(s,'/strike','think'),undefined);
 assert.equal(campaignCommand(s,'*I guard*','say'),'guard');
 assert.equal(campaignCommand(s,'I guard.','do'),'guard');
 const turn=stageTurn(s,{text:'(Maybe I should guard.)'});
 assert.deepEqual(turn.s.campaign,s.campaign);
 const copy=snapshot(s);assert.ok(dial(copy,a,true));assert.equal(copy.phone?.active?.mode,'call');
 assert.deepEqual(campaignMoves(copy),[]);assert.equal(campaignCommand(copy,'/strike','say'),undefined);
 s.campaign.paused=true;assert.deepEqual(campaignMoves(saved(s)),[]);
 s.campaign.paused=false;setPlayStyle(s,'life');assert.deepEqual(campaignMoves(saved(s)),[]);
 setPlayStyle(s,'hybrid');assert.equal(move(saved(s),'strike').cost,1);
});

test('Reject impossible campaign state and stale imported actions',()=>{
 const s=fight();
 for(const edit of [
   x=>x.config.playStyle='constructor',x=>x.campaign.story='missing',x=>x.campaign.partner='visitor000',
   x=>x.campaign.witnesses=[a,a],x=>x.campaign.decisions.push(2),x=>x.campaign.phase='complete',
   x=>x.campaign.fight.actions=0,x=>x.campaign.fight.guard=true,x=>x.campaign.fight.left=7,x=>x.campaign.fight.focus=99,
   x=>x.campaign.fight.round=-1,x=>x.campaign.kits=-1,x=>x.campaign.path='prototype'
 ]){
   const next=snapshot(s,{...s.config});edit(next);
   assert.throws(()=>saved(next));
 }
 s.config.dice='ask';
 const pending=stageTurn(s,{text:'Strike',campaign:'strike',mode:'do'}).s;
 pending.pendingCheck.turn.campaign='choose0';assert.throws(()=>saved(pending));
});
