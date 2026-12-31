// CPU and local database test, invoked only from Settings. A dedicated
// worker keeps the synthetic world's global cast and clock out of play.
import {blankConfig,extraPerson} from './settings.js';
import {fillWorld,generateWorld} from './geography.js';
import {sceneDefaults,buildScene} from './scenes.js';
import {play} from './engine.js';
import {advance} from './world.js';
import {census} from './residents.js';
import {townEngine} from './population.js';
import {useTestStore,save,loadStory,erase} from './store.js';

const sampleCount=20,now=()=>performance.now(),round=v=>Math.round(v*10)/10;
const report=(step,label)=>postMessage({step,label});
const quantile=(a,fraction)=>round([...a].sort((x,y)=>x-y)[Math.ceil(fraction*a.length)-1]);
function sample(target,count,preset){
 const modern=['modern','arcane'].includes(preset);
 const answers=modern?{country:'Japan',city:'Tokyo',district:'Shinjuku',land:'A university district',people:'Nobody yet',household:'I live alone'}:{};
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,answers));
 cfg.title='Performance test';cfg.populationTarget=target;cfg.populationSeed=3133;
 cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';cfg.romance='natural';
 for(let i=0;i<count;i++){
    cfg.cast['guest'+i]={...extraPerson(i%3),name:'Resident '+(i+1),base:'work',week:'auto',
       role:modern?['Ceramics student','Writer','Accountant','Cook'][i%4]:['Scholar','Bard','Merchant','Cook'][i%4],
       routine:['day','home','late','traveler'][i%4],goal:['social','rest','duty','income'][i%4],
       relation:'friend',mainCharacter:i===0,route:'nia',interest:['flowers','glazes','puzzles','baking'][i%4]};
 }
 return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'11:00',place:'home',guests:[],focus:Object.keys(cfg.cast)},null,true);
}
async function measure({target,count,preset,mode='auto'}){
 if(![4000,12000,24000,50000].includes(target)||![8,16,32,64].includes(count)||
    !['modern','arcane','fantasy','isekai'].includes(preset))throw Error('Invalid sample.');
 useTestStore(); // Throws unless this realm is a new dedicated worker.
 await townEngine.ready;
 townEngine.select(mode);
 report(1,'Creating a temporary world');
 let story=sample(target,count,preset);
 for(let day=0;day<14;day++){
    report(2+day,'Simulating day '+(day+1)+' of 14');
    advance(story,1440,false);
 }
 if(story.population.count!==target)throw Error('Incomplete sample.');
 const start=now();
 if(census(story).all.count!==target)throw Error('Unexpected population.');
 const censusTime=round(now()-start);
 await save(story);
 const writes=[],turns=[],both=[];
 try{
    for(let i=-2;i<sampleCount;i++){
       if(i>=0)report(16+i,'Timing turn '+(i+1)+' of '+sampleCount);
       const prior=story;
       const a=now();
       story=play(story,{text:'Wait 1 minute',mode:'do'},()=>.9,false).s;
       const b=now();
       await save(story,prior);
       const c=now();
       if(story.time!==prior.time+1)throw Error('Unexpected time change.');
       if(i>=0){turns.push(b-a);writes.push(c-b);both.push(c-a);}
    }
    report(36,'Checking a full day and a reload');
    const a=now();
    advance(story,1440,false);
    const stepDay=round(now()-a),dayEngine=townEngine.status().last?.engine;
    await save(story);
    const at=now(),copy=await loadStory(story.id);
    const reload=round(now()-at);
    if(copy.time!==story.time||copy.population.count!==target||
       copy.population.now!==story.time||Object.keys(copy.people).length!==count||
       copy.population.pages.some((v,i)=>v!==story.population.pages[i]))throw Error('Could not verify the sample.');
    const bytes=new Blob([JSON.stringify(copy)]).size;
    const comparison=townEngine.compare(copy.population,i=>report(37+i,i?'Comparing the same day · '+i+' of 3':'Preparing both town engines'));
    return {target,count,preset,turns:sampleCount,total:quantile(both,.5),slow:quantile(both,.95),engine:quantile(turns,.5),
       database:quantile(writes,.5),censusTime,stepDay,dayEngine,comparison,reload,bytes};
 }finally{await erase(story.id);}
}
globalThis.onmessage=async e=>{
 try{postMessage({result:await measure(e.data)});}
 catch(error){postMessage({failed:error.name==='QuotaExceededError'?'space':'failed'});}
};
