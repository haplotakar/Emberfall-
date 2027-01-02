// The timeline head and the last 12 rewind points refer to immutable
// records in the same IndexedDB transaction. Each actor gets their own
// record. Groups of population pages change independently. The live
// story and JSON backup keep their existing plain-data format.
const group=6,depth=12;
const dataCount=pop=>Math.ceil(pop.pages.length/group);
function splitTown(parts,name,pop){
 const {pages,...meta}=pop;
 for(let i=0;i<dataCount(pop);i++)parts[name+'.'+i]=pages.slice(group*i,group*(i+1));
 return {...meta,pages:dataCount(pop)};
}
export function splitFrame(story){
 const {config,people,population,townPopulations,...core}=story;
 const parts={};
 // Serialize the small configuration separately from the pictures. A turn
 // rarely changes any picture. Keep the raw strings for cheap comparisons.
 let imageCount=0;
 parts.config='v2:'+JSON.stringify(config,(_,v)=>{
    if(typeof v==='string'&&v.startsWith('\0'))return '\0'+v;
    if(typeof v!=='string'||!v.startsWith('data:image/')||v.length<1024)return v;
    const key='image.'+imageCount++;
    parts[key]=v;
    return '\0'+key;
 });
 for(const [id,p] of Object.entries(people))parts['actor.'+id]=JSON.stringify(p);
 if(population)core.population=splitTown(parts,'local',population);
 if(townPopulations)core.townPopulations=Object.fromEntries(Object.entries(townPopulations).map(([id,p])=>[id,splitTown(parts,id,p)]));
 if(core.phone?.images){
   const images={};
   for(const [id,data] of Object.entries(core.phone.images)){
     parts['photo.'+id]=data;images[id]=null;
   }
   core.phone={...core.phone,images};
 }
 parts.core=JSON.stringify(core);
 return parts;
}
function joinTown(read,name,pop){
 const pages=[];
 for(let i=0;i<pop.pages;i++){
   const raw=read(name+'.'+i);
   pages.push(...(typeof raw==='string'?JSON.parse(raw):raw));
 }
 pop.pages=pages;
}
function reader(index,lookup){
 return name=>{
   const value=lookup(name,index[name]);
   if(typeof value!=='string'&&!Array.isArray(value))throw Error('Part of this save is missing. Try another rewind point or restore a backup.');
   return value;
 };
}
export function joinConfig(index,lookup){
 const read=reader(index,lookup),config=read('config');
 // Escape the sentinel in literal text, so even an imported object with
 // a matching property name will round-trip as ordinary JSON.
 if(config.startsWith('v2:'))return JSON.parse(config.slice(3),(_,v)=>typeof v!=='string'||!v.startsWith('\0')?
    v:v[1]==='\0'?v.slice(1):read(v.slice(1)));
 return JSON.parse(config,(_,v)=>v&&typeof v==='object'&&typeof v.emberfallImage==='string'&&
    /^image\.\d+$/.test(v.emberfallImage)&&Object.keys(v).length===1?read(v.emberfallImage):v);
}
export function joinFrame(index,lookup){
 const read=reader(index,lookup),s=JSON.parse(read('core'));
 if(s.phone?.images)for(const id of Object.keys(s.phone.images)){
   if(s.phone.images[id]===null&&/^p\d+$/.test(id))s.phone.images[id]=read('photo.'+id);
 }
 s.config=joinConfig(index,lookup);
 s.people={};
 for(const key of Object.keys(index))if(key.startsWith('actor.'))s.people[key.slice(6)]=JSON.parse(read(key));
 if(s.population)joinTown(read,'local',s.population);
 for(const [key,pop] of Object.entries(s.townPopulations||{}))joinTown(read,key,pop);
 return s;
}
export const indexed=header=>header?.storageVersion===2&&!!header.head&&Array.isArray(header.earlier);
function retained(header){
 const keys=new Map();
 if(indexed(header))for(const frame of [header.head,...header.earlier]){
    for(const [key,version] of Object.entries(frame)){
       if(!keys.has(key))keys.set(key,new Set());
       keys.get(key).add(version);
    }
 }
 return keys;
}
// Slices of immutable strings compare without re-encoding a whole city.
const unchanged=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
// Only a cache matching the exact DB header can supply reusable references.
// Missing caches and concurrent tabs cost one full write, never a stale read.
export function nextFrames(header,cache,token,live,prior,legacy=[]){
 const current=indexed(header);
 let serial=current?header.serial:0;
 const writes=[],deletes=[];
 const previous=current&&cache?.token===header.token?{parts:cache.parts,index:header.head}:null;
 function encode(parts,last){
   const index={};serial++;
   for(const [key,data] of Object.entries(parts)){
     const same=unchanged(last?.parts[key],data)?last:unchanged(previous?.parts[key],data)?previous:null;
     if(same)index[key]=same.index[key];
     else{
       index[key]=serial;
       writes.push({key,version:serial,data});
     }
   }
   return {parts,index};
 }
 const earlier=current?header.earlier.slice(0,prior?depth-1:depth):[];
 let last=previous;
 if(!current){
    for(const frame of legacy.slice(0,prior?depth-1:depth).reverse()){
       last=encode(splitFrame(frame),last);
       earlier.unshift(last.index);
    }
 }
 if(prior){
   last=encode(prior,last);earlier.unshift(last.index);
 }
 const head=encode(live,last).index;
 const next={storageVersion:2,serial,token,head,earlier},used=retained(next);
 for(const [key,versions] of retained(header))for(const version of versions){
    if(!used.get(key)?.has(version))deletes.push([key,version]);
 }
 return {header:next,writes,deletes,cache:{token,parts:live}};
}
