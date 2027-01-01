import {storyFor,inspection,problemSkill,approachFor} from './incident-stories.js';
import {witnessesHere,seenMove,hasMove,shortName,asksPrice} from './incident-cast.js';
import {present} from './world.js';
import {knownToPlayer} from './connections.js';
import {confidential} from './knowledge.js';
import {aidIntent,waitingForSignal,lastCallOffer,shortAnswer} from './incident-aid.js';

const norm=t=>t.toLowerCase().replaceAll('’',"'").trim();
export const aside=visible=>confidential(visible)||/\b(?:whisper\w*|murmur\w*|privately|in private|under my breath|in (?:her|his|their) ear|pull \S+ aside|between us)\b/i.test(visible)||
 /\b(?:quietly (?:ask|say|speak|tell|reply|explain|warn)|(?:ask|say|speak|tell|reply|explain|warn)\b.{0,16}quietly)\b/i.test(visible);
const escape=t=>t.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
function mentioned(s,ids,text,direct){
 const found=new Set();
 for(const id of ids){
   const c=s.config.cast[id];
   const aliases=[c.role];
   if(knownToPlayer(s.people[id]))aliases.push(c.name,c.name.split(/\s/)[0]);
   if(id===s.incident.actor)aliases.push(s.incident.role,s.incident.role?.split(' ').at(-1));
   for(const name of aliases.filter(Boolean)){
     if(name.length<2)continue;
     const before=direct?'(?:^(?:(?:hey|please|listen|wait|look|okay)[, ]+)?|\\b(?:to|towards?|at|ask|signal|tell|warn|call|address|face|whisper|nod to|motion to|speak to) (?:the )?|,\\s*)':'(?:^|[^\\p{L}\\p{N}])';
     if(new RegExp(before+escape(name)+'(?![\\p{L}\\p{N}])','iu').test(text))found.add(id);
   }
 }
 return found.size===1?[...found][0]:null;
}
export function listener(s,parsed,target){
 const x=s.incident,here=present(s);
 const spoken=parsed.spoken.join(' '),action=parsed.actions.join(' ');
 if(aside(parsed.visible)&&target){
    if(!here.includes(target))throw Error('That person is no longer close enough to hear you.');
    return target;
 }
 const marked=mentioned(s,here,spoken,true)||mentioned(s,here,action,true);
 if(marked)return marked;
 if(target&&here.includes(target))return target;
 if(aside(parsed.visible)&&here.length>1){
   const named=mentioned(s,here,action,false);
   if(!named)throw Error('Choose the person who can hear this whisper. Tap a name in the incident.');
   return named;
 }
 if(/\b(?:everyone|you both|all of you|anyone|somebody|someone)\b/i.test(spoken)&&/\b(?:call|get|help|guard|police)\b/i.test(spoken)){
    const helper=witnessesHere(s,here)[0];if(helper)return helper;
 }
 return x.actor&&here.includes(x.actor)?x.actor:here.includes(s.last)?s.last:witnessesHere(s,here)[0];
}

function callOffer(s,replying=false){
 const offer=lastCallOffer(s,replying);
 if(offer&&present(s).includes(offer.who)&&!hasMove(s.incident,'aid')&&!seenMove(s,'aid',offer.who))return offer;
}
export function answerCallOffer(s,parsed,target){
 if(parsed.actions.length&&!aside(parsed.visible))return;
 const answer=shortAnswer(parsed.spoken.join(' '));
 if(!answer)return;
 const offer=callOffer(s,true);
 if(!offer||target&&target!==offer.who)return;
 const named=mentioned(s,present(s),parsed.actions.join(' '),false);
 if(named&&named!==offer.who)return;
 return {id:offer.who,intent:answer,quiet:!!offer.privatePart};
}

export const approaches={resolve:'Settle the situation',edge:'Create an opening',escape:'Get clear'};
export const skills={Insight:'Insight',Persuasion:'Persuasion',Dexterity:'Dexterity',Strength:'Strength','Sleight of hand':'Sleight of hand',Melee:'Melee'};
export const validPlan=m=>m&&Object.hasOwn(approaches,m.goal)&&Object.hasOwn(skills,m.skill)&&
 ['success','miss'].every(k=>m[k]==null||typeof m[k]==='string'&&m[k].length<=210&&!/[()]/.test(m[k]));
// An action carries intent. Speech can influence people but does not itself
// transfer funds, cast a spell or make anyone run. Never inspect thoughts.
const hypothetical=/^(?:(?:i|we) )?(?:don['’]?t|do not|never|won't|won’t|can't|cannot|would|could|might|should|want to|wish|start to think|imagine|if|unless|pretend|think|wonder|refuse|consider|plan|decide whether|ask|tell|say|whisper|talk about|suggest|discuss|promise|avoid|debate|remember|hope)\b|\b(?:instead of|as if|without|unless|about whether|if|not going to|not to|do not|doesn't|don't|won't)\b/;
const calm=/\b(?:we can (?:talk|work|sort|figure|fix)|nobody (?:needs|has)|no one (?:needs|has)|i (?:don.t|won.t) (?:hurt|follow|chase)|it.s (?:okay|ok|alright|all right)|take (?:a )?breath|calm down|take it easy|let.s talk|easy there|put (?:that|it|the (?:knife|weapon)) down|lower (?:it|the|your)|drop (?:it|the|your)|i understand|i can help|let me help)\b/;
const offer=/\b(?:what (?:do|would) you (?:need|want)|i (?:can|could|will) (?:give|offer|lend|help|pay|buy)|i.ll (?:give|pay|help)|i (?:have|don.t have|don.t carry)|no (?:cash|money)|nothing on me)\b/;
const danger=/\b(?:kill you|hurt you|make you (?:pay|regret)|or else|you.re dead|bring it on)\b/;
// Remember the spoken part independently of the main action. These flags
// steer the conversation and suggestions only, never a second roll.
export function spokenMoves(s,parsed,to){
 const x=s.incident,words=norm(parsed.spoken.join(' '));
 if(!words||!x.role||x.actor&&to!==x.actor||aside(parsed.visible))return [];
 const effects=[];
 if(/\?|^(?:why|who|what|which|when|where|how)\b/.test(words))effects.push('listen');
 if(danger.test(words)&&!/\b(?:not|never|no one|nobody|won't|wouldn't|don't|can't|would never)\b/.test(words))effects.push('push');
 else if(calm.test(words))effects.push('ease');
 if(asksPrice(words)||offer.test(words))effects.push('offer');
 if(/\b(?:why|what happened|what's wrong)\b/.test(words))effects.push('reasonAsked');
 return effects;
}
// Require a physical target for ambiguous verbs. "Take a step back from
// him" and "pull out my wallet for him" are not attempts to subdue him.
function contact(line){
 if(/^(?:disarm|tackle|restrain|grapple|subdue|overpower)\b/.test(line))return true;
 if(/^take (?:the |his |her |their )?(?:knife|blade|sword|weapon|wrist)\b/.test(line))return true;
 if(/^take (?:him|her|them) (?:down|by the (?:wrist|arm))\b/.test(line))return true;
 const move=/^(?:pin(?: down)?|wrestle|fight|attack|punch|strike|kick|hit|shove|grab|catch|block|deflect|parry|sweep|slam|intercept|knock|twist|snatch|force|push|pull|wrench|slap) (?:at |for |hold of |onto |down |away |back )?/.exec(line);
 if(!move)return false;
 const target=line.slice(move[0].length);
 if(/^(?:him|them|her)(?:$| (?:back|down|away|by|against|to|aside|in|and|from|off|out|with)\b)/.test(target))return true;
 const object=target.replace(/^(?:(?:the )?(?:attacker|robber|mugger|bandit|assailant|thief|man|woman)'s |the |a |his |her |their )/,'');
 return /^(?:raised |outstretched |armed |other |left |right |knife[- ]wielding )?(?:man|woman|knife|sword|weapon|blade|wrist|robber|attacker|assailant|bandit|arm|fist|thief|mugger)\b/.test(object);
}
// Movement of a hand, a wallet or a chair is not a dash for the door.
function escaping(line){
 if(/^(?:bolt|run|sprint|flee|escape)$|^pull .+? and run\b/.test(line))return true;
 if(/^move away\b/.test(line))return false;
 const movement=/^(?:dash|run|flee|sprint|duck|slip|dive|break|bolt|head|race|scramble|make a (?:dash|break)|sneak|move|rush) (?:quickly |straight |right |fast |safely |silently |carefully )?/.exec(line);
 if(!movement)return false;
 const direction=line.slice(movement[0].length).replace(/^(?:for|to|towards?|through|into|out of|to get|to reach|from) (?:the |an? |some |that |this |nearest |open |back |side |front ){0,3}/,'');
 return /^(?:exit|safety|out|away|past|outside|door(?:way)?|cover|clear|escape|it)\b/.test(direction);
}
function callForAid(line){
 const dial=line.replace(/^(?:take|pull|grab|raise|unlock|get|pick up)\b.{0,32}\b(?:phone|cell|radio|handset)\b.{0,30}\b(?:and|then) (?:i )?/,'');
 return /^(?:dial|phone|call|radio|summon|send for) (?:for |the |some |a |an )*(?:alarm|112|110|119|999|911|police|security|guards?|help|ambulance|emergency services)\b/.test(dial)||
   /^(?:sound|raise|activate|press|pull|trigger|set off) (?:the |an? )?(?:emergency |fire |panic )?(?:alarm|help button|panic button)\b/.test(line);
}
export function readAction(s,parsed,to,custom,answer){
 const x=s.incident,t=storyFor(x),quiet=aside(parsed.visible);
 const words=norm(parsed.spoken.join(' ')),threat=!!x.role;
 const others=quiet?[]:witnessesHere(s);
 const named=mentioned(s,others,parsed.actions.join(' '),false);
 const ally=named||(others.includes(to)?to:others[0]);
 if(custom){
    if(quiet)throw Error('A public action can’t include a whisper. Send these separately.');
    if(!validPlan(custom))throw Error('Check the skill, goal and visible outcome. Keep thoughts in your message.');
    return {code:'plan',skill:custom.skill,plan:custom};
 }
 if(quiet)return {code:'private'};
 const help=answer||aidIntent(words,waitingForSignal(x,to));
 if(others.includes(to)&&help==='ask'&&!hasMove(x,'aid')&&!seenMove(s,'aid',to)&&
    !parsed.actions.some(a=>/\b(?:run|flee|grab|hit|attack|step between|shield|disarm)\b/i.test(a)))return {code:'aid',ally:to};
 if(!threat){
    // Match what was actually sent. Edits never inherit the suggestion's
    // intent. In particular, looking at a clue should not solve the scene.
    const action=norm(parsed.actions.join(' ')).replace(/[.!]+$/,'').trim();
    if(action===norm(inspection(x)))return {code:'read'};
    if(action&&action===norm(x.task||t.task).replace(/[.!]+$/,'').trim())return {code:'solve',skill:problemSkill(x)};
 }
 const parts=parsed.actions.flatMap(a=>norm(a).replace(/“[^”]*”|"[^"]*"/gu,'').split(/[.;!]\s*/))
   .map(a=>a.replace(/^(?:(?:i|then|i'm|i am|try to|attempt to|slowly|carefully|gently|quickly|calmly|deliberately|cautiously|suddenly|quietly|silently|subtly|discreetly|instinctively|immediately|just|nervously|and|take a moment to) )+/,''))
   .filter(a=>a&&!hypothetical.test(a)&&!a.endsWith('?'));
 for(const line of parts){
   if(seenMove(s,'yield')&&/^(?:let (?:him|her|them|the .+?) (?:go|leave|pass)|accept (?:the|their|his|her) surrender|give (?:them|him|her) (?:space|room) to leave|stand down|step aside to let)/.test(line))
     return {code:'accept'};
   if((seenMove(s,'aid')||hasMove(x,'aid'))&&/^(?:wait|stay|hold|keep)\b.*\b(?:help|police|guards?|watch|ambulance|safe|rescue|arrive)/.test(line))return {code:'rescue'};
   if(/^((?:signal|motion|gesture|nod|wave|beckon|point|tip|make eye contact|catch|give)\b)/.test(line)&&ally&&
       (/\b(signal|motion|gesture|beckon|eye contact|nod|sign|glance|look|wink|point|wave)\b/.test(line)||help==='ask')){
      if(mentioned(s,others,line,false)||others.includes(to)||/\b(friend|companion|partner|others)\b/.test(line))
        return {code:(help||aidIntent(line))==='ask'&&!hasMove(x,'aid')&&!seenMove(s,'aid',ally)?'aid':'signal',ally};
   }
   const protecting=named||others.includes(to)||/\b(friend|partner|companion|him|her|them|everyone)\b/.test(line);
   if(ally&&protecting&&/^(?:(?:get|stand|step|move|put myself|place myself|position myself|slide|come) (?:in |myself )?(?:between|in front of)|shield |cover |protect |defend |guide .+ (?:behind|away)|(?:grab|pull|push|usher|tug) .+ (?:behind|away|to safety|back))/.test(line))
      return {code:'shield',ally};
   if(threat&&!seenMove(s,'yield')&&contact(line)&&!mentioned(s,others,line,false)){
      const weapon=/\b(?:disarm|knife|weapon|blade|sword|wrist)\b/.test(line);
      return {code:weapon?'disarm':'intercept',skill:/^(?:tackle|restrain|grapple|wrestle|pin|overpower)\b/.test(line)?'Strength':'Melee'};
   }
   if(escaping(line))return {code:'dash',skill:'Dexterity'};
   if(/^take (?:a |one )?(?:closer |better |good |second )?look\b/.test(line))return {code:'read'};
   if(!threat&&t.match?.test(line))return {code:'solve',skill:problemSkill(x)};
   if(!threat&&x.task&&line===norm(x.task))return {code:'solve',skill:problemSkill(x)};
   if(/^(?:throw|toss|knock|drop|kick|make a loud|cause a|tip over|divert|slam|fake|feign)\b.*(?:\b(?:across|distraction|distract|attention|noise|racket|look|elsewhere|away|diversion|over|sound)\b)/.test(line)&&!/\b(wallet|money|coin|cash|purse)\b/.test(line))
     return {code:'decoy',skill:'Sleight of hand'};
   if(threat&&/^(?:distract|create a distraction)\b/.test(line))return {code:'decoy',skill:'Sleight of hand'};
   if(threat&&/^(?:talk .+ down|de-?escalate|negotiate|calm .+ down)\b/.test(line))return {code:'ease'};
   if(/^(?:bluff|pretend .+ is here|lie about|fake a call)\b/.test(line))return {code:'bluff',skill:'Persuasion'};
   if(/^(?:raise|lift|hold|show|spread|put|keep|open|turn)\b.{0,32}\b(?:hands|palms|arms|pockets)\b/.test(line))return {code:'hands'};
   if(/^(?:back (?:up|off|away)|(?:take|move|step|inch|edge|give|put|keep|leave|create|make|shift)\b.*\b(?:distance|space|room|backwards?|back|away|side|apart|aside|between))/.test(line))return {code:'space'};
   if(/^(?:draw|brandish|unsheathe|threaten|intimidate|shout at|lunge at|snarl|growl|aim)\b/.test(line))return {code:'push'};
   if(/^(?:look|glance|peek|inspect|study|watch|take in|scan|check|listen|read|examine|observe|assess|search|peer|feel around|focus|try to spot|pay attention|shine|notice)\b/.test(line))return {code:'read'};
   if(/^(?:wait|freeze|stay (?:still|silent|quiet)|say nothing|hold (?:still|my breath)|pause|fall silent)\b/.test(line))return {code:'wait'};
   if(/^(?:calm|soothe|reassure|comfort|speak softly|reason with|keep my voice|lower my voice)\b/.test(line))return {code:'ease'};
   if(/^(?:hold|offer|show|pull|take|open|hand|give|reach|place|set|slide)\b.*\b(?:money|cash|wallet|coins?|yen|dollars?|euros?|credits?|gold|silver|notes?|bills?|purse|card|pockets?)\b/.test(line))return {code:'offer'};
   if(callForAid(line))return {code:'call',skill:'Persuasion'};
 }
 if(threat&&to===x.actor&&words){
    if(spokenMoves(s,parsed,to).includes('push'))return {code:'push'};
    const offerPeace=calm.test(words);
    if(words===norm(t.deal)||words===norm(approachFor(x,false).words)||hasMove(x,'ease')&&/\b(i (?:promise|won't|will not)|let (?:us|me|them) (?:go|pass)|put (?:it|the knife) (?:down|away)|we have a deal|you can (?:go|leave)|go ahead)\b/.test(words))
        return {code:'bargain',skill:'Persuasion'};
    if(offerPeace)return {code:'ease'};
    if(asksPrice(words)||offer.test(words))return {code:'offer'};
    if(words===norm(t.question))return {code:'listen'};
 }
 if(words&&/\?|^(?:why|who|what|which|when|where|how)\b/.test(words))return {code:'listen'};
 return {code:'improvise'};
}

// Each suggestion is only a draft. The engine always reads the edited text
// on send and never applies an invisible action left over from a chip.
export function incidentDrafts(s){
 const x=s.incident,t=storyFor(x),list=[];
 const friends=witnessesHere(s),ally=friends[0],name=ally&&shortName(s,ally);
 const waiting=friends.find(id=>waitingForSignal(x,id)),offer=callOffer(s);
 const option=(label,text,target=x.actor)=>list.push({label,text,target});
 const act=(label,text,target)=>option(label,'*'+text+'*',target);
 const guard=seenMove(s,'guard'),gap=seenMove(s,'gap');
 if(seenMove(s,'yield'))act('Let them go','I step aside to let them leave');
 else if(guard)act('Move with '+shortName(s,guard),'I move to safety while '+shortName(s,guard)+' covers me');
 else if(gap)act('Take the gap','I slip past while their attention is elsewhere');
 if(seenMove(s,'aid')||hasMove(x,'aid'))act('Wait for help','I keep my distance until help arrives');
 else if(waiting&&!offer)option('Give '+shortName(s,waiting)+' the signal','*I whisper.* Please call for help now.',waiting);
 if(x.role&&seenMove(s,'yield')){
   option('Hear them out','What made you do this? I’m listening.');
   if(!hasMove(x,'aid')&&!seenMove(s,'aid'))act('Call for help','I call for help and keep my distance');
   act('Get clear','I run for the exit while the way is clear');
 }else if(x.role){
   if(x.kind==='knife'&&!x.adapted){
     if(!hasMove(x,'hands'))option('Show empty hands','*I slowly raise both hands, palms open.* Easy. Nobody needs to get hurt.');
     if(!hasMove(x,'offer'))option('Ask how much',t.question);
     else if(!hasMove(x,'ease'))option('Offer a way out','*I keep my voice low.* Put the knife down. We can talk.');
     if(!hasMove(x,'reasonAsked'))option('Ask what happened','What happened tonight? I’m listening.');
     if(!hasMove(x,'space'))act('Give them room','I take a step back and leave a clear way out');
     if(!hasMove(x,'read'))act('Watch the blade','I watch the knife hand for a change in grip');
     option('Promise not to follow',t.deal);
   }else{
     const read=hasMove(x,'read'),lead=approachFor(x,read);
     if(read)option(lead.label,lead.words);
     if(!hasMove(x,'listen'))option(lead.ask,t.question);
     if(!read){
        act(lead.inspect,lead.action);
        option(lead.label,lead.words);
     }
   }
   act('Try to slip by','I try to slip past while there’s room');
 }else{
   if(!hasMove(x,'read'))act(t.idea,inspection(x));
   if(x.task)act(x.task,x.task);
   else act(incidentKindsLabel(x),t.task);
   if(ally)option('Ask '+name,'What did you notice?',ally);
   if(hasMove(x,'read'))act('Check for another clue','I look around for anything else that might help');
 }
 if(ally){
   const n=knownToPlayer(s.people[ally])?name:'the '+name.toLowerCase();
   const team=[];
   if(!hasMove(x,'signal'))team.push({label:'Signal '+name,text:'*I catch '+n+'’s eye and give a small nod.*',target:ally});
   if(x.role&&!seenMove(s,'yield')&&!hasMove(x,'shield'))team.push({label:'Shield '+name,text:'*I step between '+n+' and the '+x.role.toLowerCase()+'.* Stay behind me.',target:x.actor});
   if(!offer&&!waiting&&!hasMove(x,'aid')&&x.role&&!seenMove(s,'aid'))team.push({label:'Ask for backup',text:(knownToPlayer(s.people[ally])?name+', ':'')+'can you get help?',target:ally});
   list.splice(x.live?.round?1:2,0,...team);
 }
 // Keep the answers adjacent, ahead of unrelated actions in the scroll row.
 if(offer){
   const prefix=offer.privatePart?'*I whisper.* ':'';
   list.unshift(
      {label:'Ask '+shortName(s,offer.who)+' to call',text:prefix+'Please call for help now.',target:offer.who,paired:true},
      {label:'Tell them to wait',text:prefix+'Don’t call for help yet.',target:offer.who,paired:true});
 }
 return list;
}
function incidentKindsLabel(x){
 return {lost:'Follow the fibers',blocked:'Try the detour',storm:'Find shelter',missing:'Compare accounts',animal:'Read the tag',
   accident:'Make room',raincheck:'Ask next door',outage:'Follow the lights',elevator:'Use the intercom',lastTrain:'Check the shuttle',
   deadline:'Ask for more time',rumor:'Trace the story',beast:'Give it room',rift:'Match the pulses',ward:'Return the fragment'}[x.kind]||'Try a solution';
}
