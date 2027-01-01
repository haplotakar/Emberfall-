import {placeKind,isPublic} from './map.js';
import {currentTown} from './locality.js';
import {areaKey} from './rooms.js';
import {meetingAt} from './agenda.js';
import {seedOf} from './names.js';
import {atSite} from './campaign-book.js';
import {allowedIncident,encounterPace} from './incident-catalog.js';

// Public surprises are opt-in. Manually staged situations have their own
// triggers and always take priority over this one local draw.
export const eventGroups={
  everyday:['Everyday problems','A lost keepsake, missing person, animal or local rumor.'],
  travel:['Accidents and delays','Someone needs help, a storm, a blocked route or a transit problem.'],
  crime:['Theft and deception','A pickpocket, swindle or accusation.'],
  robbery:['Armed robbery','A robber with a knife or roadside bandits.'],
  pursuit:['Being followed','Someone in public seems to be following you.'],
  magic:['Magical disturbances','An unstable ward, strange creature or rift.']
};
export const hunterModes={off:'No hunters',signs:'Only after public magic',patrol:'Also investigate local rumors'};
export const hunterLife=7*1440;
export function rulesFor(s){
 if(s.config.eventRules)return s.config.eventRules;
 const {pace='manual',scope='minor'}=s.incidentOptions||{};
 const groups=['everyday','travel'];
 if(scope!=='minor')groups.push('crime','robbery','pursuit');
 if(scope==='all'&&s.config.magic)groups.push('magic');
 return {pace,groups,hunters:'off'};
}
export function saveRules(s,rules){
 s.config={...s.config,eventRules:rules};
 delete s.incidentOptions;
 if(rules.hunters==='off'||rules.pace==='manual'||rules.hunters==='signs'&&s.hunterTrail?.sign==='patrol')delete s.hunterTrail;
}
const openPlace=s=>!!s.config.atlas&&isPublic(s.config,s.place)&&areaKey(s)==='main'&&placeKind(s.config,s.place)!=='veil';
const canHunt=s=>s.config.magic&&s.config.eventRules?.pace!=='manual'&&
  ['signs','patrol'].includes(s.config.eventRules?.hunters);
export function activeTrail(s){
 const q=s.hunterTrail;
 return q&&canHunt(s)&&s.time-(q.warned??q.seen)<hunterLife?q:null;
}
// Store evidence of a public event only. No character names, confidences,
// private memories, home addresses or player descriptions enter the lead.
export function publicSign(s,spell=false){
 if(!canHunt(s)||!s.transformed&&!spell||s.trip||s.phone?.active||s.incident||!openPlace(s))return;
 const old=activeTrail(s),town=currentTown(s);
 if(old?.town===town&&old.warned!=null)return;
 const player=s.config.player;
 const dragon=s.transformed&&/^(?:dragon|drake|wyvern)$/i.test(player.species==='Custom'?player.customSpecies:player.species);
 const sign=dragon?'dragon':s.transformed?'form':'spell';
 if(old?.town===town&&old.sign==='dragon'&&!dragon)return;
 s.hunterTrail={town,sign,seen:s.time};
}

const delay=pace=>pace==='rare'?4320:1440;
function protectedScene(s){
 const q=s.campaign;
 if(q&&!q.paused&&q.phase!=='complete'&&s.config.playStyle!=='life'&&atSite(s))return true;
 if(s.scene&&s.time<s.scene.until&&(s.scene.closed||s.place===s.scene.place))return true;
 return Object.values(s.people).some(p=>{
   const a=meetingAt(p,s.time);
   return !!a&&a.place===s.place&&(a.room||'main')===areaKey(s);
 });
}
function eligibleKinds(s,rules){
 const local=placeKind(s.config,s.place),outdoor=['park','docks','landmark'].includes(local);
 const city=['modern','arcane'].includes(s.config.preset);
 const site=outdoor||local==='market';
 const hasSpace=Object.keys(s.people).length<64;
 const kinds=[],allowed=k=>rules.groups.includes(k);
 if(allowed('everyday'))kinds.push('lost','animal','missing',...(city?['rumor']:[]));
 if(allowed('travel')){
   kinds.push('accident');
   if(outdoor)kinds.push('blocked','storm');
   if(city&&['tavern','work','market'].includes(local))kinds.push('outage');
   if(city&&local==='docks'&&s.time%1440>=1200)kinds.push('lastTrain');
 }
 if(allowed('magic')&&s.config.magic)kinds.push('ward','beast','rift');
 if(hasSpace){
   if(allowed('crime'))kinds.push('pickpocket','scam','accusation');
   if(site&&allowed('robbery'))kinds.push('knife',...(!city&&outdoor?['bandits']:[]));
   if(site&&allowed('pursuit'))kinds.push('pursuit');
 }
 return kinds.filter(k=>allowedIncident(s.config,k));
}
const signs={
 dragon:['a dragon sighting','a sketch of a broad wing and a broken roof tile'],
 form:['a shapeshifter sighting','a drawing of two silhouettes in the same footprints'],
 spell:['a burst of magic','a rubbing of a scorch mark'],
 patrol:['a local rumor about magic','a map covered in contradictory witness reports']
};
function hunt(s,rules){
 if(!canHunt(s)||Object.keys(s.people).length>=64)return;
 const town=currentTown(s),q=activeTrail(s);
 if(q&&q.town!==town)return;
 if(!q&&rules.hunters!=='patrol')return;
 if(q&&s.time-q.seen<60)return;
 const sign=q?.sign||'patrol',[lead,evidence]=signs[sign];
 if(q?.warned==null){
    return {notice:'A fresh notice asks for witnesses to '+lead+'. Someone has pinned up '+evidence+'. There’s no name or face on it.',
       trail:{town,sign,seen:q?.seen??s.time,warned:s.time}};
 }
 if(s.time-q.warned<delay(rules.pace))return;
 return {kind:'hunter',options:{title:sign==='dragon'?'A dragon hunter follows a lead':'A hunter follows a lead',
   role:sign==='dragon'?'Dragon hunter':'Supernatural hunter',
   goal:'Follow up on '+lead+'. You have '+evidence+'. Ask for witnesses. You have no description of a person and no idea who caused it. Trust only what you see or learn now.'}};
}
export function drawEvent(s){
 const rules=rulesFor(s);
 if(rules.pace==='manual'||!s.turn||s.incident||s.trip||s.invite||s.pendingCheck||s.pending||s.pastime||s.phone?.active||
    !openPlace(s)||protectedScene(s))return;
 const previous=s.incidentLog?.[0];
 const elapsed=s.time-Math.max(previous?.time??-Infinity,s.lastNotice??-Infinity);
 if(elapsed<delay(rules.pace))return;
 const n=seedOf([s.config.populationSeed,s.turn,s.place,s.time,'interrupt'].join(':'));
 if(n%100>=(rules.pace==='rare'?4:14))return;
 const roll=Math.floor(n/100),pursuit=hunt(s,rules);
 const available=eligibleKinds(s,rules);
 // A single allowed event can recur, but give it extra time to cool down.
 const pool=available.filter(k=>k!==previous?.kind||elapsed>=hunterLife);
 if(pursuit&&(!pool.length||roll%4===0))return pursuit;
 if(pool.length)return {kind:pool[Math.floor(roll/4)%pool.length]};
}
export function validEvents(s){
 const r=s.config.eventRules,q=s.hunterTrail;
 const at=t=>Number.isSafeInteger(t)&&t>=0&&t<=s.time;
 if(r!=null&&(typeof r.pace!=='string'||typeof r.hunters!=='string'||
    !Object.hasOwn(encounterPace,r.pace)||!Object.hasOwn(hunterModes,r.hunters)||
    !Array.isArray(r.groups)||r.groups.length>Object.keys(eventGroups).length||
    new Set(r.groups).size!==r.groups.length||!r.groups.every(k=>typeof k==='string'&&Object.hasOwn(eventGroups,k))))return false;
 if(s.lastNotice!=null&&!at(s.lastNotice))return false;
 return q==null||!!q&&typeof q.sign==='string'&&Object.hasOwn(signs,q.sign)&&typeof q.town==='string'&&q.town.length>0&&q.town.length<=96&&at(q.seen)&&
   (q.warned==null||at(q.warned)&&q.warned>=q.seen&&q.warned===s.lastNotice);
}
