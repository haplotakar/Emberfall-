import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city} from './decision-scene.mjs';
import {sceneLines,matches,followRow,windowStart,windowSize} from '../dist/transcript.js';

test('Search only uses visible scene speech and actions, even when the stored row mixes thoughts and speech',()=>{
 const s=city({guests:['guest0']});
 s.log=[
    {who:'thought',text:'hidden1'},
    {who:'you',text:'hidden2',segments:[{kind:'think',text:'hidden2'},{kind:'say',text:'How long?'},{kind:'do',text:'I wave.'}]},
    {who:'you',channel:'text',text:'hidden3'},
    {who:'guest0',channel:'text',groupId:'friends',text:'hidden4'},
    {who:'guest0',delivery:'failed',text:'hidden5',problem:'hidden6'},
    {who:'guest0',delivery:'pending',text:'hidden7'},
    {who:'you',unsent:true,text:'hidden8'},
    {who:'guest0',channel:'call',text:'Yes, I saw it.',literal:true},
    {who:'guest0',text:'hidden9',beats:[{kind:'action',text:'Kaede nods once.'},{kind:'speech',text:'At the gate.'}]}
 ];
 const lines=sceneLines(s);
 assert.doesNotMatch(JSON.stringify(lines),/hidden/);
 assert.deepEqual(lines.map(r=>[r.index,r.part,r.name]),[[8,1,'Kaede'],[8,0,'Narrator'],[7,0,'Kaede'],[1,0,'Ren']]);
 assert.equal(matches(lines,'guest0','  AT    THE   gATe.  ')[0].match,'At the gate.');
 assert.equal(matches(lines,'guest0','')[1].call,true);
 assert.equal(matches(lines,'you','wave')[0].text,'How long? I wave.');
 assert.equal(matches(lines,'narrator','gate').length,0);
 s.lastReply={index:8,follow:{index:7}};
 assert.equal(sceneLines(s,true).length,1);
});
test('Stranger names stay masked in speaker labels, generated narration and incident actions',()=>{
 const s=city({relation:'stranger'});
 const p=s.people.guest0;delete p.introduced;p.relation='stranger';delete p.dating;
 s.log=[
   {who:'guest0',text:'Aren’t you late?',literal:true},
   {who:'narrator',text:'Kaede arrives.',literal:true},
   {who:'guest0',incidentTag:'rain',text:'Kaede moves.',beats:[{kind:'action',text:'Kaede moves.'}]}
 ];
 assert.doesNotMatch(JSON.stringify(sceneLines(s)),/Kaede/);
 p.introduced='Kaede';
 assert.equal(sceneLines(s)[2].name,'Kaede');
});
test('Phrases are literal. A long result shows the matching portion and bounded context.',()=>{
 const query='[Cafe]+.* <a>',line={text:'Tokyo '.repeat(80)+query+' Yuna'.repeat(100),who:'guest0'};
 const hits=matches([line],'',query.toLowerCase());
 assert.equal(hits.length,1);
 assert.equal(hits[0].match,query);assert.ok(hits[0].lead.length<40&&hits[0].tail.length<100);
 assert.equal(matches([line],'','[a-z]').length,0);
});
test('Window selection stays bounded and follows a cloned or shifted dialogue log',()=>{
 for(const length of [0,1,39,40,41,442,450]){
   const covered=new Set();
   let start=windowStart(length);
   for(;;){
     assert.ok(start>=0&&start<=length);
     for(let i=start;i<Math.min(start+windowSize,length);i++)covered.add(i);
     if(!start)break;
     start=windowStart(length,start-windowSize+1);
   }
   assert.equal(covered.size,length);
 }
 const previous=Array.from({length:450},(_,time)=>({who:'event',time,text:'Arrived.'}));
 const rows=previous.slice(5);
 assert.equal(followRow(rows,previous,55),50);
 assert.equal(followRow(structuredClone(rows),previous,55),50);
 assert.equal(followRow(rows,previous,1),-1);
 assert.equal(followRow(rows,previous,-1),-1);
});
