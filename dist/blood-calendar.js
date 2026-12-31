import {core,reserve} from './blood.js';
import {seedOf} from './names.js';

const actors=reserve(128*4),due=reserve(512*4),times=reserve(2880*4);
const routines=['day','home','late','traveler'];
const goals=['duty','income','social','rest'];
export function planFor(id,card,life,day,urgent,free,detailed,bias){
 const classDay=/student|classmate|teacher|professor|lecturer|scholar|pupil/i.test(card.role);
 const flags=+urgent|(life.loan?2:0)|(free?4:0)|(detailed?8:0)|(classDay?16:0);
 let weights=0;
 if(detailed)for(let i=0;i<4;i++)weights|=bias(goals[i])<<(8*i);
 const word=core.ember_plan(seedOf(id),day%12,goals.indexOf(card.goal),life.energy,Math.min(100,life.money),flags,weights);
 return {goal:goals[word&3],start:(word>>>2)&2047,end:word>>>13};
}
export function opportunities(cast,ids,index,start,end){
 const queue=new Map(),base=index*1440;
 if(ids.length>64)throw Error('Unexpected cast size.');
 const people=new Uint32Array(core.memory.buffer,actors,ids.length*2);
 for(let i=0;i<ids.length;i++){
    const id=ids[i];
    people[2*i]=seedOf(id);people[2*i+1]=Math.max(0,routines.indexOf(cast[id].routine));
 }
 const n=core.ember_queue(actors,people.length,due,512,index,Math.max(0,start-base),Math.min(1439,end-base));
 if(n<0)throw Error('Blood rejected the schedule.');
 const result=new Uint32Array(core.memory.buffer,due,n);
 for(const value of result){
    const minute=value>>>6;
    if(!queue.has(minute))queue.set(minute,[]);
    queue.get(minute).push(ids[value&63]);
 }
 return queue;
}
export function timeline(ticks,decisions,day,start,end){
 // A shared timeline cannot have more than 1440 distinct minutes of each kind.
 const buffer=new Uint32Array(core.memory.buffer,times,2880);
 let n=0;
 for(const m of ticks)if(m>=0&&m<1440)buffer[n++]=m;
 const shared=n;
 for(const m of decisions.keys())buffer[n++]=m;
 const count=core.ember_timeline(times,buffer.length,shared,n,start-day*1440,end-day*1440);
 if(count<0)throw Error('Blood rejected the timeline.');
 // Return a copy so another simulation or a memory growth cannot invalidate it.
 return buffer.slice(0,count);
}
export const recoverMana=(now,cap,regen,hours)=>core.ember_recover(now,cap,regen,hours);
