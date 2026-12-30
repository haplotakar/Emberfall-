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
export function scatter(n){
 n=Math.imul(n^n>>>16,0x7feb352d);
 n=Math.imul(n^n>>>15,0x846ca68b);
 return (n^n>>>16)>>>0;
}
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
export const residentSeed=(pop,id)=>scatter(pop.seed^Math.imul(id+1,0x9e3779b1));
// Immutable occupational profile. A student's age never changes to suit
// a room. The distribution of people actually visiting each room changes.
export const student=0,faculty=1,office=2,trade=3,service=4,transit=5,care=6,arts=7,outdoors=8;
export function profession(bits,profile){
 const r=bits%1000,l=tradeLimits[profile?.kind||'mixed'];
 return r<l[0]?student:r<l[1]?faculty:r<l[2]?office:r<l[3]?trade:r<l[4]?service:r<l[5]?transit:r<l[6]?care:r<l[7]?arts:outdoors;
}
export function ageOf(bits,job=profession(bits)){
 const r=scatter(bits^0x6237a759);
 if(job===student)return r%100<55?18+(r>>>8)%4:r%100<85?22+(r>>>8)%3:25+(r>>>8)%4;
 if(job===faculty)return 28+(r>>>8)%28;
 if(job===office||job===care)return 22+(r>>>8)%34;
 if(job===service&&r%100<42)return 18+(r>>>8)%12;
 return 18+(r>>>8)%38;
}
// Each pair has independent jobs, needs and days off. They share a regular
// contact and can make time for one another when both are free.
export const peerOf=id=>id+(Math.floor(id/interval)%2?-interval:interval);
export const localId=(pop,id)=>Number.isInteger(id)&&id>=0&&id<pop.count&&!Object.hasOwn(pop.linked,id);
export const shiftFor=(bits,job=profession(bits))=>job===student||job===faculty?0:
 (job===service||job===transit||job===care)&&(bits>>>11)%4===0?4:(bits>>>11)%7===0?-1:0;
export function dayOff(bits,day,job=profession(bits)){
 const week=(day%7+7)%7;
 if(job===student||job===faculty)return week>4;
 return (week+(bits>>>17)%7)%7>4;
}
const sleep=1,morning=2,commute=3,study=4,teach=5,work=6,shopDuty=7,serve=8,drive=9,
 tend=10,make=11,field=12,lunch=13,practice=14,errand=15,walk=16,read=17,
 rest=18,extra=19,meal=20,home=21,meet=22,out=23,library=24,explore=25,exercise=26,
 winding=27,studyBreak=28,desk=29,visit=30,travelHome=31,train=32,sharedHobby=33;
const duties=[study,teach,work,shopDuty,serve,drive,tend,make,field];
// 24 bytes per resident. Six current/recent activities and eight calendar
// slots for a rolling seven-day selection of the most meaningful moments.
// Lifetime effects occupy their own fields. No copied biographies in saves.
const width=24,energy=0,money=1,morale=3,skill=4,bond=5,task=6,journal=12,
 workplace=20,relationship=21,visits=22,future=23;
const leisure=[errand,practice,exercise,walk,explore,visit,train,read];
const jobs=new Set(duties);
const socialTasks=new Set([meet,out,sharedHobby]);
const pageSize=(count,g)=>Math.ceil((count-g)/interval)*width;
const groupFor=id=>id%interval,offsetOf=id=>Math.floor(id/interval)*width;
const bitsAt=(bits,t)=>scatter(bits^Math.imul(Math.floor(t/interval)+1,0x85ebca6b));
const tickBefore=(id,t)=>t-((t-id%interval+interval)%interval);
function choice(bits,job,t,stamina,cash,spirits,previous,profile){
 const shift=shiftFor(bits,job);
 const at=t-interval*shift,phase=(Math.floor(at/interval)%12+12)%12;
 if(phase<3||phase===11)return sleep;
 const duty=!dayOff(bits,Math.floor(at/1440),job),roll=bitsAt(bits,t)%100;
 if(phase===3)return duty&&roll<75?commute:morning;
 if((phase===4||phase===5||phase===7)&&duty){
    if(stamina<9)return rest;
    if(job===student&&phase===7&&roll<46)return library;
    return duties[job];
 }
 if(phase===6){
    if(duty&&(job===student||job===faculty))return studyBreak;
    if(cash<3)return home;
    return roll<55?lunch:roll<85?walk:errand;
 }
 if(stamina<21)return rest;
 if(phase>=9&&profile.danger&&roll<45)return winding;
 if(phase===10)return roll<22&&stamina>38?read:winding;
 if(phase===8&&duty&&roll<23)return travelHome;
 if(cash<(profile.scarce?12:6)&&stamina>35&&roll<72)return extra;
 if(phase===9&&roll<41)return cash>4&&spirits>=45?meal:home;
 if(spirits<36&&roll<66)return previous===walk?rest:walk;
 if(!duty&&job===student&&roll<20)return library;
 // Weighted choices with bounded variation. A preferred pastime keeps
 // its value across days. Low spirits, hunger and the wallet can outweigh it.
 const favored=(bits>>>16)%8,r=bitsAt(bits^0x412680a5,t);
 let best=rest,score=53-stamina+(r&15);
 for(let k=0;k<8;k++){
    const option=leisure[k];
    if((option===errand&&cash<4)||(option===visit&&cash<3)||(option===exercise&&stamina<32))continue;
    const novelty=(scatter(r+Math.imul(k,0x4f32b9a3))&31);
    const weighted=novelty+(profile.festival&&option===explore?18:0)+
       (profile.sheltered&&(option===walk||option===exercise)?-18:0)+(profile.kind==='campus'&&option===read?9:0)+(k===favored?12:0)-(previous===option?25:0)+
      (option===errand&&phase===8?9:option===practice&&spirits>50?5:option===exercise&&stamina>65?9:
       option===walk&&spirits<52?12:option===visit&&cash>12?7:option===train&&job===student?7:0);
    if(weighted>score){best=option;score=weighted;}
 }
 return best;
}
function setMoney(page,i,value){
 page[i+money]=value&255;page[i+money+1]=value>>>8;
}
const funds=(page,i)=>page[i+money]+(page[i+money+1]<<8);
function initialize(pop,page,g,from){
 for(let i=from;i<page.length;i+=width){
   const id=g+i/width*interval,bits=residentSeed(pop,id),job=profession(bits,pop.profile);
   const state=scatter(bits^0xe5f10349),cash=(job===student?4:9)+(state>>>8)%(job===student?19:54);
   page[i+energy]=48+state%45;setMoney(page,i,cash);
   page[i+morale]=36+(state>>>16)%52;
   page[i+skill]=(state>>>12)%36;page[i+bond]=15+(state>>>21)%48;
   const t=tickBefore(id,arrivalTime(pop,id));
   page[i+task]=choice(bits,job,t,page[i+energy],cash,page[i+morale],0,pop.profile);
 }
}
function decode(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const bin=atob(text),bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return bytes;
}
const encode=page=>page.toBase64?page.toBase64():btoa(String.fromCharCode(...page));
function loadPage(pop,g,count=pop.count){
 const size=pageSize(count,g),saved=pop.pages[g];
 const old=saved?decode(saved):null;
 if(old?.length===size)return old;
 const page=new Uint8Array(size);
 if(old)page.set(old);
 initialize(pop,page,g,old?.length||0);
 return page;
}
function complete(page,i,job,profile){
 const was=page[i+task];
 let change=-2,cash=0,spirit=0,practice=0;
 if(was===sleep){change=17;spirit=1;}
 else if(was===rest||was===winding){change=11;spirit=2;}
 else if(was===morning){change=6;cash=profile.scarce?-4:-2;}
 else if(was===commute||was===travelHome){change=-4;cash=-profile.fare;}
 else if(jobs.has(was)||was===extra){
   change=was===extra?-15:-11;spirit=-3;practice=1;
   cash=was===study?0:was===extra?4:2+(job===faculty||job===care?2:1);
 }else if(was===errand){cash=-3;change=-4;}
 else if(was===meal||was===lunch||was===home||was===studyBreak){
   cash=was===home?-1:was===studyBreak?-1:-2;spirit=1;change=7;
 }else if(socialTasks.has(was)){
   page[i+bond]=Math.min(100,page[i+bond]+3);
   spirit=6;cash=was===meet?-2:0;practice=was===sharedHobby?1:0;
 }else if(was===practice||was===train||was===desk||was===library){
   change=-6;practice=2;spirit=1;
 }else{
   change=was===exercise?-10:was===walk?-4:1;spirit=3;cash=was===visit?-2:0;
 }
 page[i+energy]=Math.max(0,Math.min(100,page[i+energy]+change));
 setMoney(page,i,Math.max(0,Math.min(65535,funds(page,i)+cash)));
 page[i+morale]=Math.max(0,Math.min(100,page[i+morale]+spirit));
 page[i+skill]=Math.min(255,page[i+skill]+practice);
 if(jobs.has(was))page[i+workplace]=Math.min(255,page[i+workplace]+1);
 for(let k=journal-1;k>task;k--)page[i+k]=page[i+k-1];
}
const canSocialize=a=>a===visit||a===walk||a===practice||a===exercise||a===explore||a===read||a===desk||a===meal||a===train;
export const memorySummaries=['','Took time to recover','Ran errands','Went somewhere new','Made time for a hobby',
 'Practiced a skill','Attended classes','Worked a shift','Earned extra money','Caught up over a drink',
 'Walked with a friend','Worked together on a hobby','Made a new acquaintance','Grew closer to a friend','Started a relationship','Made a long-term commitment'];
const moments=new Uint8Array(34);
for(const [i,events] of [[1,[rest]],[2,[errand]],[3,[explore]],[4,[practice,exercise,read]],[5,[train,library]],
 [7,duties],[6,[study]],[8,[extra]],[9,[meet]],[10,[out]],[11,[sharedHobby]]])for(const k of events)moments[k]=i;
export const peerStages=['Stranger','Acquaintance','Friend','Close friend','Mutual interest','Dating','Engaged','Married'];
function remember(page,i,slot,phase,what){
 const past=page[i+slot]&15;
 if(what>=past&&what)page[i+slot]=phase*16+what;
}
function friendshipStep(pop,page,i,j,bits,id,t,romantic){
 const past=page[i+relationship],count=Math.min(255,page[i+visits]+1);
 page[i+visits]=page[j+visits]=count;
 const familiar=Math.min(page[i+bond],page[j+bond]);
 let next=past;
 if(!past)next=1;
 else if(past===1&&count>=3&&familiar>=42)next=2;
 else if(past===2&&count>=9&&familiar>=65)next=3;
 else if(romantic&&past>=3&&past<7){
   // Consent and time are independent gates. An intense week together
   // cannot compress an engagement or wedding into a handful of turns.
   const age=t-Math.max(arrivalTime(pop,id),arrivalTime(pop,id-interval));
   const other=residentSeed(pop,id-interval),minimum=minimumDays[past];
   if(age>=minimum*1440&&familiar>=75&&page[i+morale]>=42&&page[j+morale]>=42&&
       (bits>>>8)%4<2&&(other>>>8)%4<2&&Math.abs(ageOf(bits,profession(bits,pop.profile))-ageOf(other,profession(other,pop.profile)))<=12&&
       bitsAt(bits,t)%8<3&&bitsAt(other,t)%8<3)next=past+1;
 }
 page[i+relationship]=page[j+relationship]=next;
 return next===past?0:next===1?12:next<=3?13:next<=5?14:15;
}
const minimumDays=[0,0,0,24,40,150,210];
function step(pop,page,g,t,size,hasLinks,romantic){
 const phase=Math.floor(t/interval)%12,slot=journal+Math.floor(t/1440)%8;
 for(let i=0;i<size;i+=width){
   const id=g+i/width*interval;
   if(hasLinks&&Object.hasOwn(pop.linked,id))continue;
   const bits=residentSeed(pop,id),job=profession(bits,pop.profile);
   complete(page,i,job,pop.profile);
   const next=choice(bits,job,t,page[i+energy],funds(page,i),page[i+morale],page[i+task],pop.profile);
   page[i+task]=next;pop.turns++;
   if(!phase)page[i+slot]=0;
   remember(page,i,slot,phase,moments[next]);
   if((i/width)%2===0||!canSocialize(next))continue;
   const j=i-width;
   if(!canSocialize(page[j+task])||hasLinks&&Object.hasOwn(pop.linked,id-interval))continue;
   const roll=bitsAt(bits^0x782581ef,t);
   if(roll%100>=12+Math.floor(Math.min(page[i+bond],page[j+bond])/4))continue;
   const shared=roll%3===0&&Math.min(funds(page,i),funds(page,j))>=3?meet:roll%3===1?sharedHobby:out;
   page[i+task]=page[j+task]=shared;
   const milestone=friendshipStep(pop,page,i,j,bits,id,t,romantic);
   remember(page,i,slot,phase,milestone||moments[shared]);
   remember(page,j,slot,phase,milestone||moments[shared]);
   pop.meetings++;
 }
}
export function activePopulation(s){
 const pop=ensurePopulation(s);
 if(pop&&pop.now<s.time)advancePopulation(s,s.time);
 return pop;
}
export function advancePopulation(s,end,town=currentTown(s)){
 const pop=ensurePopulation(s,town);
 if(!pop||end<=pop.now)return;
 const before=pop.now,count=expectedCount(pop,end),hasLinks=Object.keys(pop.linked).length>0;
 // Process each page once even on a week-long jump. Each cohort's
 // commitments are local, so the order matches minute-by-minute play.
 for(let start=before+1;start<=Math.min(end,before+interval);start++){
   const g=start%interval;
   const page=loadPage(pop,g,expectedCount(pop,tickBefore(g,end)));
   for(let t=start;t<=end;t+=interval){
     const size=pageSize(pop.count===pop.target?pop.count:expectedCount(pop,t-1),g);
     step(pop,page,g,t,size,hasLinks,s.config.romance!=='off'&&s.scene?.newRomance!==false);
   }
   pop.pages[g]=encode(page);
 }
 // Pages not visited on a short turn grow lazily when read. Do not write
 // thousands of identical records just because someone arrived elsewhere.
 pop.now=end;pop.count=count;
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
