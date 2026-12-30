import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {advance} from '../dist/world.js';
import {play} from '../dist/engine.js';
import {readSave} from '../dist/store.js';
export const a='guest0',b='guest1';
export function city(opts={}){
 const {preset='modern',count=2,time='11:00',guests=[],relation='friend',romance='natural',dynamic='organic'}=opts;
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Shinjuku',people:'Nobody yet',household:'I live alone'}));
 if(opts.target)cfg.populationTarget=opts.target;
 if(opts.seed!=null)cfg.populationSeed=opts.seed;
 cfg.player.name='Ren';cfg.encounters='off';cfg.dice='story';cfg.romance=romance;
 for(let n=0;n<count;n++)cfg.cast['guest'+n]={...extraPerson(n%3),sharedNumber:['modern','arcane'].includes(cfg.preset)&&opts.numbers!==false,name:['Kaede','Faye','Jin','Nao'][n]||'Character '+n,
    role:['Ceramics student','Botanist','Accountant','Cook'][n%4],
    interest:['glazing teapots','growing flowers','logic puzzles','baking bread'][n%4],
    base:'work',routine:['day','home','late','traveler'][n%4],goal:['social','rest','duty','income'][n%4],
    route:'nia',resides:false,relation:n?'friend':relation,style:n?'Gentle':'Wry',dere:n?'Dandere':'Tsundere',mainCharacter:!!opts.main&&n===0};
 return buildScene(cfg,{...sceneDefaults(cfg),kind:'daily',time,place:'home',guests,romance,dynamic,focus:Object.keys(cfg.cast)},null,true);
}
export const saved=s=>readSave(JSON.stringify(s));
export const until=(s,t)=>advance(s,t-s.time,false);
export const npc=(s,id=a)=>s.people[id];
export const log=(s,id=a)=>npc(s,id).life.decisions;
export const text=(s,words,ai=true,id=a)=>play(s,{sms:{id,text:words}},()=>.9,ai);
export const say=(s,words,ai=true,id=a)=>play(s,{text:words,target:id},()=>.9,ai);
export const context=result=>JSON.parse(result.requests[0].prompt[1].content);
export const open=(s,ai=true)=>play(s,{lead:{...s.outreach,outreach:true}},()=>.9,ai);
