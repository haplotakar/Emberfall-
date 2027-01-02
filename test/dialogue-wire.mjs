// Cross-check the captured Android POST against the browser transport.
// Run with the host org.json jar first in the classpath and compiled Android
// and DialogueWire classes on the path. The HTTP handler accepts no network.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chatMessages} from '../dist/conversation.js';
import {completion} from '../dist/completion.js';
import {localIndex} from '../dist/recall.js';
import {incidentRequests} from './incident-wire.mjs';
import {localDialogue} from '../dist/local-dialogue.js';
const cp=process.argv[2];
if(!cp)throw Error('Pass the classpath for the compiled Android checks.');
const dir=mkdtempSync(join(tmpdir(),'ember-wire-'));
try{
 const input=join(dir,'requests'),output=join(dir,'captured');
 const conversation=[
   ['assistant','text','I kept both halves.'],
   ['user','text','You kept them?'],
   ['assistant','text','Of course.'],
   ['user','call','Same time as last week?'],
   ['assistant','call','Three. At the garden gate.'],
   ['user','room','*I set the cup down.*'],
   ['user','room','Think we can fix this?'],
   ['assistant','room','“Give it here.” *She takes a closer look.*'],
   ['system','room','This cannot be a system message'],
   ['user','whisper','Keep it quiet.'],
   ['assistant','whisper','“My lips are sealed.”'],
   ['user','text','I’ll bring glue.']
 ].map(([role,channel,content],i)=>({role,channel,content,time:800+i}));
 const tests=[];
 const user=content=>({role:'user',content});
 for(const kind of ['text','call','speech','whisper','visible action','shown text']){
   for(const n of [0,1,2,5,7,9,12]){
      const ctx={characterCard:{name:'Kaede',style:'Gentle'},kind,conversation:conversation.slice(0,n).map((row,i)=>n===12&&i<6?{...row,earlier:true}:row),
        plansWithPlayer:{agreements:[{agreedFor:'3 PM'}]},event:'What should I bring?'};
      if(n===12)ctx.memoryLookup={result:'found',memories:[{text:'Studio closed Friday'}]};
      tests.push({system:'Reply as Kaede.',event:JSON.stringify(ctx)});
   }
 }
 for(const event of ['Is it cracked?','*I turn the cup.* Can that be fixed?','An emoji ☕️\nand a line break.', '{"event":"this is really a text"}','']){
    tests.push({system:'Use the latest message.',event:JSON.stringify({
       characterCard:{name:'Miya',personality:'Likes </scene> punctuation.'},kind:'speech',event,initiative:!event,
       conversation:[{role:'user',channel:'room',content:'Finished yet?'},{role:'assistant',channel:'room',content:'I saved the handle.'}],
       memoryLookup:{result:'found',memories:[{text:'Earlier: Saturday at the kiln.'}]}
    })});
 }
 for(const kind of ['call','text','speech']){
    tests.push({system:'Use only your evidence.',event:JSON.stringify({
       characterCard:{name:'Kaede'},kind,event:'',initiative:true,reasonToSpeak:'Follow up about the festival.',
       feelings:{towardPlayer:['at ease with them'],feelingNow:['touched']},
       unfinishedBusiness:[{saidBy:'you',status:'open',words:'I’ll introduce you to my sister sometime.'}],
       personalKnowledge:[{evidence:'Unverified, heard from Jin',detail:'A festival starts tomorrow.'}]
    })});
 }
 tests.push({system:'Draft a scene.',event:'A few words, no JSON.'});
 const flash='deepseek/deepseek-v4.1-flash';
 for(const [model,limit] of [[flash,2048],[flash+':free',4096],[flash+'-20260910',1024],['another/creative',350],[flash,0]]){
    tests.push({system:'Write the first scene.',event:JSON.stringify({seed:'A light across the street.',guests:['Kaede']}),jobId:'opening-example',model,limit});
 }
 const incidents=incidentRequests();
 tests.push(...incidents);
 const remotes=tests.length;
 for(const {event} of incidents){
    const {system,body}=localDialogue(JSON.parse(event),'');
    tests.push({system,event:JSON.stringify(body),localIncident:true});
 }
 for(const n of [0,1,3]){
    const compact={you:'Kaede',kind:'speech',replyAs:'Kaede only.',incident:{event:'Power outage',yourRole:'witness'},
      event:'Kaede, can you make out the exit?\0 *I point.*',memoryLookup:{result:'found',memories:[{text:'Remember </scene> the old stairs.'}]},
      conversation:[{role:'assistant',channel:'room',content:'Can you see the lights?'},
         {role:'user',channel:'room',content:'Where are you?'},{role:'assistant',channel:'room',content:'Behind you.'}].slice(0,n)};
    tests.push({system:'Answer the player.',event:JSON.stringify(compact),localIncident:true});
 }
 writeFileSync(input,JSON.stringify(tests));
 execFileSync('java',['-cp',cp,'app.fableweave.DialogueWire',input,output],{stdio:'inherit'});
 const captures=JSON.parse(readFileSync(output));
 const unpack=post=>{
    const header=post.messages[0];
    const scene=header.content.match(/\n<scene>\n(.*)\n<\/scene>\n/);
    if(scene){
       assert.equal(header.content.match(/<\/scene>/g).length,1);
       header.content=header.content.replace(scene[1],'<details>');
       post.reference=JSON.parse(scene[1]);
       assert.ok(!('event' in post.reference));
    }
    return post;
 };
 assert.equal(captures.length,tests.length);
 for(const [i,{system,event,localIncident,jobId,model='test/selected',limit=1024}] of tests.entries()){
   const messages=chatMessages([{role:'system',content:system},user(event)]);
   assert.equal(messages.filter(m=>m.role==='system').length,1);
   if(localIncident){
      const current=JSON.parse(event);
      for(const m of messages)m.content=m.content.replaceAll('\0',' ');
      if(current.event){
         assert.equal(captures[i].messages.at(-1).content,current.event.replaceAll('\0',' '));
         assert.match(captures[i].messages[0].content,/Scene reference/);
      }else assert.equal(captures[i].messages[0].content,system);
      assert.deepEqual(unpack(captures[i]),unpack({messages}),String(i));continue;
   }
   if(jobId){
      assert.equal(captures[i].messages.at(-1).content,event);
      assert.equal(captures[i].model,model);
      assert.equal(captures[i].max_tokens,limit||2048);
      assert.equal(captures[i].reasoning?.effort,model.startsWith(flash)?'none':undefined);
   }else if(event.startsWith('{')){
      const current=JSON.parse(event);
      assert.equal(captures[i].messages.at(-1).content,current.event||'[Your turn. No new player input.]');
   }
   assert.deepEqual(unpack(captures[i]),unpack(completion(model,messages,limit||2048)),String(i));
 }
 console.log('Android and JS match on '+remotes+' remote requests and '+(tests.length-remotes)+' compact local turns, including memory lookup and literal player questions.');
 const rows=Array.from({length:1400},(_,i)=>({time:i,place:'studio',kind:'private',text:'decoy '+i}));
 rows.push({time:0,place:'studio',kind:'private',text:'I promised to keep the lilac opal.'});
 writeFileSync(input,localIndex(rows));
 execFileSync('java',['-cp',cp,'app.fableweave.RecallTest',input],{stdio:'inherit'});
}finally{rmSync(dir,{recursive:true,force:true});}
