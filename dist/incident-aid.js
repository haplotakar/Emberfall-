// An appeal, a question and a warning can all contain "call the police".
// Interpret what the player asked separately from any response. Only a
// performed action establishes whether anyone actually made the call.
const service=String.raw`(?:help|police|cops|guards?|watch|medic|doctor|healer|security|ambulance|emergency services|authorities|999|911|112|110|119)`;
const call=new RegExp(String.raw`\b(?:call|dial|phone|radio|text|page|contact|alert|summon|find|fetch|get|send for|go for|ask for) (?:us |for |the |some |a |an ){0,3}`+service+String.raw`\b|\b(?:sound|raise|trigger) (?:an? |the )?(?:fire |emergency )?alarm\b`);
const pause=/\b(?:don't|dont|do not|never|no one|nobody|not|hold (?:it|off|on)|wait (?:for|until|before)|on (?:my|our|the) (?:cue|mark|signal)|until|unless|stop|avoid|can't|cannot|can not|mustn'?t|shouldn't|must not|should not|won't|without|refrain from)\b/;
const consult=/\b(?:(?:should|could|can|shall|would|do|may|dare|must|might) (?:we|i)|should (?:you|they|someone|somebody)|shouldn't (?:we|i)|would it|is it (?:safe|okay|ok|better|time)|what if|what (?:do|would) you|do you (?:think|want)|how (?:can|do|about)|why (?:not|don't)|who (?:can|should|will)|ought to|need to|are (?:we|you) (?:going|able) to)\b/;
const past=/\b(?:did(?:n't)? (?:you|we|they|someone|anyone)|have (?:you|they|we)|has (?:anyone|someone)|are (?:they|the police|the guards|help|the cops) (?:on (?:the|their) way|coming|here)|is help (?:coming|here|on (?:the|its) way)|how long (?:until|before) help)\b/;

export function aidIntent(input,waiting=false){
 const s=input.toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').trim();
 if(!s)return;
 if(waiting&&!pause.test(s)&&/(?:^|,\s*)(?:now[.!]*|go ahead(?: now)?[.!]*|(?:make the call|call (?:them|now)|give the signal)(?: now)?[.!]*)$/.test(s))return 'ask';
 const asks=call.test(s);
 const ongoing=/\b(?:call(?:ed|ing|s)|dial(?:ed|ing|s)|phon(?:ed|ing)|summon(?:ed|ing)|contact(?:ed|ing)|alert(?:ed|ing)) (?:for |the |some |a |an )?(?:police|guard|guards|security|help|ambulance|medic|911|112|119|110|999|emergency services|cops|healer)\b/.test(s);
 if(past.test(s)&&(asks||ongoing||/\b(?:made the call|get help|call them|called|dialed|calling|coming|on (?:the|their|its) way|how long (?:until|before) help)\b/.test(s)))return 'status';
 const implied=/\b(?:call|dial) (?:them|anyone|anybody|now)\b/.test(s)&&
    (waiting||pause.test(s)||/\b(?:can|will|could|would) you\b/.test(s));
 if(!asks&&!ongoing&&!implied)return;
 if(consult.test(s)&&(/\?/.test(s)||!pause.test(s)))return 'advice';
 if(pause.test(s)||/\b(?:if|when|once)\b/.test(s))return 'hold';
 // A personal plan, quote or report does not put the listener on the phone.
 if(ongoing||/\b(?:i'll|i'd|we'll|let me|they can|he can|she can|i wanted to|i (?:will|can|could|should|need to|want to)|we (?:could|should|can|will)|(?:said|heard|told|asked|wants|wanted|decided|threatened|tried|going) to|said|told me|pretend|imagine|suppose|might|maybe|instead of|planning to|thinking about|whether)\b/.test(s)||
     /["“][^"“”]*\b(?:call|dial|summon|get)\b[^"“”]*["”]/.test(s))return 'mention';
 return 'ask';
}

export function waitingForSignal(x,id){
 return !!x?.live?.holdCall?.includes(id);
}

// Only people who heard the instruction may act on it later. A subsequent
// request cancels it for that person. Ending or rewinding restores the
// enclosing scene, so there is no world-wide or permanent calling flag.
export function rememberCall(x,id,heard,intent){
 if(intent!=='hold'&&intent!=='ask')return;
 const held=new Set(x.live.holdCall);
 if(intent==='hold'){
    for(const who of heard)if(who!==x.actor)held.add(who);
 }else held.delete(id);
 if(held.size)x.live.holdCall=[...held];else delete x.live.holdCall;
}

export function callGuidance(intent,waiting,placed){
 if(placed&&(intent||waiting))return 'Help has already been requested. Explain what you know or what you are waiting for. Do not make another call.';
 if(intent==='status')return 'They are checking whether anyone has called. Answer from what you know. No completed call is known to you. Do not make a call just to answer.';
 if(intent==='advice')return 'They want your opinion about getting help. Give advice or express a concern. Leave the decision open. Do not make the call.';
 if(intent==='hold'||waiting)return 'You heard a request to hold off calling for help. React in your own way. Wait for a clear go-ahead before making a call.';
 if(intent==='mention')return 'They mentioned a possible call. This was not a request to make one. Respond to what they actually said.';
 if(intent==='ask')return 'They asked you to get help. You can do it, hesitate or refuse. Show the actual action if you decide to contact help.';
}

// Only an observable act can unlock "Wait for help". In particular, a
// witness won't get credit for a denial, a rehearsal or an unanswered call.
export function performedAid(action){
 const a=action.toLowerCase().replaceAll('’',"'");
 if(/\b(?:doesn't|didn't|hasn't|isn't|can't|won't|wouldn't|couldn't|don't|could|would|might|stops?|nearly|starts? to|begins? to|prepares? to|hesitates?|hopes?|intends?|plans?|fails?|unable|tries?|going to|before|whether|decid(?:es|ing) (?:if|to)|wants? to|ready to|talks? about|instead of|mim(?:e[sd]?|ing)|unanswered|no (?:answer|response|signal|service)|cuts? out|fails? to connect|dead line)\b/.test(a))return false;
 return /\b(?:dial(?:s|ed)?(?=\s*(?:[.,!;]|$|for help|the (?:police|emergency)|911|112|119|110|999|emergency services))|(?:calls?|called|radio(?:es|ed)?|texts?|texted|contacts?|contacted|summons?|alerts?|phones?) (?:for |the |a |an )?(?:help|police|guards?|watch|security|medic|healer|emergency services|ambulance|911|112|110|119|999)|sounds? the alarm)\b/.test(a);
}

// Use the delivered offer, not a proposed line. The last reply must still
// be the one the player is answering. A retake can withdraw an offer.
export function lastCallOffer(s,replying=false){
 const row=s.log.at(replying?-2:-1),x=s.incident;
 if(!row||!x?.live||row.incidentTag!==x.live.tag||row.who===x.actor||
    !row.beats||row.delivery||s.time-row.time>2)return;
 const line=row.beats.filter(b=>b.kind==='speech').map(b=>b.text).join(' ').toLowerCase().replaceAll('’',"'");
 if(!line||/\b(?:can't|won't|not going to|never|don't want to|refuse|already)\b/.test(line))return;
 const before=s.log.at(replying?-3:-2);
 const asked=before?.who==='you'&&Array.isArray(before.segments)&&
   aidIntent(before.segments.filter(t=>t.kind==='say').map(t=>t.text).join(' '))==='advice';
 // “I can call for help. Are you hurt?” needs an answer about an injury.
 const lastQuestion=line.split(/[.!?]+/).map(t=>t.trim()).filter(Boolean).at(-1)||'';
 if(line.endsWith('?')&&!call.test(lastQuestion)&&!/^(?:do you )?want me to\b|^(?:shall|should|can) i\b/.test(lastQuestion))return;
 const explicit=call.test(line)&&/\b(?:should i|shall i|want me to|i can|i could|would you like me to|can i)\b/.test(line);
 if(explicit||asked&&/\b(?:say the word|want me to|want me to do it|i can do it|shall i|should i|give me a signal|tell me when)\b/.test(line))return row;
}

export function shortAnswer(words){
 const s=words.toLowerCase().replaceAll('’',"'").replace(/[.,!]+/g,' ').replace(/\s+/g,' ').trim();
 if(/^(?:(?:yes|yeah|yep|okay|ok|sure|absolutely|all right)(?: (?:please|do it|go ahead|go on|please do|now|call now|call them))?|please do|go ahead|do it|call them|call now)$/.test(s))return 'ask';
 if(/^(?:no(?: (?:wait|thanks|not yet|please don't|don't|hold off))?|not yet|wait|hold off|don't|please don't)$/.test(s))return 'hold';
}

export const failedCall=line=>/\b(?:no (?:signal|answer|service|response|reception)|(?:line|phone) (?:is |goes )?dead|(?:call|line) (?:drops|fails|cuts out|doesn.t connect|won.t connect)|(?:can.t|couldn.t|could not|cannot) (?:get through|connect)|(?:nobody|no one) (?:answers|picks up)|fails to connect|unanswered)\b/i.test(line);
