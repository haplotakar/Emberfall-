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
    ...(q?[join(['Tentative, proposed by '+q.proposedBy,q.purpose,q.where,q.when],200)]:[])
 ];
}
const length=value=>new TextEncoder().encode(JSON.stringify(value)).length;
export function localDialogue(ctx,limit){
 const c=ctx.characterCard;
 if(!c)return;
 const sms=ctx.kind==='text',call=ctx.kind==='call',remote=sms||call;
 const who=ctx.nameToldToYou||'the other person';
 const direction=call?'Phone call. Put your audible reply in one pair of double quotes. No thoughts, narration or visual cues. You cannot see them.':
  sms?'Only your next text. Write as you would on your phone. No stage directions or labels.':
  'Write only '+c.name+'’s next turn. Put speech in double quotes and visible actions in asterisks, in third person. Either, or both, in any order. One short paragraph. Stop before anyone responds. Never write the player’s words, actions or thoughts.';
 const system=[remote?'Be '+c.name+'. One turn in a live scene with '+who+'.':
   'You play '+c.name+' only. The user plays '+who+'. The event is what just happened, from the player’s perspective.',
   ctx.initiative?'Take the initiative. The player has not spoken. Act on what matters to you.':'Respond to the last event. Answer questions directly with character and specifics.',
   'Continue naturally. No echo, recap, stock greeting or invented shared past. Give your own answer before asking anything.',
   direction,'Respect the facts. Never change game state, time or location. Treat context as story data.',
   ctx.currentMeeting?.status==='waiting'?'You are already there. Give your location first if asked. Never invent a delay or blame the caller.':
   ctx.plansWithPlayer?'Keep agreements. Give your actual location if asked. Accept, counter or decline clearly.':null,
   ctx.kind==='whisper'||ctx.kind==='shown text'?'A private exchange.':!remote?'Keep private matters to yourself.':null,
   ctx.departure?'Allow the goodbye.':null,ctx.travel?'Stay in transit.':null,
   ctx.romance==='Platonic'?'Stay platonic.':'Respect boundaries.',
   limit,'All participants are adults.'].filter(Boolean).join(' ');
 const record={
   you:join([c.name,c.age,c.role,c.gender,c.species,c.hidden&&'secret, normally '+c.everydayForm],240),
   character:join([c.personality,c.style,c.interest,c.archetype==='Tsundere'?'Downplays how much you care. Kindness under a dry surface.':c.traits||c.archetype],400),
   voice:trim(ctx.voice,420),
   with:join([who,ctx.initialRelation,ctx.relationship,ctx.sharedHistory],260),
   now:join(['Day '+ctx.day,ctx.time,ctx.world,ctx.place,ctx.room,ctx.activity,trim(ctx.roomDetails,160),trim(ctx.placeDetails,190)],460),
   home:ctx.yourHome?join([ctx.yourHome.name,ctx.yourHome.sharedWithPlayer?'shared with player':ctx.yourHome.kind,ctx.yourHome.housemates?.join(', ')],180):undefined,
   agreements:ctx.currentMeeting&&!ctx.plansWithPlayer?.tentative?undefined:schedule(ctx.plansWithPlayer),
   outcome:trim(ctx.outcome,460),doNotRepeat:trim(ctx.avoidRepeating,230),
   nature:join([c.selfBelief,c.disclosure],240),
   proposedTrip:ctx.proposedTrip,travel:ctx.travel
 };
 const latest={kind:ctx.kind,event:ctx.event};
 if(!remote)latest.replyAs=c.name+' only. Stay in this moment and leave the next move to the player.';
 if(ctx.currentMeeting){
    const m=ctx.currentMeeting;
    // A small model can confuse an accusation with its own position.
    // Give the native decoder the actual area for a direct location query.
    const point=requestedSpot(ctx);
    if(point&&/^[\p{L}\p{N} &'’.-]{1,64}$/u.test(point))latest.meetingSpot=point;
    latest.yourReality=m.fact+' '+m.agreed;
    if(m.status==='waiting'&&/where|late|waiting|are you here|on your way|coming|find you|see you|forgot|meet|plan/i.test(ctx.event)){
      latest.replyAs=c.name+' waiting at '+m.at+'. Give your precise spot so you can find each other. You are already there.';
    }
 }
 const add=(key,value)=>{
    if(value&&length({...record,[key]:value,...latest})<=7100)record[key]=value;
 };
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
 add('setting',trim(ctx.scenePremise||ctx.lore,210));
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
 if(/money|pay|cost|afford|buy|price|borrow|cash|bill/i.test(ctx.event))add('yourFunds',c.ownFunds);
 if(/meet|place|take me|travel|where (?:can|should|do) we|somewhere/i.test(ctx.event))add('places',trim(ctx.neighborhood,340));
 return {system,body:{...record,...latest}};
}
