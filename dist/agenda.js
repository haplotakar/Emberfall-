// Dates are absolute world minutes. An agreement is independent of the
// daily planner, which is regenerated at midnight. Only the parties know it.
export const waitingTime=60;
export const planLimit=40;
export const openPlan=a=>!a.formerPlace&&(a.status==='confirmed'||a.status==='kept');
export const meetingAt=(person,t)=>person?.arrangements?.find(a=>openPlan(a)&&t>=a.depart&&t<a.until);
export const conflicts=(person,start,end,skip=null)=>person?.arrangements?.find(a=>a!==skip&&openPlan(a)&&a.depart<end&&a.until>start);
export const planTimes=p=>(p.arrangements||[]).filter(openPlan).flatMap(a=>[a.depart,a.time,a.arrival,a.arrival+10,a.until,...(a.host?[a.host.depart,a.host.arrival]:[])]).map(t=>t%1440);

// The guest owns the only calendar entry. Index just the participant IDs,
// so edits, cancellations and regenerated replies always read the live plan.
// Turn snapshots and reloaded saves have their own people object.
const invitations=new WeakMap(),none=[];
export function hostedVisits(s,id){
 if(!s?.people)return none;
 let index=invitations.get(s.people);
 if(!index){
   index=new Map();
   for(const [guest,p] of Object.entries(s.people)){
     for(const a of p.arrangements||[]){
       if(!a.invitedBy)continue;
       if(!index.has(a.invitedBy))index.set(a.invitedBy,new Set());
       index.get(a.invitedBy).add(guest);
     }
   }
   invitations.set(s.people,index);
 }
 const guests=index.get(id);
 if(!guests)return none;
 const visits=[];
 for(const guest of guests)for(const a of s.people[guest]?.arrangements||[]){
   if(a.host&&a.invitedBy===id&&!a.formerPlace)visits.push({guest,a});
 }
 return visits;
}
export function reserveHost(s,a,host){
 a.host=host;
 invitations.delete(s.people);
}
export const hostingDuring=(s,id,start,end)=>hostedVisits(s,id).find(({a})=>openPlan(a)&&a.host.depart<end&&a.until>start);
export const hostingAt=(s,id,t)=>hostingDuring(s,id,t,t+1);
export function leaveHosting(s,id){
 for(const {a} of hostedVisits(s,id)){
   if(openPlan(a)&&s.time>=a.host.depart&&s.time<a.until)a.host=false;
 }
}

export const dayOf=t=>1+Math.floor(t/1440);
export const clockAt=t=>(Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t%1440>=720?' PM':' AM');
export const dayTime=t=>'Day '+dayOf(t)+' · '+clockAt(t);
export const planStatus=(a,t)=>a.status==='kept'?a.until>t?'Together':'Met':a.status==='missed'?'Missed':a.status==='cancelled'?'Cancelled':a.arrival<=t?'Waiting':a.depart<=t?'On the way':'Confirmed';
export const byTime=(a,b)=>a.time-b.time;
export const activePlans=(p,now)=>(p.arrangements||[]).filter(a=>openPlan(a)&&a.until>now).sort(byTime);
export function currentProposal(p,t){
 const q=p.proposal;
 return q&&q.updated+(q.visit?60:720)>=t&&(!q.time||q.time>=t-5)?q:null;
}
export function savePlan(p,record,prior){
 if(!p.arrangements)p.arrangements=[];
 if(prior)Object.assign(prior,record);
 else{
   if(p.arrangements.length>=planLimit){
     const i=p.arrangements.findIndex(a=>!openPlan(a)||a.until<=record.created);
     if(i<0)return false;
     p.arrangements.splice(i,1);
   }
   p.arrangements.push(record);
 }
 delete p.proposal;
 return true;
}
