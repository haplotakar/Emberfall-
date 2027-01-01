import {keepBedrooms} from './bedrooms.js';
import {fold} from './regions.js';

import {playerHome,placeKind,isAddress,residenceType,roleKey} from './map.js';
export {residenceType};

// Private addresses have a front door. Only the player's own household can
// use the shared-home flag from earlier versions of the game.
export const residence=(cfg,key)=>isAddress(cfg,key)&&key!==playerHome(cfg);
export function homeOf(cfg,id){
 if(!cfg?.atlas)return null;
 const mine=playerHome(cfg);
 if(id==='player')return mine;
 const c=cfg.cast?.[id];
 return c?.homeKey&&residence(cfg,c.homeKey)?c.homeKey:c?.resides?mine:null;
}
export const household=(cfg,key)=>key?Object.keys(cfg.cast||{}).filter(id=>homeOf(cfg,id)===key):[];
export function householdLabel(cfg,key){
 if(!isAddress(cfg,key))return '';
 const names=household(cfg,key).map(id=>cfg.cast[id].name);
 if(key===playerHome(cfg))names.unshift('You');
 return names.length?names.join(', '):'No residents assigned';
}
export function moveIn(c,key,mine='home'){
 const next={...c,resides:!!key&&key===mine};
 delete next.homeKey;
 if(key&&key!==mine)next.homeKey=key;
 return next;
}
export function setHousehold(cfg,key,members){
 const selected=new Set(members),mine=playerHome(cfg);
 if(!cfg.atlas||selected.size&&!isAddress(cfg,key))throw Error('Choose a home or apartment first.');
 for(const id of selected)if(!Object.hasOwn(cfg.cast,id))throw Error('Select a character in this world.');
 const cast={...cfg.cast};
 for(const [id,c] of Object.entries(cast)){
   if(selected.has(id))cast[id]=moveIn(c,key,mine);
   else if(c.homeKey===key||key===mine&&c.resides)cast[id]=moveIn(c,null,mine);
   if(c.base===key&&isAddress(cfg,key))cast[id]={...cast[id],base:roleKey(cfg,'work')||''};
 }
 return keepBedrooms(cfg,{...cfg,cast});
}
export function suggestedAddress(cfg,kind,members){
 const names=members.map(id=>(id==='player'?cfg.player:cfg.cast[id])?.name?.trim()).filter(Boolean);
 if(!names.length)return '';
 const what=kind==='apartment'?'Apartment':'Home';
 const owner=names.length===1?names[0]:names.length===2?names.map(n=>n.split(/\s/)[0]).join(' & '):names[0].split(/\s/)[0]+' and friends';
 return Array.from(owner).slice(0,48).join('')+'’s '+what;
}
export function homeContext(cfg,id){
 const key=homeOf(cfg,id);
 if(!key)return;
 const others=household(cfg,key).filter(person=>person!==id).map(person=>cfg.cast[person].name);
 return {name:cfg.locations[key],kind:placeKind(cfg,key),sharedWithPlayer:key===playerHome(cfg),
    housemates:others.length?others.slice(0,8):undefined};
}

// Return null for ordinary speech, {unmapped} when the intended home is
// ambiguous or unknown. Never let an unknown address fall through to the
// generic "home" alias, which belongs to the player.
const housing='(?:home|house|apartment|apt|flat|condo|cottage|villa|place|penthouse|residence|cabin|manor|dorm)';
const possessive=new RegExp('\\b(my|your|our|her|his|their) (?:own )?'+housing+'\\b','i');
const named=new RegExp('\\bs '+housing+'\\b','i');
const mineOrYours=/\b(?:at|to|by|over|visit|towards|outside|inside|around|near) (mine|yours)\b/;
const homeWords=/\b(?:home|house|apartment|apt|flat|condo|cottage|villa|place|penthouse|residence|cabin|manor|dorm|mine|yours|come over|coming over|stop by|drop by|swing by|come round)\b/;
export function homeReference(cfg,line,id,who='player'){
 if(!cfg?.atlas)return null;
 const text=fold(line);
 if(!homeWords.test(text))return null;
 const speaker=who==='npc'?id:'player',listener=who==='npc'?'player':id;
 const address=person=>{
   const key=homeOf(cfg,person);
   const owner=cfg.cast[person]?.name;
   return key?{key,name:cfg.locations[key]}:{unmapped:owner?(owner.slice(0,54)+'’s home'):'Home address'};
 };
 // Explicit labels win over abbreviations, even when two people share a
 // first name. A label like "My apartment" still depends on the speaker.
 const label=Object.entries(cfg.locations).filter(([k,v])=>isAddress(cfg,k)&&fold(v)&&(' '+text+' ').includes(' '+fold(v)+' ')).sort((a,b)=>b[1].length-a[1].length)[0];
 if(label&&!possessive.test(fold(label[1]))&&!/^(home|house|apartment|flat|cottage|residence)$/.test(fold(label[1])))return {key:label[0],name:label[1]};
 const byName=named.exec(text);
 if(byName){
   const prefix=' '+text.slice(0,byName.index).trim();
   const people=Object.entries({player:cfg.player,...cfg.cast}).map(([key,c])=>[key,fold(c?.name)]);
   const matches=people.filter(([,name])=>name&&prefix.endsWith(' '+name));
   const owners=matches.length?matches:people.filter(([,name])=>name&&prefix.endsWith(' '+name.split(' ')[0]));
   if(owners.length===1)return address(owners[0][0]);
   if(owners.length>1||/\b(?:at|to|outside|by|visit|in|toward|near|inside) \S+(?: \S+)?$/.test(prefix))return {unmapped:'Home address'};
 }
 const direct=(possessive.exec(text)||mineOrYours.exec(text))?.[1];
 if(direct){
   if(direct==='my'||direct==='mine')return address(speaker);
   if(direct==='your'||direct==='yours')return address(listener);
   if(direct==='our'&&playerHome(cfg)&&homeOf(cfg,id)===playerHome(cfg))return address('player');
   return {unmapped:'Home address'};
 }
 // The word “home” follows the speaker after a move, even if a former
 // address is still literally named Home.
 if(/\b(?:go|going|head|heading|come|coming|walk|walking|ride|drive|fly|return|get|stay|at)(?: back)? home(?=$| (?:now|today|later|tonight|tomorrow|with|together|soon|by|at|after|before|for|to|and)\b)/.test(text))return address(speaker);
 // Bare invitations refer to a home. "Stop by the café" has its own destination.
 if(/\b(?:come over|coming over|stop by|drop by|swing by|come round)(?=$| (?:please|now|later|today|tomorrow|tonight|for|after|before|in \d|at (?:\d|noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)))/.test(text)){
   return address(/\bi (?:m |ll |am |will |could |can |want to )?(?:come over|coming over|stop by|drop by|swing by|come round)\b/.test(text)?listener:speaker);
 }
 return null;
}
