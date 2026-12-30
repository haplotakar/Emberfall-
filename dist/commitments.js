// An informal promise belongs to two people. It cannot reserve a place,
// move someone or become a missed appointment just because time passed.
import {planTime} from './plan-language.js';
import {dayOf,dayTime} from './agenda.js';
import {feel} from './feelings.js';

export const promiseKinds=['promise','confidence','idea','text','call'];
export const promiseStates=['open','kept','broken','released'];
export const promiseLimit=card=>card?.mainCharacter?100:28;
const normalize=text=>text.toLowerCase().replaceAll('’',"'").replace(/[.!“”"]+$/,'').replace(/\s+/g,' ').trim();
export const promisePrivate=text=>/\b(?:don't tell (?:a soul|anyone|anybody|others)|tell no one|never tell anyone|keep (?:this|that|it|my secret) (?:a secret|between us|to yourself|quiet|private)|just between us|in confidence|keep my secret|won't tell (?:a soul|anyone|anybody))\b/i.test(text.replaceAll('’',"'"));
export function statements(text){
 const clean=text.trim().replaceAll('’',"'").replace(/“[^”]*”|"[^"]*"|(?:^|\s)'[^']+'(?:\s|$)|\*[^*]*\*|\([^)]*\)/g,' ').replace(/\s+/g,' ');
 return (clean.match(/[^.?!]+[.?!]?/g)||[]).map(x=>x.trim()).filter(x=>x.length>3&&!x.includes('?')&&
   !/\b(?:(?:if|unless|pretend|hypothetically|imagine|maybe|perhaps|suppose|dreamt|dreamed|what about|as an example|for example|reading aloud)|(?:said|told|asked|wrote|texted|mentioned|heard|thought|says|saying|read|claimed|promised)(?: to me| me| you)?[, :]+(?:that )?(?:i|we|you|he|she|they)|(?:i|you) (?:didn't|never|can't|cannot|won't|couldn't|don't) (?:say|agree|promise|swear))\b/i.test(x));
}
const firm=/\b(?:i (?:promise|swear|give you my word|vow)(?:d)?(?: to| that)?|i(?:'ll| will) (?:definitely |always |finally |personally |make sure to )?(?:introduce|teach|show|tell|call|phone|text|message|bring|send|return|repay|pay you back|help|protect|buy|find|make you|take you|give you|keep|lend|visit|pick (?:you|it) up|come back for|be there for|walk you|fix|explain))\b/i;
const loose=/\b(?:we (?:really )?should|let's|we (?:could|ought to)) (?:go |try |spend |see |watch |visit |take |play |do |get |have |catch |travel |explore |hang |study |shop |make |practice |cook |train |meet |talk |grab )/i;
const date=/\b(?:at |around |by )?(?:\d{1,2}:\d\d|\d{1,2} *(?:am|pm)|(?:at|by|around) \d{1,2}|noon|midnight)\b/i;
function classify(line){
 if(promisePrivate(line))return 'confidence';
 const later=/\b(?:later|tomorrow|soon|tonight|one day|another time|next (?:week|time|month|year)|(?:this|next) weekend|some(?:day|time)|after (?:work|class|lunch)|when |once |eventually)\b/i.test(line);
 if(!later&&/\b(?:right now|now|immediately|right away|give you (?:a|one|another) (?:moment|minute|second|hand)|take you (?:home|there)|keep you company|let me|be right back)\b/i.test(line))return;
 if(loose.test(line)){
   if(date.test(line)||!later&&/\b(?:let's|go (?:to|home|back|inside|outside)|get out of here|get going|take a (?:break|seat)|talk(?: about| in private|[!.]?$)|meet (?:at|in)|grab a (?:seat|chair))\b/i.test(line))return;
   return 'idea';
 }
 if(!firm.test(line)||/\b(?:i promised|i promise (?:it(?:'s| is)|you(?:'re| are)|there|that was|that is|that it's|it's|i (?:am|did|was|have))|tell you (?:what|that)|keep (?:walking|going|looking|working|talking|an eye)|i'll show you[!.]*$)\b/i.test(line))return;
 if(/\b(?:text|message) you\b/i.test(line))return 'text';
 if(/\bcall you (?:by|a |an |my |that|this|names|whatever)\b/i.test(line))return;
 if(/\b(?:call|phone) you\b/i.test(line))return 'call';
 if(date.test(line)&&/\b(?:meet|pick you up|visit|see you|be there)\b/i.test(line))return;
 if(!later&&!/\b(?:promise|swear|vow|give you my word)\b/i.test(line)&&/\b(?:tell you|show you|help you|give you|take you|keep you|explain|bring you|make you|walk you|buy you)\b/i.test(line)&&
    !/\b(?:truth|secret|homework|tomorrow|always|whole story|back|together|to the|to my)\b/i.test(line))return;
 if(!/\b(?:you|your|us|my|our|the|a|an|to|that|back|it|later|tomorrow|soon|this|when|once|for|together)\b/i.test(line))return;
 return 'promise';
}
function revisitAt(text,t,kind){
 text=normalize(text);
 const start=t-t%1440;
 if(/\b(?:when (?:i'm|i am|you are|you're) ready|when the time is right|one day|someday)\b/i.test(text)||kind==='confidence')return;
 if(/\b(?:next week|in a week)\b/i.test(text))return start+7*1440+600;
 if(/\b(?:this weekend|on the weekend|sometime)\b/i.test(text))return t+2*1440;
 if(/\btomorrow\b/i.test(text))return start+1440+(/\bevening|night\b/i.test(text)?1080:540);
 if(/\b(?:tonight|this evening|after dinner)\b/i.test(text))return Math.max(t+30,start+1080);
 return t+(kind==='call'||kind==='text'?60:1440);
}
export function addPromise(s,id,{text,by='player',kind='promise',channel='journal',time=s.time,privateMatter=true},edits){
 const p=s.people[id],card=s.config.cast[id];
 if(!p||!card||!['player','npc'].includes(by)||!promiseKinds.includes(kind)||typeof text!=='string')return;
 text=text.trim().slice(0,280);
 if(!text)return;
 const all=p.promises??=[];
 const existing=all.find(a=>a.status==='open'&&a.by===by&&normalize(a.text)===normalize(text));
 if(existing)return;
 if(all.length>=promiseLimit(card)){
   const index=all.findIndex(a=>a.status!=='open');
   if(index<0)return;
   const [prior]=all.splice(index,1);
   if(edits)edits.evicted.push({index,prior});
 }
 const key=(p.promiseSerial||0)+1;
 p.promiseSerial=key;
 const a={key,text,by,kind,channel,time,status:'open',privateMatter:!!privateMatter||kind==='confidence'};
 if(kind==='confidence'&&!/\b(?:i['’]ll|i will|i won['’]t|i promise|i swear)\b/i.test(text))a.requested=true;
 const precise=['call','text'].includes(kind)?planTime(text,time,false,/\bnext week\b/i.test(text)?7:0):undefined;
 if(precise>time&&precise<=time+8*1440)a.scheduledAt=precise;
 const check=a.scheduledAt??revisitAt(text,time,kind);if(check!=null)a.revisit=check;
 all.push(a);if(edits)edits.added.push(key);
 return a;
}
export function hearPromises(s,id,words,by,channel,privateMatter,time=s.time,edits){
 const created=[];
 for(const text of statements(words)){
    const kind=classify(text);if(!kind)continue;
    const a=addPromise(s,id,{text,kind,by,channel:channel||'room',time,privateMatter},edits);
    if(a){
       if(channel==='text'&&by==='player'){
         const sent=s.phone?.book.findLast(m=>m.who==='you'&&m.id===id&&m.time===time&&m.tag==='text');
         if(sent)a.messageKey=sent.key;
       }
       created.push(a);
    }
    if(created.length===2)break;
 }
 return created;
}
// An accepted model rewrite can retract its own statements, never the
// player's agreement, another pending reply or any later journal edit.
export function revisePromises(s,r,row,speech){
 const p=s.people[r.id];
 if(r.promiseEdits){
   const {added,evicted}=r.promiseEdits;
   p.promises=(p.promises||[]).filter(a=>!added.includes(a.key)||a.status!=='open');
   for(const {index,prior} of evicted.slice().reverse())p.promises.splice(index,0,prior);
   delete r.promiseEdits;
 }
 if(row.shownKey||r.shown||!speech)return;
 const edits={added:[],evicted:[]};
 const received=hearPromises(s,r.id,speech,'npc',row.channel,!!r.quiet||r.witnesses?.length===1,row.time,edits);
 if(row.phoneKey)for(const a of received)a.messageKey=row.phoneKey;
 if(edits.added.length)r.promiseEdits=edits;
}
export function resolvePromise(s,id,key,status){
 const p=s.people[id],a=p?.promises?.find(a=>a.key===key);
 if(!a||a.status!=='open'||!['kept','broken','released','remove'].includes(status))return false;
 if(status==='remove'){p.promises.splice(p.promises.indexOf(a),1);}
 else{
   a.status=status;a.closed=s.time;
   if(status!=='released'&&a.kind!=='idea'){
     const player=a.requested?a.by==='npc':a.by==='player',kept=status==='kept';
     feel(s,id,player?status:kept?'ownKept':'ownBroken',a.kind==='confidence'?'a confidence':a.text);
     if(player)p.trust=Math.max(0,Math.min(100,p.trust+(kept?4:-7)));
   }
 }
 if(s.outreach?.id===id&&s.outreach.promise===key)delete s.outreach;
 return true;
}
export function followThrough(s,id,channel,by,selected){
 if(!['call','text'].includes(channel))return;
 // The selected prompt can be for a second call that happens to be due
 // before an older promise. Completing it must resolve the correct entry.
 const a=s.people[id]?.promises?.find(a=>(selected==null||a.key===selected)&&a.kind===channel&&a.by===by&&a.status==='open'&&
   s.time>a.time&&(a.scheduledAt==null||s.time>=a.scheduledAt)&&(!/\btomorrow\b/i.test(a.text)||dayOf(s.time)>dayOf(a.time))&&
   (!/\b(?:next week|this evening|tonight|this weekend|later|after work|after class)\b/i.test(a.text)||s.time>=a.revisit));
 if(a)resolvePromise(s,id,a.key,'kept');
}
export const wordScore=(query,text)=>[...new Set(query.toLowerCase().match(/[\p{L}\d]{4,}/gu)||[])].filter(w=>!['what','when','were','have','that','would','will','said','your','about','this','really','promise','promised','remember','again'].includes(w)&&text.toLowerCase().includes(w)).length;
export function relevantPromises(s,id,query,privateTurn){
 const p=s.people[id],desired=/\b(?:(?:did|do|will|can|have) you|you (?:promised|said|owe))\b/i.test(query)?'npc':/\b(?:(?:did|do|will|can|have) i|i (?:promised|said|owe))\b/i.test(query)?'player':null;
 const score=a=>wordScore(query,a.text)*30+(a.by===desired?8:0)+(a.status==='open'?5:0)+(a.revisit<=s.time?1:0);
 return (p.promises||[]).filter(a=>(privateTurn||!a.privateMatter)&&(a.status==='open'||wordScore(query,a.text)||/\b(?:promise|promised|kept|broke|broken|owe|agreed|remember)\b/i.test(query)))
    .sort((a,b)=>score(b)-score(a)||b.time-a.time||b.key-a.key);
}
export function promiseContext(s,id,input,privateTurn){
 // Keep the long list in the journal. An unrelated greeting shouldn't
 // make the actor bring up unfinished business or press for a confession.
 const ask=/\b(?:promis(?:e|es|ed)|owed?|agreed|commitments?|still on|follow(?:ing)? (?:up|through)|our (?:plans?|deal)|unfinished business|i gave you my word|your word|my word|kept|broke|broken|what (?:did|were|should|will) (?:we|you|i))\b/i.test(input);
 const entries=relevantPromises(s,id,input,privateTurn)
   .filter(a=>ask||wordScore(input,a.text)||a.time===s.time||a.closed===s.time)
   .slice(0,4).map(a=>({
   saidBy:a.by==='npc'?'you':'player',words:a.text,via:a.channel,when:dayTime(a.time),
   ...(a.scheduledAt?{contactTime:dayTime(a.scheduledAt)}:{}),
   status:a.kind==='idea'&&a.status==='open'?'idea only, not agreed':a.status,kind:a.kind,
   ...(a.kind==='confidence'?{discretion:a.requested?'Request for discretion. Keep this private.':'Keep this between you.'}:{}),
   ...(a.closed!=null?{resolved:dayTime(a.closed)}:{})
 }));
 return entries.length?entries:undefined;
}

// v0.3.12 and earlier stored delivered texts with stable sender ids. Older
// room transcripts mix quotes, actions and witnesses, so do not replay them.
// Recover recent unfinished topics once, never replay trust changes or calls.
export function restorePromises(s){
 if(s.personalVersion)return 0;
 s.personalVersion=1;
 const candidates=(s.phone?.book||[]).filter(m=>m.tag==='text'&&m.time<=s.time&&m.time>=s.time-1440);
 const eligible=new Set(Object.keys(s.people).filter(id=>!s.people[id].promiseSerial));
 let count=0;
 for(const m of candidates){
   const p=s.people[m.id];
   if(!p||!eligible.has(m.id))continue;
   const by=m.who==='you'?'player':'npc';
   p.lastContact=Math.max(p.lastContact??0,m.time);
   for(const text of statements(m.text)){
     const kind=classify(text);
     if(!kind||['call','text'].includes(kind))continue;
     if(kind!=='confidence'&&!/\b(?:sometime|tomorrow|weekend|next week|soon|when|someday|i promise|i swear|we should)\b/i.test(text))continue;
     const last=s.lastReply,editable=by==='npc'&&last?.id===m.id&&s.log[last.index]?.phoneKey===m.key;
     const edits=editable?last.promiseEdits??={added:[],evicted:[]}:undefined;
     const a=addPromise(s,m.id,{text,by,kind,channel:'text',time:m.time},edits);
     if(a){a.restored=true;a.messageKey=m.key;count++;}
   }
 }
 return count;
}
