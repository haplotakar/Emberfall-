import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createTownEngine,largeStep} from '../dist/town-engine.js';
import {loadBlood} from '../dist/town-blood.js';
import {advancePopulation,townEngine,expectedCount,initialCount} from '../dist/population.js';
import {tradeLimits} from '../dist/city-profile.js';
import {demo} from './legacy.mjs';
import {saved} from './decision-scene.mjs';
import {populateLegacy} from '../dist/map-changes.js';

const compiled=existsSync(new URL('../dist/ember-core.js',import.meta.url));
const requiresCore={skip:compiled?false:'Build with bash engine/build.sh for the Blood integration tests.'};
const week=10080;
function example(target=1001,kind='campus',seed=19746,start=721){
 const pop={version:1,seed,target,start,now:start,turns:0,meetings:0,profile:{kind,arrivals:14,fare:1},
    linked:{0:'guest0',62:'guest1'},pages:Array(120).fill('')};
 pop.count=initialCount(pop);return pop;
}
const step=(p,end,romance=true)=>advancePopulation({population:p,config:{romance:'natural'},scene:{newRomance:romance}},end,'local');
function standard(pop,end,romance){
 const {mode}=townEngine.status();
 try{townEngine.select('standard');step(pop,end,romance);}finally{townEngine.select(mode);}
}
function copy(pop){return {...pop,pages:[...pop.pages]};}
test('Dispatch keeps short dialogue local and recognizes a busy city or one complete cycle',()=>{
 assert.equal(largeStep({count:50000},1),false);
 assert.equal(largeStep({count:50000},14),false);
 assert.equal(largeStep({count:50000},15),true);
 assert.equal(largeStep({count:1000},119),false);
 assert.equal(largeStep({count:1000},120),true);
});
test('No WebAssembly, unavailable storage and a wrong startup result all leave Standard playable',async()=>{
 const store={getItem(){throw Error('Read blocked');},setItem(){throw Error('Write blocked');}};
 for(const [load,state] of [[async()=>{throw Error('Not supported');},'unavailable'],[async()=>()=>{},'mismatch']]){
    const e=createTownEngine(standard,load,store);
    const pop=example(),expected=copy(pop);
    e.advance(pop,pop.now+121,true);
    assert.equal(await e.ready,false);
    assert.equal(e.status().state,state);
    assert.equal(e.select('standard'),false);assert.equal(e.select('auto'),false);
    e.advance(pop,pop.now+781,true);
    standard(expected,expected.now+902,true);
    assert.deepEqual(pop,expected);
    assert.deepEqual(e.compare(pop),{state});
    assert.throws(()=>e.select('other'),/Unknown/);
 }
});
test('The oldest scenes can start residents today with no change to the original cast, story or clock',()=>{
 const prior=demo(),original=structuredClone(prior);
 for(const target of [1000,4000,12000,24000,50000]){
    const next=populateLegacy(prior,target);
    assert.deepEqual(prior,original);
    assert.deepEqual(next.people,prior.people);
    assert.deepEqual(next.log,prior.log);
    assert.equal(next.population.start,prior.time);
    assert.equal(next.time,prior.time);assert.equal(next.turn,prior.turn);
    assert.equal(next.population.count,target*.9);
    assert.equal(next.config.encounters,'off');
    const after=saved(next);
    assert.deepEqual(after.population,next.population);
    assert.deepEqual(Object.keys(after.config.locations),['tavern','market','docks']);
    assert.throws(()=>populateLegacy(after,target),/already/);
 }
 assert.throws(()=>populateLegacy(prior,0),/how many/);
 assert.throws(()=>populateLegacy({...prior,pendingCheck:{}},1000),/Finish/);
});
test('Hybrid and Standard produce identical saved pages in every district, with arrivals and promoted residents',requiresCore,async()=>{
 assert.equal(await townEngine.ready,true);
 const e=createTownEngine(standard,loadBlood,null);
 assert.equal(await e.ready,true);
 for(const [k,kind] of Object.keys(tradeLimits).entries()){
    const p=example(1001+17*k,kind,0xffffffff-k,1378+k);
    p.profile={kind,arrivals:k%2?7:14,fare:k%2,scarce:!!(k&1),festival:!!(k&2),danger:!!(k&4),sheltered:k%3===0};
    p.linked=Object.fromEntries(Array.from({length:64},(_,i)=>[i*11,'guest'+i]));
    const other=copy(p);
    for(const dt of [2,11,119,120,121,17,777,1440,60]){
       const end=p.now+dt,romance=dt%2===0;
       standard(p,end,romance);e.advance(other,end,romance);
       assert.equal(other.count,expectedCount(p,end));
       assert.deepEqual(other,p,kind+' '+dt);
    }
 }
 assert.ok(e.status().bloodRuns>0&&e.status().standardRuns>0);
});
test('A failure during week two discards the whole batch and replays once from the old town',requiresCore,async()=>{
 const real=await loadBlood();
 let attempts=0;
 const e=createTownEngine(standard,async()=>(pop,end,romance)=>{
    real(pop,end,romance);
    if(pop.seed===1123&&++attempts===2){
       pop.turns+=232;pop.pages[0]='partial result';
       throw Error('Interrupted transaction.');
    }
 },null);
 assert.equal(await e.ready,true);
 const p=example(1000,'frontier',1123),expected=copy(p),end=p.now+week*2+1;
 e.advance(p,end,true);standard(expected,end,true);
 assert.deepEqual(p,expected);assert.equal(attempts,2);assert.equal(e.status().state,'failed');
 assert.equal(e.status().bloodRuns,0);assert.equal(e.status().standardRuns,1);
 e.advance(p,end+132,true);assert.equal(attempts,2);
});
test('An inactive town can catch up across weeks without rewriting a checkpoint or processing it twice',requiresCore,async()=>{
 const e=createTownEngine(standard,loadBlood,null);
 assert.equal(await e.ready,true);
 const p=example(1091,'crossing',7788),expected=copy(p);
 standard(p,p.now+524,false);standard(expected,expected.now+524,false);
 const before=copy(p),oldPages=p.pages,end=p.now+week*2+61;
 e.advance(p,end,false);
 assert.deepEqual(oldPages,before.pages);
 standard(expected,end,false);assert.deepEqual(p,expected);
 e.advance(p,end,false);assert.equal(e.status().bloodRuns,1);
 assert.deepEqual(p,expected);
});
test('Device preference persists outside the save and the comparison leaves the town and counters alone',requiresCore,async()=>{
 const prefs=new Map(),store={getItem:key=>prefs.get(key),setItem:(k,v)=>prefs.set(k,v)};
 const e=createTownEngine(standard,loadBlood,store);assert.equal(await e.ready,true);
 const p=example();assert.equal(e.select('standard'),true);e.advance(p,p.now+560,false);
 const after=createTownEngine(standard,loadBlood,store);assert.equal(await after.ready,true);
 assert.equal(after.status().mode,'standard');after.advance(p,p.now+240,true);
 assert.equal(after.status().last.engine,'standard');
 const before=structuredClone(p),status=after.status(),result=after.compare(p);
 assert.equal(result.state,'ready');assert.ok(result.blood>=0&&result.standard>=0);
 assert.deepEqual(p,before);assert.deepEqual(after.status(),status);
 after.select('auto');after.advance(p,p.now+120,true);assert.equal(after.status().last.engine,'blood');
});
test('Device comparison never labels a mismatching town as verified',async()=>{
 const bad=(pop,end,romance)=>{standard(pop,end,romance);if(pop.seed===73)pop.meetings++;};
 const e=createTownEngine(standard,async()=>bad,null);
 assert.equal(await e.ready,true);
 const p=example(1104,'mixed',73),before=copy(p);
 assert.deepEqual(e.compare(p),{state:'mismatch'});assert.deepEqual(p,before);
 e.advance(p,p.now+1440,true);assert.equal(e.status().last.engine,'standard');
});
