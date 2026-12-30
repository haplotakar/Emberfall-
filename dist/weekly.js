// Day 1 starts on a Monday. Weekly boundaries are part of the game
// calendar, independent of the player's time zone and the Android clock.
import {seedOf} from './names.js';
import {residentSeed} from './population.js';
import {townOf,townInfo} from './locality.js';
import {roleKey} from './map.js';
import {homeOf} from './residences.js';

const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const starts=['mon','tue','wed','thu','fri','sat','sun'];
export const weeks={auto:'Based on their work',daily:'Same routine every day',
 ...Object.fromEntries(starts.map((key,n)=>[key,days[n]+' & '+days[(n+1)%7]]))};
const weekday=t=>((Math.floor(t/1440)%7)+7)%7;
export const dateName=t=>days[weekday(t)];
export const weeklyAt=(c,t)=>c.calendar?.routes[weekday(t)]||c.schedule;
export const freeDay=(c,t)=>!!c.calendar?.off[weekday(t)];

function regularDays(c,bits){
 if(c.week!=='auto')return starts.indexOf(c.week);
 if(c.residentJob!=null?c.residentJob<=1:/student|teacher|lecturer|classmate|pupil|scholar|tutor|professor|academy|academic adviser|researcher|instructor/i.test(c.role))return 5;
 // This is the same calculation as the work rota in the background population.
 return (12-(bits>>>17)%7)%7;
}
export function calendar(cfg,id,c,schedule){
 if(!cfg.atlas||!c.week||c.week==='daily')return;
 const town=townOf(cfg,c);
 const seed=town==='local'?cfg.populationSeed:townInfo(cfg,town)?.seed;
 const bits=c.residentId!=null?residentSeed({seed},c.residentId):seedOf(id+'|'+(seed||'')+'|week');
 const first=regularDays(c,bits);
 if(first<0)return;
 const home=homeOf(cfg,id);
 const nearby=key=>roleKey(cfg,key,town);
 const off=starts.map((k,n)=>n===first||n===(first+1)%7);
 const routes=off.map((free,n)=>{
    // An overnight shift ends on the following date even when that
    // evening is free. Two nights off do not create a phantom late shift.
    const night=c.routine==='late',wasFree=off[(n+6)%7];
    if(!free&&!night)return schedule;
    const shift=(night?165:0)+((bits>>>8)%19)*5;
    const outing=['park','market','landmark','tavern'][(n+bits)%4];
    const place=nearby(outing);
    const outingTask={park:'Taking a walk',market:'Picking up a few things',landmark:'Looking around',tavern:'Having a drink'};
    const routine=free?[
       [0,home,'Resting at home'],[450+shift,home,'Having a slow breakfast'],
       [545+shift,place||home,place?outingTask[outing]:'Reading at home'],
       [720+Math.min(shift,135),home,'Preparing lunch at home'],
       [825+Math.min(shift,100),home,'Working on a personal project'],
       [1060+shift%70,nearby(n%2?'park':'tavern')||home,'Taking a break'],
       [1170+shift%80,home,'Enjoying a night in'],[1330+shift%80,home,'Winding down at home']
    ]:schedule;
    if(!night)return routine;
    return [wasFree?[0,home,'Resting at home']:schedule[0],[150,home,'Getting some sleep'],...routine.filter(([m])=>m>150)];
 });
 return {off,routes};
}

