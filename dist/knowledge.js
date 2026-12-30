// No global pool of secrets. Evidence is kept by the person who acquired
// it. Only a deliberately shareable *claim* can pass between two friends.
import {selfAware,natureName} from './identity.js';
import {statements,promisePrivate,wordScore} from './commitments.js';
import {feel} from './feelings.js';
import {dayTime} from './agenda.js';
export const evidence=['told','heard','witnessed','suspected','rumor','shown'];
export const factLimit=c=>c?.mainCharacter?120:36;
const same=(a,b)=>a.toLowerCase().replace(/[^\p{L}\d]/gu,'')===b.toLowerCase().replace(/[^\p{L}\d]/gu,'');
const share=/^(?:spread the word|you (?:can|may) tell (?:everyone|anyone|people|the others)|please tell everyone|it's public knowledge)(?: that|[,:])? (.+)/i;
export const confidential=raw=>promisePrivate(raw)||/\b(?:my secret (?:is|was)|keep it to yourself|this is a secret|remember this secret|secretly|in confidence|between (?:the two of )?us|don['’]t repeat this)\b/i.test(raw);
const slot=text=>{
 const m=text.match(/\bmy (favou?rite [\p{L}-]+|birthday|name|occupation|hometown|allerg(?:y|ies)|pronouns|home town) (?:is|are)\b/iu);
 if(m)return m[1].toLowerCase().replace('favourite','favorite').slice(0,100);
 if(/\bi (?:live in|am from|grew up in)\b/i.test(text))return text.match(/\b(live in|am from|grew up in)\b/i)[1].toLowerCase();
};
export function learn(s,id,fact){
 const p=s.people[id],facts=p.facts??=[];
 const older=facts.find(a=>fact.topic&&a.topic===fact.topic||same(a.text,fact.text));
 if(older){
    if(['suspected','rumor'].includes(fact.how)&&!['suspected','rumor'].includes(older.how))return;
    if(same(older.text,fact.text)&&older.how===fact.how&&!fact.privateMatter&&!fact.shareable)return;
    facts.splice(facts.indexOf(older),1);
 }
 const entry={time:s.time,how:fact.how,text:fact.text.slice(0,280),privateMatter:!!fact.privateMatter};
 if(fact.source)entry.source=fact.source;
 if(fact.topic)entry.topic=fact.topic.slice(0,100);
 if(fact.shareable&&!entry.privateMatter&&fact.how==='told')entry.shareable=true;
 facts.unshift(entry);
 if(facts.length>factLimit(s.config.cast[id])){
    const index=facts.findLastIndex(f=>!f.privateMatter||f.how==='rumor');
    facts.splice(index===-1?facts.length-1:index,1);
 }
 return entry;
}
export function learnNature(s,id,how='witnessed',privateMatter=false){
 const pc=s.config.player,p=s.people[id];
 if(how!=='suspected'){
   p.knowsForm=true;
   if(how==='witnessed')p.sawForm=true;
   else p.toldForm=true;
 }
 if(!pc.hidden)return;
 const prior=p.facts?.find(f=>f.topic==='nature');
 if(how==='suspected'&&p.knowsForm||prior?.how==='witnessed'||prior?.how===how)return;
 learn(s,id,{topic:'nature',how,privateMatter:privateMatter||how==='told',
    text:how==='suspected'?'I saw an unusual display of magic. I don’t know what caused it.':
      how==='witnessed'?'I saw the player’s true form, '+natureName(pc)+'.':'The player revealed their true nature as '+natureName(pc)+'.'});
 if(!prior||prior.how==='suspected')feel(s,id,how==='told'?'confidence':'discovery');
}
function declaration(s,line){
 if(!s.config.player.hidden||!selfAware(s))return false;
 const words=line.match(/(?:^|[,;:]\s*|^.*?\b(?:confess|admit|truth is|whisper|tell you)(?: that)?\s+)(?:actually,? |secretly,? )?i(?: am|'m) (?:actually |really |secretly |in fact )?(?:a |an )?(.+)/i);
 if(!words)return false;
 const species=natureName(s.config.player).toLowerCase();
 const tail=words[1].toLowerCase();
 return !!species&&tail.startsWith(species)&&/^(?:[.!,;]|$| (?:in (?:human form|disguise)|but|and|from)\b)/.test(tail.slice(species.length));
}
export function hearFacts(s,id,speech,witnesses,quiet){
 const secret=confidential(speech);
 for(const line of statements(speech).slice(0,10)){
   if(declaration(s,line)){
     for(const key of witnesses)learnNature(s,key,'told',quiet||secret);
     continue;
   }
   const invitation=line.match(share)?.[1];
   const rumor=line.match(/^(?:i (?:heard|was told)|rumou?r has it|people say|apparently)(?: that|,)? (.+)/i)?.[1];
   const topic=slot(line);
   const keyFact=topic||/\b(?:remember (?:this|that)|i(?:'m| am) allergic to|i (?:have|lost) (?:an?|two|three|my) (?:sister|brother|pet|daughter|son|cat|dog|parent)|i work (?:as|at)|my (?:brother|sister|mother|father|dog|cat) (?:is|lives|works)|i used to live)\b/i.test(line);
   if(!invitation&&!rumor&&!keyFact&&!confidential(line))continue;
   const text=invitation||rumor||line;
   // A message can be private and still give express permission to relay
   // one sentence. A confidence, identity or quoted claim never qualifies.
   const restricted=secret||/\b(?:secret|identity|disguise|true (?:form|nature)|hidden|in confidence|between us|told me|heard|rumou?r)\b/i.test(text)||
     (s.config.player.hidden&&text.toLowerCase().includes(natureName(s.config.player).toLowerCase()));
   const allowed=!!invitation&&!restricted;
   for(const who of witnesses){
     learn(s,who,{text,how:rumor?'rumor':who===id?'told':'heard',topic:rumor?undefined:topic,
       privateMatter:restricted||quiet&&!allowed,shareable:allowed&&who===id,source:'player'});
   }
 }
}
export function seeMessage(s,id,row){
 if(row?.tag!=='text'||!row.text)return;
 learn(s,id,{text:row.text,how:'shown',source:row.who==='you'?'player':row.id,privateMatter:true});
}
// Called only after an actual conversation between residents in one room.
// No searching of messages, personal memories or player-authored secrets.
export function passNews(s,from,to){
 const a=s.people[from],b=s.people[to];
 if(!a||!b||from===to||Math.min(a.life.contacts[to]??38,b.life.contacts[from]??38)<45)return;
 const news=a.facts?.find(f=>f.shareable&&f.how==='told'&&!f.privateMatter&&!f.relayed&&
   f.time<s.time&&s.time-f.time<=3*1440&&!b.facts?.some(x=>same(x.text,f.text)));
 if(!news)return;
 const claim=learn(s,to,{text:news.text,how:'rumor',source:from});
 if(claim){news.relayed=true;return claim;}
}
export function evidenceLabel(s,f){
 const source=f.source==='player'?'the player':s.config.cast[f.source]?.name;
 return ({told:'Told by the player',heard:'Heard in person',witnessed:'Saw firsthand',suspected:'Suspicion only',
   shown:'Read one shown text from '+(source||'a contact'),rumor:'Unverified, heard from '+(source||'someone else')})[f.how];
}
export function knownFacts(s,id,input,privateTurn){
 const list=s.people[id].facts||[];
 const relevant=f=>wordScore(input,f.text)*8+(f.topic==='nature'&&/\b(?:nature|human|creature|identity|magic|what am i|true form)\b/i.test(input)?20:0)+
  (f.how==='rumor'&&/\b(?:rumou?rs?|news|heard|gossip)\b/i.test(input)?16:0);
 return list.filter(f=>(privateTurn||!f.privateMatter)&&
    (relevant(f)>0||f.topic==='nature'||s.time-f.time<=1440&&['told','rumor'].includes(f.how)))
    .sort((a,b)=>relevant(b)-relevant(a)||b.time-a.time).slice(0,4);
}
export function knowledgeContext(s,id,input,privateTurn){
 const items=knownFacts(s,id,input,privateTurn).map(f=>({
   evidence:evidenceLabel(s,f),detail:f.text,when:dayTime(f.time),...(f.privateMatter?{private:true}:{})
 }));
 return items.length?items:undefined;
}
