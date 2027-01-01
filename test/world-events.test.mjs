import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,say,context} from './decision-scene.mjs';
import {activeTrail,drawEvent,rulesFor,saveRules,hunterLife,publicSign} from '../dist/world-events.js';
import {endIncident,onNewArrival} from '../dist/incidents.js';
import {beginCampaign,setPlayStyle,campaignSite} from '../dist/campaign.js';
import {hasNumber} from '../dist/connections.js';
import {stageTurn} from '../dist/engine.js';
import {snapshot} from '../dist/snapshot.js';
import {arrival,advance} from '../dist/world.js';
import {areas} from '../dist/rooms.js';

function street(preset='arcane',groups=[],hunters='signs'){
 const s=city({count:1,target:1000,preset,seed:77});
 s.turn=4;s.time=810;s.place='park';
 if(s.config.magic)Object.assign(s.config.player,{hidden:true,species:'Dragon',awareness:'aware',trueLook:'gleaming private-shape-381'});
 saveRules(s,{pace:'occasional',groups,hunters});
 return s;
}
function action(s,text){
 const r=stageTurn(s,{mode:'do',text},()=>.8,true);
 assert.equal(r.requests.length,0,'A world event may not submit a dialogue job.');
 return saved(r.s);
}
function seek(s){
 for(let i=0;i<500;i++,s.turn++){
   const item=drawEvent(s);
   if(item)return item;
 }
}
const start=()=>action(action(street(),'I transform'),'I return to human form');
test('Only a public sighting can start an evidence-based search. A hunter has a lead, not knowledge of a disguise.',()=>{
 let s=start();
 assert.equal(s.transformed,false);assert.equal(activeTrail(s).sign,'dragon');
 assert.equal(seek(snapshot(s)),undefined,'At least one hour must pass');
 s=action(s,'I wait 60 minutes');
 assert.ok(activeTrail(s).warned);assert.equal(s.incident,undefined);
 assert.match(s.log.at(-1).text,/dragon sighting/);
 assert.equal(Object.keys(s.people).length,1);
 const early=saved(s);early.time+=1439;assert.equal(seek(early),undefined);
 const expired=saved(s);advance(expired,hunterLife,false);assert.equal(saved(expired).hunterTrail,undefined);assert.equal(activeTrail(expired),null);assert.equal(seek(expired),undefined);
 const elsewhere=saved(s);elsewhere.hunterTrail.town='another-town';elsewhere.time+=1440;assert.equal(seek(elsewhere),undefined);
 s=action(s,'I wait 24 hours');
 const x=s.incident,id=x.actor;
 assert.equal(x.kind,'hunter');assert.equal(x.automatic,true);
 assert.equal(x.role,'Dragon hunter');assert.equal(s.hunterTrail,undefined);
 assert.equal(hasNumber(s,id),false);assert.ok(!s.people[id].knowsForm);
 const prompt=context(say(s,'What are you investigating?',true,id));
 assert.equal(prompt.incident.yourRole,'Dragon hunter');
 assert.match(prompt.incident.presentGoal,/no description of a person/);
 assert.doesNotMatch(JSON.stringify(prompt),/private-shape-381/);
 endIncident(s);assert.equal(saved(s).incidentLog[0].kind,'hunter');
});

test('Private homes, side rooms, thoughts, messages, and resting never roll an interruption or leave a public trail',()=>{
 let s=street();
 s.place='home';
 s=action(s,'I transform');assert.equal(activeTrail(s),null);
 s=action(s,'I return to human form');assert.equal(seek(s),undefined);
 s.place='tavern';s.room=areas(s)[1][0];
 s=action(s,'I transform');assert.equal(activeTrail(s),null);
 s=action(s,'I return to human form');delete s.room;
 s=stageTurn(s,{text:'(I transform into a dragon.)'}).s;
 s=stageTurn(s,{sms:{id:a,text:'I am a dragon.'}},()=>.6,true).s;
 assert.equal(activeTrail(s),null);
 const publicOnly=street();publicSign(publicOnly,true);
 assert.equal(activeTrail(publicOnly).sign,'spell');
 assert.doesNotMatch(JSON.stringify(activeTrail(publicOnly)),/Dragon|Ren|guest/i);
 const rest=start();assert.equal(action(rest,'I rest 60 minutes').hunterTrail.warned,undefined);
});
test('A successful public campaign binding leaves evidence but cannot interrupt the campaign objective',()=>{
 let s=street();setPlayStyle(s,'hybrid');beginCampaign(s,{story:'choir',path:'weaver'});
 assert.equal(s.place,campaignSite(s));
 for(const code of ['search','bind']){
    s=saved(stageTurn(s,{mode:'do',text:code,campaign:code},()=>.6,true).s);
 }
 assert.equal(s.hunterTrail.sign,'spell');
 s.time+=100;assert.equal(seek(s),undefined);
});
test('A lead can go cold or be dismissed. Patrols need a separate opt-in and cannot identify a passerby.',()=>{
 const s=street();assert.equal(seek(s),undefined);
 saveRules(s,{pace:'occasional',groups:[],hunters:'patrol'});
 const event=seek(s);assert.equal(event.trail.sign,'patrol');
 assert.doesNotMatch(event.notice,/dragon|Ren|guest/i);
 onNewArrival(s);assert.ok(activeTrail(s).warned);
 saveRules(s,{pace:'rare',groups:['robbery'],hunters:'off'});
 assert.equal(activeTrail(saved(s)),null);assert.equal(seek(s),undefined);
 const modern=street('modern',[],'patrol');modern.transformed=true;publicSign(modern);
 assert.equal(modern.hunterTrail,undefined);assert.equal(seek(modern),undefined);
});
test('Robbery is possible in ordinary life. Each choice is stable and protected scenes take priority.',()=>{
 const s=street('modern',['robbery'],'off');
 assert.equal(s.config.playStyle,'life');
 assert.equal(seek(s).kind,'knife');assert.deepEqual(drawEvent(s),drawEvent(saved(s)));
 const blocked=[
   x=>x.invite={},x=>x.trip={},x=>x.pending='request',x=>x.pendingCheck={},x=>x.pastime={},
   x=>x.phone={active:{mode:'call'}},x=>x.phone={active:{mode:'ring'}},
   x=>x.place='home',x=>x.place='tavern',x=>x.room='side',
   x=>x.scene={...x.scene,closed:true,until:x.time+30},
   x=>x.people[a].arrangements=[{place:x.place,depart:x.time-5,until:x.time+60,status:'confirmed'}],
   x=>x.incidentLog=[{kind:'lost',time:x.time-90}],
   x=>x.incidentLog=[{kind:'knife',time:x.time-1500}],
   x=>{for(let i=1;i<=64;i++)x.people['n'+i]={};}
 ];
 for(const edit of blocked){const x=snapshot(s);edit(x);assert.equal(drawEvent(x),undefined,String(edit));}
 const camp=street('modern',['robbery'],'off');setPlayStyle(camp,'hybrid');
 beginCampaign(camp,{story:'ferry',path:'envoy'});camp.place=campaignSite(camp);
 assert.equal(seek(camp),undefined);camp.campaign.paused=true;assert.ok(seek(camp));
 arrival(s);assert.equal(s.incident,undefined);
 arrival(s,true);assert.equal(s.incident.kind,'knife');assert.ok(saved(s).incident.actor);
 endIncident(s);assert.equal(seek(s),undefined);
});
test('Defaults preserve earlier settings. Custom options survive reload, filter correctly and reject invalid imports.',()=>{
 const s=street('modern');delete s.config.eventRules;
 assert.equal(rulesFor(saved(s)).pace,'manual');assert.equal(seek(s),undefined);
 s.incidentOptions={pace:'rare',scope:'danger'};
 const before=saved(s);assert.ok(rulesFor(before).groups.includes('robbery'));
 assert.equal(rulesFor(before).hunters,'off');
 const after=snapshot(before);saveRules(after,{pace:'rare',groups:['crime'],hunters:'off'});
 assert.ok(before.incidentOptions);assert.equal(before.config.eventRules,undefined);
 assert.equal(after.incidentOptions,undefined);
 assert.deepEqual(rulesFor(saved(after)).groups,['crime']);
 const catalog=new Set();
 for(let i=0;i<5000;i++){after.turn++;const hit=drawEvent(after);if(hit)catalog.add(hit.kind);}
 assert.deepEqual(catalog,new Set(['accusation','pickpocket','scam']));
 const x=street();
 for(const patch of [{pace:'always'},{groups:['magic','magic']},{groups:['knife']},{hunters:'anything'}]){
    const c=snapshot(x,{...x.config,eventRules:{...x.config.eventRules,...patch}});
    assert.throws(()=>saved(c));
 }
 for(const invalid of [{},{sign:'dragon',seen:x.time+1,town:'local'},{sign:'hidden',seen:10,town:'local'}])assert.throws(()=>saved({...x,hunterTrail:invalid}));
});
test('Chance is bounded in each mode. A scheduled story beats a random event.',async()=>{
 const {saveIdea,planIncident}=await import('../dist/incident-ideas.js');
 const s=street('modern',['robbery'],'off');
 for(const mode of ['life','adventure','hybrid']){
   setPlayStyle(s,mode);
   for(const [pace,rate] of [['manual',0],['rare',.04],['occasional',.14]]){
     s.config.eventRules.pace=pace;
     let total=0;
     for(s.turn=1;s.turn<=10000;s.turn++)if(drawEvent(s))total++;
     assert.ok(Math.abs(total/10000-rate)<.01,mode+' '+pace+' '+total);
   }
 }
 seek(s);
 const idea=saveIdea(s,'lost',{});
 planIncident(s,idea.key,s.place,'main');onNewArrival(s);
 assert.equal(s.incident.kind,'lost');
});
