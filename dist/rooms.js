import {setScenery} from './scenery-pick.js';
import {hasSchool,schoolStudent,labelForSchool,period} from './school.js';
import {participating} from './pastimes.js';
import {townAt,local} from './locality.js';
import {placeKind,isAddress,playerHome} from './map.js';
import {fold,modernWorld} from './regions.js';
import {bedSlot,bedroomRows,keepBedrooms} from './bedrooms.js';
import {residence} from './residences.js';
import {defaultSound,validRoomOptions,homeRoutine} from './house.js';
import {meetingAt,hostingAt} from './agenda.js';

// The same keys always resolve to the same rooms, even after a reload.
// Area names and descriptions belong to the place, never to a character.
const main=['main','Entrance','The path opens up at the entrance.','front|entrance|exit'];
const reading=['library','Library','A cart of returned books waits between tall shelves. The only sound is the soft shuffle of pages.','stacks|reading room|library stacks'];
const court=['courtyard','Courtyard','Sun-faded notices flutter under a covered walkway around a small courtyard.','quad|campus quad|school courtyard'];
const campus=[
 ['main','Campus entrance','The map just inside the gates points to the lecture building, the library and the student center.','gate|gates|campus gates|campus gate|front gate|entrance|front entrance'],
 ['lecture','Lecture hall','Tiered desks slope down to a wide board. A half-erased diagram is still visible in the corner.','class|classroom|lecture room|auditorium|main lecture hall'],
 ['corridor','Hallway','A class schedule hangs beside a long row of numbered doors.','hall|corridor|main hall|school hallway'],
 reading,
 ['cafe','Cafeteria','Cutlery clinks in the kitchen. Window seats overlook a shaded courtyard.','dining hall|canteen|lunch room|lunchroom|school cafeteria|campus cafe'],
 ['lab','Science lab','Stools are tucked under high benches. A row of glass beakers dries beside the sink.','lab|laboratory|science laboratory|chemistry lab'],
 ['club','Club room','A hand-painted poster hangs above a table crowded with folding chairs.','clubroom|student center|student lounge|student union'],
 ['gym','Gym','A high ceiling catches the echo of every step on the polished floor.','gymnasium|sports hall|practice court'],
 ['office','Faculty office','A sheet of office hours is pinned beside the staff mailboxes.','faculty room|staffroom|staff room|teachers lounge|professor s office'],
 court
];
const classrooms=[
 ['classB','Homeroom B','The desks are arranged in pairs. A hand-drawn class calendar is pinned by the door.','class b|room b|homeroom b'],
 ['music','Music room','A guitar rests on a stand next to the old upright piano.','band room|music club|practice room'],
 ['studio','Art studio','A half-finished landscape faces the window. Sketches dry on a rack.','art club|art room|art class'],
 ['roof','Roof garden','Planters and benches sit behind a tall safety fence. A breeze carries distant cheers from the field.','roof|rooftop|school rooftop']
];
function schoolRooms(cfg){
 return campus.concat(classrooms).map(([id,name,detail,alias])=>[
    id,labelForSchool(id,cfg.magic)||name,
    id==='lecture'?'Sunlight falls across the rows of desks. Two notes are folded up on the window sill.':
    id==='main'?'A path runs from the gates to the shoe lockers. Beyond it, a hall leads to the classrooms.':
    id==='office'?'A row of committee folders shares a table with festival posters.':
    id==='lab'&&cfg.magic?'Small charms trace bright shapes beneath the tall windows.':detail,
    [alias,name,...(id==='lecture'?['class a','room a','homeroom']:[])].filter(Boolean).join('|')]
 );
}
const indoors={
 home:[['main','Living room','The familiar sounds of home settle around you.','lounge|front room|entrance'],
  ['bedroom','Bedroom','The door closes quietly behind you. This is your own space.','room|my room|my bedroom'],
  ['kitchen','Kitchen','A faint scent of tea lingers by the kettle.','dining room'],
  ['bath','Bathroom','The mirror catches a strip of light from the hallway.','bath|shower|washroom'],
  ['door','Front door','The sounds from outside are much clearer here.','doorway|porch|foyer']],
 work:[['main','Reception','A small directory beside the entrance lists the rooms inside.','lobby|entrance|front desk'],
  ['office','Office','Documents lie in neat stacks around a busy workspace.','workspace|my desk|desk|office floor'],
  ['meeting','Meeting room','A long table fills the room. The door muffles sounds from outside.','conference room|boardroom'],
  ['lounge','Break room','Two mismatched cups sit by the window.','breakroom|staff lounge|lunch room|kitchen'],court],
 guild:[['main','Guild entrance','New commissions cover a notice board beside the door.','entrance|main hall|quest board'],
  ['hall','Great hall','A map covers the long table beneath the rafters.','guild lounge|common room'],reading,
  ['training','Training yard','Fresh marks score a row of practice targets.','practice yard|training grounds'],
  ['study','Master’s study','Sealed letters lie neatly arranged by the inkwell.','study|guild office|office'],court],
 tavern:[['main','Main room','Low voices carry between the tables.','entrance|common room|dining room|inside'],
  ['counter','Counter','Clean cups stand in rows within easy reach.','bar|bar counter|register'],
  ['booth','Window booth','A high-backed seat shelters a small table by the window.','booth|corner booth|window seat|window table|private booth'],
  ['patio','Terrace','The sound of conversation fades in the open air.','patio|outside|outdoor seats']],
 market:[['main','Market entrance','A broad walkway opens onto a cluster of stalls.','entrance|main aisle'],
  ['food','Food stalls','Spices and warm bread scent the narrow aisle.','food court|food stall|produce aisle'],
  ['clothes','Clothing shop','Fabric in bright colors hangs alongside a row of mirrors.','boutique|clothes shop|clothing store'],
  ['bookshop','Bookshop','The shelves run from floor to ceiling.','bookstore|book stall']],
 park:[['main','Main gate','Paths branch out beyond the gate.','entrance|gate|garden gate|park entrance'],
  ['pond','Pond','Small ripples spread out across the water.','lake|lakeside|pond side|water s edge'],
  ['path','Walking path','A winding path leads away from the gate.','trail|path|garden path'],
  ['bench','Shaded bench','There is room for two on a bench under the branches.','bench|park bench|benches']],
 docks:[['main','Entrance','Signs point toward the departures area.','gate|main entrance'],
  ['waiting','Waiting area','Clocks line the wall above a row of benches.','waiting room|lobby'],
  ['departures','Departures','The bustle around the departure point rises and falls in waves.','platform|pier|boarding gate']],
 landmark:[main,['inside','Inner hall','Your footsteps sound different beneath the high ceiling.','hall|inside|main hall'],court],
 outdoor:[main,['path','Footpath','A narrow path bends out of sight.','path|trail'],['lookout','Overlook','The view opens out in front of you.','lookout|viewpoint']],
 library:[main,reading,['study','Study room','A lamp casts a warm circle on the desk.','private study|quiet room'],['desk','Lending desk','A basket holds the day’s returns.','front desk|counter']]
};
const frontDoor=[
 ['main','Front door','A doormat lies just outside the closed door.','entrance|door|front step|doorway|porch|outside|landing'],
 ['living','Living room','Two cushions sit at one end of the sofa. A book lies face down on the low table.','lounge|front room|inside|sitting room'],
 ['kitchen','Kitchen','Light falls across a drying rack beside the sink.','dining room'],
 ['bedroom','Bedroom','A bedside lamp casts a small circle of warm light.','bed room'],
 ['bath','Bathroom','A mirror hangs above the washbasin.','bath|shower|washroom']
];
const balcony=['balcony','Balcony','There’s just room for two chairs beside the railing.','terrace'];
const yard=['yard','Back garden','A narrow path winds between the fence and the flower beds.','backyard|yard|garden|back yard'];
export const areaKey=s=>s.room||'main';
export const campusAt=(cfg,key)=>!!(cfg?.atlas&&key&&cfg.locations[key])&&!isAddress(cfg,key)&&/\b(university|college|campus|academy|school|classmate|lectures?)\b/i.test(
 [cfg.locations[key],townAt(cfg,key)===local&&placeKind(cfg,key)==='work'?cfg.atlas.job:'',townAt(cfg,key)===local&&placeKind(cfg,key)==='work'?cfg.atlas.occupation:''].join(' '))&&!/university (?:street|station|district|park)/i.test(cfg.locations[key]);
export function roomDefaults(cfg,key){
 if(!cfg?.atlas||!key)return [main];
 const name=cfg.locations[key]||'';
 let type=placeKind(cfg,key);
 if(isAddress(cfg,key)){
   const own=key===playerHome(cfg);
   const base=own?(type==='apartment'?[...indoors.home,balcony]:indoors.home):frontDoor.concat([type==='apartment'?balcony:yard]);
   const {rows,assigned}=bedroomRows(cfg,key);
   return base.concat(rows).map(row=>{
     const people=Object.keys(assigned).filter(id=>assigned[id]===row[0]);
     if(!people.length)return row;
     const aliases=people.flatMap(id=>id==='player'?['my bedroom','my room']:[cfg.cast[id].name,cfg.cast[id].name.split(' ')[0]]
       .flatMap(n=>[n+'’s bedroom',n+'’s room']));
     return [...row.slice(0,3),[row[3],...aliases].filter(Boolean).join('|')];
   });
 }
 if(hasSchool(cfg,key))return schoolRooms(cfg);
 if(campusAt(cfg,key))return campus;
 if(/\b(library|archives)\b/i.test(name))type='library';
 else if(type==='work'&&(!modernWorld(cfg.preset)||/\bguild\b/i.test(name)))type='guild';
 else if(type==='landmark'&&/\b(gardens?|park|gyoen|grove|forest|falls|lake|beach|trail|cliff|ruins|riverside)\b/i.test(name))type='outdoor';
 else if(type==='park'&&/\b(beach|sea|cliff|woods|coast|forest|shore)\b/i.test(name))type='outdoor';
 return indoors[type]||indoors.landmark;
}
export const roomLimit=24;
export const extraArea=id=>/^area[1-9]\d?$/.test(id)&&Number(id.slice(4))<=roomLimit;
const templates=new Set([main,...campus,...classrooms,...Object.values(indoors).flat(),...frontDoor,balcony,yard].map(([id])=>id));
export const templateId=id=>templates.has(id)||bedSlot(id);
// Old scenes hold their extra areas on the scene itself. On the first edit,
// fold them into the map so an independent new scene also gets the rooms.
function changesFor(s,key){
 return s.config?.atlas?.roomEdits?.[key]??Object.fromEntries((s.rooms?.[key]||[]).map(([id,title,desc])=>[id,[title,desc]]));
}
export function carryRooms(s,cfg,key){
 if(!s.rooms?.[key]||cfg.atlas.roomEdits?.[key])return cfg;
 const roomEdits={...cfg.atlas.roomEdits,[key]:changesFor(s,key)};
 return {...cfg,atlas:{...cfg.atlas,roomEdits}};
}
export function areas(s,key=s.place){
 const base=roomDefaults(s.config,key);
 if(!s.config?.atlas?.roomEdits?.[key]&&!s.rooms?.[key])return base;
 const edits=changesFor(s,key),list=[];
 const customNames=new Set(Object.values(edits).filter(Boolean).map(([title])=>fold(title)));
 for(const row of base){
   const [id,title,,alias]=row,change=edits[id];
   if(change===null&&id!=='main')continue;
   // A former landmark may already have an authored kitchen or bedroom.
   // The existing room keeps its key, text and commitments.
   if(!change&&customNames.has(fold(title))){
     if(id==='main')list.push([id,title+' · Arrival',row[2],alias]);
     continue;
   }
   list.push(change?[id,change[0],change[1],[title,alias].filter(Boolean).join('|')]:row);
 }
 for(const [id,value] of Object.entries(edits))if(value&&!base.some(([key])=>key===id))list.push([id,value[0],value[1]]);
 return list;
}
export function roomNotes(s,key=s.place,room=areaKey(s)){
 return areas(s,key).find(([id])=>id===room)?.[2]||'';
}
export const roomTitle=(s,key=s.place,room=areaKey(s))=>areas(s,key).find(([id])=>id===room)?.[1]||'Entrance';
export function spokenRoom(s,key,room){
 const name=roomTitle(s,key,room);
 return /^(Kitchen|Bedroom|Bathroom|Living room|Balcony|Front door|Back garden)$/.test(name)?'the '+name.toLowerCase():name;
}
export const locationLabel=(s,key=s.place,room=areaKey(s))=>[s.config.locations?.[key]||key,s.config.atlas?roomTitle(s,key,room):''].filter(Boolean).join(' · ');
// Return a new map for every edit. Other scenes, rewinds and abandoned
// setup drafts must not pick up this edit through a shared object.
export function editRoom(s,key,room,change){
 const cfg=s.config;
 if(!cfg.atlas||!cfg.locations?.[key])throw Error('Choose a place on the world map.');
 const current=areas(s,key),base=roomDefaults(cfg,key),edits={...changesFor(s,key)};
 const standard=base.find(([id])=>id===room);
 if(!room){
   let n=1;while(n<=roomLimit&&Object.hasOwn(edits,'area'+n))n++;
   if(n>roomLimit)throw Error('This place already has 24 added areas.');
   if(!change?.title)throw Error('Give this area a name.');
   room='area'+n;
 }else if(!standard&&!current.some(([k])=>k===room))throw Error('Choose a room here.');
 if(change===null){
   if(room==='main')throw Error('Keep an arrival area. You can rename it.');
   if(standard)edits[room]=null;
   else delete edits[room];
 }else{
   if(change==='restore'&&!standard)throw Error('This area has no original version.');
   const title=change==='restore'?standard[1]:String(change.title||'').trim().replace(/\s+/g,' ');
   if(!fold(title)||title.length>48||/sk-or-/i.test(title))throw Error('Give this area a name of 1 to 48 characters.');
   if(current.some(([id,label,,alias])=>id!==room&&[label,...(alias||'').split('|')].some(a=>fold(a)===fold(title))))throw Error('There is already an area with that name.');
   if(change==='restore')delete edits[room];
   else{
     const desc=String(change.description||'').trim()||standard?.[2]||'You step into '+title+'. The sounds from the previous area recede.';
     if(desc.length>460||/sk-or-/i.test(desc))throw Error('Use a description of up to 460 characters.');
     const options=change.options??edits[room]?.[2];
     if(options&&!validRoomOptions(options))throw Error('Choose a room use and sound setting.');
     edits[room]=[title,desc];
     if(options&&(options.use!=='auto'||options.sound!=='auto'))edits[room].push({...options});
   }
 }
 const atlas={...cfg.atlas,roomEdits:{...cfg.atlas.roomEdits,[key]:edits}};
 const next=change===null&&atlas.scenery?.[key]?.[room]?setScenery({...cfg,atlas},key,room,''):{...cfg,atlas};
 return {cfg:isAddress(cfg,key)?keepBedrooms(cfg,next):next,room};
}
export function createRoom(s,name,description=''){
 const next=editRoom(s,s.place,null,{title:name,description});
 s.config=next.cfg;reconcileRooms(s);
 return next.room;
}
export function mentionedRoom(s,key,line){
 const phrase=' '+fold(line)+' ';
 let length=0,match=null;
 for(const [id,title,,alias] of areas(s,key)){
   for(const label of [title,...(alias||'').split('|')]){
     const word=fold(label);
     if(word&&word.length>length&&phrase.includes(' '+word+' ')){match=id;length=word.length;}
   }
 }
 return match;
}
export function roomMove(s,line){
 if(!s.config.atlas||!line)return;
 const text=line.trim().replace(/[.!?]+$/,'');
 if(/\b(?:we|let['’]?s|meet|asks?|tomorrow|together|with|invite|can you|want to|if|don['’]?t|do not|never|won['’]?t|avoid|think|used to|might)\b/i.test(text))return;
 const m=text.match(/(?:^|\b(?:and|then) |,\s*)(?:i\s+)?(?:quietly |slowly )?(?:enter|go|walk|move|step|run|head|return|come|slip|leave for|make my way|wander)(?:\s+(?:back|over|on|up|down|out|away|across|inside|outside))?(?:\s+(?:of|to|into|in|through|towards?|for))?\s+(?:(?:the|a|an|my|our|another|next)\s+)?([^,.!?]{1,72})/i);
 if(!m){
   if(areaKey(s)!=='main'&&/^(?:i )?(?:leave|exit|step outside|walk out)(?: (?:the )?[\w ]+)?$/i.test(text))return {room:'main'};
   return;
 }
 const dest=m[1].replace(/^(?:college|campus|school|university)(?:'s|’s)?\s+/i,'');
 const part=fold(dest);
 if(!part||Object.entries(s.config.locations).some(([k,v])=>k!==s.place&&fold(v)===part))return;
 const existing=areas(s).find(([,title,,alias])=>[title,...(alias||'').split('|')].some(a=>a&&fold(a)===part));
 if(existing)return {room:existing[0]};
 // "Slip past while there's room" and "step back to give her room"
 // are physical actions. Never add a room from a subordinate clause.
 if(/^(?:past|between|beside|aside|away|behind|around|back|in front of|toward|across|give|make|leave)\b|\b(?:while|unless|until|there['’]s|to give|to make|to leave|out of|through the|across the|in the)\b/iu.test(dest))return;
 if(dest.length<=48&&/^(?:(?:room|classroom|lecture hall|lab|studio|office|floor)\s*#?\s*[A-Z]?\d{1,4}[A-Z]?|[\p{L}0-9 &'’.-]{1,34}\s+(?:club ?room|classroom|hallway|locker room|room|lab|lecture hall|office|workshop|studio))$/iu.test(dest))return {title:dest.replace(/^\p{L}/u,l=>l.toUpperCase())};
}
// An actor has a position of their own. No code here consults the player's room.
function preferredRoom(s,id,t,place){
 if(!place||!s.config?.atlas)return 'main';
 const p=s.people[id],a=meetingAt(p,t);
 if(a)return a.room||'main';
 if(participating(s,id,t))return s.pastime.room;
 const hosting=hostingAt(s,id,t);
 if(hosting?.a.place===place)return hosting.a.room;
 const v=p.visit;
 if(v&&t>=v.since&&t<v.until&&v.place===place)return v.room||'main';
 const sc=s.scene;
 if(sc&&t>=sc.since&&t<sc.until&&sc.guests.includes(id)&&sc.place===place)return sc.startRoom||'main';
 if(p.life?.meeting&&p.life.meeting.time<=t&&t<p.life.meeting.time+30)return 'main';
 const routine=homeRoutine(s.config,id,t,place);
 if(routine)return routine.room;
 const student=s.config.cast[id];
 if(hasSchool(s.config,place)&&schoolStudent(student))return period(student,t)?.[0]||'main';
 if(campusAt(s.config,place)&&/student|classmate|lecturer|teacher|professor|scholar|pupil/i.test(s.config.cast[id]?.role)){
   const m=t%1440;
   if(m>=720&&m<785)return 'cafe';
   if(m>=510&&m<720||m>=785&&m<900)return 'lecture';
   if(m>=900&&m<1020)return 'library';
 }
 return 'main';
}
export function actorRoom(s,id,t,place){
 const room=preferredRoom(s,id,t,place);
 if(room==='main'||!s.config?.atlas?.roomEdits?.[place]&&!s.rooms?.[place])return room;
 const list=areas(s,place);
 if(list.some(([key])=>key===room))return room;
 const label=roomDefaults(s.config,place).find(([id])=>id===room)?.[1];
 const custom=label&&list.find(([,name])=>fold(name)===fold(label));
 if(custom)return custom[0];
 // A deleted bedroom doesn't put a sleeping resident out on the doorstep.
 return residence(s.config,place)?list.find(([key])=>key!=='main')?.[0]||null:'main';
}
export function farewell(input){
 const text=String(input).normalize('NFKC').toLowerCase().replaceAll('’',"'");
 if(/\b(?:don'?t|didn'?t|can't|never|without|hate|say your|why|if|when|before|after|not|remember|talk about)\b.{0,32}\b(?:bye|good ?bye|farewell|good ?night|leave|see you)\b/.test(text))return false;
 return /(?:^|[.!*,“"\s])(?:bye(?:[ -]bye)?|good[ -]?bye|farewell|good ?night|see (?:you|ya) (?:later|around|tomorrow|soon)|catch you later|gotta go|i (?:have|need) to go|i(?:'ll| will) see you later|(?:i )?wave(?:s)? (?:goodbye|bye)|i walk away)(?:$|[.!*,…”"\s])/i.test(text)&&!/\b(?:can|could|when will|will|may|might|did|do|want to) (?:i |we )?see (?:you|ya)\b/.test(text);
}

// Editing a place can retire built-in rooms. Preserve user-created areas and
// existing commitments. Move only invalid room references to the entrance.
export function reconcileRooms(s,previous=s.config){
 if(s.houseDoors){
   for(const [key,doors] of Object.entries(s.houseDoors)){
     const rooms=areas(s,key);
     for(const id of Object.keys(doors)){
       const sound=defaultSound(s.config,key,id);
       if(!rooms.some(([k])=>k===id)||sound==='silent'||sound!==defaultSound(previous,key,id))delete doors[id];
     }
     if(!Object.keys(doors).length)delete s.houseDoors[key];
   }
   if(!Object.keys(s.houseDoors).length)delete s.houseDoors;
 }
 if(s.rooms){
   for(const key of Object.keys(s.rooms))if(!s.config.locations[key]||s.config.atlas?.roomEdits?.[key])delete s.rooms[key];
   if(!Object.keys(s.rooms).length)delete s.rooms;
 }
 const repair=item=>{
   if(item?.place&&item.room&&!areas(s,item.place).some(([k])=>k===item.room))item.room='main';
 };
 repair(s);
 for(const entry of s.phone?.book||[])repair(entry.inviteAt);
 for(const row of s.log||[])repair(row.inviting);
 for(const e of s.incidentIdeas||[])if(e.trigger&&(!s.config.locations?.[e.trigger.place]||!areas(s,e.trigger.place).some(([id])=>id===e.trigger.room)))delete e.trigger;
 for(const person of Object.values(s.people)){
   repair(person.visit);repair(person.proposal);
   if(person.lastRoom&&person.lastPlace&&!areas(s,person.lastPlace).some(([k])=>k===person.lastRoom))person.lastRoom='main';
   for(const plan of person.arrangements||[])repair(plan);
 }
 if(s.invite?.site.room){
   const site=s.invite.site;
   if(!areas(s,site.key).some(([k])=>k===site.room)||site.room===areaKey(s))delete s.invite;
   else site.name=roomTitle(s,site.key,site.room);
 }else if(s.invite?.site.key)s.invite.site.name=s.config.locations[s.invite.site.key];
}
