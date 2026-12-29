// Extra fields are optional so earlier Emberfall saves keep working.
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
     valid(site(q.site)&&q.site.key!==s.place&&['npc','player'].includes(q.source)&&q.at===s.time);
     if(q.row!=null)valid(range(q.row,0,s.log.length-1)&&s.log[q.row].who===q.id);
   }else{
     valid(stage(q.to)&&q.to!==s.place&&range(q.started,0,s.time)&&range(q.due,s.time+1,q.started+10080)&&range(q.step,0,2));
     valid(q.mode==='Dragon flight'?['player',q.id].includes(q.flyer):!q.flyer);
   }
 }
 for(const row of s.log){
   if(row.shownKey!=null)valid(hasPhone(c)&&actor(row.who)&&range(row.shownKey,1,phone?.serial));
   if(row.channel!=null||row.peer!=null||row.phoneKey!=null){
     valid(hasPhone(c)&&!!phone&&actor(row.peer)&&['text','call'].includes(row.channel)&&(row.who==='you'||row.who===row.peer)&&
       (row.channel==='text'?range(row.phoneKey,1,phone.serial):row.phoneKey==null));
   }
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
export function reattachArt(then,now){
 const keys=placeKeys(then);
 if(now.placeImages)then.placeImages=Object.fromEntries(Object.entries(now.placeImages).filter(([k])=>keys.includes(k)&&then.locations?.[k]===now.locations?.[k]));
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
