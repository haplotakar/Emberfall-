import {core,reserve} from './blood.js';

const chunk=4096,parts=reserve(4*chunk),wallet=reserve(3*8);
const channels=['','say','do','think'];
export function segmentText(raw,mode){
 const stream=new Uint32Array(core.memory.buffer,parts,chunk);
 const segments=[];
 let cursor=0,start=0,kind=0;
 function push(to){
   const text=raw.slice(start,to).trim();
   if(text&&kind)segments.push({kind:channels[kind],text});
   start=to+1;
 }
 const flag=Math.max(1,channels.indexOf(mode));
 for(let base=0;base<raw.length;base+=chunk){
    const n=Math.min(chunk,raw.length-base);
    for(let i=0;i<n;i++){
       const code=raw.charCodeAt(base+i);
       stream[i]=code>=40&&code<=42?code:0;
    }
    cursor=core.ember_channels(parts,n,flag,cursor)>>>0;
    if(cursor===0xffffffff)throw Error('Too many nested parentheses.');
    for(let i=0;i<n;i++){
       if(!stream[i])push(base+i);
       else kind=stream[i];
    }
 }
 push(raw.length);
 return segments;
}

const abilities=['','charm','agility','strength','magic','insight'];
export function modifier(skill,title,bonus){
 const ability=Math.max(0,abilities.indexOf(skill));
 const check=title==='Persuasion'?1:/Dexterity|Sleight/.test(title)?2:
   ['Melee','Strength'].includes(title)?3:title==='Magic'?4:title==='Insight'?5:0;
 return core.ember_modifier(ability,check,bonus);
}
export function rollDie(sides,draw,bonus=0,dc=0){
 const word=core.ember_roll(sides,draw,bonus,dc);
 if(!word)throw Error('Invalid die or random value.');
 return {roll:word&255,ok:!!(word&256)};
}
export const health=(hp,change)=>core.ember_health(hp,change);

const sources=['','innate','study','divine','pact','runes'];
export function spellRule(a,species,source,transformed=false,shifting=false){
 const heal=/heal|mend|cure/.test(a);
 const spell=/transform|shapeshift|shift into|true form|spread my wings|become a dragon/.test(a)?1:
    /breath(?:e)? fire|dragon breath/.test(a)?2:/fireball/.test(a)?3:heal?4:0;
 const flags=(species==='Dragon'?1:0)|(transformed?2:0)|(heal?4:0)|(shifting?8:0);
 const rule=core.ember_cast(spell,Math.max(0,sources.indexOf(source)),flags);
 return {expense:rule&255,bonus:(rule>>>8)&15,delay:(rule>>>12)&15,always:!!(rule&65536)};
}
export function payForSpell(s,cost,price){
 const currency=['free','mana','fatigue','coin'].indexOf(cost);
 const a=new Float64Array(core.memory.buffer,wallet,3);
 a[0]=s.mana;a[1]=s.hp;a[2]=s.coins;
 const status=core.ember_charge(wallet,3,currency,price);
 if(status<0)throw Error('Unknown spell cost.');
 if(!status&&currency)s[['','mana','hp','coins'][currency]]=a[currency-1];
 return status;
}
