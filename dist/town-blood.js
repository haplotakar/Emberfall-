// Only numeric town rules and packed resident rows cross the Wasm boundary.
// No JavaScript imports, names, dialogue, keys or access to the database.
import {tradeLimits} from './city-profile.js';
import {decode,encode,interval,width,populationLimit,expectedCount,tickBefore,pageSize} from './town-format.js';

const words=208,counts=88,rowChars=width/3*4,week=10080;
function pair(a,i,n){
 a[i]=n;
 a[i+1]=Math.floor(n/4294967296);
}
function pack(meta,pop,end,romance,first,n){
 const p=pop.profile,links=Object.keys(pop.linked),limits=tradeLimits[p.kind];
 if(links.length>64||!limits)throw Error('Unsupported town.');
 meta.fill(0);
 meta[0]=pop.seed;meta[1]=pop.target;
 pair(meta,2,pop.start);pair(meta,4,pop.now);pair(meta,6,end);
 meta[8]=(romance?1:0)|(p.festival?2:0)|(p.sheltered?4:0)|(p.kind==='campus'?8:0)|
   (p.danger?16:0)|(p.scarce?32:0)|(p.fare?64:0)|(p.arrivals===7?128:0);
 meta[9]=links.length;meta[11]=n;meta[12]=first;
 for(let i=0;i<8;i++)meta[16+i]=limits[i];
 for(let i=0;i<links.length;i++)meta[24+i]=+links[i];
}
function reserve(core,bytes){
 const start=core.blood_alloc(bytes,16)>>>0;
 if(!start)throw Error('Could not reserve town memory.');
 return start;
}
export async function loadBlood(){
 if(!globalThis.WebAssembly)throw Error('WebAssembly is unavailable.');
 const {binary}=await import('./ember-core.js');
 const module=await WebAssembly.compile(decode(binary));
 if(WebAssembly.Module.imports(module).length)throw Error('Unexpected host imports.');
 const {exports:core}=new WebAssembly.Instance(module);
 core.__wasm_call_ctors?.();
 if(core.ember_abi()!==1||core.ember_scatter(1)!==1753845952)throw Error('Incompatible town engine.');
 const header=reserve(core,words*4);
 const arena=reserve(core,interval*pageSize(populationLimit,0));
 // Reuse one arena. Recreate the views after calls that can grow memory.
 return (pop,end,romance)=>{
   if(!Number.isSafeInteger(end)||end<=pop.now||end-pop.now>week)throw Error('Invalid town clock.');
   const first=(pop.now+1)%interval,n=Math.min(interval,end-pop.now);
   const stride=pageSize(pop.target,0);
   const meta=new Uint32Array(core.memory.buffer,header,words);
   const data=new Uint8Array(core.memory.buffer,arena,stride*n);
   pack(meta,pop,end,romance,first,n);
   for(let i=0;i<n;i++){
     const old=pop.pages[(first+i)%interval];
     if(!old)continue;
     if(old.length%rowChars||old.length>stride/3*4)throw Error('Invalid resident page.');
     meta[counts+i]=old.length/rowChars;
     const start=i*stride;
     if(data.setFromBase64){
       const {read,written}=data.subarray(start,start+stride).setFromBase64(old);
       if(read!==old.length||written!==meta[counts+i]*width)throw Error('Incomplete resident page.');
     }else data.set(decode(old),start);
   }
   if(core.ember_town(header,words,arena,data.length))throw Error('Town update rejected.');
   const out=new Uint32Array(core.memory.buffer,header,words);
   const count=out[13],turns=out[14],meetings=out[15];
   if(count!==expectedCount(pop,end)||turns>count*Math.ceil((end-pop.now)/interval)||meetings*2>turns)
      throw Error('Invalid town counters.');
   for(let i=0;i<n;i++){
     const group=(first+i)%interval;
     const size=pageSize(expectedCount(pop,tickBefore(group,end)),group);
     if(out[counts+i]*width!==size)throw Error('Unexpected resident count.');
     pop.pages[group]=encode(new Uint8Array(core.memory.buffer,arena+i*stride,size));
   }
   pop.now=end;pop.count=count;
   pop.turns+=turns;pop.meetings+=meetings;
 };
}
