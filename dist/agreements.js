// Character-led relationship discussions. Decisions are grounded in a
// delivered question and its addressee's own subsequent words. Showing a
// text, thinking, being silent, or declining to open a card is not a reply.
import {topics} from './relationship-topics.js';
import {datingAcceptance,datingProposal,declaresLove,spokenOnly} from './relationship-language.js';
import {agreed,pendingQuestion,questionState,spokenQuestion,blocker,datingAllowed} from './relationship-rules.js';
import {relationshipChanged,bondMode} from './bonds.js';
import {addressBreach} from './relationship-health.js';
import {dayTime} from './agenda.js';
import {recordDecision,markAgreement,undoAgreement} from './decision-log.js';
export const responses={yes:'Agreed',no:'Declined',later:'Not now',counter:'Alternative suggested'};
const thread=p=>p.relationshipTalk??={answers:{},history:[]};
const clean=text=>text.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
export function answerKind(text){
 const line=clean(text).replace(/[.!, ]+$/,'');
 if(!line||/^(?:how about|instead|what about|could we|can we|let's)$/i.test(line)||/["“”]|\b(?:he|she|they|you) (?:said|asked|wrote|told)|\b(?:pretend|example|kidding|joking|what if|hypothetically|dreamed|suppose)\b/.test(line))return;
 if(/^(?:not (?:now|yet|today|right now)|maybe (?:later|another time)|can (?:i have|we take) (?:some )?time|i (?:need (?:more |some )?time(?: to think)?|am not ready)|i'm not ready(?: yet)?|let me think(?: about it)?)[?]?$/.test(line))return 'later';
 if(/^(?:(?:yes|no|okay|sure)[, ]+)?(?:but |only if |how about |what about |instead[, ]|i(?:'d| would) rather |could we |can we .*instead|let's .*instead)/.test(line))return 'counter';
 if(line.includes('?'))return;
 if(/^(?:yes|yeah|yep|okay|ok|sure|absolutely|of course|definitely|i do|i agree|i accept|i(?:'d| would) love to|i want that too|that sounds (?:good|lovely|great)|let's (?:do it|try it|date)|count me in)(?:[!,. ]+(?:please|i (?:do|agree|accept|want that too|feel the same)|i(?:'d| would) love to|let's (?:do it|try it|date)|that sounds (?:nice|good|lovely|great)))?$/.test(line))return 'yes';
 if(/^(?:no|nope|no thanks|no thank you|no[, ]+(?:thanks|thank you|sorry)|i decline|i (?:would|'d) rather not|i'd rather not|i don't want (?:that|to)|please don't|absolutely not|i disagree)$/.test(line))return 'no';
}
// When a take is regenerated, revoke only a still-unanswered question
// raised by that take. A replaced offer must not leave an invisible "yes".
export function hearQuestion(s,r,row,spoken){
 const p=s.people[r.id];
 if(r.questionEdit){
   const e=r.questionEdit,t=p.relationshipTalk;
   if(t?.open?.key===e.key&&t.open.at===e.at){
      delete t.open;
      if(e.before!=null)t.askedAt=e.before;else delete t.askedAt;
   }else return;
   delete r.questionEdit;
 }
 // Regeneration can replace a yes with a refusal or remove a confession.
 // Remove the previous take's effect even if the new take is silent.
 if(r.relationshipEdit)undoRelationshipReply(s,r,row);
 if(!spoken||r.shown||row.shownKey||!r.quiet&&r.witnesses?.length!==1)return;
 if(relationshipReply(s,r,row,spoken))return;
 if(pendingQuestion(s,r.id))return;
 const q=spokenQuestion(s,r.id,spoken,r.questionTopic);
 if(!q)return;
 const t=thread(p);
 r.questionEdit={key:q.key,at:row.time,before:t.askedAt};
 t.askedAt=row.time;
 const text=spoken.trim();
 t.open={key:q.key,at:row.time,channel:r.channel||row.channel||'room',text:q.key==='dating'?text.slice(-420):text.slice(0,420)};
 if(q.key==='dating'&&datingProposal(spoken,p.knownName||s.name))t.open.offered=true;
}
const incompatible=[
 ['exclusive','open','poly'],['private','public'],['bf','partnerName'],['children','childfree'],
 ['home','separateHomes'],['checkIns','lessContact'],['texts','eveningCall'],['lifelong','marriage']
];
function enact(s,id,key){
 const p=s.people[id],t=thread(p);
 for(const group of incompatible)if(group.includes(key))for(const other of group)if(other!==key&&agreed(p,other))delete t.answers[other];
 if(key==='marriage'&&p.dating)p.engagedAt=s.time;
 if(key==='exclusive')s.exclusiveWith=id;
 if(key==='dating'||key==='freshStart'){
    p.dating=true;p.rejected=false;p.confessed=false;
    relationshipChanged(s,id,'together');
    delete t.reopen;
 }
 if(['friends','exFriends','truce'].includes(key)&&!['partner','family'].includes(bondMode(s,id))){
    p.relation='friend';p.trust=Math.max(35,p.trust);
    if(key==='exFriends')delete p.endedAt;
 }
 if(key==='friendsInstead'||key==='noFlirting'){
    p.rejected=true;p.confessed=false;p.dating=false;p.affection=0;
    relationshipChanged(s,id,'respect');
 }
 if(key==='pause'||key==='coolOff')relationshipChanged(s,id,'distance');
 if(key==='breakup'){
    p.dating=false;p.rejected=true;p.confessed=false;p.affection=0;
    relationshipChanged(s,id,'part');
 }
 if(key==='rebuild'||key==='amends'){
    addressBreach(s,id);
    p.lastCare=s.time;
 }
 // Agreement to talk, travel or take a life step is not a completed
 // event. No movement, purchases, marriage, touch or third-party consent.
}
function answered(s,id,q,status,words,channel,source='player',askedAt=s.time,at=s.time){
 const p=s.people[id],t=thread(p);
 const entry={key:q.key,at,askedAt,status,channel,source,words:words.trim().slice(0,320)};
 delete t.open;
 t.answers[q.key]=entry;
 t.history.unshift(entry);
 if(at<s.time)t.history.sort((a,b)=>b.at-a.at);
 t.history.length=Math.min(120,t.history.length);
 if(status==='yes')enact(s,id,q.key);
 if(['no','later'].includes(status)&&['firstDate','more','dating','mutual','flirting','secondDate','friendsInstead'].includes(q.key)){
    if(status==='no'&&q.key!=='friendsInstead'){p.rejected=true;p.confessed=false;}
    else t.waitUntil=s.time+4320;
 }
 if(p.life?.decisions)delete p.life.decisions.intent;
 if(s.outreach?.id===id)delete s.outreach;
 recordDecision(s,id,{option:{yes:'agreement',no:'declined',later:'deferred',counter:'counter'}[status],
    why:status==='yes'?'mutual':status==='no'?'boundary':'patience'});
 const reason=status==='yes'?q.key==='dating'||q.key==='freshStart'?'You both chose to start dating.':
   q.key==='breakup'?'You have decided to separate.':q.key==='marriage'?'You agreed to get engaged. There has been no wedding.':
   'You agreed on the topic. Do not assume any further action has happened.':
   status==='no'?'Respect the refusal. Do not push or ask again.':
   status==='later'?'They need time. Do not press for an answer.':'They suggested an alternative. This is still undecided.';
 const reply=status==='no'?'I hear you. I’ll leave it there.':status==='later'?'Take your time. We can leave it for now.':
    status==='counter'?'That’s worth thinking about. Let’s talk it through.':
    q.key==='dating'||q.key==='freshStart'?'We’re really doing this, then. I’m happy you said yes.':
    q.key==='exclusive'?'Just us, then. That means a lot to me.':
    q.key==='private'?'Between us. You have my word.':
    q.key==='breakup'?'It hurts, but I understand. I’ll respect your decision.':
    q.key==='marriage'?'You said yes. I’m going to remember this moment.':
    q.key==='pause'||q.key==='coolOff'?'All right. I’ll give you some space.':'I’m glad we talked about it.';
 return {outcome:q.title+'. '+reason,reply,...(status==='yes'&&['dating','freshStart'].includes(q.key)?{relationshipChange:'dating'}:{})};
}
export function answerQuestion(s,id,words,channel,privateTurn,viaModel=false){
 if(!privateTurn||!words)return;
 const p=s.people[id],open=pendingQuestion(s,id);
 const line=clean(words),medium=channel||'room';
 const name=s.config.cast[id]?.name;
 // “I’d love to be your girlfriend” can also be an answer. Resolve an
 // actual offer first so it cannot be transformed into a second proposal.
 if(open?.key==='dating'&&open.channel===medium&&!open.paused&&datingAcceptance(words,name)){
    return answered(s,id,topics.get('dating'),'yes',words,medium,'player',open.at);
 }
 if(!p.dating&&datingProposal(words,name)){
    const no={outcome:'No agreement. Respect the existing relationship boundaries.',reply:'I’m not ready to take that step.'};
    if(!datingAllowed(s,id))return no;
    const ready=!blocker(questionState(s,id),topics.get('dating'))||p.confessed||p.loveDeclaredAt!=null&&p.anger<12;
    if(viaModel){
       // Leave the relationship unchanged during generation, including
       // failed, interrupted and background turns. Only the delivered
       // answer to this particular proposal can make it official.
       if(open)open.paused=true;
       const mood=ready?'You are open to dating.':'You are still getting to know them. Take your time if you need it.';
       return {datingRequest:true,outcome:'They just asked to start dating officially. '+mood+' Give your own clear answer in your voice. Answer only for yourself. You are not a couple unless you accept.'};
    }
    return ready?answered(s,id,topics.get('dating'),'yes',words,medium,'npc'):no;
 }
 if(open&&open.channel===medium){
    const addressed=/^about your question[, ]+/i.test(line);
    const q=topics.get(open.key),response=line.replace(/^about your question[, ]+/i,'');
    const reply=q.key==='dating'&&datingAcceptance(response,s.config.cast[id]?.name)?'yes':answerKind(response);
    // A later bare "yes" to an unrelated remark cannot close this offer.
    if(!reply||open.paused&&!addressed){
       open.paused=true;
       return;
    }
    return answered(s,id,q,reply,words,medium,'player',open.at);
 }
 if(open)return;
 if(/^i(?:'m| am) (?:open|ready) to (?:try again|reconsider our relationship)[.! ]*$/.test(line)&&bondMode(s,id)==='ex'){
    thread(p).reopen=true;delete p.spaceRequested;
    return {outcome:'They are open to discussing a second chance. No agreement yet.',reply:'We can talk about it. I’d like to take it slowly.'};
 }
 // Only direct private proposals can change a commitment. Dating,
 // engagement, deciding to plan and having a wedding are separate events.
 if(p.dating&&p.marriedAt==null){
    const request=/^(?:will you marry me|shall we get engaged|would you marry me)[?!. ]*$/.test(line)?'marriage':
      /^(?:can we talk about marriage|do you see us getting married(?: one day)?)[?!. ]*$/.test(line)?'marriageTalk':
      /^(?:can we|shall we|are you ready to) (?:start )?plan(?:ning)? our wedding[?!. ]*$/.test(line)?'wedding':null;
    if(request){
       const q=topics.get(request),state=questionState(s,id);
       if(!blocker(state,q)){
          const result=answered(s,id,q,'yes',words,medium,'npc');
          result.reply={marriage:'Yes. I want to marry you.',marriageTalk:'I can imagine that future. Let’s talk about what it would look like.',wedding:'Let’s plan it together. What would you want that day to feel like?'}[request];
          return result;
       }
       return {outcome:'No new agreement. Keep your existing commitments and boundaries.',reply:'I’m not ready to make that decision right now.'};
    }
 }
}
// A love confession is evidence of this speaker's feelings. It never
// supplies the other person's answer, schedules a date or grants a number.
function declare(p,at){
 p.loveDeclaredAt=at;
 p.affection=Math.max(30,p.affection);
}
const changedFields=['dating','rejected','confessed','togetherSince','endedAt','spaceRequested','hurts','relationshipTalk'];
function undoRelationshipReply(s,r,row){
 const p=s.people[r.id],edit=r.relationshipEdit;
 if(edit.accepted){
    for(const key of changedFields){
       if(Object.hasOwn(edit.before,key))p[key]=edit.before[key];else delete p[key];
    }
    undoAgreement(p,edit.log);
    if(edit.outreach&&!s.outreach)s.outreach=edit.outreach;
 }
 if(edit.declared!=null)p.loveDeclaredAt=edit.declared;else delete p.loveDeclaredAt;
 p.affection=edit.affection;
 delete r.relationshipEdit;
 delete row.relationshipChange;
}
function relationshipReply(s,r,row,spoken){
 const id=r.id,p=s.people[id];
 if(!datingAllowed(s,id))return false;
 const name=p.knownName||s.name;
 const love=p.loveDeclaredAt==null&&declaresLove(spoken,name);
 const accepted=!!r.datingRequest&&datingAcceptance(spoken,name);
 if(!love&&!accepted)return false;
 const edit=r.relationshipEdit={affection:p.affection,declared:p.loveDeclaredAt,accepted};
 if(love){
    declare(p,row.time);
    row.relationshipChange='feelings';
 }
 if(accepted){
    edit.before=structuredClone(Object.fromEntries(changedFields.filter(key=>Object.hasOwn(p,key)).map(key=>[key,p[key]])));
    edit.log=markAgreement(p);
    if(s.outreach?.id===id)edit.outreach=s.outreach;
    answered(s,id,topics.get('dating'),'yes',spokenOnly(spoken),r.channel||row.channel||'room','npc',row.time);
    row.relationshipChange='dating';
 }
 return accepted;
}
// A reviewed exchange keeps its original clock, channel and speaker.
// A manual correction records the user's confirmation at the current time.
export function confirmRelationship(s,id,kind,evidence){
 if(!datingAllowed(s,id))return false;
 const p=s.people[id];
 if(kind==='feelings'&&p.loveDeclaredAt==null){declare(p,evidence?.love?.at??s.time);return true;}
 if(kind!=='dating')return false;
 if(evidence?.love&&p.loveDeclaredAt==null)declare(p,evidence.love.at);
 const answer=evidence?.answer;
 answered(s,id,topics.get('dating'),'yes',answer?.text||'We agreed to date.',answer?.channel||'room',
   answer?.who||'player',evidence?.offer?.at,answer?.at);
 if(answer)p.togetherSince=answer.at;
 return true;
}
export function relationshipNotes(s,id,input,privateTurn){
 if(!privateTurn)return;
 const p=s.people[id],t=p.relationshipTalk;
 if(!t)return;
 const open=pendingQuestion(s,id);
 const query=clean(input);
 const timeline=t.history.filter(e=>t.answers[e.key]?.at===e.at&&(
   e.at===s.time||topics.get(e.key).signal.test(query)||/\b(?:what did we agree|what are we|our relationship|are we still)\b/.test(query)));
 const notes=timeline.slice(0,3).map(e=>({
   subject:topics.get(e.key).title,status:responses[e.status],when:dayTime(e.at),
   ...(e.status==='counter'?{suggestion:e.words}:{})
 }));
 if(open&&!open.paused)notes.unshift({subject:topics.get(open.key).title,status:'You asked. They have not agreed.'});
 for(const key of ['exclusive','private','marriage','open','poly','askFirst','slow','childfree'])if(agreed(p,key)&&!notes.some(n=>n.subject===topics.get(key).title))notes.push({subject:topics.get(key).title,status:'Agreed'});
 return notes.length?notes.slice(0,6):undefined;
}
export function validateTalk(s,id,valid){
 const p=s.people[id],t=p.relationshipTalk;
 if(!t)return;
 const map=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const at=n=>Number.isSafeInteger(n)&&n>=0&&n<=s.time;
 const words=(v,size)=>typeof v==='string'&&v.length>0&&v.length<=size;
 const channel=c=>['text','call','room'].includes(c);
 const entry=e=>map(e)&&topics.has(e.key)&&Object.hasOwn(responses,e.status)&&at(e.at)&&at(e.askedAt)&&e.at>=e.askedAt&&
   channel(e.channel)&&['player','npc'].includes(e.source)&&words(e.words,320);
 valid(map(t)&&map(t.answers)&&Array.isArray(t.history)&&t.history.length<=120&&t.history.every(entry));
 valid(Object.entries(t.answers).every(([k,e])=>entry(e)&&e.key===k));
 if(t.askedAt!=null)valid(at(t.askedAt));
 if(t.waitUntil!=null)valid(Number.isSafeInteger(t.waitUntil)&&t.waitUntil>=0&&t.waitUntil<=s.time+4320);
 if(t.reopen!=null)valid(typeof t.reopen==='boolean');
 if(t.open!=null)valid(map(t.open)&&topics.has(t.open.key)&&at(t.open.at)&&t.open.at===t.askedAt&&channel(t.open.channel)&&
    words(t.open.text,420)&&(t.open.paused==null||typeof t.open.paused==='boolean')&&
    (t.open.offered==null||t.open.offered===true&&t.open.key==='dating'));
}

