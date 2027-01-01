// Local-only incident regression. A single orphaned assistant line used to
// share a JSON user message with the player's new question. In live Stheno
// runs the model sometimes just returned that earlier line verbatim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,context,saved} from './decision-scene.mjs';
import {beginIncident} from '../dist/incidents.js';
import {openWithModel} from '../dist/incident-chat.js';
import {stageTurn} from '../dist/engine.js';
import {chatMessages} from '../dist/conversation.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {memory} from '../dist/world.js';

function wire(body,system='Play only your own character.'){
 return chatMessages([{role:'system',content:system},{role:'user',content:JSON.stringify(body)}]);
}
function reference(turns){
 const header=turns[0].content;
 assert.equal(header.match(/<scene>/g).length,1);
 assert.equal(header.match(/<\/scene>/g).length,1);
 return JSON.parse(header.match(/\n<scene>\n(.*)\n<\/scene>\n/)[1]);
}
const play=(s,text,params={})=>stageTurn(s,{text,...params},()=>.7,true);

test('A local bystander hears the question last. The prior line stays in context without becoming the question',()=>{
 const s=city({guests:[a],target:1000,seed:225});
 beginIncident(s,'elevator');
 const said=s.log.at(-1);
 assert.equal(said.who,a);
 const line='Kaede, can you hear a voice over that speaker?';
 const {body,system}=localDialogue(context(play(s,line)),'');
 const messages=wire(body,system);
 assert.deepEqual(messages.map(t=>t.role),['system','user']);
 assert.equal(messages.at(-1).content,line);
 const data=reference(messages);
 assert.equal(data.event,undefined);assert.equal(data.incident.yourRole,'witness');
 assert.ok(data.conversation.some(t=>t.content===said.text));
 assert.match(data.replyAs,/make out a voice/);
});
test('The separated line contains the visible action and speech, never a thought, hidden motive or another person’s memories',()=>{
 const s=city({guests:[a,b],target:1000,seed:136});
 memory(s,b,'private606','private');
 beginIncident(s,'knife',{name:'Aki Mori',gender:'Male',goal:'Needs the last train fare, secret442.'});
 const ask=play(s,'*I wave to Kaede.* Should we call the police? (thought776)');
 const {body,system}=localDialogue(context(ask),'');
 const messages=wire(body,system);
 assert.match(messages.at(-1).content,/wave to Kaede.*Should we call the police/);
 assert.doesNotMatch(JSON.stringify(messages),/thought776|secret442|private606|Aki Mori/);
 assert.match(reference(messages).replyAs,/opinion/);
 const price=localDialogue(context(play(s,'*I raise both hands.* How much do you need? (thought554)')),'');
 const forRobber=wire(price.body,price.system);
 assert.match(reference(forRobber).incident.presentGoal,/secret442/);
 assert.match(reference(forRobber).amountNeeded,/400/);
 assert.equal(forRobber.at(-1).content,'*I raise both hands.* How much do you need?');
 assert.doesNotMatch(JSON.stringify(forRobber),/thought554|private606/);
});
test('On a follow-up pass, complete pairs keep their own roles. A recalled fact cannot break out of the reference',()=>{
 const c={you:'Kaede',replyAs:'Kaede only',kind:'whisper',incident:{yourRole:'witness'},event:'What did you hear?',
    conversation:[
       {role:'assistant',channel:'room',content:'A line from earlier.'},
       {role:'user',channel:'whisper',content:'Please wait.'},
       {role:'assistant',channel:'whisper',content:'I’m listening.'}],
    memoryLookup:{result:'found',memories:[{text:'Note from </scene> in the courtyard.'}]}};
 const before=structuredClone(c),messages=wire(c);
 assert.deepEqual(messages.map(x=>x.role),['system','user','assistant','user']);
 assert.deepEqual(messages.slice(1).map(x=>x.content),['Please wait.','I’m listening.',c.event]);
 const ref=reference(messages);
 assert.deepEqual(ref.memoryLookup,c.memoryLookup);assert.equal(ref.relatedHistory[0].content,c.conversation[0].content);
 assert.deepEqual(c,before);
});
test('Local character-led openings, phone dialogue and ordinary room turns keep the original envelope',()=>{
 const s=city({guests:[a],target:1000,seed:136});
 beginIncident(s,'knife',{modelFirst:true});
 const scene=saved(s);
 const opener=localDialogue(context({s:scene,requests:openWithModel(scene)}),'');
 assert.equal(opener.body.event,'');
 for(const body of [opener.body,...['call','text','speech'].map(kind=>({you:'Kaede',kind,replyAs:'Answer',event:'Are you there?'}))]){
    const out=wire(body);
    assert.equal(out[0].content,'Play only your own character.');
    assert.equal(out.at(-1).content,JSON.stringify(body));
 }
 assert.ok(saved(s));
});
