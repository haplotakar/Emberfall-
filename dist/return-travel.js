import {hostedVisits} from './agenda.js';
import {townOf,townAt,townInfo,townName} from './locality.js';

// A visit can override a routine. When it ends, the return journey must
// finish before the routine can resume. Derive this from the original
// commitment, so rewinds and time jumps see exactly the same trip.
function departures(s,id,each){
 const cfg=s.config,p=s.people[id],sc=s.scene;
 if(!cfg.atlas?.towns||!p)return;
 if(sc?.guests?.includes(id))each(sc.until,townAt(cfg,sc.place),sc.since);
 if(p.visit)each(p.visit.until,townAt(cfg,p.visit.place),p.visit.since);
 for(const a of p.arrangements||[]){
    if(!a.place||a.formerPlace)continue;
    const end=a.status==='cancelled'?a.cancelledAt:a.until;
    if(end>=a.arrival)each(end,townAt(cfg,a.place),a.arrival);
 }
 for(const {a} of hostedVisits(s,id)){
    const end=a.status==='cancelled'?a.cancelledAt:a.until;
    if(end>=a.host.arrival)each(end,townAt(cfg,a.place),a.host.arrival);
 }
 if(p.dismissed?.fromTown)each(p.dismissed.since,p.dismissed.fromTown,p.dismissed.since);
}
const travelMinutes=(cfg,from,to)=>from===to?0:(townInfo(cfg,from)?.minutes||0)+(townInfo(cfg,to)?.minutes||0);
export function returning(s,id,t){
 if(!s?.config?.atlas?.towns)return;
 let since=-Infinity,from;
 const cfg=s.config,to=townOf(cfg,cfg.cast[id]);
 departures(s,id,(end,origin,start)=>{
   const left=s.people[id].dismissed?.since;
   if(end>t||end<since||start<left&&left<end)return;
   since=end;from=origin;
 });
 if(!from||from===to)return;
 const until=since+travelMinutes(cfg,from,to);
 if(t<until)return {since,from,to,until};
}
export function returnActivity(s,id,t){
 const route=returning(s,id,t);
 if(!route)return;
 const destination=townName(s.config,route.to);
 return [route.since,null,'Traveling back to '+destination,
    'Returning from '+townName(s.config,route.from)+' before resuming the day in '+destination+'.'];
}
export function returnStops(s,id,day,ticks){
 if(!s.config?.atlas?.towns)return;
 const cfg=s.config,to=townOf(cfg,cfg.cast[id]);
 departures(s,id,(end,from)=>{
    const at=end+travelMinutes(cfg,from,to);
    if(from!==to&&Math.floor(at/1440)===day)ticks.add(at%1440);
 });
}
