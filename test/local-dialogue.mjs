// Optional CPU smoke test. Uses synthetic adult character cards and a
// locally supplied model. No network, remote credentials or paid requests.
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance} from '../dist/world.js';
import {play} from '../dist/engine.js';
import {dial} from '../dist/phone.js';
import {chatMessages} from '../dist/conversation.js';
import {replaceLine,respond} from '../dist/provider.js';
const out=process.argv[2];if(!out)throw Error('Choose a folder for the prompts.');
mkdirSync(out,{recursive:true});
const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',job:'University studies as an adult',household:'I live alone',people:'Nobody yet'}));
cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';
const id='guest0';
const fixture=(style,dere,personality,sample,request)=>{
 const config=structuredClone(cfg);
 config.cast[id]={...extraPerson(0),sharedNumber:['modern','arcane'].includes(config.preset),gender:'Female',pronouns:'She / her',name:'Kaede Ito',age:22,role:'Ceramics student',relation:'friend',history:'We share a studio on Saturdays. We took our first pottery class together.',base:'work',routine:'day',goal:'social',interest:'making cat-shaped cups',style,dere,personality,sample};
 const line='Want to meet by the garden gate at three? I finished firing the cup.';
 let s=buildScene(config,{...sceneDefaults(config),kind:'daily',time:'11:00',place:'work',title:'The second firing',...(request==='call'?{contactMode:'text',contactId:id,contactLine:line}:{guests:[id]})},null,true);
 const send=(input,reply)=>{
    const result=play(s,input,Math.random,true);s=result.s;
    const r=result.requests[0];assert.ok(r);
    if(reply)replaceLine(s,r,reply,{backend:'local'});
    return r;
 };
 if(request==='call'){
   send({sms:{id,text:'Yes, see you at the gate at 3.'}},'I’ll bring your cup. See you then.');
   advance(s,918-s.time);
   assert.equal(s.people[id].arrangements?.[0]?.place,'park');
   dial(s,id,true);
   return [s,send({text:'I thought we agreed on three. Where are you? It’s 3:18 at the garden. Are you running late? (test-thought-81)'})];
 }
 if(request==='text'){
    send({sms:{id,text:'The ear on the cat mug broke in the kiln.'}},'The left one again? I thought we had it this time.');
    return [s,send({sms:{id,text:'Yeah. Can you help me fix it before Saturday?'}})];
 }
 return [s,send({text:'*I set the chipped cat cup down between us.* Be honest. Would you keep this one or start over? (test-thought-81)'})];
};
const profiles=[
 ['Wry','Tsundere','A candid potter who masks concern with dry humor. Hates wasting good clay. Helps by doing.','The handle’s a little crooked. So am I.'],
 ['Gentle','Dandere','Quiet in groups, thoughtful one-on-one. Collects chipped pottery because of its history.','Could we leave that little mark? I like it.']
];
const jobs=[];
const response=key=>join(out,key+'.answer');
global.EmberNative={startReply(key,sys,event){
   assert.doesNotMatch(sys+event,/test-thought-81/);
   const turns=chatMessages([{role:'system',content:sys},{role:'user',content:event}]);
   writeFileSync(join(out,key),turns.map(x=>x.content.replaceAll('\0',' ')).join('\0'));
   console.log(key,sys.length+event.length,'characters');
   return '';
 },readReply(key){
   // Replay a supplied host completion through the same filters as the app.
   // With no answer file, capture only and use a throwaway plumbing fixture.
   const text=existsSync(response(key))?readFileSync(response(key),'utf8'):
     key.startsWith('call')?'“I’m by the main gate.”':'“The handle is intact.”';
   return JSON.stringify({text});
 }};
for(const kind of ['call','text','room'])for(const [index,profile] of profiles.entries()){
 const [s,r]=fixture(...profile,kind);
 const key=kind+index;r.backend='local';
 await respond({type:'local'},s,r,new AbortController().signal,key);
 if(existsSync(response(key)))console.log(key,'rendered',JSON.stringify(r.row.text));
 jobs.push(key);
}
writeFileSync(join(out,'cases.json'),JSON.stringify(jobs));
