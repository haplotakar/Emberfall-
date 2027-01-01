import {sawPair} from './relationship-map.js';
import {considerPair,gatheringAt} from './community.js';
import {participating} from './pastimes.js';
import {peerExchange} from './peer-bonds.js';
import {peerStages} from './population.js';
import {townOf} from './locality.js';
import {roleKey,placeKind} from './map.js';
// Everyday conversations have consequences even without a dialogue provider.
// Stored plans use stable character IDs, absolute game minutes and place IDs.
import {formatMoney} from './regions.js';
import {actorRoom,areaKey} from './rooms.js';
import {meetingAt,conflicts,clockAt} from './agenda.js';
import {topicTitle,projectOptions} from './activities.js';
import {feel} from './feelings.js';
import {passNews} from './knowledge.js';
import {recordExchange,chooseExchange} from './shared-choices.js';
import {recordDecision} from './decision-log.js';
export const meetTime=18*60+45;
export const meetEnd=meetTime+30;
// A working pair chooses a different free window across days. Late shifts
// leave time at lunch or just before work. The original 18:45 slot remains
// valid for commitments made in older saves.
const evenings=[meetTime,1050,1095,1170,1215],beforeShift=[750,1035];
export const meetingSlots=[...evenings,...beforeShift];
export const meetingBoundaries=[...new Set(meetingSlots.flatMap(t=>[t,t+30]))];
export function socialTimeFor(s,a,b){
 const options=[a,b].some(id=>s.config.cast[id].routine==='late')?beforeShift:evenings;
 const day=Math.floor(s.time/1440);
 const pair=[a,b].sort().join('|');
 const minute=options[(stable(pair,0)+day)%options.length];
 const at=day*1440+minute+(s.time%1440>minute-60?1440:0);
 for(const id of [a,b]){
    const p=s.people[id];
    if(gatheringAt(s,id,at)||gatheringAt(s,id,at+29)||p.life.meeting||conflicts(p,at-15,at+45)||p.dismissed?.until>at||
       p.visit&&p.visit.since<at+30&&p.visit.until>at||
       s.scene?.guests?.includes(id)&&s.scene.until>at||
       p.promises?.some(r=>r.by==='npc'&&r.status==='open'&&r.scheduledAt>=at-15&&r.scheduledAt<at+45))return;
 }
 return at;
}
function sharedSubject(s,a,b){
 for(const [one,two] of [[a,b],[b,a]]){
   const d=life(s,one).decisions,g=d?.goal;
   if(!g||s.time-g.last>3*1440||!life(s,two).decisions?.skills[g.field])continue;
   if(projectOptions.get(g.latest*10)?.world==='magic')continue;
   return g.latest;
 }
}
const life=(s,id)=>s.people[id].life;
const trust=(s,a,b)=>life(s,a).contacts[b]??38;
const both=(s,a,b)=>Math.min(trust(s,a,b),trust(s,b,a));
const placeName=(s,key)=>s.config.locations[key];
const clock=t=>Math.floor(t%1440/60)%12||12;
const when=(s,t)=>(Math.floor(t/1440)>Math.floor(s.time/1440)?'tomorrow':'today')+' at '+clock(t)+':'+String(t%60).padStart(2,'0')+(t%1440<720?' AM':' PM');
const stable=(id,t)=>{
 let x=t;
 for(const ch of id)x=(Math.imul(31,x)+ch.codePointAt(0))>>>0;
 return x;
};
const rotate=(list,n)=>[...list.slice(n%list.length),...list.slice(0,n%list.length)];
function pairsFor(s,here){
 // Use a round-robin rotation for each group that meets regularly, regardless
 // of where it meets. A bye rotates too. A repayable debt takes priority.
 const available=new Set(here),pairs=[];
 for(const a of here){
   const b=life(s,a).loan?.other;
   if(available.has(a)&&available.has(b)&&canRepay(s,a,b)){
     pairs.push([a,b]);available.delete(a);available.delete(b);
   }
 }
 if(available.size===2)pairs.push([...available]);
 if(available.size<=2)return pairs;
 const group=[...available].sort(),key=group.join(',');
 const previous=s.socialRounds||[],round=previous.find(r=>r.key===key)?.round||0;
 if(group.length%2)group.push(null);
 const circle=[group[0],...rotate(group.slice(1),round)];
 for(let i=0;i<circle.length/2;i++){
   const a=circle[i],b=circle[circle.length-i-1];
   if(a&&b)pairs.push([a,b]);
 }
 // Vary the most audible pair, too, so the player can overhear everyone.
 s.socialRounds=[{key,round:(round+1)%(circle.length-1)},...previous.filter(r=>r.key!==key)].slice(0,48);
 return rotate(pairs,round);
}
function canRepay(s,a,b){
 const x=life(s,a);
 return x.loan?.other===b&&x.money>=x.loan.amount+2&&x.loan.time<s.time;
}
export function appointment(s,id,t){
 const e=s?.people?.[id]?.life?.meeting;
 if(!e||t<e.time||t>=e.time+30||e.status==='missed')return null;
 return {place:e.place,task:'Meeting '+s.config.cast[e.other].name,reason:e.subject?'They arranged to compare notes on '+topicTitle(e.subject)+'.':placeKind(s.config,e.place)==='park'?'They planned a walk together.':'They agreed to catch up over a drink.'};
}
export function socialNotes(s,id){
 const l=life(s,id),e=l.meeting,lines=[];
 if(e&&e.time>s.time)lines.push('Meeting '+s.config.cast[e.other].name+' at '+placeName(s,e.place)+' '+when(s,e.time)+(e.subject?' to compare notes on '+topicTitle(e.subject):'')+'.');
 if(l.loan)lines.push('Owes '+s.config.cast[l.loan.other].name+' '+formatMoney(s.config,l.loan.amount)+'.');
 return lines;
}
export function socialAnswer(s,id,question){
 if(!s.config.atlas)return;
 const l=life(s,id),e=l.meeting;
 if(/\b(what are (?:you|your) (?:doing later|plans)|any plans|meeting anyone|busy (?:later|tonight)|where are you going)\b/.test(question)){
   if(e&&e.time>s.time)return '“I’m meeting '+s.config.cast[e.other].name+' at '+placeName(s,e.place)+' '+when(s,e.time)+'. Why, did you have something in mind?”';
   const plan=l.plans.find(d=>d.from>s.time&&d.loc);
   if(plan)return '“I’ll be at '+placeName(s,plan.loc)+' '+when(s,plan.from)+'. '+plan.reason+'”';
   return '“I’ve got a little time. What did you have in mind?”';
 }
 if(/\b(what happened (?:earlier|today)|how was your day|who (?:did you|have you) (?:meet|met|talk|spoken|see|seen)|what have you been up to)\b/.test(question)){
   const row=l.encounters.find(r=>r.ownLine&&s.time-r.time<=1440);
   if(row)return '“'+row.ownLine+'”';
 }
}
function adjust(s,a,b,delta){
 life(s,a).contacts[b]=Math.max(0,Math.min(100,trust(s,a,b)+delta));
}
function logEvent(s,a,b,place,topic,outcome,ownLine){
 const events=life(s,a).encounters;
 events.unshift({time:s.time,place,other:b,topic,outcome,ownLine});
 if(events.length>25)events.pop();
}
function exchange(s,cast,a,b,place){
 const x=life(s,a),y=life(s,b),A=cast[a].name,B=cast[b].name;
 const day=Math.floor(s.time/1440),seed=stable(a+'|'+b,s.time+day);
 const amount=formatMoney(s.config,2);
 const act=(topic,q,r,text,one,two,delta=2)=>({a,b,topic,q,r,text,one,two,delta});
 if(canRepay(s,a,b)){
   x.money-=x.loan.amount;y.money+=x.loan.amount;delete x.loan;
   return act('repayment','Here, before I forget. Thanks for trusting me.','You remembered. I appreciate it.',
     A+' paid '+B+' back '+amount+'.','I paid '+B+' back. It’s a relief.',A+' paid me back without being asked.',6);
 }
 if(x.money<3&&y.money>=6&&trust(s,b,a)>=45&&!x.loan&&!y.loan){
   y.money-=2;x.money+=2;x.loan={other:b,amount:2,time:s.time};
   return act('loan','I came up a little short this week. Could you lend me '+amount+'?','Of course. Pay me back after work.',
     B+' lent '+A+' '+amount+'.',B+' helped me out when I was short.','I lent '+A+' a little money.',4);
 }
 if(x.energy<46&&y.energy>=55){
   x.energy+=10;y.energy-=6;
   return act('rest','Would you mind taking over for a minute?','I can manage. Go sit down.',
     B+' took over a task so '+A+' could rest.',B+' gave me a break when I needed it.',A+' looked worn out. I took over for a bit.',4);
 }
 const at=both(s,a,b)>=42&&socialTimeFor(s,a,b);
 // Late shifts and existing arrangements take priority over a new invitation.
 const town=townOf(s.config,cast[a]);
 const destination=town===townOf(s.config,cast[b])&&(roleKey(s.config,seed%2?'park':'tavern',town)||roleKey(s.config,seed%2?'tavern':'park',town));
 if(destination&&at&&
    !x.encounters.slice(0,2).some(r=>r.topic==='plans'||r.topic==='meeting')&&
    (cast[a].goal==='social'||cast[b].goal==='social'||seed%4===0)){
   const spot=placeName(s,destination);
   const subject=sharedSubject(s,a,b);
   const details={place:destination,time:at,status:'planned',...(subject?{subject}:{})};
   x.meeting={...details,other:b};y.meeting={...details,other:a};
   const aim=subject?' to compare notes on '+topicTitle(subject):'';
   return {...act('plans',subject?'Want to compare notes on '+topicTitle(subject)+'?':'Could we catch up when we’re both free?','Let’s meet at '+spot+' '+when(s,at)+'.',
     A+' and '+B+' made plans to meet at '+spot+' on day '+(1+Math.floor(at/1440))+' at '+clockAt(at)+aim+'.',
     'I made plans with '+B+aim+'.','I made plans with '+A+aim+'.',3),subject};
 }
 const room=placeName(s,place);
 const options=[
   ['food','There’s one left. Want to split it?','Only if you take the bigger half.','shared a snack','shared a snack with'],
   ['music','There’s a tune stuck in my head. Does this sound familiar?','Wait, I think I know the next part.','tried to remember a melody','tried to remember a melody with'],
   ['news','Anything interesting happen while I was away?','You picked a good time to come back.','caught up on neighborhood news','caught up with'],
   ['work','I’m stuck on the last part. Can you take a look?','Show me where it stopped making sense.','worked through a tricky problem','worked through a problem with'],
   ['story','You’ll never guess what reminded me of that day.','Tell me. I want to hear your version.','traded stories','traded stories with'],
   ['paths','I keep taking the long way around.','Come with me next time. I know a shortcut.','compared routes through the neighborhood','compared routes with']
 ];
 const topic={tavern:0,market:0,work:3,home:4,park:1,docks:5,landmark:2,veil:4}[place]??seed%options.length;
 const picked=chooseExchange(s,a,b,seed,topic,options);
 if(picked.text)return picked;
 const [kind,q,r,together,alone]=options.find(row=>row[0]===picked.topic);
 return {...act(kind,q,r,A+' and '+B+' '+together+' at '+room+'.','I '+alone+' '+B+' at '+room+'.','I '+alone+' '+A+' at '+room+'.'),...picked};
}
function rememberExchange(s,e,place,listeners,memory,add,visible){
 const {a,b,q,r,text,topic,one,two,delta}=e;
 if(visible)sawPair(s,a,b);
 recordExchange(s,e,place);
 const important=['meeting','loan','repayment','plans'].includes(topic);
 for(const [id,other,own] of [[a,b,one],[b,a,two]]){
   adjust(s,id,other,delta);
   if(topic==='meeting')feel(s,id,'reunion');
   if(topic==='loan'&&id===a)feel(s,id,'helped');
   if(topic==='repayment')feel(s,id,'repaid');
   logEvent(s,id,other,place,topic,text,own);
   memory(s,id,text,important?'important':'witnessed',place);
 }
 const milestone=peerExchange(s,a,b,delta);
 considerPair(s,a,b,delta,place,visible,milestone,topic);
 if(milestone>=2){
   for(const [one,other] of [[a,b],[b,a]]){
     const secret=s.people[one].castTies?.[other]?.quiet;
     const entry=memory(s,one,'My connection with '+s.config.cast[other].name+' · '+peerStages[milestone]+'.',secret?'private':'important',place);
     if(secret&&entry)entry.partner=other;
   }
 }
 if(!important&&delta>=0){
   // Offhand news is relayed only to a trusted conversational partner.
   // Other listeners do not receive a copy of either person's records.
   if(!passNews(s,a,b))passNews(s,b,a);
 }
 // Only the most audible conversation at a location reaches bystanders.
 for(const id of listeners)if(id!==a&&id!==b)memory(s,id,text,'overheard',place);
 if(visible&&s.usingModel){
   // Incidental background conversations cost no model requests and never
   // masquerade as the personal reply the player is waiting for.
   add(s,'narrator',text,{literal:true,ambient:true});
 }else if(visible){
   add(s,a,'“'+q+'”',{literal:true,ambient:true});
   add(s,b,'“'+r+'”',{literal:true,ambient:true});
   if(important)add(s,'narrator',text,{literal:true,ambient:true});
 }
}
export function socialStep(s,cast,activity,memory,add,witness,appointmentsOnly=false){
 const ids=Object.keys(cast),rooms=new Map(),used=new Set(),heard=new Set(),where={},position={};
 for(const id of ids){
   const l=life(s,id);
   if(l.meeting&&s.time>=l.meeting.time+30)delete l.meeting;
   const place=where[id]=activity(id,s.time,s)[1];if(!place)continue;
   // A person travelling with the player or talking on a private call
   // cannot simultaneously make plans in another room or hear its news.
   if(s.trip?.id===id||s.phone?.active?.id===id||participating(s,id))continue;
   const room=position[id]=place+'/'+actorRoom(s,id,s.time,place);
   if(!rooms.has(room))rooms.set(room,[]);
   rooms.get(room).push(id);
 }
 function play(e,place){
   const room=position[e.a],audible=!heard.has(room);
   const listeners=audible?rooms.get(room):[];
   rememberExchange(s,e,place,listeners,memory,add,witness&&room===s.place+'/'+areaKey(s)&&audible);
   heard.add(room);
 }
 for(const a of ids){
   const e=life(s,a).meeting;
   if(!e||e.time!==s.time||used.has(a))continue;
   const b=e.other,A=cast[a].name,B=cast[b].name,spot=placeName(s,e.place);
   used.add(a);used.add(b);
   const arrived=position[a]===e.place+'/main'&&position[b]===position[a]&&![a,b].some(id=>meetingAt(s.people[id],s.time));
   e.status=life(s,b).meeting.status=arrived?'kept':'missed';
   if(arrived){
     const subject=e.subject,why=subject?' and compared notes on '+topicTitle(subject):'';
     play({a,b,topic:'meeting',subject,q:subject?'I brought my notes on '+topicTitle(subject)+'.':'I’m glad you came.',
           r:subject?'Let’s see how you approached it.':'I was looking forward to this.',text:A+' and '+B+' kept their appointment at '+spot+why+'.',
           one:'I caught up with '+B+' at '+spot+why+'.',two:'I caught up with '+A+' at '+spot+why+'.',delta:5},e.place);
   }else for(const [id,other] of [[a,b],[b,a]]){
     if(id===a)considerPair(s,a,b,-3,e.place,false,0,'missed');
     const waited=position[id]===e.place+'/main'&&!meetingAt(s.people[id],s.time),otherName=cast[other].name;
     const line=waited?'I waited for '+otherName+' at '+spot+', but we missed each other.':'I couldn’t make my meeting with '+otherName+'.';
     if(waited){adjust(s,id,other,-3);feel(s,id,'stoodUp');}
     recordDecision(s,id,{option:waited?'waited':'missed',why:waited?'meet':'conflict',place:where[id],peer:other});
     logEvent(s,id,other,where[id],'missed',line,line);
     memory(s,id,line,'important',where[id]||null);
     if(waited&&witness&&s.place===e.place&&areaKey(s)==='main')add(s,'narrator',cast[id].name+' keeps checking the time, then leaves.',{literal:true,ambient:true});
   }
 }
 if(appointmentsOnly||s.time%1440===meetEnd)return;
 for(const occupants of rooms.values()){
   const place=where[occupants[0]];
   const available=occupants.filter(id=>!used.has(id)&&!gatheringAt(s,id,s.time)&&!appointment(s,id,s.time)&&!meetingAt(s.people[id],s.time)&&!(s.people[id].visit?.reason==='Finishing a conversation.'&&s.people[id].visit.until>s.time));
   if(available.length<2)continue;
   for(let [a,b] of pairsFor(s,available)){
     const x=life(s,a),y=life(s,b);
     if(canRepay(s,b,a)||(!canRepay(s,a,b)&&(y.money<x.money||y.energy<x.energy&&y.money===x.money)))[a,b]=[b,a];
     play(exchange(s,cast,a,b,place),place);
   }
 }
}
