import test from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {readSave} from '../dist/store.js';
import {areas,actorRoom} from '../dist/rooms.js';
import {earshot,changeDoor} from '../dist/house.js';
import {play} from '../dist/engine.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {activity,present,advance} from '../dist/world.js';
import {tales,themes,decideBeat,currentBeat,startThread,validThread} from '../dist/anime-stories.js';
import {validMix,mixFor,tropes,tones} from '../dist/anime-genres.js';
import {validDirection,direction,writingStyle,dailyBeat} from '../dist/anime-direction.js';
import {hasSchool,period,throughSchool} from '../dist/school.js';
import {runEpisode} from '../dist/anime-ui.js';
import {book} from '../dist/plans.js';

const blend={genres:['school','mystery','sport'],tropes:['transfer','club','rooftop'],tone:'shojo'};
const create=(preset='modern',job='Final year of high school (18+)',o={})=>{
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',job,people:'Nobody yet'}));
 cfg.title='After the Bell';cfg.player.name='Hina Sato';cfg.encounters='off';cfg.dice='story';cfg.anime=structuredClone(blend);
 for(const [n,name] of ['Mina Oki','Haru Ono','Sora Nana'].entries())cfg.cast['guest'+n]={...extraPerson(n%2),
   gender:n===1?'Male':'Female',age:18,name,role:'Classmate',relation:'friend',goal:'social',routine:'day',week:'auto',
   club:n===1?'music':'art',section:n===1?'B':'A',lunch:n===0?'courtyard':'cafe',base:'work'};
 return buildScene(cfg,{...sceneDefaults(cfg),time:'08:30',place:'work',startRoom:'lecture',guests:[],closed:false,...o});
};
const read=s=>readSave(JSON.stringify(s));
const at=(s,t,id='guest0')=>{const [,place,task]=activity(id,t,s);return [place,place&&actorRoom(s,id,t,place),task];};

test('All genres, recurring tropes and optional events are valid beyond their first day',()=>{
 assert.equal(Object.keys(themes).length,38);assert.equal(Object.keys(tropes).length,42);
 const full={genres:Object.keys(themes),tropes:Object.keys(tropes),tone:'journey'};
 assert.equal(validMix(full),true);
 for(const tone of Object.keys(tones))assert.ok(validDirection({...full,tone}));
 const seen=new Set(),visited=new Set();
 for(let day=0;day<160;day++){
   const b=mixFor(full,day);assert.ok(b.move&&b.room&&b.line);
   seen.add(b.genre);visited.add(b.trope);
 }
 assert.equal(seen.size,38);assert.equal(visited.size,42);
 assert.equal(Object.keys(tales).length,31);
 for(const [id,t] of Object.entries(tales)){
   assert.ok(Object.hasOwn(themes,t.group));
   for(let route=0;route<8;route++){
     const q=startThread(id);
     while(currentBeat(q)){assert.ok(decideBeat(q,route>>q.stage&1).result);assert.ok(validThread(q));}
     assert.equal(q.stage,3);
   }
 }
});
test('World preferences pass to new scenes and model context. Scene overrides do not overwrite the defaults',()=>{
 const s=create();
 assert.match(s.log[0].text,/petal/);
 assert.equal(direction(s.config,s.scene),s.config.anime);
 assert.deepEqual(writingStyle(s.config,s.scene,s.time).genres,['School life','Mystery','Sports']);
 const other={genres:['quest','cyber'],tropes:['legend'],tone:'suspense'};
 const second=buildScene(s.config,{...sceneDefaults(s.config,true),place:'work',anime:other},s);
 assert.deepEqual(direction(second.config,second.scene),other);
 assert.deepEqual(second.config.anime,blend);assert.deepEqual(s.config.anime,blend);
 assert.deepEqual(read(second).scene.anime,other);
 delete second.scene.anime;assert.deepEqual(direction(second.config,second.scene),blend);
 for(const bad of [{...blend,tone:'noise'},{...blend,genres:['daily','daily']},{...blend,tropes:['unknown']},{...blend,tone:['slice']},{...blend,story:'old'}]){
   assert.throws(()=>read({...s,config:{...s.config,anime:bad}}));
 }
});
test('A real school has two classes, different lunch spots and after-school clubs. Explicit plans take priority',()=>{
 const s=create(),key='guest0';
 assert.equal(hasSchool(s.config,'work'),true);
 const ids=areas(s).map(r=>r[0]);assert.equal(ids.length,14);assert.equal(new Set(ids).size,ids.length);
 assert.equal(s.room,'lecture');
 assert.deepEqual(present(s),['guest0','guest2']);
 for(const [time,room] of [[480,'main'],[510,'lecture'],[618,'corridor'],[660,'lab'],[735,'courtyard'],[820,'lecture'],[960,'studio'],[1034,'main'],[1440+660,'library']]){
    assert.equal(at(s,time)[1],room,'minute '+time);
 }
 assert.equal(at(s,515,'guest1')[1],'classB');assert.equal(at(s,735,'guest1')[1],'cafe');assert.equal(at(s,956,'guest1')[1],'music');
 assert.notEqual(at(s,1440*5+515)[2],'Morning homeroom');
 assert.ok(!book(s,key,{time:920,place:'park',room:'main',title:'Check the clues',channel:'text',from:'player'}).error);
 advance(s,410);
 assert.equal(at(s,920)[0],'park');assert.equal(at(s,920,'guest1')[1],'music');
 assert.equal(read(s).people[key].arrangements[0].place,'park');
 const other=create('modern','University studies as an adult');
 assert.equal(hasSchool(other.config,'work'),false);
 assert.equal(areas(other).some(r=>r[0]==='classB'),false);
 assert.equal(areas(other).find(r=>r[0]==='lecture')[1],'Lecture hall');
 const fantasy=create('fantasy','Magic academy student (18+)');
 assert.equal(hasSchool(fantasy.config,'work'),true);
 assert.equal(areas(fantasy).find(r=>r[0]==='lab')[1],'Spell lab');
});
test('A person hears a call from a connected classroom, never a thought or a whisper. Closed doors persist.',()=>{
 const s=create(),id='guest1';
 assert.equal(throughSchool('lecture','classB',false),'muffled');
 assert.equal(earshot(s,'lecture','classB',true),'clear');
 const old=s.people[id].memories.length;
 const next=play(s,{text:'*I call out* The orange notebooks are here! (I hid the secret note.)'},()=>.5,false).s;
 const memories=next.people[id].memories.slice(old).map(m=>m.text).join(' ');
 assert.match(memories,/orange notebooks/);assert.doesNotMatch(memories,/secret note/);
 assert.equal(present(s).includes(id),false);
 const quiet=play(s,{text:'*I whisper* My secret is in the blue notebook.'},()=>.5,false).s;
 assert.doesNotMatch(JSON.stringify(quiet.people[id].memories),/blue notebook/);
 assert.ok(changeDoor(s,'lecture','closed'));
 assert.ok(changeDoor(s,'classB','closed'));
 assert.equal(earshot(read(s),'lecture','classB',true),undefined);
 assert.equal(period(s.config.cast[id],730)[0],'cafe');
});
test('Completing a three-step event never completes the world. Only witnesses remember the outcome.',()=>{
 let s=create();
 const genre=structuredClone(s.config.anime);
 assert.ok(runEpisode(s,'transfer','start'));
 assert.equal(runEpisode(s,'transfer','start'),false);
 assert.ok(runEpisode(s,'transfer',1));
 assert.match(JSON.stringify(s.people.guest0.memories),/second note/i);
 assert.doesNotMatch(JSON.stringify(s.people.guest1.memories),/second note/i);
 s=read(s);
 const invalid=structuredClone(s);invalid.episodes.active[0].results[0]='fake';assert.throws(()=>read(invalid));
 assert.equal(runEpisode(s,'transfer',1),false);
 s.room='courtyard';assert.ok(runEpisode(s,'transfer',0));
 const goal=currentBeat(s.episodes.active[0]);
 s.room=goal.room;
 assert.ok(runEpisode(s,'transfer',0));
 assert.equal(s.episodes.active.length,0);assert.equal(s.episodes.done.transfer,1);
 assert.deepEqual(read(s).config.anime,genre);
 assert.ok(runEpisode(s,'odd','start'));
 const daily=dailyBeat(s);
 s.room=daily.room;assert.ok(runEpisode(s,'daily','daily'));assert.equal(dailyBeat(s),undefined);
 advance(s,1440);assert.ok(dailyBeat(s));assert.deepEqual(read(s).config.anime,genre);
});

test('Story influences reach both dialogue formats while private thoughts stay out of the conversation',()=>{
 const s=create();
 assert.doesNotMatch(s.log[0].text,/specialty|You could start at/);
 const room=areas(s).find(([k])=>k==='lecture');
 assert.ok(s.log[0].text.includes(room[2]));
 const r=play(s,{text:'How did practice go? (private037)',target:'guest0'},()=>.5,true);
 const req=r.requests.find(x=>x.id==='guest0');
 assert.ok(req);
 const ctx=JSON.parse(req.prompt[1].content);
 assert.equal(ctx.anime.tone,'Shōjo');assert.equal(ctx.mood,ctx.anime.tone);
 assert.deepEqual(ctx.anime.genres,['School life','Mystery','Sports']);
 assert.ok(ctx.anime.tropes.includes('Club life'));
 assert.match(ctx.event,/practice/);
 assert.doesNotMatch(JSON.stringify(ctx),/private037/);
 const local=localDialogue(ctx,'').body;
 assert.match(local.anime,/Shōjo.*Mystery.*Club life/);
 assert.match(local.event,/practice/);assert.doesNotMatch(JSON.stringify(local),/private037/);
});
