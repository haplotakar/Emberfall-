// A character's selective, lasting account. Build it only from that
// particular character's own memories, never the player's transcript.
import {privateMemory,remembered} from './memory.js';
import {playerLine} from './memory-names.js';
import {knownToPlayer} from './connections.js';
export const lifeKinds={favorite:'Favorite',avoid:'Dislike or allergy',joke:'Inside joke',happy:'Favorite experience',blush:'Embarrassing moment',rift:'Unfinished argument',repair:'Reconciliation',opinion:'Impression of you',birthday:'Birthday',anniversary:'Anniversary',milestone:'Turning point',gift:'Gift'};
export const lifeLimit=card=>card?.mainCharacter?320:100;
const line=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,320);
const fold=text=>line(text).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const intake=(s,id)=>s.people[id].album??=rebuild(s,id);
const personal=k=>k==='birthday'||k==='anniversary';
export const dayNo=time=>Math.floor(time/1440)+1;
export const annual=time=>(dayNo(time)-1)%365+1;
export const due=(item,time)=>!!item.on&&annual(time)===item.on;
const usable=(s,id)=>s.config.cast[id]&&s.people[id]&&knownToPlayer(s.people[id]);
function add(book,item,cap,manual=false){
 const similar=book.entries.find(i=>i.kind===item.kind&&i.private===item.private&&fold(i.text)===fold(item.text));
 if(similar&&!manual)return similar;
 while(book.entries.length>=cap){
    const i=book.entries.findLastIndex(e=>!e.authored&&!personal(e.kind));
    if(i<0){
       if(manual)throw Error('Remove one entry to make space.');
       if(book.entries.every(e=>e.authored))return;
       book.entries.splice(book.entries.findLastIndex(e=>!e.authored),1);
    }else book.entries.splice(i,1);
 }
 const entry={...item,key:++book.seq};
 book.entries.unshift(entry);
 return entry;
}
const kinds=[
 ['avoid',/\b(?:i(?:'m| am) allergic to|i (?:can(?:not|'t) eat|hate|dislike|avoid|can't stand|no longer like|don't like|don't love)|i(?:'m| am) (?:vegan|vegetarian)|my allergy is)\b/i],
 ['birthday',/\b(?:my birthday (?:is|falls)|it's my birthday|today is my birthday)\b/i],
 ['anniversary',/\b(?:our anniversary (?:is|falls)|it's our anniversary|today is our anniversary)\b/i],
 ['joke',/\b(?:our (?:little |old )?(?:inside |running |private )?joke|inside joke|running gag|our code (?:word|name)|we (?:always |used to )?(?:joke|joked|call it|call this)|just between us we call)\b/i],
 ['blush',/\b(?:my most embarrassing|i (?:was|felt) (?:so |really )?embarrassed|i still blush|i'll never live that down)\b/i],
 ['happy',/\b(?:my favou?rite (?:memory|moment|experience|time with)|i(?:'ll| will) never forget (?:how|when|our)|the best day (?:was|of)|remember when (?:we|you and i))\b/i],
 ['rift',/\b(?:i'm still (?:upset|angry|hurt)|we (?:never settled|need to talk about)|i (?:haven't|can't) forgiven? you|i can't get over what)\b/i],
 ['repair',/\b(?:i forgive you|we(?:'ve| have) made up|we're good now|i accept your apology|let's put that behind us)\b/i],
 ['favorite',/\b(?:my favou?rite\b.{0,45}?\b(?:is|are)|i (?:really |absolutely )?(?:love|adore|prefer|like)|i(?:'m| am) fond of)\b/i],
 ['milestone',/\b(?:i (?:just )?(?:graduated|got promoted|got married|moved here|started my first job)|our first (?:date|kiss|trip|dance))\b/i]
];
function classify(s,id,m,book){
 const said=playerLine(m);
 if(!said||said.verb==='acted'&&!said.words.includes('*'))return;
 const source=said.words.replace(/\*[^*]*\*/g,' ').replaceAll('’',"'");
 for(const part of source.replace(/\([^)]*\)/g,' ').split(/[.!?\n]+(?=\s|$)/u).slice(0,5)){
   const words=line(part);
   if(!words||/\b(?:if|imagine|pretend|she said|he said|they said|i lied|just kidding|used to love|would love)\b/i.test(words)||
      /^(?:do|did|would|could|can|is|are|what|why|who|how|when|where|maybe|suppose|whether)\b/i.test(words))continue;
   const kind=kinds.find(([,pat])=>pat.test(words))?.[0];
   if(!kind||kind==='favorite'&&/\bi (?:really |absolutely )?(?:love|like|adore) (?:you|her|him|them|us|it|that|this|when|how|your|to \w+|being)\b/i.test(words))continue;
   const item={kind,text:words,time:m.time,player:true,private:privateMemory(m)||/^(?:texted|said over)/.test(said.verb)||/\b(?:secret|between us|private|don't tell)\b/i.test(words)};
   if(m.place&&s.config.locations?.[m.place])item.where=line(s.config.locations[m.place]).slice(0,95);
   if(personal(kind)){
     const number=Number(words.match(/\bday\s+(\d{1,3})\b/i)?.[1]);
     if(number>=1&&number<=365)item.on=number;
     else if(/\btoday\b/i.test(words))item.on=annual(m.time);
   }
   if(kind==='repair')for(const e of book.entries)if(e.kind==='rift'&&e.private===item.private&&!e.settled){
     e.settled=true;break;
   }
   add(book,item,lifeLimit(s.config.cast[id]));
 }
}
function rebuild(s,id){
 const p=s.people[id],book={seq:0,entries:[]};
 if(!usable(s,id))return book;
 for(const {m} of remembered(p).reverse())classify(s,id,m,book);
 if(p.dating&&Number.isSafeInteger(p.togetherSince)&&p.togetherSince>=0&&p.togetherSince<=s.time){
   add(book,{kind:'anniversary',text:'When we started dating',time:p.togetherSince,private:true,on:annual(p.togetherSince),dating:true},lifeLimit(s.config.cast[id]));
 }
 return book;
}
export function recordHeard(s,id,m){
 if(!usable(s,id))return;
 const p=s.people[id];
 if(!p.album)intake(s,id); // the first line has already entered memory
 else classify(s,id,m,p.album);
}
const impressions={ease:['I can open up more around the player.','I have become more careful about what I share.'],
 security:['I can usually count on the player to follow through.','I prefer to double-check our plans.']};
export function noteImpression(s,id,before,kind){
 if(!usable(s,id)||!['support','kindness','kept','met','broken','missed','slight','closeness','confidence','apology','vulnerability'].includes(kind))return;
 const p=s.people[id];
 for(const axis of Object.keys(impressions)){
   const value=p.development?.[axis];
   if(Math.abs(value)===3&&Math.abs(before[axis]||0)<3){
      const entry=keepMilestone(s,id,'opinion',impressions[axis][value>0?0:1]);
      if(entry)entry.basis=axis;
   }
 }
}
export function lifeEntries(s,id){
 if(!usable(s,id))return [];
 const p=s.people[id],list=(p.album||rebuild(s,id)).entries;
 // Read the established date live so a relationship correction or a
 // discarded take cannot leave a false anniversary behind.
 const live=list.filter(e=>!e.dating||p.dating&&e.time===p.togetherSince);
 if(p.dating&&Number.isSafeInteger(p.togetherSince)&&p.togetherSince>=0&&!live.some(e=>e.dating)){
    live.push({key:0,kind:'anniversary',text:'When we started dating',time:p.togetherSince,private:true,on:annual(p.togetherSince),dating:true});
 }
 return live.sort((a,b)=>b.time-a.time||b.key-a.key);
}
export function editLife(s,id,key,fields){
 if(!usable(s,id))throw Error('Meet this person and learn their name first.');
 const book=intake(s,id);
 const item=book.entries.find(e=>e.key===key);
 if(key&&(!item||item.dating))throw Error('Edit the relationship date from their character card.');
 if(!fields){if(item)book.entries=book.entries.filter(e=>e.key!==key);return;}
 const {kind}=fields,text=line(fields.text);
 if(!Object.hasOwn(lifeKinds,kind)||!text)throw Error('Give this memory a short description.');
 const v={kind,text,time:item?.time??s.time,private:fields.private!==false,authored:true};
 if(kind==='rift'&&fields.settled)v.settled=true;
 if(personal(kind)&&fields.on!==''&&fields.on!=null){
    const n=Number(fields.on);
    if(!Number.isInteger(n)||n<1||n>365)throw Error('Use an annual day from 1 to 365.');
    v.on=n;
 }
 if(item)book.entries[book.entries.indexOf(item)]={...v,key};
 else add(book,v,lifeLimit(s.config.cast[id]),true);
}
export function keepMilestone(s,id,kind,text,time=s.time){
 if(!usable(s,id)||!Object.hasOwn(lifeKinds,kind))return;
 return add(intake(s,id),{kind,text:line(text),time,private:true},lifeLimit(s.config.cast[id]));
}
const filler=new Set('your with about from what when where like this that remember love have what does were will just know think tell today together really favorite favourite again something anything'.split(' '));
export function lifeContext(s,r,privateTurn){
 const p=s.people[r.id];
 if(!p||!usable(s,r.id))return;
 if(!p.album)intake(s,r.id);
 const query=fold(r.input);
 const keys=new Set(query.split(' ').filter(w=>w.length>2&&!filler.has(w)));
 const requested=/(?:favo[u]?rite|enjoy|really like|i like|i love|treat|dessert|order|snack|dinner|bakery)/.test(query)?['favorite','avoid']:
   /(?:joke|nickname|gag|laugh)/.test(query)?['joke']:
   /(?:anniversary|birthday|special day)/.test(query)?['birthday','anniversary']:
   /(?:embarrass|blush)/.test(query)?['blush']:
   /(?:argument|forgive|made up|upset|sorry|fight)/.test(query)?['rift','repair']:
   /(?:think of me|feel about me|opinion)/.test(query)?['opinion']:
   /(?:remember when|first date|first time|memory|remember us)/.test(query)?['happy','milestone','gift']:[];
 const ranks=[];
 for(const e of lifeEntries(s,r.id)){
   if(e.basis&&p.development&&e.text!==impressions[e.basis]?.[p.development[e.basis]>0?0:1]||e.basis&&Math.abs(p.development?.[e.basis]||0)<3)continue;
   if(e.time>s.time||!privateTurn&&e.private||e.time===s.time&&e.player||e.kind==='rift'&&e.settled)continue;
   const m=fold(e.text),annualEvent=due(e,s.time);
   const similar=m.split(' ').filter(w=>keys.has(w)).length;
   const rank=(annualEvent?25:0)+(requested.includes(e.kind)?12:0)+Math.min(5,similar)*4+
     (e.where&&e.where===s.config.locations?.[s.place]&&!r.channel&&dayNo(s.time)>dayNo(e.time)?2:0);
   if(rank>=4||rank&&r.initiative)ranks.push({e,rank,annualEvent});
 }
 if(!ranks.length)return;
 return ranks.sort((a,b)=>b.rank-a.rank||b.e.time-a.e.time).slice(0,3).map(({e,annualEvent})=>({
   kind:lifeKinds[e.kind],day:dayNo(e.time),place:e.where,source:e.player?'the player told you':'your memory',detail:e.text,
   ...(annualEvent?{today:true}:{}),...(e.private?{private:true}:{})
 }));
}
export function validAlbum(p,s){
 const b=p.album;
 return !!b&&Number.isSafeInteger(b.seq)&&b.seq>=0&&Array.isArray(b.entries)&&b.entries.length<=320&&
   new Set(b.entries.map(e=>e?.key)).size===b.entries.length&&b.entries.every(e=>
     e&&Number.isInteger(e.key)&&e.key>0&&e.key<=b.seq&&Object.hasOwn(lifeKinds,e.kind)&&typeof e.text==='string'&&e.text.length<=320&&
     Number.isSafeInteger(e.time)&&e.time>=0&&e.time<=s.time&&typeof e.private==='boolean'&&
     (e.basis==null||Object.hasOwn(impressions,e.basis))&&
     (e.where==null||typeof e.where==='string'&&e.where.length<=95)&&
     (e.on==null||Number.isInteger(e.on)&&e.on>=1&&e.on<=365)&&['settled','player','authored','dating'].every(k=>e[k]==null||typeof e[k]==='boolean'));
}
