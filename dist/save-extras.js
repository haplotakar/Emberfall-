import {placeTitles,playerHome,isAddress} from './map.js';
// Extra fields are optional so earlier Emberfall saves keep working.
import {planLimit} from './agenda.js';
import {residence} from './residences.js';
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
export function validateExtras(s,valid){
 const c=s.config,places=placeKeys(c),stage=k=>places.includes(k);
 const actor=id=>member(c.cast,id)&&member(s.people,id),person=id=>id==='player'||actor(id);
 const sc=s.scene,phone=s.phone;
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
 if(c.atlas?.roomEdits!=null){
   const layouts=c.atlas.roomEdits;
   valid(map(layouts)&&Object.keys(layouts).length<=places.length);
   for(const [key,edits] of Object.entries(layouts)){
     valid(stage(key)&&map(edits));
     for(const [id,value] of Object.entries(edits)){
       valid(extraArea(id)||templateId(id));
       if(value===null)valid(id!=='main'&&templateId(id));
       else valid(Array.isArray(value)&&value.length===2&&short(value[0],48)&&short(value[1],460));
     }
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
       if(a.original!=null)valid(map(a.original)&&['player','npc'].includes(a.original.from)&&
         ['manual','text','call','room'].includes(a.original.channel)&&range(a.original.time,0,1e12));
       if(a.metAt!=null)valid(range(a.metAt,a.arrival,s.time));
       if(a.cancelledAt!=null)valid(range(a.cancelledAt,a.created,s.time));
     }
   }
   if(p.proposal){
     const q=p.proposal;
     valid(map(q)&&(q.paused==null||typeof q.paused==='boolean')&&short(q.title,70)&&range(q.updated,0,s.time)&&['text','call','room'].includes(q.channel)&&['player','npc'].includes(q.from)&&
       (q.time==null||range(q.time,0,1e12))&&(q.place==null||stage(q.place)&&area(q.place,q.room))&&(!q.unmapped||short(q.unmapped,70))&&
       (q.nextDay==null||range(q.nextDay,0,2))&&(q.replace==null||range(q.replace,0,1e12)));
   }
   if(p.visit?.room!=null)valid(area(p.visit.place,p.visit.room));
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
     if(e.visitPlace!=null)valid(stage(e.visitPlace)&&e.tag==='text'&&e.who===e.id);
     if(e.unread!=null)valid(e.unread===true&&e.tag==='text'&&e.who===e.id);
     if(e.shown!=null)valid(e.tag==='text'&&Array.isArray(e.shown)&&e.shown.length<=64&&new Set(e.shown).size===e.shown.length&&e.shown.every(id=>actor(id)&&id!==e.id));
     last=e.key;
   }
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
 for(const card of [c.player,...Object.values(c.cast)]){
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
   if(row.beats!=null)valid(actor(row.who)&&!row.channel&&Array.isArray(row.beats)&&row.beats.length>0&&row.beats.length<=12&&
     row.beats.every(b=>map(b)&&['speech','action'].includes(b.kind)&&short(b.text,1250))&&
     row.beats.map(b=>b.kind==='speech'?'“'+b.text+'”':b.text).join(' ')===row.text);
   if(row.delivery!=null)valid(row.delivery==='failed'&&actor(row.who)&&row.text===''&&text(row.problem,600));
   if(row.source!=null)valid(map(row.source)&&actor(row.who)&&['openrouter','local','builtin'].includes(row.source.backend));
   if(row.shownKey!=null)valid(hasPhone(c)&&actor(row.who)&&range(row.shownKey,1,phone?.serial));
   if(row.channel!=null||row.peer!=null||row.phoneKey!=null){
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
