import test from 'node:test';
import assert from 'node:assert/strict';
import {presets,portraitKeys,classicFaces} from '../dist/settings.js';
import {catalog,newFaces,findFaces,forWorld,favoriteKeys} from '../dist/face-catalog.js';
import {writeCharacter,readCharacter,openCharacter} from '../dist/card-file.js';
import {dressed} from '../dist/wardrobe.js';
import {city,a,saved} from './decision-scene.mjs';
import {readSave} from '../dist/store.js';

const all=catalog(classicFaces,presets);
test('Every portrait is available once per world and original keys retain their order',()=>{
 assert.equal(newFaces.length,96);
 assert.equal(all.length,129);
 assert.deepEqual(classicFaces,portraitKeys.slice(0,33));
 assert.equal(new Set(portraitKeys).size,129);
 assert.ok(newFaces.every(p=>/^face-[a-z]+\d\d$/.test(p.key)&&p.name&&p.detail&&p.tags));
 for(const set of new Set(newFaces.map(p=>p.set))){
   for(const gender of ['Female','Male'])assert.equal(findFaces(all,{set,gender}).length,8);
 }
 for(const preset of Object.keys(presets)){
   const keys=forWorld(all,preset).map(p=>p.key);
   assert.equal(keys[0],'ribbon');
   assert.deepEqual(keys.sort(),[...portraitKeys].sort());
 }
 assert.equal(forWorld(all,'modern')[1].set,'city');
 assert.equal(forWorld(all,'fantasy')[1].set,'wild');
});
test('Combine multiword search, theme, gender and private favorites without injecting paths',()=>{
 const hits=filter=>findFaces(all,filter).map(x=>x.key);
 assert.deepEqual(hits({text:'red ribbon blonde half-elf',gender:'Female',set:'wild'}),['face-wild10']);
 assert.deepEqual(hits({text:'blond    BLUE'}).includes('face-wild10'),true);
 assert.deepEqual(hits({text:'silver hair blue eyes',set:'heart'}),['face-heart06']);
 assert.deepEqual(hits({text:'fox',gender:'Male'}),['face-wild06']);
 assert.deepEqual(hits({text:'elf'}).includes('face-guild04'),true);
 const favorites=favoriteKeys(all,JSON.stringify(['ribbon','../../image','face-heart06','ribbon','https://example.invalid/face',null]));
 assert.deepEqual(hits({set:'saved',gender:'Male',favorites}),['face-heart06']);
 for(const bad of [null,'[','0','{}','"ribbon"'])assert.deepEqual(favoriteKeys(all,bad),[]);
});
test('Card and scene round trips keep built-in portrait keys and outfit art separate',async()=>{
 const s=city({target:2000,guests:[a]});
 const c=s.config.cast[a],player=s.config.player;
 const original=writeCharacter(c);
 player.portrait='face-guild01';
 for(const p of newFaces){
   c.portrait=p.key;
   const str=writeCharacter(c);
   assert.ok(!str.includes('data:image'));
   const result=await openCharacter({text:async()=>str,size:str.length},()=>assert.fail('decoded an asset ID'));
   assert.equal(result.portrait,p.key);
   assert.deepEqual({...result,portrait:''},{...readCharacter(original),portrait:''});
 }
 const valid=saved(s);
 assert.equal(valid.config.cast[a].portrait,c.portrait);
 assert.equal(valid.config.player.portrait,player.portrait);
 const thumb='data:image/webp;base64,QQ==';
 player.outfits={day:{name:'Tea',portrait:thumb}};
 assert.equal(dressed(s,'player','day').portrait,thumb);
 assert.equal(dressed(s,'player','base').portrait,player.portrait);
 for(const bad of ['face-a0','face-wild17','../face-city01','face-wild10.webp','https://example.invalid/face-city01']){
   assert.throws(()=>writeCharacter({...c,portrait:bad}));
   valid.config.player.portrait=bad;
   assert.throws(()=>readSave(JSON.stringify(valid)));
 }
});
