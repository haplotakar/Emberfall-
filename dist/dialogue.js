import {physicalFacts,physicalReply} from './physical.js';
import {asRemembered,playerLine} from './memory-names.js';
import {roleNote} from './relationship-titles.js';
import {activityContext as currentPastime} from './pastimes.js';
import {peerContext} from './peer-bonds.js';
import {localKnowledge} from './town-links.js';
import {castKnowledge,castGuidance,connectionAnswer,playerKnowledge} from './cast-links.js';
import {townAt,currentTown,townInfo,townOf,localLocations} from './locality.js';
import {contactRequest,contactAnswer,knownToPlayer,labelFor} from './connections.js';
import {placeKind,roleKey,isAddress} from './map.js';
import {homeContext,homeOf} from './residences.js';
import {bedroomOf} from './bedrooms.js';
import {audienceForReply,hearReply} from './hearing.js';
import {cast,ids,adjust,clue,grant,add,note,memory,playerMemory,exchangeMemory,present,revealDebt,bond,day,clock,activity,spots} from './world.js';

import {transfer} from './finance.js';
import {markPhone,refreshText,phoneTake,phoneRecall} from './phone.js';
import {formatMoney} from './regions.js';
import {canonical,themeText,core,relations} from './settings.js';
import {romanticReply,relationGreeting,groupReaction} from './scenes.js';
import {arcOf,eligible,romanceStage,vibeOf,dynamics} from './romance.js';
import {discreet} from './bonds.js';
import {togetherOnPhone,nearbyContext,splitPhoneReply,applyPhoneReaction} from './phone-reactions.js';
import {seenForm} from './magic.js';
import {inCostume,garment} from './wardrobe.js';
import {heritageReply,asksPlayerNature} from './heritage.js';
import {heardPlayer,heardReply,personalContext,personalAnswer} from './inner-life.js';
import {confidential} from './knowledge.js';
import {lowVoice} from './room-voices.js';
import {recordNames,replyNames} from './mentioned-cast.js';
import {answerQuestion} from './agreements.js';
import {selfDescription,shieldBackground,knownRoots} from './identity.js';
import {heardWords,searchBank,memoryTerms} from './recall.js';
import {dialoguePins,sameMemory,heardPerformance,privateMemory} from './memory.js';
import {areaKey,actorRoom,roomTitle,roomNotes,farewell} from './rooms.js';
import {thirdPartyAsk,relayRequest,relayReply} from './visit-calls.js';
import {dayTime} from './agenda.js';
import {addressHints,addressRule,addressMatch,useAddressNames} from './addressing.js';
import {campaignContext} from './campaign.js';
import {playerIntent,planContext,planAnswer,meetingNow,playerTag,replyIntent} from './plans.js';
import {holdConversation} from './world.js';
import {perspective} from './perspective.js';
import {recentDialogue} from './conversation.js';
import {characterLine} from './offline.js';
import {actorInstructions,performanceNotes} from './voice.js';
import {socialCues,offeredName} from './social-cues.js';
import {socialAnswer,socialNotes} from './social.js';
const lines={
  greeting:[
    '“Good to see you. You’ve brought half the weather in with you.”',
    '“Evening, friend. Save me from another hour of listening to my own boots squeak.”',
    '“Ah, a face I don’t owe a delivery to. A rare pleasure.”',
    '“A pleasure. I trust this is a social call?”'],
  self:[
    '“My father built the bar from the hull of his boat. I grew up learning which floorboards creak and which customers will pay up.”',
    '“I joined the guard for the horse. Turns out only the captain gets a horse.” He sighs. “Ten years of walking.”',
    '“I carry letters, secrets and the occasional furious cat. One more good season and I’ll have my own boat.”',
    '“I lend money. An unpopular trade, right up to the moment you need me.”'],
  dream:[
    '“One morning I’d like to wake up and have somebody else put the coffee on. I’d lie there until it went cold.”',
    '“I’d like to get off patrol and open a bookshop. Imagine an entire day without someone shouting for help.”',
    '“There’s sea beyond that last bend. One day I want to see exactly how much.”',
    '“A garden. Somewhere nobody knows my name or what I used to charge in interest.”'],
  ask:[
    'She glances at your face. “I have a feeling there’s something behind that question. What do you really want to know?”',
    '“Give me a little more to go on. Is this about someone in town?”',
    '“Depends. Are you asking a courier or a friend?”',
    '“I prefer to hear the terms in full before I answer.”'],
  warm:[
    'She ducks her head to hide a smile. “If you keep looking at me like that, I’m going to forget what I was doing.”',
    'His ears go a little red. “That’s the first time today I’ve been glad I left my helmet at home.”',
    '“Careful. I might just start looking for excuses to come back early.”',
    '“Flattery costs nothing.” His smile lingers. “That’s the lovely thing about it.”'],
  friend:[
    '“You’ve got a way of making a hard night feel shorter.”',
    '“There are people I’d trust with a sword and people I’d trust with a secret. You might be both.”',
    '“There’s always a seat for you in my boat.”',
    '“You are a rare exception to my rule against mixing friendship and business.”'],
  polite:[
    '“You’re welcome. Next time I might take you up on a favour of my own.”',
    '“Any time. Just remember that when it’s your round.”',
    '“Pleasure doing business. Even when it’s free.”',
    '“I shall keep your goodwill on the books.”'],
  sorry:[
    '“I’ll take that. What you do next counts for more.”',
    '“We’ve all put a foot wrong. Let’s start again.”',
    '“All right. Clean page. Don’t make me regret it.”',
    '“Apology accepted. The matter is closed.”'],
  laugh:[
    'She snorts. “That was terrible. Tell me another.”',
    'He grins. “That one’s going straight to the night watch.”',
    'Her laugh makes a passing dog jump. “You owe me a better punchline next time.”',
    'The corner of his mouth twitches. “I will deny laughing at that.”'],
  decline:[
    'She takes a step back. “Ask me first. And give me a chance to know you.”',
    '“Hold on.” He raises a hand. “Slow down a bit, will you?”',
    'She slips aside. “Let me decide when I’m ready.”',
    'He puts a very deliberate pace between you. “That is further than I wish to go.”'],
  affection:[
    'She offers you her hand, fingers warm against your palm. “Stay a while?”',
    'His hand finds yours. “Well, that makes going back on patrol a lot harder.”',
    '“Come down to the water with me sometime.” She laces her fingers through yours.',
    '“I confess I’d hoped for this.” He draws your hand into the crook of his arm.'],
  leave:[
    '“Come back in one piece, will you?”',
    '“Watch the stones by the river. Slippery as eels.”',
    '“If you get there first, save me the view.”',
    '“Until our accounts cross again.”'],
  angry:[
    '“You don’t get to speak to me like that. Try again.”',
    '“That’s enough.” His voice goes very quiet.',
    '“Careful which bridges you burn around here.”',
    '“We can resume when you remember your manners.”']
};
const smallTalk={
  elara:['She drums her fingers against the wood. “All right. You’ve got my attention.”','“You always did pick interesting moments.” She gives you a sidelong look. “Go on.”','“You know what I miss? When the only thing people wanted from me was a good story.”','“I could use a friend tonight. Do you have time to listen?”'],
  marcus:['He nods slowly. “I’m listening. Take your time.”','“I’ve got a few minutes before I’m needed. Anything I can do?”','“You should see the town from the watchtower. Makes all our troubles look very small.”'],
  nia:['She tilts her head. “Go on, I’m curious now.”','“You remind me of someone I once took upriver. Always a surprise.”','“Whatever happens tonight, I’ve got a boat and a head start.”'],
  darius:['He smooths a cuff. “I’m listening.”','“Interesting. What exactly are you proposing?”','“Everything has a price here, even a quiet evening.”']
};
export function targetOf(s,str,target){
  const here=present(s);
  if(target&&here.includes(target))return target;
  let a=canonical(str).trim().replace(/^\*+|\*+$/g,'');
  const greeting=a.match(/^(?:(?:hey|hi|hello|dear)[ ,]+)?([^,.!?]{1,46})(?:[,.!?]|$)/)?.[1];
  if(greeting&&!/\b(?:my|your|her|his|their|our|i|call|tell|ask|where|who)\b/.test(greeting)){
    const direct=addressMatch(s,'player',greeting,here);
    if(direct)return direct;
  }
  // A first name is an address only when it identifies one person.
  const names=ids.map(id=>[id,cast[id].name.trim().toLowerCase().split(/\s+/)[0]]);
  for(const [id,name] of names){
    if(!name||names.filter(([,n])=>n===name).length!==1)continue;
    const literal=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    a=a.replace(new RegExp('(?<![\\p{L}0-9])'+literal+'(?![\\p{L}0-9])','gu'),id);
  }
  const match=ids.find(id=>new RegExp('^(?:hey |hi |hello |dear )?'+id+'\\b|\\b(?:to|ask|tell|approach|whisper to|greet|at|hug|kiss|attack|punch|hit|give|thank|show|offer|pay|call|join|slap|with|toward|beside|beside the) '+id+'\\b').test(a));
  if(match&&(!thirdPartyAsk(str)||here.includes(match)))return match;
  const direct=ids.find(id=>new RegExp('(?:^|[,!?]\\s*)'+id+'[.!? ]*$').test(a));
  if(direct)return direct;
  const byRole=here.find(id=>cast[id].role&&a.includes(cast[id].role.toLowerCase()));
  if(byRole&&!a.includes('where'))return byRole;
  if(/\b(guard|soldier)\b/.test(a)&&here.includes('marcus')&&!a.includes('where'))return 'marcus';
  if(/\b(bartender|barmaid|barkeep|innkeeper)\b/.test(a)&&here.includes('elara'))return 'elara';
  if(/\b(courier|boatwoman)\b/.test(a)&&here.includes('nia'))return 'nia';
  return here.includes(s.last)?s.last:s.awaitAddress?null:here[0];
}
export function settle(s,id,paid){
  if(paid&&!transfer(s,'player','darius',8))return '“We can settle the balance later.”';
  if(s.bag.receipt)grant(s,'receipt',-1);
  s.quest.resolved=true;s.quest.stage=3;
  grant(s,'token');adjust(s,'elara',28,6);adjust(s,'darius',5);
  const msg=paid?'You paid the tavern debt with 8 gold.':'The signed receipt cleared the debt.';
  const result=msg+(s.quest.taken?' The tavern seal will go back to Elara.':' The tavern is safe.');
  note(s,result);add(s,'event',result+'  ·  Hearth token received');
  for(const who of ['darius','elara'])memory(s,who,paid?'The traveler paid the debt.':'The traveler found proof of payment. The debt is cleared.');
  return id==='elara'?'She exhales slowly. “I didn’t know how much I needed someone in my corner.” She presses a little bronze flame into your hand. “Your glass is always full here.”':'He rules a line through the entry. “Paid in full. Take the tavern token as a mark of good faith.”';
}
function debt(s,id){
  const q=s.quest;
  if(q.resolved)return id==='elara'?'“I slept a little easier knowing you were here. No more letters under the bar.”':id==='darius'?'“The account is closed. I do keep my word.”':'“The tavern’s safe, then? Good. This town needs that fire.”';
  clue(s,1);
  if(id==='elara'||id==='darius')revealDebt(s);
  if(id==='elara'){
    if(s.bag.receipt)return '“Is that Father’s name on that slip? Please, let me see it.”';
    if(q.taken)return '“Darius took the tavern seal. He’ll give it back if we find Father’s receipt. Nia carried the post that day.”';
    if(s.people.elara.topics.debt>1){clue(s,2);return '“Nia’s the courier. She keeps a box at the docks, beside a blue skiff. That’s where I’d start.”';}
    return 'Elara unfolds the letter. “Darius wants eight gold by nine tonight. My father paid him already, but the receipt went missing. Marcus was on watch when the courier came.”';
  }
  if(id==='marcus'){
    clue(s,2);return '“I saw Nia tuck a bundle of receipts in a brass-bound box by the blue skiff. Try the docks. Ask her for the key.”';
  }
  if(id==='nia'){
    clue(s,2);
    if(!s.bag.key&&!s.bag.receipt){grant(s,'key');add(s,'event','Brass key added to your pack');
    return '“I had to stash the post when the river rose.” She fishes a key out of her coat. “Brass box, blue skiff. Bring Elara her receipt.”';}
    return '“The box is beside my blue skiff at the docks. The papers should still be dry.”';
  }
  return q.taken?'“The seal stays with me until you show me a receipt or pay eight gold.”':'“Her father’s signature on a receipt would suffice. Failing that, eight gold. I’ll be at the tavern from eight until nine.”';
}
// A turn records a private context per listener. Only the visible event and a
// speaker's own history are sent to an optional language model.
export function answer(s,id,input,reply,requests,{fixed=false,quiet=false,action=false,channel=null,shown=false,initiative=false,side=false,motivation,questionTopic,visibleAction,delayed,inviteAt,audience,incidentTag,performance}={}){
  const p=s.people[id],here=present(s);
  p.met=true;if(!channel){s.last=id;delete s.awaitAddress;}
  const spoken=channel?input:action&&!input.includes('*')?'':input.replace(/\*[^*]*\*/g,' ').trim();
  const decision=!incidentTag&&!initiative&&!shown&&!s.invite&&answerQuestion(s,id,spoken,channel,!!channel||quiet||here.length===1,!!requests.viaModel);
  if(decision){
    fixed=true;
    if(decision.reply)reply=channel==='text'?decision.reply:'“'+decision.reply+'”';
  }
  const askedAloud=!channel&&action&&/\b(?:i )?(?:ask|tell|request) [^.!?]{1,60} (?:to |if )?(?:call|invite|phone|text|ring|message)\b/i.test(input);
  const relay=!initiative&&!shown&&!s.trip&&relayRequest(s,id,askedAloud?input:spoken,inviteAt||delayed?.at);
  const intent=!relay&&!incidentTag&&!decision&&!initiative&&!shown&&!s.invite&&(!action||input.includes('*')||/\b(?:ask|invite|agree|confirm|accept|cancel|suggest)\b/i.test(input))?playerIntent(s,id,channel==='text'?input:input.replace(/\*[^*]*\*/g,' ').trim(),channel,inviteAt||delayed?.at):null;
  const meeting=intent&&planAnswer(s,id,input,intent,channel);
  if(meeting){
    fixed=false;reply=meeting;p.topics.meetup=(p.topics.meetup||0)+1;
  }
  quiet=!!channel||quiet||!incidentTag&&(confidential(input)||lowVoice.test(input));
  const witnesses=quiet?[id]:audience||here;
  const privateTurn=quiet||witnesses.length===1;
  if(!incidentTag&&!requests.viaModel&&!initiative&&!shown&&!fixed&&!meeting){
    const request=!channel&&contactRequest(s,id,input,action);
    const direct=request?contactAnswer(s,id,request):personalAnswer(s,id,input,privateTurn,spoken);
    if(direct)reply=channel==='text'?direct:'“'+direct+'”';
  }
  const row=add(s,id,requests.viaModel?'':reply,requests.viaModel?{delivery:'pending'}:{source:{backend:'builtin'}});
  if(incidentTag){
    row.incidentTag=incidentTag;
    if(quiet)row.privatePart=true;
    if(performance&&!requests.viaModel){row.beats=performance.beats;row.literal=true;}
  }
  if(decision?.relationshipChange)row.relationshipChange=decision.relationshipChange;
  if(channel){quiet=true;markPhone(s,row,id,channel);}
  const conversation=recentDialogue(p,{id,label:cast[id].name},channel,quiet,{
    now:s.time,turn:s.turn,sceneStart:s.scene?.since,oneToOne:witnesses.length===1
  });
  const unpinned=m=>!p.pins?.some(pin=>sameMemory(pin,m))&&!conversation.some(line=>line.time===m.time&&m.text.includes(line.content.replace(/^\*|\*$/g,'').slice(0,48)));
  const history=p.memories.filter(unpinned).slice(-10).map(m=>({...m}));
  const words=input.toLowerCase().match(/[\p{L}\d]{4,}/gu)||[];
  const score=m=>words.filter(w=>m.text.toLowerCase().includes(w)).length;
  const important=(p.important||[]).filter(m=>privateTurn||!privateMemory(m)).filter(unpinned).filter(m=>!history.some(u=>u.time===m.time&&u.text===m.text)).reverse().sort((a,b)=>score(b)-score(a)).slice(0,5).map(m=>asRemembered(p,m));
  const verb=shown?null:channel==='text'?'texted':channel==='call'?'said over the phone':action?'acted':'said';
  const request={id,row,place:s.place,room:areaKey(s),history,important,input,action,quiet,witnesses,fixed,channel,shown,initiative,side,conversation,questionTopic,
    datingRequest:decision?.datingRequest,playerPlan:playerTag(intent?.decision),outcome:decision?decision.outcome:fixed?themeText(reply,id,s.config):undefined};
  if(relay)request.relay=relay;
  if(incidentTag)request.incidentTag=incidentTag;
  const across=audienceForReply(s,request);
  if(across)request.across=across;
  if(channel)request.beside=togetherOnPhone(s,id,channel,visibleAction);
  if(channel==='call'&&request.beside?.action)playerMemory(s,id,'acted',request.beside.action);
  if(delayed)request.delayed={sent:delayed.sent,received:delayed.received,instruction:delayed.instruction};
  if(!incidentTag&&!delayed&&!initiative&&input)for(const other of witnesses)exchangeMemory(s,other,(shown?'Shown privately: ':'')+input.slice(0,shown?2200:channel==='text'?1800:520),request,verb);
  if(!side)heardPlayer(s,request);
  if(motivation)request.motivation=motivation;
  if(request.playerPlan)row.planChange=request.playerPlan;
  if(!requests.viaModel)useAddressNames(s,request,row);
  if(!requests.viaModel&&request.beside){
    const reaction=splitPhoneReply(s,request,row.text,true);
    applyPhoneReaction(s,request,row,reaction);
  }
  if(!requests.viaModel&&!s.invite&&!side){
    if(!relayReply(s,request,row,true))replyIntent(s,request,row);
    heardReply(s,request,row);
    if(channel==='text')refreshText(s,row);
  }
  if(!requests.viaModel&&!channel)physicalReply(s,request,here,row.beats||[{kind:'action',text:row.text}]);
  requests.push(request);
  if(!initiative&&!shown&&!side&&spoken){
     const line=delayed?null:s.log.findLast(x=>x.who==='you'&&x.channel===(channel||undefined));
     recordNames(s,spoken,'player',witnesses,quiet,channel,line);
  }
  if(!requests.viaModel)hearReply(s,request,row);
  if(!requests.viaModel){
     for(const other of witnesses)exchangeMemory(s,other,heardPerformance(s,other,request,row),request);
     replyNames(s,request,row);
  }
}
export function talk(s,id,raw,requests,action=false){
  const p=s.people[id],a=canonical(raw).replaceAll('’',"'"),quiet=lowVoice.test(a);
  let fixed=false;
  const recollection=phoneRecall(s,id,raw);
  if(recollection){
    answer(s,id,raw,'“'+recollection+'”',requests,{quiet:true});return;
  }
  const line=key=>{
    if(!core.includes(id)){
      const c=shieldBackground(s,id,cast[id]);
      const context={
       greeting:c.sample||'Hi. I’m '+c.name+'. What brings you here?',
       friend:'Hey'+(p.knownName?', '+p.knownName:'')+'. I was just thinking about you. How have you been?',
       dream:c.interest?'I’ve been thinking about '+c.interest+'. What’s been on your mind?':'I’d like a day to myself. I never quite get around to it.',
       self:'I’m '+c.name+'. My work? '+c.role+'.'+(c.interest?' I like '+c.interest+' too.':''),
       polite:'Glad I could help.',laugh:'Oh, that was terrible. Tell me another.',leave:'See you around. Take care.',
       ask:'I’m not sure yet. What makes you ask?',sorry:'Thank you for saying that. Let’s start again.',
       angry:'Please don’t speak to me like that.',decline:'Give me some space, please.',warm:'That’s sweet of you to say.',
       affection:'I feel close to you too. Can we stay like this a little longer?'
      };
      if(context[key])return '“'+context[key]+'”';
    }
    return lines[key][core.indexOf(id)]||lines[key][1];
  };
  const count=k=>p.topics[k]=(p.topics[k]||0)+1;
  const cues=socialCues(a);
  const choose=()=>{
    if(cues.apology&&p.anger>0){adjust(s,id,3,0,-15);return line('sorry');}
    if(cues.insult){adjust(s,id,-8,-4,20);return line('angry');}
    if(p.anger>=15&&!s.usingModel&&!cues.reject&&!cues.endRelationship)return '“I’m still upset with you. I’d rather talk later.”';
    if(!quiet&&present(s).length>1&&s.config.player.hidden&&p.knowsForm&&!s.transformed&&
       (asksPlayerNature(a)||/know my (?:real identity|secret)|know what i am/.test(a))){
       fixed=true;return '“Can we talk about that in private?”';
    }
    if(!quiet&&present(s).length>1&&discreet(s,id)&&!cues.endRelationship&&!cues.reject&&
       (cues.feelings||/what (?:about us|are we)|feel about me|do you like me|our history|how do (?:we|you) know|how did we meet|who am i to/.test(a))){
       fixed=true;return '“Can we talk about that in private?”';
    }
    const historyLine=heritageReply(s,id,a);
    if(historyLine){fixed=true;return historyLine;}
    const tie=connectionAnswer(s,id,raw,quiet||present(s).length===1);
    if(tie)return '“'+tie+'”';
    const direct=characterLine(s,id,raw);
    if(direct)return '“'+direct+'”';
    const daily=socialAnswer(s,id,a);
    if(daily)return daily;
    if(/\bwhere\b/.test(a)){
      const other=ids.find(i=>i!==id&&a.split(/[^\p{L}\d]+/u).includes(i));
      if(other){
        if(s.config.atlas){
          fixed=true;
          if(present(s).includes(other))return '“'+cast[other].name+' is right here.”';
          const last=p.life.encounters.find(e=>e.other===other&&e.topic!=='missed'&&e.place);
          if(last)return '“I last saw '+cast[other].name+' at '+spots[last.place].name+' '+(day(last.time)===day(s.time)?'today':'on day '+day(last.time))+' around '+clock(last.time)+'. I don’t know where they went next.”';
          return '“I don’t know where '+cast[other].name+' is. I haven’t seen them lately.”';
        }
        const [,place]=activity(other,s.time,s);
        fixed=true;
        return place?'“Try '+spots[place].name+'. That’s where I’d look for '+cast[other].name+' at this hour.”':'“'+cast[other].name+' has gone home. Try again in the morning.”';
      }
    }
    if(/\b(?:what time (?:is it|is that|is this|do you have)|what time[?!.]*$|how late is it|time is it|tell me the time)\b/.test(a)){
      // The current clock is already supplied as a fact. Let the model
      // answer time questions in character and address any other request.
      return '“It’s '+clock(s.time)+'.”';
    }
    if(/\b(my name is|call me|i am called|i'm called)\s+/i.test(a)){
      const name=offeredName(raw);
      if(name){p.knownName=name;adjust(s,id,2);return '“'+name+'. I’ll remember that.”';}
    }
    if(/my name|remember me/.test(a))return p.knownName?'“Of course, '+p.knownName+'. Did you think I’d forget?”':'“I don’t think you’ve told me your name yet.”';
    if(/\b(what did i (?:say|tell)|remember what|what were we talking|what was i saying)\b/.test(a)){
      const prior=heardWords(p,['said'],{othersListening:!quiet&&present(s).length>1});
      const prev=memoryTerms(a).length?searchBank(prior,a,1)[0]:prior[0];
      return prev?'“I remember you saying, ‘'+prev.text.slice(0,140)+'’.”':prior.length?'“I can’t quite place that. Can you remind me?”':'“I haven’t heard you say anything before this.”';
    }
    if(asksPlayerNature(a)||/\b(?:do you know my (?:real identity|secret)|know what i am)\b/.test(a)||
       !requests.viaModel&&/\bwhat do i look like\b/.test(a)){
      fixed=true;return '“'+(p.knowsForm||s.transformed?'You’re '+seenForm(s,id).nature+'. I remember.':'You look like '+seenForm(s,id).nature+' to me. Why?')+'”';
    }
    // In a live chat, use the actual exchange and the named speaker's
    // own memories. A generic news report must never bind the model.
    if(!requests.viaModel&&/\b(?:who (?:did you|have you) (?:meet|talk to|see|seen|speak to|spoken to)|hear anything new|what happened earlier|any news)\b/.test(a)){
      const news=personalAnswer(s,id,raw,quiet||present(s).length===1);
      if(news)return '“'+news+'”';
      const latest=p.life?.encounters[0],fact=p.life?.facts.at(-1);
      fixed=true;
      return '“'+(fact?cast[fact.from].name+' told me this. '+fact.fact:latest?.outcome||'It’s been quiet. I haven’t heard anything yet.')+'”';
    }
    if(/who am i to|how do (?:we|you) know|our history|how did we meet/.test(a)){
      return '“'+(cast[id].history||(cast[id].playerFamily?'I’m your '+cast[id].playerFamily.toLowerCase()+'.':'')||relations[p.relation][3]||'We’re writing that story as we go.')+'”';
    }
    if(/remember|childhood|when we were|growing up/.test(a)&&s.scene?.arcAnswers?.[id]?.shared&&eligible(s,id)){
      const shared=s.scene.arcAnswers[id].shared;
      if(!p.recalled){adjust(s,id,8,6);p.recalled=true;}
      return '“How could I forget? '+shared+'. I still think about that sometimes.”';
    }
    const wasDating=p.dating,special=romanticReply(s,id,a);
    if(special){fixed=p.confessed||p.rejected||p.dating!==wasDating||!eligible(s,id);return special;}
    if(s.config.atlas){
      const t=s.config.atlas,c=cast[id],loc=s.config.locations,at=loc[t.lead.at],town=currentTown(s);
      const options=['landmark','park'].map(role=>loc[roleKey(s.config,role,town)]).filter(Boolean);
      if(/where (?:are we|am i)|about (?:this|the) (place|area|city|town|neighbou?rhood)|things to do here/.test(a))return '“We’re at '+loc[s.place]+'.'+(options.length?' If you’re exploring '+townInfo(s.config,town).city+', I’d try '+options.join(' or ')+'.':'')+'”';
      if(/what.*(?:going on|happening|event)|the festival|what.*(?:notice|discover)|any news/.test(a))return '“'+t.lead.message+' Try '+at+'. I’d be curious what you find.”';
      if(c.interest&&/hobb|interests|free time|ambition|dream|goals|about yourself/.test(a))return '“I spend a lot of time '+c.interest+'. What about you?”';
      if(c.history&&/roommate|housemate|childhood|we (?:know|met)|our (?:past|home)/.test(a))return '“'+c.history+'”';
    }
    if(cast[id].portrait==='ribbon'&&cast[id].name==='Liora'){
      if(/(?:when|how long).*(?:map|chart|parchment)/.test(a))return '“Two years ago, in my mother’s old travel case. The ink of this bridge was still wet when I woke up beside the river last night.”';
      if(/(?:your name|who are you|introduce yourself)/.test(a))return '“Liora. I make maps. Until last night, I was fairly certain they couldn’t draw themselves.”';
      if(/(?:how|where).*(?:cross|get across|other side)/.test(a))return '“Watch for a pale stone in the shallows. The opening is there, but the tide hides it.”';
      if(/bridge|map|parchment|draw|river|ink|road/.test(a)){
        const step=count('bridge');
        return step===1?'“Hold the map up to the light. See that little star?” Liora traces a route with her finger. “It’s right where we’re standing.”':step===2?'“The bridge is here as long as the tide stays low. We have a little time.” She offers you the map. “What do you make of it?”':'Liora tucks a loose strand of hair behind her ear. “I could use a second pair of eyes on the far side. Will you come with me?”';
      }
      if(/mother|family|why.*travel|why.*here/.test(a))return '“My mother left me this map with one corner unfinished. I’ve been walking the blank part for two years.”';
      if(/\b(ribbon|eyes|ears?|elf)\b/.test(a))return '“The ribbon was my mother’s. The ears I got from my father.” She grins. “You were wondering, weren’t you?”';
      if(/hello|hi\b|hey|greet/.test(a))return '“Hello. I’m Liora.” She rolls the map halfway closed. “Are you from around here?”';
    }
    if(/who are you|your job|about yourself|your personality|tell me about you/.test(a)&&(!core.includes(id)||s.quest.free||cast[id].custom)){
      return '“I’m '+cast[id].name+'. I work as a '+cast[id].role.toLowerCase()+'. '+(cast[id].sample||'What about you?')+'”';
    }
    if(!s.quest.free&&core.includes(id)&&/letter|debt|trouble|receipt|skiff|courier|demand|evidence|proof|brass|what.*(wrong|happen|hid|hiding|under the|hide|worry)|help|seal\b|(?:the |a )?key\b|^yes\b|^sure\b|darius|news|rumou?r|gossip|tell me more|the truth|missing|what.*box/.test(a)){
      count('debt');fixed=true;return debt(s,id);
    }
    if(!core.includes(id)&&/about yourself|who are you|your name|your (job|story|past)|dream|ambition/.test(a))return '“I’m '+cast[id].name+'. '+(cast[id].role?'My work? '+cast[id].role+'. ':'')+(cast[id].sample||'What would you like to know?')+'”';
    if(/about yourself|who are you|your name|what do you do|your (job|story|past)|tell me about you|yourself|growing up/.test(a))return count('self')%2?line('self'):line('dream');
    if(/dream|ambition|your future|what do you (want|wish)|what.*hope/.test(a))return line('dream');
    if(/how (?:are you|you doing)|how.*(your day|feel|going)|are you (okay|ok|alright)/.test(a)){
      if(id==='elara'&&!s.quest.free&&!s.quest.resolved)return '“Distracted. I keep reading the same letter, hoping the words will rearrange themselves.”';
      return line('dream');
    }
    if(/how.*(?:about me|see me)|are we friends|trust me|like me/.test(a))return p.trust>=45?line('friend'):'“I’m still getting to know you. Give me a little time.”';
    if(cues.contact){
      fixed=true;if(p.affection<16||p.trust<46)return line('decline');
      adjust(s,id,2,4);return line('affection');
    }
    if(cues.feelings){
      if(count('flirt')<=4)adjust(s,id,3,6);
      return p.affection>=18?line('affection'):line('warm');
    }
    if(/thank|cheers|appreciate/.test(a)){if(count('thank')<=2)adjust(s,id,3);return line('polite');}
    if(/joke|laugh|funny|tease|chuckle|grin/.test(a)){if(count('joke')<=2)adjust(s,id,4,2);return line('laugh');}
    if(/goodbye|farewell|see you|good ?night|\bbye\b/.test(a))return line('leave');
    if(/\b(hello|hi|hey|greet|wave|morning|evening|smile|nod|greetings|howdy|hail)\b/.test(a)){
      if(count('hello')===1)adjust(s,id,3);
      return p.trust>=45?line('friend'):p.knownName?'“Good to see you, '+p.knownName+'.”':line('greeting');
    }
    if(/sad|lonely|upset|scared|afraid|terrible day|miss you|heartbroken/.test(a))return '“I can sit with you for a while. You don’t have to talk about it unless you want to.”';
    if(s.config.atlas&&/rain|weather|cold|season/.test(a))return '“'+(s.config.atlas.weather||'The sky looks clear.')+' Shall we go for a walk?”';
    if(/rain|weather|cold/.test(a))return '“If the river comes up another foot, we’ll be rowing to market by morning.”';
    if(/song|sing|music|play.*lute/.test(a))return '“I know that tune.” A foot taps quietly in time. “My mother used to hum it when the lamps went out.”';
    if(a.includes('?')&&count('question')%2)return line('ask');
    if(s.config.atlas&&!core.includes(id))return '“'+([cast[id].interest?'I keep coming back to '+cast[id].interest+'. Do you have anything like that?':'How is your day going?', roleKey(s.config,'park',currentTown(s))?'There’s a spot at '+s.config.locations[roleKey(s.config,'park',currentTown(s))]+' that I’d like to show you sometime.':'What would you like to do next?', 'Go on. You have my attention.'][(count('other')-1)%3])+'”';
    return (smallTalk[id]||smallTalk.nia)[(count('other')-1)%(smallTalk[id]||smallTalk.nia).length];
  };
  let result=choose();
  if(!result)result='“'+relationGreeting(s,id)+'”';

  answer(s,id,raw,result,requests,{fixed,quiet,action});
  if(!requests.at(-1)?.quiet&&!requests.viaModel&&!farewell(raw))groupReaction(s,id,raw);
}
import {actorFocus} from './continuity.js';
import {clubs} from './school.js';
import {writingStyle} from './anime-direction.js';
export function dialoguePrompt(s,r){
  const hiddenCouple=!r.quiet&&r.witnesses.length>1&&discreet(s,r.id);
  const c=shieldBackground(s,r.id,inCostume(cast[r.id],garment(s,r.id))),p=s.people[r.id],romantic=!hiddenCouple&&eligible(s,r.id);
  const connections=castKnowledge(s,r),withPlayer=playerKnowledge(s,r);
  const neighbors=localKnowledge(s,r.id,r.input,!!r.quiet||r.witnesses.length===1);
  const identity={
    name:c.name,age:c.age,role:c.role,gender:c.gender,pronouns:c.pronouns,
    personality:c.voice,style:c.style,archetype:c.dere,traits:vibeOf(s,r.id)[0],
    schoolClub:c.club?clubs[c.club]?.[0]:undefined,homeroom:c.club?c.section:undefined,
    voiceNotes:c.answers,exampleLine:c.sample,priority:c.goal,interest:c.interest,
    ownFunds:formatMoney(s.config,p.life.money),partner:peerContext(s,r.id,r.quiet||r.witnesses.length===1),
    ...selfDescription(s,r.id,c),currentOutfit:c.outfits&&s.trip?.flyer!==r.id?garment(s,r.id).name:undefined,childhood:knownRoots(s,r.id),appearance:s.trip?.flyer===r.id?c.trueLook||'In dragon form':c.appearance,background:c.background
  };
  // Only effects of this action witnessed in the speaker's current location.
  // Never put a whole transcript, thoughts or another character's records here.
  const anime=writingStyle(s.config,s.scene,s.time);
  const outcomes=[],remote=r.channel;
  const location=activity(r.id,s.time,s);
  const onReturn=remote&&!location[1]&&location[2]?.startsWith('Traveling back to ');
  const ownTown=remote?(location[1]?townAt(s.config,location[1]):townOf(s.config,cast[r.id])):currentTown(s);
  for(let i=s.log.indexOf(r.row)-1;!r.initiative&&!remote&&i>=0;i--){
    const row=s.log[i];
    if(row.who==='you')break;
    if(row.who==='narrator'&&outcomes.length<2)outcomes.unshift((row.literal?row.text:themeText(row.text,row.who)).slice(0,460));
  }
  const privateNature=s.config.player.hidden&&!s.transformed&&!r.quiet&&r.witnesses.length>1;
  const plans=planContext(s,r.id),meeting=meetingNow(s,r.id),yourDay=perspective(s,r,location);
  const nearbyPhone=nearbyContext(r);
  const previous=!r.incidentTag&&r.side&&r.exchange?.heard?.at(-1);
  const event=previous?previous.speaker+' in the room — '+previous.line:r.input;
  const instructions=actorInstructions({actor:c.name,joining:!!previous,channel:remote,nearbyPhone,privateTurn:r.quiet||r.witnesses.length===1,shown:r.shown,initiative:r.initiative,
    goodbye:!remote&&farewell(r.input),romantic,fixed:r.fixed,lookup:!!plans,meeting,trip:!!s.trip});
  if(!remote&&!farewell(r.input)&&!r.enRoute)holdConversation(s,r.id);
  const visibleRoom=(!remote||nearbyPhone)&&!s.trip?physicalFacts(s,present(s),r.incidentTag?id=>id==='player'?(p.knownName||'the other person'):id===r.id?c.name:labelFor(s,id):undefined):undefined;
  const personal=personalContext(s,r);
  const subtext=personal.temperament?' Let temperament affect what you choose to do, how much you share and what you decline. Never recite traits, infer consent, or turn insecurity into conflict without a reason.':'';
  const continuity=visibleRoom?' visibleRoom records current physical details. Continue them until something changes. Never repeat the same action or move the player.':'';
  const scene=personal.incident?' '+personal.incident.perspective+' Treat the live incident as the priority. Open with your own immediate reaction to the latest visible move. Pick dialogue, a concrete physical action, or both in either order. You may take initiative, change tactics, hesitate, ask someone present for help, or respond to a witness. Ground your response in what you personally saw and heard. Your private motive is never a line to quote. Respect any check result. No recaps, scripted menus or forced ending. Never play another role.':'';
  const formsOfAddress=addressHints(s,r);
  const relay=r.relay?' Decide whether to contact the guest in invitationRequest. If you agree, actually ask them to come over this turn. Show the call or text in your own words, or report what you did if on the phone. The guest decides. Leave their reply and journey to the world.':'';
  const group=r.exchange?' This is a group conversation. roomExchange contains only words and actions heard or seen here. Follow your role in it. Respond to the last speaker as appropriate. Leave the player and all other roles to them.':'';
  return [{role:'system',content:instructions+(formsOfAddress?addressRule:'')+relay+scene+(personal.lifeStory?' lifeStory is your recollection. Use relevant memories naturally. Respect their date, source and privacy. Do not bring up unrelated events.':'')+subtext+continuity+group+(connections||withPlayer||neighbors?castGuidance:'')},
    {role:'user',content:JSON.stringify({
      characterCard:shieldBackground(s,r.id,identity),castConnections:connections,localAcquaintances:neighbors,pastWithPlayer:withPlayer,formsOfAddress,voice:performanceNotes(s,r,c,p),world:s.config.title,lore:s.config.lore,
      yourHome:homeContext(s.config,r.id),
      yourBedroom:homeOf(s.config,r.id)?roomTitle(s,homeOf(s.config,r.id),bedroomOf(s.config,r.id)):undefined,
      town:onReturn?'In transit':townInfo(s.config,ownTown)?.city,
      country:onReturn?undefined:townInfo(s.config,ownTown)?.country||undefined,
      neighborhood:!onReturn&&s.config.atlas?Object.fromEntries(localLocations(s.config,ownTown).filter(([k])=>placeKind(s.config,k)!=='veil'&&!isAddress(s.config,k))):undefined,
      magic:s.config.magic,laws:s.config.magic?s.config.laws:null,
      nearbyPhone,visiblePlayer:remote&&!nearbyPhone?undefined:{...seenForm(s,r.id,privateNature),pronouns:s.config.player.pronouns,age:s.config.player.age},
      sharedHistory:hiddenCouple?undefined:c.history,
      caregiving:c.guardian&&p.relation==='family'?{raisedThePlayer:true,whatYouKnow:p.knowsForm&&!privateNature?s.config.player.roots?.beginnings:undefined}:undefined,
      initialRelation:hiddenCouple?'Friend':p.dating||p.loveDeclaredAt!=null?undefined:relations[p.relation][0],mood:anime?.tone||s.scene?.tone,anime,
      scenePremise:!remote&&s.scene?.guests.includes(r.id)?s.scene.premise:undefined,
      romance:romantic?{pace:s.config.romance,stage:romanceStage(s,r.id),arc:arcOf(s,r.id).desc,arcDetails:s.scene?.arcNotes?.[r.id],dynamic:dynamics[s.scene?.dynamic||'organic'][1]}:'Platonic',
      day:day(s.time),time:clock(s.time),place:onReturn?'In transit':remote?(spots[location[1]]?.name||'Elsewhere'):s.trip?'In transit to '+spots[s.trip.to].name:spots[s.place].name,
      invitationRequest:r.relay?{guest:cast[r.relay.guest].name,via:r.relay.channel,when:r.relay.time!=null?dayTime(r.relay.time):'now'}:undefined,
      proposedTrip:r.travelRequest?{askedBy:'player',to:r.travelRequest.site.name,when:'now',decision:'Answer in your own voice. You may accept, decline or suggest somewhere else. Neither person has moved.'}:undefined,
      travel:!remote&&s.trip?{from:spots[s.trip.from].name,destination:spots[s.trip.to].name,method:s.trip.mode,flyer:s.trip.flyer==='player'?'The player':s.trip.flyer===r.id?'You':undefined,minutesLeft:s.trip.due-s.time}:undefined,
      // Use only the speaker's surroundings. A phone call cannot reveal
      // the player's room or the contents of someone else's private home.
      placeDetails:!s.trip&&location[1]?s.config.atlas?.descriptions[location[1]]?.slice(0,460):undefined,
      room:s.config.atlas&&!s.trip&&location[1]?roomTitle(s,location[1],actorRoom(s,r.id,s.time,location[1])):undefined,
      roomDetails:!s.trip&&location[1]&&s.config.atlas?.roomEdits?.[location[1]]?roomNotes(s,location[1],actorRoom(s,r.id,s.time,location[1])):undefined,
      activity:location[2],yourDay,sharedActivity:remote&&!nearbyPhone?undefined:currentPastime(s,r.id),
      plansWithPlayer:plans,campaign:!remote?campaignContext(s,r.id):undefined,
      ...personal,
      pinnedMemories:dialoguePins(p,!r.quiet&&r.witnesses.length>1),commitments:s.config.atlas?socialNotes(s,r.id):undefined,
      relationship:hiddenCouple?'Friendly':roleNote(s,r.id)||(romantic&&p.loveDeclaredAt!=null&&(r.quiet||r.witnesses.length===1)?'You told them you are in love with them.':bond(p)),
      nameToldToYou:p.knownName||null,lastingMemories:r.important,
      recentMemories:r.history.filter(m=>!personal.incident||m.text!==s.incident.title+'. '+s.incident.hook).filter(m=>r.quiet||r.witnesses.length===1||!privateMemory(m)||!m.overheard&&!m.partner&&!playerLine(m)&&!/traveler|shown privately|texted:|over the phone|true (?:form|nature)/i.test(m.text)).filter(m=>!m.partner||m.partner!==r.id).slice(-10).map(m=>asRemembered(p,m)),visibleOutcomes:outcomes,
      delayedMessages:r.delayed,visibleRoom,roomExchange:r.exchange,focus:actorFocus(r),conversation:r.conversation,initiative:r.initiative||undefined,outcome:r.outcome,departure:!remote&&farewell(r.input)||undefined,
      kind:r.shown?'shown text':remote||(r.quiet?'whisper':r.action&&!personal.incident?.playerSaid?'visible action':'speech'),event,currentMeeting:meeting
    })}];
}

// Built-in alternate takes never call play() or change an outcome. Keep
// consequential lines grounded in the same text when no paraphrase exists.
export function alternateTake(s,r,n){
  if(s.log[r.index]?.channel)return phoneTake(s,r,n);
  if(s.log[r.index]?.shownKey)return ['','“Thanks for trusting me with this. What do you want to do?”','“I see. Do you want my honest opinion?”','“Give me a second to think about what that means.”'][n%4]||r.base;
  const c=cast[r.id],p=s.people[r.id],base=themeText(r.base,r.id,s.config);
  if(n%4===0)return base;
  const pick=(...a)=>a[(n-1)%a.length];
  if(r.fixed){
    if(r.base.includes('Darius wants eight gold by nine'))return themeText(pick(
      '“Eight gold. Darius says I owe it by nine tonight. Father paid, I know he did.” Elara turns the letter over. “If we could find that receipt… Marcus saw the courier come in.”',
      '“Marcus was on watch when the courier arrived. Ask him about Father’s missing receipt.” Elara flattens the letter. “Without it, Darius wants eight gold by nine.”',
      'Elara taps a line in the letter. “Eight gold by nine tonight. Darius wants me to pay the same debt twice. Father’s receipt is gone, but Marcus was there when the courier came.”'),r.id,s.config);
    if(r.base.includes('So that’s what you really look like'))return pick('“That was you, all this time?” A startled pause. “You look incredible.”','“Oh. Give me a second to take that in.”','“I’ve never seen anyone change like that. Does it hurt?”');
    if(r.base.includes('Handy trick'))return pick('“Now that could come in useful.”','“You make that look easy.”','“I saw that. How did you do it?”');
    if(r.base.includes('Hold still.'))return pick('“There. The spell should help the pain. How do you feel?”','“Easy now. Let the light do its work.”','Warm light washes over you. “That should help.”');
    if(r.base.includes('That explains a lot.'))return pick('“Thank you for trusting me. I won’t tell anyone.”','A quiet nod. “Your secret is safe with me.”','“You don’t have to hide that from me anymore. I’ll keep it to myself.”');
  }else{
    if(/good to see you|evening, friend|brought half the weather/i.test(r.base))
      return pick('“There you are. How’s your day been?”','“Hello again.” '+c.name+' looks up. “Have a moment to talk?”','“Hey. I was hoping you’d stop by.”');
    if(/you’re welcome|my goodwill|any time|pleasure doing business/i.test(r.base))return pick('“Of course. You’d do the same for me, wouldn’t you?”','“Well, you can get the next round.”','“Glad I could help.”');
    if(/Distracted.+letter/i.test(r.base))return pick('“I’m thinking about a letter. It’s the kind that makes you lose track of everything else.”','“Honestly? I’ve been better. I wish I could put this letter out of my mind.”','“It’s this letter. I’ve read it so many times I could recite it to you.”');
    if(!p.confessed&&!p.rejected&&/go on|interesting moments|listening|give me a little more|what exactly|you’ve got my attention|give me a little/i.test(r.base))return pick('“I’m with you. Where do we go from here?”','“Tell me more. What brought that up?”',c.name+' turns to face you. “Take your time. I’ve got a moment.”');
  }
  return pick(c.name+' pauses to choose the right words. '+base,base+' '+c.name+' looks your way, waiting for an answer.',c.name+' takes a breath. '+base);
}
