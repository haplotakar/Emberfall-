import {validCampaign} from './campaign.js';
import {validPairs} from './relationship-map.js';
import {validatePhotos} from './phone-photos.js';
import {validateGroups,groupById} from './group-messages.js';
import {validateHandset} from './handset.js';
import {validThreads} from './story-threads.js';
import {validIncidents} from './incidents.js';
import {validCommunity} from './community.js';
import {validGifts} from './surprises.js';
import {validAlbum} from './life-story.js';
import {validGrowth,validTemperament} from './temperament.js';
import {validPhysical} from './physical.js';
import {townKeys} from './locality.js';
import {placeTitles,playerHome,isAddress} from './map.js';
// Extra fields are optional so earlier Emberfall saves keep working.
import {validateDecisions} from './decision-log.js';
import {validateGoals} from './pursuits.js';
import {gestures} from './phone-reactions.js';
import {validateTalk} from './agreements.js';
import {clockRates} from './game-time.js';
import {majorReasons} from './relationship-health.js';
import {topics} from './relationship-topics.js';
import {contactPace,motives} from './initiative.js';
import {emotionKinds} from './feelings.js';
import {evidence,factLimit} from './knowledge.js';
import {promiseKinds,promiseStates,promiseLimit} from './commitments.js';
import {planLimit} from './agenda.js';
import {residence} from './residences.js';
import {validBook,validDirection} from './anime-direction.js';
import {clubs,hasSchool} from './school.js';
import {sceneryId} from './scenery.js';
import {validBedrooms} from './bedrooms.js';
import {defaultSound,validRoomOptions} from './house.js';
import {areas,extraArea,templateId} from './rooms.js';
import {siteTypes,siteLimit} from './discovery.js';
import {occasions,outfitLimit,maxChanges} from './wardrobe.js';
import {personCard,awarenessModes} from './identity.js';
import {placeKeys} from './geography.js';
import {hasPhone,messageLimit,validText} from './phone.js';
const map=o=>o&&typeof o==='object'&&!Array.isArray(o);
const text=(t,n)=>typeof t==='string'&&t.length<=n;
const short=(t,n)=>text(t,n)&&t.trim().length>0;
const range=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const picture=data=>text(data,12000000)&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(data);
const member=(o,key)=>typeof key==='string'&&Object.hasOwn(o,key);
export function validateExtras(s,valid,defaults=[]){
 const c=s.config,places=placeKeys(c),stage=k=>places.includes(k);
 const actor=id=>member(c.cast,id)&&member(s.people,id),person=id=>id==='player'||actor(id);
 const sc=s.scene,phone=s.phone;
 validatePersonal(s,valid,actor);
 valid(c.anime==null||validDirection(c.anime));
 valid(sc.anime==null||validDirection(sc.anime));
 valid(validBook(s));
 valid(s.createFromNames==null||typeof s.createFromNames==='boolean');
 for(const row of s.log)if(row.mentionedIds!=null)
   valid(Array.isArray(row.mentionedIds)&&row.mentionedIds.length<=2&&row.mentionedIds.every(actor));
 for(const v of [c.player,...Object.values(c.cast)]){
   if(v.club)valid(member(clubs,v.club));
   if(v.section)valid(['A','B'].includes(v.section));
   if(v.lunch)valid(['cafe','courtyard'].includes(v.lunch));
 }
 valid(validPairs(s,actor));
 if(s.lifeOptions!=null)valid(map(s.lifeOptions)&&['gifts','society','changes','townGrowth'].every(k=>s.lifeOptions[k]==null||typeof s.lifeOptions[k]==='boolean'));
 valid(validCampaign(s,actor));
 valid(validThreads(s,actor,stage));valid(validIncidents(s,actor,stage));
 valid(validGifts(s,actor));valid(validCommunity(s,actor));
 if(s.physical!=null)valid(validPhysical(s));
 for(const [id,p] of Object.entries(s.people)){
   if(p.mentioned!=null){
      const x=p.mentioned;
      valid(map(x)&&person(x.by)&&person(x.anchor)&&Number.isSafeInteger(x.at)&&x.at>=0&&x.at<=s.time&&
        Number.isSafeInteger(x.turn)&&x.turn>=0&&x.turn<=s.turn&&['room','call','text'].includes(x.channel)&&
        typeof x.title==='string'&&x.title.length<=40&&(x.generatedName==null||short(x.generatedName,79)));
   }
   if(p.album!=null)valid(validAlbum(p,s));
   if(p.development!=null)valid(validGrowth(p.development));
   if(c.cast[id]?.temperament!=null)valid(validTemperament(c.cast[id].temperament));
 }
 if(c.atlas){
   const a=c.atlas;
   if(a.removed!=null){
     valid(Array.isArray(a.removed)&&new Set(a.removed).size===a.removed.length&&a.removed.every(k=>
       member(placeTitles,k)&&!stage(k)&&![c.locations,a.names,a.descriptions].some(obj=>member(obj,k))));
   }
   if(a.kinds!=null)valid(map(a.kinds)&&Object.entries(a.kinds).every(([k,v])=>
     member(placeTitles,k)&&stage(k)&&(member(siteTypes,v)||k==='veil'&&v==='veil')));
   if(Object.hasOwn(a,'playerHome'))valid(a.playerHome===null||stage(a.playerHome)&&isAddress(c,a.playerHome));
   if(a.kinds||a.removed){
     valid(places.length>0&&Object.keys(c.locations).every(stage));
     for(const card of Object.values(c.cast))valid((!card.resides||!!playerHome(c))&&(!card.base||!isAddress(c,card.base)));
   }
 }
 valid(validBedrooms(c));
 if(c.atlas?.scenery!=null){
   const library=c.atlas.scenery;
   valid(map(library)&&Object.keys(library).length<=places.length);
   for(const [key,pictures] of Object.entries(library)){
     valid(stage(key)&&map(pictures));
     for(const [room,id] of Object.entries(pictures))valid((room==='cover'||extraArea(room)||templateId(room))&&sceneryId(id));
   }
 }
 if(c.atlas?.roomEdits!=null){
   const layouts=c.atlas.roomEdits;
   valid(map(layouts)&&Object.keys(layouts).length<=places.length);
   for(const [key,edits] of Object.entries(layouts)){
     valid(stage(key)&&map(edits));
     for(const [id,value] of Object.entries(edits)){
       valid(extraArea(id)||templateId(id));
       if(value===null)valid(id!=='main'&&templateId(id));
       else valid(Array.isArray(value)&&(value.length===2||value.length===3&&validRoomOptions(value[2]))&&short(value[0],48)&&short(value[1],460));
     }
   }
 }
 if(s.houseDoors!=null){
   valid(map(s.houseDoors)&&Object.keys(s.houseDoors).length<=places.length);
   for(const [key,doors] of Object.entries(s.houseDoors)){
     valid(stage(key)&&(isAddress(c,key)||hasSchool(c,key))&&map(doors));
     const rooms=areas(s,key);
     for(const [id,state] of Object.entries(doors))
       valid(['open','closed'].includes(state)&&rooms.some(([k])=>k===id)&&defaultSound(c,key,id)!=='silent');
   }
 }
 if(s.rooms!=null){
   valid(!!c.atlas&&map(s.rooms));
   for(const [place,list] of Object.entries(s.rooms)){
     valid(stage(place)&&Array.isArray(list)&&list.length<=24&&list.every((row,i)=>Array.isArray(row)&&row.length===3&&row[0]==='area'+(i+1)&&short(row[1],48)&&short(row[2],210)));
   }
 }
 const area=(place,id)=>areas(s,place).some(([k])=>k===id);
 if(s.room!=null)valid(area(s.place,s.room));
 if(s.lastEncounter!=null)valid(range(s.lastEncounter,0,s.time));
 for(const p of Object.values(s.people)){
   if(p.arrangements!=null){
     valid(Array.isArray(p.arrangements)&&p.arrangements.length<=planLimit);
     for(const a of p.arrangements){
       const archived=a?.place===null&&short(a.formerPlace,99)&&short(a.formerRoom,48)&&a.room==='main'&&
         (['cancelled','missed'].includes(a.status)||a.status==='kept'&&a.until<=s.time);
       valid(map(a)&&range(a.created,0,s.time)&&range(a.time,a.created,1e12)&&(archived||
         a.formerPlace==null&&a.formerRoom==null&&stage(a.place)&&area(a.place,a.room))&&short(a.title,70)&&
         ['confirmed','kept','missed','cancelled'].includes(a.status)&&['manual','text','call','room'].includes(a.channel)&&['player','npc'].includes(a.from));
       valid(range(a.depart,a.created,a.time)&&range(a.arrival,a.time,a.time+10080)&&range(a.until,a.arrival,a.arrival+1440));
       if(a.visit!=null)valid(a.visit===true);
       if(a.invitedBy!=null)valid(a.visit&&actor(a.invitedBy)&&s.people[a.invitedBy]!==p);
       if(a.host!=null)valid(a.invitedBy&&(a.host===false||map(a.host)&&range(a.host.depart,a.created,a.arrival)&&range(a.host.arrival,a.host.depart,a.arrival)));
       if(a.original!=null)valid(map(a.original)&&['player','npc'].includes(a.original.from)&&
         ['manual','text','call','room'].includes(a.original.channel)&&range(a.original.time,0,1e12));
       if(a.metAt!=null)valid(range(a.metAt,a.arrival,s.time));
       if(a.cancelledAt!=null)valid(range(a.cancelledAt,a.created,s.time));
     }
   }
   if(p.proposal){
     const q=p.proposal;
     if(q.visit!=null)valid(q.visit===true&&q.time==null);
     if(q.clarify!=null)valid(typeof q.clarify==='boolean');
     valid(map(q)&&(q.paused==null||typeof q.paused==='boolean')&&short(q.title,70)&&range(q.updated,0,s.time)&&['text','call','room'].includes(q.channel)&&['player','npc'].includes(q.from)&&
       (q.time==null||range(q.time,0,1e12))&&(q.place==null||stage(q.place)&&area(q.place,q.room))&&(!q.unmapped||short(q.unmapped,70))&&
       (q.nextDay==null||range(q.nextDay,0,2))&&(q.replace==null||range(q.replace,0,1e12)));
   }
   if(p.visit?.room!=null)valid(area(p.visit.place,p.visit.room));
   if(p.dismissed?.fromTown!==undefined)valid(townKeys(s.config).includes(p.dismissed.fromTown));
   if(p.dismissed)valid(range(p.dismissed.since,0,s.time)&&range(p.dismissed.until,p.dismissed.since,p.dismissed.since+1440));
 }
 if(s.pendingCheck?.turn?.sms)valid(validText(c,s.pendingCheck.turn.sms));
 if(sc.contactMode!=null||sc.contactId!=null||sc.contactLine!=null){
   valid(hasPhone(c)&&['text','call'].includes(sc.contactMode)&&actor(sc.contactId)&&!sc.guests.includes(sc.contactId)&&
     (sc.contactLine==null||text(sc.contactLine,900)));
 }
 if(phone!=null){
   valid(hasPhone(c)&&map(phone)&&range(phone.serial,0,1e9)&&Array.isArray(phone.book)&&phone.book.length<=messageLimit);
   let last=0;
   for(const e of phone.book){
     valid(map(e)&&range(e.key,last+1,phone.serial)&&actor(e.id)&&range(e.time,0,s.time)&&short(e.text,2500)&&
       (e.tag==='text'?(e.who===e.id||e.who==='you'):e.tag==='call'&&e.who==='event'));
     if(e.relationshipChange!=null)valid(e.tag==='text'&&e.who===e.id&&['dating','feelings'].includes(e.relationshipChange));
     if(e.inviteAt!=null)valid(e.tag==='text'&&e.who==='you'&&map(e.inviteAt)&&(e.inviteAt.unmapped==='Removed from map'||stage(e.inviteAt.place)&&area(e.inviteAt.place,e.inviteAt.room)));
     if(e.visitPlace!=null)valid(stage(e.visitPlace)&&e.tag==='text'&&e.who===e.id);
     if(e.unread!=null)valid(e.unread===true&&e.tag==='text'&&e.who===e.id);
     if(e.shown!=null)valid(e.tag==='text'&&Array.isArray(e.shown)&&e.shown.length<=64&&new Set(e.shown).size===e.shown.length&&e.shown.every(id=>actor(id)&&id!==e.id));
     last=e.key;
   }
   validateHandset(s,valid,actor);
   validateGroups(s,valid,actor,stage);
   validatePhotos(s,valid);
   const active=phone.active;
   if(active!=null)valid(map(active)&&['ring','call'].includes(active.mode)&&actor(active.id)&&range(active.since,0,s.time)&&
     !s.pendingCheck&&!s.trip&&!s.invite&&(active.mode!=='ring'||short(active.line,900)));
 }
 const isOutfit=(id,key)=>person(id)&&(key==='base'||member(personCard(s,id).outfits||{},key));
 const site=x=>map(x)&&short(x.name,99)&&(x.key?stage(x.key):member(siteTypes,x.kind)&&text(x.description,460));
 if(c.atlas?.extra!=null){
   const extra=c.atlas.extra;
   valid(map(extra)&&Object.keys(extra).length<=siteLimit&&Object.entries(extra).every(([k,o])=>
     /^site[1-9]\d?$/.test(k)&&+k.slice(4)<=siteLimit&&stage(k)&&map(o)&&member(siteTypes,o.kind)&&range(o.x,1,12)&&range(o.y,1,10)));
 }
 if(c.placeImages!=null)valid(map(c.placeImages)&&Object.entries(c.placeImages).every(([k,image])=>stage(k)&&picture(image)));
 if(s.nature!=null)valid(map(s.nature)&&Object.entries(s.nature).every(([id,belief])=>person(id)&&member(awarenessModes,belief)));
 for(const card of [c.player,...Object.values(c.cast),...defaults]){
   if(card.homeKey!=null)valid(card!==c.player&&typeof card.homeKey==='string'&&stage(card.homeKey)&&residence(c,card.homeKey)&&!card.resides);
   if(card.awareness!=null)valid(member(awarenessModes,card.awareness));
   if(card.guardian!=null)valid(typeof card.guardian==='boolean');
   if(card.roots!=null)valid(map(card.roots)&&Object.values(card.roots).every(x=>text(x,220)));
   if(card.autoDress!=null)valid(typeof card.autoDress==='boolean');
   if(card.features!=null)valid(text(card.features,1500));
   if(card.changesPerDay!=null)valid(range(card.changesPerDay,1,maxChanges));
   if(card.outfits!=null){
     valid(map(card.outfits)&&Object.keys(card.outfits).length<=outfitLimit);
     for(const [k,o] of Object.entries(card.outfits)){
       valid(map(o)&&k===o.key&&/^wear[1-9]\d?$/.test(k)&&+k.slice(4)<=outfitLimit&&short(o.name,60)&&member(occasions,o.kind)&&text(o.detail,620));
       valid((o.archived==null||typeof o.archived==='boolean')&&(!o.portrait||picture(o.portrait))&&(!o.illustration||picture(o.illustration)));
     }
   }
 }
 if(s.attire!=null){
   valid(map(s.attire));
   for(const [id,o] of Object.entries(s.attire)){
     valid(map(o)&&isOutfit(id,o.key)&&isOutfit(id,o.previous)&&range(o.count,1,maxChanges)&&range(o.time,0,s.time)&&o.day===Math.floor(o.time/1440)&&text(o.reason,140));
   }
 }
 if(s.roadCount!=null)valid(range(s.roadCount,0,1e9));
 if(s.trip||s.invite){
   const q=s.trip||s.invite;
   valid(!s.pendingCheck&&!(s.trip&&s.invite)&&map(q)&&actor(q.id)&&q.from===s.place&&short(q.mode,220));
   if(s.invite){
     valid(map(q.site)&&(q.site.room?short(q.site.name,48)&&q.site.key===s.place&&area(s.place,q.site.room)&&q.site.room!==(s.room||'main'):site(q.site)&&q.site.key!==s.place)&&['npc','player'].includes(q.source)&&q.at===s.time);
     if(q.row!=null)valid(range(q.row,0,s.log.length-1)&&s.log[q.row].who===q.id);
   }else{
     valid(stage(q.to)&&q.to!==s.place&&range(q.started,0,s.time)&&range(q.due,s.time+1,q.started+10080)&&range(q.step,0,2));
     valid(q.mode==='Dragon flight'?['player',q.id].includes(q.flyer):!q.flyer);
   }
 }
 for(const row of s.log){
   if(row.relationshipChange!=null)valid(actor(row.who)&&['dating','feelings'].includes(row.relationshipChange));
   if(row.beats!=null)valid(actor(row.who)&&!row.channel&&Array.isArray(row.beats)&&row.beats.length>0&&row.beats.length<=12&&
     row.beats.every(b=>map(b)&&['speech','action'].includes(b.kind)&&short(b.text,1250))&&
     row.beats.map(b=>b.kind==='speech'?'“'+b.text+'”':b.text).join(' ')===row.text);
   if(row.glance!=null)valid(row.channel&&actor(row.who)&&member(gestures,row.glance));
   if(row.delivery!=null)valid(row.delivery==='failed'&&actor(row.who)&&row.text===''&&text(row.problem,600));
   if(row.source!=null)valid(map(row.source)&&actor(row.who)&&['openrouter','local','builtin'].includes(row.source.backend));
   if(row.shownKey!=null)valid(hasPhone(c)&&actor(row.who)&&range(row.shownKey,1,phone?.serial));
   if(row.groupId!=null){
     const g=groupById(s,row.groupId);
     valid(g&&row.channel==='text'&&row.peer==null&&row.phoneKey==null&&(row.who==='you'||g.members.includes(row.who))&&
       (row.delivery==='failed'?row.groupNo==null:range(row.groupNo,1,g.serial)));
   }else if(row.channel!=null||row.peer!=null||row.phoneKey!=null){
     valid(hasPhone(c)&&!!phone&&actor(row.peer)&&['text','call'].includes(row.channel)&&(row.who==='you'||row.who===row.peer)&&
       (row.channel==='text'?range(row.phoneKey,1,phone.serial)||row.who===row.peer&&!row.text&&row.delivery==='failed'&&row.phoneKey==null:row.phoneKey==null));
   }
   if(row.visitPlace!=null)valid(stage(row.visitPlace)&&row.who===row.peer&&actor(row.who));
   if(row.placeOffer)valid(site(row.placeOffer)&&row.who!=='thought');
   if(row.shopOffer)valid(map(row.shopOffer)&&(!row.shopOffer.payer||['player','self'].includes(row.shopOffer.payer))&&person(row.shopOffer.id)&&short(row.shopOffer.name,60)&&text(row.shopOffer.detail,620)&&member(occasions,row.shopOffer.kind));
   if(row.outfit!=null)valid(isOutfit(['you','thought'].includes(row.who)?'player':row.who,row.outfit));
 }
}
export function stripCard(c){
 const out={...c,portrait:'',illustration:''};
 if(c.outfits)out.outfits=Object.fromEntries(Object.entries(c.outfits).map(([k,item])=>[k,{...item,portrait:'',illustration:''}]));
 return out;
}
export function reattachArt(then,now,renamedPlace){
 const keys=placeKeys(then);
 if(now.placeImages)then.placeImages={...Object.fromEntries(Object.entries(now.placeImages).filter(([k])=>keys.includes(k)&&(k===renamedPlace||then.locations?.[k]===now.locations?.[k]))),...then.placeImages};
 for(const id of ['player',...Object.keys(then.cast)]){
   const before=id==='player'?then.player:then.cast[id];
   const current=id==='player'?now.player:now.cast[id];
   if(!current)continue;
   before.portrait=current.portrait;before.illustration=current.illustration||'';
   for(const [k,o] of Object.entries(before.outfits||{})){
     const next=current.outfits?.[k];
     if(next&&next.name===o.name){o.portrait=next.portrait||'';o.illustration=next.illustration||'';}
   }
 }
}

// Older timelines have none of these keys. Demoting a main character
// must never invalidate a previously saved set of promises or evidence.
function validatePersonal(s,valid,actor){
 const past=t=>range(t,0,s.time),optional=t=>t==null||past(t);
 const boolean=x=>x==null||typeof x==='boolean';
 const maxPromises=promiseLimit({mainCharacter:true}),maxFacts=factLimit({mainCharacter:true});
 valid(s.personalVersion==null||s.personalVersion===1);
 valid(s.clockRate==null||member(clockRates,s.clockRate));
 if(s.exclusiveWith!=null)valid(actor(s.exclusiveWith)&&s.people[s.exclusiveWith].dating&&s.people[s.exclusiveWith].relationshipTalk?.answers?.exclusive?.status==='yes');
 valid((s.contactPace==null||member(contactPace,s.contactPace))&&optional(s.lastInitiative));
 if(s.outreach!=null){
   const q=s.outreach;
   valid(map(q)&&actor(q.id)&&motives.includes(q.reason)&&past(q.at)&&range(q.until,q.at+1,q.at+240));
   valid(q.channel===null||hasPhone(s.config)&&['text','call'].includes(q.channel));
   if(q.reason==='waiting')valid(q.channel==='text'&&range(q.meeting,0,q.at));
   if(q.reason==='news')valid(past(q.newsAt));
   if(q.question!=null)valid(['bond','checkIn'].includes(q.reason)&&topics.has(q.question));
   if(q.reason==='bond'||q.intent!=null)valid(['bond','checkIn'].includes(q.reason)&&range(q.intent,51,68)&&s.people[q.id].life?.decisions?.intent?.code===q.intent);
   if(q.reason==='followUp')valid(range(q.promise,1,1e9));
 }
 for(const [id,p] of Object.entries(s.people)){
   validateDecisions(s,id,p.life?.decisions,valid);
   validateGoals(p.life?.decisions,s.time,valid);
   validateTalk(s,id,valid);
   for(const e of [p.breach,p.pastBreach])if(e!=null)valid(map(e)&&past(e.at)&&Object.hasOwn(majorReasons,e.kind)&&['admission','director'].includes(e.source)&&optional(e.addressed));
   valid(optional(p.lastCare));
   if(p.hurts!=null)valid(Array.isArray(p.hurts)&&p.hurts.length<=24&&p.hurts.every((e,i)=>
     map(e)&&past(e.at)&&(!i||e.at-p.hurts[i-1].at>=720)&&['slight','broken'].includes(e.kind)&&range(e.units,1,4)));
   valid(optional(p.togetherSince)&&optional(p.endedAt)&&boolean(p.spaceRequested));
   valid(optional(p.lastContact)&&optional(p.lastInitiative)&&boolean(p.toldForm)&&
     (p.avoidUntil==null||range(p.avoidUntil,0,s.time+240)));
   if(p.heart!=null){
     const h=p.heart;
     valid(map(h)&&optional(h.changed)&&Array.isArray(h.moments)&&h.moments.length<=16);
     valid(Object.entries(h).every(([name,n])=>['moments','changed'].includes(name)||
       name==='resentment'&&range(n,0,100)||['attachment','comfort','respect','attraction','curiosity'].includes(name)&&range(n,-52,58)));
     valid(h.moments.every(m=>map(m)&&emotionKinds.includes(m.kind)&&past(m.at)&&boolean(m.softened)&&(m.detail==null||short(m.detail,90))));
   }
   if(p.promiseSerial!=null)valid(range(p.promiseSerial,0,1e9));
   if(p.promises!=null){
     valid(Array.isArray(p.promises)&&p.promises.length<=maxPromises);
     const keys=new Set();
     for(const a of p.promises){
       valid(map(a)&&range(a.key,1,p.promiseSerial)&&!keys.has(a.key)&&past(a.time)&&short(a.text,280)&&
         ['npc','player'].includes(a.by)&&promiseKinds.includes(a.kind)&&promiseStates.includes(a.status)&&boolean(a.restored)&&boolean(a.requested)&&
         ['room','text','call','journal'].includes(a.channel)&&typeof a.privateMatter==='boolean'&&
         (a.kind!=='confidence'||a.privateMatter)&&optional(a.lastAsked));
       valid(a.status==='open'?a.closed==null:range(a.closed,a.time,s.time));
       if(a.messageKey!=null){
         valid(a.channel==='text'&&range(a.messageKey,1,s.phone?.serial));
         const source=s.phone.book.find(m=>m.key===a.messageKey);
         if(source)valid(source.id===id&&source.tag==='text');
       }
       if(a.requested)valid(a.kind==='confidence');
       if(a.scheduledAt!=null)valid(['text','call'].includes(a.kind)&&range(a.scheduledAt,a.time+1,a.time+8*1440)&&a.scheduledAt===a.revisit);
       if(a.revisit!=null)valid(range(a.revisit,a.time,a.time+8*1440));
       keys.add(a.key);
     }
   }
   if(p.facts!=null){
     valid(Array.isArray(p.facts)&&p.facts.length<=maxFacts);
     for(const f of p.facts){
       valid(map(f)&&past(f.time)&&evidence.includes(f.how)&&short(f.text,280)&&
         (f.source==null||f.source==='player'||actor(f.source)&&f.source!==id)&&
         (f.topic==null||short(f.topic,100))&&typeof f.privateMatter==='boolean'&&boolean(f.shareable)&&boolean(f.relayed));
       if(f.shareable)valid(!f.privateMatter&&f.source==='player'&&f.how==='told'&&f.topic!=='nature');
       if(f.relayed)valid(f.shareable===true);
       if(f.how==='shown')valid(f.privateMatter&&!!f.source);
     }
   }
 }
}
