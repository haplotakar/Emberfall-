import {core,decode64 as decode} from './blood.js';
import {advanceTown,previewPage} from './blood-town.js';
import {tradeLimits,validProfile,worldProfile} from './city-profile.js';
// The city clock runs only as game time advances. IDs and innate traits are
// fixed by the world seed. A page contains residents whose next decisions
// fall in the same minute. Unchanged pages can be shared across rewinds.
// A blank page represents the deterministic opening state, not absent people.
import {local,currentTown,townInfo,townOf} from './locality.js';
import {seedOf} from './names.js';
import {modernWorld} from './regions.js';

const interval=120;
export const populationLimit=50000;
export function suggestedPopulation(cfg){
 const area=cfg.atlas||{};
 if(area.rural||/village|farmstead|hamlet|small (?:town|community)|countryside/i.test([area.district,area.city,cfg.answers?.settlement].join(' ')))return 4000;
 if(/capital|metropolis|megacity|Tokyo|New York City|Seoul|Shanghai|London|Mexico City|São Paulo|Mumbai/i.test([area.city,area.district,cfg.answers?.settlement].join(' ')))return 50000;
 return modernWorld(cfg.preset)?24000:12000;
}
export const validTarget=value=>Number.isSafeInteger(value)&&value>=1000&&value<=populationLimit;
export function populationTarget(cfg){
 return validTarget(cfg.populationTarget)?cfg.populationTarget:suggestedPopulation(cfg);
}
export const scatter=n=>core.ember_scatter(n)>>>0;
const opening=target=>Math.floor(target*.9);
export const initialCount=pop=>opening(pop.target);
export function expectedCount(pop,now){
 const periods=pop.profile.arrivals*24;
 const before=initialCount(pop),hours=Math.max(0,Math.floor((now-pop.start)/60));
 return before+Math.floor((pop.target-before)*Math.min(hours,periods)/periods);
}
export function arrivalTime(pop,id){
 const periods=pop.profile.arrivals*24;
 const before=initialCount(pop);
 return pop.start+(id<before?0:Math.ceil((id+1-before)*periods/(pop.target-before))*60);
}
export const nextArrival=pop=>pop.count<pop.target?arrivalTime(pop,pop.count):null;
export const populationIn=(s,town)=>town===local?s.population:s.townPopulations?.[town];
export function ensurePopulation(s,town=currentTown(s)){
 const prior=populationIn(s,town);
 if(prior)return prior;
 const c=s.config;
 if(!c?.atlas)return;
 const region=townInfo(c,town);
 if(!region)throw Error('Choose a known town.');
 if(town!==local&&!s.population)ensurePopulation(s,local);
 const target=town===local?populationTarget(c):region.target;
 const seed=town===local?c.populationSeed??seedOf([c.preset,c.title,c.atlas.region,c.player.name,s.world].join('|')):region.seed;
 // A new scene may keep the world's cast without carrying the old timeline.
 // Never allow an already introduced identity to spawn a second time.
 const linked={};
 for(const [key,card] of Object.entries(c.cast)){
   if(townOf(c,card)===town&&Number.isInteger(card.residentId)&&card.residentId>=0&&card.residentId<target)linked[card.residentId]=key;
 }
 // Keep a world seed across fresh scenes when upgrading an older save.
 if(town===local&&(c.populationSeed==null||c.populationTarget!==target))s.config={...c,populationTarget:target,populationSeed:seed};
 const pop={version:1,profile:worldProfile(s.config,town),seed,target,start:s.time,now:s.time,count:opening(target),linked,
    turns:0,meetings:0,pages:Array(interval).fill('')};
 if(town===local)s.population=pop;
 else (s.townPopulations??={})[town]=pop;
 return pop;
}
export const residentSeed=(pop,id)=>core.ember_seed(pop.seed,id)>>>0;
// Immutable occupational profile. A student's age never changes to suit
// a room. The distribution of people actually visiting each room changes.
export const student=0,faculty=1,office=2,trade=3,service=4,transit=5,care=6,arts=7,outdoors=8;
export function profession(bits,profile){
 const l=tradeLimits[profile?.kind||'mixed'];
 return core.ember_job(bits,l[0],l[1],l[2],l[3],l[4],l[5],l[6],l[7]);
}
export const ageOf=(bits,job=profession(bits))=>core.ember_age(bits,job);
// Each pair has independent jobs, needs and days off. They share a regular
// contact and can make time for one another when both are free.
export const peerOf=id=>id+(Math.floor(id/interval)%2?-interval:interval);
export const localId=(pop,id)=>Number.isInteger(id)&&id>=0&&id<pop.count&&!Object.hasOwn(pop.linked,id);
export const shiftFor=(bits,job=profession(bits))=>core.ember_shift(bits,job);
export const dayOff=(bits,day,job=profession(bits))=>!!core.ember_day_off(bits,day%7,job);
const sleep=1,morning=2,commute=3,study=4,teach=5,work=6,shopDuty=7,serve=8,drive=9,
 tend=10,make=11,field=12,lunch=13,practice=14,errand=15,walk=16,read=17,
 rest=18,extra=19,meal=20,home=21,meet=22,out=23,library=24,explore=25,exercise=26,
 winding=27,studyBreak=28,desk=29,visit=30,travelHome=31,train=32,sharedHobby=33;
// 24 bytes per resident. Six current/recent activities and eight calendar
// slots for a rolling seven-day selection of the most meaningful moments.
// Lifetime effects occupy their own fields. No copied biographies in saves.
const width=24,energy=0,money=1,morale=3,skill=4,bond=5,task=6,journal=12,
 workplace=20,relationship=21,visits=22,future=23;
const pageSize=(count,g)=>Math.ceil((count-g)/interval)*width;
const groupFor=id=>id%interval,offsetOf=id=>Math.floor(id/interval)*width;
const tickBefore=(id,t)=>t-((t-id%interval+interval)%interval);
function loadPage(pop,g){
 const saved=pop.pages[g];
 if(saved&&saved.length===pageSize(pop.count,g)/3*4)return decode(saved);
 return previewPage(pop,g);
}
const funds=(page,i)=>page[i+money]+(page[i+money+1]<<8);
export const memorySummaries=['','Took time to recover','Ran errands','Went somewhere new','Made time for a hobby',
 'Practiced a skill','Attended classes','Worked a shift','Earned extra money','Caught up over a drink',
 'Walked with a friend','Worked together on a hobby','Made a new acquaintance','Grew closer to a friend','Started a relationship','Made a long-term commitment'];
export const peerStages=['Stranger','Acquaintance','Friend','Close friend','Mutual interest','Dating','Engaged','Married'];
export function activePopulation(s){
 const pop=ensurePopulation(s);
 if(pop&&pop.now<s.time)advancePopulation(s,s.time);
 return pop;
}
export function advancePopulation(s,end,town=currentTown(s)){
 const pop=ensurePopulation(s,town);
 if(!pop||end<=pop.now)return;
 advanceTown(pop,end,s.config.romance!=='off'&&s.scene?.newRomance!==false);
}
export function scanResidents(pop,fn){
 for(let g=0;g<interval;g++){
   const page=loadPage(pop,g);
   for(let i=0;i<page.length;i+=width){
     const id=g+i/width*interval;
     if(!Object.hasOwn(pop.linked,id))fn(id,residentSeed(pop,id),page[i+task],page[i+task+1],page[i+task+2]);
   }
 }
}
export function stateAt(pop,id){
 if(!localId(pop,id))return;
 const page=loadPage(pop,groupFor(id)),i=offsetOf(id);
 const arrived=arrivalTime(pop,id),last=tickBefore(id,pop.now);
 const recent=[];
 for(let k=0;k<journal-task&&page[i+task+k];k++){
   const since=Math.max(arrived,last-k*interval);
   recent.push({code:page[i+task+k],since});
 }
 const highlights=[];
 for(let d=Math.floor(last/1440);d>=0&&d>=Math.floor(last/1440)-7;d--){
   const packed=page[i+journal+(d%8)];
   if(!packed)continue;
   const at=d*1440+(packed>>>4)*interval+groupFor(id);
   if(at>=arrived&&at<=pop.now&&pop.now-at<10080)highlights.push({time:at,summary:memorySummaries[packed&15]});
 }
 const rank=page[i+workplace]>=180?3:page[i+workplace]>=70?2:page[i+workplace]>=20?1:0;
 return {id,bits:residentSeed(pop,id),arrived,rank,highlights,
   peerStage:page[i+relationship],visits:page[i+visits],energy:page[i+energy],money:funds(page,i),morale:page[i+morale],
   skill:page[i+skill],familiarity:page[i+bond],recent,next:last+interval,turns:Math.floor((last-tickBefore(id,arrived))/interval)};
}
export function checkPopulation(s,valid){
 const c=s.config;
 if(c.populationTarget!==undefined)valid(validTarget(c.populationTarget));
 const natural=n=>Number.isSafeInteger(n)&&n>=0;
 if(c.populationSeed!==undefined)valid(natural(c.populationSeed)&&c.populationSeed<=4294967295);
 const origins=new Set();
 for(const card of Object.values(c.cast)){
    if(card.residentJob!==undefined)valid(natural(card.residentJob)&&card.residentJob<=outdoors&&card.residentId!==undefined);
    if(card.residentId===undefined)continue;
    const town=townOf(c,card),key=town+'/'+card.residentId;
    const target=town===local?c.populationTarget:townInfo(c,town)?.target;
    valid(c.atlas&&card.generated===true&&natural(card.residentId)&&card.residentId<target&&!origins.has(key));
    origins.add(key);
 }
 if(s.population!==undefined)validateTown(s,local,s.population,c.populationTarget,c.populationSeed,valid,natural);
 if(s.townPopulations!==undefined){
   valid(s.population&&s.townPopulations&&typeof s.townPopulations==='object'&&!Array.isArray(s.townPopulations));
   for(const [key,value] of Object.entries(s.townPopulations)){
     const town=c.atlas?.towns?.[key];
     valid(town&&key!==local);
     validateTown(s,key,value,town.target,town.seed,valid,natural);
   }
 }
}
function validateTown(s,town,p,target,seed,valid,natural){
 const c=s.config;
 valid(c.atlas&&p&&validProfile(p.profile)&&p.version===1&&p.target===target&&validTarget(p.target)&&p.seed===seed&&natural(p.seed));
 valid(natural(p.start)&&natural(p.now)&&p.start<=p.now&&p.now<=s.time&&p.count===expectedCount(p,p.now));
 valid(natural(p.turns)&&natural(p.meetings)&&p.meetings*2<=p.turns);
 valid(p.linked&&typeof p.linked==='object'&&!Array.isArray(p.linked)&&Object.keys(p.linked).length<=64);
 for(const [id,key] of Object.entries(p.linked))valid(natural(+id)&&String(+id)===id&&+id<p.target&&typeof key==='string'&&Object.hasOwn(c.cast,key)&&townOf(c,c.cast[key])===town&&c.cast[key].residentId===+id);
 for(const [key,card] of Object.entries(c.cast)){
   if(card.residentId!==undefined&&townOf(c,card)===town)valid(natural(card.residentId)&&card.residentId<p.target&&p.linked[card.residentId]===key);
 }
 valid(Array.isArray(p.pages)&&p.pages.length===interval);
 for(let g=0;g<interval;g++){
   const encoded=p.pages[g],size=pageSize(p.count,g);
   valid(typeof encoded==='string'&&encoded.length<=size/3*4);
   const last=tickBefore(g,p.now);
   if(last<=p.start){valid(!encoded);continue;}
   const minimum=pageSize(expectedCount(p,last),g);
   valid(encoded.length===minimum/3*4&&encoded.length%(width/3*4)===0&&/^[A-Za-z0-9+/]+$/.test(encoded));
   const page=decode(encoded);
   for(let i=0;i<page.length;i+=width){
     valid(page[i+energy]<=100&&page[i+morale]<=100&&page[i+bond]<=100&&page[i+task]>0);
     for(let k=task;k<journal;k++)valid(page[i+k]<=sharedHobby);
     for(let k=journal;k<workplace;k++)valid(page[i+k]===0||((page[i+k]>>>4)<12&&(page[i+k]&15)>0));
     valid(page[i+relationship]<peerStages.length&&page[i+future]===0);
     // Both sides of a resident pair are on the same page. A relationship
     // transition and its visit count are always written together.
     valid(!!page[i+relationship]===!!page[i+visits]);
     if((i/width)%2){
       valid(page[i+relationship]===page[i-width+relationship]&&page[i+visits]===page[i-width+visits]);
     }else if(i+width===page.length)valid(!page[i+visits]);
   }
 }
}
export const activityCodes={sleep,morning,commute,study,teach,work,shopDuty,serve,drive,tend,make,field,lunch,practice,errand,
 walk,read,rest,extra,meal,home,meet,out,library,explore,exercise,winding,studyBreak,desk,visit,travelHome,train,sharedHobby};
