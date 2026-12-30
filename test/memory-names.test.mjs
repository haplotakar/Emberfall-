import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,say,text,saved,context} from './decision-scene.mjs';
import {memory,playerMemory,exchangeMemory} from '../dist/world.js';
import {playerLine,asRemembered,memoryText,playerName} from '../dist/memory-names.js';
import {renameVoice,togglePin,dialoguePins,remembered} from '../dist/memory.js';
import {recentDialogue} from '../dist/conversation.js';
import {dial,phoneRecall} from '../dist/phone.js';
import {heardWords,memoryContext,localIndex} from '../dist/recall.js';
import {localDialogue} from '../dist/local-dialogue.js';

const world=(extra={})=>city({target:1000,seed:46,guests:[a],...extra});
const rename=(s,name)=>{renameVoice(s,'player',s.config.player.name,name);s.name=s.config.player.name=name;};
const asPlayer=(s,m)=>memoryText(m,playerName(s));
const speaker=(s,id)=>({label:s.config.cast[id].name,id});
test('Current card name for old speech, actions, phone calls and texts. No changes inside the remembered words',()=>{
 const s=world(),name="Yū Aoki-$& O'Neil";rename(s,name);
 for(const verb of ['said','acted','texted','said over the phone']){
   const words='The Traveler said: “Traveler, come here.”';
   const m=memory(s,a,'Traveler '+verb+': '+words);
   assert.equal(asPlayer(s,m),name+' '+verb+': '+words);
   assert.equal(asRemembered(s.people[a],m),asPlayer(s,m));
   assert.deepEqual(playerLine(m),{verb,words});
   assert.equal(m.text,'Traveler '+verb+': '+words);
 }
 for(const text of ['Kaede: Traveler said: hello','A traveler was here.','Shown privately: Traveler texted: hello','Traveler’s cloak','Traveler: Hello.']){
    assert.equal(asPlayer(s,{text}),text);
 }
 assert.equal(asPlayer(s,{text:'Traveler texted: Can we talk?',speaker:b}),'Traveler texted: Can we talk?');
 assert.equal(asPlayer(s,{text:'Met the traveler at The Traveler Café.'}),'Met '+name+' at The Traveler Café.');
 assert.equal(asPlayer(s,{text:'I went to The Traveler with the traveler. Walking.'}),'I went to The Traveler with '+name+'. Walking.');
 assert.equal(asPlayer(s,{text:'The traveler bought me Traveler’s boots.'}),name+' bought me Traveler’s boots.');
 assert.equal(asPlayer(s,{text:'You saw the traveler use magic.'}),'You saw '+name+' use magic.');
 assert.equal(asPlayer(s,{text:'Traveler attempted to find a traveler.'}),name+' attempted to find a traveler.');
});
test('New named bylines survive a save, rename, pin and archive. Built-in recall still recognizes the player',()=>{
 let s=world();rename(s,'Ren Aoki');
 const t=say(s,'I marked the blue gate. (myquiet335)',false);
 s=saved(t.s);
 const item=s.people[a].memories.find(m=>m.text.startsWith('Ren Aoki said: I marked'));
 assert.ok(item);assert.doesNotMatch(item.text,/myquiet335/);
 togglePin(s.people[a],item,s.config.cast[a]);
 for(let i=0;i<115;i++)memory(s,a,'I folded the paper '+i);
 rename(s,'Kai Mori');s=saved(s);
 const p=s.people[a],cards=remembered(p).filter(x=>x.m.text.includes('marked the blue gate'));
 assert.equal(cards.length,1);assert.equal(cards[0].archived,true);assert.equal(cards[0].pinned,true);
 assert.equal(asPlayer(s,cards[0].m),'Kai Mori said: I marked the blue gate.');
 assert.deepEqual(dialoguePins(p),['Kai Mori said: I marked the blue gate.']);
 assert.equal(heardWords(p,['said'])[0].text,'I marked the blue gate.');
 const reply=say(s,'What did I say about the gate?',false);
 assert.match(reply.requests[0].row.text,/I marked the blue gate/);
 assert.equal(togglePin(p,cards[0].m,s.config.cast[a]),false);
});
test('A witness sees just the alias they know. Neither dialogue nor a pinned or searched memory discloses the player card',()=>{
 const s=world({relation:'stranger',guests:[a,b]});rename(s,'Private421');
 const p=s.people[a];delete p.knownName;s.people[b].knownName='River';
 const m=playerMemory(s,a,'said','A map of the library.');
 togglePin(p,m,s.config.cast[a]);
 for(const id of [a,b])exchangeMemory(s,id,'I left the envelope.',{id:b,witnesses:[a,b]},'said');
 const stranger=p.memories.at(-1),friend=s.people[b].memories.at(-1);
 assert.equal(stranger.text,'The other person said: I left the envelope.');
 assert.equal(friend.text,'River said: I left the envelope.');
 assert.equal(asPlayer(s,stranger),'Private421 said: I left the envelope.');
 for(const label of [undefined,'Sparrow']){
   p.knownName=label;
   const words=label||'The other person';
   assert.equal(asRemembered(p,stranger),words+' said: I left the envelope.');
   assert.deepEqual(dialoguePins(p),[words+' said: A map of the library.']);
   const body={event:'Where is the envelope?',pinnedMemories:dialoguePins(p)};
   const data=memoryContext(s,{id:a,row:{text:''}},body,true);
   assert.equal(data.body.olderMemories[0].text,words+' said: I left the envelope.');
   assert.doesNotMatch(JSON.stringify(data)+localIndex(data.remaining),/Private421|Traveler said:/);
   const single=context(say(s,'Where did we meet?'));
   assert.doesNotMatch(JSON.stringify(single.pinnedMemories)+JSON.stringify(single.recentMemories)+JSON.stringify(localDialogue(single,'').body),/Private421|Traveler said:/);
 }
});
test('A name change preserves chat roles and private channel recall across old and new entries',()=>{
 const s=world();rename(s,'Mina: Ren');
 const p=s.people[a];
 const q={id:a,quiet:true,witnesses:[a],channel:'text'};
 exchangeMemory(s,a,'Traveler texted: Meet me in the garden.',q,'texted');
 exchangeMemory(s,a,'Kaede texted: Yes.',q);
 memory(s,a,'Traveler said over the phone: I am at the gate.','private',null);
 playerMemory(s,a,'acted','I wave.');
 const history=recentDialogue(p,speaker(s,a),'call',true,{oneToOne:true,now:s.time});
 assert.deepEqual(history.slice(-3).map(x=>[x.role,x.channel,x.content]),[
   ['user','text','Traveler texted: Meet me in the garden.'],['assistant','text','Yes.'],['user','call','I am at the gate.']
 ]);
 assert.match(phoneRecall(s,a,'What did I text you?'),/Meet me in the garden/);
 assert.match(phoneRecall(s,a,'What did I say on the phone?'),/I am at the gate/);
 assert.match(phoneRecall(s,a,'What did you text me?'),/Yes/);
 rename(s,'Nora');
 assert.equal(asPlayer(s,p.memories.at(-1)),'Nora acted: I wave.');
 assert.equal(phoneRecall(s,b,'What did I text you?'),'I don’t remember that one. Could you remind me?');
});
test('Real texts and calls receive named attribution without treating a byline as part of the quote',()=>{
 let s=world({guests:[]});rename(s,'Kai Mori');
 s=text(s,'Meet by the mural.',false).s;
 assert.ok(s.people[a].memories.some(m=>m.text==='Kai Mori texted: Meet by the mural.'));
 assert.ok(dial(s,a,true));s=say(s,'Can you see the blue mural?',false).s;
 assert.ok(s.people[a].memories.some(m=>m.text==='Kai Mori said over the phone: Can you see the blue mural?'));
 assert.match(phoneRecall(s,a,'What did I text you?'),/“Meet by the mural.”/);
 assert.doesNotMatch(phoneRecall(s,a,'What did I say on the phone?'),/Kai Mori/);
});
