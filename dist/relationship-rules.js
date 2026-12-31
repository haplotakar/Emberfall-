import {datingProposal} from './relationship-language.js';
import {questions,topics} from './relationship-topics.js';
import {relationshipHealth} from './relationship-health.js';
import {bondMode} from './bonds.js';
import {feelings,openToRomance} from './feelings.js';
import {actions} from './decision-log.js';
import {modernWorld} from './regions.js';
import {seedOf} from './names.js';

const day=1440;
export const gateNames={
 known:'Knows you',friends:'Friends or allies',family:'Family',rival:'Rivals',
 interest:'Mutual trust and romantic interest',courting:'Ready for a relationship conversation',
 close:'Close enough for regular contact',partner:'Dating',romantic:'Dating or mutually interested',
 steady:'Established partners',long:'Long-term partners',tension:'Unresolved tension',
 strain:'Sustained strain between partners',former:'Former partners'
};
export const prerequisites={
 phone:'Modern worlds only',exclusive:'No other committed partners',
 open:'A story allowing more than one partner',plural:'Already discussed a nonexclusive relationship',
 outing:'An outing together',reopen:'You invited them to reconsider'
};
export const topicCondition=q=>gateNames[q.gate]+(q.needs?' · '+(prerequisites[q.needs]||'After agreeing to “'+topics.get(q.needs).title+'”'):'');
export const agreed=(p,key)=>p.relationshipTalk?.answers?.[key]?.status==='yes'||['marriage','marriageTalk'].includes(key)&&p.dating&&(p.engagedAt!=null||p.marriedAt!=null);
export function questionState(s,id){
 const p=s.people[id],mode=bondMode(s,id);
 const partner=mode==='partner',ex=mode==='ex',family=mode==='family';
 const {meters,moods}=feelings(s,id);
 const health=relationshipHealth(s,id);
 const tense=health.discuss||meters.resentment>=8||p.anger>=12||moods.some(e=>['broken','ownBroken','slight','missed','rival'].includes(e.kind));
 const warm=meters.trust>=42&&p.anger<12&&!tense;
 const romantic=openToRomance(s,id)&&!family&&!ex&&!partner&&warm&&mode!=='waiting';
 const history=s.time-(p.togetherSince??0);
 const slow=s.config.romance==='slow'||agreed(p,'slow')||agreed(p,'romancePace');
 const serious=history>=(slow?14:7)*day&&meters.trust>=62;
 const interest=romantic&&meters.attraction>=(slow?20:12);
 const courting=romantic&&(meters.attraction>=(slow?32:22)&&meters.trust>=46||agreed(p,'mutual')||agreed(p,'more')||agreed(p,'firstDate'));
 const gates={
   known:!ex&&mode!=='waiting',friends:mode==='friend',family,rival:mode==='rival',
   interest,courting,close:!ex&&mode!=='waiting'&&(family||partner||mode==='friend'||p.trust>=55),
   partner:partner&&warm,romantic:partner&&warm||courting&&agreed(p,'firstDate'),
   steady:partner&&warm&&meters.trust>=55&&history>=(slow?7:3)*day,
   long:partner&&warm&&serious,tension:health.discuss,
   strain:partner&&health.serious&&!health.repairing,
   former:ex&&(p.endedAt==null||s.time-p.endedAt>=day)
 };
 const extra={
    phone:modernWorld(s.config.preset),
    exclusive:!Object.entries(s.people).some(([k,other])=>k!==id&&other.dating&&!other.rejected),
    open:!['single'].includes(s.scene?.dynamic),
    plural:agreed(p,'open')||agreed(p,'poly'),
    outing:!!p.arrangements?.some(a=>a.status==='kept'),
    jealousy:!!meters.jealousy,
    reopen:!!p.relationshipTalk?.reopen&&s.config.romance!=='off'&&!p.noRomance&&(!s.exclusiveWith||s.exclusiveWith===id)
 };
 return {s,id,p,gates,extra,mode,tense};
}
export function blocker(state,q,ignoreRecord=false){
 const {s,p,gates,extra,mode,tense}=state;
 if(!q)return 'Unknown topic';
 if(!p.met)return 'You haven’t met';
 if(p.marriedAt!=null&&['marriageTalk','marriage','wedding','elopement','vows','ceremony','lifelong'].includes(q.key))return 'Already married';
 if(p.engagedAt!=null&&['marriage','marriageTalk','lifelong'].includes(q.key))return 'Already engaged';
 if(mode==='space')return 'Giving you space';
 if(!gates[q.gate])return gateNames[q.gate];
 if(q.needs&&!(Object.hasOwn(extra,q.needs)?extra[q.needs]:agreed(p,q.needs)))return prerequisites[q.needs]||'Requires “'+topics.get(q.needs).title+'”';
 if(p.relationshipTalk?.waitUntil>s.time&&['interest','courting','romantic'].includes(q.gate))return 'Giving you time';
 if(tense&&!['tension','strain','former'].includes(q.gate))return 'Waiting for the tension to ease';
 if(q.key==='jealousy'&&!extra.jealousy)return 'No recent cause for jealousy';
 if(mode==='family'&&['oneOnOne','friends','getCoffee'].includes(q.key))return 'Already family';
 if(['partner','family','friend'].includes(mode)&&q.key==='firstNames')return 'Already familiar';
 if(['partner','friend'].includes(mode)&&q.key==='friends')return 'Already close';
 if(q.key==='noFlirting'&&p.rejected)return 'Already established';
 if(q.key==='marriage'&&agreed(p,'lifelong'))return 'Agreed on a future without marriage';
 if(['marriage','marriageTalk','wedding','elopement','vows','ceremony'].includes(q.key)&&p.relationshipTalk?.answers?.marriage?.status==='no')return 'Declined a proposal';
 if(['children','adoption'].includes(q.key)&&agreed(p,'childfree'))return 'Agreed on a future without children';
 if(['home','rent','chores','guests'].includes(q.key)&&agreed(p,'separateHomes'))return 'Agreed to keep separate homes';
 if(q.key==='weeklyDate'&&['no','counter'].includes(p.relationshipTalk?.answers?.date?.status))return 'A date was declined or is still undecided';
 if(q.key==='weeklyDate'&&p.relationshipTalk?.answers?.date?.status==='later'&&s.time-p.relationshipTalk.answers.date.at<3*day)return 'Giving you time';
 if(['coupleFriends','publicAffection'].includes(q.key)&&agreed(p,'private'))return 'Keeping the relationship private';
 if(q.key==='exclusive'&&s.exclusiveWith===state.id)return 'Already exclusive';
 if(['poly','open'].includes(q.key)&&s.exclusiveWith)return 'Agreed to be exclusive';
 if(q.key==='freshStart'&&p.relationshipTalk?.reopen!==true)return 'Reconciliation needs your invitation';
 if(ignoreRecord)return;
 const answered=p.relationshipTalk?.answers?.[q.key];
 if(!answered)return;
 if(answered.status==='no')return 'Declined · Won’t ask again';
 if(answered.status==='counter')return 'Your alternative is still open';
 if(answered.status==='yes')return 'Agreed';
 if(s.time-answered.at<3*day)return 'Giving you time';
}
// Interest scores decide which questions the planner might volunteer.
// A real, private offer is stronger evidence than a predicted interest
// score. It cannot override a boundary or an incompatible relationship.
export function datingAllowed(s,id){
 const p=s.people[id];
 return !!p&&!!p.met&&!p.dating&&!p.spaceRequested&&p.endedAt==null&&p.relation!=='ex'&&
   s.scene?.romance!=='off'&&openToRomance(s,id)&&!(p.relationshipTalk?.waitUntil>s.time)&&
   !['no','counter'].includes(p.relationshipTalk?.answers?.dating?.status);
}
export function pendingQuestion(s,id){
 const p=s.people[id],open=p?.relationshipTalk?.open;
 if(!open||p.spaceRequested||s.time<open.at||s.time-open.at>(open.channel==='text'?day:120))return;
 if(open.key==='dating'&&open.offered)return datingAllowed(s,id)?open:undefined;
 const q=topics.get(open.key);
 if(!q||blocker(questionState(s,id),q))return;
 return open;
}
const preferred={
 date:['date','weeklyDate'],ritual:['routines','cook','morningText','nightText','eveningCall','checkIns'],
 future:['future','marriageTalk','marriage','home','travel','children','exclusive','wedding'],
 thoughtful:['gifts','surprise','hand','hug','petName','publicAffection'],reassure:['listenFirst','lendEar','needsHelp'],
 repair:['talk','apology','listenFirst','amends','rebuild','boundaries','privateTalk','honest'],
 friend:['friends','getCoffee','group','hobby','study','closer','tradition','more','firstDate','dating'],
 family:['familyMeal','familyAdvice','familyHome','familyTradition','familyHistory'],
 rival:['truce','rematch','rivalTeam','rules','sportsmanship','mutualRespect'],
 buddy:['favor','needsHelp','lendEar','teammates'],interest:['personal','more','firstDate','hobby','mutual','dating'],
 checkBoundaries:['comfort','private','public','askFirst','romancePace','exclusive','open','boundaries'],
 stayClose:['distanceTalk','checkIns','eveningCall','letters','texts']
};
export function pickQuestion(s,id,intent){
 const state=questionState(s,id),{p,mode}=state;
 const last=p.relationshipTalk?.askedAt;
 if(pendingQuestion(s,id)||last!=null&&s.time-last<2*day||mode==='waiting'||relationshipHealth(s,id).repairing)return;
 const aim=actions.get(intent)?.key;
 if(['celebrate','reassure'].includes(aim))return;
 const seed=seedOf(id+'|'+s.time+'|'+(aim||'hello'));
 if(!intent&&seed%3!==0)return;
 const allowed=questions.filter(q=>!blocker(state,q));
 const relevant=allowed.filter(q=>preferred[aim]?.includes(q.key));
 const pool=relevant.length&&(seed%4||aim==='date')?relevant:allowed;
 if(pool.length)return pool[(seed>>>3)%pool.length].key;
}
export function questionPrompt(key,builtin=false){
 const q=topics.get(key);
 if(!q)return;
 return builtin?q.example:'You decided to bring this up: '+q.title+'. Ask one clear question about it in your own voice. Leave the answer to them. Do not narrate their response or make an arrangement.';
}
const clean=raw=>String(raw).replaceAll('’',"'").replace(/\s+/g,' ').trim().toLowerCase();
const explicit=/^(?:would |could |will |can |may |shall |are |am |do |does |did |should |is |was |have |how about |want to |ready to |what about |wouldn't )/;
export function spokenQuestion(s,id,words,expected){
 if(datingProposal(words,s.people[id]?.knownName||s.name))return datingAllowed(s,id)?topics.get('dating'):undefined;
 const exactExpected=topics.get(expected);
 if(exactExpected&&clean(words)===clean(exactExpected.example)&&!blocker(questionState(s,id),exactExpected))return exactExpected;
 const subject=clean(words).replace(/^[“"']|[”"']$/g,'').trim();
 // Avoid quoted questions, speculations, stories, negative questions or
 // multiple proposals. An invitation must actually have been delivered.
 if(!subject.includes('?')||/["“”]|\?[^?]*\?|\b(?:what if|hypothetically|imagine|pretend|if (?:we|i|you)|they asked|you asked|you said|he said|she said|joking|kidding)\b/.test(subject))return;
 const part=subject.split('?')[0].split(/[!.]\s+/).at(-1).trim();
 if(!expected&&!explicit.test(part))return;
 if(!expected&&!/\b(?:you|we|me|i|us|our|my|together|each other)\b/.test(part))return;
 if(/\b(?:not|don't|isn't|aren't|can't|never|against|instead of|won't|shouldn't)\b/.test(part)&&!expected&&
    !/listen.*instead of|instead of calls|instead of competing/.test(part))return;
 const state=questionState(s,id);
 const selected=topics.get(expected);
 if(selected&&selected.signal.test(part)&&!blocker(state,selected))return selected;
 const matches=questions.filter(q=>q.key!=='dating'&&q.signal.test(part)&&!blocker(state,q));
 if(!matches.length)return;
 if(matches.length===1)return matches[0];
 const exact=matches.find(q=>clean(q.example)===subject);
 if(exact)return exact;
 const specific=matches.find(q=>['open','weeklyDate','publicAffection','coupleFriends','friendsInstead','lifelong','familyMeal','familyTradition'].includes(q.key));
 return specific;
}

