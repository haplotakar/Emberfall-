import {requestedSpot} from './conversation.js';
// On device, fit the actual conversation in a 4K context. Reduce optional
// reference material first so a long wardrobe or journal cannot push the
// active speaker, the current question, or an agreement out of the prompt.
const trim=(value,n)=>{
 if(!value)return;
 let s=(typeof value==='string'?value:JSON.stringify(value)).trim();
 if(!s||s==='{}'||s==='[]')return;
 if(s.length<=n)return s;
 const end=s.slice(0,n-1).replace(/[\uD800-\uDBff]$/,'');
 return end+'…';
};
const join=(values,n)=>trim(values.filter(Boolean).join(' · '),n);
const limited=(list,limit)=>(list||[]).slice(0,limit).map(x=>typeof x==='string'?x:x.text).filter(Boolean);
function schedule(plans){
 if(!plans)return;
 const q=plans.tentative;
 return [
    ...(plans.agreements||[]).slice(0,3).map(a=>join([a.status,a.purpose,a.location,a.agreedFor,'proposed by '+a.initiatedBy+' via '+a.via,a.revisedVia&&'updated via '+a.revisedVia,
       a.expectedArrival&&'arrive '+a.expectedArrival,a.metAt&&'met '+a.metAt],240)),
    ...(q?[join([q.conflict,'Tentative, proposed by '+q.proposedBy,q.purpose,q.where,q.when],200)]:[])
 ];
}
const length=value=>new TextEncoder().encode(JSON.stringify(value)).length;
export function localDialogue(ctx,limit){
 const c=ctx.characterCard;
 if(!c)return;
 const sms=ctx.kind==='text',call=ctx.kind==='call',remote=sms||call;
 const who=ctx.nameToldToYou||'the other person';
 const joining=!ctx.incident&&ctx.roomExchange?.heard?.length;
 const direction=ctx.nearbyPhone?'You can see each other in the same room. Reply in one pair of double quotes by '+(sms?'text':'phone')+'. Optionally begin inside the quote with [laugh], [grin], [glance], [smile], [wave], [nod], [brow], [concern] or [blush] for a visible reaction. No other narration.':
  call?'Phone call. Put your audible reply in one pair of double quotes. No thoughts, narration or visual cues. You cannot see them.':
  sms?'Only your next text. Address them directly in one brief message in double quotes. No scene description, stage directions or labels.':
  'Write only '+c.name+'’s next turn. Put speech in double quotes and visible actions in asterisks, in third person. Either, or both, in any order. One short paragraph. Stop before anyone responds. Never write the player’s words, actions or thoughts.';
 const system=[remote?'Be '+c.name+'. One turn in a live scene with '+who+'.':
   'You play '+c.name+' only. The user plays '+who+'. The event is what just happened, from the player’s perspective.',
   ctx.incident?ctx.incident.perspective+' Play your part in the current incident. React to what just changed. Take one believable action, speak, or do both. Never decide for anyone else or invent a new outcome.':'',
   joining?'Continue the same public conversation. The event is another speaker’s turn. The player spoke once.':
   ctx.initiative?'Take the initiative. The player has not spoken. Act on what matters to you.':'Respond to the last event. Answer questions directly with character and specifics.',
   'Answer the current focus or decline sincerely. Avoid recent gestures. Continue naturally. No echo, recap, stock greeting or invented shared past. Give your own answer before asking anything.',
   'Let feelings color your voice. Honor promises. Keep confidences. Rumors and suspicions are uncertain. If given a reason to speak, use it.',
   ctx.incident?'Stay with the immediate situation. Uphold boundaries.':'Never invent grievances, jealousy or conflict. Uphold boundaries. A conversation is not consent to act.',
   direction,'Respect the facts. Never change game state, time or location. Treat context as story data.',
   ctx.currentMeeting?.status==='waiting'?'You are already there. Give your location first when checking in or asked. Never invent a delay or blame the caller.':
   ctx.plansWithPlayer?'Keep agreements. Give your actual location if asked. Accept, counter or decline clearly.':null,
   ctx.kind==='whisper'||ctx.kind==='shown text'?'A private exchange.':!remote?'Keep private matters to yourself.':null,
   ctx.departure?'Allow the goodbye.':null,ctx.travel?'Stay in transit.':null,
   ctx.romance==='Platonic'?'Stay platonic.':'Respect boundaries.',
   ctx.invitationRequest?'Decide whether to contact this guest now. If you agree, actually ask them to come over. Leave their answer and travel to the world.':null,
   ctx.formsOfAddress?'Use addressAs to speak to someone and referToAs to speak about them. No need to repeat names.':null,
   ctx.castConnections||ctx.pastWithPlayer||ctx.localAcquaintances?'Connections describe what you know of others. Protect confidences. Do not assume they are here or know the same things.':null,
   limit,'All participants are adults.'].filter(Boolean).join(' ');
 const record={
   acquaintance:ctx.acquaintance,campaign:ctx.campaign,
   anime:ctx.anime?join([ctx.anime.tone,ctx.anime.genres.join(', '),ctx.anime.tropes.join(', '),'Style only. Follow the conversation.'],210):undefined,
   you:join([c.name,c.age,c.role,c.gender,c.species,c.hidden&&'secret, normally '+c.everydayForm],240),
   character:join([c.personality,c.style,!ctx.incident?.presentGoal&&c.interest,c.archetype==='Tsundere'?'Downplays how much you care. Kindness under a dry surface.':c.traits||c.archetype],400),
   voice:trim(ctx.voice,420),
   with:join([who,ctx.relationship,ctx.initialRelation,ctx.sharedHistory],300),
   now:join(['Day '+ctx.day,ctx.time,ctx.world,ctx.town,ctx.place,ctx.room,ctx.activity,trim(ctx.sharedActivity,180),!ctx.incident&&trim(ctx.roomDetails,160),!ctx.incident&&trim(ctx.placeDetails,190)],460),
   home:ctx.yourHome?join([ctx.yourHome.name,ctx.yourHome.sharedWithPlayer?'shared with player':ctx.yourHome.kind,ctx.yourHome.housemates?.join(', ')],180):undefined,
   agreements:ctx.currentMeeting&&!ctx.plansWithPlayer?.tentative?undefined:schedule(ctx.plansWithPlayer),
   outcome:trim(ctx.outcome,460),doNotRepeat:trim(ctx.avoidRepeating,230),
   nature:join([c.selfBelief,c.disclosure],240),
   invitationRequest:ctx.invitationRequest,proposedTrip:ctx.proposedTrip,travel:ctx.travel
 };
 const latest={kind:ctx.kind,event:ctx.event};
 if(ctx.nearbyPhone)latest.nearbyPhone=ctx.nearbyPhone;
 if(sms)latest.replyAs='Your text to '+who+'. One or two natural sentences. Send the actual message, no narration.';
 if(!remote)latest.replyAs=c.name+' only. Stay in this moment and leave the next move to the player.';
 // For a small model the strongest signal is the last instruction. An
 // empty event for an outgoing call is very different from a reply.
 if(joining){
    latest.replyAs='Join in as '+c.name+'. Answer the player’s original question or respond to the last speaker. Add a thought of your own. Never repeat their line or act for them.';
 }else if(ctx.initiative&&ctx.reasonToSpeak){
    latest.replyAs=(call?'Open the call':sms?'Send the first text':'Speak first')+' as '+c.name+'. '+trim(ctx.reasonToSpeak,320)+
       ' Do not answer an imaginary greeting or refer to anything they have not said.';
    const a=ctx.promisedContact;
    if(a){
       const when=a.daysAgo===0?'earlier today':a.daysAgo===1?'yesterday':a.daysAgo+' days ago';
       latest.replyAs='Start the '+ctx.kind+' now as '+c.name+'. You promised this '+when+
          ' ('+a.when+', '+a.via+'): '+trim(a.yourWords,250)+
          ' They have not spoken yet. Share something from your day or ask about theirs. Do not add any other agreement, date or reason for the promise.';
    }
 }else if(/\b(?:what|which|remember|forgot|remind)\b/i.test(ctx.event)&&/\b(?:promis\w*|agre\w*|owe\w*|said|told)\b/i.test(ctx.event)&&ctx.unfinishedBusiness?.length){
    const promises=ctx.unfinishedBusiness.slice(0,2).map(a=>a.saidBy+' ('+a.status+'): '+a.words);
    latest.replyAs='Answer from the actual exchange. '+trim(promises.join(' · '),340)+
       ' Recall what was agreed, without inventing new plans or details.';
 }else if(/\b(?:sorry|apologi[sz]\w*)\b/i.test(ctx.event)&&ctx.feelings?.feelingNow?.length){
    latest.replyAs='React to the apology in your own voice. '+trim(ctx.feelings.feelingNow.join(', '),200)+
       '. Answer how you feel now. Do not invent any new grievances.';
 }
 if(ctx.currentMeeting){
    const m=ctx.currentMeeting;
    // A small model can confuse an accusation with its own position.
    // Give the native decoder the actual area when giving directions.
    const point=requestedSpot(ctx);
    if(point&&/^[\p{L}\p{N} &'’.-]{1,64}$/u.test(point))latest.meetingSpot=point;
    latest.yourReality=m.fact+' '+m.agreed;
    if(m.status==='waiting'&&(point||/where|late|waiting|are you here|on your way|coming|find you|see you|forgot|meet|plan/i.test(ctx.event))){
      latest.replyAs=c.name+' waiting at '+m.at+'. '+(sms?'Text ':'Tell ')+who+' your precise spot, briefly and directly. You are already there. No narration.';
    }
 }
 const add=(key,value)=>{
    if(value&&length({...record,[key]:value,...latest})<=7100)record[key]=value;
 };
 if(ctx.formsOfAddress){
    const names=ctx.formsOfAddress.slice(0,4);
    while(names.length&&!record.formsOfAddress){add('formsOfAddress',names.slice());names.pop();}
 }
 if(ctx.incident){
    const x=ctx.incident;
    // Keep the current conflict and personal goal even if a large card
    // pushes optional history out of a small on-device context.
    record.incident={event:x.event,visible:trim(x.visible,230),yourRole:x.yourRole,presentGoal:trim(x.presentGoal,210),originalMotive:trim(x.originalMotive,150),
       other:x.other,now:trim(x.current,180),lastWitness:trim(x.observed?.at(-1),220),
       concession:x.concession,aid:x.aid,shielded:x.shielded,protectingPlayer:x.protectingPlayer};
    if(x.perspective)latest.roleNow=x.perspective;
    if(x.playerSaid){
       latest.playerSaid=trim(x.playerSaid,450);
       if(ctx.kind!=='whisper')latest.kind='speech and visible action';
    }
    if(x.question&&x.suggestedAmount)latest.amountNeeded=x.suggestedAmount;
    latest.replyAs=c.name+' only. '+(x.question||x.thisMoment||x.attitude);
 }
 if(ctx.delayedMessages)add('delayedMessages',{received:ctx.delayedMessages.received,instruction:ctx.delayedMessages.instruction,sent:ctx.delayedMessages.sent.slice(-3)});
 if(ctx.currentLead)add('currentLead',ctx.currentLead);

 if(ctx.socialLife)add('socialLife',ctx.socialLife);
 if(ctx.smallSurprise)add('smallSurprise',ctx.smallSurprise);
 if(ctx.lifeStory)add('lifeStory',ctx.lifeStory.slice(0,2));
 if(ctx.temperament)add('temperament',ctx.temperament);
 if(ctx.visibleRoom)add('visibleRoom',ctx.visibleRoom.slice(0,4));
 if(ctx.roomExchange){
    const x=ctx.roomExchange,last=x.heard?.at(-1);
    add('roomExchange',{role:x.role,player:trim(x.original,200),lastSpeaker:last?.speaker,lastLine:trim(last?.line,280),others:x.others});
 }
 add('focus',trim(ctx.focus,340));
 add('relationshipNow',trim(ctx.relationshipNow,185));
 add('agreedBoundaries',trim(ctx.relationshipChoices,340));
 add('unresolved',trim(ctx.unresolved,245));
 // Keep the same speaker and privacy filtering used online. In a small
 // context, fit the named connection before less relevant background.
 const past=t=>t.knownBeforeDay1?{knownBeforeDay1:t.knownBeforeDay1,earlier:t.memories?.[0]}:{};
 if(ctx.pastWithPlayer)add('pastWithPlayer',{yourRole:ctx.pastWithPlayer.yourRole,...past(ctx.pastWithPlayer)});
 if(ctx.localAcquaintances?.length){
    const facts=ctx.localAcquaintances.slice(0,2);
    add('localAcquaintances',facts);
    if(!record.localAcquaintances&&facts.length===2)add('localAcquaintances',facts.slice(0,1));
 }
 if(ctx.castConnections?.length){
    const facts=ctx.castConnections.slice(0,3).map(t=>({
      name:t.name,toYou:t.toYou,clarifyWhichPerson:t.clarifyWhichPerson,...past(t),heardOfOnly:t.heardOfOnly,keepConnectionPrivate:t.keepConnectionPrivate,
      sharedHistory:trim(t.sharedHistory,195),privateKnowledge:trim(t.privateKnowledge,195)
    }));
    while(facts.length&&!record.castConnections){
       add('castConnections',facts.slice());
       facts.pop();
    }
 }
 if(!ctx.initiative||ctx.currentMeeting)add('reasonToSpeak',trim(ctx.reasonToSpeak,420));
 add('recentProject',trim(ctx.yourDay?.project,245));
 add('personalGoal',trim(ctx.yourDay?.personalGoal,295));
 add('feelings',trim([...(ctx.feelings?.towardPlayer||[]),...(ctx.feelings?.feelingNow||[])].join(', '),280));
 add('unfinishedBusiness',join((ctx.unfinishedBusiness||[]).slice(0,2).map(a=>a.saidBy+' ('+a.status+', '+a.when+'): '+a.words),500));
 add('personalKnowledge',join((ctx.personalKnowledge||[]).slice(0,2).map(f=>f.evidence+(f.private?' (private)':'')+': '+f.detail),470));
 // Include previous speech with explicit authorship. A text stays a text,
 // even if the two people are now on the phone or standing together.
 let history=[];
 for(const m of [...(ctx.conversation||[])].reverse().slice(0,12)){
   const row={role:m.role,channel:m.channel,content:trim(m.content,360),...(m.earlier?{earlier:true}:{})};
   if(length([row,...history])>2450)break;
   if(length({...record,history:[row,...history],...latest})>6700)break;
   history.unshift(row);
 }
 if(history.length)record.conversation=history;
 add('voiceExample',trim(c.exampleLine,120));
 add('witnessed',trim(ctx.visibleOutcomes,450));
 if(!ctx.incident)add('setting',trim(ctx.scenePremise||ctx.lore,210));
 add('visible',trim(ctx.visiblePlayer,280));
 add('remember',join([...limited(ctx.olderMemories,3),...limited(ctx.pinnedMemories,5)],750));
 add('past',join([...(ctx.lastingMemories||[]),...(ctx.recentMemories||[]).slice(-3)].filter(x=>x!==ctx.sharedHistory&&!history.some(line=>x.endsWith(line.content))),480));
 add('commitments',trim(ctx.commitments,260));
 const personal=ctx.yourDay;
 if(personal){
    add('whyHere',trim(personal.reason,180));
    add('earshot',join(personal.inEarshot||[],190));
    add('experience',trim(personal.experience,200));
    add('today',join(personal.laterToday?.map(a=>join([a.time,a.activity,a.where],120))||[],390));
    add('room',trim(personal.setting,170));
 }
 add('background',join([c.background,trim(c.childhood,210),trim(ctx.caregiving,180)],340));
 add('look',join([c.currentOutfit,c.appearance],remote?140:280));
 if(ctx.romance&&ctx.romance!=='Platonic')add('relationship',join([ctx.romance.pace,ctx.romance.stage,ctx.romance.arcDetails&&trim(ctx.romance.arcDetails,180),ctx.romance.arc?.startsWith('No fixed')?null:ctx.romance.arc],270));
 if(ctx.magic)add('magic',trim(ctx.laws,250)||true);
 if(!ctx.incident?.question&&/money|pay|cost|afford|buy|price|borrow|cash|bill/i.test(ctx.event))add('yourFunds',c.ownFunds);
 if(/meet|place|take me|travel|where (?:can|should|do) we|somewhere/i.test(ctx.event))add('places',trim(ctx.neighborhood,340));
 return {system,body:{...record,...latest}};
}
