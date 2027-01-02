import {themeText} from './settings.js';
import {displayFor,labelFor} from './connections.js';
import {publicMotion} from './memory.js';

// Use the same words in search and in the reader. Name masking applies to
// narrator prose and actions, never to a character's spoken introduction.
export const display=(r,s)=>r.literal||['you','thought'].includes(r.who)?r.text:themeText(r.text,r.who,s.config);
export const lineText=(s,r)=>['event','narrator'].includes(r.who)?displayFor(s,display(r,s)):display(r,s);
export const motionText=(s,r,beat)=>r.incidentTag?publicMotion(s,r,beat.text):displayFor(s,beat.text);
export const playerName=s=>s.name==='Traveler'?'You':s.name;

export function sceneLines(s,waiting=false){
 const lines=[],names=new Map([['you',playerName(s)],['narrator','Narrator'],['event','Events'],['roll','Dice rolls']]);
 for(let i=s.log.length-1;i>=0;i--){
   const r=s.log[i];
   if(r.who==='thought'||r.unsent||r.channel==='text'||r.groupId||r.delivery==='failed'||r.delivery==='pending')continue;
   if(waiting&&(s.lastReply?.index===i||s.lastReply?.follow?.index===i))continue;
   const add=(who,words,part=0)=>{
     const text=words?.replace(/\s+/gu,' ').trim();
     if(!text)return;
     if(!names.has(who))names.set(who,s.config.cast[who]?labelFor(s,who):'Narrator');
     lines.push({index:i,part,who,name:names.get(who),text,time:r.time,call:r.channel==='call'});
   };
   if(r.beats?.length&&!r.channel){
     for(let n=r.beats.length-1;n>=0;n--){
       const beat=r.beats[n];
       if(beat.kind==='action')add('narrator',motionText(s,r,beat),n);
       else add(r.who,beat.text,n);
     }
   }else if(r.segments){
     add(r.who,r.segments.filter(p=>p.kind==='say'||p.kind==='do').map(p=>p.text).join(' '));
   }else add(r.who,lineText(s,r));
 }
 return lines;
}

// Literal, case-insensitive search. Split the excerpt before escaping each
// piece in the view. A long line should show the match, even near its end.
export function matches(lines,who,phrase){
 const query=phrase.trim().replace(/\s+/gu,' ').toLowerCase(),found=[];
 for(const line of lines){
   if(who&&line.who!==who)continue;
   const pos=query?line.text.toLowerCase().indexOf(query):0;
   if(pos<0)continue;
   const start=Math.max(0,pos-35),end=Math.min(line.text.length,start+Math.max(112,query.length+50));
   found.push({...line,lead:(start?'…':'')+line.text.slice(start,pos),match:line.text.slice(pos,pos+query.length),
     tail:line.text.slice(pos+query.length,end)+(end<line.text.length?'…':'')});
 }
 return found;
}

export const windowSize=40;
export function windowStart(length,at=length){
 return Math.max(0,Math.min(at,length-windowSize));
}

// The engine can trim the head of a 450-entry scene or clone it for a
// turn. Prefer exact identity and keep neighboring rows as a fallback.
export function followRow(rows,previous,index){
 const old=previous[index];
 if(!old)return -1;
 const exact=rows.indexOf(old);
 if(exact>=0)return exact;
 const same=r=>r&&r.time===old.time&&r.who===old.who&&r.channel===old.channel&&r.text===old.text;
 if(same(rows[index]))return index;
 return rows.findIndex(same);
}
