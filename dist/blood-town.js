import {core,reserve,ledger,encode64,decode64} from './blood.js';
import {tradeLimits} from './city-profile.js';

// The world saves 120 independently encoded groups. Hand the due groups to
// Blood together. A minute copies ~1/120 of a town. A week copies it once.
const words=208,bytes=words*4,counts=88,width=24,groups=120;
let fields=0,state=0;
const pair=(a,i,n)=>{a[i]=n;a[i+1]=Math.floor(n/4294967296);};
function pack(meta,pop,end,romance,preview,first,n){
 const p=pop.profile,links=Object.keys(pop.linked),limits=tradeLimits[p.kind];
 if(links.length>64)throw Error('Too many named residents.');
 meta.fill(0);
 meta[0]=pop.seed;meta[1]=pop.target;
 pair(meta,2,pop.start);pair(meta,4,pop.now);pair(meta,6,end);
 meta[8]=(romance?1:0)|(p.festival?2:0)|(p.sheltered?4:0)|(p.kind==='campus'?8:0)|
   (p.danger?16:0)|(p.scarce?32:0)|(p.fare?64:0)|(p.arrivals===7?128:0);
 meta[9]=links.length;meta[10]=+preview;meta[11]=n;meta[12]=first;
 for(let i=0;i<8;i++)meta[16+i]=limits[i];
 for(let i=0;i<links.length;i++)meta[24+i]=+links[i];
}
function pagesFor(pop,end,romance,group){
 fields||=reserve(bytes);
 state||=reserve(groups*417*width);
 const preview=group!==undefined,first=preview?group:(pop.now+1)%groups;
 const n=preview?1:Math.min(groups,end-pop.now);
 const stride=width*Math.ceil(pop.target/groups);
 const meta=new Uint32Array(core.memory.buffer,fields,words);
 const data=new Uint8Array(core.memory.buffer,state,stride*n);
 pack(meta,pop,end,romance,preview,first,n);
 for(let i=0;i<n;i++){
   const old=pop.pages[(first+i)%groups];
   if(!old)continue;
   if(old.length%32||old.length>stride/3*4)throw Error('Invalid resident page.');
   meta[counts+i]=old.length/32;
   const start=i*stride;
   if(data.setFromBase64)data.subarray(start,start+stride).setFromBase64(old);
   else data.set(decode64(old),start);
 }
 const status=core.ember_town(fields,words,state,data.length);
 if(status)throw Error('Blood rejected a town update ('+status+').');
 if(preview)return data.slice(0,meta[counts]*width);
 const pages=new Array(n);
 for(let i=0;i<n;i++){
   const start=i*stride;
   pages[i]=encode64(data.subarray(start,start+meta[counts+i]*width));
 }
 return {first,pages,count:meta[13],turns:meta[14],meetings:meta[15]};
}
export const previewPage=(pop,group)=>pagesFor(pop,pop.now,false,group);
// Android's native ABI transports only numeric metadata and the existing
// compact resident pages. Page lengths are whole multiples of 24 bytes.
const headerChars=Math.ceil(bytes/3)*4;
function nativePages(pop,end,romance,bridge){
 const first=(pop.now+1)%groups,n=Math.min(groups,end-pop.now);
 const meta=new Uint32Array(words),parts=[];
 pack(meta,pop,end,romance,false,first,n);
 for(let i=0;i<n;i++){
   const page=pop.pages[(first+i)%groups];
   if(page.length%32)throw Error('Invalid resident page.');
   meta[counts+i]=page.length/32;
   parts.push(page);
 }
 const reply=bridge.advance(encode64(new Uint8Array(meta.buffer)),parts.join(''));
 if(typeof reply!=='string'||reply.length<=headerChars)throw Error('Native town simulation failed.');
 const raw=decode64(reply.slice(0,headerChars));
 if(raw.length!==bytes)throw Error('Incomplete native town header.');
 const out=new Uint32Array(raw.buffer,raw.byteOffset,words),pages=[];
 let offset=headerChars;
 for(let i=0;i<n;i++){
   const rows=out[counts+i];
   if(!rows||rows>Math.ceil(pop.target/120))throw Error('Invalid native group size.');
   pages.push(reply.slice(offset,offset+32*rows));offset+=32*rows;
 }
 if(offset!==reply.length||out[13]<pop.count||out[13]>pop.target||out[15]*2>out[14])
    throw Error('Invalid native town result.');
 return {first,pages,count:out[13],turns:out[14],meetings:out[15]};
}

let verified=null,issue='',preference='auto';
try{if(globalThis.localStorage?.getItem('bloodEngine')==='wasm')preference='wasm';}catch{}
export function checkNative(){
 if(verified!==null)return verified;
 verified=false;
 if(!globalThis.EmberBlood)return false;
 try{
   if(EmberBlood.abi()!==1)throw Error('The native library did not load.');
   const probe={seed:18302610,target:1024,start:317,now:317,count:921,linked:{1:'guest0'},
      profile:{kind:'mixed',arrivals:14},pages:Array(groups).fill('')};
   const a=nativePages(probe,320,true,EmberBlood),b=pagesFor(probe,320,true);
   if(a.turns!==b.turns||a.meetings!==b.meetings||a.count!==b.count||a.pages.some((s,i)=>s!==b.pages[i]))
      throw Error('The native startup comparison failed.');
   verified=true;
 }catch{issue='The native check failed. The Blood WebAssembly engine is running.';}
 return verified;
}
export function backend(){
 return preference!=='wasm'&&checkNative()?'native':'wasm';
}
export function nativeIssue(){return issue;}
export function selectBackend(which){
 if(which!=='wasm'&&which!=='native')throw Error('Unknown engine');
 if(which==='native'&&!checkNative())throw Error('Native simulation unavailable.');
 preference=which;
 try{globalThis.localStorage?.setItem('bloodEngine',which);}catch{}
}

// A failed native call cannot change a game page. Re-evaluate this chunk in
// the other Blood build and make the change of runtime visible in the lab.
export function advanceTown(pop,end,romance){
 try{runTown(pop,end,romance);}
 catch(error){
    if(backend()!=='native')throw error;
    verified=false;
    issue='Native simulation stopped. Blood WebAssembly finished the turn.';
    runTown(pop,end,romance,'wasm');
 }
}

// The explicit route is used by the comparison screen. A failure must never
// produce a native result attributed to another runtime.
export function runTown(pop,end,romance,engine=backend()){
 if(!Number.isSafeInteger(end)||end<0)throw Error('Invalid town clock.');
 // A long absence from a town can cover more than a single week.
 while(end>pop.now){
    const stop=Math.min(end,pop.now+10080);
    let r;
    if(engine==='native'){
       r=nativePages(pop,stop,romance,globalThis.EmberBlood);
       ledger.native++;
    }else r=pagesFor(pop,stop,romance);
    for(let i=0;i<r.pages.length;i++)pop.pages[(r.first+i)%groups]=r.pages[i];
    pop.turns+=r.turns;pop.meetings+=r.meetings;pop.now=stop;pop.count=r.count;
    ledger.towns++;ledger.turns+=r.turns;
 }
}
