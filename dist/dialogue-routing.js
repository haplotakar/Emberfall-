import {eligible} from './romance.js';
import {validModel} from './router.js';

// Only the current event visible to this speaker can drive the choice.
// In particular, never search a card, a memory bank, the scene log, hidden
// thoughts or another request on a paired turn.
export const routeKey='dialogue.routes.v1';
export const alternateProvider='openrouter2';
export const routeReasons={
  ordinary:'Regular dialogue',
  action:'Action or immediate danger',
  injury:'Graphic injury',
  adult:'Adult scene',
  primary:'You chose the regular model',
  alternate:'You chose the second model'
};
export const isSecond=reason=>['action','injury','adult','alternate'].includes(reason);
export const profileSuffix=reason=>!reason?'':isSecond(reason)?' · 2':' · 1';
export function preferences(o){
 if(!o||!validModel(o.model)||/(?:sk-or-|sk-proj-|AIzaSy)/i.test(o.model)||
    !['separate','action','injury','adult'].every(k=>typeof o[k]==='boolean'))return null;
 // Explicit allowlist. Never serialize a session, token or pasted line.
 return {model:o.model,separate:o.separate,action:o.action,injury:o.injury,adult:o.adult};
}
export function storedRoute(){
 try{return preferences(JSON.parse(localStorage.getItem(routeKey)));}catch{return null;}
}

const wound=[
 /\b(?:bleeding(?: out| heavily)?|blood(?:ied|soaked|stained|shed)|gore|dismember(?:s|ed|ing)?|decapitat(?:e|es|ed|ing))\b/i,
 /\b(?:blood (?:drips?|spills?|pours?|spurts?|soaks?|streams?|gushes?|stains?|pools?|runs?|trickles?)|(?:pool|trail|spray|loss) of blood)\b/i,
 /\b(?:(?:deep|gaping|open|stab|gunshot) wounds?|severed (?:arm|hand|head|leg|limb))\b/i
];
const fight=[
 /\b(?:gunfire|gunshots?|gunman|armed (?:robber|attack|assailant)|under attack|take cover|a (?:car|high.speed) chase|pull(?:s|ing)? the trigger)\b/i,
 /\b(?:draw|swing|aim|fire|point|raise|pull out|unsheathe)(?:s|ing)? (?:a |the |my |his |her )?(?:blade|sword|knife|gun|pistol|rifle|bow|axe|weapon)\b/i,
 /\b(?:strike|stab|attack|punch|tackle|kick|ambush|slash|chase|lunge at|fire at|swing at|swing my fist at)(?:s|ed|ing)? (?:me|him|her|them|back|the (?:attacker|robber|bandit|enemy|guard|monster|hunter|thief))\b/i,
 /\b(?:shoot(?:s|ing)? (?:at |the (?:gun|bandit|enemy)|(?:me|him|her|them) (?:in|with))|grab (?:him|her|them|me) by the throat|dodge (?:the |a |his |her )?(?:blow|blade|attack|arrow|bullet))\b/i,
 /\b(?:(?:cast|hurl|launch) (?:a |my )?(?:fireball|lightning bolt)|fight for (?:my|your|our) li(?:fe|ves))\b/i
];
const intimate=/\b(?:have sex|make love|sleep together tonight|undress (?:each other|me)|explicit (?:intimacy|adult scene|sex)|nsfw|sexual intimacy|take off (?:my|your|our) clothes)\b/i;
const decline=/\b(?:no|stop|never|do not|don['’]t|won['’]t|can['’]t|not ready|not tonight|not interested|without consent|change the subject|fade to black)\b/i;
const threats=['knife','ambush','bandits','hunter','beast','extortion','pursuit'];
export const adultAllowed=(s,id)=>s.config.intimacy==='adult'&&s.config.player.age>=18&&
 s.config.cast[id]?.age>=18&&eligible(s,id);

export function routeFor(s,r,options,override=''){
 if(!options)return '';
 if(override==='primary'||override==='alternate')return override;
 let body;
 try{body=JSON.parse(r.prompt[1].content);}catch{return 'ordinary';}
 return routeEvent(s,r,body,options);
}
export function routeEvent(s,r,body,options){
 const words=typeof body?.event==='string'?body.event.slice(0,3000):'';
 if(options.injury&&wound.some(re=>re.test(words)))return 'injury';
 const localThreat=!r.channel&&!r.groupId&&body?.incident&&threats.includes(s.incident?.kind);
 if(options.action&&(localThreat||fight.some(re=>re.test(words))))return 'action';
 if(options.adult&&!r.groupId&&!r.shown&&!body?.initiative&&!body?.othersListening&&
    (r.quiet||r.channel||r.witnesses?.length===1)&&
    adultAllowed(s,r.id)&&intimate.test(words)&&!decline.test(words))return 'adult';
 return 'ordinary';
}

// The returned provider session is transient. Only the chosen model and
// reason code belong to the durable request. A missing second credential
// must never cause the primary account to be billed.
export function selectSession(primary,second,s,r,override=''){
 if(!override&&s.log[r.index]?.delivery==='failed'&&['primary','alternate'].includes(r.route))override=r.route;
 delete r.route;
 let session=primary;
 if(primary.type==='cloud'&&second){
   r.route=routeFor(s,r,second,override);
   if(isSecond(r.route)){
     const credential=second.separate?second.credential:primary;
     session={type:'cloud',model:second.model,memoryCheck:primary.memoryCheck,
       saved:!!credential?.saved,key:credential?.key||'',alternateKey:second.separate,
       unavailable:!credential||(!credential.saved&&!credential.key)};
   }
 }
 r.backend=session.type;
 r.model=session.model||globalThis.EmberNative?.modelName?.()||'On-device model';
 return session;
}
