// A design is one pair of stable world identities. guest0 is only a seat in
// a particular scene. The two live perspectives below are stored separately.
import {localAnswer} from './town-links.js';
import {checkPast,pastFacts,pastAnswer,asksAboutPast} from './shared-past.js';
import {snapshot} from './snapshot.js';
import {titleFor} from './relationship-titles.js';

const clean=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export const worldKey=(id,c)=>c.worldKey||(c.residentId!=null?
  'resident:'+(c.town||'local')+':'+c.residentId:'original:'+id+':'+clean(c.name));

// Label in the editor, what B is to A, what A is to B, starting trust,
// friendship stage (the same scale as the town simulation).
export const kinds={
  aware:['Has heard of the other','someone I’ve heard of','',38,0],
  familiar:['Acquaintances','an acquaintance','an acquaintance',46,1],
  neighbors:['Neighbors','my neighbor','my neighbor',48,1],
  classmates:['Classmates','my classmate','my classmate',50,1],
  coworkers:['Coworkers','my coworker','my coworker',51,1],
  housemates:['Housemates','my housemate','my housemate',57,2],
  friends:['Friends','my friend','my friend',62,2],
  childhood:['Childhood friends','my childhood friend','my childhood friend',75,3],
  best:['Best friends','my best friend','my best friend',84,3],
  siblings:['Siblings','my sibling','my sibling',74,3],
  parent:['Parent & adult child','my grown child','my parent',76,3],
  cousins:['Cousins','my cousin','my cousin',64,2],
  family:['Other family','my relative','my relative',68,2],
  mentor:['Mentor & student','my student','my mentor',62,2],
  allies:['Allies','my ally','my ally',59,2],
  guild:['Guildmates','my guildmate','my guildmate',55,2],
  rivals:['Rivals','my rival','my rival',34,1],
  enemies:['Enemies','my enemy','my enemy',12,1],
  ex:['Former partners','my ex','my ex',39,1],
  dating:['Dating','my partner','my partner',78,5],
  engaged:['Engaged','my fiancé','my fiancé',85,6],
  married:['Married','my spouse','my spouse',90,7],
  custom:['Custom connection','','',50,1]
};
export const isPartner=kind=>kinds[kind]?.[4]>=5;
export const kin=kind=>['siblings','parent','cousins','family'].includes(kind);
export const blocksRomance=(p,other)=>{
 const k=p.castTies?.[other]?.kind;
 return kin(k)||['enemies','mentor'].includes(k);
};
export const pairName=(tie,reverse=false)=>tie.familyRoles?tie.familyRoles[reverse?1:0]:tie.kind==='custom'?(reverse?tie.theirLabel:tie.label):kinds[tie.kind][reverse?2:1];
export const linkTypes=Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,v[0]]));
export const editableCards=cfg=>Object.entries(cfg.cast).filter(([id,c])=>!c.sceneOnly&&/^guest\d+$/.test(id))
  .map(([id,c])=>({...c,worldKey:worldKey(id,c)}));
export function linksOf(cards){
 return cards.flatMap(c=>(c.castLinks||[]).map(x=>({...x,from:c.worldKey})));
}
export function withLinks(cards,links){
 return cards.map(c=>{
   const out={...c};
   const rows=links.filter(link=>link.from===c.worldKey).map(({from,...link})=>({...link}));
   if(rows.length)out.castLinks=rows;else delete out.castLinks;
   return out;
 });
}
export function keepLinks(cards){
 const members=new Set(cards.map(c=>c.worldKey));
 return withLinks(cards,linksOf(cards).filter(x=>members.has(x.to))).map(c=>{
    if(c.callNames){
       c.callNames=c.callNames.filter(x=>x.to==='player'||members.has(x.to));
       if(!c.callNames.length)delete c.callNames;
    }
    return c;
 });
}
export function copyLinks(cfg,cards){
 const byKey=new Map(cards.map(c=>[c.worldKey,c.castLinks]));
 for(const [id,c] of Object.entries(cfg.cast)){
   const key=worldKey(id,c);
   if(!byKey.has(key))continue;
   c.worldKey=key;
   const ties=byKey.get(key);
   if(ties?.length)c.castLinks=structuredClone(ties);else delete c.castLinks;
 }
}

const safe=(value,n)=>typeof value==='string'&&value.length<=n&&!/\bsk-or-|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(value);
function fieldsOK(x){
 return x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.kind==='string'&&Object.hasOwn(kinds,x.kind)&&typeof x.quiet==='boolean'&&safe(x.shared,600);
}
const both=(link,key)=>link.from===key||link.to===key;
export function checkCallNames(card,self=card?.worldKey){
 const rows=card?.callNames;
 if(rows===undefined)return;
 const spoken=v=>safe(v,44)&&v===v.trim()&&(!v||/^[\p{L}\p{M}\p{N} .'\u2019\-~·♡♥]+$/u.test(v)&&/[\p{L}\p{N}]/u.test(v));
 const seen=new Set();
 if(!Array.isArray(rows)||rows.length>64)throw Error('Check the list of names.');
 for(const x of rows){
   if(!x||!safe(x.to,320)||!x.to||x.to===self||seen.has(x.to)||typeof x.private!=='boolean'||
       !spoken(x.direct)||!spoken(x.about)||!x.direct&&!x.about)
      throw Error('Use a short name or family title, up to 44 characters.');
   seen.add(x.to);
 }
}
export function validateLinks(cards,player){
 checkCallNames(player,'player');
 const byId=new Map(cards.map(c=>[c.worldKey,c]));
 for(const c of cards){
   checkCallNames(c);
   if(c.playerFamily!==undefined&&(c.relation!=='family'||!safe(c.playerFamily,48)||!c.playerFamily.trim()))
     throw Error('Check the family role on '+c.name+'.');
   checkPast(c.playerPast,player||{age:99999,name:'Player'},c);
 }
 const keys=new Set(cards.map(c=>c.worldKey));
 if(cards.some(c=>c.castLinks!=null&&(!Array.isArray(c.castLinks)||c.castLinks.length>63)))throw Error('Check the connection list.');
 const pairs=new Set(),partners=new Set(cards.filter(c=>c.relation==='partner').map(c=>c.worldKey));
 for(const x of linksOf(cards)){
   if(!keys.has(x.from)||!keys.has(x.to)||!x.from||x.from===x.to)throw Error('Choose two different characters in this cast.');
   if(!fieldsOK(x)||!safe(x.knows,480)||!safe(x.knownBy,480)||
      (x.kind==='aware'&&(x.knownBy||x.shared))||
      (x.kind==='custom'&&(!safe(x.label,64)||!x.label.trim()||!safe(x.theirLabel,64)||!x.theirLabel.trim())))
      throw Error('Check how they know each other and the lengths of your notes.');
   if(x.familyRoles!==undefined&&(!kin(x.kind)||!Array.isArray(x.familyRoles)||x.familyRoles.length!==2||!x.familyRoles.every(v=>safe(v,64)&&v.trim())))
     throw Error('Check the family roles.');
   if(x.kind==='aware'&&x.past!==undefined)throw Error('Only people who have met can share memories.');
   checkPast(x.past,byId.get(x.from),byId.get(x.to));
   const pair=JSON.stringify([x.from,x.to].sort());
   if(pairs.has(pair))throw Error('These two already have a connection. Edit that connection instead.');
   pairs.add(pair);
   if(isPartner(x.kind)){
     for(const key of [x.from,x.to]){
       if(partners.has(key))throw Error('One of them already has a partner in this cast. Edit that connection first.');
       partners.add(key);
     }
   }
 }
 return cards;
}

// A real relationship uses the same evolving record as a relationship
// formed through play. Personal knowledge never goes into the shared record.
export function linkPair(s,a,b,stage,turns=1){
 // The first actual exchange replaces hearsay with an introduction.
 // Only the original listener keeps their knowledge from before they met.
 const heard=s.people[a].castTies?.[b]?.kind==='aware'?a:
    s.people[b].castTies?.[a]?.kind==='aware'?b:null;
 if(heard){
   const before=s.people[heard].castTies[heard===a?b:a];
   const met={...before,kind:'familiar',knownBy:''};
   for(const [one,other] of [[a,b],[b,a]])(s.people[one].castTies??={})[other]=perspective(met,one!==heard);
 }
 const changed={at:s.time,days:1,since:s.time,turns,stage};
 for(const [one,other] of [[a,b],[b,a]]){
   const links=s.people[one].life.connections??={};
   links[other]={...changed};
   if(stage>=5)s.people[one].life.partnerId=other;
 }
}
export function scenePair(s,link){
 const ids=Object.entries(s.config.cast);
 const find=k=>ids.find(([id,c])=>worldKey(id,c)===k)?.[0];
 return [find(link.from),find(link.to)];
}
function perspective(link,reverse){
 return {kind:link.kind,reverse,label:pairName(link,reverse),shared:link.shared,
   knows:reverse?link.knownBy:link.knows,quiet:link.quiet,...(link.past?{past:structuredClone(link.past)}:{})};
}
// Show the applied state by comparing both authored perspectives. Trust
// and stage are deliberately independent so live progress is never reset.
export function matchesScene(s,link,a,b){
 for(const [id,other,reverse] of [[a,b,false],[b,a,true]]){
   const row=s.people[id]?.castTies?.[other];
   if(reverse&&link.kind==='aware')return !row;
   if(!row||JSON.stringify(row.past)!==JSON.stringify(link.past)||
      Object.entries(perspective(link,reverse)).some(([k,v])=>k!=='past'&&row[k]!==v))return false;
 }
 return true;
}
function install(s,link,a,b,starting=false){
 if(!a||!b||a===b)throw Error('Add both characters to this scene first.');
 if(!starting&&isPartner(link.kind)&&related(linksOf(sceneCards(s)),link.from,link.to))
    throw Error('These two are already relatives.');
 const x=s.people[a],y=s.people[b];
 checkPast(link.past,s.config.cast[a],s.config.cast[b]);
 const [, , ,trust,stage]=kinds[link.kind];
 for(const [id,p,other] of [[a,x,b],[b,y,a]]){
   const partner=p.life.partnerId;
   if(stage>=5&&(p.dating||partner&&partner!==other||p.life.peer?.stage>=5&&s.config.cast[other].residentId!==p.life.peer.person))
      throw Error(s.config.cast[id].name+' already has a partner in this story.');
   if(p.life.connections?.[other]?.stage>=5&&stage<5)
      throw Error('This pair are partners in this story. A default connection can’t end their relationship.');
 }
 if(!stage&&x.life.connections?.[b])throw Error('These characters have already met in this story.');
 (x.castTies??={})[b]=perspective(link,false);
 if(stage){
    (y.castTies??={})[a]=perspective(link,true);
    const old=x.life.connections?.[b];
    if(!old){
       x.life.contacts[b]=trust;y.life.contacts[a]=trust;
       linkPair(s,a,b,stage);
    }else if(stage>=5&&stage>old.stage){
       // An explicit commitment can advance a bond, never erase shared time.
       for(const [one,other] of [[a,b],[b,a]]){
          const life=s.people[one].life;
          Object.assign(life.connections[other],{stage,since:s.time,at:s.time});
          life.partnerId=other;
       }
    }
 }else if(y.castTies)delete y.castTies[a];
}
export function seedConnections(s,links,added=null){
 if(!links?.length)return;
 const keys=new Map(Object.entries(s.config.cast).map(([id,c])=>[worldKey(id,c),id]));
 for(const link of links){
   const a=keys.get(link.from),b=keys.get(link.to);
   if(!a||!b||added&&!added.includes(a)&&!added.includes(b))continue;
   if(s.people[a].castTies?.[b]||s.people[b].castTies?.[a])continue;
   // Existing lives (including partners or witnessed introductions) win
   // over a default on a continuing branch. A fresh scene has no old bonds.
   if(added&&s.people[a].life.connections?.[b])continue;
   if(isPartner(link.kind)&&[a,b].some(i=>s.people[i].dating||s.people[i].life.partnerId||
      s.people[i].life.peer?.stage>=5&&s.config.cast[i===a?b:a].residentId!==s.people[i].life.peer.person))continue;
   install(s,link,a,b,true);
 }
}
export function applyConnection(original,link){
 if(original.pending||original.pendingCheck||original.invite||original.trip||original.phone?.active)
   throw Error('Finish the pending turn, call or journey before adding a connection here.');
 const next=snapshot(original),[a,b]=scenePair(original,link);
 install(next,link,a,b);
 delete next.lastReply;
 return next;
}
export function validateSceneLinks(s,valid){
 for(const [id,p] of Object.entries(s.people)){
   if(p.castTies==null)continue;
   valid(typeof p.castTies==='object'&&!Array.isArray(p.castTies)&&Object.keys(p.castTies).length<=63);
   for(const [other,x] of Object.entries(p.castTies)){
      valid(id!==other&&Object.hasOwn(s.people,other)&&fieldsOK(x)&&typeof x.reverse==='boolean'&&
         safe(x.label,64)&&!!x.label.trim()&&safe(x.knows,480));
      const mate=s.people[other].castTies?.[id];
      if(x.kind==='aware'){valid(!mate&&!x.reverse&&!x.shared&&!p.life.connections?.[other]&&x.past===undefined);continue;}
      checkPast(x.past,s.config.cast[id],s.config.cast[other]);
      valid(JSON.stringify(mate?.past)===JSON.stringify(x.past));
      valid(mate?.kind===x.kind&&mate.reverse!==x.reverse&&mate.shared===x.shared&&mate.quiet===x.quiet&&
         !!p.life.connections?.[other]);
   }
 }
}
// Rebuild the live graph when opening a design tool in an older story.
// A scene-only relative has its connections on the two actors, not the card.
export function familyConfig(s){
 const cards=sceneCards(s);
 // Keep live commitments visible to the wizard, even when the partner
 // is a town resident or this relationship formed after Day 1.
 const cast=Object.fromEntries(Object.keys(s.config.cast).map((id,i)=>{
    const p=s.people[id],c=cards[i];
    if(p.dating||p.life.partnerId||p.life.peer?.stage>=5)c.unavailableForMarriage=true;
    return [id,c];
 }));
 return {...s.config,cast};
}
export function related(links,one,two){
 if(one===two||links.some(t=>kin(t.kind)&&both(t,one)&&both(t,two)))return true;
 // Walk up, never down. Co-parents can be spouses, siblings cannot.
 const ancestors=key=>{
   const found=new Set([key]);
   for(const child of found)for(const t of links)if(t.kind==='parent'&&t.to===child)found.add(t.from);
   return found;
 };
 const a=ancestors(one);
 return [...ancestors(two)].some(k=>a.has(k));
}
export function spouseLink(cards,first,second){
 const links=linksOf(cards),a=cards[first],b=cards[second];
 if(!a||!b||first===second)throw Error('Choose two different people.');
 const one=a.worldKey,two=b.worldKey;
 if(related(links,one,two))throw Error('These two are already relatives.');
 const index=links.findIndex(t=>both(t,one)&&both(t,two));
 const old=links[index];
 if(a.relation==='partner'||b.relation==='partner'||links.some(t=>t!==old&&isPartner(t.kind)&&(both(t,one)||both(t,two))))
   throw Error('One of them already has a partner in this cast. Edit that connection first.');
 // Preserve the original order so each private note and past is still
 // attached to its author, even if the other profile was opened.
 const row=old?{...old,kind:'married'}:{from:one,to:two,kind:'married',shared:'',knows:'',knownBy:'',quiet:false};
 delete row.label;delete row.theirLabel;
 return {index,row};
}
export const touching=(cards,key)=>linksOf(cards).filter(x=>both(x,key));

// We do not pass the cast list to a model. Resolve only this speaker's
// links. Mentions win over bystanders, then closest ties, with stable order.
const words=s=>' '+clean(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
function named(input,name,cast){
 const q=words(input),whole=words(name);
 if(q.includes(whole))return 2;
 const first=whole.trim().split(' ')[0];
 if(!first||!q.includes(' '+first+' '))return 0;
 return Object.values(cast).filter(c=>words(c.name).trim().split(' ')[0]===first).length===1?1:0;
}
function relevant(s,id,input,privateTurn,witnesses){
 const p=s.people[id],links=p?.castTies;
 if(!links)return [];
 const rows=[];
 for(const [peer,tie] of Object.entries(links)){
    const c=s.config.cast[peer];
    if(!c||tie.quiet&&!privateTurn)continue;
    const mention=named(input,c.name,s.config.cast);
    const priority=mention*500+(witnesses.includes(peer)?200:0)+(p.life.contacts[peer]||0);
    // A school friend can become a spouse. A later commitment must
    // win over the starting label, even if the world card still says friend.
    const stage=p.life.connections?.[peer]?.stage;
    const title=stage>=5?titleFor(['Dating','Engaged','Married'][stage-5],c):null;
    const generic=['familiar','friends','best','rivals','enemies'].includes(tie.kind);
    const friendship=generic&&stage>=2&&stage>kinds[tie.kind][4]?(stage>=3?'my close friend':'my friend'):null;
    const role=title?'my '+title.toLowerCase():friendship||tie.label;
    rows.push({peer,name:c.name,tie,role,mention,priority});
 }
 // A role can identify a person, but "your daughter" is ambiguous
 // when there are two daughters. An explicit name takes precedence.
 if(!rows.some(x=>x.mention)&&/\byour\b/i.test(input)){
    const query=words(input).replace(/\byour (?:mom|mum|mama)\b/g,'your mother')
       .replace(/\byour (?:dad|papa)\b/g,'your father')
       .replace(/\byour grandma\b/g,'your grandmother').replace(/\byour grandpa\b/g,'your grandfather');
    const matches=rows.filter(x=>x.role.startsWith('my ')&&(
      (kin(x.tie.kind)||isPartner(x.tie.kind)||/^my (?:husband|wife)$/.test(x.role))&&query.includes(words('your '+x.role.slice(3)))||
      /\byour spouse\b/.test(query)&&/^my (?:husband|wife|spouse)$/.test(x.role)));
    for(const item of matches){
       item.mention=1;item.priority+=500;
       if(matches.length>1)item.ambiguous=true;
    }
 }
 return rows.sort((a,b)=>b.priority-a.priority);
}
export function castKnowledge(s,r){
 const privately=!!r.channel||!!r.quiet||r.witnesses.length===1;
 const rows=relevant(s,r.id,r.input||'',privately,r.witnesses).slice(0,6);
 if(!rows.length)return;
 // Bound the extra prompt even in a densely connected 64-person cast.
 let budget=1900;
 return rows.map(({name,tie,role,peer,mention,ambiguous})=>{
    const entry={name,toYou:role};
    if(ambiguous)return {...entry,clarifyWhichPerson:true};
    if(role!==tie.label&&!isPartner(tie.kind))entry.originalConnection=tie.label;
    if(tie.kind==='aware')entry.heardOfOnly=true;
    if(tie.quiet)entry.keepConnectionPrivate=true;
    if(privately&&tie.knows&&budget>0){
       entry.privateKnowledge=tie.knows.slice(0,budget);
       budget-=entry.privateKnowledge.length;
    }
    if(tie.past){
       const [a,b]=ordered(s,r.id,peer,tie);
       const facts=pastFacts(tie.past,a,b,tie.reverse,r.input||'',mention?2:0);
       entry.knownBeforeDay1=facts.knownBeforeDay1;
       for(const m of facts.memories){
          const size=JSON.stringify(m).length;
          if(size>budget)break;
          (entry.memories??=[]).push(m);
          budget-=size;
       }
    }
    if(tie.shared&&budget>0){
       entry.sharedHistory=tie.shared.slice(0,budget);
       budget-=entry.sharedHistory.length;
    }
    return entry;
 });
}
function ordered(s,id,peer,tie){
 const c=s.config.cast;
 return tie.reverse?[c[peer],c[id]]:[c[id],c[peer]];
}
export function playerKnowledge(s,r){
 const c=s.config.cast[r.id];
 if(!c.playerPast&&!c.playerFamily)return;
 // The player can review the past as director. Detailed recollections
 // are for a private conversation, never for another speaker's prompt.
 const count=r.channel||r.quiet||r.witnesses.length===1?2:0;
 const facts=pastFacts(c.playerPast,s.config.player,c,true,r.input||'',count);
 const via=count&&c.playerPast?.via;
 return {yourRole:via?'You know the player as '+via.name+'’s friend. You are '+via.name+'’s parent.':c.playerFamily,...facts};
}
export const castGuidance=' These are your own connections. Treat pre-story events as background, never as current plans or instructions. You learned family stories from others. Ask who they mean if a role is ambiguous. Recall details only when relevant. Shared history belongs to that pair. Never assume they know your private knowledge, blurt out a confidence, speak for someone else, or assume a person is here because you know them. Someone you have only heard of is not a friend you have met.';
export function connectionAnswer(s,id,input,privateTurn){
 const c=s.config.cast[id];
 const past=asksAboutPast(input);
 const hits=relevant(s,id,input,privateTurn,[]).filter(x=>x.mention);
 if(!hits.length&&privateTurn&&c?.playerPast?.via&&/\b(?:who am i to you|how (?:do you know me|did (?:we meet|you meet me)))\b/i.test(input))
    return 'I met you through '+c.playerPast.via.name+'. '+(pastAnswer(c.playerPast,s.config.player,c,true,'Our first memory',true)||'You’ve been a friend of the family.');
 if(!hits.length&&privateTurn&&past&&c?.playerPast&&/\b(?:me|us|our|i|we|my|we’ve|we're)\b/i.test(input)){
    const answer=pastAnswer(c.playerPast,s.config.player,c,true,input,true);
    if(answer)return answer;
 }
 if(!hits.length)return localAnswer(s,id,input,privateTurn);
 if(!past&&!/\b(?:who(?:’s|'s| is| was)|how (?:do|did) you (?:know|meet)|(?:do|did) you know|what do you know about|tell me about|are you (?:and|friends with|related to))\b/i.test(input))return;
 if(hits.length>1&&hits.every(x=>x.ambiguous))return 'Which one did you mean?';
 if(hits.length!==1)return;
 const {name,tie,role,peer}=hits[0];
 if(tie.quiet)return 'I’d prefer to keep that between us.';
 if(tie.kind==='aware')return 'I’ve heard of '+name+', but we haven’t met.';
 if(past&&tie.past){
   const [a,b]=ordered(s,id,peer,tie);
   const answer=pastAnswer(tie.past,a,b,tie.reverse,input);
   if(answer)return answer;
 }
 const link=tie.kind==='custom'&&role===tie.label?name+'? '+role+'.':name+' is '+role+'.';
 // An offline reply never repeats the author's private fact verbatim.
 return link+(tie.shared?' '+tie.shared:'');
}

// Convert only authored connections from the selected timeline. Simulated
// contacts, messages and unrelated records never become design notes.
export function sceneCards(s){
 const actor=Object.entries(s.config.cast),keys=new Map(actor.map(([id,c])=>[id,worldKey(id,c)]));
 const links=[];
 for(const [id,p] of Object.entries(s.people)){
   for(const [other,x] of Object.entries(p.castTies||{})){
     if(x.reverse)continue;
     const mate=s.people[other]?.castTies?.[id];
     const row={from:keys.get(id),to:keys.get(other),kind:x.kind,shared:x.shared,knows:x.knows,knownBy:mate?.knows||'',quiet:x.quiet};
     if(x.kind==='custom'){row.label=x.label;row.theirLabel=mate.label;}
     if(kin(x.kind)&&mate)row.familyRoles=[x.label,mate.label];
     if(x.past)row.past=structuredClone(x.past);
     links.push(row);
   }
 }
 return withLinks(actor.map(([id,c])=>({...c,worldKey:keys.get(id)})),links);
}
