import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {scenerySets,sceneryTitles,sceneryFile} from '../dist/scenery.js';
import {autoScenery,setScenery,chosenScenery} from '../dist/scenery-pick.js';
import {generateWorld,fillWorld} from '../dist/geography.js';
import {blankConfig,sceneFile} from '../dist/settings.js';
import {roomDefaults,editRoom} from '../dist/rooms.js';
import {savePlace,removePlace} from '../dist/map-changes.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {readSave} from '../dist/store.js';

const world=(preset='modern',answers={})=>{
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',home:'An apartment',household:'I live alone',job:'University studies as an adult',people:'Nobody yet',...answers}));
 cfg.player.name='Ren';cfg.populationTarget=0;cfg.encounters='off';
 return cfg;
};
const story=cfg=>buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time:'17:45',place:'home',guests:[]});

test('256 different local backgrounds are available to new and old maps',()=>{
 const images=new Set();
 for(const set of Object.values(scenerySets)){
   assert.equal(Object.keys(set.items).length,16);
   for(const id of Object.keys(set.items)){
     const data=readFileSync(new URL('../dist/'+sceneryFile(id),import.meta.url));
     assert.match(data.toString('ascii',0,12),/^RIFF[\s\S]{4}WEBP$/);
     assert.equal(data.toString('ascii',12,16),'VP8 ');
     const w=data.readUInt16LE(26),h=data.readUInt16LE(28);
     assert.ok(w>=350&&h>=195&&w/h>1.68&&w/h<1.9,id);
     images.add(createHash('sha256').update(data).digest('hex'));
   }
 }
 assert.equal(images.size,256);assert.equal(Object.keys(sceneryTitles).length,256);
 for(const bad of ['constructor','../art/other','__proto__',[],null,{},'https://example.org'])assert.equal(sceneryFile(bad),'');
 for(const preset of ['fantasy','isekai','modern','arcane']){
   const cfg=world(preset);
   for(const key of Object.keys(cfg.locations)){
     for(const [id,title] of roomDefaults(cfg,key)){
       const a=sceneFile(cfg,key,id,title);
       assert.match(a,/^\.\/art\/bg-[a-z]+\.webp$/);
       assert.equal(a,sceneFile(structuredClone(cfg),key,id,title));
     }
   }
 }
 assert.equal(sceneFile({preset:'modern'},'tavern'),'./art/moderntavern.webp');
});
test('pictures reflect local architecture, names, room type and setting',()=>{
 const jp=world(),us=world('modern',{country:'United States',city:'Seattle'});
 assert.equal(autoScenery(jp,'home'),'jflat');assert.equal(autoScenery(us,'home'),'apt');
 assert.equal(autoScenery(jp,'home','main','Living room'),'jlounge');
 assert.equal(autoScenery(jp,'home','kitchen','Kitchen'),'jkitchen');
 assert.equal(autoScenery(us,'home','kitchen','Kitchen'),'kitchen');
 assert.equal(autoScenery(jp,'work','lecture'),'lecture');
 assert.equal(autoScenery(jp,'work','library'),'schoolibrary');
 const sample=(cfg,name,kind='landmark')=>{
   const added=savePlace(cfg,'',{name,kind});
   return autoScenery(added.cfg,added.key);
 };
 for(const [name,id] of [['Crystal Lake','lake'],['Shopping Arcade','streetmall'],['Game Arcade','arcade'],['Rainy Night Café','roast'],['Taiyo High School','campus'],['The Moon Art Studio','art'],['Starry Movie Theater','cinema'],['North Bus Station','busstop'],['Meiji Shrine','shrine']])assert.equal(sample(jp,name),id,name);
 assert.equal(sample(jp,'Peony Clinic','work'),'clinic');
 assert.equal(sample(world('fantasy'),'Royal Forge'),'forge');
 assert.equal(sample(world('arcane'),'Hidden Station'),'platform');
 const sky=world('isekai',{land:'A kingdom in the clouds'});
 assert.equal(autoScenery(sky,'docks'),'skyport');
 const custom=editRoom({config:jp},'home','',{title:'Piano practice',description:'I can see the beach from here.'});
 assert.equal(autoScenery(custom.cfg,'home',custom.room),'piano');
});
test('explicit room choices, library covers, generated images and automatic fallbacks survive backup',()=>{
 const cfg=world(),s=story(cfg);
 s.config=setScenery(setScenery(s.config,'home','','canal'),'home','kitchen','pantry');
 const save=readSave(JSON.stringify(s));
 assert.equal(chosenScenery(cfg,'home'),undefined);
 assert.equal(sceneFile(save.config,'home','kitchen'),sceneryFile('pantry'));
 assert.equal(sceneFile(save.config,'home','bath'),sceneryFile('canal'));
 const rebuilt=generateWorld(structuredClone(save.config),save.config.answers);
 assert.equal(sceneFile(rebuilt,'home','kitchen'),sceneryFile('pantry'));
 const custom={...save.config,placeImages:{home:'data:image/webp;base64,AAAA'}};
 assert.equal(sceneFile(custom,'home'),sceneryFile('canal'));
 const restored=setScenery(custom,'home','','');
 assert.equal(sceneFile(restored,'home'),custom.placeImages.home);
 assert.equal(sceneFile(restored,'home','kitchen'),sceneryFile('pantry'));
 assert.equal(sceneFile(setScenery(restored,'home','kitchen',''),'home','kitchen'),custom.placeImages.home);
 for(const bad of [{home:{main:'../../token'}},{missing:{main:'apt'}},{home:{fake:'bed'}},{home:['bed']},{home:{main:['bed']}}]){
   const broken=structuredClone(save);broken.config.atlas.scenery=bad;
   assert.throws(()=>readSave(JSON.stringify(broken)));
 }
});
test('deleted and reused slots never inherit old room or place artwork',()=>{
 const place=savePlace(world(),'',{name:'Bay House',kind:'home'});
 const {room,cfg}=editRoom({config:place.cfg},place.key,'',{title:'Den'});
 const picked=setScenery(setScenery(cfg,place.key,'','sky'),'site1',room,'music');
 const removed=editRoom({config:picked},place.key,room,null);
 const reused=editRoom({config:removed.cfg},place.key,'',{title:'Quiet room'});
 assert.equal(reused.room,room);
 assert.equal(chosenScenery(reused.cfg,place.key,room),undefined);
 assert.equal(chosenScenery(picked,place.key,room),'music');
 const noHouse=removePlace(picked,place.key);
 assert.equal(noHouse.atlas.scenery?.[place.key],undefined);
 const book=savePlace(noHouse,'',{name:'Blue Bookshop',kind:'market'});
 assert.equal(book.key,place.key);assert.equal(autoScenery(book.cfg,book.key),'bookshop');
});
