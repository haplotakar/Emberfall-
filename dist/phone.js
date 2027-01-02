import {waitToRead,missedCall,readWhenFree,delayedContext,availableCallbacks} from './handset.js';
import {openingNames} from './mentioned-cast.js';
import {playerLine} from './memory-names.js';
import {exchangeMinutes} from './pastimes.js';
import {hasNumber,exchangeNumber,labelFor} from './connections.js';
import {contactMade} from './initiative.js';
import {seeMessage} from './knowledge.js';
import {heardReply} from './inner-life.js';
import {followThrough} from './commitments.js';
import {playerHome,roleKey} from './map.js';
// An in-world conversation has one remote participant. Physical visits,
// bystanders and the in-person conversation target remain independent.
import {homeReference,homeOf} from './residences.js';
import {hasPhone,connected,canUsePhone} from './handset.js';
export {hasPhone,connected,canUsePhone};
import {cast,activity,add,memory,adjust,spots,advance,present} from './world.js';
import {bankFor,heardWords} from './recall.js';
import {speakerMemory} from './memory.js';
import {characterLine} from './offline.js';
import {areaKey} from './rooms.js';
import {visitAsk} from './visit-language.js';
import {thirdPartyAsk,spokenInvitation} from './visit-calls.js';
import {addressFor} from './addressing.js';
import {proposeFromOpening} from './plans.js';
import {eligible} from './romance.js';
import {socialCues,offeredName} from './social-cues.js';
import {romanticReply} from './scenes.js';

export const phoneContact=(cfg,id)=>hasPhone(cfg)&&typeof id==='string'&&Object.hasOwn(cfg.cast,id);
export const phoneOpening=(cfg,sc)=>['text','call'].includes(sc.contactMode)&&phoneContact(cfg,sc.contactId)&&sc.kind!=='letter';
export const thread=(s,id)=>(s.phone?.book||[]).filter(row=>row.id===id);
export const messageLimit=520;
const start=s=>s.phone??={serial:0,book:[]};
const strip=t=>t.trim().replace(/^[“"]([\s\S]*)[”"]$/,'$1').trim();
const asSpeech=text=>'“'+strip(text)+'”';

function record(s,id,who,text,tag){
 const phone=start(s),row={key:++phone.serial,id,time:s.time,who,text,tag};
 phone.book.push(row);
 if(who===id&&tag==='text')row.unread=true;
 if(phone.book.length>messageLimit)phone.book.shift();
 return row.key;
}
export function markPhone(s,row,id,channel){
 row.channel=channel;row.peer=id;row.literal=true;
 if(channel==='call')refreshText(s,row);
 if(channel==='text'&&row.text){
   row.phoneKey=record(s,id,row.who,row.text,'text');
   refreshText(s,row);
 }
 return row;
}
export function refreshText(s,row){
 // Keep a received invitation tied to the address at send time. Opening the
 // map is always optional and never moves the caller or creates a companion.
 delete row.visitPlace;
 if(row.peer&&row.who===row.peer&&row.text&&/\b(come over|drop by|stop by|swing by|visit me|come (?:to|by)|meet me|meet (?:at|in)|join me|see you at|come round|want to (?:come|visit)|at (?:my place|mine))\b/i.test(row.text)&&
    !/\b(?:can['’]?t|don['’]?t|cannot|do not|not|never|won['’]?t|didn['’]?t|wish|yesterday|last night|remember when)\b/i.test(row.text)){
   const ref=homeReference(s.config,row.text,row.peer,'npc');
   if(ref?.key&&homeOf(s.config,row.peer)===ref.key&&ref.key!==playerHome(s.config))row.visitPlace=ref.key;
 }
 if(!row.phoneKey)return;
 const entry=s.phone?.book.find(e=>e.id===row.peer&&e.who===row.who&&e.key===row.phoneKey);
 if(entry){entry.text=row.text;entry.source=row.source;entry.time=row.time;
   if(row.visitPlace)entry.visitPlace=row.visitPlace;else delete entry.visitPlace;
   if(row.relationshipChange)entry.relationshipChange=row.relationshipChange;else delete entry.relationshipChange;
   if(row.planChange)entry.planChange=row.planChange;else delete entry.planChange;}
}
const event=(s,text)=>add(s,'event',text,{literal:true});
function firstLine(s,id,line,channel){
 const text=channel==='call'?asSpeech(line):line.trim();
 const row=markPhone(s,add(s,id,text),id,channel);
 s.people[id].met=true;
 contactMade(s,id);proposeFromOpening(s,id,row);refreshText(s,row);
 heardReply(s,{id,quiet:true},row);
 const first=memory(s,id,speakerMemory(cast[id].name,row),'private',null);
 first.speaker=id;first.partner=id;
 openingNames(s,row,[id]);
}
function callStatus(s,id,text){
 record(s,id,'event',text,'call');
 event(s,labelFor(s,id)+' · '+text);
}
// The opener is chosen locally. A paid service is never called by starting a scene.
export function openingIdea(cfg,sc,n=0){
 const c=cfg.cast[sc.contactId];
 if(!c)return '';
 const l=cfg.locations||{},spot=l[roleKey(cfg,'landmark')]||l[roleKey(cfg,'park')]||l[roleKey(cfg,'tavern')]||'our usual spot';
 const friend=['friend','partner','ally','family'].includes(c.relation);
 const familiar=c.relation==='stranger'?'It’s '+c.name+'. ':'';
 const first=cfg.preset==='arcane'&&cfg.magic?
  'The clock at '+spot+' just struck thirteen. Did you hear it too?':
  sc.kind==='rain'?'I have your umbrella. Where should I bring it?':
  sc.kind==='festival'?'I found two tickets for the festival. Are you free tonight?':
  sc.kind==='reunion'?'I wasn’t sure this number still worked. Do you remember the last time we spoke?':
  sc.kind==='date'&&c.relation!=='family'&&sc.romance!=='off'?'I’ve been trying to find the courage to ask you something. Do you have a minute?':
  sc.tone==='mysterious'||sc.kind==='mystery'?'Someone left an envelope for you at '+spot+'. The handwriting looks like mine.':
  sc.tone==='adventure'?'I found a lead near '+spot+'. Can I talk you through it?':
  sc.tone==='dramatic'?'I’m safe. I need you to hear what happened from me first.':
  sc.tone==='wistful'?'I found a photo I thought I’d lost. Do you have a moment?':
  c.relation==='family'?'Have you eaten yet? I made too much again.':
  c.relation==='rival'?'I got there first. Want a hint, or are you still determined to beat me?':
  c.dere==='Tsundere'?'I had a spare minute. Have you had breakfast yet?':
  c.dere==='Dandere'?'I’ve started this three times. Is it okay if we talk?':
  c.style==='Formal'?'Would you have a moment to discuss something in confidence?':
  friend?'I’m passing '+spot+'. It made me think of you. Want to catch up?':
  'Could I ask a favor? You’re the first person I thought of.';
 const choices=[first,'I just found something of yours. How did it end up here?',
   'I’m near '+spot+'. Do you have time to meet later?',
   sc.contactMode==='call'?'I only have a minute before my train comes. Can you hear me?':'Are you up? Something funny happened and I had to tell someone.'];
 return (familiar+choices[n%choices.length]).slice(0,650);
}
export function startByPhone(s){
 const sc=s.scene;if(!phoneOpening(s.config,sc))return false;
 const id=sc.contactId,mode=sc.contactMode;
 exchangeNumber(s,id,'opening');
 const line=sc.contactLine?.trim().slice(0,900)||openingIdea(s.config,sc);
 const phone=start(s);
 if(mode==='text'){
   firstLine(s,id,line,'text');
 }else{
   phone.active={mode:'ring',id,since:s.time,line};
 }
 return true;
}
export const unreadCount=(s,id)=>(s.phone?.book||[]).filter(row=>(!id||row.id===id)&&row.unread).length;
export const messageByKey=(s,key)=>s.phone?.book.find(row=>row.key===key&&row.tag==='text');
export function readThread(s,id){
 if(!hasNumber(s,id))return false;
 let changed=false;
 for(const row of thread(s,id))if(row.unread){delete row.unread;changed=true;}
 return changed;
}
export function validText(cfg,sms){
 return !!sms&&phoneContact(cfg,sms.id)&&typeof sms.text==='string'&&sms.text.trim().length>0&&sms.text.length<=1800;
}
export function canShow(s,key,id){
 const row=messageByKey(s,key);
 return !!row&&canUsePhone(s)&&present(s).includes(id)&&id!==row.id&&!row.shown?.includes(id);
}
export function showText(s,key,id,requests,answer,dialoguePrompt){
 if(!canShow(s,key,id))return false;
 const row=messageByKey(s,key),mine=row.who==='you',other=cast[row.id].name;
 const from=mine?s.name:other,to=mine?other:s.name;
 row.shown||=[];row.shown.push(id);seeMessage(s,id,row);
 s.turn++;
 event(s,'You show '+cast[id].name+' one text '+(mine?'to ':'from ')+other+'.');
 const input='A single message from '+from+' to '+to+': “'+row.text+'”';
 const important=/danger|help|afraid|scared|hurry|urgent|warning|please come|trouble/i.test(row.text);
 const line=important?'“That sounds serious. Are you okay? Do you want me to come with you?”':
   /meet|tomorrow|tonight|together|join me/i.test(row.text)?'“Are you thinking of going? I can help if you want.”':
   mine?'“I see what you wrote. What were you hoping they’d say?”':
   '“That’s what '+other+' sent you? What do you make of it?”';
 answer(s,id,input,line,requests,{quiet:true,shown:true});
 requests[0].row.shownKey=key;
 requests[0].prompt=dialoguePrompt(s,requests[0]);
 advance(s,1);
 return true;
}
export function acceptIncoming(s,id,promise){
 if(!canUsePhone(s)||!hasNumber(s,id))return false;
 start(s).active={mode:'call',id,since:s.time};
 event(s,'You answer '+cast[id].name+'’s call.');
 followThrough(s,id,'call','npc',promise);
 return true;
}
export function dial(s,id,viaModel=false){
 if(!canUsePhone(s)||!hasNumber(s,id))return false;
 if(missedCall(s,id)){
    callStatus(s,id,'No answer');followThrough(s,id,'call','player');return true;
 }
 if(s.phone?.callbacks)delete s.phone.callbacks[id];
 start(s).active={mode:'call',id,since:s.time};
 contactMade(s,id);followThrough(s,id,'call','player');
 const c=cast[id],p=s.people[id],task=activity(id,s.time,s)[2];
 if(viaModel){
   event(s,'Connected with '+labelFor(s,id)+' · Speak when you’re ready.');
   p.met=true;return true;
 }
 event(s,'Calling '+labelFor(s,id)+'…');
 const latest=thread(s,id).at(-1);
 const justSpoke=latest?.tag==='call'&&s.time-latest.time<20;
 const vocative=addressFor(s,id,'player');
 const name=vocative.special?vocative.direct:p.knownName;
 const hello=justSpoke?(c.style==='Formal'?'I’m still here. Go ahead.':c.style==='Wry'?'That was quick. What did we miss?':'Hey, did we get cut off?'):
    /sleep|rest/i.test(task)?'Mm… hello? Is everything okay?':
    c.style==='Formal'?'This is '+c.name+' speaking. How can I help?':
    c.dere==='Tsundere'?'Yeah, I’ve got a minute.':c.dere==='Dandere'?'Hi… Is the sound okay?':c.style==='Direct'?'I’m here. Go ahead.':
    name?'Hey, '+name+'. What’s up?':'Hello? This is '+c.name+'.';
 firstLine(s,id,hello,'call');return true;
}
export function answerCall(s){
 const ring=connected(s);
 if(ring?.mode!=='ring')return false;
 const {id,line}=ring;
 s.phone.active={mode:'call',id,since:s.time};
 event(s,'You answer '+cast[id].name+'’s call.');
 followThrough(s,id,'call','npc');
 firstLine(s,id,line,'call');return true;
}
export function endCall(s,decline=false){
 const active=connected(s);
 if(!active||active.mode!==(decline?'ring':'call'))return false;
 const {id,since}=active;
 const length=s.time-since;
 const text=decline?'Declined call':'Call ended · '+(length?length+' min':'Under a minute');
 callStatus(s,id,text);
 memory(s,id,decline?'I tried calling. They didn’t pick up.':'We finished a phone call.','private',null);
 delete s.phone.active;
 return true;
}
export function phoneLine(text,channel){
 // Keep the content of a message separate from an AI's stage directions.
 const plain=strip(text.replace(/\*[^*]*\*/g,'').replace(/^(?:text(?: message)?|sms|phone call|on the phone)\s*:\s*/i,''));
 if(!plain)throw Error('No spoken words or message returned.');
 return channel==='call'?asSpeech(plain):plain;
}
// This lookup is scoped to the listener's own memories, never the player's
// phone. A viewer can refer to a text later even after the original entry rolls off.
export function phoneRecall(s,id,words){
 const a=words.toLowerCase().replaceAll('’',"'");
 if(!hasPhone(s.config)||!/\b(remember|remind|recall|what|which|read back|repeat)\b/.test(a))return '';
 const shown=/\b(?:showed|shown|show you|let you read)\b/.test(a);
 const call=/\b(?:on (?:the |our )?(?:phone|call)|over the phone|during (?:the|our) call)\b/.test(a);
 const text=/\b(?:texts?|texted|messages?|messaged|sms)\b/.test(a);
 if(!shown&&!call&&!text)return '';
 const incoming=/\b(?:you (?:sent|wrote|texted|messaged|said|send|write|text|say)|your (?:last )?(?:message|text))\b/.test(a);
 const verb=call?'said over the phone':'texted';
 const prefix=shown?'Shown privately: ':cast[id].name+' '+verb+': ';
 const line=shown||incoming?
   bankFor(s.people[id],{},[],m=>!playerLine(m)&&m.text.startsWith(prefix)?m.text.slice(prefix.length):undefined)[0]?.text:
   heardWords(s.people[id],[verb])[0]?.text;
 if(!line)return 'I don’t remember that one. Could you remind me?';
 if(shown)return 'I remember what you showed me. '+line.slice(0,230);
 return (incoming?'I said':'You said')+' “'+strip(line).slice(0,195)+'”. Is that the one you mean?';
}
import {connectionAnswer} from './cast-links.js';
export function phoneReply(s,id,spoken,mode){
 const c=cast[id],p=s.people[id],a=spoken.toLowerCase().replaceAll('’',"'");
 const onCall=mode==='call';
 const pick=(...lines)=>lines[(p.topics[mode]||0)%lines.length];
 const [,place,task]=activity(id,s.time,s);
 const remembered=phoneRecall(s,id,spoken),direct=connectionAnswer(s,id,spoken,true)||characterLine(s,id,spoken,mode);
 const when=spoken.match(/\b(?:at|by|around|about|before|after)\s+((?:[0-2]?\d(?::[0-5]\d)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)(?:\s?(?:am|pm|o'clock|o’clock))?)\b/i)?.[1];
 const name=offeredName(spoken);
 let line;
 if(remembered)line=remembered;
 else if(direct)line=direct;
 else if(name){p.knownName=name;line='Got it, '+name+'. Thanks for telling me.';}
 else if(/where (?:are|r) (?:you|u)\b|what (?:are you|r u) doing/.test(a)){
   line=place&&spots[place]?'I’m at '+spots[place].name+'. '+task+'. What’s up?':'I’m taking a little time to myself. Is something going on?';
 }else if(/can you hear|bad (?:signal|connection)|still there/.test(a)){
   line=onCall?'I can hear you now. Go ahead.':'I’m here. Your message came through.';
 }else if(/(?:are you|you) (?:okay|ok|alright)\b|what happened|what is it|what's (?:up|wrong)/.test(a)){
   line=pick('I’m okay. I’ve been trying to work out how to say this. Can I start from the beginning?','I could use a second opinion. Can you listen for a moment?');
 }else if(/\b(?:promise|secret|between us|don'?t tell)\b/.test(a)&&!/remember|what did/.test(a)){
   line='I understand. This stays between us.';
 }else if(/(?:what|do you|can you).*(?:remember|tell you|told you|promise)/.test(a)){
   const prior=heardWords(p,['said','texted','said over the phone'])[0];
   line=prior?'You told me “'+prior.text.slice(0,125)+'”. Is that what you mean?':'Can you remind me which part you mean?';
 }else if(/\b(?:see you|good ?night|goodbye|bye|take care)\b/.test(a)){
   line=onCall?'Okay. I’m glad we talked. Take care.':'Talk later. Let me know you got home okay.';
 }else if(/\b(?:meet|join me|come over|pick me up|let's go)\b/.test(a)){
   line=when?when.charAt(0).toUpperCase()+when.slice(1)+' sounds good. Let me know when you get there.':
     /(?:tonight|tomorrow|today|this (?:morning|afternoon|evening))/.test(a)?'I’d like that. What time works for you?':'When were you thinking?';
 }else if(/\b(?:scared|afraid|hurt|upset|lonely|need help)\b/.test(a)){
   line=onCall?'Stay on the line with me. What happened?':'I’m here. Are you somewhere safe?';
 }else if(socialCues(spoken).kind&&/thank|appreciate/.test(a)){
   if((p.topics[mode]||0)<4)adjust(s,id,1);
   line=c.style==='Formal'?'Of course. I’m glad I could help.':'Anytime. You can always reach me.';
 }else if(socialCues(spoken).feelings&&eligible(s,id)){
   if((p.topics[mode]||0)<4)adjust(s,id,1,2);
   line=p.dating?'I miss you too. When can we have some time together?':'That caught me a little off guard. Can we talk about it?';
 }else if(/^(hi|hey|hello|morning|evening|good morning|good evening)\b/.test(a)){
   line=onCall?'Hey. It’s good to hear your voice. How’s your day going?':'Hey! I was hoping you’d write. How’s your day going?';
 }else if(c.style==='Formal')line=pick('I see. Would you mind explaining a little further?','May I ask what you’d like me to do?');
 else if(c.dere==='Kuudere'||c.style==='Direct')line=pick('I’m listening. What’s the next step?','Okay. Tell me what happened next.');
 else if(c.style==='Playful'||c.dere==='Deredere')line=pick('Now you’ve got my attention! Tell me everything.','I had a feeling you’d say that. What’s next?');
 else line=pick('Tell me a little more. What are you thinking?','How do you feel about it?','I’m here. Take your time.');
 p.topics[mode]=(p.topics[mode]||0)+1;
 return onCall?asSpeech(line):line;
}
export function phoneTake(s,r,n){
 const mode=s.log[r.index]?.channel;
 if(!mode||!n)return r.base;
 const plain=strip(r.base);
 const prefix=mode==='call'?['Listen, ','Well… ','Okay, ']:['Hey, ','So… ','Hm. '];
 return phoneLine(prefix[(n-1)%3]+plain.charAt(0).toLowerCase()+plain.slice(1),mode);
}
// The same apology or boundary matters across all three channels. Keep
// simulations authoritative without supplying a script to the actor.
function contactAnswer(s,id,text,mode,requests,answer,visibleAction,delayed,inviteAt){
 const p=s.people[id],cues=socialCues(text);
 let line='',fixed=false;
 if(cues.insult){
    adjust(s,id,-8,-4,20);
    line='I’m not okay with being spoken to that way.';
 }else if(cues.apology&&p.anger>0){
    adjust(s,id,3,0,-15);
    line='I appreciate the apology.';
 }else if(cues.reject||cues.feelings||p.dating&&cues.endRelationship||p.confessed&&(cues.accept||cues.decline)){
    const wasDating=p.dating,special=romanticReply(s,id,text);
    if(special){
       fixed=!!(p.confessed||p.rejected||p.dating!==wasDating||!eligible(s,id));
       line=Array.from(special.matchAll(/“([^”]+)”/g),m=>m[1]).join(' ')||special;
    }
 }
 // In AI mode the simulation only updates what the exchange establishes.
 // The optional built-in conversation writer never drafts the model's turn.
 if(requests.viaModel){
    const name=offeredName(text);
    if(name)p.knownName=name;
    if(!line&&cues.kind&&(p.topics[mode]||0)<4)adjust(s,id,1);
    p.topics[mode]=(p.topics[mode]||0)+1;
 }
 const reply=line?phoneLine(line,mode):requests.viaModel?'':phoneReply(s,id,text,mode);
 answer(s,id,text,reply,requests,{quiet:true,channel:mode,fixed,visibleAction,delayed,inviteAt});
}
export function finishContactTurn(s,parsed,requests,answer,dialoguePrompt){
 const active=connected(s);
 if(active?.mode!=='call')return false;
 const {id,mode}=active;
 const invited=parsed.invited||(!parsed.spoken.length&&spokenInvitation(s,id,parsed.actions));
 const spoken=invited?(invited.spoken||'The caller asks you to come over now.'):parsed.spoken.join(' ').trim();
 if(!spoken&&parsed.actions.some(x=>/^(?:i\s+)?(?:hang up|end the call)[.!]?$/i.test(x))){
   s.turn++;return endCall(s);
 }
 // The player can think or act in the same entry. Only plain words make it
 // through the phone. Someone actually in the room can see a gesture.
 if(!spoken&&parsed.actions.length&&!s.trip&&present(s).includes(id)){
   s.turn++;
   const visibleAction=parsed.actions.join(' ');
   add(s,'you',visibleAction,{action:true,segments:parsed.segments,literal:true});
   const gesture=/\bwav(?:e|es|ing)\b/i.test(visibleAction)?'[wave]':'[glance]';
   answer(s,id,'',requests.viaModel?'':gesture,requests,{action:true,quiet:true,channel:mode,visibleAction});
   for(const request of requests)request.prompt=dialoguePrompt(s,request);
   advance(s,exchangeMinutes(s,visibleAction));
   return true;
 }
 if(!spoken){
   if(parsed.thoughts.length||parsed.actions.length){
     add(s,parsed.actions.length?'you':'thought',parsed.segments.map(t=>t.text).join(' '),{literal:true,segments:parsed.segments,unsent:true});
   }
   return true;
 }
 s.turn++;
 const row=add(s,'you',spoken,{segments:parsed.segments});
 markPhone(s,row,id,mode);
 contactAnswer(s,id,spoken,mode,requests,answer,parsed.actions.join(' '),undefined,invited);
 for(const request of requests)request.prompt=dialoguePrompt(s,request);
 advance(s,exchangeMinutes(s,spoken));
 return true;
}

// A text is a separately composed, literal message. It never enters the
// scene parser or the list of witnesses to speech or actions in the room.
export function rememberInviteSpot(s,sent){
 if(visitAsk(sent.text,'player')||thirdPartyAsk(sent.text))sent.inviteAt={place:s.place,room:areaKey(s)};
}
export function sendText(s,sms,requests,answer,dialoguePrompt,visibleAction){
 if(!validText(s.config,sms)||!hasNumber(s,sms.id))throw Error('Exchange numbers before sending a text.');
 const id=sms.id,input=sms.text.trim();
 markPhone(s,add(s,'you',input),id,'text');
 const sent=s.phone.book.at(-1);
 if(waitToRead(s,id,sent)){
   rememberInviteSpot(s,sent);
   return;
 }
 contactAnswer(s,id,input,'text',requests,answer,visibleAction);
 const remote=requests.at(-1);
 remote.prompt=dialoguePrompt(s,remote);
}

export function continuePhone(s,lead,requests,answer,dialoguePrompt){
 const {id}=lead;
 if(!hasNumber(s,id)||!canUsePhone(s))throw Error('Choose an available contact.');
 if(lead.callback){
   if(!availableCallbacks(s).includes(id)||!acceptIncoming(s,id))throw Error('That callback is no longer available.');
   delete s.phone.callbacks[id];
   answer(s,id,'',requests.viaModel?'':'“I saw your missed call. What’s up?”',requests,{quiet:true,channel:'call',initiative:true,
      motivation:'You have a free moment and are calling the player back after missing their call. You do not know why they called. Open naturally in your own voice.'});
 }else{
   const batch=readWhenFree(s,id);
   if(!batch)throw Error('They haven’t caught up with these messages yet.');
   for(const m of batch)delete m.queued;
   const text=batch.map(m=>m.text).join('\n').slice(-1800);
   const delivery=delayedContext(batch);
   const last=batch.findLast(row=>row.inviteAt);
   if(last)delivery.at=last.inviteAt;
   contactAnswer(s,id,text,'text',requests,answer,undefined,delivery);
 }
 const last=requests.at(-1);last.prompt=dialoguePrompt(s,last);
}
