import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,saved,text,context} from './decision-scene.mjs';
import {townAt,currentTown,townOf,townKeys} from '../dist/locality.js';
import {addTown,townCenter,townDestination,focusNames} from '../dist/towns.js';
import {activePopulation,advancePopulation,expectedCount,populationIn} from '../dist/population.js';
import {peopleHere,census,resident} from '../dist/residents.js';
import {activate} from '../dist/settings.js';
import {travel,present,activity,advance} from '../dist/world.js';
import {play} from '../dist/engine.js';
import {roleKey,placeKeys} from '../dist/map.js';
import {removePlace,savePlace} from '../dist/map-changes.js';
import {registerSite} from '../dist/discovery.js';
import {notePlace,propose,decide,stepTrip} from '../dist/journey.js';
import {travelTime} from '../dist/geography.js';
import {environmentPrompt} from '../dist/environment.js';
import {approachResident} from '../dist/encounters.js';

const west='Yokohama';
function fixture(options={}){
 const s=city({time:'09:00',target:2000,seed:44,guests:[a],...options});
 const res=addTown(s.config,{name:west,focus:'campus',target:4000,minutes:48});
 s.config=res.cfg;activate(s.config);
 return {s,...res};
}
const step=(s,words)=>play(s,{text:words,mode:'do'},()=>.9,false).s;

test('A destination has its own six places. Its population begins on arrival and catches up on return',()=>{
 const {s,town,arrival}=fixture();
 assert.equal(town, 'town1');
 assert.deepEqual(townKeys(s.config),['local',town]);
 assert.equal(townCenter(s.config,town),arrival);
 assert.equal(placeKeys(s.config).filter(k=>townAt(s.config,k)===town).length,6);
 assert.equal(populationIn(s,town),undefined);
 assert.equal(travelTime(s.config,s.place,arrival),48);
 const before=s.time;
 travel(s,arrival);
 assert.equal(s.time,before+48);
 const p=activePopulation(s);
 assert.equal(p.count,3600);
 assert.equal(p.profile.kind,'campus');
 assert.notEqual(p.seed,s.population.seed);
 assert.equal(s.hereSince,s.time);
 const who=resident(s,25);
 travel(s,'market');
 assert.equal(currentTown(s),'local');
 const left=p.now;
 advance(s,1440+97);
 assert.equal(p.now,left);
 const loaded=saved(s);
 travel(loaded,arrival);
 const returned=activePopulation(loaded);
 assert.equal(returned.now,loaded.time);
 assert.equal(returned.count,expectedCount(returned,loaded.time));
 assert.equal(resident(loaded,25).name,who.name);
 assert.ok(resident(loaded,25).turns>who.turns);
 advancePopulation(s,loaded.time,town);
 assert.ok(JSON.stringify(p.pages)===JSON.stringify(returned.pages));
 saved(loaded);
});

test('Generic directions use the current town. Explicit return, new places and images remember where they belong',()=>{
 const {s,town,arrival}=fixture();
 assert.equal(townDestination(s,'go to Yokohama'),arrival);
 const next=step(s,'Go to Yokohama');
 assert.equal(next.place,arrival);
 const place=roleKey(s.config,'market',town);
 const local=step(next,'Walk to the market');
 assert.equal(local.place,place);
 const row={who:'you',text:'Let’s go to Orchid Moon Café.'};
 notePlace(local,row,false);
 assert.equal(row.placeOffer.town,town);
 const back=step(local,'Take a train back to Tokyo');
 assert.equal(currentTown(back),'local');
 assert.equal(back.place,townCenter(s.config,'local'));
 const added=registerSite(back.config,row.placeOffer,row.placeOffer.town);
 assert.equal(townAt(added.cfg,added.key),town);
 const room=savePlace(added.cfg,'',{name:'Iris View',kind:'apartment',town});
 assert.equal(townAt(room.cfg,room.key),town);
 assert.match(environmentPrompt(room.cfg,room.key),/Yokohama/);
 assert.doesNotMatch(environmentPrompt(room.cfg,room.key),/Shinjuku/);
 saved(back);
});

test('An invitation to another city costs time, keeps the companion, and does not bring along the rest of the cast',()=>{
 const {s,town,arrival}=fixture({guests:['guest0','guest1']});
 const other='guest1';
 assert.equal(propose(s,a,{key:arrival,name:s.config.locations[arrival]}),true);
 assert.equal(decide(s,true),true);
 const onRoad=saved(s);
 assert.ok(onRoad.trip);
 assert.equal(stepTrip(onRoad,true),true);
 assert.equal(currentTown(onRoad),town);
 assert.deepEqual(present(onRoad),[a]);
 assert.equal(townOf(onRoad.config,onRoad.config.cast[a]),'local');
 assert.equal(townAt(onRoad.config,activity(other,onRoad.time,onRoad)[1]),'local');
 assert.equal(activePopulation(onRoad).start,onRoad.time);
 assert.equal(context(text(onRoad,'Which places are nearby?',true,other)).town,'Tokyo');
 assert.equal(context(text(onRoad,'Which places are nearby?',true,a)).town,west);
 saved(onRoad);
});

test('A campus resident met in another town becomes one persistent card, never a duplicate',()=>{
 const {s,town}=fixture();
 s.config.encounters='natural';
 const campus=roleKey(s.config,'work',town);
 travel(s,campus);
 const ids=peopleHere(s);
 assert.ok(ids.length>2);
 const number=ids[0],who=resident(s,number),id=approachResident(s,number);
 assert.ok(id);
 assert.equal(s.config.cast[id].name,who.name);
 assert.equal(s.config.cast[id].town,town);
 assert.equal(s.people[id].life.money,who.money);
 assert.equal(approachResident(s,number),null);
 assert.equal(peopleHere(s).includes(number),false);
 assert.equal(census(s).all.count,activePopulation(s).count-1);
 travel(s,'park');
 advance(s,180);
 assert.equal(present(s).includes(id),false);
 const round=saved(s);
 travel(round,campus);
 assert.equal(resident(round,number),undefined);
 assert.equal(round.townPopulations[town].linked[number],id);
 saved(round);
});

test('World-specific districts, unique names and town save boundaries are enforced',()=>{
 const {s,town,arrival}=fixture();
 const c=s.config;
 assert.equal(Object.hasOwn(focusNames(c),'guild'),false);
 assert.equal(Object.hasOwn(focusNames(city({preset:'fantasy'}).config),'guild'),true);
 activate(c);
 for(const bad of [{name:west},{name:'Tokyo'},{name:'Bad',focus:'guild'},{name:'Bad',target:50001},{name:'Bad',minutes:3}])assert.throws(()=>addTown(c,bad));
 travel(s,arrival);
 for(const change of [
  draft=>draft.config.atlas.towns[town].seed++,
  draft=>draft.config.atlas.towns[town].target++,
  draft=>draft.config.atlas.extra[arrival].town='town8',
  draft=>draft.townPopulations[town].now++,
  draft=>draft.townPopulations[town].profile.kind='undefined'
 ]){
    const draft=structuredClone(s);change(draft);
    assert.throws(()=>saved(draft));
 }
 let cfg=c;
 for(const key of placeKeys(c).filter(key=>key!==arrival&&townAt(c,key)===town))cfg=removePlace(cfg,key);
 assert.throws(()=>removePlace(cfg,arrival),/another place/);
});


test('After an outing or goodbye, the other traveler is on the road before resuming at home',async()=>{
 const {book}=await import('../dist/plans.js'),{partWays}=await import('../dist/world.js');
 for(const farewell of [true,false]){
    const {s,arrival}=fixture({guests:[a]});
    assert.equal(propose(s,a,{key:arrival,name:s.config.locations[arrival]}),true);
    assert.equal(decide(s,true),true);stepTrip(s,true);
    if(farewell)partWays(s,a);
    else advance(s,s.people[a].visit.until-s.time);
    const then=s.time;
    const from=saved(s);
    assert.match(activity(a,then,from)[2],/Traveling back to Tokyo/);
    assert.equal(activity(a,then+47,from)[1],null);
    const phone=context(text(from,'Are you home yet?'));
    assert.equal(phone.place,'In transit');assert.equal(phone.town,'In transit');
    assert.equal(phone.neighborhood,undefined);assert.equal(phone.room,undefined);
    assert.doesNotMatch(activity(a,then+48,from)[2],/Traveling back/);
    const appointment=book(from,a,{time:from.time+10,title:'Catch up',place:'work'}).a;
    assert.ok(appointment.arrival>=then+48);
    advance(from,appointment.arrival-from.time);
    assert.equal(activity(a,from.time,from)[1],'work');
    saved(from);
 }
});
test('A remote confirmed appointment allows both directions of intercity travel',async()=>{
 const {book}=await import('../dist/plans.js');
 const {s,arrival}=fixture({guests:[]});
 const appt=book(s,a,{time:s.time+120,place:arrival,title:'Coffee in Yokohama'}).a;
 assert.equal(appt.arrival-appt.depart,48);
 advance(s,appt.arrival-s.time);
 assert.equal(activity(a,s.time,s)[1],arrival);
 advance(s,appt.until-s.time);
 assert.equal(appt.status,'missed');
 assert.match(activity(a,s.time,s)[2],/Traveling back to Tokyo/);
 assert.equal(activity(a,s.time+47,s)[1],null);
 assert.doesNotMatch(activity(a,s.time+48,s)[2],/Traveling back/);
 saved(s);
});
