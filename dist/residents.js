import {ageOf,activityCodes as A,activePopulation,arrivalTime,faculty,initialCount,localId,peerOf,
 profession,residentSeed,scanResidents,scatter,shiftFor,stateAt,student} from './population.js';
import {placeKind,placeKeys,isAddress} from './map.js';
import {areaKey,areas,campusAt} from './rooms.js';
import {currentTown,townInfo,townAt,local} from './locality.js';
import {modernWorld,districtNames} from './regions.js';
import {regionalNames} from './names.js';
import {interval} from './town-format.js';

const professions=[
 ['University student','Graduate student','Student','Student'],
 ['Lecturer','Professor','Academic adviser','Researcher'],
 ['Designer','Accountant','Office worker','Translator','Architect','Programmer'],
 ['Shopkeeper','Clerk','Baker','Florist','Tailor','Bookseller'],
 ['Barista','Chef','Server','Restaurant manager'],
 ['Conductor','Courier','Driver','Station attendant'],
 ['Nurse','Pharmacist','Doctor','Physiotherapist'],
 ['Painter','Photographer','Musician','Writer','Ceramicist'],
 ['Gardener','Local guide','Field researcher','Arborist']
];
const trades=[
 ['Scholar','Apprentice','Academy student'],['Scholar in residence','Teacher','Tutor'],
 ['Guild scribe','Blacksmith','Artificer','Cartographer','Archivist'],
 ['Merchant','Market trader','Baker','Weaver','Bookseller'],
 ['Innkeeper','Cook','Bard','Server'],
 ['Courier','Caravan guide','Boatman','Scout'],
 ['Healer','Apothecary','Midwife'],
 ['Painter','Storyteller','Musician','Poet'],
 ['Herbalist','Ranger','Forester','Farmer']
];
const ambitions=[
 'putting together a book of sketches','finding a new recipe for an old family dish','saving for a trip with a friend',
 'rehearsing a duet','learning to mend things by hand','working on a first collection of poems',
 'training for a long hike','growing herbs from seed','planning a tiny neighborhood festival',
 'looking after a stray cat','learning a dance','restoring an old instrument',
 'making a gift for a friend','starting a tea club','practicing a new language','tracing old paths on a map'
];
// A current activity determines the kind of venue. Personal traits determine
// where and with whom. Cities contain many businesses beyond the player's map.
const activities={
 [A.sleep]:['home','Sleeping','Resting for the next day.'],
 [A.morning]:['home','Getting ready','Making breakfast before going out.'],
 [A.commute]:['transit','Heading to work','Getting to the next shift on time.'],
 [A.study]:['campus','Attending class','Working toward the end of the term.'],
 [A.teach]:['campus','Holding classes','Making time for students and coursework.'],
 [A.work]:['work','On duty','Keeping up with the day’s assignments.'],
 [A.shopDuty]:['market','Helping customers','Working a scheduled shift.'],
 [A.serve]:['social','Serving customers','Keeping up with the next order.'],
 [A.drive]:['transit','Working a route','Getting people and supplies where they need to go.'],
 [A.tend]:['care','Looking after patients','Covering a shift.'],
 [A.make]:['culture','Working on a commission','Making progress before a deadline.'],
 [A.field]:['park','Working outdoors','Taking care of the local grounds.'],
 [A.lunch]:['social','Taking a lunch break','Eating something before getting back to work.'],
 [A.practice]:['home','Practicing a hobby','Making a little time for a personal goal.'],
 [A.errand]:['market','Picking up supplies','Running low on essentials at home.'],
 [A.walk]:['park','Out for a walk','Getting some fresh air.'],
 [A.read]:['culture','Reading in a quiet spot','Making time for a book.'],
 [A.rest]:['home','Resting at home','Getting some energy back.'],
 [A.extra]:['market','Picking up an extra shift','Trying to make some extra money.'],
 [A.meal]:['social','Getting something to eat','Having a meal after a long day.'],
 [A.home]:['home','Cooking at home','Saving money on a meal.'],
 [A.meet]:['social','Catching up over a drink','Both friends found a gap in their schedules.'],
 [A.out]:['park','Walking with a friend','Spending time together on a free afternoon.'],
 [A.library]:['campus','Studying independently','Catching up on coursework.'],
 [A.explore]:['culture','Exploring the neighborhood','Looking for a new place to visit.'],
 [A.exercise]:['park','Exercising','Keeping up a weekly routine.'],
 [A.winding]:['home','Winding down','Taking it easy before bed.'],
 [A.studyBreak]:['campus','Taking a break between classes','Staying nearby before the next class.'],
 [A.desk]:['home','Working on a personal project','Making use of a free hour.'],
 [A.visit]:['social','Taking a break over a drink','Getting out of the house for a while.'],
 [A.travelHome]:['transit','Heading home','Getting back after the day’s work.'],
 [A.train]:['culture','Learning a new skill','Practicing away from work.'],
 [A.sharedHobby]:['culture','Practicing with a friend','Two friends are working on a hobby together.']
};
const friends=code=>code===A.meet||code===A.out||code===A.sharedHobby;
const workZones=['campus','campus','work','market','social','transit','care','culture','park'];
export const zoneNames={campus:'Campus',work:'Workplaces',market:'Shops & markets',social:'Cafés & gathering places',
 transit:'In transit',care:'Health & care',culture:'Arts & landmarks',park:'Outdoors',home:'At home'};
const capacity={campus:2500,work:720,market:850,social:350,transit:2000,care:1200,culture:930,park:1750};
export function zoneFor(cfg,key){
 if(!key||isAddress(cfg,key)||placeKind(cfg,key)==='veil')return;
 if(campusAt(cfg,key))return 'campus';
 if(/\b(hospital|clinic|infirmary|pharmacy|health cent(?:er|re))\b/i.test(cfg.locations[key]))return 'care';
 return {work:'work',tavern:'social',market:'market',docks:'transit',park:'park',landmark:'culture'}[placeKind(cfg,key)];
}
const choose=(list,bits)=>list[bits%list.length];
function studyRoute(bits,code,now,profile,id){
 return code===A.commute&&profession(bits,profile)<=faculty&&(now-id%120+120)%120>=103;
}
function zoneOf(bits,code,now,profile,id){
 if(studyRoute(bits,code,now,profile,id))return 'campus';
 return activities[code][0];
}
const privateRoom=/\b(?:private|bedroom|bathroom|washroom|restroom|toilets?|shower|changing room|locker room|back room|staff only|storage|reserved)\b/i;
function venueList(s,town,target){
 const byZone={},map={};
 for(const key of placeKeys(s.config)){
   if(townAt(s.config,key)!==town)continue;
   const zone=zoneFor(s.config,key);
   if(!zone)continue;
   const rooms=areas(s,key).filter(([,name])=>!privateRoom.test(name)).map(([id])=>id);
   (byZone[zone]??=[]).push(key);
   map[key]={zone,rooms};
 }
 for(const zone in byZone){
   const keys=byZone[zone],slots=Math.max(keys.length,Math.ceil(target/capacity[zone]));
   byZone[zone]={keys,slots};
 }
 return {byZone,map};
}
function venueKey(index,zone,bits){
 const group=index.byZone[zone];
 if(group)return group.keys[bits%group.slots];
}
function visitBits(pop,id,bits,code,now){
 if(friends(code))bits=residentSeed(pop,Math.min(peerOf(id),id));
 const steady=code>=A.study&&code<=A.field||code===A.library||code===A.studyBreak||code===A.commute;
 const day=steady?0:Math.floor((now-id%120)/1440);
 return scatter(bits^Math.imul(day+1,0xd13206ba));
}
// Schedules have two-hour decision slots. A visit occupies several rooms
// within the slot. The route depends on the person's timetable and the
// actual public rooms at this venue, so opening the panel never rolls it.
function inside(pos,code,bits,job,elapsed){
 const {rooms,zone}=pos;
 const candidates=items=>choose(items,bits>>>7);
 const available=room=>rooms.includes(room);
 const pick=(room,seed=bits)=>available(room)?room:choose(rooms,seed>>>11);
 const campus=zone==='campus',classTime=campus&&[A.study,A.teach].includes(code);
 const employee=code>=A.work&&code<=A.field;
 let main,other;
 if(campus){
   if(code===A.commute)return [pick('main'),120,true];
   if(code===A.library)main=bits%5===0?'club':'library';
   else if(code===A.studyBreak)main=candidates(['cafe','cafe','cafe','courtyard','club','gym','library']);
   else if(job===faculty)main=candidates(['office','lecture','lecture','office','lab','library']);
   else main=candidates(['lecture','lecture','lecture','lecture','lecture','library','lab','gym','club']);
   other=classTime?choose(job===faculty?['office','library','cafe','main']:['library','courtyard','main','cafe','club'],bits>>>19):
      choose(['cafe','courtyard','club','main','library','gym'],bits>>>18);
 }else if(code===A.serve){
   main=bits%3===0?'main':'counter';other=bits%3===0?'counter':'main';
 }else if(code===A.work){
   main=candidates(['office','office','meeting','main','hall','training']);
   other=choose(['lounge','meeting','hall'],bits>>>18);
 }else if(code===A.shopDuty||code===A.extra){
   main=candidates(['food','clothes','bookshop','main']);other=main;
 }else if(code===A.exercise||code===A.walk||code===A.out){
   main=candidates(['path','pond','path','bench']);other=choose(['bench','path','pond'],bits>>>18);
 }else if(code===A.drive||zone==='transit'){
   main=candidates(['departures','waiting']);other='main';
 }else{
   main=bits%4===0?'main':choose(rooms,bits>>>12);
   other=choose(rooms,bits>>>18);
 }
 main=pick(main);other=pick(other,scatter(bits));
 // Keep occasional visits to custom rooms. No one can use a removed or
 // private room as a shortcut.
 if((bits>>>12)%9===0)main=choose(rooms,bits>>>2);
 const breakAt=classTime?80+bits%17:employee?78+bits%23:36+bits%43;
 const exit=111+(bits>>>15)%8;
 if(elapsed<breakAt)return [main,breakAt,false];
 if(main!==other&&available('corridor')&&elapsed<breakAt+3)return ['corridor',breakAt+3,true];
 if(elapsed<exit)return [other,exit,false];
 if(available('main')&&(!employee||bits%3===0))return ['main',120,other!=='main'];
 return [other,120,false];
}
function actualPlace(pop,index,id,bits,code,zone,previous,now=pop.now){
 const base=visitBits(pop,id,bits,code,now);
 const key=venueKey(index,zone,base);
 if(!key||!index.map[key].rooms.length)return;
 const block=Math.floor((now-id%120)/120),start=block*120+id%120,elapsed=now-start;
 const roomBits=scatter(base^Math.imul(block,0x5614791b));
 const roomIndex=index.map[key],job=profession(bits,pop.profile);
 const [destination,next,moving]=inside(roomIndex,code,roomBits,job,elapsed);
 const {rooms}=roomIndex;
 const at=(room,until,passing)=>({key,room,until:start+until,passing});
 const cross=4+roomBits%5;
 if(elapsed<cross&&destination!=='main'){
    const prior=previous&&zoneOf(bits,previous,start-1,pop.profile,id);
    if(prior!==zone&&elapsed<4&&rooms.includes('main'))return at('main',4,true);
    if(rooms.includes('corridor')&&destination!=='corridor')return at('corridor',cross,true);
 }
 return at(destination,next,moving);
}
// A two-hour block describes the purpose of a visit. What someone can
// actually be seen doing also depends on where they are within the venue.
const onCampus={
 main:['Checking the campus timetable','Heading to the next class'],
 corridor:['On the way to class','Heading to a lecture'],
 library:['Reading course material','Collecting reference books'],
 lab:['Working through a lab exercise','Supervising a lab session'],
 courtyard:['Reviewing notes outside','Preparing for the next class'],
 office:['Visiting office hours','Holding office hours'],
 club:['Meeting a study group','Advising a student group'],
 cafe:['Getting a snack between classes','Taking a short break'],
 gym:['At practice','Supervising practice']
};
function observed(pop,code,job,at,bits){
 const action=scatter(bits^Math.imul(Math.floor(pop.now/10)+1,0x2f27ba79));
 if(at?.passing)return choose(['Passing through','Walking past','Making their way through','Heading out','Hurrying by'],action);
 if(at?.room==='main'&&code===A.study)return choose(['Looking over a timetable','Waiting for a classmate','Reading the notice board','Checking the campus map','Sorting through notes'],action);
 if(at?.room==='main'&&code===A.teach)return choose(['Checking the room schedule','On the way to a lecture','Answering a question'],action);
 if(code===A.commute&&job<=faculty)return 'On the way to campus';
 if(code===A.explore&&pop.profile.festival)return 'Helping prepare for the festival';
 const room=at?.room;
 if(room&&[A.study,A.teach].includes(code)&&Object.hasOwn(onCampus,room))return onCampus[room][+(job===faculty)];
 if(room==='meeting'&&code===A.work)return 'In a meeting';
 if(room==='lounge'&&code===A.work)return 'Taking a break from work';
 if(room==='counter'&&code===A.serve)return 'Taking an order';
 if(room==='bench'&&(code===A.walk||code===A.exercise))return 'Resting after a walk';
 if(room==='waiting'&&code===A.drive)return 'Checking the route schedule';
 return activities[code][1];
}
function blank(){
 return {count:0,young:0,total:0,ages:[0,0,0,0],ids:[]};
}
function tally(bucket,id,age){
 bucket.count++;bucket.total+=age;bucket.young+=+(age<=28);
 bucket.ages[age<=28?0:age<=37?1:age<=46?2:3]++;
 bucket.ids.push(id);
}
export const mean=bucket=>bucket.count?Math.round(bucket.total*10/bucket.count)/10:null;
const previous=new WeakMap();
// The ledger is built only when requested or when looking for someone to
// approach. Ordinary replies advance due residents without scanning the city.
export function census(s){
 const pop=activePopulation(s);
 if(!pop)return;
 const town=currentTown(s),stamp=pop.now+'|'+Object.keys(pop.linked).length;
 const prior=previous.get(pop);
 if(prior&&prior.config===s.config&&prior.edits===s.rooms&&prior.stamp===stamp)return prior;
 const index=venueList(s,town,pop.target);
 const zones=Object.fromEntries(Object.keys(zoneNames).map(key=>[key,blank()]));
 const venues=Object.fromEntries(Object.keys(index.map).map(key=>[key,{...blank(),rooms:{}}]));
 const all=blank(),newcomers=blank(),visible=new Map();
 scanResidents(pop,(id,bits,code,before)=>{
    const zone=zoneOf(bits,code,pop.now,pop.profile,id),age=ageOf(bits,profession(bits,pop.profile));
    tally(all,id,age);tally(zones[zone],id,age);
    if(id>=initialCount(pop)&&pop.now-arrivalTime(pop,id)<1440)tally(newcomers,id,age);
    const pos=actualPlace(pop,index,id,bits,code,zone,before);
    if(!pos)return;
    const venue=venues[pos.key];
    tally(venue,id,age);tally(venue.rooms[pos.room]??=blank(),id,age);
    visible.set(id,pos);
 });
 const data={config:s.config,edits:s.rooms,stamp,town,pop,index,all,zones,venues,newcomers,visible};
 previous.set(pop,data);
 return data;
}
export function canSeeResidents(s){
 if(!s.config?.atlas||s.trip||s.invite||!zoneFor(s.config,s.place))return false;
 const sc=s.scene;
 if(sc?.closed&&s.place===sc.place&&s.time>=sc.since&&s.time<sc.until)return false;
 return !s.phone?.active;
}
export function peopleHere(s){
 if(!canSeeResidents(s))return [];
 return census(s)?.venues[s.place]?.rooms[areaKey(s)]?.ids||[];
}
const getGender=bits=>(bits>>>23)%2?'Female':'Male';
function identity(s,town,pop){
 const cfg=s.config,info=townInfo(cfg,town),contemporary=modernWorld(cfg.preset);
 const profile=pop.profile;
 const names=regionalNames(town===local?cfg:{...cfg,atlas:info},pop);
 const cityAreas=contemporary&&info.country?districtNames(info):[];
 const district=[...new Set([info.district,...cityAreas.slice(0,10),...(contemporary?['Town center','West district','North side']:['Market quarter','Old town','Outer ward','North road'])].filter(Boolean))];
 return (bits,id)=>{
   const job=profession(bits,profile),gender=getGender(bits),age=ageOf(bits,job);
   const list=(contemporary?professions:trades)[job];
   let role=choose(list,bits>>>9);
   if(job===student&&contemporary&&age<22)role='University student';
   if(job===faculty&&age<31)role=contemporary?'Academic adviser':'Tutor';
   if(job===6&&contemporary&&role==='Doctor'&&age<26)role='Nurse';
   if(profile.kind==='harbor'&&job===5)role=choose(['Ferry hand','Deckhand','Harbor pilot','Dockworker'],bits>>>9);
   if(profile.kind==='countryside'&&job===8)role=choose(['Farmer','Gardener','Beekeeper','Fruit grower'],bits>>>9);
   if(profile.kind==='frontier'&&job===8)role=choose(['Ranger','Forager','Scout','Pathfinder'],bits>>>9);
   if(profile.kind==='crossing'&&job===5)role=choose(['Caravan scout','Wayfinder','Travel guide','Courier'],bits>>>9);
   if(!profile.modern&&profile.arcane&&!profile.secrecy&&job===faculty&&bits%5===0)role='Arcane instructor';
   return {job,gender,age,role,name:names(gender==='Female',scatter(bits^0xd7bc701d),id),
      district:choose(district,scatter(bits^0x5cd914ea)),interest:choose(ambitions,scatter(bits^0xbe54700f))};
 };
}
// Only read the requested register. The Director can inspect an existing town
// without visiting it, advancing the clock or promoting a resident.
export function townRegister(s,town,pop){
 const details=identity(s,town,pop);
 return id=>Number.isInteger(id)&&id>=0&&id<pop.count?{id,...details(residentSeed(pop,id),id)}:undefined;
}
// Sample a small, rotating set of the same pages used by the census.
// No more than ~2,000 potential bystanders at a 50,000-resident town.
export function meetingSample(s,places,seed){
 const pop=activePopulation(s),index=venueList(s,currentTown(s),pop.target);
 const size=Math.ceil(1600*interval/pop.target);
 const result=new Map();
 scanResidents(pop,(id,bits,code,before)=>{
    const zone=zoneOf(bits,code,pop.now,pop.profile,id);
    const pos=actualPlace(pop,index,id,bits,code,zone,before);
    if(!pos||pos.passing||!places.has(pos.key))return;
    const target=pos.key+'/'+pos.room;
    if(!result.has(target))result.set(target,[]);
    result.get(target).push(id);
 },seed%interval,size);
 return result;
}
export function registry(s){
 const pop=activePopulation(s),town=currentTown(s);
 if(!pop)return;
 const get=townRegister(s,town,pop);
 return id=>localId(pop,id)?get(id):undefined;
}
export function resident(s,id){
 const pop=activePopulation(s);
 if(!pop||!localId(pop,id))return;
 const town=currentTown(s),details=identity(s,town,pop),state=stateAt(pop,id);
 const {bits}=state,who=details(bits,id),job=who.job;
 const index=venueList(s,town,pop.target),current=state.recent[0].code;
 const history=state.recent.map(({code,since})=>{
   const [,task,why]=activities[code];
   const commute=code===A.commute&&job<=faculty;
   const moving=code===A.commute||code===A.travelHome;
   const mode=moving&&s.config.atlas?.transport;
   const event=code===A.explore&&pop.profile.festival;
   return {code,since,task:event?'Helping prepare for the festival':(commute?'On the way to campus':task)+(mode?' · '+mode:''),
      why:event?'There is still work to do before the festival.':commute?'Getting to class on time.':why};
 });
 const zone=zoneOf(bits,current,pop.now,pop.profile,id),workZone=workZones[job];
 const workplace=venueKey(index,workZone,scatter(bits^0xd13206ba));
 const peer=peerOf(id),available=peer<pop.count&&state.peerStage>0&&arrivalTime(pop,peer)<pop.now;
 const companion=available?(pop.linked[peer]?s.config.cast[pop.linked[peer]]:details(residentSeed(pop,peer),peer)):undefined;
 const contact=companion?.name,contactGender=companion?.gender;
 const at=actualPlace(pop,index,id,bits,current,zone,state.recent[1]?.code);
 history[0].task=observed(pop,current,job,at,bits);
 return {...state,...who,town,zone,history,workplace,at,peer:available?peer:undefined,contact,contactGender,
    shift:shiftFor(bits,job),withFriend:friends(current),task:history[0].task,why:history[0].why};
}

// Reconstruct both ends of a short time window from the same activity
// pages as the current view. This is a count of people, not a chat log.
export function recentFlow(s){
 if(!canSeeResidents(s))return;
 const {pop,index,visible}=census(s);
 const since=Math.max(pop.now-15,pop.start,s.hereSince??s.scene?.since??pop.now);
 if(since>=pop.now)return;
 const here=areaKey(s),atHere=pos=>pos?.key===s.place&&pos.room===here;
 let entered=0,left=0,passed=0;
 scanResidents(pop,(id,bits,code,prior,older)=>{
   const tick=pop.now-(pop.now-id%120+120)%120;
   const routeChange=code===A.commute?tick+103:prior===A.commute?tick-17:Infinity;
   const end=visible.get(id);
   // The venue is stable inside a work slot except for arrivals on campus.
   if(tick<=since&&end?.key!==s.place&&code!==A.commute)return;
   const arrival=arrivalTime(pop,id);
   const position=t=>{
     const what=t<tick?prior:code;
     if(!what||t<arrival)return;
     return actualPlace(pop,index,id,bits,what,zoneOf(bits,what,t,pop.profile,id),t<tick?older:prior,t);
   };
   const first=position(since),before=atHere(first),after=atHere(end);
   if(after&&!before){entered++;return;}
   if(before&&!after){left++;return;}
   if(before||after)return;
   // Trace only transition boundaries. Someone who entered and left a
   // hallway between two turns is still counted as having passed through.
   let pos=first,when=since;
   while(when<pop.now){
     const next=Math.min(when<arrival?arrival:Infinity,when<tick?tick:Infinity,when<routeChange?routeChange:Infinity,
        pos?.key===s.place?pos.until:Infinity);
     if(next>=pop.now||next<=when)break;
     pos=position(next);when=next;
     if(atHere(pos)){passed++;break;}
   }
 });
 return {minutes:pop.now-since,entered,left,passed};
}
export function currentTask(pop,id,info){
 const state=stateAt(pop,id);
 if(!state)return '';
 return observed(pop,state.recent[0].code,profession(state.bits,pop.profile),info,state.bits);
}
