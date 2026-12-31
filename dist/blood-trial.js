// The original engine is loaded only for a comparison. This module never
// opens Emberfall's database. Each engine receives the same
// immutable page strings and a private array to replace them in.
import {runTown,checkNative} from './blood-town.js';

export const districts={campus:'University district',market:'Market square',harbor:'Harbor',guild:'Guild town'};
export const samples=[4000,12000,24000,50000];
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const copy=p=>({...p,pages:p.pages.slice(),linked:{...p.linked},profile:{...p.profile}});
const stages=5,shortSteps=10;
export function sameTown(a,b){
 return a.count===b.count&&a.now===b.now&&a.turns===b.turns&&a.meetings===b.meetings&&
   a.pages.length===b.pages.length&&a.pages.every((s,i)=>s===b.pages[i]);
}
function sample(target,kind){
 const modern=kind!=='guild',start=655;
 return {version:1,seed:0x73417d28,target,count:Math.floor(target*.9),start,now:start,
   profile:{kind,modern,arcane:!modern,secrecy:false,arrivals:7,fare:modern?1:0,
      sheltered:kind==='harbor',festival:kind==='market',danger:!modern,scarce:!modern},
   linked:{},meetings:0,turns:0,pages:Array(120).fill('')};
}
export async function compareTowns({target,kind},report=()=>{}){
 if(!samples.includes(target)||!Object.hasOwn(districts,kind))throw Error('Invalid comparison setup.');
 const {runReference}=await import('./control-town.js');
 const engines=checkNative()?['js','wasm','native']:['js','wasm'];
 const times=Object.fromEntries(engines.map(k=>[k,{short:[],day:[]}]));
 const scores=[];
 const initial=sample(target,kind);
 const total=7+(stages+1)*engines.length;
 let step=0;
 // Let the new arrivals settle. Setup, cloning, validation and UI work
 // stay outside the measurement. The timed path includes engine transfers.
 for(let day=1;day<=7;day++){
    await report(step++,total,'Settling in · Day '+day+' of 7');
    runTown(initial,initial.now+1440,true,'wasm');
 }
 if(initial.count!==target)throw Error('Town setup did not reach the requested size.');
 const first=initial.turns;
 const worlds=Object.fromEntries(engines.map(name=>[name,copy(initial)]));
 let comparisons=0;
 for(let round=0;round<=stages;round++){
    // Rotate order to reduce the advantage of always going first.
    const short={};
    for(let k=0;k<engines.length;k++){
       const key=engines[(k+round)%engines.length];
       const pop=worlds[key],series=times[key];
       await report(step++,total,round?'Comparison '+round+' of '+stages:'Warming up',key);
       const run=key==='js'?runReference:(town,end,romance)=>runTown(town,end,romance,key);
       const start=performance.now();
       for(let i=0;i<shortSteps;i++)run(pop,pop.now+1,true);
       const brief=performance.now()-start;
       short[key]=copy(pop);
       const then=performance.now();
       run(pop,pop.now+1440,true);
       const day=performance.now()-then;
       if(round){series.short.push(brief/shortSteps);series.day.push(day);}
    }
    for(const key of engines.slice(1)){
       if(!sameTown(short.js,short[key])||!sameTown(worlds.js,worlds[key]))
          return {matched:false,key,round,target,kind};
       comparisons+=2;
    }
 }
 for(const key of engines)scores.push({key,day:median(times[key].day),minute:median(times[key].short)});
 return {matched:true,target,kind,scores,comparisons,steps:worlds.js.turns-first,stages,
    shortSteps,meetings:worlds.js.meetings-initial.meetings};
}
