import {fold,modernWorld} from './regions.js';
import {meetingAt} from './agenda.js';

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
export const areaKey=s=>s.room||'main';
export const campusAt=(cfg,key)=>!!cfg.atlas&&/\b(university|college|campus|academy|school|classmate|lectures?)\b/i.test(
 [cfg.locations[key],key==='work'?cfg.atlas.job:'',key==='work'?cfg.atlas.occupation:''].join(' '))&&!/university (?:street|station|district|park)/i.test(cfg.locations[key]);
export function areas(s,key=s.place){
 const cfg=s.config;
 if(!cfg?.atlas||!key)return [main];
 const name=cfg.locations[key]||'';
 let type=cfg.atlas.extra?.[key]?.kind||key;
 if(campusAt(cfg,key))return campus.concat(s.rooms?.[key]||[]);
 if(/\b(library|archives)\b/i.test(name))type='library';
 else if(type==='work'&&(!modernWorld(cfg.preset)||/\bguild\b/i.test(name)))type='guild';
 else if(type==='landmark'&&/\b(gardens?|park|gyoen|grove|forest|falls|lake|beach|trail|cliff|ruins|riverside)\b/i.test(name))type='outdoor';
 else if(type==='park'&&/\b(beach|sea|cliff|woods|coast|forest|shore)\b/i.test(name))type='outdoor';
 return (indoors[type]||indoors.landmark).concat(s.rooms?.[key]||[]);
}
export const roomTitle=(s,key=s.place,room=areaKey(s))=>areas(s,key).find(([id])=>id===room)?.[1]||'Entrance';
export const locationLabel=(s,key=s.place,room=areaKey(s))=>[s.config.locations?.[key]||key,s.config.atlas?roomTitle(s,key,room):''].filter(Boolean).join(' · ');
export function createRoom(s,name){
 if(!s.config.atlas)throw Error('Choose a place on the world map.');
 const title=String(name||'').trim().replace(/\s+/g,' ');
 if(!fold(title)||title.length>48)throw Error('Give this area a name of 1 to 48 characters.');
 if(areas(s).some(([,label,,alias])=>[label,...(alias||'').split('|')].some(a=>fold(a)===fold(title))))throw Error('There is already an area with that name.');
 s.rooms??={};const rooms=s.rooms[s.place]??=[];
 if(rooms.length>=24)throw Error('This place already has 24 added areas.');
 const key='area'+(rooms.length+1);
 rooms.push([key,title,'You step into '+title+'. The sounds from the previous area recede.']);
 return key;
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
 if(dest.length<=48&&/^(?:(?:room|classroom|lecture hall|lab|studio|office|floor)\s*#?\s*[A-Z]?\d{1,4}[A-Z]?|[\p{L}0-9 &'’.-]{1,34}\s+(?:club ?room|classroom|hallway|locker room|room|lab|lecture hall|office|workshop|studio))$/iu.test(dest))return {title:dest.replace(/^\p{L}/u,l=>l.toUpperCase())};
}
// An actor has a position of their own. No code here consults the player's room.
export function actorRoom(s,id,t,place){
 if(!place||!s.config?.atlas)return 'main';
 const p=s.people[id],a=meetingAt(p,t);
 if(a)return a.room||'main';
 const v=p.visit;
 if(v&&t>=v.since&&t<v.until&&v.place===place)return v.room||'main';
 const sc=s.scene;
 if(sc&&t>=sc.since&&t<sc.until&&sc.guests.includes(id)&&sc.place===place)return 'main';
 if(p.life?.meeting&&p.life.meeting.time<=t&&t<p.life.meeting.time+30)return 'main';
 if(campusAt(s.config,place)&&/student|classmate|lecturer|teacher|professor|scholar|pupil/i.test(s.config.cast[id]?.role)){
   const m=t%1440;
   if(m>=720&&m<785)return 'cafe';
   if(m>=510&&m<720||m>=785&&m<900)return 'lecture';
   if(m>=900&&m<1020)return 'library';
 }
 return 'main';
}
export function farewell(input){
 const text=String(input).normalize('NFKC').toLowerCase().replaceAll('’',"'");
 if(/\b(?:don'?t|didn'?t|can't|never|without|hate|say your|why|if|when|before|after|not|remember|talk about)\b.{0,32}\b(?:bye|good ?bye|farewell|good ?night|leave|see you)\b/.test(text))return false;
 return /(?:^|[.!*,“"\s])(?:bye(?:[ -]bye)?|good[ -]?bye|farewell|good ?night|see (?:you|ya) (?:later|around|tomorrow|soon)|catch you later|gotta go|i (?:have|need) to go|i(?:'ll| will) see you later|(?:i )?wave(?:s)? (?:goodbye|bye)|i walk away)(?:$|[.!*,…”"\s])/i.test(text)&&!/\b(?:can|could|when will|will|may|might|did|do|want to) (?:i |we )?see (?:you|ya)\b/.test(text);
}
