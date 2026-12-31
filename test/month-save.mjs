// Leave the raw, reproducible month untouched. Label the playable copies
// so a tester can open both saves and tell them apart on the home screen.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,dir,out]=process.argv.slice(2);
if(!source||!dir||!out)throw Error('Pass release assets, simulation directory and output directory.');
const local=name=>import(pathToFileURL(resolve(source,name+'.js')));
const {add}=await local('world');
const {readSave}=await local('store');
const load=name=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8'));
const result=load('month');
assert.ok(result.matched&&result.days===30&&!result.calendar&&result.preset==='arcane');
mkdirSync(out,{recursive:true});
for(const [key,day] of [['Start',1],['After',31]]){
  const original=load(key),s=structuredClone(original);
  assert.equal(s.time,result.start+(day-1)*1440);
  s.scene.title='The festival month · Day '+day;
  if(day===31)add(s,'narrator','Thirty days later, the shutters of the shop downstairs roll up for the morning. The chimes still catch the breeze.',{literal:true});
  const raw=JSON.stringify(s);
  const playable=readSave(raw);
  assert.deepEqual(playable.people,original.people);
  assert.deepEqual(playable.population,original.population);
  assert.equal(playable.time,original.time);
  const file=join(out,'Emberfall-Day-'+day+'.json');
  writeFileSync(file,raw);
  console.log('Ready:',file,Buffer.byteLength(raw),'bytes');
}
