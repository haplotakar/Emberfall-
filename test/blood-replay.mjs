// End-to-end replay against an extracted regular APK. Exercise named cast
// and ordinary people together. Never import a real player's data or keys.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {city} from './decision-scene.mjs';
import {ledger} from '../dist/blood.js';
if(!process.argv[2])throw Error('Pass the directory containing regular Emberfall assets.');
async function load(dir){
 const mod=name=>import(pathToFileURL(resolve(dir,name+'.js')));
 const world=await mod('world');
 const {activate}=await mod('settings');
 const {decide}=await mod('decisions');
 const {feel,feelings}=await mod('feelings');
 const {book}=await mod('plans');
 const {relationshipOptions}=await mod('bonds');
 const {readSave}=await mod('store');
 return {activate,decide,feel,feelings,book,relationshipOptions,readSave,...world};
}
const stable=await load(process.argv[2]),blood=await load(new URL('../dist',import.meta.url).pathname);
function firstMismatch(a,b,path='world'){
 if(Object.is(a,b))return;
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
   for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
      if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))throw Error(path+'.'+k+' is missing');
      firstMismatch(a[k],b[k],path+'.'+k);
   }
 }else throw Error(path+' differed, reference '+String(a).slice(0,80)+' vs Blood '+String(b).slice(0,80));
}
const same=(a,b,path)=>{if(!isDeepStrictEqual(a,b)){firstMismatch(a,b,path);throw Error(path+' types differed');}};
let inspected=0,choices=0,snapshots=0,missed=0;
for(const [n,preset] of ['modern','arcane','fantasy','isekai'].entries()){
 const seed=city({preset,count:n?8:16,target:1237,seed:322981+n*47,main:true,time:'06:55',relation:'partner'});
 // One object graph is duplicated so even the random IDs and creation dates agree.
 const a=structuredClone(seed),b=structuredClone(seed);
 const id='guest0';
 for(const [e,s] of [[stable,a],[blood,b]]){
    e.activate(s.config);
    const booked=e.book(s,id,{place:'park',title:'Coffee in the garden',time:900,from:'npc'});
    assert.equal(booked.kind,'confirmed');
    e.feel(s,id,'kindness','An early start');
 }
 const inspect=(s,e,k,where)=>e.decide(s,k,()=>where,true);
 for(const minutes of [1,37,66,1,19,89,30,83,159,11,75,235,385,433,1440,2171,6*1440,7*1440]){
    stable.advance(a,minutes,true);
    blood.advance(b,minutes,true);
    const desc=preset+' minute '+a.time;
    same(a,b,desc);
    snapshots++;
    for(const k of Object.keys(a.people)){
        const person=desc+' '+k;
        same(stable.feelings(a,k),blood.feelings(b,k),person+' feelings');
        same(stable.relationshipOptions(a,k),blood.relationshipOptions(b,k),person+' relationship');
        for(const where of [[0,'home','Reading at home'],[0,'park','Taking a walk'],[0,'work','Checking supplies'],[0,'tavern','Taking a lunch break']]){
            const x=inspect(a,stable,k,where),y=inspect(b,blood,k,where);
            if(!x){assert.equal(y,undefined);continue;}
            const {options:base,...left}=x,{options:candidate,...right}=y;
            same(left,right,person+' ranking');
            assert.equal(candidate.length,base.length);
            for(let j=0;j<base.length;j++){
               const c=candidate[j],v=base[j];
               assert.ok(c.code===v.code&&c.why===v.why&&Math.abs(c.score-v.score)<1e-10,person+' score '+j);
            }
            inspected++;choices+=base.length;
        }
    }
    if(minutes===235){
       assert.equal(a.people[id].arrangements[0].status,'missed');
       missed++;
    }
 }
 // Each build can import the other one's ordinary game state.
 const x=stable.readSave(JSON.stringify(b)),y=blood.readSave(JSON.stringify(a));
 same(x,y,preset+' transfer');
 console.log(preset,'matched',a.time-seed.time,'minutes,',a.population.turns,'resident turns');
}
console.log({snapshots,missed,inspected,choices,ledger});
