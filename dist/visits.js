import {clockAt,conflicts,activePlans,savePlan,waitingTime,hostingDuring,reserveHost} from './agenda.js';
import {activity} from './world.js';
import {actorRoom,areas,areaKey} from './rooms.js';
import {townOf,townDistance} from './locality.js';
import {townCenter} from './towns.js';
import {travelTime} from './geography.js';
import {returning} from './return-travel.js';
import {invitation,wordsOf,visitDelay,visitResponse,visitSpot,promptVisit,saysComing,turnsDown} from './visit-language.js';
import {lineInfo} from './plan-language.js';

export function estimateArrival(s,id,details,now){
 const start=details.time;
 // Use the speaker's own routine, never the player's current travel speed
 // or position. Allow enough time to walk from another room.
 const cfg=s.config;
 const home=townOf(cfg,cfg.cast[id]),nowAt=activity(id,now,s)[1];
 const current=!nowAt&&returning(s,id,now);
 const free=current?current.until:now;
 const at=activity(id,Math.max(now,start-1),s)[1];
 const from=at||(!current&&nowAt)||(cfg.atlas?.towns?townCenter(cfg,home):'home');
 const cost=from===details.place?(actorRoom(s,id,start,from)!==(details.room||'main')?2:0):travelTime(cfg,from,details.place);
 // Even when the predicted shift will be back in their home town,
 // someone still visiting another city cannot appear there immediately.
 const least=nowAt?townDistance(cfg,nowAt,details.place):0;
 const required=Math.max(cost,now+least>start?least:0);
 const depart=Math.max(now,start-required),arrival=Math.max(start,Math.max(depart,free)+required);
 const until=Math.max(start+waitingTime,arrival+15);
 return {depart,arrival,until};
}

// A visit starts from the guest's current position, even when work, a new
// day, or the opening scene ends before they arrive. Keep the ETA in world
// minutes. The same calendar drives location, room, memory and encounters.
export function visitRoute(s,id,spot,now=s.time,minutes=0){
 const cfg=s.config,p=s.people[id],{place,room='main'}=spot;
 if(!p||!cfg.locations[place]||!areas(s,place).some(([key])=>key===room))return {error:'Choose a meeting spot on the map.'};
 const scheduled=spot.time!=null;
 if(scheduled&&(!Number.isSafeInteger(spot.time)||spot.time<now))return {error:'The agreed time has already passed.'};
 const current=activity(id,now,s)[1];
 if(!scheduled&&current===place&&actorRoom(s,id,now,place)===room)return {here:true};
 const previous=activePlans(p,now).find(a=>a.visit&&a.place===place&&a.room===room&&
    (scheduled?a.time===spot.time:a.depart<=now));
 if(previous)return {previous};
 let depart=now,arrival;
 if(scheduled){
   ({depart,arrival}=estimateArrival(s,id,spot,now));
 }else{
   const back=!current&&returning(s,id,now);
   const from=current||townCenter(cfg,townOf(cfg,cfg.cast[id]))||'home';
   const distance=from===place?2:Math.max(2,travelTime(cfg,from,place));
   arrival=Math.max(now+minutes,(back?.until||now)+distance);
 }
 arrival=Math.max(arrival,s.time+1);
 const until=arrival+waitingTime;
 if(committed(s,id,depart,until)||hostingDuring(s,id,depart,until))
   return {error:'They already have a commitment around that time.'};
 return {depart,arrival,until};
}

function committed(s,id,depart,until){
 const p=s.people[id],peer=p.life?.meeting;
 return conflicts(p,depart,until)||peer&&peer.status!=='missed'&&peer.time<until&&peer.time+30>depart||
   s.phone?.groups?.some(g=>{
     const a=g.invitation;
     return a&&a.at<until&&a.until>depart&&(a.present||a.yes).includes(id);
   })||s.trip?.id===id;
}

// Only a caller already at the destination is hosting. For a later visit
// they can go about their day, then travel back in time to meet the guest.
const stayFor=180;
function hostWindow(s,a,now){
 const id=a.invitedBy;
 if(!s.people[id]||activity(id,now,s)[1]!==a.place||actorRoom(s,id,now,a.place)!==a.room)return false;
 const {depart,arrival}=a.arrival-now<=stayFor?{depart:now,arrival:now}:
   estimateArrival(s,id,{place:a.place,room:a.room,time:a.arrival},now);
 if(arrival>a.arrival||committed(s,id,depart,a.until))return false;
 const other=hostingDuring(s,id,depart,a.until)?.a;
 if(other&&(other.place!==a.place||other.room!==a.room))return false;
 return {depart,arrival};
}
export function restoreHosts(s){
 // Older saves have a caller but no hosting flag. A deliberate goodbye or
 // an invitation made remotely sets false and must survive another load.
 for(const p of Object.values(s.people))for(const a of p.arrangements||[]){
   if(a.invitedBy&&a.host==null&&a.status==='confirmed'&&a.arrival>s.time)
     reserveHost(s,a,hostWindow(s,a,s.time));
 }
}

export function beginVisit(s,id,q,now=s.time,minutes=0){
 const p=s.people[id],route=visitRoute(s,id,q,now,minutes);
 if(route.error)return {kind:'conflict',guest:id,error:route.error};
 if(route.here||route.previous){
   if(p.proposal?.visit)delete p.proposal;
   return route.here?{kind:'here',guest:id}:{kind:'visiting',a:route.previous,guest:id};
 }
 const a={...route,created:now,time:q.time??route.arrival,place:q.place,room:q.room||'main',title:'Visit',status:'confirmed',
    channel:q.channel||'manual',from:q.from||'player',visit:true};
 if(q.invitedBy)a.invitedBy=q.invitedBy;
 // Keep a separate invitation from someone in the room from erasing an
 // unrelated conversation about a future appointment with the player.
 const keep=p.proposal;
 if(!savePlan(p,a))return {kind:'conflict',guest:id,error:'The calendar is full.'};
 if(q.invitedBy)reserveHost(s,a,hostWindow(s,a,now));
 if(keep&&q.invitedBy)p.proposal=keep;
 return {kind:'visiting',guest:id,a};
}
export function visitEstimate(s,id,q){
 const route=visitRoute(s,id,q);
 if(route.here)return 'Already together';
 if(route.error)return 'Already committed. Decline or propose another time.';
 return 'If you accept, leave now. Expected arrival '+clockAt(route.previous?.arrival??route.arrival);
}

export function visitIntent(s,id,line,who,channel,t,prev,at){
 if(!['call','text'].includes(channel))return;
 const p=s.people[id],v=wordsOf(line);
 const asked=invitation(s,id,line,who,t,at);
 const own=who==='player';
 const pending=prev?.visit;
 // A separate response to an invitation has to come from the other side.
 // The first "come over" is a request, never an acceptance by the guest.
 if(pending&&who!==prev.from){
   const info=lineInfo(s,line,t,prev,true,id,who);
   let result=visitResponse(line,info,own,t);
   if(result==='place'&&info.place===prev.place&&(!info.room||info.room==='main'||info.room===prev.room))result='yes';
   if(prev.paused&&!info.direct&&!saysComing(line)&&!asked)return {handled:true};
   if(result==='no'){
     delete p.proposal;
     return {kind:'declined'};
   }
   if(result==='yes'||own&&asked?.immediate){
     if(!prev.place||prev.unmapped)return {kind:'proposal',a:prev};
     const minutes=visitDelay(line)??(info.time!=null?Math.max(0,info.time-t):0);
     const res=beginVisit(s,id,prev,t,minutes);
     if(res.kind==='conflict')delete p.proposal;
     return res;
   }
   if(result==='where'){
     p.proposal={...prev,clarify:true,updated:t};
     return {handled:true};
   }
   if(result==='counter'||result==='place'){
     // "How about seven?" is still being discussed. A plain yes to
     // "later" cannot resurrect an earlier right-now interpretation.
     p.proposal={...prev,visit:undefined,clarify:undefined,paused:undefined,updated:t};
     return {fallback:true};
   }
   if(info.paused)p.proposal={...prev,paused:true};
   return {handled:true};
 }
 if(pending&&who===prev.from&&!asked){
   if(turnsDown(line)||/\b(?:cancel|call it off)\b/.test(v)){
     delete p.proposal;
     return {kind:'declined'};
   }
   const detail=lineInfo(s,line,t,prev,true,id,who);
   if(detail.time!=null||detail.nextDay!=null){
     p.proposal={...prev,visit:undefined,clarify:undefined};return {fallback:true};
   }
   if(prev.clarify||promptVisit(line)||detail.place){
     const dest=detail.place||/\b(?:here|where i am)\b/.test(v)?visitSpot(s,id,line,who,at):prev;
     const next={...prev,place:dest.place,room:dest.room||'main',unmapped:dest.unmapped,updated:t,paused:false,clarify:false};
     p.proposal=next;return {kind:'proposal',a:next};
   }
   if(detail.paused)p.proposal={...prev,paused:true};
   return {handled:true};
 }
 if(asked?.immediate){
   const {place,room='main',unmapped}=asked;
   const route=place&&visitRoute(s,id,{place,room},t);
   if(route?.here)return {kind:'here',guest:id};
   if(route?.previous)return {kind:'visiting',guest:id,a:route.previous};
   const q={place,room,unmapped,updated:t,channel,from:who,title:'Visit',visit:true};
   p.proposal=q;
   return {kind:'proposal',a:q};
 }
 if(!pending&&prev&&prev.time==null&&prev.place&&prev.from===who&&promptVisit(line)&&!turnsDown(line)){
   const q={...prev,visit:true,updated:t,paused:false};
   p.proposal=q;return {kind:'proposal',a:q};
 }
 if(asked)return {scheduled:asked};
}

// Only actual upcoming visits in the room qualify for the wait shortcut.
export function nextVisitor(s){
 if(s.trip||s.invite||s.pendingCheck||s.phone?.active||s.incident?.live)return;
 let next;
 for(const [id,p] of Object.entries(s.people)){
   for(const a of p.arrangements||[]){
     if(a.visit&&a.status==='confirmed'&&a.arrival>s.time&&a.place===s.place&&a.room===areaKey(s)&&
        (!next||a.arrival<next.a.arrival))next={id,a};
   }
 }
 return next;
}
