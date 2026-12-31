// Compare real APK assets, using a fictional cast and zero provider calls.
// Run in an idle Node process. The clock excludes setup, validation and
// rendering, and includes prompt construction for a private text.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {city,a,b} from './decision-scene.mjs';
const [, ,regular,blood='dist',flag]=process.argv;
if(!regular)throw Error('Pass the regular asset directory and optionally the Blood asset directory.');
const quick=flag==='--quick';
const load=async dir=>{
 const modules={};
 for(const name of ['settings','world','scenes','engine','cast-links','world-cast','store']){
   modules[name]=await import(pathToFileURL(resolve(dir,name+'.js')));
 }
 return modules;
};
const editions=[await load(regular),await load(blood)];
const {compareTowns}=await import(pathToFileURL(resolve(blood,'blood-trial.js')));
const {engineBuild,compiler}=await import(pathToFileURL(resolve(blood,'blood.js')));
const stats={platform:process.platform+' '+process.arch,node:process.version,blood:compiler,engineBuild,townRuns:[],scene:[]};
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const rounded=x=>Number(x.toFixed(4));
function report(samples){
 const [regular,blood]=samples.map(median);
 return {regularMs:rounded(regular),bloodMs:rounded(blood),speedup:rounded(regular/blood),rounds:samples[0].length};
}
if(!quick){
 for(const target of [4000,12000,50000]){
    const runs=[];
    for(let n=0;n<3;n++){
      const r=await compareTowns({target,kind:'campus'});
      assert.ok(r.matched);assert.equal(r.comparisons,12);
      runs.push(r);
    }
    const summarize=key=>report([0,1].map(i=>runs.map(r=>r.scores[i][key])));
    const line={residents:target,minute:summarize('minute'),day:summarize('day'),measurements:15,comparisons:runs.reduce((n,r)=>n+r.comparisons,0)};
    stats.townRuns.push(line);console.error('Town',target,JSON.stringify(line));
 }
}
const count=8,target=quick?1000:12000;
const template=city({preset:'arcane',count,target,seed:234065,guests:[a],main:true,time:'07:05'});
const cfg=template.config;
const stable=editions[0],links=stable['cast-links'];
const cards=links.editableCards(cfg);
const byPair=(i,j,kind,knows,knownBy,shared)=>({from:cards[i].worldKey,to:cards[j].worldKey,kind,knows,knownBy,shared,quiet:false});
links.copyLinks(cfg,links.validateLinks(links.withLinks(cards,[
 byPair(0,1,'childhood','Faye uses the alias Acacia.','Kaede has the spare key.','Both grew up on a mountain.'),
 byPair(1,2,'siblings','','','They share an apartment.'),
 byPair(2,3,'married','','','They exchanged rings by the sea.'),
 byPair(4,0,'aware','Kaede won a pottery contest.','',''),
 byPair(6,7,'rivals','','','They work for rival newspapers.')
])));
const seed=stable.scenes.buildScene(cfg,{...stable.scenes.sceneDefaults(cfg),kind:'daily',title:'Summer morning',time:'07:05',place:'home',guests:[a]},null,true);
const world=stable.world;
stable.settings.activate(seed.config);
for(let day=0;day<18&&seed.population.count<target;day++)world.advance(seed,1440,false);
assert.equal(seed.population.count,target);
const states=editions.map(e=>{const s=e.store.readSave(JSON.stringify(seed));e.settings.activate(s.config);return s;});
stats.residents=target;stats.namedCharacters=count;
const equivalent=(x,y,phase)=>{
 if(!isDeepStrictEqual(x,y)){
    const key=Object.keys(x).find(k=>!isDeepStrictEqual(x[k],y[k]));
    throw Error(phase+' differs at '+key);
 }
};
equivalent(states[0],states[1],'Load');
const random=()=>.91;
const play=(e,s)=>e.engine.play(s,{sms:{id:a,text:'How do you know Faye?'}},random,true);
function measure(phase,reps,rounds,run,validate){
 const timings=[[],[]];
 for(let n=0;n<rounds+2;n++){
    const results=[];
    for(const k of n%2?[1,0]:[0,1]){
       const t=performance.now();
       for(let j=0;j<reps;j++)results[k]=run(editions[k],states[k]);
       if(n>=2)timings[k].push((performance.now()-t)/reps);
    }
    equivalent(results[0],results[1],phase);
    validate?.(results[0]);
 }
 const line={phase,...report(timings),repetitions:reps};
 stats.scene.push(line);console.error('Scene',JSON.stringify(line));
}
measure('text + speaker prompt',quick?2:12,quick?1:9,play,r=>{
 const msg=r.requests.find(x=>x.id===a);
 const prompt=msg?.prompt?.[1]?.content||'';
 assert.match(prompt,/alias Acacia/);
 assert.doesNotMatch(prompt,/spare key/);
});
measure('one minute',quick?2:15,quick?1:9,(e,s)=>{e.world.advance(s,1,false);return s;});
measure('one day',1,quick?1:7,(e,s)=>{e.world.advance(s,1440,false);return s;});
for(const e of editions)for(const s of states)e.store.readSave(JSON.stringify(s));
stats.identical=true;
console.log(JSON.stringify(stats,null,2));
