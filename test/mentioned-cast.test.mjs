import test from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,saved,say,text,context} from './decision-scene.mjs';
import {spokenNames} from '../dist/spoken-names.js';
import {createFromNames,recordNames} from '../dist/mentioned-cast.js';
import {hasNumber,knownToPlayer} from '../dist/connections.js';
import {kinOf} from '../dist/addressing.js';
import {newChat,postGroup} from '../dist/group-messages.js';
import {activate} from '../dist/settings.js';
import {play} from '../dist/engine.js';
import {dial,answerCall,endCall} from '../dist/phone.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {replaceLine} from '../dist/provider.js';
import {activity,present,advance} from '../dist/world.js';

function scene(options={}){
 const s=city({guests:[a,b],target:1000,seed:892,time:'11:05',...options});
 s.config.encounters='natural';return s;
}
const member=(s,name)=>Object.keys(s.people).find(id=>s.config.cast[id].name===name);
const answer=(r,t)=>replaceLine(r.s,r.requests[0],t,{backend:'openrouter'});
test('Speech mentions are local, conservative, Unicode-aware and bounded',()=>{
 const s=scene(),list=t=>spokenNames(s.config,a,t).map(x=>x.name);
 assert.deepEqual(list('My sister Aiko Tanaka called yesterday.'),['Aiko Tanaka']);
 assert.deepEqual(list('My friend, Léa, invited her. I met Yuki-san too.'),['Léa','Yuki']);
 assert.deepEqual(list('Have you seen Mia and Aya?'),['Mia','Aya']);
 assert.deepEqual(list('Sora and Mitsuki are coming.'),['Sora','Mitsuki']);
 assert.deepEqual(list('My friend mia told me. Remember Hiro?'),['Mia','Hiro']);
 assert.deepEqual(list('What about Aiko? I saw Moriyama-san.'),['Aiko','Moriyama']);
 assert.deepEqual(list('Have you seen Haruto Tanaka?'),['Haruto Tanaka']);
 assert.deepEqual(list('What happened to Elowen?'),['Elowen']);
 assert.deepEqual(list('I met a healer called Lyrix.'),['Lyrix']);
 for(const t of ['Anybody want dessert?', 'I saw Mount Fuji.', 'I called Emergency Services.', 'I heard about Star Wars.',
    'I miss Kyoto at night.', 'Do you know English?', 'I wish I had a brother named Ken.', 'I imagined my mother told me.']){
    assert.deepEqual(list(t),[],t);
 }
 assert.deepEqual(list('My friend さくら is on her way.'),['さくら']);
 assert.deepEqual(list('Do you know Kaede? How is Ren? Faye texted.'),[]);
 for(const t of ['Meet my aunt','Introduce my sister sometime','Friday at Tokyo Station.','Who is there?','I remember Tokyo.','I’m Nori.','Take me to the park.','Does anyone know where to buy rice?','Meet me at Central Park.','I heard about New York.','I talked to someone.','I remember '+s.config.locations.work+'.']){
    assert.deepEqual(list(t),[],t);
 }
 assert.equal(list('I know Aiko. I met Lea. How is Aya?').length,2);
});

test('Public player speech builds a lasting friend without leaking a thought or creating a new witness',()=>{
 const s=scene(),before=JSON.stringify(s);
 const result=say(s,'*I set down the phone.* My childhood friend Rika Ito called. (I miss Amaya.)');
 const t=result.s,id=member(t,'Rika Ito');
 assert.ok(id);assert.equal(t.people[id].relation,'friend');assert.equal(t.people[id].knownName,s.name);
 assert.equal(member(t,'Amaya'),undefined);assert.ok(t.config.cast[id].look);
 assert.ok(t.people[id].life.plans);assert.equal(hasNumber(t,id),false);
 assert.equal(t.people[a].castTies[id].kind,'aware');assert.equal(t.people[b].castTies[id].kind,'aware');
 assert.equal(t.people[id].castTies?.[b],undefined);
 assert.equal(t.people[id].visit,undefined);assert.ok(!t.scene.focus.includes(id));
 assert.deepEqual(result.requests[0].witnesses,[a,b]);
 assert.ok(!present(t).includes(id));assert.equal(JSON.stringify(s),before);
 answer(result,'“Can she make it to dinner?”');
 const copy=saved(t);
 assert.equal(member(copy,'Rika Ito'),id);
 const again=say(copy,'Have you seen Rika?').s;
 assert.equal(Object.keys(again.people).length,3);
 assert.equal(again.config.cast[id].worldKey,t.config.cast[id].worldKey);
 assert.equal(hasNumber(again,id),false);
});

test('Stated occupations and sibling ages take precedence over generated details',()=>{
 const s=scene();s.config.cast[a].age=29;
 const cases=[
    ['My older sister Aiko is a nurse.','Aiko','Nurse',age=>age>29],
    ['My younger brother Kyo works as a blacksmith.','Kyo','Blacksmith',age=>age<29],
    ['My twin brother Sota is a musician.','Sota','Musician',age=>age===29],
    ['My mother is a teacher.',null,'Teacher',age=>age>=47],
    ['I met a ranger named Arlen.','Arlen','Ranger',age=>age>=18],
    ['My friend Rika, a florist, gave us a bouquet.','Rika','Florist',age=>age>=18]
 ];
 for(const [prompt,name,role,ageTest] of cases){
    const [id]=recordNames(s,prompt,a,[a,b]);
    assert.ok(id,prompt);
    const card=s.config.cast[id];
    if(name)assert.equal(card.name,name);
    assert.equal(card.role,role);assert.ok(ageTest(card.age));
 }
 assert.equal(Object.keys(saved(s).people).length,cases.length+2);
});

test('The speaker’s sibling stays offstage. Regeneration removes the old connection and preserves edited people',()=>{
 const s=scene(),x=say(s,'Who called you?');
 const room=x.s,initial=Object.keys(room.people);
 answer(x,'“My sister Aiko called. My classmate Kenji invited us.”');
 const id=member(room,'Aiko'),k=member(room,'Kenji');
 assert.ok(id&&k);assert.equal(knownToPlayer(room.people[id]),false);
 assert.equal(hasNumber(room,id),false);
 assert.equal(kinOf(room,a,id),'sister');assert.equal(kinOf(room,id,a),'sister');
 assert.equal(room.people[a].castTies[k].kind,'classmates');
 assert.equal(room.people[b].castTies[id].kind,'aware');
 assert.equal(room.people[id].memories.some(m=>m.text.includes('Who called')),false);
 assert.deepEqual(present(room),[a,b]);assert.ok(!room.scene.focus.includes(id));
 const later=context(say(saved(room),'Is Aiko coming?'));
 assert.ok(later.castConnections.some(x=>x.name==='Aiko'&&x.toYou==='my sister'));
 activate(room.config);
 answer(x,'“It was my brother Masao.”');
 assert.equal(member(room,'Aiko'),undefined);assert.equal(member(room,'Kenji'),undefined);
 assert.equal(kinOf(room,a,member(room,'Masao')),'brother');saved(room);
 answer(x,'“I didn’t recognize the number.”');
 assert.deepEqual(Object.keys(saved(room).people),initial);
 assert.equal(room.people[a].castTies?.[id],undefined);assert.equal(room.people[a].life.contacts[id],undefined);
 answer(x,'“My colleague Hana was checking on me.”');
 room.config.cast[member(room,'Hana')].role='Artist';
 answer(x,'“Nobody you know.”');
 assert.equal(saved(room).config.cast[member(room,'Hana')].role,'Artist');
});

test('A named parent belongs to the correct family, and a whispered or private name stays out of the room',()=>{
 const s=scene();
 const t=say(s,'Kaede’s mom Yumi called earlier.',false).s,mom=member(t,'Yumi');
 assert.equal(kinOf(t,a,mom),'mother');assert.equal(kinOf(t,mom,a),'daughter');
 assert.equal(knownToPlayer(t.people[mom]),false);
 const dad=say(t,'My dad Hiro gave me this.',false).s;
 assert.equal(kinOf(dad,'player',member(dad,'Hiro')),'father');
 const x=text(dad,'Have you met my coworker Daichi?');
 answer(x,'My friend Eri mentioned him.');
 const privateRoom=saved(x.s);
 for(const name of ['Daichi','Eri']){
    const id=member(privateRoom,name);
    assert.ok(id);assert.ok(privateRoom.people[a].castTies[id].quiet);
    assert.equal(privateRoom.people[b].castTies?.[id],undefined);assert.equal(hasNumber(privateRoom,id),false);
 }
 const view=context(say(privateRoom,'What sounds good today?',true,b));
 assert.doesNotMatch(JSON.stringify(view),/Daichi|Eri\b/);
 const group=scene();
 newChat(group,'Trip',[a,b]);postGroup(group,'g1','Has anyone seen Ava?');
 assert.ok(member(group,'Ava'));saved(group);
 const reply=play(group,{lead:{id:a,groupId:'g1'}},()=>.9,true);
 answer(reply,'My neighbor Aya called.');
 assert.ok(member(saved(reply.s),'Aya'));
});

test('Generation respects legacy preferences, capacity, place and the life simulation',()=>{
 const s=scene();
 for(const mode of ['off','ask']){
    s.config.encounters=mode;
    assert.equal(createFromNames(s),false);
    assert.equal(Object.keys(say(s,'I met Yumi.').s.people).length,2);
 }
 s.createFromNames=true;s.place='work';delete s.room;
 const ids=recordNames(s,'My coworker Emi and Aiko were busy.','player',[a],false);
 assert.equal(ids.length,2);
 for(const id of ids)assert.notEqual(activity(id,s.time,s)[1],s.place);
 advance(s,120,false);saved(s);
 const large=scene({count:63});
 const added=recordNames(large,'My friends are waiting. I met Eri and Hiro.','player',[a],false);
 assert.equal(added.length,1);assert.equal(Object.keys(saved(large).people).length,64);
 assert.deepEqual(recordNames(large,'I met Livia.','player',[a]),[]);
});

test('An asserted family role creates one missing person and a name clarification keeps that identity',()=>{
 const s=scene();
 for(const q of ['Do you have a sister?','What if my brother asked?','I wish my mother called.','Did my mom call?','Imagine I have a sister.', 'I wish I had a brother.', 'We could ask my sister.']){
    assert.deepEqual(spokenNames(s.config,a,q),[]);
 }
 const first=scene();
 assert.equal(recordNames(first,'I have an older sister.',a,[a,b]).length,1);
 assert.deepEqual(recordNames(first,'I spoke to my sister earlier.',a,[a,b]),[]);
 assert.deepEqual(recordNames(first,'I met my sister after work.',a,[a,b]),[]);
 recordNames(first,'My sister Yumi lives in Tokyo.',a,[a,b]);
 assert.equal(kinOf(first,a,member(first,'Yumi')),'sister');
 const dad=recordNames(first,'I spoke to my dad.',a,[a,b]);
 assert.equal(kinOf(first,a,dad[0]),'father');
 assert.deepEqual(Object.keys(saved(first).people),[a,b,'guest2','guest3']);
 const together=say(s,'Who called?');
 answer(together,'“My mom called. Her name is Yui.”');
 const related=saved(together.s);
 assert.deepEqual(Object.keys(related.people),[a,b,'guest2']);
 assert.equal(related.config.cast.guest2.name,'Yui');assert.equal(kinOf(related,a,'guest2'),'mother');
 activate(s.config);
 const x=say(s,'Who did you speak to?');
 answer(x,'“My mom just called.”');
 const initial=saved(x.s),id='guest2',generated=initial.config.cast[id].name;
 const key=initial.config.cast[id].worldKey;
 assert.ok(generated);assert.equal(kinOf(initial,a,id),'mother');
 const y=say(initial,'What’s her name?');
 answer(y,'“Her name is Yui Saito.”');
 assert.equal(y.s.config.cast[id].name,'Yui Saito');assert.equal(y.s.config.cast[id].worldKey,key);
 assert.equal(initial.config.cast[id].name,generated);
 assert.equal(Object.keys(saved(y.s).people).length,3);
 answer(y,'“I prefer not to say.”');
 assert.equal(saved(y.s).config.cast[id].name,generated);
 const z=say(y.s,'Try to get some sleep.');
 answer(z,'“My mother called again.”');
 assert.deepEqual(Object.keys(saved(z.s).people),[a,b,id]);
});

test('Calls use only transmitted words, and whispering never creates ties for the rest of the room',()=>{
 const s=scene();
 const x=say(s,'*I whisper* My friend Saki might drop in. (I met Niko.)');
 const id=member(x.s,'Saki');
 assert.ok(id);assert.equal(member(x.s,'Niko'),undefined);
 assert.equal(x.s.people[a].castTies[id].quiet,true);assert.equal(x.s.people[b].castTies?.[id],undefined);
 const call=scene();
 assert.ok(dial(call,a,true));
 const talk=play(call,{text:'*I remember Maya.* My colleague Yuna called. (I met Kaito.)'},()=>.9,true);
 answer(talk,'My friend Lily met her.');
 const done=saved(talk.s);
 for(const who of ['Yuna','Lily']){
    const person=member(done,who);
    assert.ok(person);assert.equal(done.people[person].mentioned.channel,'call');
    assert.equal(done.people[b].castTies?.[person],undefined);assert.equal(hasNumber(done,person),false);
 }
 assert.equal(member(done,'Maya'),undefined);assert.equal(member(done,'Kaito'),undefined);
});

test('Scene openings wait for an answered call and attach family to the speaker, never the narrator',()=>{
 const begin=mode=>{
    const {config:cfg}=scene();
    const contactLine='My brother Hideki missed his train.';
    cfg.cast[a].sample=contactLine;
    return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',place:'home',time:'10:30',guests:[a,b],
       opening:'I met Izumi at the station.',contactMode:mode,contactId:a,contactLine},null,!!mode);
 };
 const declined=begin('call');assert.equal(member(declined,'Hideki'),undefined);
 assert.ok(endCall(declined,true));assert.equal(member(saved(declined),'Hideki'),undefined);
 for(const mode of ['call','text',null]){
    const s=begin(mode);
    if(mode==='call')assert.ok(answerCall(s));
    const t=saved(s),id=member(t,'Hideki');
    assert.ok(id);assert.equal(kinOf(t,a,id),'brother');assert.equal(member(t,'Izumi'),undefined);
    assert.equal(t.people[id].mentioned.channel,mode||'room');
    assert.equal(t.people[b].castTies?.[id]?.kind,mode?undefined:'aware');
    assert.ok(!present(t).includes(id));assert.equal(hasNumber(t,id),false);
    const continuation=buildScene(t.config,{...sceneDefaults(t.config,true),guests:[b]},t,true);
    assert.equal(member(saved(continuation),'Hideki'),id);
    assert.ok(!present(continuation).includes(id));
    const invited=buildScene(t.config,{...sceneDefaults(t.config,true),place:'home',guests:[id]},t,true);
    assert.equal(invited.time,t.time);assert.ok(present(saved(invited)).includes(id));
 }
});

test('A new name in a movement alone, a thought or an action beat does not create a card',()=>{
 const s=scene();
 for(const msg of ['(I met Rei.)','*I remember Hina.*']){
    assert.deepEqual(Object.keys(play(s,{text:msg},()=>.9,true).s.people),[a,b]);
 }
 const x=say(s,'You look distracted.');
 replaceLine(x.s,x.requests[0],'My brother Hiro called. “I’m listening.”',{backend:'openrouter'},[
    {kind:'action',text:'My brother Hiro called.'},{kind:'speech',text:'I’m listening.'}
 ]);
 assert.deepEqual(Object.keys(saved(x.s).people),[a,b]);
});
