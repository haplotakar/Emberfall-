import {visitChange} from './visit-calls.js';
import {visitIntent,visitEstimate,visitRoute,estimateArrival} from './visits.js';
import {activePlans,clockAt,conflicts,currentProposal,dayOf,dayTime,meetingAt,openPlan,planStatus,savePlan,waitingTime,hostingAt,hostingDuring} from './agenda.js';
import {relativeTerm} from './addressing.js';
import {areas,locationLabel} from './rooms.js';
import {audible} from './performance.js';
import {lineInfo,laterPlan} from './plan-language.js';
import {activity} from './world.js';

const channelName=channel=>channel==='text'?'text':channel==='call'?'call':channel==='manual'?'journal':'in person';
export const participantPlans=(s,id)=>activePlans(s.people[id],s.time);
export function wherePlan(s,q){
 if(q.formerPlace)return [q.formerPlace,q.formerRoom,'Removed from map'].filter(Boolean).join(' · ');
 return q.place?locationLabel(s,q.place,q.room||'main'):q.unmapped?q.unmapped+' · Choose a location':'Place not set';
}
export function allPlans(s){
 return Object.entries(s.people).flatMap(([id,p])=>(p.arrangements||[]).map(a=>({id,a}))).sort((x,y)=>x.a.time-y.a.time);
}
export const ongoing=(s,a)=>openPlan(a)&&a.until>s.time;
export const planDescription=(s,a)=>[a.title,dayTime(a.time),wherePlan(s,a),planStatus(a,s.time)].join(' · ');
function peerConflict(p,depart,until){
 const meeting=p.life?.meeting;
 if(meeting&&meeting.status!=='missed'&&meeting.time<until&&meeting.time+30>depart)return meeting;
}
export function book(s,id,q,now=s.time,prior=null){
 const p=s.people[id];
 if(!p||!Number.isSafeInteger(q.time)||q.time<now||!s.config.locations[q.place]||!areas(s,q.place).some(([key])=>key===(q.room||'main')))return {error:'Choose a place and a time that is still ahead.'};
 const schedule=estimateArrival(s,id,q,now);
 const other=conflicts(p,schedule.depart,schedule.until,prior)||hostingDuring(s,id,schedule.depart,schedule.until)?.a;
 if(other)return {error:'There’s already a plan with '+s.config.cast[id].name+' around '+clockAt(other.time)+'. Edit that plan or pick another time.'};
 const busy=peerConflict(p,schedule.depart,schedule.until);
 if(busy)return {error:s.config.cast[id].name+' already has a commitment at '+clockAt(busy.time)+'. Choose a different time.'};
 const record={created:now,time:q.time,place:q.place,room:q.room||'main',title:(q.title||'Meet up').slice(0,70),status:'confirmed',...schedule,channel:q.channel||'manual',from:q.from||'player'};
 // Keep the person who first asked, even after a counter or journal edit.
 // Only the latest agreement is binding.
 if(prior)record.original=prior.original||{from:prior.from,channel:prior.channel,time:prior.time};
 if(!savePlan(p,record,prior))return {error:'The calendar is full. Cancel an earlier plan first.'};
 if(prior){
   delete prior.metAt;
   // A revised agreement with the player cannot commit a third person.
   if(prior.invitedBy)prior.host=false;
 }
 return {kind:prior?'rescheduled':'confirmed',a:prior||record};
}
export function cancelPlan(p,a,now){
 if(!a||!openPlan(a)||a.until<=now)return;
 a.status='cancelled';a.cancelledAt=now;delete p.proposal;
 return {kind:'cancelled',a};
}
const full=q=>!!q?.place&&Number.isInteger(q.time)&&!q.unmapped;
function applyLine(s,id,text,who,channel,t=s.time,at,history=false){
 if(!text||!s.people[id]||!s.config.locations)return;
 const p=s.people[id],open=activePlans(p,t);
 // Old threads can restore a dated appointment. "Come over" in last
 // night's messages is never permission to start a new visit today.
 const visit=!history&&visitIntent(s,id,text,who,channel,t,currentProposal(p,t),at);
 if(visit?.handled)return;
 if(visit?.kind)return visit;
 const q=currentProposal(p,t);
 if(!visit?.scheduled&&!q&&!open.length&&!laterPlan(text)&&!/\b(?:meet|date|plans?|how about|pick (?:me|you) up|lunch|dinner|coffee|breakfast|hang out|come over|catch up|study together)\b/i.test(text))return;
 let f=lineInfo(s,text,t,q,!!channel,id,who);
 if(visit?.scheduled){
   const {place,room,unmapped}=visit.scheduled;
   f={...f,place,room,unmapped,suggested:true,paused:false};
 }
 if(!q&&open.length&&f.modify)f=lineInfo(s,text,t,open[0],!!channel,id,who);
 // Once the subject changes a bare yes/no belongs to the new subject.
 // Keep the tentative entry for an explicit confirmation or the journal.
 if(q&&f.paused){
   if(!q.paused)p.proposal={...q,paused:true};
   return;
 }
 if(q?.paused&&!f.direct&&!f.cancelIt&&!f.suggested)return;
 const prior=open.find(a=>f.time===a.time)||open.find(a=>a.place===f.place)||open[0];
 if(f.cancelIt&&!f.modify){
   if(q)delete p.proposal;
   if(prior&&(!q||q.replace!=null||/\b(our|the) (plans?|meet|date|meeting)/i.test(text)))return cancelPlan(p,prior,t);
   return q?{kind:'declined'}:undefined;
 }
 if(f.asking&&!f.modify)return;
 if(f.denying&&!f.modify){
   if(q&&who!==q.from){delete p.proposal;return {kind:'declined'};}
   return;
 }
 if(f.time!=null&&f.time<t-1)return;
 const rescheduling=!!prior&&f.modify&&(f.time!=null||f.place||/\breschedule|move (?:it|our)|postpone\b/i.test(text));
 const base=q||(rescheduling?{...prior,replace:prior.time,from:who,updated:t}:null);
 const suggests=f.suggested&&!f.denying&&(f.time!=null||f.nextDay!=null||f.place||f.unmapped||laterPlan(text)||/\b(?:meet|dinner|lunch|date|breakfast|coffee|study together|practice together)\b/i.test(text));
 if(!base&&!suggests)return;
 if(!base&&prior&&!rescheduling&&(f.time===prior.time||f.time==null&&!laterPlan(text))&&(!f.place||f.place===prior.place))return;
 if(!base&&channel==null&&!laterPlan(text)&&f.time==null&&f.nextDay==null&&!/\bmeet\b/i.test(text))return;
 const detail=f.time!=null||!!f.place||!!f.unmapped||f.nextDay!=null;
 const changed=base&&((f.time!=null&&f.time!==base.time)||(f.place&&f.place!==base.place)||(f.place&&f.room!=='main'&&f.room!==base.room)||f.unmapped||f.nextDay!=null&&base.time!=null&&f.nextDay!==dayOf(base.time)-dayOf(t));
 // A short yes can seal an existing proposal. A counteroffer needs a fresh
 // acceptance. An unrelated yes many turns later cannot resurrect a plan.
 if(q&&who!==q.from&&f.acceptance&&full(q)&&!changed&&(t-q.updated<=180||f.direct)){
   const previous=q.replace!=null?open.find(a=>a.time===q.replace):null;
   if(previous||q.replace==null){
     const result=book(s,id,{...q,time:Math.max(t,q.time)},t,previous);
     if(!result.error)return result;
     return {kind:'conflict',error:result.error};
   }
 }
 if(!suggests&&(!base||!detail||!changed))return;
 if(!suggests&&base&&/\b(?:i (?:am|'m) at|here at|i just|where|when|what|going to work|class starts|i have|my shift)\b/i.test(text))return;
 let time=f.time??base?.time;
 if(f.nextDay!=null&&f.time==null&&time!=null)time=time%1440+t-t%1440+f.nextDay*1440;
 const place=f.unmapped?undefined:f.place||base?.place;
 const room=f.place?(base?.place===f.place&&f.room==='main'?base.room:f.room):base?.room;
 const next={place,room:room||'main',time,title:f.activity||base?.title||'Meet up',from:who,updated:t,channel:channel||'room'};
 if(f.unmapped||!f.place&&base?.unmapped)next.unmapped=f.unmapped||base.unmapped;
 if(time==null&&(f.nextDay??base?.nextDay)!=null)next.nextDay=f.nextDay??base.nextDay;
 if(base?.replace!=null)next.replace=base.replace;
 // Avoid asking twice about an appointment just accepted in the previous line.
 if(open.some(a=>a.time===time&&a.place===place&&a.room===next.room))return;
 p.proposal=next;
 return {kind:'proposal',a:next};
}
function tag(result){
 if(!result)return;
 if(result.guest)return visitChange(result);
 if(result.kind==='conflict')return {kind:'conflict'};
 if(result.kind==='declined')return;
 if(result.kind==='proposal'&&!full(result.a))return;
 return {kind:result.kind,time:result.a.time,place:result.a.place,room:result.a.room};
}
export function proposeFromOpening(s,id,row){
 const res=applyLine(s,id,row.text,'npc',row.channel,row.time);
 if(res){row.planChange=tag(res);return res;}
}
export function playerIntent(s,id,text,channel,at){
 const decision=applyLine(s,id,text,'player',channel,s.time,at);
 return {decision,proposal:currentProposal(s.people[id],s.time)};
}
// Plan changes on the player's part are final. A regenerated reply replaces
// just the other person's decision, without re-running the clock or actions.
export function replyIntent(s,r,row,regenerating=false){
 if(row.shownKey||r.shown||!row.text)return;
 const p=s.people[r.id];
 if(regenerating&&r.beforeDecision){
   const saved=r.beforeDecision;
   if(saved.plans)p.arrangements=structuredClone(saved.plans);else delete p.arrangements;
   if(saved.proposal)p.proposal=structuredClone(saved.proposal);else delete p.proposal;
 }
 const previous={proposal:p.proposal&&{...p.proposal},plans:p.arrangements?.map(a=>({...a}))};
 const res=!r.relay&&applyLine(s,r.id,audible(row),'npc',row.channel,row.time);
 if(!r.beforeDecision&&(res||previous.proposal?.paused!==p.proposal?.paused))r.beforeDecision=previous;
 const change=tag(res)||r.playerPlan;
 if(change)row.planChange=change;else delete row.planChange;
 return res;
}
export function playerTag(result){
 return result?.kind==='proposal'?null:tag(result);
}
export function planContext(s,id){
 const p=s.people[id],q=currentProposal(p,s.time);
 const future=activePlans(p,s.time).slice(0,8);
 let conflict;
 if(q?.visit&&q.place&&visitRoute(s,id,q).error)conflict='Already committed. Do not accept. Ask for a different time.';
 if(q?.time!=null){
   const skip=future.find(a=>a.time===q.replace);
   const {depart,until}=full(q)?estimateArrival(s,id,q,s.time):{depart:q.time,until:q.time+waitingTime};
   if(peerConflict(p,depart,until)||conflicts(p,depart,until,skip)||hostingDuring(s,id,depart,until))conflict='Already committed then. Do not accept. Ask for a different time.';
 }
 const past=(p.arrangements||[]).filter(a=>!ongoing(s,a)).slice(-4).reverse();
 const records=[...future,...past].map(a=>({
    purpose:a.title,agreedFor:dayTime(a.time),location:wherePlan(s,a),status:planStatus(a,s.time),
    initiatedBy:a.invitedBy?s.config.cast[a.invitedBy]?.name:(a.original||a).from==='npc'?'you':'player',via:channelName((a.original||a).channel),
    ...(a.original?{originalTime:dayTime(a.original.time),revisedVia:channelName(a.channel)}:{}),
    ...(a.arrival>a.time?{expectedArrival:dayTime(a.arrival)}:{}),
    ...(a.metAt!=null?{metAt:dayTime(a.metAt)}:{}),
    ...(ongoing(s,a)?{reservedUntil:dayTime(a.until)}:{})
 }));
 return !records.length&&!q?undefined:{agreements:records,...(q?{tentative:{...(conflict?{conflict}:{}),proposedBy:q.from==='npc'?'you':'player',purpose:q.title,when:q.visit?(q.place?visitEstimate(s,id,q):'Now. Ask for the address.'):q.time!=null?dayTime(q.time):q.nextDay?'tomorrow, time not set':'time not set',where:wherePlan(s,q),via:channelName(q.channel)}}:{})};
}
export function planNotes(s,id){
 const p=s.people[id];
 return [...activePlans(p,s.time),...(p.arrangements||[]).filter(a=>!ongoing(s,a)).slice(-3)].map(a=>planDescription(s,a));
}

// The offline narrator can answer a concrete plan question without guessing
// a person's location. The optional model receives facts, never this wording.
export function planAnswer(s,id,input,outcome,channel){
 const {decision,proposal:q}=outcome,p=s.people[id],card=s.config.cast[id];
 const active=activePlans(p,s.time),last=p.arrangements?.at(-1),plan=active[0]||last;
 const text=input.toLowerCase().replaceAll('’',"'");
 const choose=(...options)=>options[(p.topics.meetup||0)%options.length];
 const say=line=>channel==='text'?line:'“'+line+'”';
 const where=a=>wherePlan(s,a).replace(' · ', ', ');
 const at=a=>(dayOf(a.time)>dayOf(s.time)?'tomorrow at ':'at ')+clockAt(a.time);
 if(decision?.kind==='here')return say('I’m right here with you.');
 if(decision?.kind==='visiting'){
   const a=decision.a;
   return say('I’m on my way. I should be there by '+clockAt(a.arrival)+'.');
 }
 if(decision?.kind==='cancelled')return say('Thanks for letting me know. I won’t wait at '+s.config.locations[decision.a.place]+' then.');
 if(decision?.kind==='declined')return say('All right. We can leave it open for now.');
 if(decision?.kind==='conflict')return say('I’ve already put something down for that time. Can we move it?');
 if(decision?.a&&['confirmed','rescheduled'].includes(decision.kind)){
   const a=decision.a;
   return say(choose('Good. I’ll see you at '+where(a)+' '+at(a)+'.','I’ll be there '+at(a)+'. I’m looking forward to it.'));
 }
 if(decision?.kind==='proposal'&&q){
   if(p.anger>=15)return say('No, I’m still upset. I need some time.');
   if(q.visit){
     if(!q.place)return say('I’m not sure where to go. Can you give me an address?');
     const route=visitRoute(s,id,q);
     if(route.error||p.spaceRequested||p.avoidUntil>s.time)return say('I can’t come right now. Can we try another time?');
     if(route.here)return say('I’m already here.');
     const eta=clockAt(route.previous?.arrival??route.arrival);
     return say(card.style==='Formal'?'Certainly. I’ll be there by '+eta+'.':
       card.dere==='Tsundere'?'Fine, I’m heading over. Give me until '+eta+'.':
       card.dere==='Dandere'?'Of course. I’ll be there by '+eta+'.':
       choose('On my way! I should get there around '+eta+'.','I’ll grab my things. See you at '+eta+'.'));
   }
   if(!q.time)return say(q.place?'What time should I be at '+where(q)+'?':'What time did you have in mind?');
   if(peerConflict(p,q.time,q.time+waitingTime))return say('I already promised to meet someone then. Could we pick a different time?');
   if(!q.place){
     const hour=input.match(/\bat (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i)?.[1];
     const when=hour?hour[0].toUpperCase()+hour.slice(1)+(q.time%1440>=720?' this evening':' in the morning'):clockAt(q.time);
     return say(q.unmapped?'I don’t know '+q.unmapped+'. Can you pick a spot on the map?':when+' could work. Where should we meet?');
   }
   const skip=active.find(a=>a.time===q.replace);
   const {depart,until}=estimateArrival(s,id,q,s.time);
   if(peerConflict(p,depart,until))return say('I already promised to meet someone then. Could we pick a different time?');
   if(conflicts(p,depart,until,skip))return say('I can’t do that time. Can we find another one?');
   const details=where(q)+' '+at(q);
   return say(card.style==='Formal'?'Confirmed. I’ll meet you at '+details+'.':
    card.style==='Playful'?'Deal. Last one to '+where(q)+' buys the snacks! I’ll be there '+at(q)+'.':
    card.dere==='Tsundere'?'Fine by me. I’ll be at '+details+'. Don’t keep me waiting.':
    card.dere==='Dandere'?'Yes. I’ll wait for you at '+details+'.':
    choose('Sounds good. I’ll be at '+details+'.','I’ll meet you at '+details+'. I’m looking forward to it.'));
 }
 if(!plan)return;
 const checking=/\b(?:plans?|promised|meet(?:ing|up)?|remember|late|waiting|supposed to|still on|forgot|what time were|where are you|where (?:were|are) we|where r u|when (?:are|did|do) we|stood me up|you asked me|on your way|coming)\b/.test(text);
 if(!checking||/\b(?:what did|which|remember what).*(?:text|message|call)/.test(text))return;
 if(plan.status==='cancelled')return say('We called off our '+clockAt(plan.time)+' plans. Did you want to make new ones?');
 if(plan.status==='missed')return say('We were meant to meet at '+where(plan)+' '+at(plan)+'. I’m sorry we missed each other.');
 if(plan.status==='kept'&&s.time>=plan.until)return say('We met at '+where(plan)+' '+at(plan)+'.');
 if(meetingAt(p,s.time)){
   if(plan.arrival>s.time)return say('I’m on my way to '+where(plan)+'. I should be there at '+clockAt(plan.arrival)+'.');
   if(plan.status==='kept'&&!channel)return say('We said '+clockAt(plan.time)+'. I’m glad we found each other.');
   return say(choose('I’m at '+where(plan)+'. We agreed on '+clockAt(plan.time)+'. Can you see me?',
      'I’m still at '+where(plan)+'. I’ve been waiting since '+clockAt(plan.arrival)+'.'));
 }
 if(/\b(?:where are you|where r u)\b/.test(text)){
   const place=activity(id,s.time,s)[1];
   return say((place?'I’m at '+s.config.locations[place]+'. ':'I’m away at the moment. ')+'I’ll be at '+where(plan)+' '+at(plan)+'.');
 }
 return say(choose('We’re meeting at '+where(plan)+' '+at(plan)+'.','I’ve set aside time for you '+at(plan)+'. See you at '+where(plan)+'.'));
}
// Versions before 0.3.9 saved both sides of a text but no calendar. Only
// replay recent private text messages, in order, once. Never replay a turn,
// expose one thread to another speaker, or infer consent from an old prompt.
export function restoreTextPlans(s){
 if(s.calendarVersion)return 0;
 s.calendarVersion=1;
 let count=0;
 const eligible=new Set(Object.keys(s.people).filter(id=>!s.people[id].proposal&&!s.people[id].arrangements));
 for(const entry of s.phone?.book||[]){
   if(!eligible.has(entry.id)||entry.tag!=='text'||entry.time>s.time||entry.time<s.time-1440||entry.time==null)continue;
   const res=applyLine(s,entry.id,entry.text,entry.who==='you'?'player':'npc','text',entry.time,null,true);
   if(res?.kind==='confirmed'){res.a.restored=true;count++;}
 }
 for(const id of eligible){
   const p=s.people[id];
   if(p.proposal&&!currentProposal(p,s.time))delete p.proposal;
   for(const a of p.arrangements||[])if(a.until<=s.time&&openPlan(a))a.status='missed';
 }
 return count;
}

// Small models often privilege the last allegation ("you're late") over a
// calendar entry. Spell out the viewpoint using only this person's timeline.
// Arrival and waiting are independent of where the caller may actually be.
export function meetingNow(s,id){
 const p=s.people[id],a=meetingAt(p,s.time);
 if(!a){
   const hosting=hostingAt(s,id,s.time);
   if(!hosting)return;
   const {guest,a:visit}=hosting,at=wherePlan(s,visit);
   const role=relativeTerm(s,id,guest,false),who=role?'your '+role:s.config.cast[guest].name;
   const agreed='You invited '+who+' to '+at+' for '+clockAt(visit.arrival)+'.';
   const fact=s.time<visit.host.arrival?'You are on the way to '+at+'.':
     s.time<visit.arrival?'You are at '+at+' waiting for '+who+'.':'You are with '+who+' at '+at+'.';
   return {status:'hosting',at,agreed,fact};
 }
 const at=wherePlan(s,a);
 const first=a.original||a;
 const agreed=a.invitedBy?s.config.cast[a.invitedBy].name+' invited you to join them at '+at+'. You agreed to come.':
   'You '+(first.from==='npc'?'suggested':'agreed to')+' this meeting '+(first.channel==='text'?'by text':first.channel==='call'?'on a call':first.channel==='manual'?'in the calendar':'in person')+
   (a.original?'. The updated time is ':' for ')+clockAt(a.time)+'.';
 if(s.time<a.arrival)return {
   status:'traveling',at,agreed,
   fact:'You are on the way to '+at+'. You expect to arrive at '+clockAt(a.arrival)+'.'
 };
 const n=s.time-a.arrival;
 const here='You are already at '+at+'. You arrived '+(a.arrival<=a.time?'on time ':'')+'at '+clockAt(a.arrival)+'.';
 if(a.status==='kept')return {status:'met',at,agreed,fact:here+' You found each other at '+clockAt(a.metAt??a.arrival)+'.'};
 return {status:'waiting',at,agreed,minutes:n,fact:here+(n?' You have been waiting here for '+n+(n===1?' minute.':' minutes.'):' You just arrived.')+' You have not spotted each other yet.'};
}
