import {cast,spots,ids} from './world-registry.js';
export {cast,spots,ids};
import {groupAt,chatClock} from './group-messages.js';
import {waitingForPhone,tickPhone} from './handset.js';
import {storyClock,advanceStories} from './story-threads.js';
import {reconcileIncident,onNewArrival} from './incidents.js';
import {atSite,opening} from './campaign-book.js';
import {publicSign,activeTrail} from './world-events.js';
import {stepCommunity,gatheringAt} from './community.js';
import {considerSurprises} from './surprises.js';
import {recordHeard} from './life-story.js';
import {reconcilePhysical} from './physical.js';
import {heardName} from './memory-names.js';
import {relativeTerm} from './addressing.js';
import {weeklyAt,freeDay} from './weekly.js';
import {returnActivity,returnStops} from './return-travel.js';
import {participantTask,participating,endsAt} from './pastimes.js';
import {pruneStrangers} from './stranger-memory.js';
import {activePopulation,ensurePopulation,advancePopulation} from './population.js';
import {meetLocals} from './town-links.js';
import {townOf,currentTown,townAt} from './locality.js';
import {feel} from './feelings.js';
import {decisionQueue,discretionaryStep} from './decisions.js';
import {observedWork} from './observations.js';
import {learnNature} from './knowledge.js';
import {considerContact,forgetExpired,contactTimes} from './initiative.js';
import {homeTimes,homeRoutine} from './house.js';
import {roleKey,storyKey,isAddress} from './map.js';
import {residence,household} from './residences.js';
import {meetingAt,planTimes,dayTime,clockAt,dayOf,hostingAt,leaveHosting} from './agenda.js';
import {actorRoom,areaKey,areas,createRoom,locationLabel,roomTitle,roomNotes,spokenRoom} from './rooms.js';
import {dressForDay,wornKey} from './wardrobe.js';
import {keepExperience,keepImportant} from './memory.js';
import {seedOf} from './names.js';
import {interaction,dailyBoundaries} from './life.js';
import {appointment,meetEnd} from './social.js';
import {offerSite,discoveryText} from './discovery.js';
import {routeLabel,travelTime,localNotes} from './geography.js';
// All times are game minutes since midnight on the first day.
export const items = {
  bread:{name:'Bread',info:'Restores 3 health.',icon:'bread'},
  tonic:{name:'Herbal tonic',info:'Restores 6 health.',icon:'flask'},
  receipt:{name:'Signed receipt',info:'Proof that Elara’s father paid in full. Show Elara or Darius.',icon:'scroll'},
  key:{name:'Brass key',info:'Opens the box by the blue skiff at the docks.',icon:'key'},
  flower:{name:'Starflower',info:'A small blue flower from the market. Give it to someone nearby.',icon:'flower'},
  token:{name:'Hearth token',info:'A gift from Elara. Drinks at the tavern are on the house.',icon:'flame'}
};
export const day=dayOf;
export const clock=clockAt;
export function activity(id,t,s){
  if(s?.trip?.id===id&&t>=s.trip.started&&t<=s.trip.due)return [s.trip.started,null,'Traveling together · '+s.trip.mode,'On the way to '+spots[s.trip.to].name+'.'];
  const sc=s?.scene;
  const p=s?.people[id],meetingWithYou=meetingAt(p,t);
  if(meetingWithYou){
    const a=meetingWithYou;
    const other=p.knownName||'my contact';
    const reason=a.visit?(a.invitedBy?cast[a.invitedBy]?.name||'A friend':other)+' invited me to '+locationLabel(s,a.place,a.room)+' for '+clock(a.arrival)+'.':
       'Agreed to meet '+other+' at '+spots[a.place].name+' at '+clock(a.time)+'.';
    if(t<a.arrival)return [a.depart,null,'On the way to '+spots[a.place].name,reason];
    return [a.arrival,a.place,a.status==='kept'?'Spending time with '+other:'Waiting for '+other,reason];
  }
  if(p?.dismissed&&t>=p.dismissed.since&&t<p.dismissed.until)return returnActivity(s,id,t)||[p.dismissed.since,null,'Away','Said goodbye and left.'];
  const sharing=participantTask(s,id,t);
  if(sharing)return sharing;
  const hosting=hostingAt(s,id,t);
  if(hosting){
    const {a,guest}=hosting,name=cast[guest].name;
    const reason='I invited '+name+' to '+locationLabel(s,a.place,a.room)+' for '+clock(a.arrival)+'.';
    if(t<a.host.arrival)return [a.host.depart,null,'On the way to '+spots[a.place].name,reason];
    return [a.host.arrival,a.place,(t<a.arrival?'Waiting for ':'Spending time with ')+name,reason];
  }
  const visit=p?.visit;
  if(visit&&t>=visit.since&&t<visit.until)return [visit.since,visit.place,visit.task||'Visiting',visit.reason||'A recent meeting.'];
  const returning=returnActivity(s,id,t);
  if(returning)return returning;
  const usual=weeklyAt(cast[id],t).filter(([m])=>m<=t%1440).at(-1);
  const plan=s?.people[id]?.life?.plans.find(p=>p.from<=t&&p.to>t);
  const meeting=appointment(s,id,t);
  if(sc&&t>=sc.since&&t<sc.until){
    if(sc.guests.includes(id))return [0,sc.place,'Visiting','Invited to this scene.'];
    const remote=sc.contactId===id&&(sc.contactMode==='text'||sc.contactMode==='call');
    if((sc.closed||remote)&&(meeting?meeting.place:plan?plan.loc:usual[1])===sc.place)
      return [0,null,'Away',remote?'Contacted you by phone.':'Respecting a private meeting.'];
  }
  if(meeting)return [0,meeting.place,meeting.task,meeting.reason];
  if(s?.phone?.groups){
    const chat=groupAt(s,id,t);
    if(chat)return chat;
  }
  const outing=s&&gatheringAt(s,id,t);
  if(outing)return [outing.at,outing.place,outing.title,'Meeting a group of friends.'];
  // Learning about someone cannot summon them to the speaker’s location.
  // Guests and actual visits above take precedence over ordinary routines.
  if(p?.mentioned&&t>=p.mentioned.at&&t<p.mentioned.at+60)
    return [p.mentioned.at,null,'Elsewhere','Mentioned in conversation.'];
  if(usual[1]&&hasSchool(s?.config,usual[1])&&schoolStudent(cast[id])&&!freeDay(cast[id],t)&&period(cast[id],t))
    return [usual[0],usual[1],period(cast[id],t)[1],'Following the school timetable.'];
  if(plan)return [0,plan.loc,plan.task,plan.reason];
  const atHome=usual[1]&&s?.config&&homeRoutine(s.config,id,t,usual[1],false);
  if(atHome)return [usual[0],usual[1],atHome.task,atHome.reason];
  if(s?.config?.atlas&&usual[2]==='Having lunch between classes'&&(day(t)+seedOf(id))%2===0)
    return [usual[0],roleKey(s.config,'tavern',townOf(s.config,cast[id])),'Having lunch near campus','Getting out between classes.'];
  return [...usual,freeDay(cast[id],t)&&!/shift/.test(usual[2])?'A day off from the usual schedule.':
    usual[1]?'Following the usual daily routine.':/work|shift|study|class|lecture|teaching/i.test(usual[2])?'Working away from the mapped places.':'Off duty at home.'];
}
const sameArea=(s,id,t)=>activity(id,t,s)[1]===s.place&&actorRoom(s,id,t,s.place)===areaKey(s);
export const present = s=>s.trip?[s.trip.id]:ids.filter(id=>sameArea(s,id,s.time));
export const journey = (from,to,cfg) => travelTime(cfg,from,to);
export const names = list=>list.map(id=>cast[id].name).join(', ').replace(/, ([^,]+)$/,' and $1');
export const clamp = (n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
// This runtime flag is never part of a save, character card or checkpoint.
export function useModel(s,enabled){
  if(s)Object.defineProperty(s,'usingModel',{value:!!enabled,configurable:true,enumerable:false});
  return s;
}
import {hasSchool,schoolStudent,period} from './school.js';
export function add(s,who,text,extra={}) {
  const person=who==='you'||who==='thought'?'player':who;
  const outfit=s.config&&(person==='player'?s.config.player:s.config.cast[person])?.outfits?wornKey(s,person):null;
  const source=s.people[who]&&!extra.delivery?{source:{backend:'builtin'}}:{};
  s.log.push({who,text,time:s.time,...source,...(outfit?{outfit}:{}),...extra});
  if(s.log.length>450){
    s.log.shift();
    if(s.lastReply?.follow)s.lastReply.follow.index--;
    if(s.lastReply?.retryNext)s.lastReply.retryNext.index--;
    if(s.lastReply&&--s.lastReply.index<0)delete s.lastReply;
  }
  return s.log.at(-1);
}
export function note(s,text) {
  s.journal.unshift({time:s.time,text,place:s.place});
  s.journal.length=Math.min(s.journal.length,150);
}
export function memory(s,id,text,kind='witnessed',place=s.place) {
  let p=s.people[id];
  const m={time:s.time,turn:s.turn,text,kind,place};
  const card=s.config?.cast?.[id];
  keepExperience(p,m,card);
  p.important||=[];
  if(kind==='private'||kind==='important'||/promis|secret|my name is|call me|true nature|debt|received|receipt|paid|transform|confess|fallen for|forgive|apolog|died|love you|remember this|birthday|allergic|favorite|favourite|my family|marry|owe you|dating/i.test(text)){
    keepImportant(p,m,card);
  }
  return m;
}
// Record what this listener knows. The words, not the name in the
// byline, determine whether this is an important memory.
export function playerMemory(s,listener,verb,words,kind='witnessed',place=s.place){
  const m=memory(s,listener,words,kind,place);
  m.playerLabel=heardName(s.people[listener]);
  m.text=m.playerLabel+' '+verb+': '+words;
  return m;
}
// An ordinary conversation between two people sounds different from a
// whisper. Preserve the medium and remember who was there, even if a
// third person walks in before the next turn.
export function exchangeMemory(s,listener,text,{id,channel,quiet,witnesses,place,shown,row,index,incidentTag},verb){
  const kind=quiet?'private':'witnessed',where=channel?null:place||s.place;
  const m=verb?playerMemory(s,listener,verb,text,kind,where):memory(s,listener,text,kind,where);
  if(incidentTag&&!channel)m.incidentTag=incidentTag;
  if(!verb&&!shown)m.speaker=id;
  // Even a one-word “Yes” can be a turning point for this speaker.
  if(!verb&&listener===id&&(row||s.log[index])?.relationshipChange&&s.people[id].important.at(-1)!==m){
    keepImportant(s.people[id],m,s.config.cast[id]);
  }
  m.partner=id;
  if(!quiet&&witnesses?.length===1)m.oneToOne=true;
  if(verb)recordHeard(s,listener,m);
  return m;
}
export function makePerson(){return {trust:28,affection:0,anger:0,memories:[],important:[],topics:{},seen:false,met:false};}
export function begin(includeDemo=!!cast.elara,place='tavern') {
  let s={version:1,calendarVersion:1,personalVersion:1,time:1182,place,coins:12,hp:10,bag:{bread:1,tonic:1},name:'Traveler',
    people:{},last:'elara',quest:{stage:0,visit:false,taken:false,resolved:false,attempts:0},
    log:[],journal:[],turn:0,away:'paused',savedAt:Date.now()};
  for(let id of ids)s.people[id]={...makePerson(),trust:id==='elara'?40:28};
  if(!includeDemo){s.last=null;s.quest.free=true;s.quest.resolved=true;return s;}
  for(let id of present(s))s.people[id].seen=true;
  add(s,'narrator','Rain taps against the tavern windows. As you pull up a stool, Elara slips a sealed letter beneath the bar. Across the room, Marcus looks up from his drink.');
  add(s,'elara','“You’re back.” She slides a glass your way. “Tell me, are you here for a drink or a little trouble?”');
  memory(s,'elara','You hid a sealed letter, then offered the traveler a drink or a little trouble.');
  note(s,'Elara hid a sealed letter under the bar. Marcus was watching.');
  return s;
}
export function adjust(s,id,trust=0,affection=0,anger=0) {
  const p=s.people[id];
  p.trust=clamp(p.trust+trust);p.affection=p.noRomance||p.rejected?0:clamp(p.affection+Math.round(affection*({slow:.5,natural:1,bold:1.6,off:0}[s.config?.romance]??1)));p.anger=clamp(p.anger+anger);
}
export function bond(p) {
  return p.anger>=15?'Wary':p.trust<25?'Guarded':p.affection>=24&&p.trust>=50?'Fond of you':p.trust>=65?'Trusted friend':p.trust>=45?'Friendly':p.met?'Acquainted':'Just met';
}
export function grant(s,id,n=1) {
  s.bag[id]=(s.bag[id]||0)+n;
  if(s.bag[id]<=0)delete s.bag[id];
}
export function observe(s) {
  if(s.transformed)publicSign(s);
  for(let id of present(s)){
    let p=s.people[id];if(s.transformed)learnNature(s,id);p.seen=true;p.lastPlace=s.place;p.lastRoom=areaKey(s);p.lastSeen=s.time;
    const a=meetingAt(p,s.time);
    if(!s.trip&&a&&a.status==='confirmed'&&a.arrival<=s.time&&a.place===s.place&&(a.room||'main')===areaKey(s)){
      a.status='kept';a.metAt=s.time;p.met=true;feel(s,id,'met',a.title);
      if(s.outreach?.id===id&&s.outreach.reason==='waiting')delete s.outreach;
      if(a.visit){
        const spot=locationLabel(s),guest=cast[id].name;
        note(s,guest+' joined you at '+spot+'.');
        if(a.host&&sameArea(s,a.invitedBy,s.time))
          memory(s,a.invitedBy,guest+' came to '+spot+' at '+clock(s.time)+' as I arranged.','important');
        memory(s,id,'I met '+(p.knownName||'my contact')+' at '+spot+' at '+clock(s.time)+
          (a.invitedBy?' after '+cast[a.invitedBy].name+' invited me over.':' as we agreed.'),'important');
      }else{
        note(s,'Met '+cast[id].name+' for '+a.title+' at '+locationLabel(s)+'.');
        memory(s,id,'I met '+(p.knownName||'my contact')+' for '+a.title+' as agreed at '+clock(a.time)+'.','important');
      }
      s.last=id;delete s.awaitAddress;
    }
  }
}
export function hint(s){
  let q=s.quest;
  if(q.free)return s.scene?.premise||localNotes(s)||'Explore and meet the residents.';
  if(q.resolved)return 'The debt is settled. Elara’s hearth token earns you free drinks.';
  if(s.bag.receipt)return 'Show the signed receipt to Elara or Darius.';
  if(s.bag.key)return 'Use the brass key on the box at Moonlit Docks.';
  if(q.stage>=2)return 'Search the brass-bound box beside the blue skiff at Moonlit Docks.';
  if(q.stage>=1)return 'Ask Marcus or Nia about the missing receipt. You could also pay Darius 8 gold.';
  return 'Ask Elara why she hid the letter.';
}
export function clue(s,stage){
  if(!s.quest.resolved&&s.quest.stage<stage){s.quest.stage=stage;note(s,hint(s));}
}
export function revealDebt(s){
  const q=s.quest;
  if(q.taken&&!q.knownTaken){q.knownTaken=true;note(s,'Darius took the tavern seal as collateral. He will return it for proof or payment.');}
}
function eventAt(s,witness) {
  const q=s.quest;
  if(q.resolved||q.free)return;
  const now=s.time%1440,tavern=storyKey(s.config,'tavern'),here=witness&&s.place===tavern;
  if(!q.visit&&now===1200){
    q.visit=true;
    const event='Darius lays a contract on the bar. “Eight gold or proof of payment by nine, Elara. Otherwise I take the tavern seal.”';
    for(let id of ids.filter(k=>activity(k,s.time,s)[1]===tavern))memory(s,id,event,'important',tavern);
    if(here){add(s,'narrator',event);clue(s,1);note(s,'At nine, Darius will take the tavern seal unless he gets 8 gold or a receipt.');}
  }
  if(!q.taken&&q.visit&&now===1260){
    q.taken=true;
    const event='Elara presses the tavern seal into Darius’s palm. “You’ll give it back the moment I prove you wrong.”';
    for(let id of ids.filter(k=>activity(k,s.time-1,s)[1]===tavern))memory(s,id,event,'important',tavern);
    if(here){add(s,'narrator',event);clue(s,1);revealDebt(s);}
  }
}
// Jump between schedule boundaries. Off-screen events affect the people present there,
// but only witnessed events enter the player's transcript.
export function advance(s,minutes,witness=true){
  if(s.pendingCheck)return;
  const end=s.time+Math.round(clamp(minutes,0,10080)),start=s.time;
  if(end>start)ensurePopulation(s);
  const notice=witness&&minutes<=120?(id,pick)=>observedWork(s,id,pick,present(s),memory,add):null;
  let changes=[];
  for(let d=day(start)-1;d<day(end);d++){
    const ticks=new Set([0,390,465,480,510,785,1120,1280,1380,750,900,950,1020,1125,meetEnd,1190,1192,1200,1215,1220,1230,1260,1275,1320,1340,s.scene?.until%1440||0,...ids.flatMap(id=>[...weeklyAt(cast[id],d*1440).map(a=>a[0]),s.people[id].visit?.until%1440||0,s.people[id].dismissed?.until%1440||0,...planTimes(s.people[id]),...contactTimes(s.people[id],d)])]);
    if(s.config?.atlas)for(const minute of [720,...dailyBoundaries])ticks.add(minute);
    if(witness&&isAddress(s.config,s.place))for(const minute of homeTimes)ticks.add(minute);
    if(s.lifeOptions?.society)ticks.add(1250);
    if(s.threads)storyClock(s,ticks,d);
    if(s.phone?.groups)chatClock(s,ticks,d);
    if(s.config?.atlas?.towns)for(const id of ids)returnStops(s,id,d,ticks);
    if(s.pastime){
      const q=s.pastime;
      for(const at of [q.paused?q.since+15:endsAt(q),...Object.values(q.companions)]){
         if(Math.floor(at/1440)===d)ticks.add(at%1440);
      }
    }
    const decisions=s.config?.atlas?decisionQueue(cast,ids,d,start,end):new Map();
    const reading=[];
    if(waitingForPhone(s))for(let n=0;n<1440;n+=10)reading.push(n);
    for(const m of [...new Set([...ticks,...decisions.keys(),...reading])].sort((a,b)=>a-b)){
      let t=d*1440+m;
      if(t<=start||t>end)continue;
      s.time=t;
      // At a personal decision boundary, only visit the people who are
      // due. Shared deadlines, encounters and appointments run first.
      if(!ticks.has(m)){discretionaryStep(s,decisions.get(m),activity,notice);if(reading.length&&m%10===0)tickPhone(s);continue;}
      if(s.threads)advanceStories(s);
      if(m===0) for(let p of Object.values(s.people))p.anger=Math.max(0,p.anger-5);
      const before=s.trip?[s.trip.id]:ids.filter(id=>sameArea(s,id,t-1));
      if(s.pastime){
        const q=s.pastime;
        for(const id of Object.keys(q.companions)){
           if(!participating(s,id,t-1))continue;
           const a=meetingAt(s.people[id],t);
           if(a&&(a.place!==s.place||(a.room||'main')!==q.room))q.companions[id]=t;
        }
        if(t===endsAt(q)){
          for(const id of Object.keys(q.companions))if(participating(s,id,t-1)){
             memory(s,id,'We finished '+q.title+' together.','witnessed');
             const p=s.people[id];
             if(q.companions[id]>t&&!meetingAt(p,t)&&(!p.visit||p.visit.until<t+10)){
               p.visit={place:q.place,room:q.room,since:t,until:Math.min(t+10,q.companions[id]),
                  task:'Taking a short break',reason:'Just finished '+q.title+' together.'};
             }
          }
          delete s.pastime;
          add(s,'event',q.title+' finished · '+q.duration+' min',{literal:true});
        }
      }
      for(const id of ids){
        const p=s.people[id];
        for(const a of p.arrangements||[]){
          if(t===a.until&&a.status==='confirmed'){
            a.status='missed';feel(s,id,'missed',a.title);
            const at=locationLabel(s,a.place,a.room||'main');
            memory(s,id,'We missed each other at '+at+' for our '+dayTime(a.time)+' plan.','important',a.place);
            note(s,'Missed '+a.title+' with '+cast[id].name+' at '+at+'.');
          }
        }
      }
      pruneStrangers(s);
      interaction(s,cast,activity,memory,add,witness);
      discretionaryStep(s,decisions.get(m),activity,notice);
      let after=present(s);
      if(s.lifeOptions?.society){
        stepCommunity(s,activity,after,add,memory,witness);
        if([1125,1170,1220].includes(m))after=present(s);
      }
      if(m===750||m===1125)meetLocals(s,activity,after);
      dressForDay(s,activity,(id,item,why)=>{
        const visible=witness&&(id==='player'||after.includes(id));
        const line=(id==='player'?'You change':cast[id].name+' changes')+' into '+item.name+'.';
        if(visible){add(s,'event',line+' · '+why,{literal:true});for(const other of after)memory(s,other,line);}
        else if(id!=='player')memory(s,id,'I changed into '+item.name+'. '+why+'.');
      });
      if(s.physical)reconcilePhysical(s,after);
      const enter=after.filter(id=>!before.includes(id)),exit=before.filter(id=>!after.includes(id));
      const movement=(list,verb)=>{
        if(!list.length||!witness)return;
        const visit=list.length===1&&meetingAt(s.people[list[0]],verb==='leave'?t-1:t);
        const role=visit?.invitedBy&&relativeTerm(s,visit.invitedBy,list[0],false);
        const subject=role?cast[visit.invitedBy].name.split(' ')[0]+'’s '+role:names(list);
        let text=subject+' '+verb+(list.length===1?'s':'')+'.';
        if(minutes<=120&&list.length===1&&isAddress(s.config,s.place)){
          const at=verb==='leave'?t:t-1,id=list[0];
          if(activity(id,at,s)[1]===s.place){
            const room=actorRoom(s,id,at,s.place);
            if(room&&room!==areaKey(s))text=subject+(verb==='leave'?' heads toward ':' comes in from ')+spokenRoom(s,s.place,room)+'.';
          }
        }
        if(minutes<=120)add(s,'event',text);
        else changes.push(text);
      };
      movement(enter,'arrive');
      eventAt(s,witness);
      movement(exit,'leave');
      if(witness)observe(s);
      if(reading.length||s.phone?.groups)tickPhone(s);
      considerSurprises(s,activity,after);
      considerContact(s,after,activity,witness);
    }
  }
  if(s.config?.magic){
    const hours=Math.floor(((s.recovery||0)+end-start)/60);
    const gain=cap=>Math.ceil(cap*s.config.laws.regen/100)*hours;
    s.recovery=((s.recovery||0)+end-start)%60;
    s.mana=Math.min(s.config.player.maxMana,s.mana+gain(s.config.player.maxMana));
    for(const id of ids)s.people[id].mana=Math.min(cast[id].maxMana,s.people[id].mana+gain(cast[id].maxMana));
  }
  if(end>start)advancePopulation(s,end);
  s.time=end;pruneStrangers(s);
  if(s.hunterTrail&&!activeTrail(s))delete s.hunterTrail;
  if(s.incident)reconcileIncident(s);
  if(s.physical)reconcilePhysical(s,present(s));
  if(witness&&changes.length)add(s,'event',present(s).length?names(present(s))+' '+(present(s).length>1?'are':'is')+' here now.':'The place is quiet now.');
  if(!present(s).includes(s.last))s.last=null;
  forgetExpired(s,present(s));
  if(witness)observe(s);
}
export function awayMinutes(s,now=Date.now()){
  if(s.trip||s.invite||['ring','call'].includes(s.phone?.active?.mode))return 0;
  let elapsed=Math.max(0,(now-s.savedAt)/60000);
  return s.away==='live'?Math.min(10080,Math.floor(elapsed)):s.away==='slow'?Math.min(10080,Math.floor(elapsed/6)):0;
}
// All routes use the same entrance, including trips with a companion.
export function openChapter(s){
 const q=s.campaign;
 if(!q||q.phase!=='trail'||q.opened||q.paused||s.config.playStyle==='life'||s.incident||!atSite(s))return;
 const text=opening(q);
 q.opened=true;
 add(s,'narrator',text,{literal:true});
 q.witnesses=present(s);
 for(const id of q.witnesses)memory(s,id,text,'witnessed');
}
export function arrival(s,entered=false){
  if(s.physical)reconcilePhysical(s,present(s));
  s.hereSince=s.time;activePopulation(s);
  const idsHere=present(s);
  let line=areaKey(s)!=='main'||s.config?.atlas?.roomEdits?.[s.place]?.main?roomNotes(s)||spots[s.place].scene:spots[s.place].scene;
  if(!s.config?.atlas&&s.place==='docks'&&(s.bag.receipt||s.quest.resolved))line='River water laps at the pilings. The blue skiff rocks against its mooring.';
  if(!s.config?.atlas&&s.place==='tavern'&&!idsHere.includes('elara'))line='The common room is quiet. A few coals still glow in the grate.';
  if(!s.config?.atlas&&s.quest.free&&s.place==='docks')line=spots.docks.scene.split('. ')[0]+'.';
  if(areaKey(s)==='main'&&residence(s.config,s.place))line+=roomTitle(s)==='Front door'?' You’re at the front door.':' You arrive at '+roomTitle(s)+'.';
  if(idsHere.length)line+=' '+idsHere.map(id=>cast[id].name+' is '+activity(id,s.time,s)[2].toLowerCase()+'.').join(' ');
  else if(!s.config?.atlas)line+=' There’s nobody here to talk to.';
  add(s,'narrator',line,s.config?.atlas?{literal:true}:{});
  if(entered){onNewArrival(s);openChapter(s);}
  observe(s);
}
export function roadside(s,to){
  if(!s.config?.atlas)return;
  const n=s.roadCount||0;s.roadCount=n+1;
  if(n%3!==0)return;
  const site=offerSite(s.config,n,townAt(s.config,to));
  if(!site||site.name===spots[to].name)return;
  const mode=s.trip?.mode||s.config.atlas.transport;
  const text=/flight|airship|broom|balloon|carpet|griffin|plane|wings/i.test(mode)?
    'From above, you spot a trail leading to '+site.name+'.':
    /train|bus|subway|tram/i.test(mode)?'A route map by the window shows a stop near '+site.name+'.':
    /boat|ship|ferry|raft/i.test(mode)?'A dockside sign points the way to '+site.name+'.':
    discoveryText(s.config,site,n/3);
  add(s,'narrator',text,{literal:true,placeOffer:{...site,town:townAt(s.config,to)}});
  if(s.trip)memory(s,s.trip.id,text,'witnessed');
}
export function travel(s,to,onArrival){
  if(to===s.place){arrival(s);return;}
  const cost=journey(s.place,to,s.config),label=routeLabel(s.config,s.place,to);
  leaveCompany(s);
  advance(s,cost,false);roadside(s,to);s.place=to;s.last=null;delete s.room;delete s.awaitAddress;
  add(s,'event',spots[to].name+' · '+cost+' min '+label,{literal:true});
  onArrival?.();
  arrival(s,true);
  if(!s.quest.resolved&&to===storyKey(s.config,'docks'))clue(s,2);
}
export function parseWait(str,t){
  const a=str.toLowerCase();
  if(!/^(?:i\s+)?(?:wait|pass time|rest|sleep|nap|stay|skip|fast forward|let time pass|spend)\b/.test(a))return 0;
  if(/\b(until|till|to)\b/.test(a)){
    let m=a.match(/(?:until|till|to)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
    let goal=/dawn|sunrise|morning/.test(a)?420:/midnight/.test(a)?0:/noon/.test(a)?720:/dusk|evening/.test(a)?1080:null;
    if(m&&+m[1]<24&&+(m[2]||0)<60)goal=(m[3]?+m[1]%12+(m[3]==='pm'?12:0):+m[1])*60+Number(m[2]||0);
    if(goal!==null)return (goal-t%1440+1440)%1440||1440;
  }
  if(/half (?:an? )?hour/.test(a))return 30;
  const nums={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,ten:10,fifteen:15,thirty:30};
  let total=0;
  for(const m of a.matchAll(/\b(\d+|an?|one|two|three|four|five|six|seven|eight|ten|fifteen|thirty)\s*(hours?|h(?:rs?)?|minutes?|min(?:s)?|m|days?|d)\b/g)){
    total+=(nums[m[1]]||+m[1])*(m[2][0]==='h'?60:m[2][0]==='d'?1440:1);
  }
  return Math.min(1440,total||(/sleep/.test(a)?480:/nap/.test(a)?60:15));
}

// A real exchange gets a little time to finish across a shift boundary.
// Personal appointments and agreed journeys take precedence over this hold.
export function holdConversation(s,id){
 if(!s.config?.atlas||s.trip||participating(s,id)||!present(s).includes(id))return;
 const p=s.people[id];
 const appointment=meetingAt(p,s.time);
 if(appointment&&appointment.until>s.time+12||p.visit&&p.visit.until>s.time+12)return;
 p.visit={place:s.place,room:areaKey(s),since:s.time,until:s.time+12,task:'In conversation',reason:'Finishing a conversation.'};
}
export function leaveCompany(s,companion=null){
 for(const id of present(s)){
   const p=s.people[id],plan=meetingAt(p,s.time);
   if(plan?.status==='kept')plan.until=s.time;
   if(id===companion){leaveHosting(s,id);continue;}
   if(s.config?.atlas&&id===s.last&&(!p.visit||p.visit.until<s.time+10)){
     p.visit={place:s.place,room:areaKey(s),since:s.time,until:s.time+10,task:'Taking a short break',reason:'Remaining behind after a conversation.'};
   }else if(p.visit?.reason==='Finishing a conversation.'){
     p.visit.task='Taking a short break';p.visit.reason='Remaining behind after a conversation.';
   }
 }
 delete s.pastime;
 s.last=null;
}
export function partWays(s,id){
 if(s.trip||!present(s).includes(id))return;
 const p=s.people[id],a=meetingAt(p,s.time);
 if(a?.status==='kept')a.until=s.time;
 leaveHosting(s,id);
 if(s.pastime)delete s.pastime.companions[id];
 delete p.visit;
 const until=s.scene?.guests.includes(id)&&s.scene.place===s.place?s.scene.until:0;
 p.dismissed={since:s.time,until:Math.max(s.time+30,until),...(s.config.atlas?.towns?{fromTown:currentTown(s)}:{})};
 memory(s,id,'We said goodbye at '+locationLabel(s)+' and went our separate ways.');
 s.last=null;s.awaitAddress=true;
 if(s.physical)reconcilePhysical(s,present(s));
 if(s.incident?.actor===id)reconcileIncident(s);
 add(s,'event',cast[id].name+' heads off.',{literal:true});
}
// A knock costs a minute. Only someone who is actually inside, awake and
// free can come to the door. A knock alone creates no dialogue request.
export const atDoor=s=>residence(s.config,s.place)&&areaKey(s)==='main'&&!s.trip&&!s.invite&&!s.phone?.active;
export function knock(s){
 if(!atDoor(s))return false;
 advance(s,1,false);
 const person=household(s.config,s.place).find(id=>{
   const p=s.people[id];
   const [,place,task]=activity(id,s.time,s);
   return place===s.place&&!meetingAt(p,s.time)&&!/sleep|resting at home/i.test(task)&&
      ![null,'bedroom','bath'].includes(actorRoom(s,id,s.time,s.place))&&p.anger<15;
 });
 if(!person){
   add(s,'narrator','Your knock fades. No one answers the door.',{literal:true});
   return true;
 }
 const p=s.people[person],name=cast[person].name;
 if(!present(s).includes(person)){
   p.visit={since:s.time,until:s.time+15,place:s.place,room:'main',task:'Answering the door',reason:'Heard a knock at home.'};
   add(s,'narrator','Footsteps approach. '+name+' opens the door.',{literal:true});
 }else add(s,'narrator',name+' is already at the door.',{literal:true});
 s.last=person;delete s.awaitAddress;
 memory(s,person,'I answered a knock at my front door and found '+(p.knownName||'a visitor')+' there.','private');
 return true;
}
export function moveRoom(s,{room,title,description},companion=null){
 if(!s.config?.atlas||s.trip||s.invite||s.pendingCheck||s.phone?.active)return false;
 if(companion&&!present(s).includes(companion))return false;
 if(title)room=createRoom(s,title,description);
 if(!areas(s).some(([key])=>key===room))return false;
 if(room===areaKey(s))return false;
 const old=roomTitle(s);
 leaveCompany(s,companion);
 const duration=room==='main'||areaKey(s)==='main'?1:2;
 advance(s,duration,false);
 s.room=room;s.last=null;delete s.awaitAddress;
 if(companion){
   s.people[companion].visit={since:s.time,until:s.time+60,place:s.place,room,task:'Spending time with you',reason:'You came here together.'};
   s.last=companion;
   memory(s,companion,'We left '+old+' and went to '+roomTitle(s)+' together.');
 }
 add(s,'event',roomTitle(s)+(companion?' with '+cast[companion].name:'')+' · '+duration+' min',{literal:true});
 arrival(s,true);
 return true;
}
