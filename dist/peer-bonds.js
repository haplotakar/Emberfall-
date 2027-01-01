import {blocksRomance,linkPair} from './cast-links.js';
export {linkPair};
import {titleFor} from './relationship-titles.js';
import {validContacts,validTownStory} from './town-links.js';
import {seedOf} from './names.js';
import {townOf,townInfo,local} from './locality.js';
import {peerStages,peerOf} from './population.js';

// Contacts start with a neutral prior for scoring possible actions. Only
// real encounters create a connection. A relationship is shared by its two
// participants, while each participant's trust is directional.
const day=1440;
const stageGaps=[0,1,4,14,12,90,45];
const oldEnough=(r,t)=>t-r.since>=day*stageGaps[r.stage];
function available(s,id,other){
 const p=s.people[id];
 if(blocksRomance(p,other)||p.dating||p.confessed||p.noRomance||p.relation==='family'||s.config.romance==='off'||s.scene?.newRomance===false)return false;
 if(p.life.peer?.stage>=4&&(s.config.cast[other]?.residentId!==p.life.peer.person||townOf(s.config,s.config.cast[id])!==townOf(s.config,s.config.cast[other])))return false;
 return !Object.entries(p.life.connections||{}).some(([key,r])=>key!==other&&r.stage>=4);
}
function willing(s,id,other,r){
 const p=s.people[id],friend=s.people[other];
 if(!available(s,id,other)||p.life.energy<20||p.life.contacts[other]<70||friend.life.contacts[id]<70)return false;
 if(r.stage===3){
   if(Math.abs(s.config.cast[id].age-s.config.cast[other].age)>12)return false;
   // Repetition cannot force anyone into romance. Some pairs will always
   // prefer this friendship as it is, no matter how much they see each other.
   if(seedOf([s.config.populationSeed,'interest',id,other].join('|'))%10>=3)return false;
 }
 return seedOf([s.config.populationSeed,id,other,r.stage,Math.floor(s.time/day)].join('|'))%10<4;
}
export function peerExchange(s,a,b,delta){
 const x=s.people[a].life,y=s.people[b].life;
 const r=x.connections?.[b];
 if(!r){linkPair(s,a,b,1);return 1;}
 if(Math.floor(s.time/day)>Math.floor(r.at/day))r.days++;
 r.turns++;r.at=s.time;
 const trust=Math.min(x.contacts[b],y.contacts[a]);
 let stage=r.stage;
 if(delta>=0&&oldEnough(r,s.time)){
   if(stage===1&&r.turns>=3&&trust>=42)stage=2;
   else if(stage===2&&r.days>=5&&r.turns>=9&&trust>=62)stage=3;
   else if(stage>=3&&stage<7&&willing(s,a,b,r)&&willing(s,b,a,r))stage++;
 }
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
   valid(validContacts(s,id));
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
     valid(validTownStory(s,id,other,r.townStory,match.townStory));
     if(r.stage>=5)valid(partnerId===other);
   }
 }
}
