// Dates are absolute world minutes. An agreement is independent of the
// daily planner, which is regenerated at midnight. Only the parties know it.
export const waitingTime=60;
export const planLimit=40;
export const openPlan=a=>!a.formerPlace&&(a.status==='confirmed'||a.status==='kept');
export const meetingAt=(person,t)=>person?.arrangements?.find(a=>openPlan(a)&&t>=a.depart&&t<a.until);
export const conflicts=(person,start,end,skip=null)=>person?.arrangements?.find(a=>a!==skip&&openPlan(a)&&a.depart<end&&a.until>start);
export const planTimes=p=>(p.arrangements||[]).filter(openPlan).flatMap(a=>[a.depart,a.time,a.arrival,a.arrival+10,a.until]).map(t=>t%1440);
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
