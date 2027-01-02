// Outcomes from worst to best. A natural result moves just one degree.
export const degrees=['Critical failure','Failure','Success','Critical success'];
export function degree(die,bonus,dc){
 const by=die+bonus-dc;
 const base=by>=10?3:by>=0?2:by<=-10?0:1;
 return Math.max(0,Math.min(3,base+(die===20?1:die===1?-1:0)));
}
