import {core} from './blood.js';
import {blocksRomance,linkPair} from './cast-links.js';
export {linkPair};
import {titleFor} from './relationship-titles.js';
import {seedOf} from './names.js';
import {townOf,townInfo,local} from './locality.js';
import {peerStages,peerOf} from './population.js';

// Contacts start with a neutral prior for scoring possible actions. Only
// real encounters create a connection. A relationship is shared by its two
// participants, while each participant's trust is directional.
const day=1440;
function available(s,id,other){
 const p=s.people[id];
 if(blocksRomance(p,other)||p.dating||p.confessed||p.noRomance||p.relation==='family'||s.config.romance==='off'||s.scene?.newRomance===false)return false;
 if(p.life.peer?.stage>=4&&(s.config.cast[other]?.residentId!==p.life.peer.person||townOf(s.config,s.config.cast[id])!==townOf(s.config,s.config.cast[other])))return false;
 return !Object.entries(p.life.connections||{}).some(([key,r])=>key!==other&&r.stage>=4);
}
// Seeded in both directions. The day roll can change. The underlying
// affinity is constant, so repeated meetings cannot force attraction.
function pairState(s,a,b,r,delta){
 if(delta<0)return 0;
 if(r.stage<3||r.stage>=7)return 1;
 const first=available(s,a,b),second=available(s,b,a);
 if(!first||!second)return 1;
 const seed=s.config.populationSeed;
 const attraction=(one,two)=>r.stage===3?seedOf([seed,'interest',one,two].join('|'))%10:0;
 const initiative=(one,two)=>seedOf([seed,one,two,r.stage,Math.floor(s.time/day)].join('|'))%10;
 return 7|(attraction(a,b)<<4)|(attraction(b,a)<<8)|(initiative(a,b)<<12)|(initiative(b,a)<<16);
}
export function peerExchange(s,a,b,delta){
 const x=s.people[a].life,y=s.people[b].life;
 const r=x.connections?.[b];
 if(!r){linkPair(s,a,b,1);return 1;}
 if(Math.floor(s.time/day)>Math.floor(r.at/day))r.days++;
 r.turns++;r.at=s.time;
 const trust=Math.min(x.contacts[b],y.contacts[a]);
 const gap=Math.abs(s.config.cast[a].age-s.config.cast[b].age);
 const stage=core.ember_peer(r.stage,s.time-r.since,r.turns,r.days,trust,
   Math.min(x.energy,y.energy),gap,pairState(s,a,b,r,delta));
 const next=stage!==r.stage;
 if(next){
   r.since=s.time;r.stage=stage;
   for(const [one,other] of [[a,b],[b,a]]){
     const p=s.people[one];
     if(stage>=5)p.life.partnerId=other;
   }
 }
 Object.assign(y.connections[a],r);
 return next?stage:0;
}
export function peerContext(s,id,privateTurn=true){
 const p=s.people[id],links=p.life.connections,other=p.life.partnerId;
 if(!links||!other||!privateTurn&&p.castTies?.[other]?.quiet)return;
 const card=s.config.cast[other],relationship=peerStages[links[other].stage];
 return {name:card.name,relationship,title:titleFor(relationship,card)};
}
export function checkPeerLinks(s,valid){
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 for(const [id,p] of Object.entries(s.people)){
   const {connections,partnerId,localHistory:h,peer}=p.life;
   if(partnerId!==undefined)valid(typeof partnerId==='string'&&connections?.[partnerId]?.stage>=5&&s.people[partnerId]?.life.partnerId===id);
   const card=s.config.cast[id];
   if(h)valid(card.residentId!==undefined&&Number.isSafeInteger(h.arrived)&&h.arrived>=0&&h.arrived<=s.time&&typeof h.district==='string'&&h.district.length<=500&&
       Number.isInteger(h.skill)&&h.skill>=0&&h.skill<=255&&Number.isInteger(h.morale)&&h.morale>=0&&h.morale<=100&&Number.isInteger(h.rank)&&h.rank>=0&&h.rank<=3);
   if(peer){
      const town=townOf(s.config,card),limit=town===local?s.config.populationTarget:townInfo(s.config,town)?.target;
      valid(card.residentId!==undefined&&peer.person===peerOf(card.residentId)&&peer.person<limit&&positive(peer.stage)&&peer.stage<peerStages.length);
   }
   if(connections===undefined)continue;
   valid(connections&&typeof connections==='object'&&!Array.isArray(connections));
   for(const [other,r] of Object.entries(connections)){
     const match=s.people[other]?.life?.connections?.[id];
     valid(other!==id&&match&&r&&positive(r.stage)&&r.stage<peerStages.length&&positive(r.turns)&&positive(r.days)&&r.days<=r.turns);
     valid(Number.isSafeInteger(r.at)&&Number.isSafeInteger(r.since)&&r.at>=r.since&&r.since>=0&&r.at<=s.time);
     valid(['at','since','turns','days','stage'].every(k=>r[k]===match[k]));
     if(r.stage>=5)valid(partnerId===other);
   }
 }
}
