import {city,a} from './decision-scene.mjs';
import {familyCards,generateRelative,addRelative} from '../dist/family.js';
import {setGender} from '../dist/names.js';
import {activate} from '../dist/settings.js';
export const mom='guest2',dad='guest3',sis='guest4',bro='guest5';
export function relative(s,role,name,of=a,other=[]){
 const anchor=of==='player'?s.config.player:familyCards(s.config)[Object.keys(s.config.cast).indexOf(of)];
 const card=generateRelative(s.config,anchor,role,name+'-test');
 card.name=name;card.base='work';card.routine='day';
 const next=addRelative(s,{anchor:of==='player'?'player':anchor.worldKey,role,card,address:'apartment',name:name+' Residence',other});
 activate(next.config);return next;
}
export function familyScene(opts={}){
 const s=city({target:1000,count:2,guests:[a],seed:284,...opts});
 const cfg=s.config;cfg.cast[a].name='Kaede Kuroda';cfg.cast[a].age=21;cfg.cast[a].portrait='anowelara';
 cfg.player.age=opts.age||22;setGender(cfg.player,opts.gender||'Male');
 activate(cfg);return s;
}
export function relatives(opts={}){
 let s=familyScene(opts);
 for(const [role,name] of [['mother','Reiko Kuroda'],['father','Shin Kuroda'],['sister','Mio Kuroda'],['brother','Ichiro Kuroda']])
   s=relative(s,role,name);
 return s;
}
