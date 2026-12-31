// A fictional calendar month using release code straight out of two APKs.
// No synthetic activity is inserted in the unattended town. If requested,
// --calendar runs a separate timeline with predefined player appointments.
import {resolve,join} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
const [ref,trial,out,...opts]=process.argv.slice(2);
if(!ref||!trial||!out)throw Error('Pass the regular and Blood asset directories and an empty result directory.');
const opt=(key,def)=>opts.find(s=>s.startsWith('--'+key+'='))?.split('=')[1]??def;
const preset=opt('preset','arcane'),target=+opt('target','12000'),days=+opt('days','30'),day=1440;
const calendar=opts.includes('--calendar'),small=opts.includes('--fine');
const spread=opts.includes('--spread');
const workplaces=['work','market','landmark','market','park','tavern','tavern','park','work','landmark','work','docks'];
const modern=['modern','arcane'].includes(preset);
const io=(file,data)=>writeFileSync(join(out,file),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
mkdirSync(out,{recursive:true});
globalThis.fetch=()=>{throw Error('Unexpected network call');};
const load=async dir=>{
  const ed={};
  for(const name of ['world','settings','geography','names','scenes','store','cast-links','world-cast','residents','population','decision-log','memory','feelings','plans','commitments','connections','engine','phone','local-dialogue']){
     ed[name]=await import(pathToFileURL(resolve(dir,name+'.js')));
  }
  return ed;
};
const original=await load(ref),blood=await load(trial);
const {engineBuild,compiler,ledger}=await import(pathToFileURL(resolve(trial,'blood.js')));
const {backend}=await import(pathToFileURL(resolve(trial,'blood-town.js')));
assert.equal(backend(),'wasm');
const names=['Kaede Kuroda','Mio Ito','Kei Ito','Haru Mori','Aoi Mori','Nao Tanaka','Rin Sato','Sora Kato','Jun Abe','Aya Aoki','Yui Hayashi','Daichi Ueda'];
const cast=[
 ['Female',23,'Ceramics student','social','day','Glazing midnight-blue teacups','Wry','Dandere'],
 ['Female',24,'Bookseller','duty','day','Adventure novels and bookbinding','Gentle','Dandere'],
 ['Male',27,'Reporter','income','late','Night photography','Natural','Natural'],
 ['Male',31,'Illustrator','rest','home','Sketching railway stations','Wry','Natural'],
 ['Female',30,'Floral designer','social','day','Wildflowers','Gentle','Natural'],
 ['Female',26,'Baker','income','day','Sourdough and old recipes','Natural','Natural'],
 ['Female',24,'Barista','social','day','Roasting beans','Wry','Tsundere'],
 ['Male',25,'Violinist','duty','late','Busking in the park','Gentle','Natural'],
 ['Male',28,'Lab assistant','duty','day','Collecting minerals','Natural','Natural'],
 ['Female',29,'Architect','rest','home','Restoring wooden homes','Gentle','Natural'],
 ['Female',22,'Physics student','social','day','The northern lights','Wry','Natural'],
 ['Male',34,'Translator','income','traveler','Languages and travel','Natural','Natural']
];
const id=n=>'guest'+n,ids=names.map((_,i)=>id(i)),a=id(0),b=id(1),keptWords='The cobalt lantern is still under the old kiln.',reverseWords='Kaede is applying to an art school in Kyoto.';
const links=[
 [0,1,'childhood','They buried a tin of wishes on the roof.',keptWords,reverseWords],
 [1,2,'siblings','They grew up above a bakery.'],
 [3,4,'married','They exchanged rings by the river.'],
 [5,6,'coworkers','They opened a corner café together.'],
 [7,8,'rivals','They compete for the same rehearsal space.'],
 [9,0,'aware','','She saw Kaede’s work at a gallery.'],
 [10,11,'mentor','They met through an evening class.'],
 [6,0,'friends','They go to flea markets together.'],
 [2,8,'neighbors','They share a landing.']
];
function setup(e){
 const answers={country:'Japan',city:'Tokyo',district:'Shinjuku',land:modern?'A university district':'A port on a magic sea',
    people:'Nobody yet',household:'I live alone',job:'University studies as an adult',tension:'An approaching festival',season:'Spring'};
 const cfg=e.geography.generateWorld(e.settings.blankConfig(preset),e.geography.fillWorld(preset,answers));
 cfg.populationTarget=target;cfg.populationSeed=+opt('seed','4920723');cfg.romance='natural';cfg.encounters='off';cfg.dice='story';
 cfg.title=modern?'Thirty days in Shinjuku':'Thirty days by the sea';
 cfg.player.name='Ren Aoki';e.names.setGender(cfg.player,'Male');cfg.player.age=24;
 for(const [i,[gender,age,role,goal,routine,interest,style,dere]] of cast.entries()){
   const who=cfg.cast[id(i)]={...e.settings.extraPerson(i%3),worldKey:'month-person-'+i,name:names[i],age,role,goal,routine,interest,style,dere,
      personality:interest+'. '+['Patient with people, stubborn about work.','Curious and sociable.','Direct, thoughtful and very observant.'][i%3],
      route:'nia',resides:false,relation:i<3?'friend':'stranger',sharedNumber:modern&&i<3,base:spread?workplaces[i]:'work',
      mainCharacter:i<2,portrait:i===0?'anownia':i===1?'ribbon':''};
   e.names.setGender(who,gender);
 }
 const cl=e['cast-links'],cards=cl.editableCards(cfg);
 cl.copyLinks(cfg,cl.validateLinks(cl.withLinks(cards,links.map(([i,j,kind,shared='',knows='',knownBy=''])=>({
    from:cards[i].worldKey,to:cards[j].worldKey,kind,quiet:i===9,shared,knows,knownBy
 })))));
 const sc={...e.scenes.sceneDefaults(cfg),kind:'daily',title:calendar?'Meetings by the garden':'The festival month',time:'08:00',place:'home',
   opening:'The sound of wind chimes drifts through the open window. It is the first morning of the festival month.',
   guests:[],romance:'natural',dynamic:'organic'};
 const s=e.scenes.buildScene(cfg,sc,null,true);
 s.id='emberfall-month';s.world='emberfall-district';s.savedAt=1780704000000;s.away='paused';
 return s;
}
const seed=setup(blood),start=seed.time,initialCount=seed.population.count;
const active=(e,t)=>{e.settings.activate(t.config);return t;};
let left=active(original,structuredClone(seed)),right=active(blood,structuredClone(seed));
const report={preset,calendar,...(spread?{workplaces}:{}),backend:backend(),compiler,engineBuild,seed:seed.config.populationSeed,
  profile:seed.population.profile,days,target,named:ids.length,initialCount,start,steps:0,checkpoints:0,reloads:0,
  samples:[],events:[],plans:[],times:{blood:0,regular:0},noteChecks:0,detailedChecks:0,diagnostics:[]};
const equal=(x,y,what)=>{
 if(!isDeepStrictEqual(x,y)){
    const k=Object.keys(x).find(k=>!isDeepStrictEqual(x[k],y[k]));
    throw Error('Divergence at '+what+' '+k);
 }
};
const round=x=>Math.round(x*100)/100;
function saveFile(s,when){
 const e=blood;
 const bundle=e['world-cast'].bundleDefaults(s,e['world-cast'].initialCards(s.config));
 const raw=JSON.stringify(bundle);
 for(const t of [original,blood])t.store.readSave(raw);
 io(when+'.json',raw);
 return Buffer.byteLength(raw);
}
report.startBytes=saveFile(seed,'Start');
const total=(s,f)=>Object.values(s.people).reduce((n,p)=>n+f(p),0);
const turnCount=p=>p.life.decisions?.total||0,finished=p=>p.life.decisions?.finished||0;
const sum=xs=>xs.reduce((x,y)=>x+y,0);
const avg=xs=>round(sum(xs)/xs.length);
const distribution=xs=>({min:Math.min(...xs),avg:avg(xs),max:Math.max(...xs)});
const currentTies=s=>{
 const pairs={};
 for(const i of ids)for(const [j,x] of Object.entries(s.people[i].life.connections||{})){
    const twin=s.people[j].life.connections[i];
    assert.deepEqual(twin,x,'different memories of bond stage');
    if(i<j)pairs[i+'|'+j]=x.stage;
 }
 return pairs;
};
let prior=currentTies(right),firstTies=structuredClone(prior);
const slots=Object.fromEntries(ids.map(i=>[i,{locations:new Set(),tasks:new Set(),plans:0}]));
function checkConnections(s){
 const A=s.people[a],B=s.people[b];
 assert.equal(A.castTies[b].knows,keptWords);assert.equal(B.castTies[a].knows,reverseWords);
 for(const i of ids){
    const person=JSON.stringify(s.people[i]);
    if(i!==a)assert.ok(!person.includes(keptWords));
    if(i!==b)assert.ok(!person.includes(reverseWords));
 }
 assert.ok(B.life.connections.guest2.stage<4,'siblings became romantic');
 assert.ok(s.people.guest10.life.connections.guest11.stage<4,'mentor and student became romantic');
 assert.equal(s.people.guest3.life.partnerId,'guest4');
 assert.equal(s.people.guest4.life.partnerId,'guest3');
 for(const channel of [null,'text','call']){
    const info=blood['cast-links'].castKnowledge(s,{id:a,input:'Who is Mio Ito?',channel,witnesses:[a]});
    assert.equal(info[0].privateKnowledge,keptWords);
    const publicInfo=blood['cast-links'].castKnowledge(s,{id:a,input:'Who is Mio Ito?',channel:null,witnesses:[a,b]});
    assert.ok(!JSON.stringify(publicInfo).includes(keptWords));
    report.noteChecks++;
 }
}
function checkpoint(d){
 const s=right,pop=s.population;
 assert.equal(s.time,start+d*day);assert.equal(pop.now,s.time);
 assert.equal(pop.count,blood.population.expectedCount(pop,pop.now));
 equal(left,right,'day '+d);
 report.checkpoints++;checkConnections(s);
 const pairs=currentTies(s);
 for(const [pair,to] of Object.entries(pairs))if(to!==(prior[pair]||0)){
    report.events.push({day:d,pair:pair.split('|').map(k=>s.config.cast[k].name),from:prior[pair]||0,to});
 }
 prior=pairs;
 for(const i of ids){
    const p=s.people[i],x=p.life.decisions;
    if(x)assert.equal(sum(Object.values(x.counts)),x.total);
    const caps=blood.memory.memoryLimits(s.config.cast[i]);
    assert.ok(p.memories.length<=caps.recent&&(p.important?.length||0)<=caps.important);
    for(const f of Object.values(blood.feelings.feelings(s,i).meters))assert.ok(f>=0&&f<=100);
    report.detailedChecks++;
 }
 const totals=Array(8).fill(0);
 for(const stage of Object.values(pairs))totals[stage]++;
 const sample={elapsedDays:d,clock:s.time,population:pop.count,residentDecisions:pop.turns,
    residentMeetings:pop.meetings,castDecisions:total(s,turnCount),completedProjects:total(s,finished),
    knownPairs:Object.keys(pairs).length,stages:totals,memories:total(s,p=>p.memories.length+(p.older?.length||0)),
    phones:ids.filter(i=>blood.connections.hasNumber(s,i)).length,bytes:Buffer.byteLength(JSON.stringify(s))};
 if(d===0||d===1||d%7===0||d===days)console.log('Day',d,JSON.stringify(sample));
 report.samples.push(sample);io('progress.json',report);
}

checkpoint(0);
const compareEveryStep=opts.includes('--all-steps');
for(let d=1;d<=days;d++){
 const date=(d-1)*day;
 const test=calendar&&(d-1)%5===0;
 const meet=test&&(d-1)%10===0;
 if(test){
    for(const [e,s] of [[original,left],[blood,right]]){
       const plan=e.plans.book(s,a,{time:date+900,place:meet?'home':'park',title:meet?'Tea at home':'Coffee at the garden',from:'npc'});
       assert.equal(plan.kind,'confirmed',plan.error);
    }
 }
 const times=new Set([120,240,360,420,438,480,600,720,960,1200,1440]);
 if(small)for(let k=10;k<day;k+=10)times.add(k);
 let checkIn;
 for(const minute of [...times].sort((a,b)=>a-b)){
    const end=start+date+minute;
    const step=(e,s,which)=>{
       const t=performance.now();e.world.advance(s,end-s.time,test);report.times[which]+=performance.now()-t;
    };
    if(report.steps%2){
       step(blood,right,'blood');step(original,left,'regular');
    }else{
       step(original,left,'regular');step(blood,right,'blood');
    }
    report.steps++;
    if(compareEveryStep)equal(left,right,'minute '+end);
    if(test&&minute===438){
       const plan=right.people[a].arrangements.find(x=>x.time===date+900);
       const [,site,activity]=blood.world.activity(a,right.time,right);
       checkIn={time:right.time,site,activity,scheduled:plan.place,status:plan.status};
       assert.equal(site,plan.place);assert.equal(plan.status,meet?'kept':'confirmed');
       // Probe a copy at 3:18 without sending a paid call or changing the
       // underlying scenario, including the next reload and appointment.
       if(!meet&&modern){
          const check=(e,t)=>{
             const copy=structuredClone(t);
             assert.ok(e.phone.dial(copy,a,true));
             const next=e.engine.play(copy,{text:"Where are you? It's 3:18 already. Are you at the garden?"},()=>.84,true);
             const body=JSON.parse(next.requests.find(r=>r.id===a).prompt[1].content);
             assert.equal(body.currentMeeting.status,'waiting');
             assert.equal(body.currentMeeting.minutes,18);
             assert.equal(body.place,t.config.locations.park);
             assert.equal(body.currentMeeting.at,body.place+' · '+body.room);
             const local=e['local-dialogue'].localDialogue(body,'').body;
             assert.ok(local.yourReality.includes(body.currentMeeting.at));
             return {at:body.currentMeeting.at,room:body.room,status:body.currentMeeting.status,
               minutes:body.currentMeeting.minutes,modelPlace:body.place,modelEvent:body.event,
               spot:local.meetingSpot,localFact:local.yourReality};
          };
          checkIn.probe=check(blood,right);
          equal(checkIn.probe,check(original,left),'3:18 call');
       }
    }
    for(const i of ids){
       const [,loc,task]=blood.world.activity(i,right.time,right);
       if(loc)slots[i].locations.add(loc);slots[i].tasks.add(task);
    }
 }
 if(test){
    const plan=right.people[a].arrangements.find(x=>x.time===date+900);
    assert.equal(plan.status,meet?'kept':'missed');
    report.plans.push({elapsedDay:d,checkIn,arrival:plan.arrival,scheduled:plan.time,end:plan.until,status:plan.status});
 }
 checkpoint(d);
 if(d%7===0||d===days){
    // Take each save through its own app's import and validation path.
    const old=left.time;
    left=active(original,original.store.readSave(JSON.stringify(left)));
    right=active(blood,blood.store.readSave(JSON.stringify(right)));
    equal(left,right,'reload '+d);assert.equal(old,right.time);checkConnections(right);report.reloads++;
 }
}
report.endBytes=saveFile(right,'After');
const p=right.population;
const summary={all:0,stages:Array(8).fill(0),ranks:[0,0,0,0],skills:[],morale:[],energy:[],ages:[],studentAges:[],highlights:0,oldest:0,workingCash:[],visits:0,unmatched:0,worked:0};
for(const g of Array.from({length:120},(_,g)=>g)){
 const bytes=Buffer.from(p.pages[g],'base64');
 for(let at=0;at<bytes.length;at+=24){
    const n=g+(at/24)*120;
    if(n>=p.count||p.linked[n])continue;
    summary.all++;
    const bits=blood.population.residentSeed(p,n),job=blood.population.profession(bits,p.profile),age=blood.population.ageOf(bits,job);
    assert.ok(age>=18&&age<=55);summary.ages.push(age);if(job===blood.population.student)summary.studentAges.push(age);
    const rank=bytes[at+20],stage=bytes[at+21],peer=blood.population.peerOf(n);
    summary.ranks[rank>=180?3:rank>=70?2:rank>=20?1:0]++;
    summary.stages[stage]++;summary.energy.push(bytes[at]);summary.workingCash.push(bytes[at+1]+256*bytes[at+2]);
    summary.morale.push(bytes[at+3]);summary.skills.push(bytes[at+4]);summary.visits+=bytes[at+22];
    if(rank)summary.worked++;
    if(peer<p.count&&!p.linked[peer]&&stage!==bytes[Math.floor(peer/120)*24+21])summary.unmatched++;
    for(let j=Math.floor((p.now-(p.now-g+120)%120)/day);j>=0&&j>=Math.floor((p.now-(p.now-g+120)%120)/day)-7;j--){
       const code=bytes[at+12+j%8];
       if(!code)continue;
       const when=j*day+(code>>>4)*120+g;
       if(when<=p.now&&when>=blood.population.arrivalTime(p,n)&&p.now-when<10080){
          summary.highlights++;summary.oldest=Math.max(summary.oldest,p.now-when);
       }
    }
 }
}
assert.equal(summary.all,p.count-Object.keys(p.linked).length);
const details=Object.entries(right.people).map(([key,v])=>{
 const rec=v.life.decisions,hist=[...blood['decision-log'].decisionHistory(right,key)];
 const social=hist.filter(x=>x.peer);
 const actions=Object.entries(rec.counts).sort((x,y)=>y[1]-x[1]);
 const first=hist.find(x=>x.completed);
 const item=slots[key];
 const streaks=[];
 for(const x of hist){
    if(x.code===streaks.at(-1)?.code)streaks.at(-1).len++;
    else streaks.push({code:x.code,len:1});
 }
 const when=first?.time;
 const privacy=JSON.stringify(v).includes(keptWords)||JSON.stringify(v).includes(reverseWords);
 return {name:right.config.cast[key].name,job:right.config.cast[key].role,decisions:rec.total,finished:rec.finished,
    recentActions:hist.length,distinct:Object.keys(rec.counts).length,common:actions.slice(0,3).map(([k,n])=>[blood['decision-log'].actions.get(+k)?.action||k,n]),
    repeat:Math.max(0,...streaks.map(x=>x.len)),interactions:social.length,people:new Set(social.map(x=>x.peer)).size,
    relationships:Object.values(v.life.connections||{}).map(x=>x.stage),places:[...item.locations],taskCount:item.tasks.size,
    startCash:seed.people[key].life.money,cash:v.life.money,startEnergy:seed.people[key].life.energy,energy:v.life.energy,
    archive:v.older?.length||0,important:v.important?.length||0,recent:v.memories.length,
    lastProject:first?{time:when,outcome:first.result,action:first.title,topic:first.topic}:null,
    lastConversation:social[0]?{time:social[0].time,action:social[0].title,target:social[0].person}:null,
    privateNote:privacy};
});
Object.assign(report,{end:right.time,matched:true,initialTies:firstTies,finalTies:prior,
   details,summary:{population:summary.all,stages:summary.stages,ranks:summary.ranks,age:distribution(summary.ages),
      studentAge:summary.studentAges.length?distribution(summary.studentAges):null,students:summary.studentAges.length,
      money:distribution(summary.workingCash),morale:distribution(summary.morale),energy:distribution(summary.energy),skills:distribution(summary.skills),
      worked:summary.worked,highlights:summary.highlights,oldest:summary.oldest,unmatched:summary.unmatched},
   ledger:{...ledger}});
const census=blood.residents.census(right);
assert.equal(census.all.count,p.count);
report.zones=Object.fromEntries(Object.entries(census.zones).map(([k,x])=>[k,{count:x.count,meanAge:blood.residents.mean(x)}]));
for(const n of [0,24,293,333,548,p.count-4]){
 const actual=blood.population.stateAt(p,n);
 assert.ok(actual.highlights.every(h=>h.time<=right.time&&h.time>right.time-10080));
}
if(summary.unmatched)report.diagnostics.push('Non-reciprocal background ties: '+summary.unmatched);
for(const x of details)if(x.taskCount<3||x.places.length<2)report.diagnostics.push(x.name+' has little schedule variation');
io('month.json',report);
io('daily.csv',Object.keys(report.samples[0]).filter(k=>k!=='stages').join(',')+'\n'+report.samples.map(row=>Object.entries(row).filter(([k])=>k!=='stages').map(([,v])=>v).join(',')).join('\n')+'\n');
console.log('Matched',report.steps,'steps and',report.checkpoints,'daily states with',report.reloads,'reloads',JSON.stringify(report.times));
console.log('Population',JSON.stringify(report.summary));
console.log('Diagnostics',JSON.stringify(report.diagnostics));
