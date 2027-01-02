import {labelFor,knownToPlayer,displayFor} from './connections.js';
import {asRemembered,playerLine} from './memory-names.js';
// A player can keep a handful of a particular character’s actual recollections
// past the rolling history limit. No search or pin reads the player's transcript.
const supporting=Object.freeze({recent:90,important:500,pins:5,older:600});
const leading=Object.freeze({recent:500,important:2000,pins:20,older:4000});
export const memoryLimits=card=>card?.mainCharacter?leading:supporting;
export const pinLimit=supporting.pins;
export const privateMemory=m=>m.kind==='private'||!!m.oneToOne;
export function speakerMemory(name,row){
 const how=row.channel==='text'?' texted':row.channel==='call'?' said over the phone':'';
 return name+how+': '+row.text.slice(0,row.channel==='text'?1800:620);
}
// A scene byline is knowledge too. A witness remembers a stranger by
// their visible role until the stranger actually gives their name.
export function publicMotion(s,row,text){
 const masked=displayFor(s,text),c=s.config.cast[row.who];
 if(!c||knownToPlayer(s.people[row.who]))return masked;
 const role=(c.role||'stranger').toLowerCase(),name=labelFor(s,row.who);
 return masked.replaceAll(name,(_,where)=>where===0?'The '+role:'the '+role);
}
export function publicPerformance(s,row){
 return row.beats?row.beats.map(p=>p.kind==='speech'?'“'+p.text+'”':publicMotion(s,row,p.text)).join(' '):displayFor(s,row.text);
}
export function heardPerformance(s,listener,r,row){
 const c=s.config.cast[r.id];
 if(listener===r.id||!r.incidentTag&&knownToPlayer(s.people[r.id]))return speakerMemory(c.name,row);
 return speakerMemory(labelFor(s,r.id),{...row,text:publicPerformance(s,row)});
}
export function keepExperience(p,m,card){
 const limits=memoryLimits(card);
 p.memories.push(m);
 if(p.memories.length<=limits.recent)return;
 // Keep old entries outside the live prompt. Demoting a character does not
 // immediately discard any of their history or pins.
 p.older||=[];
 p.older.push(p.memories.shift());
 if(p.older.length>limits.older)p.older.shift();
}
export function keepImportant(p,m,card){
 p.important||=[];p.important.push(m);
 if(p.important.length>memoryLimits(card).important)p.important.shift();
}
export function preservePins(p,wasMain,isMain){
 if(wasMain&&!isMain&&p.pins?.length>pinLimit)p.carriedPins=p.pins.length;
 if(isMain)delete p.carriedPins;
}
const key=m=>m.time+'|'+(m.playerLabel?'player|':'')+m.text;
export const sameMemory=(a,b)=>key(a)===key(b);
export function remembered(p){
 const keep=new Set((p.pins||[]).map(key)),important=new Set((p.important||[]).map(key));
 const archived=new Set((p.older||[]).map(key));
 const items=new Map();
 for(const m of [...(p.pins||[]),...(p.important||[]),...(p.older||[]),...p.memories]){
   items.set(key(m),{m,archived:archived.has(key(m)),pinned:keep.has(key(m)),important:important.has(key(m))||m.kind==='important'});
 }
 return Array.from(items.values()).reverse().sort((a,b)=>b.m.time-a.m.time);
}
export function togglePin(p,m,card){
 const limit=memoryLimits(card).pins;
 const notes=p.pins||[],index=notes.findIndex(item=>sameMemory(item,m));
 if(index>=0){p.pins=notes.filter((_,i)=>i!==index);if(p.carriedPins)p.carriedPins=p.pins.length>pinLimit?p.pins.length:undefined;return false;}
 if(notes.length>=limit)throw Error('Unpin a memory first. Each person can keep up to '+limit+' pinned moments.');
 if(![...p.memories,...(p.important||[]),...(p.older||[])].some(saved=>sameMemory(saved,m)))throw Error('That person doesn’t remember this.');
 p.pins=[...notes,{time:m.time,text:m.text,...(m.playerLabel?{playerLabel:m.playerLabel}:{}),...(m.speaker?{speaker:m.speaker}:{}),place:m.place,...(m.formerPlace?{formerPlace:m.formerPlace}:{}),kind:m.kind,...(m.moment?{moment:m.moment}:{}),...(m.oneToOne?{oneToOne:true}:{}),literal:m.literal===true}];
 return true;
}
export function dialoguePins(p,publicOnly=false){
 const pins=p.pins?.filter(m=>!publicOnly||!privateMemory(m));
 return pins?.length?pins.map(m=>asRemembered(p,m).slice(0,620)):undefined;
}

// Character ids never change. Upgrade stored speaker prefixes on an edit,
// leaving the words they actually said (and quoted old names) intact.
export function renameVoice(s,id,oldName,newName){
 if(!oldName||!newName||oldName===newName)return;
 if(id==='player'){
   for(const p of Object.values(s.people))if(p.knownName===oldName)p.knownName=newName;
   return;
 }
 const prefixes=[': ',' texted: ',' said over the phone: '].map(v=>oldName+v);
 for(const p of Object.values(s.people)){
    for(const bank of [p.memories,p.pins,p.important,p.older])for(const item of bank||[]){
      if(playerLine(item)||item.speaker&&item.speaker!==id||item.partner&&item.partner!==id)continue;
      if(prefixes.some(prefix=>item.text.startsWith(prefix)))item.text=newName+item.text.slice(oldName.length);
    }
 }
}
