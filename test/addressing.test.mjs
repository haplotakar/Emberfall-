import {test} from 'node:test';
import assert from 'node:assert/strict';
import {a,b,saved,say,text,context} from './decision-scene.mjs';
import {relatives,familyScene,relative,mom,dad,sis,bro} from './address-scene.mjs';
import {familyCards} from '../dist/family.js';
import {setGender} from '../dist/names.js';
import {activity,advance,present,moveRoom,partWays} from '../dist/world.js';
import {actorRoom} from '../dist/rooms.js';
import {book,cancelPlan,meetingNow} from '../dist/plans.js';
import {restoreHosts,visitRoute} from '../dist/visits.js';
import {targetOf} from '../dist/dialogue.js';
import {activate} from '../dist/settings.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {newChat,postGroup} from '../dist/group-messages.js';
import {checkCallNames,keepLinks,sceneCards,applyConnection} from '../dist/cast-links.js';
import {bundleDefaults,prepareCast} from '../dist/world-cast.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {writeCharacter} from '../dist/card-file.js';
import {replaceLine} from '../dist/provider.js';
import {perform} from '../dist/performance.js';
import {play} from '../dist/engine.js';
import {thread,dial} from '../dist/phone.js';
import {labelFor,hasNumber} from '../dist/connections.js';
import {addressFor,addressHints,withCallName,preference,useAddressNames} from '../dist/addressing.js';
import {actionCall,contactId,recordAgreement} from '../dist/visit-calls.js';
import {snapshot} from '../dist/snapshot.js';
const change=(s,from,to,direct,about='',privateOnly=false)=>{
 const card=withCallName(s,from,to,{direct,about,private:privateOnly});
 if(from==='player')s.config.player=card;else s.config.cast[from]=card;
 activate(s.config);return s;
};
const reply=(turn,line)=>{
 const r=turn.requests[0],s=turn.s;
 const p=perform(line,s,r.id,r.channel);
 replaceLine(s,r,p.text,{backend:'openrouter'},p.beats);
 return r.row;
};
function speech(s,words,id=a,extra={}){
 const row={text:'“'+words+'”'};
 useAddressNames(s,{id,witnesses:[id],...extra},row);
 return row.text.slice(1,-1);
}

test('Existing authored links immediately supply direct titles and references, without a name migration',()=>{
 const s=saved(relatives());
 for(const [id,call,mention] of [[mom,'Mom','my mom'],[dad,'Dad','my dad'],[sis,'Sis','my sister'],[bro,'Bro','my brother']]){
   const name=s.config.cast[id].name;
   const form=addressFor(s,a,id);
   assert.equal(form.direct,call);assert.equal(form.about,mention);
   assert.equal(speech(s,name+', can you help?'),call+', can you help?');
   assert.equal(speech(s,'I asked '+name.split(' ')[0]+'.'),'I asked '+mention+'.');
   assert.equal(speech(s,'Hello, '+name+'!'),'Hello, '+call+'!');
 }
 assert.equal(speech(s,'Thanks, Shin. I appreciate it.'),'Thanks, Dad. I appreciate it.');
 assert.equal(speech(s,'Reiko’s on her way.'),'My mom’s on her way.');
 assert.equal(speech(s,'My mother’s name is Reiko Kuroda.'),'My mother’s name is Reiko Kuroda.');
 assert.equal(speech(s,'Meet Reiko Kuroda, my mom.'),'Meet Reiko Kuroda, my mom.');
 assert.equal(speech(s,'My mom, Reiko, is coming too.'),'My mom, Reiko, is coming too.');
 assert.equal(speech(s,'Reiko is my mother.'),'Reiko is my mother.');
 assert.equal(speech(s,'Reiko, can you help?',b),'Reiko, can you help?');
 assert.equal(s.people[a].castTies[mom].label,'my mother');
 assert.equal(addressFor(s,mom,a).direct,'Kaede');
});

test('Manual parent and sibling links use the correct direction and sex, and a surname alone is never kinship',()=>{
 const s=familyScene();
 s.config.cast[b].name='Faye Kuroda';setGender(s.config.cast[b],'Female');
 const cards=familyCards(s.config);
 const edge={from:cards[1].worldKey,to:cards[0].worldKey,shared:'',knows:'',knownBy:'',quiet:false};
 assert.ok(!addressFor(s,a,b).special);
 const family=applyConnection(s,{...edge,kind:'parent'});
 assert.equal(addressFor(family,a,b).direct,'Mom');
 assert.equal(addressFor(family,b,a).direct,'Kaede');
 assert.equal(contactId(family,'your mom',a),b);
 const pair=applyConnection(s,{...edge,kind:'siblings'});
 assert.equal(addressFor(pair,a,b).direct,'Sis');
 assert.equal(addressFor(pair,b,a).direct,'Sis');
 setGender(pair.config.cast[b],'Male');
 assert.equal(addressFor(pair,a,b).direct,'Bro');assert.equal(addressFor(pair,b,a).direct,'Sis');
});

test('A listener’s family gets “your” only when the speaker has that connection, including room exchanges',()=>{
 for(const [role,term] of [['mother','mom'],['father','dad'],['sister','sister'],['brother','brother']]){
   const s=familyScene(),key=familyCards(s.config)[0].worldKey;
   const x=relative(s,role,'Haruka Ito','player',[{key,kind:'neighbors'}]);
   const turn=text(x,'Have you heard from Haruka today?');
   assert.equal(context(turn).formsOfAddress[0].referToAs,'your '+term);
   assert.equal(reply(turn,'Haruka called two hours ago.').text,'Your '+term+' called two hours ago.');
   assert.equal(thread(turn.s,a).at(-1).text,'Your '+term+' called two hours ago.');
   assert.ok(!addressHints(x,{id:b,witnesses:[b]}));
 }
 const base=familyScene(),key=familyCards(base.config)[1].worldKey;
 const s=relative(base,'mother','Reiko Kuroda',a,[{key,kind:'coworkers'}]);
 const audience={witnesses:[a,b],circle:{lines:[{who:a}]}};
 assert.equal(speech(s,'I just saw Reiko in town.',b,audience),'I just saw your mom in town.');
 assert.equal(speech(s,'I just saw Reiko in town.',b),'I just saw Reiko in town.');
});

test('The player can be the parent, sibling, or child. References and the contact used by “call my mom” stay distinct',()=>{
 for(const [role,gender,address] of [['son','Female','Mom'],['daughter','Male','Dad'],['sister','Male','Bro'],['brother','Female','Sis']]){
   const s=relative(familyScene({age:44,gender}),role,'Haruka Ito','player');
   assert.equal(speech(s,'Thanks, Ren!',mom),'Thanks, '+address+'!');
 }
 const s=relative(relative(familyScene(),'mother','Kyoko Ito','player'),'mother','Reiko Kuroda');
 assert.equal(contactId(s,'call my mom',a),mom);
 assert.equal(contactId(s,'call your mom',a),dad);
 assert.equal(contactId(s,'I called my mom',a,true),dad);
 assert.equal(contactId(s,'I called your mom',a,true),mom);
 assert.equal(hasNumber(s,mom),false);assert.equal(actionCall(s,['I call Mom']),undefined);
});

test('A call to Mom carries a real invitation, edits only speech, and the arrival remains a family introduction',()=>{
 const s=change(relatives(),a,mom,'Mama','my mother');
 const turn=say(s,'Can you call your mom and invite her over?');
 const body=context(turn);
 assert.deepEqual(body.formsOfAddress[0],{person:'Reiko Kuroda',addressAs:'Mama',referToAs:'my mother'});
 assert.equal(body.invitationRequest.guest,'Reiko Kuroda');
 const local=localDialogue(body,'').body;
 assert.equal(local.formsOfAddress[0].addressAs,'Mama');
 assert.equal(local.invitationRequest.via,'call');
 const row=reply(turn,'*Kaede calls Reiko.* “Reiko, can you come over?” *She hangs up.* “Reiko’s on her way.”');
 assert.equal(row.beats[0].text,'Kaede calls Reiko.');
 assert.equal(row.beats[1].text,'Mama, can you come over?');
 assert.equal(row.beats[3].text,'My mother’s on her way.');
 assert.match(row.text,/Mama, can you come over/);
 let copy=saved(turn.s);const q=copy.people[mom].arrangements.at(-1);
 advance(copy,q.arrival-copy.time);
 assert.equal(labelFor(copy,mom),'Kaede’s mom');
 assert.ok(copy.log.some(e=>e.text==='Kaede’s mom arrives.'));
 assert.equal(copy.config.cast[mom].name,'Reiko Kuroda');
 assert.equal(q.status,'kept');assert.ok(present(copy).includes(mom));
 assert.equal(hasNumber(copy,mom),false);
 assert.match(JSON.stringify(copy.people[a].memories),/Mama, can you come over/);
});

test('An independent call, private text or offline action can reach Mom, Dad, Sis and Bro without the player knowing their numbers',()=>{
 const s=relatives();
 for(const [id,who] of [[mom,'mom'],[dad,'dad'],[sis,'sis'],[bro,'bro']]){
    const action=say(s,'I’m glad you’re here.');
    reply(action,'*Kaede phones her '+who+' and invites them over.*');
    assert.equal(action.s.people[id].arrangements?.[0].invitedBy,a,who);
    const byText=text(s,'Could you text your '+who+' to come over?',false);
    assert.equal(byText.s.people[id].arrangements?.[0].channel,'text',who);
    assert.equal(hasNumber(byText.s,id),false);
    assert.match(byText.requests[0].row.text,/My (?:mom|dad|sister|brother) said yes/);
 }
});

test('Two children may have different names for the same parent. A private nickname stays out of the public room and group chat',()=>{
 const base=familyScene(),key=familyCards(base.config)[1].worldKey;
 base.config.cast[b].age=20;
 let s=relative(base,'mother','Yumi Ito',a,[{key,kind:'kin:mother'}]);
 change(s,a,mom,'Mama Bird','my mum',true);
 change(s,b,mom,'Ma','my mother');
 s=saved(s);
 assert.equal(speech(s,'Love you, Yumi!',a),'Love you, Mama Bird!');
 assert.equal(speech(s,'Love you, Yumi!',b),'Love you, Ma!');
 assert.equal(speech(s,'Love you, Yumi!',a,{witnesses:[a,b]}),'Love you, Mom!');
 assert.equal(speech(s,'Hey, Mama Bird!',a,{witnesses:[a,b]}),'Hey, Mom!');
 assert.equal(speech(s,'I asked my mum.',a,{witnesses:[a,b]}),'I asked my mom.');
 assert.doesNotMatch(JSON.stringify(addressHints(s,{id:a,witnesses:[a,b]})),/Mama Bird|my mum/);
 assert.equal(speech(s,'Yumi, are you coming?',a,{channel:'call'}),'Mama Bird, are you coming?');
 const group=newChat(s,'Family dinner',[a,b]);
 postGroup(s,group.id,'What should we cook?');
 const chat=play(s,{lead:{groupId:group.id,id:a}},()=>.9,true);
 assert.doesNotMatch(JSON.stringify(chat.requests[0].prompt),/Mama Bird|Yumi Ito|my mum/);
});

test('A per-speaker nickname changes the reply, phone message and its memory together, including a regenerated line',()=>{
 const s=change(familyScene(),a,'player','Captain','the captain');
 const txt=text(s,'What time will you be here?');
 let row=reply(txt,'Ren, give me a second.');
 assert.equal(row.text,'Captain, give me a second.');
 assert.equal(thread(txt.s,a).at(-1).text,row.text);
 assert.ok(txt.s.people[a].memories.some(x=>x.text.includes('Captain, give me a second.')));
 row=reply(txt,'Thanks, Ren!');
 assert.equal(row.text,'Thanks, Captain!');
 assert.equal(thread(txt.s,a).at(-1).text,row.text);
 assert.ok(!txt.s.people[a].memories.some(x=>x.text.includes('give me a second.')));
 const call=saved(s);
 dial(call,a,true);
 const spoken=play(call,{text:'Can you hear me?'},()=>.9,true);
 assert.equal(reply(spoken,'Yes, Ren.').text,'“Yes, Captain.”');
 assert.equal(preference(s,b,'player'),undefined);
 assert.equal(s.config.player.name,'Ren');
 assert.equal(s.people[a].knownName,'Ren');
 assert.ok(!writeCharacter(s.config.cast[a]).includes('Captain'));
});

test('Player nicknames address the right person, never change typed words, and cannot dial someone without a number',()=>{
 const s=familyScene({guests:[a,b]});
 change(s,'player',b,'Bluebell');
 assert.equal(targetOf(s,'Bluebell, are you ready?',null),b);
 const result=play(s,{text:'Bluebell, can we talk?'},()=>.91,true);
 assert.equal(result.requests[0].id,b);assert.equal(context(result).event,'Bluebell, can we talk?');
 assert.equal(actionCall(s,['I call Bluebell'])?.guest,b);
 const no=familyScene({numbers:false});
 change(no,'player',b,'Bluebell');assert.equal(actionCall(no,['I call Bluebell']),undefined);
});

test('Choices follow world identities across reordered default casts and name changes. A reset affects just that pair',()=>{
 let s=relatives();
 change(s,a,sis,'Mi-chan');change(s,a,mom,'Mama');
 const cards=sceneCards(s);
 const bundle=saved(bundleDefaults(s,cards));
 const defaults=[...bundle.defaultCast].reverse();const cfg=prepareCast(bundle.config,defaults,true).config;
 const next=buildScene(cfg,{...sceneDefaults(cfg),time:'10:11',kind:'daily',title:'New day',place:'home',guests:[]},null,true);
 const find=name=>Object.keys(next.people).find(id=>next.config.cast[id].name.startsWith(name));
 const kaede=find('Kaede'),sister=find('Mio'),parent=find('Reiko');
 assert.notEqual(kaede,a);assert.equal(preference(next,kaede,sister).direct,'Mi-chan');
 next.config.cast[sister].name='Mika';assert.equal(preference(next,kaede,sister).direct,'Mi-chan');
 change(next,kaede,sister,'','');
 assert.equal(addressFor(next,kaede,sister).direct,'Sis');assert.equal(addressFor(next,kaede,parent).direct,'Mama');
 assert.equal(preference(s,a,sis).direct,'Mi-chan');
 const reduced=keepLinks(cards.filter(c=>c.name!=='Mio Kuroda'));
 assert.equal(reduced.find(c=>c.name.startsWith('Kaede')).callNames.length,1);
});

test('Malformed, duplicated or self-referencing names cannot enter a save or a model prompt',()=>{
 const s=change(familyScene(),a,b,'Bird');
 const valid=s.config.cast[a].callNames[0],self=familyCards(s.config)[0].worldKey;
 for(const wrong of [{to:self},{to:''},{private:'public'},{direct:'a'.repeat(45)},{direct:'<script>'},{about:'line\nbreak'},{direct:'sk-or-test'}]){
    const card={...s.config.cast[a],callNames:[{...valid,...wrong}]};
    assert.throws(()=>checkCallNames(card,self));
    const copy=snapshot(s,{...s.config,cast:{...s.config.cast,[a]:card}});
    assert.throws(()=>saved(copy),/Invalid save/);
 }
 assert.throws(()=>checkCallNames({...s.config.cast[a],callNames:[valid,valid]},self));
 assert.equal(saved(s).config.cast[a].callNames[0].direct,'Bird');
});

test('An explicit lunch time negotiated by Kaede takes priority over a request for a visit now',()=>{
 const s=relative(familyScene(),'mother','Reiko Kuroda');
 const turn=say(s,'Kaede, can you call your mom and invite her over?');
 reply(turn,'*Kaede dials her mother’s number.* “Hey Mom, why don’t you come over for lunch today?” *She listens.* “Yeah, around 1 PM works. See you then!” *She hangs up.* “All set! Mom’s coming over.”');
 const x=saved(turn.s),trip=x.people[mom].arrangements[0];
 assert.equal(trip.time,780);assert.equal(trip.arrival,780);assert.ok(trip.depart>x.time);
 assert.match(meetingNow(x,a).agreed,/your mom.*1:00 PM/);
 assert.ok(!x.people[a].arrangements?.length);
 advance(x,trip.depart-x.time-1);
 assert.ok(present(x).includes(a));
 assert.ok(!present(x).includes(mom));
 advance(x,trip.arrival-x.time-1);assert.ok(!present(x).includes(mom));
 advance(x,1);assert.equal(trip.metAt,780);
 assert.equal(trip.invitedBy,a);
 assert.ok(x.log.some(m=>m.text==='Kaede’s mom arrives.'));
 assert.ok(present(x).includes(mom));
 assert.ok(present(x).includes(a));
 assert.ok(!x.log.some(m=>m.text==='Kaede Kuroda leaves.'));
 assert.match(meetingNow(x,a).fact,/with your mom/);
 assert.ok(x.people[a].important.some(m=>m.text.includes('came to')&&m.text.includes('1:00 PM')));
 assert.ok(!meetingNow(x,b));
 advance(x,trip.until-x.time);
 assert.ok(!meetingNow(x,a));
});
test('An exact time requested through a friend survives the call. A later counteroffer or conflict cannot make the guest leave early',()=>{
 const s=relative(familyScene(),'mother','Reiko Kuroda');
 const invite='Kaede, could you invite your mom over at 3 PM?';
 const turn=say(s,invite);
 assert.match(context(turn).invitationRequest.when,/3:00 PM/);
 reply(turn,'*She calls her mom and invites her over.* “She said yes.”');
 const original=turn.s.people[mom].arrangements[0];
 assert.equal(original.time,900);assert.ok(original.depart>turn.s.time);
 const second=say(turn.s,'Please call your mom and invite her over at 3:15 PM.');
 const conflict=reply(second,'Mom said yes.');
 assert.equal(conflict.planChange.kind,'conflict');
 assert.deepEqual(second.s.people[mom].arrangements,[original]);
 const changed=say(s,invite);
 reply(changed,'*Kaede calls her mom.* “She said yes, but she’ll be here at 4 PM.”');
 assert.equal(changed.s.people[mom].arrangements[0].time,960);
});

test('A chosen title is respected when a model uses a common family term, without guessing which of two siblings is meant',()=>{
 let s=relatives();
 change(s,a,mom,'Mama','my mother');
 change(s,a,sis,'Big Sis','my big sister');
 change(s,a,bro,'Brother','my little brother');
 for(const [words,expected] of [
  ['Hey Mom, it’s me.','Hey Mama, it’s me.'],
  ['Hello, Mother!','Hello, Mama!'],
  ['I asked my mom.','I asked my mother.'],
  ['My mom’s on her way.','My mother’s on her way.'],
  ['Is your mom here?','Is your mom here?'],
  ['What does Mom think?','What does Mom think?'],
  ['Thanks, Sis!','Thanks, Big Sis!'],
  ['Hi, Big Sis!','Hi, Big Sis!'],
  ['Hey Bro, can you help?','Hey Brother, can you help?'],
  ['Your brother wants to talk to my brother.','Your brother wants to talk to my little brother.']
 ])assert.equal(speech(s,words),expected,words);
 s=relative(s,'sister','Nana Kuroda');
 assert.equal(speech(s,'Thanks, Sis!'),'Thanks, Sis!');
 assert.equal(speech(s,'Thanks, Mio!'),'Thanks, Big Sis!');
});

const familyLunch=()=>relative(familyScene(),'mother','Reiko Kuroda');
const arrange=(s,time=780,room='main')=>recordAgreement(s,a,mom,{place:'home',room,time}).a;
test('The room is fixed for both attendees. Walking away alone does not move the host or cancel lunch',()=>{
 const s=familyLunch();
 assert.ok(moveRoom(s,{title:'Sun room'},a));
 const spot=s.room,v=arrange(s,780,spot);
 assert.ok(v.host);
 assert.ok(moveRoom(s,{room:'main'}));
 advance(s,780-s.time);
 for(const id of [a,mom]){
   assert.ok(!present(s).includes(id));
   assert.equal(activity(id,s.time,s)[1],'home');
   assert.equal(actorRoom(s,id,s.time,'home'),spot);
 }
 assert.ok(moveRoom(s,{room:spot}));
 assert.equal(v.metAt,s.time);
 assert.ok([a,mom].every(id=>present(s).includes(id)));
});
test('A goodbye, changing rooms together or a cancelled agreement frees the host across saves',()=>{
 for(const op of ['bye','move','cancel']){
   const s=familyLunch(),v=arrange(s);
   assert.equal(meetingNow(s,a).status,'hosting');
   if(op==='bye')partWays(s,a);
   if(op==='move')assert.ok(moveRoom(s,{title:'Studio'},a));
   if(op==='cancel')cancelPlan(s.people[mom],v,s.time);
   const x=saved(s);
   restoreHosts(x);
   assert.equal(meetingNow(x,a),undefined,op);
   advance(x,780-x.time);
   assert.notEqual(activity(a,x.time,x)[1],'home',op);
   assert.equal(activity(mom,x.time,x)[1]==='home',op!=='cancel',op);
 }
});
test('A remote call, a different room or a conflicting plan does not teleport or rebook the caller',()=>{
 for(const op of ['away','room','busy']){
   const s=op==='away'?relative(familyScene({guests:[]}),'mother','Reiko Kuroda'):familyLunch();
   if(op==='room')assert.ok(moveRoom(s,{title:'Sun room'}));
   if(op==='busy')assert.equal(book(s,a,{title:'Study',time:770,place:'park'}).kind,'confirmed');
   const v=arrange(s,780,s.room||'main');
   assert.equal(v.host,false,op);
   const x=saved(s);restoreHosts(x);advance(x,780-x.time);
   assert.ok(!present(x).includes(a),op);
   assert.ok(present(x).includes(mom),op);
   if(op==='busy')assert.equal(activity(a,x.time,x)[1],'park');
 }
});
test('The host can work before a later invitation, travels back and cannot make overlapping plans',()=>{
 const s=familyLunch(),v=arrange(s,2220);
 const {depart,arrival}=v.host;
 assert.ok(depart>1440&&arrival===2220&&depart<arrival);
 assert.ok(visitRoute(s,a,{time:2219,place:'park'}).error);
 assert.ok(book(s,a,{time:2222,place:'work'}).error);
 advance(s,780-s.time);assert.ok(!present(s).includes(a));
 advance(s,depart-s.time);assert.equal(activity(a,s.time,s)[1],null);
 const x=saved(s);
 advance(x,arrival-x.time);
 assert.ok([a,mom].every(id=>present(x).includes(id)));
});
test('An edit releases a host without carrying over the previous time. Untrusted host times are rejected',()=>{
 const s=familyLunch(),v=arrange(s);
 for(const host of [true,{},'yes',{depart:1,arrival:780},{depart:770,arrival:769},{depart:770,arrival:860}]){
   const x=snapshot(s);
   x.people[mom].arrangements[0].host=host;
   assert.throws(()=>saved(x));
 }
 assert.equal(book(s,mom,{time:900,place:'park'},s.time,v).kind,'rescheduled');
 assert.equal(meetingNow(s,a),undefined);
 assert.equal(saved(s).people[mom].arrangements[0].host,false);
});
