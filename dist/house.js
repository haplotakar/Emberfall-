// A room's identity survives a rename. Optional home details go on the
// room edit so the layout also works when starting a second scene.
import {hasSchool,throughSchool,schoolSound} from './school.js';
import {bedroomOf,bedRoom} from './bedrooms.js';
import {homeOf,residence} from './residences.js';
import {isAddress,placeKind} from './map.js';
import {seedOf} from './names.js';

export const roomUses={auto:'Usual routine',meal:'Meals & tea',rest:'Relaxing',hobby:'Hobbies & study',sleep:'Sleeping'};
export const roomSounds={auto:'Typical for this room',open:'Open to common rooms',near:'Down the hall',closed:'Closed door',silent:'Soundproof'};
export const outside=(cfg,key,id)=>id===(residence(cfg,key)?'main':'door');
const settings=(cfg,key,id)=>cfg.atlas?.roomEdits?.[key]?.[id]?.[2];
export function validRoomOptions(o){
 return !!o&&typeof o==='object'&&Object.keys(o).length===2&&
    typeof o.use==='string'&&Object.hasOwn(roomUses,o.use)&&typeof o.sound==='string'&&Object.hasOwn(roomSounds,o.sound);
}
export function roomOptions(cfg,key,id){
 return settings(cfg,key,id)||{use:'auto',sound:'auto'};
}
export function usualUse(id){
 if(bedRoom(id))return 'sleep';
 if(id==='kitchen')return 'meal';
 if(id==='main'||id==='living')return 'rest';
 if(id==='yard'||id==='balcony')return 'hobby';
 return 'auto';
}
export function useLabel(cfg,key,id,original=false){
 if(outside(cfg,key,id))return 'Arrivals';
 let use=original?'auto':roomOptions(cfg,key,id).use;
 if(use==='auto')use=usualUse(id);
 return use==='auto'?(id==='bath'?'Washing up':'As needed'):roomUses[use];
}
export function defaultSound(cfg,key,id,original=false){
 if(id&&hasSchool(cfg,key)){
   const sound=original?'auto':roomOptions(cfg,key,id).sound;
   return sound==='auto'?schoolSound(id):sound;
 }
 if(!id||!isAddress(cfg,key)||outside(cfg,key,id))return 'silent';
 const {sound,use}=original?{sound:'auto',use:'auto'}:roomOptions(cfg,key,id);
 if(sound!=='auto')return sound;
 if(bedRoom(id)||id==='bath'||use==='sleep')return 'closed';
 if(['living','kitchen','main'].includes(id)||use==='meal'||use==='rest')return 'open';
 return 'near';
}
export function roomSound(s,key,id){
 const usual=defaultSound(s.config,key,id);
 if(usual==='silent')return usual;
 return s.houseDoors?.[key]?.[id]||usual;
}
// Count passages from each doorway to the shared space. Calling out
// carries farther. Two closed doors always block words.
const distance={open:0,near:1,closed:2};
export function earshot(s,from,to,loud=false){
 if(!to||from===to)return;
 if(hasSchool(s.config,s.place))return throughSchool(from,to,loud,id=>roomSound(s,s.place,id));
 if(!isAddress(s.config,s.place))return;
 const cost=distance[roomSound(s,s.place,from)]+distance[roomSound(s,s.place,to)];
 if(cost<=(loud?3:1))return 'clear';
 if(cost<=3)return 'muffled';
}
export function changeDoor(s,id,action){
 const key=s.place;
 if(!['open','closed'].includes(action)||roomSound(s,key,id)==='silent'||roomSound(s,key,id)===action)return false;
 const doors=s.houseDoors??={};
 const current=doors[key]??={};
 if(action===defaultSound(s.config,key,id))delete current[id];
 else current[id]=action;
 if(!Object.keys(current).length)delete doors[key];
 if(!Object.keys(doors).length)delete s.houseDoors;
 return true;
}

// Boundaries are game minutes shared by the world clock. This is a
// position query, never a random draw or a write when a panel opens.
export const homeTimes=[150,390,465,480,645,720,785,900,950,1110,1190,1215,1230,1260,1275,1320,1340,1380];
export function homeRoutine(cfg,id,t,key,locate=true){
 if(!key||!isAddress(cfg,key)||homeOf(cfg,id)!==key)return;
 const minute=t%1440,day=Math.floor(t/1440),late=cfg.cast[id].routine==='late';
 const living=residence(cfg,key)?'living':'main';
 const bit=seedOf(id+'|'+day+'|home');
 const pick=(use,room,task,reason)=>{
   if(use==='sleep')return {room:locate?bedroomOf(cfg,id):null,task,reason};
   const edits=cfg.atlas.roomEdits?.[key];
   const custom=edits&&Object.keys(edits).filter(k=>!outside(cfg,key,k)&&edits[k]?.[2]?.use===use);
   if(custom?.length)return {room:custom[bit%custom.length],task,reason};
   const changed=edits?.[room]?.[2]?.use;
   if(edits?.[room]===null||changed&&changed!=='auto'&&changed!==use)
     return {room:living,task:'Taking a break at home',reason:'Between activities.'};
   return {room,task,reason};
 };
 if(late?minute>=150&&minute<645:minute<390||minute>=1380)
   return pick('sleep','bedroom','Sleeping at home',late?'Resting after a late shift.':'Resting for the next day.');
 if(minute>=390&&minute<465||late&&minute>=645&&minute<700)
   return pick('meal','kitchen','Making breakfast','Getting something to eat before heading out.');
 if(minute>=720&&minute<785)return pick('meal','kitchen','Making lunch','Taking a break for lunch.');
 if(minute>=1110&&minute<1190)return pick('meal','kitchen','Having dinner at home','Making dinner and clearing up.');
 const tea=bit%2?1215:1260;
 if(minute>=tea&&minute<tea+15)
   return pick('meal','kitchen','Making tea','Taking a short break to put the kettle on.');
 if(minute>=900&&minute<950||minute>=1275&&minute<1320){
   const fresh=placeKind(cfg,key)==='apartment'?'balcony':residence(cfg,key)?'yard':null;
   const hobby=pick('hobby',living,'Making time for a hobby','A quiet moment to enjoy '+(cfg.cast[id].interest||'a book')+'.');
   const air=fresh&&cfg.atlas.roomEdits?.[key]?.[fresh];
   if(hobby.room===living&&fresh&&(bit&2)&&air!==null&&(!air?.[2]||['auto','hobby'].includes(air[2].use)))return {room:fresh,task:'Getting some fresh air',reason:'Stepping outside for a quiet moment.'};
   return hobby;
 }
 if(minute>=1320&&!late)
   return pick('sleep','bedroom','Getting ready for bed','Winding down before turning in.');
 return pick('rest',living,'Relaxing at home','Taking some time to unwind.');
}
