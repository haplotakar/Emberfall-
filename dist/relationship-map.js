// A projection of the current branch, never a second relationship state.
// A player can witness two people talking without learning they are dating.
import {knownToPlayer,friendship,playerStage,hasNumber,interestLevel} from './connections.js';
import {commitmentStage,titleFor} from './relationship-titles.js';
import {kin,isPartner} from './cast-links.js';
import {peerStages} from './population.js';
import {duration} from './shared-past.js';
import {homeOf} from './residences.js';
import {dayTime} from './agenda.js';
export const mapCategories={all:'All',family:'Family',romance:'Romance',friends:'Friends',local:'Home & neighbors',work:'Work & school',tension:'Rivals',met:'Other ties'};
export const castName=(s,id)=>id==='player'?s.name:s.config.cast[id].name;
export const characterSet=(s,director=false)=>['player',...Object.keys(s.people).filter(id=>s.config.cast[id]&&(director||knownToPlayer(s.people[id])))];
export const nodePage=6;
const cap=text=>text?text[0].toUpperCase()+text.slice(1):'';
const privateTie=(s,a,b)=>s.people[a]?.castTies?.[b]?.quiet||s.people[b]?.castTies?.[a]?.quiet;
const seenLimit=256;
export function sawPair(s,a,b){
 if(privateTie(s,a,b)||!knownToPlayer(s.people[a])||!knownToPlayer(s.people[b]))return;
 const [one,two]=[a,b].sort(),list=s.seenPairs??=[];
 const i=list.findIndex(v=>v.a===one&&v.b===two);
 if(i>=0)list.splice(i,1);
 list.unshift({a:one,b:two,at:s.time});
 if(list.length>seenLimit)list.length=seenLimit;
}
export function validPairs(s,actor){
 const rows=s.seenPairs;
 if(rows==null)return true;
 return Array.isArray(rows)&&rows.length<=seenLimit&&rows.every(v=>v&&actor(v.a)&&actor(v.b)&&v.a<v.b&&
   Number.isSafeInteger(v.at)&&v.at>=0&&v.at<=s.time)&&new Set(rows.map(v=>v.a+'|'+v.b)).size===rows.length;
}
const pair=a=>a==='family'?'family':a==='rival'?'tension':a==='ex'?'romance':null;
function own(s,focus,id,director){
 const target=focus==='player'?id:focus,card=s.config.cast[target],p=s.people[target],other=id==='player';
 if(!p||!director&&!knownToPlayer(p))return;
 const partner=commitmentStage(p),relation=playerStage(p,card),friend=friendship(p);
 const more=partner||relation!==friend&&p.relation!=='family';
 const key=partner?'romance':pair(p.relation)||(more?'romance':/friend|ally/i.test(friend)?'friends':friend==='Former partner'?'romance':'met');
 const tags=[key];
 if(more&&!partner&&friend.includes('riend'))tags.push('friends');
 const notes=[];
 if(card.playerPast)notes.push('Shared past · '+duration(card.playerPast.years));
 if(p.lastSeen!=null)notes.push('Last seen · '+dayTime(p.lastSeen));
 if(hasNumber(s,target))notes.push('Numbers exchanged');
 if((p.met||p.familiarity)&&s.config.romance!=='off'&&p.relation!=='family')notes.push('Their interest in you · '+interestLevel(s,target).label);
 const label=other?partner?titleFor(partner,s.config.player):p.relation==='family'?'Family':relation:relation;
 return {id,tags,label,notes,known:knownToPlayer(p),partner};
}
function parallel(s,a,b,director){
 const p=s.people[a],other=s.people[b],link=p.life?.connections?.[b],tie=p.castTies?.[b],back=other.castTies?.[a];
 const quiet=privateTie(s,a,b);
 if(!director&&quiet)return;
 const sighting=s.seenPairs?.find(v=>v.a===a&&v.b===b||v.a===b&&v.b===a);
 const publicEvent=s.community?.events.find(e=>e.seen&&!e.quiet&&e.actors.includes(a)&&e.actors.includes(b)&&
    ['friends','family','party','introduction','rivalry','truce'].includes(e.type));
 const witnessed=Math.max(sighting?.at??-1,publicEvent?.time??-1);
 const notes=[],tags=[];
 let label;
 if(tie&&(tie.kind!=='aware'||director)){
    const kind=tie.kind;
    label=cap(tie.label.replace(/^(?:my |an? )/i,''));
    if(kin(kind))tags.push('family');
    else if(isPartner(kind)||kind==='ex'){
       tags.push('romance');
       if(isPartner(kind))label=titleFor({dating:'Dating',engaged:'Engaged',married:'Married'}[kind],s.config.cast[b]);
    }
    else if(['coworkers','classmates','mentor','guild'].includes(kind))tags.push('work');
    else if(['neighbors','housemates'].includes(kind))tags.push('local');
    else if(['rivals','enemies'].includes(kind))tags.push('tension');
    else if(['friends','best','childhood','allies'].includes(kind))tags.push('friends');
    else tags.push('met');
    if(tie.past)notes.push('Shared past · '+duration(tie.past.years));
 }
 if(director&&back?.kind==='aware') {label='Has heard of them';tags.push('met');}
 if(director&&link){
   const stage=peerStages[link.stage];
   if(!label||link.stage>=5){
      label=titleFor(stage,s.config.cast[b])||stage;
      tags.unshift(link.stage>=4?'romance':link.stage>=2?'friends':'met');
   }
   if(!kin(tie?.kind)&&!isPartner(tie?.kind)&&link.stage>=2&&link.stage<=3&&!tags.includes('friends'))tags.push('friends');
   notes.push(stage+' since '+dayTime(link.since));
   if(link.turns>1)notes.push(link.turns+' interactions over '+link.days+' day'+(link.days===1?'':'s'));
 }
 if((tie?.kind==='married'||director&&link?.stage===7)&&!tags.includes('family'))tags.push('family');
 const rival=s.community?.ties.find(t=>t.actors.includes(a)&&t.actors.includes(b));
 if(director&&rival?.rival||publicEvent?.type==='rivalry'){
    if(!tags.includes('tension'))tags.unshift('tension');label='Rival';
 }else if(publicEvent?.type==='truce'&&label==='Rival'){label='Made peace';tags.splice(0,tags.length,'met');}
 if(witnessed>=0){
    if(!label){label='Seen together';tags.push('met');}
    notes.push('Seen together · '+dayTime(witnessed));
 }
 if(quiet)notes.unshift('Private connection');
 return {id:b,tags,label,notes,quiet:!!quiet,known:knownToPlayer(other)};
}
export function edge(s,a,b,director=false){
 if(a===b||[a,b].some(id=>id!=='player'&&(!Object.hasOwn(s.people,id)||(!director&&!knownToPlayer(s.people[id])))))return;
 const result=a==='player'||b==='player'?own(s,a,b,director):parallel(s,a,b,director);
 if(!result)return;
 const home=homeOf(s.config,a);
 if(home&&homeOf(s.config,b)===home){
    if(!result.tags.includes('local'))result.tags.push('local');
    if(!result.label)result.label='Housemate';
    result.notes.push('Same household');
 }
 if(!result.label)return;
 result.kind=result.tags[0];
 return result;
}
export function network(s,focus='player',director=false,filter='all',page=0){
 const all=characterSet(s,director);
 if(!all.includes(focus))focus='player';
 const edges=all.map(id=>edge(s,focus,id,director)).filter(Boolean);
 const weight=x=>x.partner?0:1+Object.keys(mapCategories).indexOf(x.kind);
 edges.sort((a,b)=>weight(a)-weight(b)||castName(s,a.id).localeCompare(castName(s,b.id)));
 const categories=Object.fromEntries(Object.entries(mapCategories).filter(([k])=>k==='all'||edges.some(e=>e.tags.includes(k))));
 if(!Object.hasOwn(categories,filter))filter='all';
 const matching=edges.filter(e=>filter==='all'||e.tags.includes(filter));
 const pages=Math.max(1,Math.ceil(matching.length/nodePage));
 page=Math.max(0,Math.min(pages-1,Math.trunc(page)||0));
 const visible=matching.slice(page*nodePage,(page+1)*nodePage);
 const between=[];
 for(const [i,x] of visible.entries())for(let j=i+1;j<visible.length;j++){
    const y=visible[j];
    const other=edge(s,x.id,y.id,director)||edge(s,y.id,x.id,director);
    if(other)between.push({from:i,to:j,kind:other.kind});
 }
 return {all,focus,filter,categories,page,pages,visible,between,count:matching.length};
}
