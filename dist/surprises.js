// Optional, inexpensive gifts from NPC savings. A shop visit only offers
// the opportunity. Nothing is charged to the player or a model account.
import {dayNo,lifeEntries,keepMilestone,due} from './life-story.js';
import {seedOf} from './names.js';
import {placeKind} from './map.js';
import {knownToPlayer} from './connections.js';
import {localAmount,moneyInfo} from './regions.js';

const goods=[
 ['strawberry cake',3,/\bstrawberry (?:short)?cakes?\b/i],
 ['a box of chocolates',2,/\bchocolates?\b/i],
 ['a slice of cake',2,/\b(?:cheesecake|cakes?)\b/i],
 ['a bag of coffee beans',2,/\bcoffee\b/i],
 ['a tin of tea',2,/\b(?:green |black |herbal )?tea\b/i],
 ['a box of cookies',2,/\b(?:cookies|biscuits)\b/i],
 ['a loaf of bread',1,/\bbread\b/i],
 ['a small bouquet',2,/\b(?:flowers?|roses|lilies|tulips)\b/i],
 ['a notebook',2,/\b(?:notebooks?|journals?)\b/i],
 ['a bookmark',1,/\b(?:books?|reading|novels?)\b/i]
];
export function suitableGift(entries){
 const safe=entries.filter(e=>['favorite','avoid'].includes(e.kind));
 for(const item of safe){
   if(item.kind!=='favorite'||/\b(?:not|except|only|but|allerg\w*|without|avoid|hate|dislike|can't|never|no longer|used to)\b/i.test(item.text))continue;
   const index=goods.findIndex(([, ,pattern])=>pattern.test(item.text));
   if(index===-1)continue;
   const food=index<7;
   if(safe.some(e=>e.kind==='avoid'&&(food||goods[index][2].test(e.text))))continue;
   return {label:goods[index][0],cost:goods[index][1],source:item.key};
 }
}
const comfortable=p=>p?.met&&knownToPlayer(p)&&p.trust>=48&&!p.spaceRequested&&p.anger<10&&
    (p.dating||p.trust>=66||['partner','family','friend'].includes(p.relation));
export function buySurprise(s,id,place){
 if(!s.lifeOptions?.gifts||!place||!['market','tavern'].includes(placeKind(s.config,place)))return;
 const p=s.people[id],c=s.config.cast[id],day=dayNo(s.time);
 if(!comfortable(p)||p.surprise||p.life?.loan||!p.life||p.life.energy<20||!c||
    s.time-(p.surpriseAt??-100000)<14*1440||s.time-(s.lastSurprise??-100000)<3*1440)return;
 const album=lifeEntries(s,id);
 const idea=suitableGift(album.filter(e=>s.time-e.time>=1440));
 if(!idea)return;
 const source=album.find(e=>e.key===idea.source);
 if(!source||p.life.money<idea.cost+12||placeKind(s.config,place)==='tavern'&&idea.label.match(/bookmark|notebook|bouquet/))return;
 const worried=p.heart?.moments?.some(m=>['slight','broken'].includes(m.kind)&&!m.softened&&s.time-m.at<4320);
 if(worried)return;
 const special=album.some(e=>due(e,s.time));
 const chance=(p.dating?14:6)+(/service|gift|details/i.test(c.temperament?.care||c.care)?18:0)+Math.floor((p.trust-45)/5);
 if(!special&&seedOf(id+':'+day+':'+idea.source+':'+s.config.populationSeed)%100>=chance)return;
 const factor=moneyInfo(s.config).factor;
 p.life.money=(localAmount(s.config,p.life.money)-localAmount(s.config,idea.cost))/factor;
 p.surprise={...idea,bought:s.time,why:source.text,day:dayNo(source.time),where:(s.config.locations?.[place]||'the shops').slice(0,95)};
 p.surpriseAt=s.time;s.lastSurprise=s.time;
 keepMilestone(s,id,'gift','I picked out '+idea.label+' after remembering a conversation from Day '+p.surprise.day+'.');
 return p.surprise;
}
export function considerSurprises(s,activity,here){
 if(!s.lifeOptions?.gifts||![750,1125,1220].includes(s.time%1440))return;
 for(const [id,p] of Object.entries(s.people)){
    if(p.surprise&&s.time-p.surprise.bought>=7*1440)delete p.surprise;
    if(!comfortable(p)||here.includes(id)||p.surprise||p.visit?.until>s.time)continue;
    const [,place,task]=activity(id,s.time,s);
    if(/(?:asleep|working|duty|serving|teaching|on the way|traveling|class|studying)/i.test(task))continue;
    if(buySurprise(s,id,place))break;
 }
}
export function offerable(s,id,here){
 const p=s.people[id];
 return !!(s.lifeOptions?.gifts&&p?.surprise&&comfortable(p)&&!s.trip&&!s.invite&&!s.pendingCheck&&!s.phone?.active&&
    s.time-p.surprise.bought<7*1440&&here.length===1&&here[0]===id);
}
export function giftContext(s,r,privateTurn){
 if(r.channel||!privateTurn||!offerable(s,r.id,r.witnesses))return;
 const g=s.people[r.id].surprise;
 return {bought:g.label,reason:g.why,rememberedFrom:'Day '+g.day,where:g.where,
    status:'Still yours. If appropriate, offer it privately. Let the player accept or decline using the gift button.'};
}
export function decideGift(s,id,accept,here,add,memory){
 if(!offerable(s,id,here))throw Error('Wait for a quiet moment together.');
 const p=s.people[id],g=p.surprise,name=s.config.cast[id].name;
 delete p.surprise;
 const line=accept?name+' gives you '+g.label+'.':name+' puts the gift away.';
 add(s,'event',line,{literal:true});
 const detail=accept?'The player accepted '+g.label+' from me.':'The player passed on '+g.label+'.';
 memory(s,id,detail,'private');
 keepMilestone(s,id,'gift',detail);
 if(accept){
   const shelf=s.keepsakes??=[];
   shelf.unshift({time:s.time,from:id,label:g.label});shelf.length=Math.min(50,shelf.length);
 }
}
export function validGifts(s,actor){
 const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=s.time;
 const item=e=>e&&goods.some(g=>e.label===g[0]);
 return (s.lastSurprise==null||time(s.lastSurprise))&&
 (s.keepsakes==null||Array.isArray(s.keepsakes)&&s.keepsakes.length<=50&&s.keepsakes.every(e=>item(e)&&time(e.time)&&actor(e.from)))&&
 Object.values(s.people).every(p=>{
    const g=p.surprise;
    return (p.surpriseAt==null||time(p.surpriseAt))&&(g==null||item(g)&&time(g.bought)&&Number.isInteger(g.day)&&g.day>0&&
      typeof g.why==='string'&&g.why.length<=320&&typeof g.where==='string'&&g.where.length<=95&&Number.isInteger(g.cost)&&g.cost>0&&g.cost<=3);
 });
}
