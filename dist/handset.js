import {tickGroups} from './group-messages.js';
// Availability and receipts are clock events, not background AI calls.
// The text stays on the handset until its actual recipient can read it.
import {hasNumber,labelFor} from './connections.js';
import {activity,add,exchangeMemory} from './world.js';
import {dayTime} from './agenda.js';

import {modernWorld} from './regions.js';
export const hasPhone=cfg=>modernWorld(cfg.preset);
export const connected=s=>hasPhone(s.config)?s.phone?.active:undefined;
export const canUsePhone=s=>hasPhone(s.config)&&!connected(s)&&!s.pendingCheck&&!s.trip&&!s.invite&&!s.pending;
export const handset=s=>s.phone??={serial:0,book:[]};
export const contactName=(s,id)=>s.phone?.aliases?.[id]||labelFor(s,id);
export function setAlias(s,id,value){
 if(!hasNumber(s,id))throw Error('Only phone contacts can have nicknames.');
 const text=value.trim().replace(/\s+/g,' ').slice(0,36),phone=handset(s);
 const aliases=phone.aliases??={};
 if(text)aliases[id]=text;
 else delete aliases[id];
}
export const timing={now:'Immediate replies',life:'Follow their schedule'};
const unavailable=/\b(?:exam|exams|lecture|at school|in (?:a |an )?(?:(?:morning|afternoon|evening) )?class|classes|in a lesson|studying|teaching|on duty|at work|working|extra work|work shift|shift|tending the bar|helping customers|making deliveries|sleep\w*|asleep|resting|out of reach|traveling|on patrol|performing|in a confrontation|in a meeting|driving|finishing work|finishing a project|preparing tomorrow['’]s lesson|training)\b/i;
export const busyActivity=task=>unavailable.test(task)&&!/\b(?:lunch|break|between classes|off duty)\b/i.test(task);
export function canRead(s,id){
 if(!hasNumber(s,id))return false;
 if(s.phone?.timing!=='life')return true;
 const p=s.people[id];
 if(p.avoidUntil>s.time||p.spaceRequested||s.phone?.active?.id===id||s.trip?.id===id)return false;
 const task=activity(id,s.time,s)?.[2]||'';
 return !busyActivity(task);
}
export function delayed(s,id){
 return (s.phone?.book||[]).filter(e=>e.id===id&&e.tag==='text'&&e.who==='you'&&e.queued);
}
export const isReady=(s,id)=>canRead(s,id)&&delayed(s,id).some(e=>e.readAt!=null);
export function readyContacts(s){
 const p=s.phone;if(!p?.book)return [];
 const ids=[...new Set(p.book.filter(e=>e.queued&&e.readAt!=null).map(e=>e.id))];
 return ids.filter(id=>canRead(s,id));
}
export function waitToRead(s,id,entry){
 const batch=delayed(s,id);
 if(batch.length>=12)throw Error('There are already 12 waiting messages. Get their reply first.');
 if(batch.length||!canRead(s,id)){
    entry.queued=true;
    readWhenFree(s,id);
    return true;
 }
 entry.readAt=s.time;
 return false;
}
export function readWhenFree(s,id){
 if(!canRead(s,id))return;
 const batch=delayed(s,id);
 if(!batch.length)return;
 for(const row of batch){
    if(row.readAt!=null)continue;
    row.readAt=s.time;
    const m=exchangeMemory(s,id,row.text,{id,channel:'text',quiet:true,witnesses:[id]},'texted');
    m.sentAt=row.time;
 }
 return batch;
}
export function delayedContext(batch){
 return {received:dayTime(batch[0].readAt),sent:batch.map(m=>({at:dayTime(m.time),text:m.text.slice(0,600)})),
   instruction:'You just caught up with these messages. Answer their current point once. Use the original send times, and check whether a proposed time has passed.'};
}
export function missedCall(s,id){
 const p=handset(s);
 if(canRead(s,id))return false;
 const queue=p.callbacks??={};
 if(!queue[id])queue[id]={missed:s.time};
 delete queue[id].ready;
 return true;
}
export function availableCallbacks(s){
 return Object.keys(s.phone?.callbacks||{}).filter(id=>s.phone.callbacks[id].ready!=null&&canRead(s,id));
}
export function waitingForPhone(s){
 const p=s.phone;
 return !!p&&(Object.keys(p.callbacks||{}).length>0||p.book?.some(e=>e.queued&&e.readAt==null)||
     p.groups?.some(g=>g.invitation?.at>s.time||g.members.some(id=>g.messages.some(m=>m.who!==id&&!m.seen.includes(id)))));
}
export function tickPhone(s){
 const p=s.phone;
 if(!p?.book)return;
 tickGroups(s);
 const queued=new Set(p.book.filter(e=>e.queued&&e.readAt==null).map(e=>e.id));
 for(const id of queued)readWhenFree(s,id);
 for(const [id,call] of Object.entries(p.callbacks||{})){
   if(!hasNumber(s,id)||s.time-call.missed>2*1440){delete p.callbacks[id];continue;}
   if(!canRead(s,id)||call.ready!=null||s.time<call.missed+10)continue;
   call.ready=s.time;
   add(s,'event',labelFor(s,id)+' tried to call back.',{literal:true});
 }
}
export function validateHandset(s,valid,actor){
 const p=s.phone;if(!p)return;
 const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=s.time;
 const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
 if(p.timing!=null)valid(typeof p.timing==='string'&&Object.hasOwn(timing,p.timing));
 if(p.aliases!=null)valid(object(p.aliases)&&Object.entries(p.aliases).every(([id,n])=>actor(id)&&typeof n==='string'&&n.length<=36));
 if(p.callbacks!=null)valid(object(p.callbacks)&&Object.entries(p.callbacks).every(([id,m])=>actor(id)&&m&&time(m.missed)&&
     (m.ready==null||time(m.ready)&&m.ready>=m.missed)));
 for(const e of p.book){
   if(e.readAt!=null)valid(e.tag==='text'&&e.who==='you'&&time(e.readAt)&&e.readAt>=e.time);
   if(e.queued!=null)valid(e.tag==='text'&&e.who==='you'&&e.queued===true);
 }
}
