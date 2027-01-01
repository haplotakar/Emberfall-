// A conversation about inviting a third person is not an invitation for
// the current speaker. Only the caller and guest share the offstage call.
import {addressFor,kinOf,preference,familyWords as family,relativeTerm} from './addressing.js';
import {sexOf} from './names.js';
import {hasNumber,knownToPlayer,labelFor} from './connections.js';
import {busyActivity,hasPhone} from './handset.js';
import {locationLabel,areas} from './rooms.js';
import {activity,clock,memory} from './world.js';
import {beginVisit} from './visits.js';
import {planTime} from './plan-language.js';
import {laterVisit,visitDelay,visitSpot,wordsOf,offerWords} from './visit-language.js';

const contact=/\b(?:call(?:s|ed|ing)?|dial(?:s|ed|led|ing|ling)?|phon(?:e[ds]?|ing)|ring(?:s|ing)?|rang|text(?:s|ed|ing)?|messag(?:e[ds]?|ing)|ask(?:s|ed|ing)?|tell(?:s|ing)?|told|invit(?:e[ds]?|ing)|get(?:s|ting)? (?:ahold|hold) of)\b/;
const visit=/\b(?:(?:come|coming|head|heading|get|hurry|drive|run|walk|go|going) (?:right |straight |on )?(?:here|over|round|to (?:my|our|your|the|[\p{L}]+'s) (?:place|house|apartment|home|dorm|cafe|bar|park|office|room|restaurant|hotel))|come (?:join|see)|(?:join|meet|visit) (?:us|me|you|them)|(?:over|come) to (?:my|our|your) (?:place|house|apartment)|(?:make it|come) (?:over )?to (?:where|see) (?:i|we|me|us)|(?:swing|drop|stop|pop) by|invit(?:e[ds]?|ing) [^.!?,]{1,54} (?:here|round|over|to join))\b/u;
const carried=/\b(?:calls|called|dials|dialed|dialled|phones|phoned|rings|rang|texts|texted|messages|messaged|asks|asked|tells|told|invites|invited|gets? (?:ahold|hold) of|got off the phone|hangs? up|hung up|puts? (?:down )?(?:the|her|his|my) phone down|sends? (?:a|the|her|his) (?:text|message)|sent (?:a |the |her |his )?(?:text|message))\b/;
const incoming=/\b(?:on (?:his|her|their|the) way|en route|(?:he|she|they|[\p{L}]+)(?:'s|'re| is| are) (?:already |just |definitely )?(?:coming|leaving now|headed over|heading (?:out|over|here)|on board)|(?:she|he|they|[\p{L}]+)(?:'ll| will) be (?:right )?(?:over|here|there)|said (?:yes|okay|sure)|agreed to (?:come|join)|(?:see (?:you|ya)|be (?:over|here)) in (?:about )?(?:\d+|five|ten|fifteen|twenty|thirty))\b/u;
const wantsToCall=/\b(?:calling|dial(?:l)?ing|texting|messaging|phoning|ringing|(?:can|will|'ll|let me|going to|about to) (?:give (?:her|him|them) a )?(?:call|dial|text|message|ask|invite|phone|ring)|picks? up (?:her|his|the) phone)\b/;
const notNow=/\b(?:what if|imagine|pretend|wish|if (?:i|we|she|he|they|you) (?:call|invite|ask|text|come)|(?:think|thinking|thought) (?:of|about)|remember when|yesterday|last night|earlier today|last week|(?:did|would|should|could) (?:i|we|she|he|they)|you (?:told|asked) me to|almost (?:called|asked)|might (?:call|come|text)|maybe|sometime|another day|i'd (?:call|invite))\b/;
const refused=/\b(?:not (?:able to|coming|now|today|going|interested|on (?:the|her|his|their) way)|too busy|no (?:answer|reply|response|luck|signal)|voice ?mail|hangs? up on|doesn'?t|didn'?t|don'?t(?! (?:worry|forget|bring|go anywhere))|isn'?t|wasn'?t|can'?t|cannot|couldn'?t|won'?t|do not|will not|unable|(?:said|says) no|line (?:is|was) busy|phone (?:is|was) off|can'?t get through|no pick ?up|hasn'?t|haven'?t|not (?:answering|picking up|responding)|has not (?:answered|responded)|still (?:ringing|waiting)|declin(?:e[ds]?|ing)|refus(?:e[ds]?|ing)|unanswered|not picking up|never|no need|no one (?:answers|picks)|without (?:calling|inviting)|only joking|kidding)\b/;
const called=/\b(?:call(?:ed|s)?|dial(?:s|ed|led)?|phon(?:e[ds]?)|ring(?:s)?|rang|text(?:ed|s)?|messag(?:e[ds]?)|phone|voicemail|hangs? up|hung up|sent (?:a |the )?(?:text|message))\b/;
const unique=list=>list.length===1?list[0]:null;
const familyWord=/\b(?:mother|father|sister|brother|aunt|uncle|grandmother|grandfather|daughter|son|cousin|wife|husband|spouse|partner|fiancee?|girlfriend|boyfriend)\b/;
function linked(s,host,guest){
 const p=s.people[host];
 return !!(p&&(p.castTies?.[guest]&&p.castTies[guest].kind!=='aware'||p.life?.connections?.[guest]?.stage>=1||p.life?.partnerId===guest));
}
export function reachableBy(s,host,id){
 return !!s.people[host]&&host!==id&&!s.people[host].castTies?.[id]?.quiet&&
    !!(linked(s,host,id)||hasNumber(s,id)&&knownToPlayer(s.people[id]));
}
export function contactId(s,line,host='player',reported=false){
 const text=' '+family(line)+' ';
 const people=Object.keys(s.people).filter(id=>id!==host&&s.config.cast[id]&&
    (host==='player'?hasNumber(s,id):linked(s,host,id)||knownToPlayer(s.people[id])));
 const matches=name=>name&&text.includes(' '+family(name)+' ');
 // Resolve possessives from the actual speaker. "Call your mom" and
 // Kaede's reply "I called my mom" refer to the same person.
 const relation=familyWord.exec(text)?.[0];
 if(relation){
   const yours=text.includes(' your '+relation+' '),mine=text.includes(' my '+relation+' ');
   const owner=(reported?yours:mine)?'player':host;
   const kin=people.filter(id=>!s.people[owner]?.castTies?.[id]?.quiet&&(kinOf(s,owner,id,false)===relation||
       relation==='spouse'&&s.people[owner]?.life?.connections?.[id]?.stage===7||
       owner!=='player'&&family(s.people[owner]?.castTies?.[id]?.label).split(' ').includes(relation)));
   if(kin.length===1)return kin[0];
   if(!kin.length&&(yours||mine)&&!people.some(id=>matches(preference(s,owner,id)?.direct)))return;
 }
 const named=people.filter(id=>matches(s.config.cast[id].name)||host==='player'&&matches(s.phone?.aliases?.[id]));
 if(named.length)return unique(named);
 const aliases=people.filter(id=>{
    const pref=preference(s,host,id);
    return pref&&(matches(pref.direct)||matches(pref.about));
 });
 if(aliases.length)return unique(aliases);
 return unique(people.filter(id=>matches(s.config.cast[id].name.split(' ')[0])));
}
export function guestLabel(s,id,visit){
 const host=visit?.invitedBy;
 const role=host&&relativeTerm(s,host,id,false);
 if(role)return labelFor(s,host).split(' ')[0]+'’s '+role;
 return labelFor(s,id);
}
export const thirdPartyAsk=line=>{
 const v=offerWords(line);
 return contact.test(v)&&visit.test(v)&&!notNow.test(v)&&!refused.test(v)&&(!laterVisit(v)||planTime(line,0)!=null)&&
   !/\b(?:call|text|ask|invite) (?:me|us|you) (?:to|over|when|if|once)\b/.test(v);
};
const channelFor=text=>/\b(?:text(?:s|ing|ed)?|messag(?:e[ds]?|ing)|dm)\b/.test(text)?'text':'call';
export function relayRequest(s,host,line,at){
 if(!hasPhone(s.config)||!thirdPartyAsk(line))return;
 const guest=contactId(s,line,host);
 if(!guest||guest===host)return;
 const spot=visitSpot(s,host,line,'player',at);
 if(!spot.place)return;
 const time=planTime(line,s.time);
 if(time!=null&&time<s.time)return;
 return {guest,...spot,channel:channelFor(wordsOf(line)),time};
}

// An action written by the player can start a normal call. Mere speech,
// a thought, an unknown number and a question about calling never dial.
export function actionCall(s,actions){
 if(!actions.length||!hasPhone(s.config))return;
 const line=wordsOf(actions.join(' '));
 const match=/^(?:i )?(?:(?:take|pull) out my phone and |pick up my phone and )?(?:call|dial|ring|phone) (?:up )?(?!out |for |to |after |it )(.+?)(?=[.,!?]|$| (?:and |to |on (?:my|the) phone|up\b))/.exec(line);
 if(!match||refused.test(line)||notNow.test(line))return;
 const guest=contactId(s,match[1]);
 if(!guest)return;
 // Require the entire direct object to be a name, nickname or family
 // relationship. "I call Faye a taxi" is a different action.
 if(!addressesContact(s,guest,match[1]))return;
 return {guest,invite:spokenInvitation(s,guest,actions,true)};
}
function addressesContact(s,id,words){
 const person=family(words).replace(/^(?:my|our) /,'');
 const card=s.config.cast[id];
 return [card.name,card.name.split(' ')[0],s.phone?.aliases?.[id],preference(s,'player',id)?.direct,card.playerFamily,kinOf(s,'player',id)]
     .filter(Boolean).some(name=>family(name).replace(/^my /,'')===person);
}

// A narrated speech act can convey a request, while miming, thinking
// about it or silently picking up the phone never shares actions or thoughts.
export function spokenInvitation(s,id,actions,dialing=false){
 const line=wordsOf(actions.join(' '));
 if(!visit.test(line)||notNow.test(line)||refused.test(line)||laterVisit(line)||planTime(line,s.time)!=null)return;
 const request=/(?:^(?:i )?| and )(?:invite|ask|tell) ([^,?.!]{1,48}?) (?:to |if (?:she|he|they|you) can )?(?=(?:call|text|message|ring|phone|invite|come|join|visit|head|drive|hurry|swing|stop|drop|over|here|round)\b)(.+)/u.exec(line);
 if(!request&&!dialing)return;
 if(request){
   const [,who,what]=request;
   if(!/^(?:her|him|them|you)$/.test(who)&&!addressesContact(s,id,who))return;
   // On an active call the person being asked to call someone else is
   // not the guest. Transmit only the request, never the rest of the action.
   if(contact.test(what)){
      const q=relayRequest(s,id,what);
      if(!q)return;
      const kin=relativeTerm(s,id,q.guest);
      const name=kin?'your '+kin:labelFor(s,q.guest);
      const spoken='Could you '+q.channel+' '+name+' and invite them over?';
      if(relayRequest(s,id,spoken)?.guest===q.guest)return {...q,spoken};
      return;
   }
 }
 const spot=visitSpot(s,id,line,'player');
 return spot.place?spot:undefined;
}

// A call can span more than one exchange. Only carry the guest reference
// across the next reply by this same speaker, on this same channel, and
// only for a few game minutes. Checking an old thread cannot deliver it.
function inProgress(s,r,row){
 const index=s.log.indexOf(row);
 for(let i=index-1;i>=0&&i>=index-7;i--){
   const before=s.log[i];
   if(!Object.hasOwn(s.people,before.who))continue;
   if(before.who!==r.id||before.channel!==row.channel||row.time-before.time>15||row.time<before.time)return;
   const q=before.inviting;
   if(q&&Object.hasOwn(s.people,q.guest)&&q.guest!==r.id&&['call','text'].includes(q.channel)&&
      Object.hasOwn(s.config.locations,q.place)&&areas(s,q.place).some(([id])=>id===q.room))
      return {guest:q.guest,place:q.place,room:q.room,channel:q.channel,
         time:Number.isSafeInteger(q.time)&&q.time>=row.time&&q.time<=row.time+4320?q.time:undefined};
   return;
 }
}

function requestAnswer(s,r,row){
 if(!hasPhone(s.config)||r.shown||row.groupId||r.enRoute||r.departed||r.side&&!r.circle)return;
 const raw=row.text,body=offerWords(raw);
 const asked=r.relay||inProgress(s,r,row);
 if(!asked&&!called.test(body))return;
 const named=contactId(s,raw,r.id,true);
 if(named&&asked&&named!==asked.guest)return;
 const guest=named||asked?.guest;
 if(!guest||guest===r.id||!s.people[guest])return;
 const minutes=visitDelay(body);
 // An explicit agreement reached during the call replaces the requested
 // time. A duration ("in ten minutes") is an ETA on a current trip.
 const stated=minutes==null?planTime(body,row.time):undefined;
 if(notNow.test(body)||laterVisit(body)&&stated==null||stated!=null&&stated<row.time)return;
 if(!asked&&r.channel&&!/\b(?:to (?:you|your)|join you|at yours|your place|your house)\b/.test(body))return;
 if(!asked&&!r.channel&&!r.witnesses?.includes(r.id))return;
 if(/\b(?:call (?:the )?(?:police|911|security)|(?:she|he|they) called me|did you call|if (?:he|she|they) (?:can|will) come)\b/.test(body))return;
 if(refused.test(body))return asked?{guest,reason:'unavailable'}:undefined;
 // A report of the guest's acceptance is distinct from the caller
 // volunteering to go themselves, or only starting to dial.
 const report=body.replace(/\b(?:i|we|you)(?:'ll| will) be (?:right )?(?:there|here|over)\b/g,'');
 const accepted=incoming.test(report)&&!/^(?:i|we)(?:'m|'re|'ll| am| are| will| can)? (?:coming|heading|on|be|going|leaving|en route|said)\b/.test(report)&&!/\b(?:is|was|will|are|if|whether) (?:she|he|they|[\p{L}]+) (?:coming|on (?:her|his|their) way)\b/u.test(report);
 const answered=carried.test(body)||/\b(?:phone (?:to|at|against) (?:her|his|my) ear|(?:answers?|answered|picks? up) (?:the|her|his) phone|(?:gets? |got )?through to|when (?:she|he|they) (?:picks? up|answers?))\b/.test(body);
 const invited=answered&&(visit.test(body)||/\binvited (?:her|him|them)\b/.test(body))&&
    !/\b(?:what|how|why|should|would|if|whether) (?:to |i |we )?(?:call|ask|invite|text)\b/.test(body);
 if(!asked&&!answered)return;
 if(!invited&&!accepted){
    if(r.relay&&(wantsToCall.test(body)||called.test(body)&&carried.test(body)))row.inviting={...r.relay};
    return;
 }
 const spot=asked||visitSpot(s,r.id,raw,'npc',{place:r.place||s.place,room:r.room||'main'});
 if(!spot.place)return;
 const time=stated??(minutes==null?asked?.time:undefined);
 return {...spot,guest,channel:asked?.channel||channelFor(body),minutes,time,accepted};
}

function sendInvitation(s,host,q,t){
 const id=q.guest,p=s.people[id];
 const blocked=kind=>({kind,guest:id});
 if(q.reason||!p||id===host||s.phone?.active?.id===id||p.spaceRequested||p.avoidUntil>t||p.anger>=15)return blocked('unavailable');
 if(!q.accepted){
    if(!reachableBy(s,host,id))return blocked('unavailable');
    if(s.phone?.timing==='life'&&busyActivity(activity(id,t,s)[2]))return blocked('unavailable');
    if(['enemies','rivals'].includes(p.castTies?.[host]?.kind))return blocked('unavailable');
 }
 return beginVisit(s,id,{...q,from:'npc',invitedBy:host},t,q.minutes);
}

export function visitChange(result){
 const {guest,kind,a}=result;
 return {kind,guest,...(a?{time:a.time,created:a.created,place:a.place,room:a.room}:{})};
}
function rememberRelay(s,host,id,a){
 // A durable, narrow fact, not a copy of the other conversation.
 const place=locationLabel(s,a.place,a.room);
 const own=addressFor(s,host,id);
 const guest=own.special?own.about:labelFor(s,id),name=s.config.cast[host].name;
 const token=[host,id,a.created,a.time].join('/');
 for(const [person,line] of [[id,name+' invited me to '+place+'. I agreed to arrive at '+clock(a.arrival)+'.'],
    [host,'I invited '+guest+' to '+place+'. They agreed to come at '+clock(a.arrival)+'.']]){
   const m=memory(s,person,line,'private',null);
   m.visitToken=token;
 }
 return token;
}

// A manual repair is an explicit statement that the guest already
// agreed. Use the same calendar and private invitation memories.
export function recordAgreement(s,host,id,spot){
 const via=host==='player'?{}:{invitedBy:host,from:'npc'};
 if(host!=='player'&&!reachableBy(s,host,id))return {kind:'unavailable',guest:id};
 const before=s.people[id].arrangements?.slice()||[];
 const result=beginVisit(s,id,{...spot,...via,channel:'manual'});
 if(via.invitedBy&&result.a&&!before.includes(result.a))rememberRelay(s,host,id,result.a);
 return result;
}
function undoRelay(s,r){
 const saved=r.deliveredVisit;
 if(!saved)return;
 const p=s.people[saved.guest];
 if(p?.arrangements){
   const i=p.arrangements.findIndex(a=>a.invitedBy===r.id&&a.time===saved.time&&a.created===saved.created&&a.status==='confirmed');
   if(i!==-1)p.arrangements.splice(i,1);
   if(!p.arrangements.length)delete p.arrangements;
 }
 for(const person of [p,s.people[r.id]])if(person){
   for(const key of ['memories','important','older','pins']){
     if(person[key])person[key]=person[key].filter(m=>m.visitToken!==saved.token);
   }
 }
 delete r.deliveredVisit;
}
export function relayReply(s,r,row,builtin=false){
 delete row.inviting;
 if(r.side&&row.planChange?.guest)delete row.planChange;
 undoRelay(s,r);
 const q=builtin?r.relay:requestAnswer(s,r,row);
 if(!q)return false;
 const id=q.guest,p=s.people[id],before=p?.arrangements?.slice()||[];
 const result=sendInvitation(s,r.id,q,row.time);
 const a=result.a;
 row.planChange=visitChange(result);
 if(a&&!before.includes(a)){
   const token=rememberRelay(s,r.id,id,a);
   r.deliveredVisit={guest:id,created:a.created,time:a.time,token};
 }
 if(builtin){
   const own=addressFor(s,r.id,id,!!r.channel||r.quiet||r.witnesses?.length===1);
   const ref=own.special?own.about:labelFor(s,id);
   const name=ref.charAt(0).toUpperCase()+ref.slice(1);
   const pronoun=({Female:'She',Male:'He'})[sexOf(s.config.cast[id])]||'They';
   const line=a?name+' said yes. '+pronoun+' should be here by '+clock(a.arrival)+'.':
      result.kind==='here'?name+' is already here.':result.kind==='conflict'?name+' has another commitment.':
      'I couldn’t get a yes from '+ref+'. Should we try again later?';
   row.text=row.channel==='text'?line:'“'+line+'”';
 }
 return true;
}
