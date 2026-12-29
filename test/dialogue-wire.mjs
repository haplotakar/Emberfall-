// Cross-check the captured Android POST against the browser transport.
// Run with the host org.json jar first in the classpath and compiled Android
// and DialogueWire classes on the path. The HTTP handler accepts no network.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chatMessages} from '../dist/conversation.js';
import {localIndex} from '../dist/recall.js';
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
 tests.push({system:'Draft a scene.',event:'A few words, no JSON.'});
 writeFileSync(input,JSON.stringify(tests));
 execFileSync('java',['-cp',cp,'app.fableweave.DialogueWire',input,output],{stdio:'inherit'});
 const captures=JSON.parse(readFileSync(output));
 const unpack=post=>{
    const final=post.messages.at(-1);
    if(final.content.startsWith('{'))final.content=JSON.parse(final.content);
    return post;
 };
 assert.equal(captures.length,tests.length);
 for(const [i,{system,event}] of tests.entries()){
   const messages=chatMessages([{role:'system',content:system},user(event)]);
   assert.equal(messages.filter(m=>m.role==='system').length,1);
   assert.deepEqual(unpack(captures[i]),unpack({model:'test/selected',messages,temperature:.82,max_tokens:350}),String(i));
 }
 console.log('Android and browser match on '+tests.length+' requests, including cross-channel turns, memory results, drafts and model receipts.');
 const rows=Array.from({length:1400},(_,i)=>({time:i,place:'studio',kind:'private',text:'decoy '+i}));
 rows.push({time:0,place:'studio',kind:'private',text:'I promised to keep the lilac opal.'});
 writeFileSync(input,localIndex(rows));
 execFileSync('java',['-cp',cp,'app.fableweave.RecallTest',input],{stdio:'inherit'});
}finally{rmSync(dir,{recursive:true,force:true});}
