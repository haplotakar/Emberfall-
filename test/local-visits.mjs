// Optional end-to-end local model run. No API credentials or network calls.
// Usage: node test/local-visits.mjs HOST_RUNNER MODEL OUTPUT [direct|family]
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {a,saved} from './decision-scene.mjs';
import {familyScene,relative,mom} from './address-scene.mjs';
import {play} from '../dist/engine.js';
import {dial,endCall} from '../dist/phone.js';
import {advance,present} from '../dist/world.js';
import {respond} from '../dist/provider.js';
import {chatMessages} from '../dist/conversation.js';

const [runner,model,out,only]=process.argv.slice(2);
if(!out)throw Error('Provide the local host runner, GGUF and an output directory.');
mkdirSync(out,{recursive:true});
let previous;
global.EmberNative={
 startReply(key,system,user){
    const body=JSON.parse(user);
    assert.doesNotMatch(user,/private917/);
    if(key==='family'){
       assert.equal(body.invitationRequest.guest,'Reiko Kuroda');
       assert.equal(body.formsOfAddress[0].addressAs,'Mom');
    }
    const file=join(out,key);
    const full=chatMessages([{role:'system',content:system},{role:'user',content:user}]);
    console.log(key,'Prompt characters',full.map(t=>t.content.length).join(','));
    const wire=full.map(t=>t.content.replaceAll('\0',' ')).join('\0');
    if(runner==='replay'){
       assert.equal(readFileSync(file,'utf8'),wire,'The request has changed. Re-run this example.');
       previous=readFileSync(file+'.answer','utf8');
       return '';
    }
    writeFileSync(file,wire);
    const sample=spawnSync(runner,[model,file],{encoding:'utf8',maxBuffer:8*1024*1024});
    writeFileSync(file+'.log',sample.stderr||'');
    assert.equal(sample.status,0,sample.stderr?.slice(-250));
    previous=sample.stdout.trim();writeFileSync(file+'.answer',previous);
    return '';
 },
 readReply(){return JSON.stringify({text:previous});}
};
for(const key of ['direct','family']){
 if(only&&only!==key)continue;
 const family=key==='family',guest=family?mom:a;
 let before=familyScene({guests:family?[a]:[]});
 if(family)before=relative(before,'mother','Reiko Kuroda');
 else dial(before,a,true);
 const text=(family?'Kaede, can you call your mom and invite her over?':'Would you come over here now? I just made some tea.')+' (private917)';
 const {s,requests:[r]}=play(before,{text},()=>.9,true);
 r.backend='local';
 await respond({type:'local'},s,r,new AbortController().signal,key);
 if(!family)endCall(s);
 const trip=s.people[guest].arrangements?.at(-1);
 console.log(key,r.row.text,'Guest status',trip?.status||'no agreement');
 if(runner==='replay')assert.ok(trip,'This captured reply should lead to a visit.');
 if(trip){
    const after=saved(s);
    console.log(key,'trip',trip.depart,trip.arrival);
    assert.ok(trip.arrival>after.time);
    advance(after,trip.arrival-after.time-1);
    assert.ok(!present(after).includes(guest));
    advance(after,1);
    assert.ok(present(after).includes(guest));
    assert.equal(after.people[guest].arrangements.at(-1).status,'kept');
    console.log(key,'arrived',after.time);
 }
}
