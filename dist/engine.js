import {speakAtHome,operateDoor} from './hearing.js';
import {actionCall} from './visit-calls.js';
import {nextVisitor} from './visits.js';
import {incidentTurn,characterBeat} from './incident-chat.js';
import {aside} from './incident-intents.js';
import {askGroup} from './group-messages.js';
import {playThread} from './story-threads.js';
import {inDanger,trySurprise} from './incidents.js';
import {observeBody} from './physical.js';
import {startGroup,takeFloor,groupLine} from './group-talk.js';
import {snapshot} from './snapshot.js';
import {exchangeMinutes,pastimeCommand,participating,remaining} from './pastimes.js';
import {activityCommand,watchParty} from './leisure.js';
import {namedDestination,nearbyDestination} from './towns.js';
import {currentTown} from './locality.js';
import {hasNumber,labelFor,knownToPlayer} from './connections.js';
import {playerHome,placeKind,roleKey,storyKey,startKey} from './map.js';
import {laterPlan} from './plan-language.js';
import {roomMove,farewell,areaKey} from './rooms.js';
import {homeReference,homeOf} from './residences.js';
import {moveRoom,partWays,useModel,atDoor,knock} from './world.js';
import {clothingTurn,prepareForTrip} from './clothing.js';
import {onRoad,inviteTurn,notePlace} from './journey.js';
import {investigate} from './heritage.js';
import {useMagic} from "./magic.js";
import {campaignCommand,campaignAction} from './campaign.js';
import {missionTurn,questMoves} from './adventure.js';
import {activate,canonical} from "./settings.js";
import {approachResident,meet,canMeet,seeksContact,sharesHome} from './encounters.js';
import {formatMoney} from './regions.js';
import {transfer,walletAmount} from './finance.js';
import {dialoguePrompt} from "./dialogue.js";
import {currentContact,motivation,openingWords,deliveredContact} from './initiative.js';
import {meetingNow} from './plans.js';
import {followThrough} from './commitments.js';
import {dial,acceptIncoming,continuePhone,connected,finishContactTurn,sendText,showText,canUsePhone,validText} from './phone.js';
import {cast,ids,spots,items,begin,clock,day,add,adjust,advance,arrival,clamp,clue,grant,memory,note,observe,parseWait,present,travel} from './world.js';
import {answer,targetOf,talk,settle} from './dialogue.js';

export function interpret(text,mode='say'){
  let raw=text.trim();
  const first=raw.match(/^\/(say|do|think|me|roll|wait|go|sleep|look)\b\s*/i);
  if(first&&mode!=='think'){
    const cmd=first[1].toLowerCase();
    mode=cmd==='say'||cmd==='think'?cmd:'do';
    raw=['me','think','do','say'].includes(cmd)?raw.slice(first[0].length):raw.slice(1);
  }
  let depth=0,acting=false,buf='',segments=[];
  const push=()=>{
    if(buf.trim())segments.push({kind:mode==='think'||depth?'think':mode==='do'||acting?'do':'say',text:buf.trim()});
    buf='';
  };
  for(const ch of raw){
    if(mode==='think'){buf+=ch;continue;}
    if(ch==='('){if(!depth)push();else buf+=ch;depth++;continue;}
    if(ch===')'&&depth){if(depth===1)push();else buf+=ch;depth--;continue;}
    if(ch==='*'&&!depth){push();acting=!acting;continue;}
    buf+=ch;
  }
  push();
  const part=kind=>segments.filter(x=>x.kind===kind).map(x=>x.text);
  const actions=part('do'),thoughts=part('think'),spoken=part('say');
  const visible=segments.filter(x=>x.kind!=='think').map(x=>x.kind==='do'&&spoken.length?'*'+x.text+'*':x.text).join(' ');
  return {segments,visible,actions,thoughts,spoken,mode:actions.length?'do':spoken.length?'say':'think'};
}
// Addressing another person can switch the composer to Say. Preserve a
// drafted thought, including literal or unbalanced brackets within it.
export function addressedDraft(text,mode,whisper=false){
  let draft=text;
  if(text.trim()&&(mode!=='say'||/^\s*\/(?:do|me|think|say)\b/i.test(text))){
    const {segments}=interpret(text,mode);
    draft=segments.map(({kind,text})=>{
      if(kind==='say')return text;
      if(kind==='do')return '*'+text.replaceAll('*','')+'*';
      let depth=0,min=0;
      for(const ch of text){
        if(ch==='(')depth++;
        if(ch===')')min=Math.min(min,--depth);
      }
      return '('.repeat(1-min)+text+')'.repeat(1-min+depth);
    }).join(' ')+' ';
  }
  if(whisper&&!/^\s*\*whisper\*/i.test(draft))draft='*whisper* '+draft;
  return draft;
}
function check(s,title,bonus,dc,random){
  if(s.config.dice==='story')return true;
  const skill=s.config.player.skill;
  if((skill==='charm'&&title==='Persuasion')||(skill==='agility'&&/Dexterity|Sleight/.test(title))||(skill==='strength'&&['Melee','Strength'].includes(title))||(skill==='magic'&&title==='Magic')||(skill==='insight'&&title==='Insight'))bonus+=3;
  const roll=1+Math.floor(random({title,bonus,dc})*20),ok=roll+bonus>=dc;
  add(s,'roll',title+'   ·   '+roll+(bonus?' + '+bonus+' = '+(roll+bonus):'')+' vs '+dc+'   ·   '+(ok?'Success':'Miss'),{ok,title,die:roll,bonus,dc,rolledOn:s.turn});return ok;
}
function heal(s,amount){
  const before=s.hp;s.hp=clamp(s.hp+amount,0,10);
  return s.hp-before;
}
function use(s,k){
  if(!s.bag[k])return add(s,'event','You have none left.');
  if(s.hp>=10)return add(s,'event','You’re already at full health.');
  grant(s,k,-1);add(s,'event',items[k].name+'   ·   +'+heal(s,k==='bread'?3:6)+' health');
}
function skip(s,n,rest){
  if(rest)delete s.pastime;
  const was=day(s.time);advance(s,n,!rest);
  if(rest){s.mana=Math.min(s.config.player.maxMana,s.mana+Math.floor(n/60)*Math.ceil(s.config.player.maxMana*s.config.laws.regen/100));heal(s,Math.max(1,Math.floor(n/60)));observe(s);}
  const dur=[n>=60?Math.floor(n/60)+' h':'',n%60?n%60+' min':''].filter(Boolean).join(' ');
  add(s,'event',dur+(rest?' of rest':' later')+'   ·   '+(was!==day(s.time)?'Day '+day(s.time)+'   ·   ':'')+clock(s.time));
  if(rest)arrival(s);
  else if(n>=60&&s.config.eventRules)trySurprise(s);
}
function discovery(s){
  const t=s.config.atlas;
  if(!t||s.scene.kind!=='local'||s.discovery||s.place!==t.lead.at)return false;
  s.discovery=true;add(s,'narrator',t.lead.discovery,{literal:true});note(s,t.lead.discovery);
  for(const k of present(s))memory(s,k,t.lead.discovery);
  return true;
}
function search(s,random){
  if(discovery(s))return;
  if(s.quest.free&&placeKind(s.config,s.place)!=='market'){
    const ok=check(s,'Insight',1,10,random);
    return add(s,'narrator',ok?'You notice a set of fresh footprints doubling back on themselves. Someone has been pacing.':'Nothing stands out above the ordinary bustle.');
  }
  if(s.place===storyKey(s.config,'docks')&&!s.quest.free){
    if(s.quest.resolved||s.bag.receipt)return add(s,'narrator','The little box holds only a few crumpled ferry tickets and a dried sprig of rosemary.');
    const key=!!s.bag.key;
    if(!key&&!check(s,'Dexterity',Math.min(10,2+s.quest.attempts*4),11,random)){
      s.quest.attempts++;clue(s,2);
      return add(s,'narrator','The latch sticks, but one hinge comes loose. Try again with better leverage, or ask Nia for the key.');
    }
    if(key)grant(s,'key',-1);
    grant(s,'receipt');clue(s,2);note(s,'Found the signed receipt beside the blue skiff. Take it to Elara or Darius.');
    add(s,'narrator',(key?'The brass key turns easily. ':'The hinge gives way. ')+'Below a bundle of ferry tickets lies a receipt bearing Darius’s signature. “Riverside Tavern. Paid in full.”');
    add(s,'event','Signed receipt added to your pack');return;
  }
  if(placeKind(s.config,s.place)==='market'){
    if(!s.foundGold){s.foundGold=true;s.coins+=2;add(s,'narrator','Two gold coins glint in a crack between the cobbles. No one comes forward to claim them.');add(s,'event','+2 gold');}
    else add(s,'narrator','An old price list hangs beside the stalls. Starflowers cost 2 gold, bread costs 1, and a herbal tonic costs 3.');
  }else if(s.quest.resolved)add(s,'narrator','The shelves are freshly dusted. A polished bronze seal rests by the till.');
  else {clue(s,1);add(s,'narrator','The corner of a letter peeks out beneath the till. You can just make out the words “eight gold” and a crooked signature.');}
}
function sceneAction(s,id,a,raw,requests,random,action,mixed=false){
  const has=id&&present(s).includes(id);
  const say=(reply)=>answer(s,id,raw,reply,requests,{fixed:true,action});
  if(/^(?:i )?(?:look around|look about|survey|take in|check surroundings|look$|observe the|examine the room|explore|scan the)/.test(a)){
    if(s.place===playerHome(s.config)&&areaKey(s)==='main'&&sharesHome(s.config)&&!present(s).length)meet(s);
    arrival(s);discovery(s);
    if(placeKind(s.config,s.place)==='tavern'&&!s.quest.resolved&&present(s).includes('elara'))add(s,'narrator','A curl of red sealing wax lies on the counter. The stamp shows a pair of scales.');
    return;
  }
  const skillTask=action&&(
    /^(?:i )?(?:leap|jump over|climb|vault|dodge|balance on)\b/.test(a)?['Dexterity',2,12,'You find your footing and clear the obstacle.','Loose footing forces you back to where you started.']:
    /^(?:i )?(?:sneak|creep|slip past|hide behind)\b/.test(a)?['Dexterity',1,13,'You slip quietly out of sight.','A sudden sound gives you away.']:
    /^(?:i )?(?:force open|break down|lift the heavy|push aside|shove aside|pry apart)\b/.test(a)?['Strength',2,13,'The obstruction gives way.','It won’t budge. You take a moment to recover.']:
    /^(?:i )?(?:bluff|negotiate|haggle|plead my case)\b/.test(a)&&has?['Persuasion',1,12,'The other person pauses to consider your case.','Your argument falls flat.']:null);
  if(skillTask){
    const [name,bonus,dc,yes,no]=skillTask;
    const ok=check(s,name,bonus,dc,random),text=ok?yes:no;
    add(s,'narrator',text);
    if(name==='Persuasion'){
      adjust(s,id,ok?3:-1);return say(ok?'“That’s a fair point. Let me think it over.”':'“I’m going to need a better reason than that.”');
    }
    if(!ok||!/out of sight/.test(yes))for(const other of present(s))memory(s,other,'Traveler attempted to '+a.slice(0,210)+'. '+text);
    return;
  }
  if(action&&/\b(eat|use|drink|consume)\b/.test(a)&&/bread|tonic|potion/.test(a))return use(s,/bread/.test(a)?'bread':'tonic');
  if(action&&/^(?:i )?(?:buy|purchase|get|pick up) (?:a |some |an )?(?:starflower|flower|bread|tonic|herbal tonic)/.test(a)){
    if(placeKind(s.config,s.place)!=='market'){
      const market=spots[roleKey(s.config,'market',currentTown(s))];
      return add(s,'narrator',market?'You can buy those at '+market.name+'.':'Add a shop or market in Places & scenery to buy supplies.',{literal:true});
    }
    const k=/flower/.test(a)?'flower':/bread/.test(a)?'bread':'tonic',price={bread:1,flower:2,tonic:3}[k];
    if(s.coins<price)return add(s,'event','Not enough gold.');
    s.coins-=price;grant(s,k);return add(s,'event',items[k].name+' added to your pack   ·   −'+price+' gold');
  }
  // A player checking a watch or picking up a cup hasn't elected to
  // search for clues. In authored worlds reserve the roll for investigation.
  const investigateSpot=s.config.atlas&&s.quest.free?
    /^(?:i )?(?:search|investigate|rummage|look (?:for (?:clues?|evidence)|under)|(?:inspect|examine|check) (?:the )?(?:room|area|site|surroundings|clues?|evidence))\b/.test(a):
    /\b(search|investigate|inspect|open|unlock|check|examine|use|look for|look under|pick|pry|break into|rummage)\b/.test(a);
  if(action&&investigateSpot&&!/\b(eyes|door|bag|inventory)\b/.test(a))return search(s,random);
  if(action&&/^(?:i )?(?:work(?: (?:a |the |my |another |one )?(?:shift|hour|job|overtime|here)\b| (?:for|at|until)\b|$)|earn (?:some )?gold|help unload)/.test(a)){
    delete s.pastime;
    advance(s,59);s.coins+=3;add(s,'event','One hour of work   ·   +'+formatMoney(s.config,3),{literal:true});
    if(s.config.atlas)return add(s,'narrator','An hour of work is done. Your earnings are in your pocket.');
    return add(s,'narrator',s.place==='docks'?'The last crate lands on the jetty. A deckhand counts three coins into your hand.':placeKind(s.config,s.place)==='market'?'A fruit seller pays you for an hour of sorting apples.':'The kitchen pays you for an hour of washing up.');
  }
  if(id&&!has)return add(s,'narrator',cast[id].name+' isn’t here. Try asking someone where to find them.');
  if(action&&/\b(steal|pickpocket|punch|attack|hit|swing|fight|kick|slap|strike|stab|throw .* at|draw .*sword)\b/.test(a)&&has){
    const steal=/steal|pickpocket/.test(a);
    const success=check(s,steal?'Sleight of hand':'Melee',2,id==='marcus'?15:12,random);
    if(steal&&success){
      const amount=Math.min(2,walletAmount(s,id));
      if(!transfer(s,id,'player',amount))return add(s,'narrator','You find no money to take.');
      return add(s,'narrator','You pocket '+formatMoney(s.config,amount)+'. '+cast[id].name+' seems none the wiser.',{literal:true});
    }
    adjust(s,id,-18,-12,30);note(s,'A confrontation with '+cast[id].name+' soured your relationship.');
    if(!success){s.hp=Math.max(0,s.hp-3);add(s,'event','−3 health');}
    say(success?'“Back off!” '+cast[id].name+' stumbles out of reach, watching your hands.':'“What are you doing?” '+cast[id].name+' shoves you hard against a post.');
    if(!s.hp){
      const lost=Math.min(3,s.coins);s.coins-=lost;advance(s,120,false);s.hp=5;delete s.pastime;s.place=roleKey(s.config,'tavern',currentTown(s))||startKey(s.config);delete s.room;observe(s);
      add(s,'narrator','You come to at '+spots[s.place].name+' two hours later. Someone has bandaged your head. The healer took '+formatMoney(s.config,lost)+'.',{literal:true});arrival(s);
    }
    return;
  }
  if(action&&/\b(give|hand|present|offer|gift)\b.*flower/.test(a)&&has){
    if(!s.bag.flower)return add(s,'event','Buy a starflower in Market Square first.');
    grant(s,'flower',-1);adjust(s,id,9,9);note(s,'You gave '+cast[id].name+' a starflower.');
    return say('A surprised smile. “For me? I’ll keep it safe.”');
  }
  if(!s.quest.free&&action&&/\b(show|give|present|hand|offer|return|share|prove|pay|settle|clear|cover)\b/.test(a)&&/debt|8 gold|eight gold|receipt|proof|payment|pay darius/.test(a)){
    if(!has||!['elara','darius'].includes(id))return add(s,'narrator','You need to find Elara or Darius to settle the account.');
    if(s.quest.resolved)return say('“It’s already settled. Thank you.”');
    const paid=/pay|settle|cover/.test(a)&&!/receipt|proof/.test(a);
    if(paid&&s.coins<8)return add(s,'event','You need 8 gold. You can work for an hour to earn 3.');
    if(!paid&&!s.bag.receipt)return add(s,'event','You haven’t found the receipt yet.');
    return say(settle(s,id,paid));
  }
  if(placeKind(s.config,s.place)==='tavern'&&/\b(drink|whisk[e]?y|beer|ale|wine|cider|mead|water|the usual|pint|glass of|a round)\b/.test(a)&&!/\b(what|why|where|who|don'?t|no|without|trouble|letter|rather|not)\b/.test(a)&&(!id||id==='elara')){
    if(!has)return add(s,'narrator','Nobody is behind the bar just now.');
    const cost=s.bag.token||a.includes('water')?0:1;
    if(s.coins<cost)return say('“Water’s always free.”');
    const drink=a.match(/\b(whisk[e]?y|beer|ale|wine|cider|mead|water)\b/)?.[0]||'cider';
    if(cost&&!transfer(s,'player',id,cost))return say('“Water’s always free.”');
    const gain=heal(s,1);adjust(s,id,1);
    add(s,'event',(cost?'−1 gold':'On the house')+(gain?'  ·  +1 health':''));
    return say('Elara pours a measure of '+drink+'. “'+(s.quest.resolved?'To friends who show up when it matters.':'To dry feet and better luck.')+'”');
  }
  if(!mixed&&!s.quest.free&&['elara','marcus','nia','darius'].includes(id)&&action&&/^(?:i )?(?:approach|walk (?:over )?to|sit (?:with|beside|by)|join|go (?:over )?to|talk to|greet|introduce myself to)\b/.test(a)&&has&&!/["“]|ask/.test(a)){
    if(s.people[id].anger>=15)return say('“Until I hear an apology, we have nothing to discuss.”');
    return say({elara:'“Got a minute? There’s something I could use your help with.”',marcus:'Marcus gives you a nod. “Is this about Elara? She’s been quiet all evening.”',nia:'“Need something delivered? Or are you after the post I brought in?”',darius:'“Are you here about the account, or do you wish to open one?”'}[id]);
  }
  if(action&&/^(?:i )?(?:sit|stand|lean|take a seat|pull up|walk over to the bar|take a sip|sip|watch|listen|stare|look at)\b/.test(a)&&!/[“"]|ask|say/.test(a)){
    if(has&&requests.viaModel&&!mixed&&(/\b(?:beside|with|toward|to|at|against|by|next to)\b/.test(a)||id===s.last)&&!/\b(?:look at (?:the )?(?:window|clock|sky|floor|menu|sign)|watch the rain)\b/.test(a)){
      return talk(s,id,raw,requests,true);
    }
    if(s.config.atlas)return;
    const seen=has?cast[id].name+' catches your eye for a moment. ':'';
    return add(s,'narrator',seen+(s.config.atlas?spots[s.place].scene:{tavern:'A knot of pine cracks in the fire. Near the door someone shakes the rain from a cloak.',market:'Coins ring on the wood of a stall. Somewhere under the awnings a child laughs.',docks:'The river slaps softly at the planks. A length of blue rope trails into the water.'}[s.place]));
  }
  if(!has&&s.config.atlas&&action&&!mixed)return;
  if(!has)return add(s,'narrator','There’s no one close enough to respond. You could explore, wait or head to another part of town.');
  talk(s,id,raw,requests,action&&!mixed);
}

// Apply a complete turn to a copy. A failed or interrupted AI request never has
// to run the clock, inventory changes, or random checks a second time.
export function play(prev,{text='',mode='say',target=null,sms=null,show=null,lead=null,routeKey=null,residentId=null,incident=null,payment,thread=null,customMove=null,campaign=null},random=Math.random,viaModel=false){
  activate(prev.config);
  if(sms){
    if(!canUsePhone(prev)||!validText(prev.config,sms)||!hasNumber(prev,sms.id))throw Error('That text can’t be sent right now.');
    // Resolve the room first, including any roll. Only the actual recipient
    // gets the text. A roll preview never delivers or charges a second time.
    const result=play(prev,{text,mode,target,incident,payment,customMove},random,viaModel),next=result.s;
    const originalTurn=next.turn;
    next.turn=Math.max(prev.turn+1,originalTurn);
    const physical=prev.place===next.place&&areaKey(prev)===areaKey(next)&&!next.trip&&
      present(prev).includes(sms.id)&&present(next).includes(sms.id)?interpret(text.slice(0,2500),mode).actions.join(' '):'';
    sendText(next,sms,result.requests,answer,dialoguePrompt,physical);
    const remote=result.requests.at(-1);
    if(remote?.channel==='text')notePlace(next,remote.row,false);
    if(next.time===prev.time&&!next.trip&&!next.invite&&!result.activityHandled)advance(next,exchangeMinutes(next,sms.text));
    observe(next);
    return result;
  }
  const s=snapshot(prev),requests=[];
  // Never create a fallback message, SMS notification or NPC memory for a pending model turn.
  useModel(s,viaModel);
  if(viaModel)Object.defineProperty(requests,'viaModel',{value:true});
  if(s.invite)return {s,requests};
  const move=campaign||(!lead&&!show&&!customMove&&!incident&&!thread&&!routeKey&&!residentId&&!target&&campaignCommand(s,text,mode));
  if(move){
    campaignAction(s,move,random);
    return {s,requests,change:{storyLabel:text.slice(0,65)}};
  }
  // A voluntary next beat costs one character turn. It contains no
  // invented player dialogue or action, and never runs from a timer.
  if(lead?.groupId){
    s.turn++;askGroup(s,lead,requests);
    return {s,requests};
  }
  if(lead?.delayed||lead?.callback){
    s.turn++;
    continuePhone(s,lead,requests,answer,dialoguePrompt);
    advance(s,exchangeMinutes(s));observe(s);return {s,requests};
  }
  if(lead&&!lead.channel&&!lead.outreach&&!s.phone?.active&&inDanger(s)){
    characterBeat(s,lead,requests);observe(s);
    return {s,requests,group:!!lead.group};
  }
  if(lead?.group){
    const {id}=lead;
    const {exchange,circle}=takeFloor(s,id);
    answer(s,id,'',viaModel?'':groupLine(s,id,exchange),requests,{initiative:true,side:true,motivation:exchange.role});
    const r=requests[0];r.exchange=exchange;r.circle=circle;
    r.prompt=dialoguePrompt(s,r);
    return {s,requests,group:true};
  }
  if(lead){
    const {id,channel=null}=lead;
    const cue=lead.outreach?currentContact(s,present(s)):null;
    if(lead.outreach&&(!cue||cue.id!==id||cue.channel!==channel||cue.at!==lead.at))throw Error('That moment has passed.');
    const reason=cue?motivation(s,cue):undefined;
    const opening=cue&&!viaModel?openingWords(s,cue,meetingNow(s,id)?.at):'';
    if(cue&&channel==='call'&&!acceptIncoming(s,id,cue.promise))throw Error('The call cannot connect right now.');
    const call=connected(s);
    const allowed=channel==='text'?canUsePhone(s)&&hasNumber(s,id):
      channel==='call'?call?.mode==='call'&&call.id===id:
      channel===null&&!call&&!s.trip&&present(s).includes(id);
    if(!viaModel&&!cue||!allowed||s.pending||s.pendingCheck)throw Error('Choose an available character and dialogue model.');
    s.turn++;
    const line=opening&&channel!=='text'?'“'+opening+'”':opening;
    if(!viaModel&&channel==='text')followThrough(s,id,'text','npc',cue.promise);
    answer(s,id,'',line,requests,{initiative:true,channel,quiet:!!channel,motivation:reason,questionTopic:cue?.question});
    if(cue?.promise)requests[0].contactPromise=cue.promise;
    if(cue){
      requests[0].outreachReason=cue.reason;
      if(!viaModel)deliveredContact(s,id,cue.reason);
    }
    requests[0].prompt=dialoguePrompt(s,requests[0]);
    advance(s,exchangeMinutes(s));observe(s);
    return {s,requests};
  }
  if(residentId!==null){
    const id=approachResident(s,residentId);
    if(!id)throw Error('That person is no longer available here.');
    s.turn++;
    if(viaModel){
       talk(s,id,'I walk over to say hello.',requests,true);
       for(const r of requests)r.prompt=dialoguePrompt(s,r);
    }
    advance(s,1);observe(s);return {s,requests};
  }
  if(show){
    if(!showText(s,show.key,show.id,requests,answer,dialoguePrompt))throw Error('Choose an available person nearby.');
    observe(s);return {s,requests};
  }
  const parsed=interpret(text.slice(0,2500),mode);
  const {visible,thoughts}=parsed;
  const action=parsed.mode==='do';
  const finish=()=>{observe(s);return {s,requests};};
  if(action&&!s.trip&&!(inDanger(s)&&aside(visible)))observeBody(s,present(s),'player',parsed.actions,target||s.last);
  if(!connected(s)&&action&&canUsePhone(s)&&!inDanger(s)&&!sms&&!routeKey){
    const start=actionCall(s,parsed.actions);
    if(start&&dial(s,start.guest,viaModel)){
      if(!connected(s)||!parsed.spoken.length&&!start.invite){
        s.turn++;return finish();
      }
      // A narrated invitation is shown as the player's original action.
      // Only the invitation reaches the phone, never their thoughts.
      if(start.invite&&!parsed.spoken.length)parsed.invited=start.invite;
    }
  }
  if(connected(s)){
    finishContactTurn(s,parsed,requests,answer,dialoguePrompt);
    for(const r of requests)notePlace(s,r.row,false);
    return finish();
  }
  if(!visible){
    if(thoughts.length)add(s,'thought',thoughts.join(' '));
    return finish();
  }
  const mixed=action&&parsed.spoken.length>0;
  const raw=canonical(action?parsed.actions.join(' '):visible);
  const a=raw.toLowerCase().replaceAll('’',"'").replace(/[.!]+$/,'').trim();
  s.turn++;
  const userRow=add(s,'you',visible,{action,segments:parsed.segments,target:target&&present(s).includes(target)?target:null});
  if(s.trip){onRoad(s,userRow,requests);return finish();}
  if(action&&thread){playThread(s,thread,check,random);return finish();}
  if(customMove&&!inDanger(s))throw Error('That incident has ended.');
  if(!routeKey&&inDanger(s)){
    // Keep actual travel and world commands, but let the room take
    // priority over ordinary quests, shop purchases and idle chatter.
    const acts=parsed.actions.join(' ');
    const destination=action&&/^(?:i )?(?:walk|head|return|visit|go|travel|move|run|enter|step|ride|fly|drive|sail|leave|teleport)\b/.test(a)&&
      (namedDestination(s,acts)?.key||nearbyDestination(s,spots,a)||homeReference(s.config,acts,target)?.key);
    const command=action&&(destination||roomMove(s,acts)||/^(?:i )?(?:roll\b|sleep\b|rest\b|(?:wait|pass time|skip|stay)\b.*\b(?:hours?|minutes?|mins?|dawn|morning|midnight|noon|dusk|sunset|[0-9]+:\d+)\b|cast\b|conjure\b|summon\b|use my powers|transform\b|shift (?:into|back)|reveal my (?:true|dragon|real) form|spread my wings|breathe fire|shapeshift|change form|revert to|heal myself|eat (?:a |my )?(?:bread|tonic)|(?:drink|use) (?:a |my )?(?:potion|tonic))/.test(a));
    if(!command||customMove||incident){
       incidentTurn(s,{parsed,target,incident,payment,customMove,raw:a},requests,check,random);
       return finish();
    }
  }
  // A tap on a map card already names an exact place. Don't reinterpret
  // labels such as "Garden House" or "May's flat" as movement dialogue.
  if(routeKey&&action&&s.config.atlas&&Object.hasOwn(spots,routeKey)){
    prepareForTrip(s,['player'],routeKey,s.config.atlas.transport);
    travel(s,routeKey,()=>meet(s,visible,false));return finish();
  }
  if(action&&atDoor(s)&&/^(?:i )?(?:knock(?:s|ed|ing)?(?: (?:on|at) (?:the |her |his |their )?(?:front )?door)?|ring (?:the )?(?:door ?bell|buzzer))\b/i.test(a)){
    knock(s);
    if(mixed&&present(s).includes(s.last)){
      talk(s,s.last,parsed.spoken.join(' '),requests);
      for(const r of requests){r.prompt=dialoguePrompt(s,r);notePlace(s,r.row);}
    }
    return finish();
  }
  // A movement command addresses the origin only if words precede the
  // movement. Never carry its audience across a doorway.
  const moving=action&&roomMove(s,parsed.actions.join(' '));
  const words=parsed.spoken.join(' ');
  const firstVisible=parsed.segments.find(x=>x.kind!=='think');
  const addressBefore=mixed&&firstVisible?.kind==='say';
  const speakBeforeLeaving=()=>{
    if(!addressBefore)return;
    speakAtHome(s,parsed,false);
    const speaker=targetOf(s,canonical(words),target);
    if(speaker&&present(s).includes(speaker)){
      talk(s,speaker,words,requests);
      for(const r of requests){r.prompt=dialoguePrompt(s,r);r.departed=true;}
      if(farewell(words))partWays(s,speaker);
    }
  };
  if(moving){
    speakBeforeLeaving();
    if(!moveRoom(s,moving))add(s,'event','You’re already here.');
    if(mixed&&!addressBefore){
      speakAtHome(s,parsed,false);
      const speaker=targetOf(s,canonical(words),null);
      if(speaker&&present(s).includes(speaker)){
        talk(s,speaker,words,requests);
        for(const r of requests)r.prompt=dialoguePrompt(s,r);
      }else add(s,'narrator','No one close by answers.');
    }
    return finish();
  }
  const door=action&&/^(?:i )?(open|close|shut) (?:the |my |this )?(?:room |bedroom )?door$/i.exec(a);
  if(door&&!mixed&&operateDoor(s,door[1]==='open'?'open':'closed')){
    advance(s,1);return finish();
  }
  const activeCommand=action&&s.config.atlas&&pastimeCommand(s,parsed.actions.join(' '));
  if(activeCommand){
    const companion=target||s.last;
    if(activeCommand.type==='begin')activeCommand.participants=watchParty(s,visible,companion);
    if(activityCommand(s,activeCommand)){
       if(mixed){
         const other=targetOf(s,canonical(words),target)||Object.keys(s.pastime?.companions||{})[0];
         if(other&&present(s).includes(other)){
            talk(s,other,visible,requests,true);
            for(const r of requests){r.prompt=dialoguePrompt(s,r);notePlace(s,r.row);}
         }
       }
       return {...finish(),activityHandled:true};
    }
  }
  if(door&&mixed&&!addressBefore)operateDoor(s,door[1]==='open'?'open':'closed');
  const hearing=speakAtHome(s,parsed,!target&&!moving&&!door);
  if(door&&mixed&&addressBefore)operateDoor(s,door[1]==='open'?'open':'closed');
  if(hearing?.joined){
    answer(s,hearing.joined,words,'“'+hearing.line+'”',requests,{fixed:!requests.viaModel});
    for(const r of requests){r.prompt=dialoguePrompt(s,r);notePlace(s,r.row);}
    return finish();
  }
  if(hearing?.called){
    add(s,'narrator','You wait a moment. No one comes in.',{literal:true});
    advance(s,1);return finish();
  }
  if(inviteTurn(s,userRow,target,requests))return finish();
  if(action&&clothingTurn(s,userRow)){
    const speaker=targetOf(s,canonical(visible),target);
    if(mixed&&speaker&&present(s).includes(speaker)){
      talk(s,speaker,visible,requests);
      for(const r of requests){r.prompt=dialoguePrompt(s,r);notePlace(s,r.row);}
    }
    return finish();
  }
  if(action&&!mixed&&userRow.placeOffer&&/\b(go|visit|walk|drive|head|travel|fly|run|ride|return|step|enter)\b/.test(a))return finish();
  if(action&&!s.trip&&/\b(?:investigate|examine|follow|look into|trace|explore) (?:my |the )?(?:unusual signs|origins|family secret|true nature|hidden nature|identity clues?)\b/.test(a)&&investigate(s,'player'))return finish();
  if(missionTurn(s,action?parsed.actions.join(' '):visible,check,random,action))return finish();
  if(action){
    const guest=/^(?:i )?wait (?:here )?(?:for|until) (?!\d)[^.!?]{1,86}$/.test(a)&&nextVisitor(s);
    if(guest&&(!/\b(?:seconds?|minutes?|hours?|days?)\b/.test(a))&&
       (a.includes(guest.id)||a.includes(labelFor(s,guest.id).toLowerCase().split(' ')[0])||/\b(?:them|her|him|the guest|my friend|the visitor)\b/.test(a))){
      skip(s,guest.a.arrival-s.time,false);return finish();
    }
    const duration=parseWait(a,s.time);
    if(duration){skip(s,duration,/\b(rest|sleep|nap)\b/.test(a));return finish();}
    if(/^(?:i )?roll\b/.test(a)){
      const sides=Number(a.match(/\bd(\d+)/)?.[1]||20);
      if(![4,6,8,10,12,20,100].includes(sides)){add(s,'event','Try a d4, d6, d8, d10, d12, d20 or d100.');return finish();}
      const die=1+Math.floor(random()*sides);
      add(s,'roll','d'+sides+'   ·   You rolled '+die,{die,sides,rolledOn:s.turn});return finish();
    }
    const directed=s.config.atlas&&namedDestination(s,parsed.actions.join(' '))?.key;
    const ref=homeReference(s.config,parsed.actions.join(' '),targetOf(s,canonical(visible),target));
    if(ref?.unmapped&&/\b(walk|head|return|visit|go|travel|move|run|enter|ride|fly|teleport)\b/.test(a)&&!laterPlan(visible)){
      add(s,'event','Choose a home in Places & scenery and assign the resident. Use their full name if two people share a name.',{literal:true});
      return finish();
    }
    const to=ref?.key||directed||nearbyDestination(s,spots,a);
    if(to&&to!==s.place&&!laterPlan(visible)&&/\b(walk|head|return|visit|go|travel|move|run|back|enter|step|ride|fly|drive|sail|make my way|leave|teleport)\b/.test(a)){
      speakBeforeLeaving();
      prepareForTrip(s,['player'],to,s.config.atlas?.transport);
      travel(s,to,()=>meet(s,parsed.actions.join(' '),seeksContact(a)));
      if(!mixed||addressBefore)return finish();
      target=null;
    }else if(s.config.atlas&&seeksContact(a)&&canMeet(s)){
      const known=present(s);
      const person=meet(s,parsed.actions.join(' '),true);
      if(!person)return finish();
      if(!known.includes(person)&&!mixed){
        if(requests.viaModel){
          talk(s,person,visible,requests,true);
          for(const r of requests)r.prompt=dialoguePrompt(s,r);
          advance(s,1);
        }
        return finish();
      }
      target=person;
    }
  }

  const here=present(s);
  let id=targetOf(s,canonical(visible).replaceAll('*',''),target);
  if(!target&&placeKind(s.config,s.place)==='tavern'&&here.includes('elara')&&/\b(order|ale|whisk[e]?y|beer|cider|mead|drink|wine|the usual)\b/.test(a)&&!ids.some(x=>a.includes(x)))id='elara';
  if(!target&&/receipt|pay.*debt/.test(a)&&!ids.some(x=>a.includes(x))&&/give|show|present|hand|offer|pay|settle/.test(a))id=here.find(key=>['elara','darius'].includes(key))||id;
  const magicalReply=(speaker,text,quiet=false)=>answer(s,speaker,visible,text,requests,{fixed:true,action,quiet});
  if(useMagic(s,a,id,check,random,action,magicalReply)){
    for(const r of requests)r.prompt=dialoguePrompt(s,r);
    return finish();
  }
  // Run the action first even when the player speaks in the same message.
  // A visible effect belongs to the narrator, then the listener can respond.
  sceneAction(s,id,a,visible,requests,random,action,mixed);
  if(mixed&&!requests.length&&id&&present(s).includes(id)){
    // An action can consume resources or succeed before a greeting in the same message.
    talk(s,id,visible,requests,false);
  }
  if(requests.length===1)startGroup(s,requests[0]);
  for(let r of requests)r.prompt=dialoguePrompt(s,r);
  if(id&&requests.length&&farewell(visible)){
    requests.forEach(r=>{r.departed=true;});
    partWays(s,id);
  }
  advance(s,s.time===prev.time?exchangeMinutes(s,visible):1);
  for(const r of requests)notePlace(s,r.row);
  return finish();
}

export function suggestions(s){
  if(s.trip||s.invite||connected(s))return [];
  const here=present(s),q=s.quest,tips=[];
  const tip=(label,text,icon='chat',mode='do',target=null)=>tips.push({label,text,icon,mode,target});
  if(s.pastime){
    const q=s.pastime,id=here.find(id=>participating(s,id));
    if(id)tip('Ask how it’s going','How are you liking this so far?','chat','say',id);
    tip(q.paused?'Resume':'Pause',q.paused?'Resume':'Pause','hourglass');
    if(!q.paused&&remaining(s)>10&&tips.length<2)tip('Continue 10 min','Skip ahead 10 minutes','clock');
    tip('Finish · '+remaining(s)+' min','Finish','check');
    return tips;
  }
  if(atDoor(s)){
    const host=here.find(id=>homeOf(s.config,id)===s.place);
    if(!host)tip('Knock','Knock on the door','pin');
    else tip('Ask to come in','May I come in?','chat','say',host);
    if(!here.length)tip('Wait 5 minutes','Wait 5 minutes','hourglass');
    tip('Look around','Look around','eye');
    return [...tips,...questMoves(s)].slice(0,3);
  }
  const taker=here.find(id=>['elara','darius'].includes(id));
  if(!q.resolved){
    if(s.bag.receipt&&taker)tip('Show receipt','Show the receipt to '+cast[taker].name,'scroll','do',taker);
    const box=storyKey(s.config,'docks'),host=storyKey(s.config,'tavern');
    if(s.place===box&&!s.bag.receipt){
      if(here.includes('nia')&&!s.bag.key)tip('Ask for the key','Can I have the key to the box?','key','say','nia');
      tip(s.bag.key?'Unlock the box':'Search the box','Open the brass box','search');
    }
    if(here.includes('elara')&&!q.stage)tip('Ask about the letter','What’s in the letter?','chat','say','elara');
    if(here.includes('marcus')&&q.stage===1)tip('Ask '+cast.marcus.name,'What do you know about the receipt?','chat','say','marcus');
    if(q.stage>=2&&!s.bag.receipt&&s.place!==box)tip('Go to '+(s.config.atlas?spots[box].name:'the docks'),'Walk to '+(s.config.atlas?spots[box].name:'the docks'),'map');
    if(s.bag.receipt&&!taker&&s.place!==host)tip('Go to '+(s.config.atlas?spots[host].name:'the tavern'),'Walk to '+(s.config.atlas?spots[host].name:'the tavern'),'map');
    if(taker&&q.stage>0&&!s.bag.receipt)tip('Pay the debt · '+formatMoney(s.config,8),'Pay the debt','coins','do',taker);
  }
  if(placeKind(s.config,s.place)==='tavern'&&here.includes('elara'))tip('Order a drink','Order a drink','cup','do','elara');
  if(placeKind(s.config,s.place)==='market')tip('Buy a flower · '+formatMoney(s.config,2),'Buy a flower','flower');
  if(q.free&&here.length){
    const id=here.includes(s.last)?s.last:here[0];
    if(s.people[id].confessed){tip('Accept the date','Yes, I feel the same.','heart','say',id);tip('Stay friends','Let’s stay friends.','chat','say',id);}
    else if(!knownToPlayer(s.people[id]))tip('Ask their name','What should I call you?','chat','say',id);
    else if(!s.usingModel&&!s.people[id].met)tip('Get to know '+labelFor(s,id),'Tell me about yourself.','chat','say',id);
  }
  // When a conversation is underway the composer offers controls.
  // Keep story decisions, but don't repeatedly suggest the same player lines.
  if(q.free&&s.usingModel&&here.length)return [...questMoves(s),...tips].slice(0,3);
  if(q.resolved&&here.length)tip('Share a joke','Tell a joke','chat','do',here.includes(s.last)?s.last:here[0]);
  if(q.free&&s.config.atlas){
    const a=s.config.atlas,home=s.place===playerHome(s.config);
    if(!here.length&&canMeet(s)&&(!home||sharesHome(s.config)))tip(home?'Find my housemate':'Meet someone','Meet someone new','group');
    if(s.scene?.kind==='local'&&!s.discovery){
      if(s.place===a.lead.at)tip('Investigate','Look around','search');
      else tip('Visit '+spots[a.lead.at].name,'Go to '+spots[a.lead.at].name,'map');
    }else if(!here.length){
      const tavern=roleKey(s.config,'tavern',currentTown(s));
      if(tavern&&s.place!==tavern)tip('Visit '+spots[tavern].name,'Go to '+spots[tavern].name,'map');
    }
  }
  if(!here.length)tip('Wait an hour','Wait 1 hour','hourglass');
  tip('Look around','Look around','eye');
  if(tips.length<3&&s.config.magic)tip('Cast a spell','Cast a light spell','spark');
  if(tips.length<3)tip('Work for 1 hour','Work for an hour','coins');
  return [...questMoves(s),...tips].slice(0,3);
}

// Preview an action on a disposable copy. A skill check suspends it BEFORE
// drawing any random number. Only resolveCheck commits time or consequences.
class CheckRequired {
  constructor(spec){this.spec=spec;}
}
export function stageTurn(s,turn,random=Math.random,viaModel=false){
  if(s.pendingCheck)throw new Error('Finish or cancel this check first.');
  if(s.config.dice&&s.config.dice!=='ask')return play(s,turn,random,viaModel);
  try{
    return play(s,turn,spec=>{if(spec)throw new CheckRequired(spec);return random();},viaModel);
  }catch(signal){
    if(!(signal instanceof CheckRequired))throw signal;
    const pendingCheck={...signal.spec,turn:{text:turn.text,mode:turn.mode||'say',target:turn.target||null,...(turn.campaign?{campaign:turn.campaign}:{}),...(turn.incident?{incident:turn.incident}:{}),...(turn.customMove?{customMove:{...turn.customMove}}:{}),...(turn.thread?{thread:turn.thread}:{}),...(turn.sms?{sms:{...turn.sms}}:{})}};
    return {s:{...s,pendingCheck},requests:[],waiting:true};
  }
}
export function resolveCheck(s,value=null,random=Math.random,viaModel=false){
  const q=s.pendingCheck;if(!q)throw new Error('No roll is pending.');
  if(value!=null&&(!Number.isInteger(value)||value<1||value>20))throw new Error('Enter a whole number from 1 to 20.');
  const before={...s};delete before.pendingCheck;
  let drawn=false;
  const result=play(before,q.turn,spec=>{
    if(!spec||spec.campaignMove!==q.campaignMove||spec.title!==q.title||spec.bonus!==q.bonus||spec.dc!==q.dc||drawn)throw new Error('The action changed. Cancel and try again.');
    drawn=true;
    return value===null?random():(value-.5)/20;
  },viaModel);
  if(!drawn)throw new Error('This move no longer needs a roll. Tap Cancel action to review and send it again.');
  return {...result,before};
}
