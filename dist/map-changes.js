import {refreshThreads} from './story-threads.js';
import {reconcileIncident} from './incidents.js';
import {removeCommunityPlace} from './community.js';
import {snapshot} from './snapshot.js';
import {activePopulation,validTarget} from './population.js';
import {townOf,townAt,sameTown} from './locality.js';
// Map mutations are prepared against a copy. A failed save or a cancelled
// confirmation must leave the scene, residents and images exactly as they were.
import {placeKeys,placeKind,placeTitles,playerHome,isAddress,roleKey,storyKey,startKey} from './map.js';
import {placeName,registerSite,makeSite,describeSite,siteTypes} from './discovery.js';
import {keepBedrooms} from './bedrooms.js';
import {homeOf,household,moveIn} from './residences.js';
import {reconcileRooms,roomTitle,carryRooms} from './rooms.js';
import {fold} from './regions.js';
import {activePlans} from './agenda.js';
import {planDay} from './life.js';
import {activate,editableMap} from './settings.js';
import {cast,present} from './world.js';

// Early versions used the original three place IDs with no atlas. Keep
// those places and begin the town clock now, without replaying old days.
export function populateLegacy(before,target){
 if(!before||before.config.atlas||before.population)throw Error('This scene already has a town.');
 if(!validTarget(target))throw Error('Choose how many residents to add.');
 if(before.pending||before.pendingCheck||before.trip||before.invite)throw Error('Finish the current turn first.');
 const config={...editableMap(before.config),populationTarget:target,encounters:'off'};
 const next=snapshot(before,config);
 activePopulation(next);
 delete next.lastReply;
 return next;
}
function checkPlace(cfg,key){
 if(!cfg.atlas||!placeKeys(cfg).includes(key))throw Error('Choose a place on this map.');
}
const omit=(obj,key)=>{
 const copy={...obj};delete copy[key];return copy;
};

// Read addresses from the *previous* map. Changing the player's home does not
// move their former housemates, or make the new housemates lose their address.
function occupants(before,next,key,members,livesHere){
 const housing=isAddress(next,key);
 const old=playerHome(before),mine=livesHere&&housing?key:old===key?null:old;
 const selected=new Set(housing?members:[]);
 for(const id of selected)if(!Object.hasOwn(before.cast,id))throw Error('Select someone in this world.');
 const cast={...before.cast};
 for(const [id,c] of Object.entries(cast)){
   const address=homeOf(before,id);
   const move=selected.has(id)?key:address===key?null:address;
   if(address!==move||!!c.resides!==(!!move&&move===mine))cast[id]=moveIn(c,move,mine);
   if(c.base===key&&(!next.locations[key]||housing)){
     cast[id]={...cast[id],base:roleKey(next,'work',townOf(before,c))||''};
   }
 }
 next.cast=cast;
 if(mine!==old)next.atlas.playerHome=mine;
 const others=household(next,mine);
 if(mine!==old||others.join(',')!==household(before,old).join(',')){
   next.atlas.playerHome=mine;
   next.atlas.household=!mine?'':others.length?'Shared home':'I live alone';
 }
 const at=next.atlas.lead.at;
 if(!next.locations[at]||isAddress(next,at)&&at!==mine){
   next.atlas.lead={...next.atlas.lead,at:storyKey(next,'landmark')};
 }
 return keepBedrooms(before,next);
}
export function savePlace(cfg,key,{name,kind,town,description=cfg.atlas?.descriptions[key]||'',members=household(cfg,key),livesHere=key&&key===playerHome(cfg)}){
 if(!cfg.atlas)throw Error('Choose a world with a map.');
 if(!Object.hasOwn(siteTypes,kind)&&!(key==='veil'&&kind==='veil'))throw Error('Choose a kind of place.');
 const text=description.trim();
 if(text.length>460||/sk-or-/i.test(text))throw Error('Use a description of up to 460 characters.');
 if(!key){
   const site=makeSite(cfg,name,kind,text);
   if(site.key)throw Error('A place with this name is already on the map.');
   const added=registerSite(cfg,site,town);
   return {key:added.key,cfg:occupants(cfg,added.cfg,added.key,members,livesHere)};
 }
 checkPlace(cfg,key);
 const label=placeName(cfg,name);
 if(label.key&&label.key!==key)throw Error('A place with this name is already on the map.');
 const old=placeKind(cfg,key),prev=cfg.atlas;
 const detail=(!text||kind!==old&&text===describeSite(cfg,cfg.locations[key],old))?describeSite(cfg,label.name,kind):text;
 const atlas={...prev,names:{...prev.names,[key]:label.name},descriptions:{...prev.descriptions,[key]:detail}};
 if(prev.extra?.[key])atlas.extra={...prev.extra,[key]:{...prev.extra[key],kind}};
 else atlas.kinds={...prev.kinds,[key]:kind};
 if(atlas.scenery?.[key]&&old!==kind){
   const retained=Object.entries(atlas.scenery[key]).filter(([id])=>id==='cover'||atlas.roomEdits?.[key]?.[id]);
   atlas.scenery={...atlas.scenery,[key]:Object.fromEntries(retained)};
 }
 if(atlas.known===key&&(label.name!==cfg.locations[key]||kind!==old))atlas.known='';
 const next={...cfg,atlas,locations:{...cfg.locations,[key]:label.name}};
 return {key,cfg:occupants(cfg,next,key,members,livesHere)};
}

export function removalPreview(cfg,key,s){
 checkPlace(cfg,key);
 if(placeKeys(cfg).length<=1)throw Error('Add another place first so your story has somewhere to continue.');
 if(cfg.atlas.towns&&!placeKeys(cfg).some(k=>k!==key&&sameTown(cfg,k,key)))throw Error('Add another place in this town first.');
 if(s?.trip&&(s.trip.to===key||s.trip.from===key))throw Error('Finish this trip before deleting one of its stops.');
 const home=household(cfg,key).map(id=>cfg.cast[id].name);
 if(playerHome(cfg)===key)home.unshift('You');
 const work=Object.values(cfg.cast).filter(c=>c.base===key).map(c=>c.name);
 const plans=[],tentative=[],visits=[];
 for(const [id,p] of Object.entries(s?.people||{})){
   const name=cfg.cast[id].name;
   for(const a of activePlans(p,s.time))if(a.place===key)plans.push({name,time:a.time,met:a.status==='kept'});
   if(p.proposal?.place===key)tentative.push(name);
   if(p.visit?.place===key&&p.visit.until>s.time)visits.push(name);
 }
 const workKey=placeKeys(cfg).find(k=>k!==key&&sameTown(cfg,k,key)&&placeKind(cfg,k)==='work');
 return {home,work,workTo:cfg.locations[workKey],plans,tentative,visits,here:s?.place===key,
   invite:s?.invite&&(s.invite.from===key||s.invite.site.key===key),lead:cfg.atlas.lead.at===key};
}
export function removePlace(cfg,key){
 removalPreview(cfg,key);
 const a=cfg.atlas,atlas={...a,names:omit(a.names,key),descriptions:omit(a.descriptions,key)};
 if(a.scenery)atlas.scenery=omit(a.scenery,key);
 if(a.roomEdits)atlas.roomEdits=omit(a.roomEdits,key);
 if(a.kinds)atlas.kinds=omit(a.kinds,key);
 if(a.known===key)atlas.known='';
 if(Object.hasOwn(placeTitles,key))atlas.removed=[...(a.removed||[]),key];
 else atlas.extra=omit(a.extra,key);
 const next={...cfg,atlas,locations:omit(cfg.locations,key)};
 if(cfg.placeImages)next.placeImages=omit(cfg.placeImages,key);
 return occupants(cfg,next,key,[],false);
}

// Historical records keep a plain label, never a link to a reusable map key.
function archive(s,before,key){
 const name=before.config.locations[key];
 function detach(entry){
   if(entry.place!==key)return;
   entry.formerPlace=name;entry.place=null;
 }
 for(const row of s.journal)detach(row);
 for(const p of Object.values(s.people)){
   for(const set of [p.memories,p.important,p.older,p.pins,p.life.encounters]){
     for(const row of set||[])detach(row);
   }
   if(p.lastPlace===key){delete p.lastPlace;delete p.lastRoom;delete p.lastSeen;}
   if(p.visit?.place===key)delete p.visit;
   if(p.proposal?.place===key)delete p.proposal;
   for(const a of p.arrangements||[]){
     if(a.place!==key)continue;
     if(p.proposal?.replace===a.time)delete p.proposal.replace;
     if(a.status==='confirmed'){a.status='cancelled';a.cancelledAt=s.time;}
     if(a.status==='kept'&&a.until>s.time)a.until=s.time;
     a.formerRoom=roomTitle(before,key,a.room);
     detach(a);a.room='main';
   }
 }
}
function cleanLinks(s,before,key,removed){
 const name=before.config.locations[key];
 for(const g of s.phone?.groups||[])if(g.invitation?.place===key&&(removed||isAddress(s.config,key)))delete g.invitation;
 for(const row of [...s.log,...(s.phone?.book||[])]){
   if(removed&&row.inviteAt?.place===key)row.inviteAt={unmapped:'Removed from map'};
   if(removed&&row.inviting?.place===key)delete row.inviting;
   if(row.visitPlace===key&&(removed||!isAddress(s.config,key)))delete row.visitPlace;
   if(removed&&row.planChange?.place===key)delete row.planChange;
   if(row.placeOffer&&(row.placeOffer.key===key||fold(row.placeOffer.name)===fold(name))){
     if(removed)delete row.placeOffer;
     else row.placeOffer={key,name:s.config.locations[key]};
   }
 }
 if(removed&&s.invite&&(s.invite.from===key||s.invite.site.key===key||fold(s.invite.site.name)===fold(name)))delete s.invite;
}
export function applyMapChange(before,cfg,{key,removed=false,continueAt}={}){
 if(!before.config.atlas)before={...before,config:editableMap(before.config)};
 if(key&&!removed)cfg=carryRooms(before,cfg,key);
 const s=snapshot(before,cfg);
 const prev=before.config;
 if(removed){
   removalPreview(prev,key,before);
   if(cfg.locations[key])throw Error('The place is still on the map.');
   if(s.place===key){
     const next=continueAt||startKey(cfg);
     if(!placeKeys(cfg).includes(next))throw Error('Choose where to continue.');
     s.place=next;delete s.room;delete s.awaitAddress;s.last=null;s.hereSince=s.time;activePopulation(s);
   }
   if(s.scene.place===key){
     s.scene.place=s.place;s.scene.guests=[];s.scene.closed=false;s.scene.until=s.scene.since;
   }
   archive(s,before,key);
 }
 if(key)cleanLinks(s,before,key,removed);
 const changedRole=key&&(!prev.locations[key]||placeKind(prev,key)!==placeKind(cfg,key));
 if(key&&(removed||changedRole))removeCommunityPlace(s,key);
 activate(cfg);
 for(const [id,p] of Object.entries(s.people)){
   if(key&&p.life.meeting?.place===key&&(removed||changedRole))delete p.life.meeting;
   if(homeOf(prev,id)!==homeOf(cfg,id)||prev.cast[id].base!==cfg.cast[id].base||
      (removed||changedRole)&&p.life.plans.some(a=>a.loc===key))planDay(s,cast,id);
 }
 reconcileRooms(s,prev);
 if(s.incident)reconcileIncident(s);
 if(s.threads)refreshThreads(s);
 if(s.pastime&&(s.pastime.place!==s.place||s.pastime.room!==(s.room||'main')))delete s.pastime;
 if(s.last&&!present(s).includes(s.last)&&s.phone?.active?.id!==s.last)s.last=null;
 delete s.lastReply;
 return s;
}
