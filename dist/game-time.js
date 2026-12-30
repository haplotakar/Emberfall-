// A foreground clock is opt-in. Wall time away has its own saved policy.
// Fractional minutes are deliberately session-local. Changing timeline or
// speed cannot transfer clock credit, and menus do not accumulate catch-up.
export const clockRates={turns:0,live:1,story:5,quick:20};
export const clockLabels={turns:'Advance with my actions',live:'Match real time',story:'5 game minutes per minute',quick:'20 game minutes per minute'};
export function clockPulse(cursor,s,now,paused=false){
 const speed=s?.clockRate||'turns',rate=clockRates[speed];
 if(!s||cursor.id!==s.id||cursor.speed!==speed||now<cursor.at){
   Object.assign(cursor,{id:s?.id,speed,at:now,credit:0});
   return 0;
 }
 const passed=now-cursor.at;cursor.at=now;
 if(!rate||!Number.isFinite(passed)||passed>30000||paused||s.pending||s.pendingCheck||s.trip||s.invite||s.phone?.active)return 0;
 cursor.credit+=passed*rate;
 const minutes=Math.floor(cursor.credit/60000);
 cursor.credit-=minutes*60000;
 return minutes;
}

