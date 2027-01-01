import {threadContext} from './story-threads.js';
import {incidentContext} from './incidents.js';
import {communityContext} from './community.js';
import {giftContext} from './surprises.js';
import {lifeContext} from './life-story.js';
import {characterContext} from './temperament.js';
import {titleAnswer} from './relationship-titles.js';
import {connectionTurn,connectionReply,connectionContext} from './connections.js';
// Boundary between visible game events and a single actor's inner life.
import {hearFacts,knowledgeContext,knownFacts,confidential} from './knowledge.js';
import {respondEmotionally,feelingContext,feelings} from './feelings.js';
import {hearPromises,followThrough,revisePromises,promiseContext,relevantPromises} from './commitments.js';
import {contactMade} from './initiative.js';
import {dayOf,dayTime} from './agenda.js';
import {audible} from './performance.js';
import {activityAnswer} from './decision-memory.js';
import {goalAnswer} from './pursuits.js';
import {contactBoundary,bondContext,discreet} from './bonds.js';
import {admitBreach,conflictNotes} from './relationship-health.js';
import {hearQuestion,relationshipNotes} from './agreements.js';

export function heardPlayer(s,r){
 const {id,witnesses,quiet,channel,input,action,shown,initiative}=r;
 contactMade(s,id);
 connectionTurn(s,r);
 if(initiative||shown)return;
 if(channel==='text')followThrough(s,id,channel,'player');
 const spoken=channel?input:action&&!input.includes('*')?'':input.replace(/\*[^*]*\*/g,' ').trim();
 if(spoken){
   const privateMatter=quiet||witnesses.length===1;
   contactBoundary(s,id,spoken);
   if(quiet||witnesses.length===1)admitBreach(s,id,spoken);
   hearFacts(s,id,spoken,witnesses,privateMatter);
   hearPromises(s,id,spoken,'player',channel,privateMatter);
 }
 respondEmotionally(s,id,input,{witnesses,quiet,confidential:confidential(spoken)});
}
export function heardReply(s,r,row){
 // Actions are not promises. A formatted built-in line may contain
 // unquoted narration outside its pair(s) of dialogue marks.
 let spoken=audible(row)||'';
 if(!row.beats&&row.channel!=='text'){
   const lines=Array.from(spoken.matchAll(/“([^”]+)”|"([^"]+)"/g),m=>m[1]||m[2]);
   if(lines.length)spoken=lines.join(' ');
 }
 connectionReply(s,r,row);
 revisePromises(s,r,row,spoken);
 hearQuestion(s,r,row,spoken);
}
export function personalContext(s,r){
 const privateTurn=r.quiet||r.witnesses.length===1;
 const contact=r.initiative&&r.channel&&r.contactPromise&&
    s.people[r.id].promises?.find(a=>a.key===r.contactPromise&&a.kind===r.channel&&a.by==='npc');
 return {
    promisedContact:contact?{yourWords:contact.text,via:contact.channel,when:dayTime(contact.time),
       daysAgo:dayOf(s.time)-dayOf(contact.time)}:undefined,
    acquaintance:!privateTurn&&discreet(s,r.id)?undefined:connectionContext(s,r),
    currentLead:threadContext(s,r),
    incident:incidentContext(s,r),
    socialLife:communityContext(s,r,privateTurn),
    smallSurprise:giftContext(s,r,privateTurn),
    lifeStory:lifeContext(s,r,privateTurn),
    temperament:characterContext(s,r,privateTurn),
    feelings:feelingContext(s,r.id,privateTurn),
    relationshipNow:bondContext(s,r.id,privateTurn),
    relationshipChoices:relationshipNotes(s,r.id,r.input,privateTurn),
    unresolved:conflictNotes(s,r.id,privateTurn),
    unfinishedBusiness:promiseContext(s,r.id,r.input,privateTurn),
    personalKnowledge:knowledgeContext(s,r.id,r.input,privateTurn),
    reasonToSpeak:r.motivation,othersListening:!privateTurn||undefined
 };
}
// Only the explicitly selected built-in mode uses this small set of
// responses. Never supply a suggested line to a dialogue model.
export function personalAnswer(s,id,input,privateTurn,spoken=input){
 if(privateTurn||!discreet(s,id)){
   const title=spoken&&titleAnswer(s,id,spoken);
   if(title)return title;
 }
 if(/\b(?:what (?:was|is|did|have|were).{0,42}(?:promises?|promised|owe|agreed|going to do)|remember .{0,24}promis|who promised|what do (?:i|you) owe)\b/i.test(input)||
    /\b(?:what|which|remember|forgot|owe).{0,45}\bpromises?\b/i.test(input)){
   const a=relevantPromises(s,id,input,privateTurn)[0];
   if(!a)return;
   const first=a.by==='player'?'You said':'I said';
   const last=a.status==='open'?a.kind==='idea'?'We were only talking about it.':'We haven’t crossed that one off yet.':
     a.status==='kept'?'That one’s taken care of.':a.status==='released'?'We let that one go.':'That didn’t happen.';
   return first+', ‘'+a.text+'’ '+last;
 }
 if(/\b(?:rumou?rs?|any news|heard anything|what (?:have|did) you hear)\b/i.test(input)){
   const f=knownFacts(s,id,input,privateTurn).find(f=>f.how==='rumor');
   if(f)return (f.source==='player'?'You':s.config.cast[f.source]?.name||'Someone')+' told me ‘'+f.text+'’ I haven’t checked it myself.';
 }
 if(/\b(?:still (?:angry|mad|upset|hurt)|are you (?:mad|upset|angry) (?:at|with) me|why (?:are you|so) (?:upset|angry|distant))\b/i.test(input)){
   const state=feelings(s,id);
   if(state.meters.resentment>=8)return privateTurn?
     state.moods.some(e=>e.kind==='apology')?'I heard the apology. I’m still getting past what happened.':
     state.moods.some(e=>e.kind==='broken')?'I was counting on you to follow through. I need a little time.':
     'What you said still stings. I’m trying to let it go.':'I’d rather talk about that in private.';
 }
 return activityAnswer(s,id,input)||goalAnswer(s,id,input);
}
