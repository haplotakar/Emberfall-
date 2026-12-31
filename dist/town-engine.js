// Engine choice lives on the device, never in a saved story or a checkpoint.
import {interval,opening} from './town-format.js';
import {loadBlood} from './town-blood.js';

const key='emberfall.townEngine';
const week=7*1440;
const copy=pop=>({...pop,pages:pop.pages.slice()});
const sameTown=(a,b)=>a.now===b.now&&a.count===b.count&&a.turns===b.turns&&a.meetings===b.meetings&&
    a.pages.length===b.pages.length&&a.pages.every((page,i)=>page===b.pages[i]);

// Stay on the short JS path for conversation, even in a large city. Switch
// after one complete cycle or around a thousand due background decisions.
export function largeStep(pop,minutes){
 return minutes>=interval||minutes>=15&&minutes*pop.count>=1000*interval;
}
function startupCheck(regular,blood){
 const a={version:1,seed:18302610,target:1001,start:1379,now:1379,count:opening(1001),linked:{61:'guest0'},
      profile:{kind:'campus',arrivals:7,fare:1,festival:true},turns:0,meetings:0,pages:Array(interval).fill('')};
 const b=copy(a);
 // Includes a partially populated group, a promoted resident, midnight,
 // new arrivals and a second run over already populated pages.
 for(const delta of [5,123]){
    const end=a.now+delta;
    regular(a,end,true);blood(b,end,true);
    if(!sameTown(a,b))return false;
 }
 return true;
}
function storage(){
 try{return globalThis.localStorage;}catch{return null;}
}
export function createTownEngine(regular,load=loadBlood,store=storage()){
 let mode='auto',state='loading',blood=null,last=null;
 let standardRuns=0,bloodRuns=0;
 try{if(store?.getItem(key)==='standard')mode='standard';}catch{}
 const ready=(async()=>{
    try{
       const candidate=await load();
       if(!startupCheck(regular,candidate)){state='mismatch';return false;}
       blood=candidate;state='ready';return true;
    }catch{state='unavailable';return false;}
 })();
 function select(which){
    if(!['auto','standard'].includes(which))throw Error('Unknown town engine.');
    mode=which;
    try{store?.setItem(key,mode);return !!store;}catch{return false;}
 }
 function status(){return {mode,state,last,standardRuns,bloodRuns};}
 function disable(why){blood=null;state=why;}
 function advance(pop,end,romance){
    const minutes=end-pop.now;
    if(minutes<=0)return;
    if(blood&&mode==='auto'&&largeStep(pop,minutes)){
       // An inactive town can be weeks behind. Stage *all* chunks against
       // immutable page strings and publish only once, even across week 2+.
       const next=copy(pop);
       try{
          while(next.now<end){
             const stop=Math.min(end,next.now+week);
             blood(next,stop,romance);
             if(next.now!==stop)throw Error('Incomplete town update.');
          }
       }catch{disable('failed');}
       if(blood){
          pop.pages=next.pages;pop.turns=next.turns;pop.meetings=next.meetings;pop.count=next.count;pop.now=end;
          bloodRuns++;last={engine:'blood',minutes};
          return;
       }
    }
    regular(pop,end,romance);
    standardRuns++;last={engine:'standard',minutes};
 }
 // Device test only. Use two copies per pair, alternate their order and
 // verify each complete result. Neither copy nor its metrics enter a save.
 function compare(pop,progress=()=>{}){
    if(!blood)return {state};
    const run=(fn,p)=>{
       const t=performance.now();
       fn(p,pop.now+1440,true);
       return performance.now()-t;
    };
    const a=[],b=[];
    for(let i=0;i<4;i++){
       progress(i);
       const first=copy(pop),second=copy(pop);
       let sa,sb;
       if(i%2===0)sa=run(regular,first);
       try{sb=run(blood,second);}catch{disable('failed');return {state};}
       if(i%2!==0)sa=run(regular,first);
       if(!sameTown(first,second)){disable('mismatch');return {state};}
       if(i){a.push(sa);b.push(sb);}
    }
    const median=samples=>Math.round(samples.sort((x,y)=>x-y)[1]*10)/10;
    return {state,standard:median(a),blood:median(b)};
 }
 return {ready,status,select,advance,compare};
}
