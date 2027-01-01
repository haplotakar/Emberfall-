// Optional offline run. The app's actual compact model request passes through
// the native host runner, reply filters, performance parser and memory store.
// Pass a host executable, a local GGUF and an output directory for samples.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {city,a,b,saved} from './decision-scene.mjs';
import {beginIncident} from '../dist/incidents.js';
import {stageTurn} from '../dist/engine.js';
import {openWithModel} from '../dist/incident-chat.js';
import {respond} from '../dist/provider.js';
import {chatMessages} from '../dist/conversation.js';
import {memory} from '../dist/world.js';

const [runner,model,dir,priorOpening]=process.argv.slice(2);
if(!dir)throw Error('Provide the host runner, a GGUF and an output folder.');
mkdirSync(dir,{recursive:true});
let previous,failed=0;
global.EmberNative={
 startReply(key,system,user){
    const request=JSON.parse(user);
    assert.ok(request.incident?.yourRole);
    assert.doesNotMatch(user,/thought762|surprise775/);
    if(request.incident.yourRole==='witness')assert.doesNotMatch(user,/Aki Mori|last train fare|fare874/);
    if(key==='question'){
       assert.match(request.playerSaid,/How much/);
       assert.doesNotMatch(request.playerSaid,/hands|thought/);
       assert.match(request.replyAs,/how much/);
       assert.equal(request.amountNeeded,'¥400');
    }
    // Pass an optional recorded opening to compare just the second turn.
    if(key==='opening'&&priorOpening){
       previous=readFileSync(priorOpening,'utf8').trim();
       return '';
    }
    const full=chatMessages([{role:'system',content:system},{role:'user',content:user}]);
    if(request.event){
       assert.equal(full.at(-1).role,'user');
       assert.equal(full.at(-1).content,request.event);
       assert.ok(full[0].content.includes('<scene>'));
    }
    const file=join(dir,key);
    writeFileSync(file,full.map(t=>t.content.replaceAll('\0',' ')).join('\0'));
    const run=spawnSync(runner,[model,file],{encoding:'utf8',maxBuffer:8*1024*1024});
    writeFileSync(file+'.log',run.stderr||'');
    assert.equal(run.status,0,run.stderr?.slice(-240));
    previous=run.stdout.trim();
    writeFileSync(file+'.answer',previous);
    return '';
 },
 readReply(){return JSON.stringify({text:previous});}
};
async function perform(label,result){
 const {s,requests:[r]}=result;
 assert.ok(r);
 r.backend='local';
 try{
   await respond({type:'local'},s,r,new AbortController().signal,label);
   assert.ok(r.row.beats.length);
   console.log(label,r.id,r.row.text);
   return saved(s);
 }catch(error){
   console.error(label,error.message,previous?.slice(0,220));failed++;
   if(error.code==='ERR_ASSERTION')throw error;
   s.log.splice(s.log.indexOf(r.row),1);
   return saved(s);
 }
}
const play=(s,text)=>stageTurn(s,{text},()=>.8,true);
let s=city({guests:[a],target:1000,seed:136});
memory(s,b,'surprise775','private');
beginIncident(s,'knife',{name:'Aki Mori',gender:'Male',modelFirst:true,goal:'He needs the last train fare and is scared of being recognized. Wants to get home, not hurt anyone.'});
s=await perform('opening',{s,requests:openWithModel(s)});
s=await perform('question',play(s,'*I raise both hands.* How much money do you actually need? (thought762)'));
if(!priorOpening){
s=await perform('friend',play(s,'Kaede, are you okay? *I look over without moving any closer.*'));
s=await perform('negotiate',play(s,'*I take a small step back.* Why tonight? What happened?'));
const lift=city({guests:[a],target:1000,seed:225});
beginIncident(lift,'elevator');
await perform('obstacle',play(lift,'Kaede, can you hear a voice over that speaker?'));
}
if(failed)process.exitCode=1;
