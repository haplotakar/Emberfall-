// Cross-release replay on extracted Android assets. No network or stored
// player data. Use regular 0.3.20 for the original cross-release check,
// or pass --living as the fourth argument to compare two independent copies
// of 0.3.22 with Standard and Automatic and the new story systems enabled.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';

const [prior,trial,size='12000',lab]=process.argv.slice(2);
if(!prior||!trial||resolve(prior)===resolve(trial))
 throw Error('Pass separate regular-0.3.20 and hybrid asset directories, optionally a population and a Blood asset directory.');
globalThis.fetch=()=>{throw Error('Offline replay attempted a network request.');};
const target=Number(size);
async function edition(folder){
 const tools={};
 for(const name of ['world','settings','geography','scenes','store','population','engine','family','shared-past','plans','phone']){
    tools[name]=await import(pathToFileURL(resolve(folder,name+'.js')));
 }
 return tools;
}
const living=lab==='--living';
const editions=[await edition(prior),await edition(trial)];
if(lab&&!living)editions.push(await edition(lab));
const [regular,hybrid]=editions;
if(living){
  assert.equal(await regular.population.townEngine.ready,true);
  regular.population.townEngine.select('standard');
  hybrid.population.townEngine.select('auto');
}else assert.equal(regular.population.townEngine,undefined);
assert.ok(regular.population.validTarget(target));
assert.equal(await hybrid.population.townEngine.ready,true);
function seed(e){
 const {blankConfig,extraPerson}=e.settings,{generateWorld,fillWorld}=e.geography;
 const cfg=generateWorld(blankConfig('arcane'),fillWorld('arcane',{country:'Japan',city:'Tokyo',district:'Shinjuku',land:'A university district',people:'Nobody yet',household:'I live alone'}));
 cfg.player.name='Ren';cfg.player.age=23;cfg.populationSeed=4461;cfg.populationTarget=target;
 cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
 for(const [i,name] of ['Kaede Kuroda','Mio Ito','Jun Abe','Yui Hayashi','Haru Mori','Aya Aoki','Sora Kato'].entries()){
    cfg.cast['guest'+i]={...extraPerson(i),name,age:21+i,role:['Ceramics student','Bookseller','Archivist','Illustrator'][i%4],
       interest:['glazing teapots','local history','old maps','portraiture'][i%4],route:'nia',resides:false,
       relation:i===0?'partner':'friend',mainCharacter:i===0,sharedNumber:true,
       goal:['social','rest','duty','income'][i%4],routine:['day','home','late','traveler'][i%4],base:['work','market','landmark'][i%3]};
 }
 let s=e.scenes.buildScene(cfg,{...e.scenes.sceneDefaults(cfg),kind:'daily',title:'Two weeks before the festival',time:'08:00',
    place:'home',guests:[],romance:'natural',dynamic:'organic'},null,true);
 const daughter=e.family.familyCards(s.config)[0];
 const mother=e.family.generateRelative(s.config,daughter,'mother','family-replay');
 const past=e['shared-past'].generatePast(s.config,daughter,mother,21,'mother',112);
 s=e.family.addRelative(s,{anchor:daughter.worldKey,card:mother,address:'apartment',name:'Kuroda Apartment',role:'mother',past});
 s.id='festival';s.world='tokyo';s.savedAt=1780704000000;s.away='paused';
 return JSON.stringify(s);
}
let raw=seed(regular);
if(living){
 const s=open(regular,raw);
 const get=module=>import(pathToFileURL(resolve(prior,module+'.js')));
 const {saveIdea,runIdea}=await get('incident-ideas'),{beginIncident}=await get('incidents');
 const {newChat,inviteGroup}=await get('group-messages'),{handset}=await get('handset');
 (await get('community')).changeLife(s,{society:true,changes:true,gifts:true});
 const plan=saveIdea(s,'knife',{name:'Sora Mori',level:'normal'});
 const encounter=runIdea(s,plan.key,beginIncident);
 const resolved=regular.engine.play(s,{mode:'do',text:'Talk them down',incident:'talk'},()=>.82,false).s;
 assert.equal(resolved.incidentLog[0].result,'resolved');
 assert.equal(encounter.actor,resolved.incidentIdeas[0].opts.actor);
 handset(resolved).timing='life';
 newChat(resolved,'Tea club',['guest1','guest2','guest3']);
 inviteGroup(resolved,'g1','park',120);
 (await get('story-threads')).refreshThreads(resolved);
 raw=JSON.stringify(resolved);
}
function open(e,raw){
 const s=e.store.readSave(raw);e.settings.activate(s.config);return s;
}
const worlds=editions.map(e=>open(e,raw));
function match(items,label){
 for(let i=1;i<items.length;i++){
    if(isDeepStrictEqual(items[0],items[i]))continue;
    const key=Object.keys(items[0]).find(k=>!isDeepStrictEqual(items[0][k],items[i][k]));
    throw Error('Edition '+i+' diverged at '+label+' in '+key);
 }
}
const clock=worlds[0].time,times=editions.map(()=>0);
let steps=0,checks=0,reloads=0;
match(worlds,'opening');
for(let day=0;day<30;day++){
 const date=day*1440,appointment=day%5===0,home=day%10===0;
 if(appointment)for(const [i,e] of editions.entries()){
    const plan=e.plans.book(worlds[i],'guest0',{time:date+900,place:home?'home':'park',title:'Tea and sketches',from:'npc'});
    assert.equal(plan.kind,'confirmed',plan.error);
 }
 for(const minute of [1,2,30,120,360,438,480,600,720,960,1200,1440]){
    const end=clock+date+minute;
    for(let j=0;j<editions.length;j++){
       const i=(steps+j)%editions.length,s=worlds[i],t=performance.now();
       editions[i].world.advance(s,end-s.time,appointment);
       times[i]+=performance.now()-t;
       assert.equal(s.time,end);
    }
    match(worlds,'minute '+end);steps++;
    if(appointment&&minute===438){
       const prompts=editions.map((e,i)=>{
          const copy=structuredClone(worlds[i]);
          const plan=copy.people.guest0.arrangements.find(q=>q.time===date+900);
          assert.equal(e.world.activity('guest0',end,copy)[1],plan.place);
          if(home)return plan;
          assert.ok(e.phone.dial(copy,'guest0',true));
          const result=e.engine.play(copy,{text:'Where are you? I am at the garden.'},()=>.84,true);
          const body=JSON.parse(result.requests.find(q=>q.id==='guest0').prompt[1].content);
          assert.equal(body.currentMeeting.status,'waiting');return body;
       });
       match(prompts,'meeting '+day);checks++;
    }
 }
 if(day%6===5){
    for(const [i,e] of editions.entries())worlds[i]=open(e,JSON.stringify(worlds[i]));
    match(worlds,'reload '+day);reloads++;
 }
}
const s=worlds[1],status=hybrid.population.townEngine.status();
if(living){
 const first=regular.population.townEngine.status();
 assert.equal(first.bloodRuns,0);
 assert.ok(first.standardRuns>0&&s.community.events.length);
 assert.ok(s.phone.groups[0].invitation.present);
 assert.equal(s.incidentLog[0].result,'resolved');
 assert.equal(s.people[s.incidentLog[0].who].antagonist,true);
}
assert.equal(s.population.count,target);assert.equal(s.people.guest0.castTies.guest7.past.years,21);
assert.ok(status.bloodRuns>0&&status.standardRuns>0&&status.state==='ready');
console.log(JSON.stringify({days:30,steps,reloads,checks,target,cast:Object.keys(s.people).length,decisions:s.population.turns,
    meetings:s.population.meetings,engines:status,simulationMs:times.map(Math.round)}));
