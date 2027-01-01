import {privateHabit} from './temperament.js';
import {hasNumber} from './connections.js';
// Generate an opportunity, never dialogue, during a clock step. The
// player may ignore it or spend one normal turn opening it. This module
// deliberately has no dependency on the UI, network, or a model provider.
import {meetingAt,dayOf} from './agenda.js';
import {modernWorld} from './regions.js';
import {seedOf} from './names.js';
import {feelings} from './feelings.js';
import {bondIntent,invitation,bondMode} from './bonds.js';
import {relationshipHealth} from './relationship-health.js';
import {recordDecision,actions} from './decision-log.js';
import {agreed,pickQuestion,questionPrompt,questionState,blocker,pendingQuestion} from './relationship-rules.js';
import {topics} from './relationship-topics.js';
export const contactPace={natural:'Natural',quiet:'Important moments only',off:'Off'};
export const motives=['waiting','missed','followUp','concern','news','checkIn','bond'];
const day=1440,breaks=[510,750,1125,1220];
const phone=s=>modernWorld(s.config.preset);
const unavailable=s=>s.pending||s.pendingCheck||s.incident||s.trip||s.invite||s.phone?.active||s.contactPace==='off';
const occupied=task=>/\b(?:asleep|away|sleeping|resting|on patrol|working|teaching|on duty|in class|studying|finishing work|in conversation|on the way|picking up extra work|part-time shift|trading supplies|tending the bar|serving lunch|checking cargo|keeping accounts|traveling|deliveries)\b/i.test(task);
export function contactMade(s,id){
 const p=s.people[id];
 p.lastContact=s.time;
 if(s.outreach?.id===id){
    if(s.outreach.intent&&p.life?.decisions)delete p.life.decisions.intent;
    delete s.outreach;
 }
}
export function deliveredContact(s,id,reason){
 if(!reason)return;
 const option=({missed:'missedYou',news:'shareNews'})[reason]||reason;
 const why=({waiting:'meet',missed:'reconnect',followUp:'promise',concern:'worry',news:'trust',checkIn:'time',bond:'personal'})[reason];
 if(why&&s.people[id]?.life)recordDecision(s,id,{option,why});
}
const findPromise=(p,key)=>p.promises?.find(a=>a.key===key&&a.status==='open'&&a.kind!=='confidence');
export function contactTimes(p,dayIndex){
 const at=dayIndex*day;
 return (p.promises||[]).filter(a=>a.by==='npc'&&a.status==='open'&&a.scheduledAt>=at&&a.scheduledAt<at+day)
   .map(a=>a.scheduledAt-at);
}
function opportunity(s,id,near,task,onlyScheduled,scheduled){
 const p=s.people[id],c=s.config.cast[id],t=s.time;
 if(!p.met||p.spaceRequested||p.dismissed?.until>t||!near&&(!phone(s)||!hasNumber(s,id))||p.avoidUntil>t)return;
 const meeting=meetingAt(p,t);
 if(meeting){
   if(!near&&meeting.status==='confirmed'&&t===meeting.arrival+10&&t-(p.lastContact??-day)>=10)
     return {id,channel:'text',reason:'waiting',until:meeting.until,meeting:meeting.time,priority:100};
   return;
 }
 if(occupied(task)||p.life?.energy<15)return;
 // Anger alone is never an invitation to argue. Someone with a real,
 // sustained concern may still ask to talk after a cooling-off period.
 if(p.anger>=20){
   const health=relationshipHealth(s,id);
   if(!p.dating||!health.discuss||health.repairing||t-health.last<90||
      !['repair','checkBoundaries'].includes(actions.get(bondIntent(s,id))?.key))return;
 }
 if(scheduled&&!near)return {id,channel:scheduled.kind,reason:'followUp',promise:scheduled.key,priority:95};
 if(onlyScheduled||t-(p.lastContact??-day)<60||
     t-(p.lastInitiative??-day*4)<day||p.life?.meeting?.status==='planned'&&Math.abs(p.life.meeting.time-t)<30)return;
 const {meters,moods}=feelings(s,id);
 const channel=near?null:'text',alone=near===1;
 const recent=moods.find(m=>m.kind==='missed'&&m.at>(p.lastContact??-1));
 const due=(p.promises||[]).filter(a=>a.status==='open'&&a.kind!=='confidence'&&a.revisit<=t&&
    (a.lastAsked==null||t-a.lastAsked>day*6)&&(!near||!a.privateMatter||alone)&&
    (a.by!=='player'||a.kind==='idea'||!['call','text'].includes(a.kind))&&
    (a.by!=='npc'||!['call','text'].includes(a.kind)||!near)&&t-a.revisit<day*14)
   .sort((a,b)=>Number(b.by==='npc')-Number(a.by==='npc')||a.revisit-b.revisit)[0];
 if(recent&&(!near||alone))return {id,channel,reason:'missed',priority:86};
 if(due&&p.trust>=25)return {id,channel:due.by==='npc'&&due.kind==='call'?'call':channel,
    reason:'followUp',promise:due.key,priority:due.kind==='idea'?64:80};
 if(moods.some(m=>m.kind==='vulnerability'&&t-m.at>=90)&&meters.attachment>=45&&(!near||alone))
    return {id,channel:!near&&p.trust>=75&&c.dere!=='Dandere'?'call':channel,reason:'concern',priority:75};
 const mode=bondMode(s,id);
 if(pendingQuestion(s,id)||agreed(p,'silentHours')&&(t%day<540||t%day>=1200))return;
 if(agreed(p,'lessContact')&&t-Math.max(p.lastContact??0,p.lastInitiative??0)<4*day)return;
 if((mode==='partner'||mode==='ex'&&p.relationshipTalk?.reopen)&&s.contactPace!=='quiet'&&(!near||alone)&&t-(p.lastContact??s.scene?.since??t)>=120){
    const intent=bondIntent(s,id);
    if(intent)return {id,channel,reason:'bond',intent,priority:59};
 }
 if(['ex','waiting'].includes(mode))return;
 if(s.contactPace==='quiet'||meters.resentment>=12||p.lastContact==null||s.time-p.lastContact<day)return;
 const n=seedOf(id)+dayOf(t);
 const reserved=['Kuudere','Dandere','Shundere'].includes(c.dere);
 const intent=(!near||alone)&&bondIntent(s,id);
 // A friendly challenge and a hesitant invitation can precede close
 // friendship. Require actual shared history and time apart for both.
 if(intent&&(mode==='rival'&&p.trust>=20&&p.anger<10||mode==='acquaintance'&&p.trust>=42&&meters.attraction>=12)&&
    t-Math.max(p.lastContact,p.lastInitiative??0)>=(reserved?5:3)*day&&t%day===breaks[n%breaks.length])
    return {id,channel,reason:'bond',intent,priority:35};
 if(p.trust<50)return;
 const news=p.facts?.find(f=>f.how==='rumor'&&f.source!=='player'&&!f.privateMatter&&f.time>p.lastContact&&t-f.time<day);
 if(news)return {id,channel,reason:'news',priority:56,newsAt:news.time};
 // They need a real bond and some time apart. Stagger the free moments
 // across days and personalities so the same friend doesn't always lead.
 const interval=agreed(p,'checkIns')?1:Math.max(1,(reserved?4:meters.attachment>=70||c.goal==='social'?2:3)+privateHabit(p,c));
 if(meters.attachment<42||t-Math.max(p.lastContact,p.lastInitiative??0)<interval*day||t%day!==breaks[n%breaks.length])return;
 const ring=!near&&!reserved&&meters.attachment>=65&&t%day>=1080&&n%3===0;
 return {id,channel:ring?'call':channel,reason:'checkIn',...(intent?{intent}:{}),priority:25+Math.floor((meters.attachment+meters.curiosity)/10)};
}
export function considerContact(s,here,activity,witness){
 if(!s.config?.cast||unavailable(s))return;
 // A calendar boundary can change who is present or whether an offer
 // still makes sense. Re-check here even within a single long jump.
 if(s.outreach)forgetExpired(s,here);
 const t=s.time,m=t%day;
 if(m<420||m>1320)return;
 const onlyScheduled=!breaks.includes(m)||s.scene&&t-s.scene.since<12;
 const candidates=[];
 for(const [id,p] of Object.entries(s.people)){
   const scheduled=p.promises?.find(a=>a.by==='npc'&&a.status==='open'&&a.scheduledAt===t&&['call','text'].includes(a.kind));
   if(onlyScheduled&&!scheduled&&meetingAt(p,t)?.arrival!==t-10)continue;
   const near=here.includes(id)?here.length:0;
   if(near&&!witness)continue;
   const option=opportunity(s,id,near,activity(id,t,s)[2],onlyScheduled,scheduled);
   if(option)candidates.push(option);
 }
 const choice=candidates.sort((a,b)=>b.priority-a.priority||
   (s.people[a.id].lastInitiative??-1)-(s.people[b.id].lastInitiative??-1)||a.id.localeCompare(b.id))[0];
 if(!choice)return;
 const timed=choice.priority>=95;
 if(s.outreach?.until>t&&(!timed||s.outreach.reason==='waiting'||s.outreach.at===t))return;
 if(!timed&&t-(s.lastInitiative??-2*day)<(s.contactPace==='quiet'?day:480))return;
 const {priority,...cue}=choice;
 const p=s.people[cue.id];
 if(['checkIn','bond'].includes(cue.reason)&&(cue.channel||here.length===1)){
   const subject=pickQuestion(s,cue.id,cue.intent);
   if(subject)cue.question=subject;
   if(cue.channel&&s.time%day>=1080&&agreed(p,'eveningCall'))cue.channel='call';
 }
 if(cue.channel==='call'&&!timed&&(agreed(p,'texts')||agreed(p,'callFirst')))cue.channel='text';
 const until=cue.until??t+(cue.channel==='call'?25:cue.channel==='text'?240:45);
 s.outreach={...cue,at:t,until:cue.intent?Math.min(until,p.life.decisions.intent.at+2*day+1):until};
 p.lastInitiative=s.lastInitiative=t;
 if(cue.promise)findPromise(p,cue.promise).lastAsked=t;
}
export function currentContact(s,here){
 const q=s.outreach;
 if(!q||unavailable(s)||q.until<=s.time||q.at>s.time)return;
 const p=s.people[q.id];
 if(!p?.met||p.spaceRequested||p.dismissed?.until>s.time||p.avoidUntil>s.time)return;
 if(q.channel?(!phone(s)||!hasNumber(s,q.id)||here.includes(q.id)):!here.includes(q.id))return;
 if(q.reason==='waiting'){
   const a=meetingAt(p,s.time);
   if(a?.status!=='confirmed'||a.time!==q.meeting||a.arrival>s.time)return;
 }
 if(s.contactPace==='quiet'&&['checkIn','news','bond'].includes(q.reason))return;
 if(q.intent&&(bondIntent(s,q.id)!==q.intent||!q.channel&&here.length>1))return;
 if(q.question&&(blocker(questionState(s,q.id),topics.get(q.question))||!q.channel&&here.length>1))return;
 if(q.reason==='news'&&!p.facts?.some(f=>f.how==='rumor'&&!f.privateMatter&&f.time===q.newsAt))return;
 if(q.reason==='followUp'){
   const a=findPromise(p,q.promise);
   if(!a||a.privateMatter&&!q.channel&&here.length>1)return;
 }
 if(['missed','concern'].includes(q.reason)&&!q.channel&&here.length>1)return;
 return q;
}
export function forgetExpired(s,here){
 if(!s.outreach)return;
 if(s.outreach.until<=s.time||(!unavailable(s)&&!currentContact(s,here)))delete s.outreach;
}
export function passContact(s){
 const q=s.outreach;
 if(!q)return false;
 s.people[q.id].avoidUntil=s.time+240;
 if(q.intent&&s.people[q.id].life.decisions)delete s.people[q.id].life.decisions.intent;
 delete s.outreach;return true;
}
export function motivation(s,q){
 const p=s.people[q.id],a=q.promise&&findPromise(p,q.promise);
 if(q.question)return questionPrompt(q.question);
 if(q.intent)return invitation(q.intent);
 switch(q.reason){
   case 'waiting':return 'You are at the agreed spot and have not found one another. Give your precise spot and check in without blaming anyone.';
   case 'missed':return 'You missed each other despite a plan. Reconnect gently, without assuming why.';
   case 'concern':return 'Check in on a worry they shared. Give them room to decline.';
   case 'followUp':
     if(a.by==='npc'&&['call','text'].includes(a.kind))return 'This is the '+a.kind+' you promised. You have reached them. Start the conversation now. Do not offer to contact them later again. Earlier words from you: '+a.text;
     return (a.kind==='idea'?'See whether the idea still appeals. No agreement yet.':a.by==='npc'?'Follow through on your own promise if possible.':'Follow up gently without assuming they failed.')+' Earlier words from '+(a.by==='npc'?'you':'the player')+': '+a.text;
   case 'news':return 'You heard this secondhand. Ask about it without treating it as fact: '+p.facts.find(f=>f.how==='rumor'&&!f.privateMatter&&f.time===q.newsAt).text;
   case 'checkIn':return 'Some time has passed since you last spoke. Share a small detail from your own day or an interest and reconnect.';
 }
}
export function openingWords(s,q,spot){
 const c=s.config.cast[q.id],p=s.people[q.id];
 const a=q.promise&&findPromise(p,q.promise),reserved=['Dandere','Kuudere'].includes(c.dere);
 const lead=reserved?'Hey… ':c.style==='Formal'?'Excuse me. ':c.style==='Playful'?'Psst. ':'';
 if(q.question)return questionPrompt(q.question,true);
 if(q.intent)return lead+invitation(q.intent,true);
 switch(q.reason){
   case 'waiting':return 'I’m at '+spot+'. Can you see me from where you are?';
   case 'missed':return lead+'We missed each other. Want to try for another day?';
   case 'concern':return lead+'I’ve been thinking about what you said. How are you holding up?';
   case 'news':return lead+'Something’s going around. Can I run it by you?';
   case 'followUp':
     if(a.by==='npc'&&['call','text'].includes(a.kind))return lead+'I said I’d get in touch. Have a minute?';
     if(a.kind==='idea'&&/shop/i.test(a.text))return lead+'Still feel like going shopping together?';
     if(a.kind==='idea')return lead+'That idea we talked about… still interested?';
     if(/introduce.*sister/i.test(a.text))return a.by==='npc'?'I was thinking it might be time for you to meet my sister.':'Still up for introducing me to your sister?';
     return lead+(a.by==='npc'?'I haven’t forgotten what I promised you. Can we talk about it?':'I wanted to ask about that promise. Is now okay?');
   default:return lead+(c.interest?'I got caught up in '+c.interest+' again. I wish you’d been there.':reserved?'It’s been a while. I’d like to catch up.':'I finally have a moment to myself. How’s your day going?');
 }
}
