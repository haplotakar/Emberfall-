// Deterministic scenarios that exercise role changes, transfers, travel,
// crowd schedules, room edits, RPG goals and archived appointments together.
// Set APK_ASSETS to the extracted Android files, or run from the project root.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const get=file=>import(pathToFileURL((process.env.APK_ASSETS||'dist')+'/'+file+'.js'));
const {extraPerson,blankConfig}=await get('settings'),{generateWorld,fillWorld}=await get('geography'),{buildScene,sceneDefaults}=await get('scenes');
const {placeKeys,isAddress,playerHome}=await get('map'),{savePlace,removePlace,applyMapChange}=await get('map-changes'),{homeOf}=await get('residences');
const {readSave}=await get('store'),{advance,activity,travel,present,cast,spots,memory}=await get('world'),{areas,editRoom}=await get('rooms');
const {book,planContext}=await get('plans');
const {siteTypes}=await get('discovery'),{suggestions}=await get('engine');
const {missions,objective}=await get('adventure');
let n=0;
const totals={deleted:0,edited:0,added:0,rooms:0,travel:0,plans:0};
let x=667413;const rnd=()=>((x=(1664525*x+1013904223)>>>0)/4294967296),pick=xs=>xs[Math.floor(rnd()*xs.length)];
for(const preset of ['modern','arcane','isekai','fantasy']){
 for(let world=0;world<3;world++){
  const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Osaka',job:'University studies as an adult',household:'I live alone'}));
  cfg.player.name='Jo';cfg.title='Test town';cfg.dice='story';cfg.encounters='off';
  const ids=[];
  for(let i=0;i<8;i++){
   const id='guest'+i;ids.push(id);
   cfg.cast[id]={...extraPerson(i),role:i%2?'Teacher':'Painter',base:pick(['park','tavern','work','market','docks']),routine:pick(['day','home','traveler','late']),resides:i===0,goal:pick(['duty','rest','social','income']),relation:'friend'};
  }
  let s=buildScene(cfg,{...sceneDefaults(cfg),kind:pick(missions).key,time:'13:00',place:'work',guests:ids.slice(0,3)});
  for(let j=0;j<85;j++){
   const prev=s.config,keys=placeKeys(prev),key=pick(keys),p=pick(ids);
   const op=rnd();
   try{
    if(op<.27&&keys.length>1){
      const next=removePlace(prev,key);
      s=applyMapChange(s,next,{removed:true,key});totals.deleted++;
    }else if(op<.69){
      const kind=pick(Object.keys(siteTypes));
      const k=op<.4||keys.length===1?'':key;
      const updated=savePlace(prev,k,{kind,name:'Venue '+(++n)+' '+kind,description:'A sign marked '+n+'.',members:ids.filter(()=>rnd()<.22),livesHere:rnd()<.23});
      s=applyMapChange(s,updated.cfg,{key:updated.key});
      totals[k?'edited':'added']++;
    }else if(op<.78){
      const room=pick(areas(s,key));
      const t=editRoom(s,key,room[0],{title:'Room '+(++n),description:'Test room '+n+'.'});
      s=applyMapChange(s,t.cfg);totals.rooms++;
    }else if(op<.90){
      if(s.place!==key)travel(s,key);
      for(const id of present(s))memory(s,id,'A note from the scene.','important');
      totals.travel++;
    }else{
      const room=pick(areas(s,key))[0];
      book(s,p,{place:key,room,time:s.time+180,title:'Ceramics'});
      totals.plans++;
    }
    const t=Math.floor(220*rnd());
    advance(s,t,false);
    if(j%20===0){
     const next=structuredClone(s.config);generateWorld(next,next.answers);
     assert.deepEqual(placeKeys(next),placeKeys(s.config));assert.equal(playerHome(s.config),playerHome(next));
     for(const id of ids)assert.equal(homeOf(s.config,id),homeOf(next,id));
    }
    s=readSave(JSON.stringify(s));
    const actives=placeKeys(s.config);assert.deepEqual(Object.keys(spots),actives);
    assert.ok(actives.includes(s.place));assert.ok(areas(s).some(([k])=>k===(s.room||'main')));
    assert.ok(!objective(s).includes('undefined'));assert.ok(!JSON.stringify(suggestions(s)).includes('undefined'));
    for(const id of ids){
      const home=homeOf(s.config,id);
      if(home){assert.ok(actives.includes(home));assert.ok(isAddress(s.config,home));}
      for(const [,dest] of cast[id].schedule){
       if(dest)assert.ok(actives.includes(dest)&&(!isAddress(s.config,dest)||dest===home),id+' routine '+dest+' home '+home);
      }
      const at=activity(id,s.time,s)[1];if(at)assert.ok(actives.includes(at));
      const plan=planContext(s,id);assert.ok(!plan||!JSON.stringify(plan).includes('undefined'));
    }
   }catch(err){console.log({preset,world,step:j,key,op,keys,place:s.place});throw err;}
  }
 }
 console.log('Passed',preset);
}
assert.equal(Object.values(totals).reduce((sum,n)=>sum+n,0),1020);
console.log(totals);
