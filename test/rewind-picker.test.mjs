import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a} from './decision-scene.mjs';
import {splitFrame,joinConfig,nextFrames} from '../dist/frames.js';
import {previews,queueRewind,rewindResult} from '../dist/rewind-picker.js';

const describe=point=>previews(null,point,[],1)[0];
const story=()=>city({count:2,target:1000,seed:413});
test('Labels reflect the original speaker, audience and action without copying private text',()=>{
 const s=story();
 const label=row=>describe({...s,log:[{who:'you',text:'secret',...row}]}).label;
 assert.equal(label({peer:a,channel:'text'}),'Text to Kaede');
 assert.equal(label({peer:a,channel:'call'}),'Call with Kaede');
 assert.equal(label({peer:a,channel:'text',groupId:2}),'Group text · Group');
 assert.equal(label({segments:[{kind:'say',text:'A promise'},{kind:'think',text:'secret'}]}),'A promise');
 assert.ok(!label({unsent:true}).includes('secret'));
 assert.equal(label({text:'a'.repeat(4000)}).length,128);
 const base={...s,beforeAction:'Before · The key',renamedPlace:'site1'};
 assert.deepEqual(describe(base),{label:'Before · The key',time:s.time,turn:s.turn,renamedPlace:'site1'});
 assert.equal(describe({...s,beforeCastChange:'Before adding a friend'}).label,'Before adding a friend');
 assert.equal(describe({...s,beforeRelationship:'Before dating'}).label,'Before dating');
 assert.equal(describe({...s,beforeMapChange:'Before moving'}).label,'Before moving');
});
test('Sparse previews stay aligned through plain saves, migration and oldest-turn eviction',()=>{
 const s=story(),withTurn=turn=>({...s,turn});
 const old=Array.from({length:12},(_,i)=>withTurn(11-i));
 const rows=previews(null,withTurn(12),old,12);
 assert.deepEqual(rows.map(r=>r.turn),Array.from({length:12},(_,i)=>12-i));
 const header={storageVersion:2,head:{},earlier:old.map(()=>({})),token:'test'};
 assert.deepEqual(previews(header,null,[],12),Array(12).fill(null));
 header.previews=[rows[0],null,rows[2]];
 assert.deepEqual(previews(header,withTurn(13),[],12).map(r=>r?.turn||null),[13,12,null,10,...Array(8).fill(null)]);
 assert.deepEqual(previews(header,null,[],12).slice(0,3),header.previews);
});
test('Only the requested turn needs actors, resident pages and phone pictures',()=>{
 const part=n=>({config:n,core:n,'local.0':n,'town3.0':n,'image.0':n,'actor.a':n,'photo.p1':n});
 const header={storageVersion:2,head:part(4),earlier:[part(3),part(2),part(1)],token:'abc',
   previews:[{label:'Today',time:420,turn:3},null,{label:'Yesterday',time:300,turn:1}]};
 const reads=[],get=(key,n)=>reads.push([key,n]);
 queueRewind(header,null,get);
 assert.deepEqual(reads,[['core',2]]);
 reads.length=0;
 for(const pick of [{token:'old',index:1},{token:'abc',index:-1},{token:'abc',index:3},{token:'abc',index:1.5}]){
   assert.throws(()=>queueRewind(header,pick,get),/changed/);
 }
 assert.equal(reads.length,0);
 queueRewind(header,{token:'abc',index:1},get);
 assert.deepEqual(reads,[['config',4],['image.0',4],['config',3],['image.0',3],...Object.entries(part(2))]);
});
test('A pre-frame save can be read without writes, and unavailable turns fail before any read',()=>{
 const s=story(),old={...s,time:s.time-1,turn:s.turn-1};
 const never=()=>{throw Error('Unexpected part read');};
 const [pick]=rewindResult('test',s,null,never,[old]);
 assert.equal(rewindResult('test',s,pick,never,[old]).time,old.time);
 assert.deepEqual(rewindResult('test',null,null,never),[]);
 assert.throws(()=>rewindResult('test',null,pick,never),/changed/);
 assert.throws(()=>rewindResult('test',{...s,turn:s.turn+1},pick,never,[old]),/changed/);
});
test('Config-only reads share the same image sentinel and literal escape rules as full frames',()=>{
 const s=story();
 s.config.player.illustration='data:image/png;base64,'+'A'.repeat(1600);
 s.config.title='\0image.0';
 const live=splitFrame(s),{header}=nextFrames(null,null,'1',live);
 assert.deepEqual(joinConfig(header.head,key=>live[key]),JSON.parse(JSON.stringify(s.config)));
 assert.throws(()=>joinConfig(header.head,key=>key==='config'?live.config:null),/missing/);
 const prior={config:JSON.stringify({portrait:{emberfallImage:'image.0'}}),'image.0':'classic'};
 assert.deepEqual(joinConfig(prior,key=>prior[key]),{portrait:'classic'});
});
