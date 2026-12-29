import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {appearanceQuestions,completeLook,applyLook} from '../dist/appearance.js';
import {worldQuestions,speciesQuestions,castQuestions,resolveChoices} from '../dist/questions.js';
import {blankConfig,extraPerson,sceneFile,activate,themeText} from '../dist/settings.js';
import {countries,cityNames,districtNames,countryInfo,lookupNames,formatMoney} from '../dist/regions.js';
import {generateWorld,fillWorld,placeKeys,travelTime} from '../dist/geography.js';
import {nameIdeas,diceFor,genders,setGender} from '../dist/names.js';
import {origins,seenForm} from '../dist/magic.js';
import {present,cast,spots,activity,advance} from '../dist/world.js';
import {sceneDefaults,buildScene} from '../dist/scenes.js';
import {demo} from './legacy.mjs';
import {play,stageTurn} from '../dist/engine.js';
import {readSave} from '../dist/store.js';
import {portraitPrompt} from '../dist/provider.js';
import {introduce} from '../dist/encounters.js';
import {requested,exactCydonia,findModels,textListings,cydonia,validModel,rate} from '../dist/router.js';
const pack=(type,answers={},magic=type!=='modern')=>{
 const cfg=blankConfig(type);
 cfg.player.name='Sei';setGender(cfg.player,'Male');cfg.magic=magic;
 return generateWorld(cfg,fillWorld(type,{...answers,magic:magic?'Yes':'No'}));
};
const tokyo=(o={})=>pack('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'Studio apartment',people:'Nobody yet',job:'University studies as an adult',transport:'By train',land:'A university district',tension:'An approaching festival',...o});
const start=cfg=>buildScene(cfg,sceneDefaults(cfg));
const act=(s,text)=>play(s,{text,mode:'do'}).s;
const say=(s,text,target)=>play(s,{text,target});
const restore=s=>readSave(JSON.stringify(s));
test('Offline search, country-dependent cities, named districts, small regions and aliases',()=>{
 assert.ok(countries.length>240);assert.ok(countries.reduce((a,n)=>a+cityNames(n).length,0)>4000);
 assert.equal(lookupNames('country',countries,'usa')[0],'United States');
 assert.ok(cityNames('USA').includes('Seattle'));assert.ok(!cityNames('Japan').includes('Seattle'));
 assert.equal(lookupNames('city',cityNames('Brazil'),'Sao Paulo')[0],'São Paulo');
 assert.ok(districtNames({country:'USA',city:'Seattle'}).includes('Ballard'));
 for(const country of countries){
   assert.ok(countryInfo(country)?.[2]);
   assert.ok(cityNames(country).length>=2);
   const names=districtNames({country,city:cityNames(country)[0]});assert.ok(names.length>=2);
 }
});
test('The four settings build playable, editable maps with no starting population',()=>{
 for(const key of ['fantasy','isekai','modern','arcane']){
    const answers=fillWorld(key,{});
    for(const item of worldQuestions(key)){assert.ok(answers[item.key]);assert.ok(resolveChoices(item,answers).length>=2);}
    const cfg=pack(key,answers),initial=start(cfg);assert.equal(initial.place,'home');assert.equal(initial.last,null);
    assert.deepEqual(initial.people,{});assert.deepEqual(present(initial),[]);assert.deepEqual(initial.scene.guests,[]);
    assert.deepEqual(Object.keys(cfg.cast),[]);assert.equal(initial.scene.kind,'local');
    assert.equal(new Set(Object.values(cfg.locations)).size,key==='arcane'?8:7);
    assert.equal(Object.keys(initial.people).length,0);
    assert.doesNotMatch(JSON.stringify(initial.log),/Elara|Marcus|Darius|Nia|sealed letter/);
    let s=restore(initial);s.config.encounters='off';
    for(const k of placeKeys(cfg)){
      assert.ok(existsSync(new URL('../dist/'+sceneFile(cfg,k),import.meta.url)),sceneFile(cfg,k));
      s=act(s,'Go to '+cfg.locations[k]);assert.equal(s.place,k,cfg.locations[k]);
      s=act(s,'Look around');assert.deepEqual(s.people,{});assert.ok(!s.log.at(-1).text.includes('undefined'));restore(s);
    }
    assert.equal(s.discovery,true);
 }
});
test('Town, job, season, currency, transport and custom names have mechanical consequences',()=>{
 const cfg=tokyo();
 assert.equal(cfg.locations.landmark,'Shinjuku Gyoen');assert.match(cfg.locations.work,/University/);
 assert.equal(formatMoney(cfg,12),'¥4,800');assert.equal(themeText('−2 gold','',cfg),'−¥800');
 const train=travelTime(cfg,'home','work'),feet=travelTime(tokyo({transport:'On foot'}),'home','work');
 assert.ok(train<feet);let s=act(start(cfg),'Go to '+cfg.locations.work);assert.equal(s.time,420+train);
 assert.equal(s.place,'work');assert.equal(s.config.cast.guest0.role,'Classmate');
 const us=tokyo({country:'USA',city:'Seattle',district:'Ballard',job:'Office work',season:'Winter'});
 assert.equal(us.locations.landmark,'Ballard Locks');assert.equal(formatMoney(us,12),'$60');
 assert.match(us.locations.work,/Offices/);assert.ok(us.atlas.weather.length>0);
 cfg.locations.tavern='Moonfish Café';generateWorld(cfg,{...cfg.answers,city:'Kyoto',district:'Gion'});
 assert.equal(cfg.locations.landmark,'Yasaka Shrine');assert.equal(cfg.locations.tavern,'Moonfish Café');
 const inland=tokyo({country:'Canada',city:'The Pines',district:'Hills',land:'A rural village'});
 assert.ok(inland.atlas.rural);assert.match(inland.locations.docks,/Bus Stop/i);assert.doesNotMatch(JSON.stringify(inland.locations),/Dock|Harbor|Marina/);
 const fiction=tokyo({country:'Sea of Tomorrow',city:'雪国',district:'パール港'});
 assert.equal(fiction.title,'雪国');assert.equal(formatMoney(fiction,12),'12 credits');
});
test('After a genuine meeting, people persist, remember separately and participate in background life',()=>{
 const s0=start(tokyo({household:'A sibling'}));
 const s1=act(s0,'Look around');
 assert.equal(s1.people.guest0.relation,'family');assert.ok(s1.people.guest0.noRomance);
 assert.deepEqual(s0.config.cast,{});assert.deepEqual(s0.people,{});
 const s2=say(s1,'I know the maple_tree secret.').s;
 const s3=act(s2,'Go to work');assert.equal(s3.place,'work');
 assert.equal(Object.keys(s3.people).length,2);assert.equal(s3.people.guest1.life.contacts.guest0,38);
 assert.ok(!JSON.stringify(s3.people.guest1).includes('maple_tree'));
 assert.ok(JSON.stringify(s3.people.guest0).includes('maple_tree'));
 const saved=restore(s3),name=saved.config.cast.guest1.name;
 advance(saved,80);assert.equal(activity('guest1',saved.time,saved)[1],'work');
 const s4=act(act(saved,'Go home'),'Return to the university');
 assert.equal(s4.config.cast.guest1.name,name);assert.equal(Object.keys(s4.people).length,2);
 advance(s4,1440*3);assert.ok(s4.people.guest1.life.encounters.length);
 assert.ok(s4.people.guest1.life.plans.length>0);restore(s4);
});
test('An empty home, invitation-only scene and private thoughts do not create strangers',()=>{
 let s=start(tokyo({household:'I live alone'}));
 s=say(s,'(I meet somebody new at the park.)').s;assert.equal(s.turn,0);
 s=act(s,'Look around');assert.deepEqual(s.people,{});
 s=act(s,'Meet someone new');assert.deepEqual(s.people,{});
 s.config.encounters='ask';s=act(s,'Go to the café');assert.deepEqual(s.people,{});
 s=act(s,'Meet a woman');assert.equal(s.config.cast.guest0.gender,'Female');
 const cfg=tokyo();s=buildScene(cfg,{...sceneDefaults(cfg),closed:true,place:'park'});
 s=act(s,'Look around');assert.deepEqual(s.people,{});
 advance(s,95);s=act(s,'Look around');assert.equal(Object.keys(s.people).length,0);
 s=act(s,'Meet someone new');assert.equal(Object.keys(s.people).length,1);
});
test('Thirty design questions and six background prompts for every race, male and female',()=>{
 const cfg=tokyo();
 for(const species of origins)for(const sex of genders){
  const c={...cfg.player,species,customSpecies:'Star fox'};setGender(c,sex);
  const qs=appearanceQuestions(cfg,c);
  assert.equal(qs.length,30);assert.equal(qs.filter(it=>it.key.startsWith('trait')).length,6);
  assert.equal(qs.some(it=>it.key==='bust'),sex==='Female');assert.equal(qs.some(it=>it.key==='shoulders'),sex==='Male');
  assert.equal(new Set(qs.map(it=>it.key)).size,30);assert.ok(qs.every(it=>it.options.length>=4));
  assert.equal(speciesQuestions(species).length,6);assert.equal(castQuestions(species,'Someone').length,6);
  const look=completeLook(cfg,c,{height:'162 cm',eyes:'Amber'},diceFor(species+sex));
  applyLook(c,look);
  assert.match(c.appearance,/162 cm/);assert.match(c.appearance,/Amber/);
  const first=c.appearance;applyLook(c,look);assert.equal(c.appearance,first);
  const names=nameIdeas(cfg,c,'ancestry','full',diceFor(species+sex));assert.equal(new Set(names).size,6);
 }
});
test('Kitsune everyday appearance, secret and revealed form are distinct in portraits and dialogue',()=>{
 const c=pack('fantasy',{folk:'Only humans',people:'Nobody yet',household:'I live alone'});c.player.species='Kitsune';setGender(c.player,'Female');
 applyLook(c.player,{vessel:'Human',publicTrait:'None',knows:'Nobody',hair:'Blonde',eyes:'Sapphire blue',height:'170 cm',bust:'Full',trait0:'Nine tails',trait1:'Snow white',trait2:'Tall fox ears'});
 assert.match(c.player.appearance,/Blonde/);assert.doesNotMatch(c.player.appearance,/Nine tails|fox ears/);
 assert.doesNotMatch(portraitPrompt(c,c.player,true),/Kitsune|Nine tails|fox ears/);
 assert.match(portraitPrompt(c,c.player,true,true),/Nine tails/);
 let s=act(start(c),'Go to the market');
 assert.equal(seenForm(s,'guest0').nature,'Human');const z=say(s,'Hi. (secret-071)');
 assert.doesNotMatch(JSON.stringify(z.requests),/Nine tails|secret-071/);
 s=act(z.s,'Reveal my identity to '+s.config.cast.guest0.name);
 assert.equal(seenForm(s,'guest0').nature,'Kitsune');
 s=act(s,'Go to the park');assert.equal(Object.keys(s.people).length,1);
 s=act(s,'Meet someone new');assert.equal(seenForm(s,'guest1').nature,'Human');
});
test('Generated and legacy saves can switch in any order without map, name or cast bleed',()=>{
 const first=start(tokyo());const second=demo();assert.equal(Object.keys(spots).length,3);
 const a=restore(first);assert.equal(Object.keys(spots).length,7);assert.equal(Object.keys(cast).length,0);
 restore(second);assert.ok(cast.elara);assert.ok(!spots.home);restore(a);
 const b=structuredClone(a);b.place='../../Other';assert.throws(()=>restore(b));
 const bad=structuredClone(a);bad.config.atlas.lead.at='home/';assert.throws(()=>restore(bad));
 const person={...extraPerson(0),base:'work',role:'Professor',name:'Alex'};
 introduce(a,person);assert.deepEqual(present(a),['guest0']);restore(a);
 assert.equal(a.people.guest0.mana,person.mana);
});
test('An exact Cydonia match cannot silently fall back to the v4.1 preset',()=>{
 const list=textListings({data:[{id:cydonia,name:'Cydonia 24B V4.1',pricing:{prompt:0.0000003,completion:0.0000005}},{id:'MuXodious/'+requested,name:requested},{id:'image/only',name:'Paint',architecture:{output_modalities:['image']}}]});
 assert.equal(list.length,2);assert.ok(!exactCydonia(list[0]));assert.ok(exactCydonia(list[1]));assert.equal(findModels(list,'Cydonia 24B')[0].id,list[1].id);assert.ok(validModel(cydonia));assert.ok(!validModel('custom/path?api_key=abc'));assert.ok(!validModel('https://wrong.com'));assert.match(rate(list[0]),/0.30 input.*0.50 output/);
});
