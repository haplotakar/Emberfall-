// Read a single scene. Never join a question in one conversation to a
// response in another, or infer a decision from a summary, lore or a card.
import {playerLine} from './memory-names.js';
import {datingProposal,datingAcceptance,declaresLove,spokenOnly} from './relationship-language.js';
import {knownToPlayer} from './connections.js';
import {datingAllowed} from './relationship-rules.js';

export function canRecord(s,id){
 return !s.pending&&!s.pendingCheck&&!s.invite&&datingAllowed(s,id)&&knownToPlayer(s.people[id]);
}
const channel=verb=>verb==='texted'?'text':verb==='said over the phone'?'call':'room';
const line=(who,text,at,channel)=>({who,text,at,channel});
// Most recollections are unrelated to romance. Look for whole words
// before decoding the byline or reading stage directions. Always examine
// the line immediately after an offer, even a single unadorned “Yes”.
const offerWords=/\b(?:girlfriend|boyfriend|girl\s+friend|boy\s+friend|[bg]f|partner|couple|steady|official(?:ly)?|dating|date|relationship)\b/i;
const guardWords=/\b(?:end(?:ed)?|friends?|space|break(?:ing)?|broke|separate|over|done|split|leave me alone|feel that way|together|take it back|changed my mind|want to be with you)\b/i;
const loveWords=text=>/\b(?:love[d]?|fallen)\b/i.test(text)&&/\byou\b/i.test(text);
const possible=text=>typeof text==='string'&&(offerWords.test(text)||guardWords.test(text)||loveWords(text)||/[\uff01-\uff5e]/.test(text));
const stop=/\b(?:let's (?:break up|split up|separate|end (?:it|this|things|our relationship)|(?:just )?(?:be|stay) friends)|(?:i|we) (?:broke up|ended (?:it|our relationship))|i (?:take it back|changed my mind)|(?:i|we) (?:just |only )?(?:want to |should (?:just )?)?(?:break up|split up|be (?:just )?friends|stay (?:just )?friends)|we(?:'re| are) (?:just friends|over|done|breaking up|(?:not|no longer) (?:dating|together|a couple))|i (?:need (?:some )?space|only (?:love|like|see) you as a friend|don't (?:love you|want to date|feel that way|want to be (?:with you|your (?:girlfriend|boyfriend|gf|bf))))|i'm (?:not|no longer) your (?:girlfriend|boyfriend|gf|bf)|we aren'?t (?:dating|together|a couple)|leave me alone|stop (?:dating|calling me your (?:girlfriend|boyfriend|gf|bf)))\b/;
const refusal=/^(?:no(?:[.! ,]|$)|not (?:yet|now)|maybe|i(?:'m| am) not ready|i (?:need time|can't|decline)|let me think)/;
const conversationLimit=c=>c==='text'?1440:120;

function memoryLine(m,id,name){
 if(!m||m.partner&&m.partner!==id||m.speaker&&m.speaker!==id)return;
 const player=playerLine(m);
 if(player){
    const mode=channel(player.verb);
    if(player.verb==='acted'||mode==='room'&&!m.oneToOne&&m.kind!=='private')return;
    return line('player',player.words,m.time,mode);
 }
 if(typeof m.text!=='string'||!m.text.startsWith(name))return;
 const tag=/^( texted| said over the phone)?: /.exec(m.text.slice(name.length));
 if(!tag)return;
 const mode=channel(tag[1]?.trim());
 if(mode==='room'&&!m.oneToOne&&m.kind!=='private')return;
 // An old saved performance can have narration around the actual words.
 const content=m.text.slice(name.length+tag[0].length);
 if(/^(?:shown privately|quoted|he said|she said|they said|you said)\b/i.test(content))return;
 const quotes=mode==='room'&&m.literal?Array.from(content.matchAll(/“([^”]+)”|"([^"]+)"/g),v=>v[1]||v[2]):[];
 return line('npc',quotes.length?quotes.join(' '):content,m.time,mode);
}
function logLine(row,id,alone){
 if(row.delivery||row.shownKey||row.who!=='you'&&row.who!==id)return;
 const player=row.who==='you',mode=row.channel||'room';
 if(mode!=='room'?row.peer!==id:!alone||row.target&&row.target!==id)return;
 const words=player&&row.segments?row.segments.filter(p=>p.kind==='say').map(p=>p.text).join(' '):
   player&&row.action?'':row.beats?row.beats.filter(b=>b.kind==='speech').map(b=>b.text).join(' '):row.text;
 return line(player?'player':'npc',words,row.time,mode);
}
export function pastRelationship(s,id){
 if(!canRecord(s,id))return;
 const p=s.people[id],card=s.config.cast[id],player=p.knownName||s.name;
 let love,agreement,ended=-1,declined=-1;
 // An explicit boundary supersedes an earlier yes, even if the two
 // conversations are in different channels or a duplicate was pinned.
 for(const entry of p.relationshipTalk?.history||[]){
   if(entry.status==='yes'&&['friendsInstead','noFlirting','pause','breakup'].includes(entry.key))ended=Math.max(ended,entry.at);
   if(entry.key==='dating'&&entry.status!=='yes')declined=Math.max(declined,entry.at);
 }
 function inspect(entry,offer){
    if(!entry||!Number.isSafeInteger(entry.at)||entry.at<0||entry.at>s.time||!entry.text)return;
    const {who,at,channel}=entry;
    const name=who==='npc'?player:card.name;
    const reply=offer&&offer.who!==who&&offer.channel===channel&&at>=offer.at&&at-offer.at<=conversationLimit(channel);
    if(!reply&&!possible(entry.text))return;
    const words=spokenOnly(entry.text).normalize('NFKC');
    const normalized=words.toLowerCase().replaceAll('’',"'").replace(/^[“"]|[”"]$/g,'').trim();
    if(stop.test(normalized)){ended=Math.max(ended,at);return;}
    if(who==='npc'&&p.loveDeclaredAt==null&&(!love||love.at<at)&&loveWords(words)&&declaresLove(words,name))love=entry;
    if(reply&&datingAcceptance(words,name)){
        if(!agreement||agreement.answer.at<at)agreement={offer,answer:entry};
        return;
    }
    if(reply&&refusal.test(normalized))declined=Math.max(declined,at);
    if(offerWords.test(words)&&datingProposal(words,name))return entry;
 }
 // Each source is scanned independently. A missing reply, a change of
 // listener or a different question ends the chance to bind a short yes.
 let previous;
 for(const bank of [p.older,p.memories])for(const item of bank||[]){
    if(!previous&&!possible(item?.text))continue;
    previous=inspect(memoryLine(item,id,card.name),previous);
 }
 // Important memories and pins are sparse and unordered. They can
 // preserve a confession, but two unrelated fragments cannot form a pair.
 for(const bank of [p.important,p.pins])for(const item of bank||[]){
    if(possible(item?.text))inspect(memoryLine(item,id,card.name));
 }
 previous=undefined;
 for(const row of s.phone?.book||[]){
    if(row.id!==id)continue;
    previous=row.tag==='text'&&(row.who===id||row.who==='you')?
       inspect(line(row.who===id?'npc':'player',row.text,row.time,'text'),previous):undefined;
 }
 previous=undefined;
 const alone=Object.keys(s.config.cast).length===1;
 for(const row of s.log||[]){
    if(row.who==='thought')continue;
    previous=inspect(logLine(row,id,alone),previous);
 }
 if(love&&love.at<=ended)love=undefined;
 if(agreement&&agreement.offer.at<=Math.max(ended,declined))agreement=undefined;
 if(!love&&!agreement)return;
 return {scene:s.id,world:s.world,person:id,name:card.name,player:s.name,time:s.time,title:s.config.title,sceneTitle:s.scene.title,
    kind:agreement?'dating':'feelings',love,...agreement};
}
export const sameFinding=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
