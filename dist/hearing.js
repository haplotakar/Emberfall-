import {activity,add,advance,memory,present} from './world.js';
import {hasSchool} from './school.js';
import {isAddress} from './map.js';
import {addressMatch} from './addressing.js';
import {knownToPlayer,labelFor} from './connections.js';
import {fold} from './regions.js';
import {confidential} from './knowledge.js';
import {actorRoom,areaKey,roomTitle,spokenRoom} from './rooms.js';
import {earshot,changeDoor,roomSound} from './house.js';
import {meetingAt,hostingAt} from './agenda.js';
import {participating} from './pastimes.js';
import {heardName} from './memory-names.js';

const low=/\b(?:whisper\w*|murmur\w*|quietly|privately|softly|aside|under (?:my|his|her|their) breath|lowers? (?:my|his|her|their) voice|in (?:a )?low voice)\b/i;
const raises=/\b(?:call(?:s|ing)? out|shout\w*|yell\w*|holler\w*|raise(?:s)? my voice)\b/i;
const personal=words=>low.test(words)||confidential(words);
const indoor=s=>!s.trip&&!s.phone?.active&&(isAddress(s.config,s.place)||hasSchool(s.config,s.place));
const sleeping=task=>/sleep|resting at home/i.test(task);
function listeners(s,loud){
 if(!indoor(s))return [];
 const result=[],from=areaKey(s);
 if(roomSound(s,s.place,from)==='silent')return result;
 for(const id of Object.keys(s.people)){
   const [,key,task]=activity(id,s.time,s);
   if(key!==s.place||sleeping(task))continue;
   const to=actorRoom(s,id,s.time,key);
   const level=earshot(s,from,to,loud);
   if(level)result.push({id,room:to,clear:level==='clear'});
 }
 return result;
}
function overheard(s,id,text,place,time){
 const m=memory(s,id,text,'witnessed',place);
 // A sound is evidence, never a conversation with the listener. The
 // listener may recall it privately. It cannot establish a promise.
 m.time=time;m.oneToOne=true;m.literal=true;m.overheard=true;
 return m;
}
const topic=(origin,who,words)=>'From '+origin+' I heard '+who+' say “'+words.slice(0,450)+'”. I couldn’t see into the room.';
function named(s,words){
 const ids=Object.keys(s.people).filter(id=>knownToPlayer(s.people[id]));
 const has=name=>name&&(' '+fold(words)+' ').includes(' '+fold(name)+' ');
 const exact=ids.filter(id=>has(s.config.cast[id].name));
 if(exact.length===1)return exact[0];
 const possible=ids.filter(id=>has(s.config.cast[id].name.split(' ')[0])||has(s.phone?.aliases?.[id]));
 return possible.length===1?possible[0]:possible.length?null:addressMatch(s,'player',words,ids);
}
function available(s,id){
 const p=s.people[id],t=s.time;
 return p.anger<15&&!meetingAt(p,t)&&!hostingAt(s,id,t)&&!participating(s,id,t)&&
   !(p.visit&&p.visit.since<=t&&t<p.visit.until)&&!(s.scene?.guests.includes(id)&&t<s.scene.until)&&
   !(p.life?.meeting&&p.life.meeting.time<=t&&t<p.life.meeting.time+30);
}
// Evaluate at the speaker's actual time and room, before the next tick.
export function speakAtHome(s,parsed,allowArrival=true){
 const words=parsed.spoken.join(' ');
 if(!words||!indoor(s)||personal(parsed.visible))return;
 const acts=parsed.actions.join(' '),loud=raises.test(acts)||/^hey\b.*!$/i.test(words);
 const group=listeners(s,loud);
 const ask=allowArrival&&/\b(?:come (?:in )?here|come (?:on )?(?:over|in) (?:here|for a)|join me|i need (?:you|help) (?:in )?here)\b/i.test(words)&&
    !/\b(?:if|later|before|tomorrow|don['’]?t|not|never|won['’]?t|can['’]?t|said|asked|wish|when|after)\b/i.test(words);
 const who=ask&&named(s,words+' '+(loud?acts:''));
 const origin=spokenRoom(s,s.place,areaKey(s));
 let approaching;
 for(const {id,room,clear} of group){
   const p=s.people[id];
   if(clear&&who===id&&available(s,id)){
     approaching={id,room,task:activity(id,s.time,s)[2]};
     continue;
   }
   if(clear)overheard(s,id,topic(origin,heardName(p),words),s.place,s.time);
   else{
     const text='I heard voices from '+origin+', too muffled to make out.';
     if(!p.memories.slice(-6).some(m=>m.text===text&&s.time-m.time<15))overheard(s,id,text,s.place,s.time);
   }
 }
 if(approaching){
   const {id,room}=approaching;
   advance(s,1,false);
   const [,key,task]=activity(id,s.time,s);
   if(key===s.place&&!sleeping(task)&&available(s,id)){
     const p=s.people[id];
     p.visit={since:s.time,until:s.time+12,place:key,room:areaKey(s),task:'Answering a call from another room',reason:'Heard a familiar voice calling me over.'};
     add(s,'narrator',labelFor(s,id)+' comes in from '+spokenRoom(s,key,room)+'.',{literal:true});
     let line='Hey, you called?';
     if(/need help|help me/i.test(words))line='I’m here. What do you need?';
     else if(/making tea/i.test(approaching.task))line='I left the kettle on. What’s up?';
     else if(/dinner/i.test(approaching.task))line='I’ve got a minute before I clear the table. What’s up?';
     else if(/hobby/i.test(approaching.task))line='You caught me taking a break. What’s up?';
     return {joined:id,line};
   }
   overheard(s,id,topic(origin,heardName(s.people[id]),words),s.place,s.time-1);
 }
 if(loud&&!present(s).length)return {called:true};
}
export function audienceForReply(s,r){
 if(r.quiet||r.channel||r.shown||r.incidentTag||r.enRoute||r.groupId||!indoor(s)||personal(r.input||''))return;
 const heard=listeners(s,false).filter(x=>x.clear&&x.id!==r.id&&!r.witnesses.includes(x.id)).map(x=>x.id);
 if(heard.length)return {heard,origin:spokenRoom(s,s.place,areaKey(s))};
}
function dialogueOnly(row){
 if(!row?.text||personal(row.text))return '';
 // Freeform narration can include a movement in the same sentence as
 // a quote. Fail closed unless speech is explicitly marked.
 const parts=row.beats?row.beats.filter(b=>b.kind==='speech').map(b=>b.text):
   Array.from(row.text.matchAll(/[“"]([^”"“]+)[”"]/g),m=>m[1]);
 const words=parts.join(' ').replace(/\*[^*]*\*|\([^)]*\)/g,' ').trim();
 return personal(words)?'':words;
}
export function hearReply(s,r,row,previous){
 if(!r.across||r.quiet||r.channel||row.channel||r.shown)return;
 const words=dialogueOnly(row),prior=dialogueOnly(previous);
 if(!words&&!prior)return;
 for(const id of r.across.heard){
   const p=s.people[id];
   if(!p)continue;
   const voice=p.castTies?.[r.id]||p.life?.connections?.[r.id]?.stage>=1?s.config.cast[r.id].name:'another voice';
   const format=line=>topic(r.across.origin,voice,line);
   const old=prior&&format(prior),next=words&&format(words);
   if(old===next)continue;
   if(old){
     const match=m=>m.time===row.time&&m.text===old;
     const pinned=p.pins?.find(match);
     if(pinned&&next)pinned.text=next;
     for(const bank of ['memories','older','important','pins'])if(p[bank])p[bank]=p[bank].filter(m=>!match(m));
   }
   if(next)overheard(s,id,next,r.place,row.time);
 }
}
export function operateDoor(s,how){
 const room=areaKey(s);
 if(!indoor(s)||!changeDoor(s,room,how))return false;
 add(s,'event',roomTitle(s)+' · Door '+(how==='closed'?'closed':'opened'),{literal:true});
 return true;
}
