// Exercise every authored relationship against the regular edition's
// independent implementation, including later stages and one-way knowledge.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {core} from '../dist/blood.js';
import {city,saved,a,b} from './decision-scene.mjs';
import * as trial from '../dist/cast-links.js';
if(!process.argv[2])throw Error('Supply the directory extracted from the matching regular APK.');
const original=await import(pathToFileURL(resolve(process.argv[2],'cast-links.js')));
assert.equal(typeof core.ember_connection,'function');
assert.deepEqual(trial.kinds,original.kinds);
const base=city({target:1001,count:3,seed:6502,guests:[a]});
const cards=original.editableCards(base.config);
let pairs=0,contexts=0,checks=0;
for(const kind of Object.keys(original.kinds)){
 assert.equal(trial.kin(kind),original.kin(kind));
 assert.equal(trial.isPartner(kind),original.isPartner(kind));
 for(const quiet of [false,true]){
    const aware=kind==='aware';
    const x={from:cards[0].worldKey,to:cards[1].worldKey,kind,quiet,
      shared:aware?'':'We met near the pier.',knows:'Secret A',knownBy:aware?'':'Secret B',
      ...(kind==='custom'?{label:'my editor',theirLabel:'my author'}:{})};
    const fixture=original.applyConnection(base,x),result=trial.applyConnection(base,x);
    assert.deepEqual(fixture,result);
    assert.deepEqual(saved(fixture),saved(result));
    pairs++;
    for(const [id,peer] of [[a,b],[b,a]]){
       assert.equal(original.blocksRomance(fixture.people[id],peer),trial.blocksRomance(result.people[id],peer));
       for(const stage of aware?[0]:[1,2,3,4,5,6,7]){
          if(stage)for(const s of [fixture,result])s.people[id].life.connections[peer].stage=stage;
          for(const [channel,quietly,witnesses] of [[null,false,[id]],[null,false,[id,peer,'guest2']],[null,true,[id]],['call',true,[id]],['text',true,[id]]]){
             const input='Who is '+base.config.cast[peer].name+'?';
             const turn={id,input,channel,quiet:quietly,witnesses};
             const got=trial.castKnowledge(result,turn);
             assert.deepEqual(got,original.castKnowledge(fixture,turn));
             assert.equal(trial.connectionAnswer(result,id,input,quietly||witnesses.length===1),
                          original.connectionAnswer(fixture,id,input,quietly||witnesses.length===1));
             const raw=JSON.stringify(got)||'';
             assert.ok(!raw.includes(id===a?'Secret B':'Secret A'));
             if(witnesses.length>1){
                assert.ok(!raw.includes('Secret '));
                if(quiet)assert.equal(got,undefined);
             }
             contexts++;
          }
       }
    }
 }
}
for(let flags=0;flags<8;flags++)for(let m=0;m<3;m++)for(let trust=0;trust<=100;trust+=.5){
 const value=core.ember_connection_priority(m,trust,flags);
 assert.equal(value,(flags&6)===2?-1:m*500+trust+(flags&1?200:0));
 checks++;
}
console.log('Matched',pairs,'pair setups,',contexts,'role and privacy cases and',checks,'ranking inputs.');
