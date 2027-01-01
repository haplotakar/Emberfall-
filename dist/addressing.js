// Terms of address have a direction. A child may say "Mama" while her
// brother says "Mom" to that same person. Never rewrite either card's name.
import {worldKey} from './cast-links.js';
import {familyTitles,titleFor} from './relationship-titles.js';
import {sexOf} from './names.js';
import {fold} from './regions.js';

export const character=(s,id)=>id==='player'?s.config.player:s.config.cast[id];
export const identityOf=(s,id)=>id==='player'?id:worldKey(id,character(s,id));
const relativeNames={
 mother:['Mom','Mother','Mama','Mum'],father:['Dad','Father','Papa'],
 sister:['Sis','Sister','Big Sis','Little Sis'],brother:['Bro','Brother','Big Bro','Little Bro'],
 grandmother:['Grandma','Grandmother','Nana'],grandfather:['Grandpa','Grandfather','Gramps']
};
const plain={wife:'wife',husband:'husband',spouse:'spouse',mother:'mom',father:'dad',sister:'sister',brother:'brother',grandmother:'grandma',grandfather:'grandpa'};
const kinWords={mom:'mother',mum:'mother',momma:'mother',mama:'mother',mommy:'mother',dad:'father',daddy:'father',papa:'father',sis:'sister',bro:'brother',grandma:'grandmother',grandpa:'grandfather'};
export const familyWords=value=>fold(value).replace(/\b(?:mom|mum|momma|mama|mommy|dad|daddy|papa|sis|bro|grandma|grandpa)\b/g,k=>kinWords[k]);

// Use authored roles, including the generic parent / adult child and
// sibling links on old scenes. A shared surname or an age gap proves nothing.
export function kinOf(s,from,to,privateTurn=true){
 if(!from||!to||from===to||!character(s,to))return;
 let label;
 if(from==='player')label=familyTitles(s,to)?.character;
 else if(to==='player')label=familyTitles(s,from)?.player;
 else{
    const tie=s.people[from]?.castTies?.[to];
    if(tie?.quiet&&!privateTurn)return;
    if(s.people[from]?.life?.connections?.[to]?.stage===7)return titleFor('Married',character(s,to)).toLowerCase();
    if(!tie||!['family','parent','siblings','cousins'].includes(tie.kind))return;
    label=tie.label;
 }
 if(!label)return;
 const role=familyWords(label).replace(/^my /,'').replace(/^(?:adoptive |biological |step ?)/,'');
 const gender=sexOf(character(s,to));
 if(role==='parent'&&gender)return gender==='Female'?'mother':'father';
 if(role==='sibling'&&gender)return gender==='Female'?'sister':'brother';
 return role;
}
export const relativeTerm=(s,from,to,privateTurn)=>plain[kinOf(s,from,to,privateTurn)];
export function preference(s,from,to){
 const rows=character(s,from)?.callNames;
 if(!rows?.length)return;
 const key=identityOf(s,to);
 return rows.find(x=>x.to===key);
}
const shortName=card=>card?.name?.trim().split(/\s+/)[0]||'';
export function addressFor(s,from,to,privateTurn=true,defaults=false){
 const role=kinOf(s,from,to,privateTurn);
 const pref=!defaults&&preference(s,from,to);
 const allowed=pref&&(privateTurn||!pref.private&&!s.people[from]?.castTies?.[to]?.quiet);
 const options=relativeNames[role]||[];
 const name=to==='player'?(s.people[from]?.knownName||''):character(s,to)?.name;
 const fallback=name?name.split(/\s+/)[0]:'';
 const direct=allowed&&pref.direct||options[0]||fallback;
 const about=allowed&&pref.about||(plain[role]?'my '+plain[role]:direct);
 return {role,direct,about,options,custom:!!allowed,special:!!allowed||!!options.length||!!plain[role]};
}
export function withCallName(s,from,to,values){
 const c=character(s,from),key=identityOf(s,to);
 if(!c||!character(s,to)||from===to)throw Error('Pick two different people.');
 const rows=(c.callNames||[]).filter(x=>x.to!==key);
 const direct=values.direct.trim(),about=values.about.trim();
 if(direct||about)rows.push({to:key,direct,about,private:!!values.private});
 const next={...c};
 if(rows.length)next.callNames=rows;else delete next.callNames;
 return next;
}
export function addressMatch(s,from,input,ids,privateTurn=true){
 const words=' '+fold(input)+' ';
 const hits=ids.filter(id=>{
    if(id===from)return false;
    const title=addressFor(s,from,id,privateTurn);
    if(title.custom&&title.direct&&words.includes(' '+fold(title.direct)+' '))return true;
    return !!title.role&&(' '+familyWords(input)+' ').includes(' '+title.role+' ');
 });
 return hits.length===1?hits[0]:undefined;
}

function listener(s,r){
 const group=r.groupId&&s.phone?.groups?.find(g=>g.id===r.groupId);
 const who=group?group.messages.findLast(m=>m.who!==r.id&&m.seen.includes(r.id))?.who:
    r.circle?.lines?.at(-1)?.who;
 return who&&s.people[who]?who:'player';
}
const capital=str=>str.charAt(0).toUpperCase()+str.slice(1);
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const literal=name=>new RegExp('(?<![\\p{L}\\p{N}_])'+name+'(?![\\p{L}\\p{N}_])','gu');
const exclusive=(s,from,other)=>s.people[from]?.castTies?.[other]?.quiet;

// Only the speaker's forms of address belong in their prompt. A listener's
// relatives are relevant when they are public and known to this speaker.
// A private name or an offstage relationship is never a cast directory.
function forms(s,r,forSpeech=false){
 const speaker=r.id,to=listener(s,r),peers=r.witnesses||[speaker];
 const group=r.groupId&&s.phone?.groups?.find(g=>g.id===r.groupId);
 const alone=!group&&!!(r.channel||r.quiet||peers.length===1);
 const who=s.people[speaker];
 if(!who)return [];
 const candidates=new Set(['player',...Object.keys(who.castTies||{}),...Object.keys(s.people[to]?.castTies||{})]);
 const customs=character(s,speaker)?.callNames;
 if(customs?.length||to==='player')for(const [id,c] of Object.entries(s.config.cast)){
   if(c.playerFamily||customs?.some(x=>x.to===worldKey(id,c)))candidates.add(id);
 }
 const list=[];
 for(const id of candidates){
    const c=character(s,id);
    if(id===speaker||!c||group&&id!=='player'&&!group.members.includes(id))continue;
    if(!alone&&exclusive(s,speaker,id))continue;
    const own=addressFor(s,speaker,id,alone);
    const known=id==='player'?who.knownName:c.name;
    const seen=peers.includes(id)||group?.members.includes(id);
    let direct=own.direct,about=own.about;
    // "Your mom" is from the listener's point of view, not the speaker's.
    const hidden=forSpeech&&!alone&&preference(s,speaker,id)?.private;
    if(!own.special&&!hidden){
       const theirs=kinOf(s,to,id,false);
       if(!plain[theirs]||!known||exclusive(s,speaker,id))continue;
       if(!seen&&!who.castTies?.[id]&&!who.life?.connections?.[id])continue;
       about='your '+plain[theirs];direct='';
    }
    if(!known&&id!=='player')continue;
    const mentioned=known&&r.input&&fold(r.input).includes(fold(known.split(' ')[0]));
    const rank=(id===to?100:0)+(r.relay?.guest===id?80:0)+(mentioned?60:0)+(seen?40:0)+(own.custom?10:0);
    list.push({id,rank,name:known||'the player',direct,about,custom:own.custom,
       role:own.role,options:own.options,hidden});
 }
 return list.sort((a,b)=>b.rank-a.rank).slice(0,forSpeech?65:6);
}
export function addressHints(s,r){
 const list=forms(s,r);
 if(!list.length)return;
 return list.map(({name,direct,about})=>({person:name,addressAs:direct||undefined,referToAs:about}));
}
export const addressRule=' Use formsOfAddress from your own viewpoint. Use addressAs when speaking to that person and referToAs when speaking about them. Keep family titles natural, without repeating a name each turn. Use the actual name for an introduction or when explicitly asked.';

// Apply the same result to spoken beats, the phone transcript and memory.
// Never change narration, card labels, a player's words, or an old log.
// Exact names only, with first names allowed only if unique in this cast.
function speechEditor(s,r){
 const formsForActor=forms(s,r,true);
 if(!formsForActor.length)return;
 const counts=new Map();
 for(const c of [s.config.player,...Object.values(s.config.cast)]){
   const key=fold(shortName(c));counts.set(key,1+(counts.get(key)||0));
 }
 const names=new Map(),ambiguous=new Set();
 function add(name,form){
   if(!name||name==='the player')return;
   if(names.has(name)&&names.get(name).id!==form.id)ambiguous.add(name);
   else names.set(name,form);
 }
 for(const form of formsForActor){
   add(form.name,form);
   const first=form.name.split(' ')[0];
   if(counts.get(fold(first))===1)add(first,form);
 }
 // Match a generated family title as well as a card name. A bare "Sis"
 // cannot identify one particular sister when the speaker knows two.
 const roles=new Map();
 for(const form of formsForActor)roles.set(form.role,1+(roles.get(form.role)||0));
 for(const form of formsForActor){
   if(!form.custom&&!form.hidden)continue;
   const pref=preference(s,r.id,form.id);
   if(form.hidden){
      // A model may recall a private nickname from an earlier line.
      // Never include the private term in the public prompt's name list.
      for(const name of [pref.direct,pref.about])if(name&&!counts.has(fold(name)))add(name,form);
      continue;
   }
   if(roles.get(form.role)!==1)continue;
   for(const term of form.options){
      if(counts.has(fold(term)))continue;
      if(pref.direct)add(term,{...form,title:true});
      if(pref.about){
         const words='my '+term.toLowerCase();
         add(words,{...form,reference:true});add(capital(words),{...form,reference:true});
      }
   }
 }
 for(const name of ambiguous)names.delete(name);
 if(!names.size)return;
 const match=literal('(?:'+[...names.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')');
 return text=>text.replace(match,(name,index,line)=>{
    const form=names.get(name);
    const left=line.slice(0,index),right=line.slice(index+name.length);
    const before=left.split(/[.?!…\n]/).at(-1).trim(),after=right.split(/[.?!…\n]/)[0].trim();
    if(form?.reference)return !before&&/^(?:my|our|your|the) /i.test(form.about)?capital(form.about):form.about;
    if(!form||/(?:\b(?:my|your|his|her|our|their) (?:mom|mother|father|dad|sister|brother|sis|bro|parent|daughter|son))[, ]*$/i.test(before)||
        /^, (?:my|your|our|his|her) (?:mother|mom|dad|father|sister|brother|sis|bro|parent)\b/i.test(after)||
        /\b(?:name|named|called|call me|introduce|introducing|known as|this is|meet|remember me|spell|spelled)\b/i.test(before)||
        /(?:^|\s)(?:my|your|our|his|her|their|mr|ms|mrs|dr|miss|professor|mom|dad|sis|bro|mother|father|sister|brother)\.?$/i.test(before)||
        /^(?:is (?:my|your|her|his|the)|is (?:named|called)|was (?:my|your)|here,|,? (?:my|your) \w+[,!])/i.test(after)||
        /^(?:May|Will|Rose|Grace|Joy|Hope|Summer|April|June|Faith)$/.test(name)&&/^\s+\p{Ll}/u.test(right))return name;
    const greeting=/^(?:(?:hey|hi|hello|thanks|thank you|please|okay|ok|wait|listen|welcome back|good (?:morning|afternoon|evening|night)|night|bye|sorry|yes|yeah|no)[ ,!…-]*)$/i.test(before);
    const direct=(greeting||!before||/[,—:]$/.test(before))&&(!after||/^[,!:?—…]/.test(after)||
       /^(?:can|could|will|would|do|did|are|have|please|come|look|wait|you|let's|thanks|tell|help|stop)\b/i.test(after));
    if(direct)return form.direct||name;
    if(form.title||!form.about)return name;
    return !before&&(!form.custom||/^(?:my|our|your|the) /i.test(form.about))?capital(form.about):form.about;
 });
}

export function useAddressNames(s,r,row){
 const edit=speechEditor(s,r);
 if(!edit||!row.text)return;
 if(row.beats?.some(b=>b.kind==='speech')){
   row.beats=row.beats.map(b=>b.kind==='speech'?{...b,text:edit(b.text)}:b);
   row.text=row.beats.map((b,i)=>(!i?'':b.newline?'\n':' ')+(b.kind==='speech'&&!row.channel?'“'+b.text+'”':b.text)).join('');
 }else if(row.channel==='text')row.text=edit(row.text);
 else row.text=row.text.replace(/“([^”]+)”|"([^"]+)"/g,(all,a,b)=>all[0]+edit(a||b)+all.at(-1));
}
