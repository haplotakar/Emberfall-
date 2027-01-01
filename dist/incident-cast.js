// A room has a cast, not a shared mind. Only performances that actually
// occurred go into each listener's memories. Never save an unplayed line.
import {add,present,exchangeMemory} from './world.js';
import {areaKey} from './rooms.js';
import {labelFor,knownToPlayer} from './connections.js';
import {seedOf} from './names.js';
import {formatMoney,moneyInfo} from './regions.js';
import {physicalReply} from './physical.js';
import {heardPerformance} from './memory.js';
import {storyFor,inspectionBeat} from './incident-stories.js';
import {aidIntent,performedAid,failedCall,waitingForSignal} from './incident-aid.js';

export function liveScene(s){
 const x=s.incident;
 return x.live??={tag:[x.kind,x.at,s.turn].join('.'),round:0,used:[],voices:[]};
}
export const hasMove=(x,code)=>!!x.live?.used.includes(code);
export function markMove(x,code){
 if(!hasMove(x,code))x.live.used.push(code);
}
export function played(s,id){
 const v=liveScene(s).voices;
 v.push(id);
 if(v.length>10)v.shift();
}
export const shortName=(s,id)=>knownToPlayer(s.people[id])?s.config.cast[id].name.split(' ')[0]:s.config.cast[id].role||'Stranger';
const familiar=p=>p.dating||['family','friend','partner','ally'].includes(p.relation)||p.trust>=53;
const steady=c=>/\b(guard|officer|constable|detective|knight|soldier|medic|warden|security|paramedic|doctor|nurse|healer)\b/i.test(c.role)||
 c.temperament?.public==='Taking charge'||c.temperament?.confidence==='Self-assured';
function responseStyle(s,id){
 const c=s.config.cast[id],p=s.people[id],t=c.temperament||{};
 if(steady(c))return 'steady';
 if(p.anger>=24||p.spaceRequested)return 'reserved';
 if(/Take a walk|Work through it alone/.test(t.coping)||t.confidence==='Still finding their footing'||c.dere==='Dandere')return 'careful';
 if(familiar(p))return c.dere==='Tsundere'||c.style==='Direct'?'blunt':'close';
 if(['Gentle','Formal'].includes(c.style))return 'careful';
 return 'reserved';
}
const rank=(s,id)=>{
 const x=s.incident,p=s.people[id],c=s.config.cast[id],voices=x.live?.voices||[];
 return (steady(c)?17:0)+(familiar(p)?11:0)+(p.dating?6:0)+(s.physical?.poses?.[id]?.near==='player'?8:0)-
   (p.spaceRequested?12:0)-(p.life?.energy<15?6:0)+seedOf(id+':'+s.time+':'+x.kind)%9-
   voices.slice(-3).filter(v=>v===id).length*27;
};
export function witnessesHere(s,here=present(s),except){
 return here.filter(id=>id!==s.incident.actor&&id!==except)
   .sort((a,b)=>rank(s,b)-rank(s,a));
}
function make(action,line,after){
 const parts=[];
 if(action)parts.push({kind:'action',text:action});
 if(line)parts.push({kind:'speech',text:line});
 if(after)parts.push({kind:'action',text:after});
 return {beats:parts,text:parts.map(p=>p.kind==='action'?p.text:'“'+p.text+'”').join(' ')};
}
const modern=s=>['modern','arcane'].includes(s.config.preset);
const urgent=x=>['knife','ambush','extortion','bandits','harassment','echo','hunter','accident','storm','beast','rift','ward','outage','elevator'].includes(x.kind)||x.pressure==='hard';
const defaultScene=x=>!x.adapted&&!x.kind.startsWith('own');
function delivery(s,id){
 const female=s.config.cast[id].gender==='Female';
 return female?['She','her','her']:['He','his','him'];
}
const choose=(s,id,list,variant=0)=>{
 const previous=s.log.filter(r=>r.text&&(r.who===id||r.incidentTag===s.incident.live?.tag&&!r.privatePart)).slice(-12);
 const unused=list.filter(r=>!previous.some(p=>p.text===r.text||p.beats?.some(b=>b.kind==='speech'&&r.beats.some(d=>d.text===b.text))));
 const options=unused.length?unused:list;
 return options[(seedOf([s.config.populationSeed,id,s.turn,s.incident.kind,s.incident.live?.round].join(':'))+variant)%options.length];
};
function openingRole(s,id){
 const x=s.incident,t=storyFor(x),c=s.config.cast[id];
 const first=!s.incidentLog?.some(p=>p.who===id);
 const [he,his]=delivery(s,id);
 if(x.firstLine)return make(x.firstMotion,x.firstLine);
 if(x.firstMotion)return make(x.firstMotion);
 if(!defaultScene(x))return make(he+' waits, watching for a response.');
 if(!first){
   const old=s.incidentLog.find(p=>p.who===id);
   if(old.kind===x.kind&&old.result==='paid')return make(he+' recognizes you and falters.','You gave me the money last time. I remember.');
   if(old.kind===x.kind&&old.result==='resolved')return make(he+' stops short at the sight of you.','You again. You remember what happened last time?');
   return make(he+' peers at you for a second.','Wait. I know you.',he+' shifts '+his+' weight uneasily.');
 }
 if(x.kind==='knife'){
   if(c.temperament?.coping==='Talk it out'||c.style==='Gentle')return make(t.motion,'Just a little cash. Please. I don’t want to hurt you.');
   if(x.pressure==='hard')return make(he+' cuts a glance behind '+(he==='He'?'him':'her')+'.','Hands where I can see them. Money. Now.');
 }
 const alt=seedOf(c.name+':'+s.time+':'+x.kind)%2;
 return make(t.motion,alt?t.again:t.words);
}
function inspecting(s,id,he){
 const beat=inspectionBeat(s.incident,id===s.incident.actor);
 if(!beat)return;
 const [motion,line]=beat;
 const repeated=s.log.slice(-12).some(r=>r.incidentTag===s.incident.live?.tag&&!r.privatePart&&r.beats?.some(b=>b.text===line));
 if(!repeated)return make(he+' '+motion,line);
}
function witness(s,id,why,input='',variant=0,helpRequest){
 const x=s.incident,t=storyFor(x),style=responseStyle(s,id),[he,his,him]=delivery(s,id);
 const intense=urgent(x),close=familiar(s.people[id]);
 if(why==='start'){
   if(!x.role)return make(intense?he+' looks around for a way to help.':he+' takes a closer look.',t.aid);
   if(!intense)return make(he+' glances from you to the newcomer.',t.aid);
   if(style==='steady')return choose(s,id,[
     make(he+' moves to one side, leaving the way out clear.',t.aid),
     make(he+' steps between you and the newcomer.','Back up a little. We can hear you.'),
     make(he+' eases back, palms open, and looks you in the eye.','Stay where I can see you.')]);
   if(style==='blunt')return choose(s,id,[
     make(he+' edges closer to you.','Don’t try to be a hero. I mean it.'),
     make(he+' holds a palm out between you and the newcomer.','Hang on. Give us a second.'),
     make(he+' tugs once at your sleeve and glances toward the way out.','Stay close.')]);
   if(style==='close')return make(he+' steps beside you, keeping '+his+' hands visible.',s.people[id].dating?'Hey. Look at me for a second. Stay with me.':'I’m right here. Take it slow.');
   if(style==='careful')return choose(s,id,[
     make(he+' freezes, then catches your eye and gives a tiny shake of '+his+' head.'),
     make(he+' opens '+his+' mouth to speak. For a moment nothing comes out.','Can we just go?'),
     make(he+' takes two short steps backward, looking from you to the way out.')]);
   return make(he+' takes a step back, looking for somewhere to go.',x.pressure==='hard'?'Easy.':null);
 }
 const spoken=input.replace(/\*[^*]*\*/g,' ');
 const waiting=waitingForSignal(x,id);
 const help=helpRequest||aidIntent(spoken,waiting);
 const placed=seenMove(s,'aid',id)||hasMove(x,'aid');
 if(help||why==='aid'||waiting&&why==='cue'){
   if(placed)return choose(s,id,[
       make(null,placed===id?'I already made the call. I don’t know how long they’ll take.':'Someone called for help. I don’t know when they’ll get here.'),
       make(he+' checks the time.','We’re waiting for them. Stay close.')],variant);
   if(help==='status')return make(null,'I haven’t called anyone yet.');
   if(help==='advice')return choose(s,id,[
       make(he+' looks to you for an answer.',intense?'Yes. Do you want me to do it?':'We have time. Want to try talking first?'),
       make(he+' keeps '+his+' voice low.',style==='careful'?'Can we get clear first? I don’t want to draw attention.':'I think we should. Say the word.')],variant);
   if(help==='hold'||waiting&&help!=='ask'&&why!=='aid')return choose(s,id,[
       make(he+' gives you a small nod.',style==='blunt'?'Fine. I’ll wait for your signal.':'Okay. Tell me when.'),
       make(he+' stays close, eyes on you.','I’ll wait. Just say when.'),
       make(he+' lets '+his+' hand fall back to '+his+' side.','Your call. Give me a sign.')],variant);
   if(help==='mention')return make(he+' looks up at you.','Do you want me to do anything?');
   if(help==='ask')why='aid';
 }
 if(why==='signal'&&(checksOnPerson(spoken)||asksForAdvice(spoken)))why='reply';
 if(why==='cue'&&intense&&x.actor&&modern(s)&&!placed&&
    !seenMove(s,'yield')&&['close','steady','blunt'].includes(style))return witness(s,id,'aid');
 if(why==='aid'||why==='signal'){
   if(style==='reserved'&&!close)return make(he+' hesitates and edges toward the nearest way out.','I can get someone, but I’m staying back.');
   if(why==='aid'&&modern(s))return make(he+' takes out a phone and dials.','I’m calling now. Stay there.');
   if(why==='aid')return make(he+' turns and calls for help.',x.kind==='accident'?'Is there a healer here?':'Over here! We need a hand!');
   return make(he+' catches the signal and nods once.',style==='careful'?null:'Got it. I’m watching.');
 }
 if(why==='disarm'||why==='intercept')return make(he+' keeps a careful distance.',close?'Are you hurt?':null);
 if(why==='shield')return choose(s,id,[
   make(he+' steps back into the space you made.',close?'What about you?':null),
   make(he+' stays just behind you, watching over your shoulder.',style==='blunt'?'I can still help from here.':null),
   make(he+' moves with you.',close?'I’m right here.':null)]);
 if(why==='assist')return make(he+' checks the space around you.',!x.role?t.aid:style==='blunt'?'Don’t leave me out of this.':'I can see a way through.');
 if(why==='miss')return make(he+' flinches and looks your way.',!close?null:style==='blunt'?'Hey! You all right?':'Can you hear me?');
 if(why==='ease')return make(he+' lets out a slow breath.',close?'Are you all right?':null);
 if(why==='pause')return make(he+' holds still, waiting for an answer.');
 if(['watch','reply','listen','read','improvise','hands','space','wait'].includes(why)){
   if(/\b(?:don['’]?t let go|stay with me|hold (?:on to |onto )?my hand|keep close|stick with me)\b/i.test(spoken)){
     if(!close||style==='reserved')return make(he+' stays within earshot.','I can hear you from here.');
     return choose(s,id,[
        make(he+' moves a little closer.',style==='blunt'?'I’m still here. Keep your eyes up.':'I’m right here.'),
        make(he+' nods, eyes on yours.','I’m not going anywhere.'),
        make(he+' matches your pace.','Together, okay?')],variant);
   }
   if(checksOnPerson(spoken)){
     const recently=s.log.slice(-14).some(r=>r.who===id&&r.incidentTag===x.live?.tag&&/I’m (?:all right|okay|fine)|Nothing hurts/.test(r.text));
     if(variant||recently)return choose(s,id,[
        make(he+' nods once.',close?'I’m okay. Just stay where I can see you.':'I’m all right, thanks.'),
        make(he+' lets out a breath.',style==='blunt'?'I’m fine. Ask me again when this is over.':'Nothing hurts. I just need a second.'),
        make(he+' looks down, then back up.','I’m okay. Are you?')],variant);
     if(style==='steady')return make(he+' checks both arms and nods.','I’m fine. Let me see your hands. Are you hurt?');
     if(style==='blunt')return make(he+' gives you a very quick once-over.','I’m fine. Why are you checking on me? You’re the one standing closest.');
     return make(he+' checks '+his+' hands.',close?'I’m okay. Shaking a little. What about you?':'I think so. Nothing hurts.');
   }
   if(/\b(?:scared|afraid|frightened)\b/i.test(spoken))return make(he+' nods without looking away.',style==='blunt'?'Of course I am. Aren’t you?':'Yes. A little. Can we stay together?');
   if(/\b(?:see (?:a |the |any )?(?:exit|way out)|which way|where (?:can|should|do) we (?:go|run|hide)|where.s (?:the |an )?exit)\b/i.test(spoken))
     return make(he+' looks back the way you came.',x.kind==='elevator'?'We’re stuck until someone opens these doors.':seenMove(s,'gap')?'Now. While they’re looking away.':'Back the way we came, if we can get through.');
   if(asksForAdvice(spoken)){
      if(!x.role){
         const beat=inspecting(s,id,he);
         if(beat&&!variant)return beat;
      }
      if(seenMove(s,'yield'))return make(he+' looks toward the way out.','Let them leave. We can talk once we’re clear.');
      if(seenMove(s,'aid',id)||hasMove(x,'aid'))return make(he+' checks the time.','Help’s on the way. Stay with me until they get here.');
      if(x.kind==='knife'&&!x.adapted)return make(he+' keeps '+his+' voice low.',style==='blunt'?'Keep talking. I’ll watch for a way out.':'Can we get some space first? I’ll move with you.');
      return make(he+' looks back at you.',t.aid);
   }
   if(senseQuestion(spoken)==='hear'&&x.kind==='elevator'&&!x.adapted)return choose(s,id,[
      make(he+' tilts '+his+' head toward the speaker.','I can hear static. I can’t make out any words yet.'),
      make(he+' listens through the next burst of noise.','Just a crackle when that light comes on.'),
      make(null,'It sounds like someone’s trying to speak. I can’t catch the words.')],variant);
   if(/\b((?:did|can) you (?:see|hear)|notice|what happened|what do you think|your take|what should|what do we)\b/i.test(input))return make(null,t.detail);
   if(/\b(?:stay back|keep back|get (?:out|back|behind)|be careful|stay here|behind me)\b/i.test(input))return make(he+' takes a step back.',style==='blunt'?'Fine. Don’t do anything stupid.':close?'Only if you’re coming with me.':'Okay.');
   if(why==='read'){
      const contribution=inspecting(s,id,he);
      if(contribution)return contribution;
   }
   if(!x.role)return choose(s,id,[make(null,t.aid),make(he+' looks around.',t.detail),make(he+' studies the scene for a moment.','I can take one side if you check the other.')]);
 }
 return choose(s,id,[
   make(he+' glances over '+his+' shoulder.',t.aid),
   make(he+' steps closer to you.',close?'You’re not doing this alone.':'What do you need me to do?'),
   make(he+' slows '+his+' breathing and keeps an eye on the way out.'),
   make(he+' points out a clear space beside '+him+'.',style==='blunt'?'Here. Move.':'There’s room here.'),
   make(null,t.detail),
   make(he+' starts to speak, then gestures for you to keep going.',close?'I’ve got this side.':null),
   make(he+' takes a careful step around the others.',style==='careful'?'Can we move over a little?':'There’s more room over here.'),
   make(he+' looks from one face to the next.',style==='steady'?'One at a time. I’m listening.':null)
 ]);
}

// A direct question belongs to the listener, even when accompanied by
// movement. A price cue must not turn a headcount into a demand for cash.
export function senseQuestion(words){
 const q=/\b(?:(?:(?:can|could|did|do|are) you|you can) (?:still |also |actually |really )?(hear(?:ing)?|see(?:ing)?|notice|spot|make out|smell|feel)|what (?:was|is) that (sound|noise))\b/i.exec(words);
 if(q)return (q[2]||/^hear/i.test(q[1]))?'hear':'notice';
}
export const checksOnPerson=words=>/\b(?:are you (?:all right|alright|okay|ok|hurt|injured|safe)|you (?:all right|okay|ok)|did (?:they|he|she) hurt you|are you in pain)\b/i.test(words);
export const asksForAdvice=words=>/\b(?:what (?:do|should|can) (?:we|i) do|what now|what's (?:our|the) (?:plan|next move)|any ideas|what do you suggest)\b/i.test(words);
export const asksPrice=words=>/\bhow (?:much(?=\s*(?:[?.!,]|$)| (?:money|cash|gold|more money|more cash|do you (?:actually |really )?(?:want|need)|would (?:it|you)|to (?:go|leave|get|let)|will (?:it|you|get)|are you (?:asking|short)|is (?:it|that|enough))\b)|many (?:yen|coins?|dollars?|euros?|credits?|gold|pounds?|bucks?)\b)/i.test(words);

// Keep an amount the opponent actually said ahead of an estimated fare.
// Read only the live speaker’s delivered words. A changed reply replaces
// its old number and a player's counter-offer never becomes the demand.
const denominations={JPY:'yen',USD:'dollars?|bucks?',GBP:'pounds?',EUR:'euros?',CAD:'dollars?',AUD:'dollars?',INR:'rupees?',gold:'gold|coins?',credits:'credits?'};
function localQuote(cfg,line){
 if(!line||/[?]|\b(?:not|never|instead of|if|unless|would|could|no more than|don.t|can.t)\b/i.test(line))return;
 const {code,sign,factor}=moneyInfo(cfg);
 const number='(\\d{1,3}(?:,\\d{3})+|\\d+)';
 const prefix=sign&&sign.trim().replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 const marked=prefix?new RegExp('(?:^|[^\\p{L}\\p{N}])'+prefix+'\\s*'+number+'(?![.,]\\d|\\w)','iu').exec(line):null;
 const named=new RegExp('(?:^|[^\\p{L}\\p{N}.,])'+number+'\\s*(?:'+(denominations[code]||code)+'|'+code+')\\b','iu').exec(line);
 const n=Number((marked||named)?.[1]?.replaceAll(',',''));
 if(Number.isSafeInteger(n)&&n>0&&n<=9000000*factor)return formatMoney(cfg,n/factor);
}
function statedPrice(s,x){
 if(!x.actor||!x.live)return;
 for(let i=s.log.length-1;i>=0;i--){
    const r=s.log[i];if(r.time<x.at)break;
    if(r.who!==x.actor||r.incidentTag!==x.live.tag||r.delivery||r.privatePart)continue;
    for(const part of (r.beats||[]).slice().reverse()){
       const price=part.kind==='speech'&&localQuote(s.config,part.text);
       if(price)return price;
    }
 }
}
export function cashNeed(s,x){
 const prior=statedPrice(s,x)||localQuote(s.config,x.agenda);
 if(prior)return prior;
 const units=/fare|ticket|bus|train/i.test(x.agenda)?1:/rent|hospital|evict/i.test(x.agenda)?10:3;
 return formatMoney(s.config,units);
}
function respondRole(s,id,input,why,variant=0){
 const x=s.incident,t=storyFor(x),[he,his]=delivery(s,id);
 const speech=input.replace(/\*[^*]*\*/g,' ').trim().toLowerCase().replaceAll('’',"'");
 const act=input.toLowerCase().replaceAll('’',"'");
 const knife=x.kind==='knife'&&defaultScene(x);
 const look=he+' searches your face.';
 if(why==='start')return openingRole(s,id);
 if(why==='end')return make(null,t.last);
 if(why==='paid')return make(he+' closes '+his+' fingers over the money.','That’s enough. Go.');
 if(why==='miss')return choose(s,id,[make(he+' tenses.','No. Stay where you are.'),make(null,'I saw that.'),make(he+' pulls back sharply.','Don’t.')],variant);
 if(why==='disarm')return make(he+' stares at '+his+' empty hand.','Okay. Okay. I’m done.');
 if(why==='intercept')return make(he+' stops struggling.','Wait. Just let me explain.');
 const yielded=!!seenMove(s,'yield');
 if(why==='surrender'||yielded&&!speech.includes('?'))return choose(s,id,[
   make(he+' keeps both hands in plain view.','I’ve stopped. Can I go?'),
   make(he+' waits without moving.','What happens now?'),
   make(he+' exhales unsteadily.','I’m sorry. I really am.')]);
 if(why==='read'&&!speech.includes('?')&&!yielded){
    const detail=inspecting(s,id,he);
    if(detail)return detail;
 }
 if(why==='call')return make(he+' looks toward the sound.','Who else is coming?');
 if(why==='overheard'||why==='cue'&&seenMove(s,'aid',id))return make(he+' turns sharply toward the voice.',knife?'Wait! Don’t call anyone. Please.':'Hold on a second.');
 if(why==='shield')return make(he+' takes a half step back.',knife?'I didn’t ask them. I asked you.':'Stay where I can see you.');
 if(why==='decoy')return make(he+' looks away for just a second.','What was that?');
 if(why==='space')return make(he+' matches the distance, keeping an eye on you.','That’s far enough.');
 if(why==='hands'&&!speech.includes('?'))return make(he+' checks both your hands.',knife?'Good. Keep them there. Where’s the money?':'All right. I can see you.');
 if(why==='wait')return make(he+' breaks the silence.',hasMove(x,'listen')?'Did you hear what I said?':t.again);
 if(/\b(?:your name|who are you|what do i call you)\b/.test(speech))return make(he+' looks away.','I’m not giving you my name.');
 if(knife){
   if((asksPrice(speech)||/\b(?:what do you (?:want|need)|what (?:is it|exactly) (?:that )?you (?:want|need))\b/.test(speech))&&!/\b(?:why|what (?:do|did) you need (?:it|that) for)\b/.test(speech)){
     const amount=cashNeed(s,x);
     if(variant&&!yielded)return choose(s,id,[
       make(null,amount+'. Just that much.'),
       make(he+' looks away.','I’m short '+amount+'. That’s it.'),
       make(he+' clears '+his+' throat.',amount+'. You can keep the rest.')],variant);
     return make(he+' swallows.',yielded?'I thought '+amount+' would be enough. It doesn’t matter now.':
        hasMove(x,'hands')?'Just '+amount+'. That’s enough for tonight.':amount+'. I don’t need the wallet. Just the money.');
   }
   if(/\b(?:why|what made you|what were you thinking|what happened|what's wrong|what for|what is it for|what do you need (?:it|that) for)\b/.test(speech)){
     const goal=x.agenda.toLowerCase();
     const need=/rent|evict/.test(goal)?'I’m short on rent. It’s due tonight.':/medicine|hospital/.test(goal)?'I’ve got a bill I can’t cover.':/fare|train|ticket|bus/.test(goal)?'I need a ticket out of here.':/food|hungry/.test(goal)?'I haven’t had a meal since yesterday.':'I’m in trouble. I didn’t know what else to do.';
     return make(he+' glances down.',need);
   }
   if(/\b(?:no (?:cash|money)|(?:don't|do not) (?:carry|have)|broke|empty|only (?:a |my )?card)\b/.test(speech)||/\b(?:turn|show|pull)\b.*\bpockets?\b/.test(act))
      return make(he+' stares at your pockets.','Nothing? You really don’t have anything on you?');
   if(/\b(?:put|drop|lower|set)\b.*\b(?:knife|it|that|weapon|blade)\b/.test(speech)||why==='ease'){
     if(yielded)return make(null,'I already put it down.');
     return make('The point dips a little lower.','If I put it away, you won’t come after me?');
   }
   if(/\b(?:give|hand|offer|lend|can pay|take (?:it|this)|here you go)\b/.test(speech)||/\b(?:wallet|purse|cash|money)\b/.test(act))return make(he+' watches your hands.','Slowly. I only need the cash.');
   if(/\b(?:hurt|afraid|scared|nervous|shaking)\b/.test(speech))return make(he+' tries to steady '+his+' hand.','I don’t want anyone hurt. I just want to go.');
 }
 if(t.question.toLowerCase()===speech||/\b(?:who|how|why|what|where|when|whose|which)\b/.test(speech))return make(look,t.reply);
 if(why==='ease')return make(he+' hesitates.','Are you serious?');
 if(why==='push')return make(he+' stiffens.','Don’t threaten me.');
 if(why==='offer')return make(look,'What do you want in return?');
 if(why==='cue')return make(he+' shifts '+his+' attention to the other voice.');
 return choose(s,id,[
   make(look,t.reply),make(he+' starts to speak, then stops.'),make(null,t.again),
   make(he+' glances back over '+his+' shoulder.','I don’t have much time.'),
   make(he+' studies you for a moment.','What are you suggesting?')
 ],variant);
}
export const builtInPart=(s,id,input,why,variant=0,helpRequest)=>id===s.incident.actor?
 respondRole(s,id,input,why,variant):witness(s,id,why,input,variant,helpRequest);

// These are ordinary character rows (including outfit, source and beats).
// A local movement never queues a model or changes the addressee.
export function stagePart(s,id,why,here=present(s),input=''){
 if(!id||!here.includes(id))return;
 const {text,beats}=builtInPart(s,id,input,why);
 const incidentTag=liveScene(s).tag;
 const row=add(s,id,text,{literal:true,beats,incidentTag});
 const r={id,place:s.place,room:areaKey(s),witnesses:here,incidentTag,row};
 physicalReply(s,r,here,beats);
 for(const listener of here)exchangeMemory(s,listener,heardPerformance(s,listener,r,row),r);
 played(s,id);
 return row;
}
export function openCast(s,modelFirst=false){
 const x=s.incident,here=present(s),bystander=witnessesHere(s,here)[0];
 liveScene(s);
 // A manual AI opening replaces the first speaker, never a hidden extra job.
 if(x.actor&&!modelFirst)stagePart(s,x.actor,'start',here);
 if(bystander&&(!modelFirst||x.actor))stagePart(s,bystander,'start',here);
}
export function onlooker(s,why,to,hearers,preferred){
 const x=s.incident;
 if(hearers.length<2)return;
 if(preferred===to)return;
 const id=preferred&&hearers.includes(preferred)&&preferred!==x.actor?preferred:witnessesHere(s,hearers,to)[0];
 if(!id||x.live?.voices.at(-1)===id&&why==='watch')return;
 if(!['miss','shield','call','aid','signal','push','assist','ease','end','disarm','intercept'].includes(why))return;
 const reaction=why==='call'?'aid':why==='end'?'ease':why==='ease'?'pause':why;
 const row=stagePart(s,id,reaction,hearers);
 if(row&&(reaction==='aid'||reaction==='signal'||reaction==='assist'))x.live.helper=id;
 return row?id:undefined;
}

// Only enacted, public behavior offers a new opening. A threat or a quote
// about a hypothetical future cannot surrender a character or spend money.
// Recompute from the delivered beats to make retries and re-takes reversible.
export function seenMove(s,kind,observer='player'){
 const x=s.incident,token=x?.live?.tag;
 if(!token)return;
 const here=kind==='guard'?present(s):null;
 const withdrawn=new Set();
 if(kind==='yield'&&(hasMove(x,'disarmed')||hasMove(x,'stopped')))return x.actor;
 for(let i=s.log.length-1;i>=0;i--){
   const row=s.log[i];
   if(row.time<x.at)break;
   if(row.incidentTag!==token||row.delivery||!row.beats?.length)continue;
   if(row.privatePart&&!(kind==='aid'&&(observer==='player'||row.who===observer)))continue;
   if(kind==='aid'&&withdrawn.has(row.who))continue;
   for(const b of row.beats.slice().reverse()){
     if(kind==='aid'&&failedCall(b.text)){withdrawn.add(row.who);break;}
     if(b.kind!=='action'||/\b(if|unless|never|not|almost|pretend\w*|consider\w*|think\w*|about to|tries to|refuses? to|might|won.t|without)\b/i.test(b.text))continue;
     const a=b.text.toLowerCase();
     if(kind==='yield'&&x.actor&&row.who===x.actor){
       if(/\b(?:raise[sd]?|lift[sd]?|grab[sd]?|draw[sn]?|pick[sd]? up)\b.{0,30}\b(knife|weapon|blade|sword)\b/.test(a))return;
       if(/\b(?:stands? down|surrenders?|backs? down)\b/.test(a)||
          /\b(?:drops?|dropped|release[sd]?|pockets?|sheathe[sd]?) (?:the |his |her |their |a )?(?:small |long |silver |sharp |shaking |bloodied |folding )?(knife|weapon|blade|sword)\b/.test(a)||
          /\b(?:puts?|sets?|place[sd]?|toss(?:es)?|lays?|leaves?|throws?|slides?) (?:aside |down |away )?(?:the |his |her |their |a )?(?:small |long |silver |sharp |folding )?(knife|weapon|blade|sword)\b/.test(a)&&
          /\b(?:floor|ground|aside|away|down|out of reach|table|pocket|pavement)\b/.test(a))return row.who;
     }
     if(kind==='aid'&&row.who!==x.actor&&performedAid(a))return row.who;
     if(kind==='gap'&&row.who===x.actor){
       if(s.time-row.time>1||/\b(?:looks? back at you|turns? back|faces? you|blocks?|closes? the gap)\b/.test(a))return;
       if(/\b(?:turns? (?:his |her |their )?back (?:to|on)|turns? away|looks? away|steps? (?:off to one side|aside)|takes? (?:their|her|his) eyes off|glances? away)\b/.test(a))return row.who;
     }
     if(here&&row.who!==x.actor&&here.includes(row.who)&&!withdrawn.has(row.who)){
       if(/\b(?:steps? (?:aside|away|back)|turns? away|retreats?|moves? (?:away|aside)|lets? go)\b/.test(a))withdrawn.add(row.who);
       else if(/\b(?:(?:steps?|stands?|moves?|slides?|plants? (?:himself|herself|themselves)) (?:between you and|in front of you)|shields? you|blocks? (?:the|his|her|their) (?:path|advance))\b/.test(a))return row.who;
     }
   }
 }
}
export function validLive(x,actor){
 const v=x.live;
 if(x.firstLine!=null&&(typeof x.firstLine!=='string'||x.firstLine.length>320))return false;
 if(x.firstMotion!=null&&(typeof x.firstMotion!=='string'||x.firstMotion.length>240))return false;
 if(x.adapted!=null&&typeof x.adapted!=='boolean')return false;
 if(v==null)return true;
 const count=a=>Number.isInteger(a)&&a>=0&&a<=10000;
 return typeof v.tag==='string'&&/^[a-zA-Z]+\.\d+\.\d+$/.test(v.tag)&&count(v.round)&&
   Array.isArray(v.used)&&v.used.length<=64&&v.used.every(k=>typeof k==='string'&&/^[a-zA-Z]{1,28}$/.test(k))&&
   Array.isArray(v.voices)&&v.voices.length<=10&&v.voices.every(actor)&&
   (v.holdCall==null||Array.isArray(v.holdCall)&&v.holdCall.every(actor)&&new Set(v.holdCall).size===v.holdCall.length)&&
   (v.helper==null||actor(v.helper))&&(v.cover==null||actor(v.cover))&&
   (v.last==null||typeof v.last==='string'&&v.last.length<=32);
}
