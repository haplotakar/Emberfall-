// Round-trip and differential tests against an extracted regular Android build.
// Synthetic characters only. No calls to an AI provider, network or handset.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {city} from './decision-scene.mjs';
import {demo} from './legacy.mjs';
const source=process.argv[2];
if(!source)throw Error('Supply the directory extracted from the regular Emberfall APK.');
async function engine(root){
 const js=name=>import(pathToFileURL(resolve(root,name+'.js')));
 const e=await js('engine');
 return {...e,...await js('shared-choices'),...await js('peer-bonds'),...await js('geography'),
    ...await js('recall'),...await js('finance'),...await js('commitments')};
}
const old=await engine(source),blood=await engine(new URL('../dist/',import.meta.url).pathname);
function same(a,b,path){
 if(isDeepStrictEqual(a,b))return;
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
        assert.ok(Object.hasOwn(a,k)&&Object.hasOwn(b,k),path+'.'+k+' missing');
        same(a[k],b[k],path+'.'+k);
    }
 }
 assert.fail(path+' differed. '+String(a).slice(0,130)+' vs '+String(b).slice(0,130));
}
let seed=0xffbd5382;
const take=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>5)%n;
const pick=a=>a[take(a.length)];
const texts=['Hi','*','(',')','*a*','(x)','   ','\n','café','𠮷','❄','💐','“Yes”','猫','Anna','\u0308','/do','/think'];
const prefix=['','/me ','/do ','/think ','/say ','/roll ','/go ','/wait '];
const corpus=['(my private thought) *I wave.* Hello.',')'.repeat(4154),
    '💐'.repeat(2047)+'*(a (secret) *x* ' + '🌈'.repeat(2145)+')wait* hi',
    'a'.repeat(4095)+'('+'b'.repeat(8193)+')hi', '('.repeat(4187)+')'.repeat(4187)];
for(let n=0;n<5000;n++)corpus.push(pick(prefix)+Array.from({length:take(80)},()=>pick(texts)).join(''));
for(const [i,line] of corpus.entries())for(const mode of ['say','do','think']){
 assert.deepEqual(blood.interpret(line,mode),old.interpret(line,mode),'channel '+i);
 assert.equal(blood.addressedDraft(line,mode,true),old.addressedDraft(line,mode,true),'address '+i);
}
const base=city({count:2,target:1031,seed:42,guests:['guest0','guest1'],main:true});
const modes=old.transportModes;
let routes=0;
for(const cfg of [null,base.config])for(const from of ['home','market','tavern','work','docks','park','veil','landmark'])
for(const to of ['home','market','tavern','work','docks','park','veil','landmark'])for(const mode of modes){
 assert.equal(blood.travelTime(cfg,from,to,mode),old.travelTime(cfg,from,to,mode));routes++;
}
const a='guest0',b='guest1',topics=['food','music','news','work','story','paths'].map(t=>[t]);
const possible=[...topics.flat(),'practice','challenge','show','vent','advice','meeting','rest'];
const activeKeys=[10,11,24,32,51,101,119,125,136,204,212,234];
const m=structuredClone(base);
m.time=8500;
for(let i=0;i<4500;i++){
  for(const [id,friend] of [[a,b],[b,a]]){
     const l=m.people[id].life;
     l.contacts[friend]=38+take(60);l.energy=take(100);
     l.encounters=Array.from({length:take(6)},()=>({topic:pick(possible)}));
     l.decisions={skills:{},goal:{field:pick([2,3,5,10,12,23])},active:{}};
     const d=l.decisions;
     if(take(2)){d.latest=pick(activeKeys);d.completedAt=m.time-take(1800);}
     for(const k of activeKeys){
       if(take(2))d.active[k]={step:take(6),time:m.time-take(5300),snag:!take(5)};
       if(take(2))d.skills[Math.floor(k/10)]=take(75);
     }
  }
  const args=[m,a,b,seed,take(6),topics];
  same(old.chooseExchange(...args),blood.chooseExchange(...args),'pair '+i);
}
for(let i=0;i<2400;i++){
 const scene=structuredClone(base);
 scene.config.populationSeed=seed;
 const now=scene.time=1440*(110+take(300)),stage=1+take(7);
 for(const [id,other] of [[a,b],[b,a]]){
   const p=scene.people[id];
   p.life.energy=take(80)+15;p.life.contacts[other]=take(2)?80:40+take(60);
   p.life.connections={[other]:{at:now-1450,days:6,turns:14,since:now-take(120)*1440,stage}};
   p.noRomance=!take(12);
 }
 const copy=structuredClone(scene),delta=take(10)-1;
 const ans=old.peerExchange(scene,a,b,delta),got=blood.peerExchange(copy,a,b,delta);
 assert.equal(ans,got,'peer stage '+i);same(scene.people,copy.people,'peer record '+i);
}
const initial=demo();
let turns=0;
function play(s,turn,n){
 const control=old.stageTurn(structuredClone(s),turn,()=>n);
 const port=blood.stageTurn(structuredClone(s),turn,()=>n);
 same(control,port,'turn '+turn.text+' '+n);turns++;
 if(control.waiting){
   const value=Math.round(1+19*n);
   same(old.resolveCheck(control.s,value),blood.resolveCheck(port.s,value),'manual die '+value);
   turns++;
 }
}
for(const source of ['divine','innate','runes','study','pact','custom'])for(const cost of ['free','mana','fatigue','coin']){
 const s=structuredClone(initial);s.config.laws={...s.config.laws,source,cost};
 s.config.dice='ask';s.hp=6;s.mana=110;s.config.player.species='Dragon';s.config.player.maxMana=50000;
 for(const text of ['*I cast a healing spell*','*I cast fireball*','*I transform*','*I breathe fire*','*I cast light*'])
    for(const n of [0,.999])play(s,{text},n);
}
for(const skill of ['strength','agility','insight','charm','magic']){
 const s=structuredClone(initial);s.config.player.skill=skill;s.config.dice='ask';
 for(const text of ['*I leap over a fence*','*I sneak past a guard*','*I lift the heavy crate*',
     '*I bluff with a story*','*I cast light*','/roll d100','*I rest for two hours*',
     '*I wave* Did you see the stars? (No one knows.)','(I want to tell them.)']){
     play(s,{text},.39);
 }
}
console.log(JSON.stringify({parsed:corpus.length*3,whispers:corpus.length*3,routes,conversations:4500,relationships:2400,turns}));
