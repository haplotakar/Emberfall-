import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved} from './decision-scene.mjs';
import {splitFrame,joinFrame,nextFrames} from '../dist/frames.js';
import {snapshot} from '../dist/snapshot.js';
import {advance,travel} from '../dist/world.js';
import {addTown} from '../dist/towns.js';
import {activate} from '../dist/settings.js';
import {play} from '../dist/engine.js';
const original=()=>city({target:1000,seed:213,guests:[a]});
const ordinary=s=>JSON.parse(JSON.stringify(s));
function database(){
 let header,cache,token=0;
 const rows=new Map();
 function restore(index=header.head){
    return joinFrame(index,(key,n)=>rows.get(key+'|'+n));
 }
 function write(live,prior=null,{legacy=[],cold=false,abort=false}={}){
   const r=nextFrames(header,cold?null:cache,String(++token),splitFrame(live),prior&&splitFrame(prior),legacy);
   if(abort)return r;
   for(const [key,n] of r.deletes)assert.ok(rows.delete(key+'|'+n));
   for(const {key,version,data} of r.writes){
     assert.equal(rows.has(key+'|'+version),false);
     rows.set(key+'|'+version,data);
   }
   header=r.header;cache=r.cache;
   const referenced=new Set();
   for(const frame of [header.head,...header.earlier])for(const [key,n] of Object.entries(frame)){
      referenced.add(key+'|'+n);
   }
   assert.deepEqual(new Set(rows.keys()),referenced);
   return r;
 }
 return {restore,write,history:()=>header.earlier.map(restore)};
}
test('One changed resident page and one person never rewrite the rest of a town',()=>{
 const store=database(),s=original();advance(s,120,false);
 store.write(s);
 const changed=snapshot(s);changed.population.pages[12]+='extra';changed.people[a].life.money++;
 const r=store.write(changed,s);
 assert.deepEqual(r.writes.map(e=>e.key).sort(),['actor.'+a,'local.2']);
 assert.deepEqual(store.restore(),ordinary(changed));
 assert.deepEqual(store.history(),[ordinary(s)]);
});
test('Twenty-four turns, cold caches, failed commits, distinct cities and art retain exactly twelve complete snapshots',()=>{
 let s=original();
 const store=database(),history=[];
 const picture='data:image/png;base64,'+'AQID'.repeat(320);
 s.config.player.portrait=picture;
 store.write(s);
 for(let n=0;n<24;n++){
   const previous=s;
   s=snapshot(s);
   if(n===6){
      const {cfg,arrival}=addTown(s.config,{name:'Osaka',target:1000,focus:'market',minutes:25});
      s.config=cfg;activate(cfg);travel(s,arrival);
   }else if(n===11)travel(s,'park');
   else advance(s,n+1,false);
   s.people[n%2?a:b].life.money+=2;
   s.notes='note '+n;
   if(n%3===0){
      store.write(s,previous,{abort:true});
      assert.deepEqual(store.restore(),ordinary(previous));
   }
   store.write(s,previous,{cold:n%7===0});
   history.unshift(ordinary(previous));history.length=Math.min(12,history.length);
   assert.deepEqual(store.history(),history);
   assert.deepEqual(store.restore(),ordinary(s));
 }
 const one=store.history()[0];one.people[a].trust=0;one.population.pages[0]='';
 assert.deepEqual(store.history(),history);
 saved(store.restore());
});
test('Old array snapshots migrate on first write, with or without a new branch',()=>{
 const legacy=[original(),original(),original()];
 legacy.forEach((p,n)=>p.turn=18-n);
 const live=original();
 for(const prior of [null,original()]){
   const store=database();
   store.write(live,prior,{legacy});
   assert.deepEqual(store.history(),[...(prior?[prior]:[]),...legacy].map(ordinary));
 }
});
test('Turn copies keep private banks separate and preserve references within a single timeline',()=>{
 const originalScene=original();advance(originalScene,120,false);
 const record={time:0,text:'Shared in one bank',kind:'important',place:'home'};
 originalScene.people[a].important.push(record);originalScene.people[a].memories.push(record);
 const copy=snapshot(originalScene);
 assert.strictEqual(copy.config,originalScene.config);
 assert.deepEqual(copy,structuredClone(originalScene));
 const twin=copy.people[a].important.at(-1);
 assert.strictEqual(twin,copy.people[a].memories.at(-1));
 assert.notStrictEqual(twin,record);
 twin.text='Changed';copy.population.pages[0]='';
 assert.equal(record.text,'Shared in one bank');
 assert.ok(originalScene.population.pages[0].length);
 const before=JSON.stringify(originalScene);
 play(originalScene,{text:'Are you doing all right?',target:a},()=>.8,false);
 assert.equal(JSON.stringify(originalScene),before);
});
test('A missing record aborts reconstruction instead of silently discarding personal data',()=>{
 const parts=splitFrame(original());
 const ids=Object.fromEntries(Object.keys(parts).map(k=>[k,1]));
 delete parts['actor.'+a];
 assert.throws(()=>joinFrame(ids,key=>parts[key]),/missing/);
});

test('Frame image references cannot shadow a literal string or an object in imported data',()=>{
 const s=city({target:1000});
 const portrait='data:image/jpeg;base64,'+'X'.repeat(1500);
 s.config.player.portrait=portrait;
 s.config.test={literal:'\0image.0',number:'\0\0image.1',nested:{emberfallImage:'image.123'}};
 const parts=splitFrame(s);
 const read=joinFrame(parts,k=>parts[k]);
 assert.deepEqual(read.config.test,s.config.test);
 assert.equal(read.config.player.portrait,portrait);
 assert.throws(()=>joinFrame(parts,k=>k==='image.0'?undefined:parts[k]),/missing/);
});
test('Native JSON exports cross chunk boundaries without breaking Unicode and provide an image-free backup',async()=>{
 const {exportSave,readSave,saveLimit}=await import('../dist/store.js');
 const s=city({target:1000,seed:121});
 const pic='data:image/jpeg;base64,'+'B'.repeat(480000);
 s.config.player.portrait=pic;s.config.placeImages={work:pic};
 s.config.cast.guest0.illustration=pic;
 const raw=JSON.stringify(s);
 let text='',count=0,cancelled=false;
 const bridge={
   beginSave(n){text='';count=n;return true;},
   savePart(part){
     assert.ok(part.length<=128*1024&&!/[\uD800-\uDBFF]$/.test(part)&&!/^[\uDC00-\uDFFF]/.test(part));
     text+=Buffer.from(part).toString();return true;
   },finishSave(){return text.length===count;},cancelSave(){cancelled=true;}
 };
 exportSave(s,bridge);assert.equal(text,raw);assert.equal(readSave(text).config.cast.guest0.illustration,pic);
 exportSave(s,bridge,true);
 assert.equal(readSave(text).config.placeImages,undefined);
 assert.equal(text.includes('data:image'),false);assert.equal(s.config.player.portrait,pic);
 assert.equal(cancelled,false);
 const split={key:'x'.repeat(128*1024-9)+'🌿🌱'};
 assert.equal(JSON.stringify(split).charCodeAt(128*1024-1),0xd83c);
 exportSave(split,bridge);assert.deepEqual(JSON.parse(text),split);
 assert.throws(()=>exportSave(s,{...bridge,savePart:()=>false}));assert.equal(cancelled,true);
 assert.equal(saveLimit,96*1024*1024);
});
