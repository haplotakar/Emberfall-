import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,saved} from './decision-scene.mjs';
import {registry,resident} from '../dist/residents.js';
import {activePopulation,advancePopulation,arrivalTime} from '../dist/population.js';
import {styleFor,nameStyles,diceFor,nameIdeas,familyOrder} from '../dist/names.js';
import {nameData} from '../dist/name-data.js';
import {generateRelative,generateAcquaintance} from '../dist/family.js';
import {addTown,townChoices} from '../dist/towns.js';
import {blankConfig} from '../dist/settings.js';

const names=(s,n)=>{
 const lookup=registry(s);
 return Array.from({length:n},(_,id)=>lookup(id).name);
};
const japanese=new Set(nameData.JP[3].split(/\s+/));
test('a 50,000-person Tokyo register spreads names out, stays mostly local, and is independent of turn order',()=>{
 const s=city({target:50000,count:0,seed:311}),pop=activePopulation(s);
 assert.equal(pop.count,45000);
 const first=names(s,pop.count),frequency=new Map();
 for(const k of first)frequency.set(k,(frequency.get(k)||0)+1);
 assert.ok(frequency.size>43000);
 assert.ok(Math.max(...frequency.values())<10);
 assert.ok(first.filter(n=>japanese.has(n.split(' ').at(-1))).length>36000);
 assert.equal(pop.namesFrom,0);
 for(const id of [65,22,882,9104,36002,44999])assert.equal(resident(s,id).name,first[id]);
 const next=saved(s);
 next.config.cast={};next.config.player.name='Akari';
 assert.deepEqual(names(next,pop.count),first);
 assert.notEqual(names(city({target:50000,count:0,seed:443}),1)[0],first[0]);
 // The earlier selection algorithm is required to reproduce 0.3.35 strangers.
 delete pop.namesFrom;
 const old=names(s,pop.count);
 assert.deepEqual(old.slice(0,4),['Mio Fujimoto','Nanami Shibata','Rina Hayashi','Rin Nakamura']);
 assert.equal(new Set(old).size,966);
});
test('the name list boundary follows the first new arrival, including after saving and reloading',()=>{
 const s=city({target:1000,seed:760});
 const p=activePopulation(s);
 delete p.namesFrom;
 const start=p.count,first=names(s,start),end=arrivalTime(p,start+15);
 advancePopulation(s,end);s.time=end;
 assert.equal(p.namesFrom,start);assert.ok(p.count>start);
 assert.deepEqual(names(s,start),first);
 const reloaded=saved(s);
 const current=names(reloaded,p.count);
 assert.deepEqual(current,names(s,p.count));
 assert.ok(current.slice(start).some(n=>japanese.has(n.split(' ').at(-1))));
 for(const x of [-1,1,p.count+1,'900',3.5]){
    const bad=structuredClone(s);
    bad.population.namesFrom=x;
    assert.throws(()=>saved(bad));
 }
});
test('the country on a second city controls the register, local relatives, order and manual name styles',()=>{
 for(const preset of ['arcane','modern']){
    const s=city({preset,count:1,seed:11,target:1000}),cfg=s.config;
    const result=addTown(cfg,{name:'Seoul',country:'South Korea',minutes:180,target:2000});
    assert.equal(result.cfg.atlas.country,'Japan');
    assert.equal(cfg.atlas.towns,undefined);
    assert.ok(townChoices(cfg,'South Korea').includes('Seoul'));
    s.config=result.cfg;s.place=result.arrival;delete s.room;
    assert.match(s.config.atlas.towns.town1.region,/South Korea/);
    const home={...s.config.cast.guest0,town:'town1',name:'Min-ji Kwon',gender:'Female',age:24};
    const mother=generateRelative(s.config,home,'mother','mom');
    assert.equal(styleFor(s.config,mother),'KR');assert.equal(mother.town,'town1');
    assert.match(mother.name,/ Kwon$/);
    const local=new Set(nameData.KR[1].split(/\s+/));
    const friends=Array.from({length:200},(_,i)=>generateAcquaintance(s.config,home,'Male','peer'+i));
    assert.ok(friends.filter(c=>local.has(c.name.split(' ')[0])).length>99);
    assert.equal(styleFor(s.config,{base:result.arrival}),'KR');
    assert.match(nameStyles(s.config,home).world,/Korean/);
    assert.ok(names(s,250).filter(n=>n.includes('-')).length>210);
    assert.equal(saved(s).config.atlas.towns.town1.country,'South Korea');
    s.config.atlas.towns.town1.country='<bad>';assert.throws(()=>saved(s));
    assert.throws(()=>addTown(cfg,{name:'Shore',country:'<bad>'}));
    const parent={...home,town:'local',name:'Kuroda Kaede'};
    assert.deepEqual(familyOrder(cfg,parent),{first:true,family:'Kuroda'});
    assert.match(generateRelative(cfg,parent,'brother','sibling').name,/^Kuroda /);
    const firstOnly={...parent,name:'Kaede'};
    const surname=role=>generateRelative(cfg,firstOnly,role,'key-'+role).name.split(' ').at(-1);
    assert.equal(surname('mother'),surname('father'));assert.equal(surname('sister'),surname('father'));
    assert.equal(firstOnly.name,'Kaede');
    assert.equal(styleFor(cfg,{species:'Elf'},'ancestry'),'spirit');
 }
 const fantasy=city({preset:'fantasy',count:1});
 assert.throws(()=>addTown(fantasy.config,{name:'Seoul',country:'South Korea'}));
});
test('all display choices have full names for each gender, without losing manual or fantasy choices',()=>{
 const cfg=blankConfig('modern'),styles=nameStyles(cfg);
 assert.ok(Object.keys(styles).length>=30);
 for(const code of Object.keys(styles))for(const gender of ['Male','Female']){
    const six=nameIdeas(cfg,{gender},code,'full',diceFor(code+gender));
    assert.equal(new Set(six).size,6);
    assert.ok(six.every(n=>n.length<=42&&!/undefined|<|>/.test(n)&&n.split(' ').length===2));
 }
 assert.equal(styleFor({preset:'modern',atlas:{country:'Ireland'}}),'IE');
 assert.equal(styleFor({preset:'modern',atlas:{country:'Czechia'}}),'CZ');
 assert.equal(styleFor({preset:'fantasy'}),'realm');
});
