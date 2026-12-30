// Capture only made-up exchanges, suitable for the optional host GGUF runner.
// Re-run with the generated .answer files to test the actual reply filters.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance,memory} from '../dist/world.js';
import {play} from '../dist/engine.js';
import {chatMessages} from '../dist/conversation.js';
import {replaceLine,respond} from '../dist/provider.js';
import {dial} from '../dist/phone.js';
const dir=process.argv[2];if(!dir)throw Error('Choose a new folder for the synthetic prompts.');
mkdirSync(dir,{recursive:true});
const id='guest0';
function scene(line){
 const cfg=generateWorld(blankConfig('modern'),fillWorld('modern',{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
 cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';
 cfg.title='After the rain';
 cfg.cast[id]={...extraPerson(0),sharedNumber:['modern','arcane'].includes(cfg.preset),name:'Kaede Kuroda',role:'Ceramics student',relation:'friend',history:'We met in pottery class last year.',
   base:'work',routine:'day',goal:'social',interest:'glazing teapots',style:'Wry',dere:'Tsundere',
   personality:'Quick-witted and practical. Notices details before saying how she feels.',sample:'Leave the crack. It looks like a little river.'};
 cfg.cast.guest1={...extraPerson(1),name:'Nao',relation:'friend'};
 const s=buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',title:'Day off',time:'11:00',place:'home',
    ...(line?{contactMode:'text',contactId:id,contactLine:line}:{guests:[]})},null,true);
 memory(s,'guest1','Hidden gift violet843.','private');
 return s;
}
const text=(s,message)=>play(s,{sms:{id,text:message}},()=>.99,true);
const sent=(s,message,reply)=>{
 const t=text(s,message);replaceLine(t.s,t.requests[0],reply,{backend:'local'});return t.s;
};
const first=s=>play(s,{lead:{...s.outreach,outreach:true}},()=>.99,true);
const wait=sent(scene('Can we meet at the garden at 3?'),'Yes, see you there!','Great. I’ll see you at three.');
advance(wait,910-wait.time,false);
const promise=sent(scene(),'What did you want to tell me?','I’ll introduce you to my sister sometime.');
for(let i=0;i<130;i++)memory(promise,id,'I read a chapter at home. Page '+(i+1)+'.');
dial(promise,id,true);
const follow=scene('I’ll call you later.');advance(follow,750-follow.time,false);
const hurt=sent(scene(),"You're such an idiot.",'Seriously? That was uncalled for.');advance(hurt,90,false);
const jobs={
 waiting:first(wait),promise:play(promise,{text:'(violet843) What did you promise me?'},()=>.99,true),
 concern:text(hurt,'I’m really sorry for saying that. Are you still upset with me?'),
 returnCall:first(follow)
};
global.EmberNative={startReply(key,system,event){
   assert.doesNotMatch(system+event,/violet843/);
   assert.match(event,{waiting:/[Mm]ain gate/,promise:/sister/,concern:/apology/,returnCall:/call you later/}[key]);
   const turns=chatMessages([{role:'system',content:system},{role:'user',content:event}]);
   writeFileSync(join(dir,key),turns.map(x=>x.content.replaceAll('\0',' ')).join('\0'));
   return '';
 },readReply:key=>{
   const file=join(dir,key+'.answer');
   return JSON.stringify({text:existsSync(file)?readFileSync(file,'utf8'):'“I’m at the main gate.”'});
 }};
for(const [key,result] of Object.entries(jobs)){
 const r=result.requests[0];r.backend='local';
 await respond({type:'local'},result.s,r,new AbortController().signal,key);
 if(existsSync(join(dir,key+'.answer')))console.log(key,r.row.text);
}
