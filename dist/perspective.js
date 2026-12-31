import {dateName,weeklyAt,freeDay} from './weekly.js';
import {activity,cast,clock,day,spots} from './world.js';
import {actorRoom,areas,roomTitle} from './rooms.js';
import {dayTime,meetingAt} from './agenda.js';
import {activityContext} from './decision-memory.js';
import {personalGoal} from './pursuits.js';
import {shieldBackground} from './identity.js';

// Only this person's routine, current room, and experiences. The model can
// make choices with these facts without having to invent a day or a motive.
export function perspective(s,r,location){
 if(!s.config.atlas)return;
 const {id,channel,input}=r,p=s.people[id],life=p.life;
 const current=s.time,[,place,task,why]=location;
 const scene={weekday:dateName(current)};
 if(freeDay(cast[id],current))scene.dayOff=true;
 const project=activityContext(s,r);
 if(project)scene.project=project;
 const goal=personalGoal(s,id,input,r.initiative&&['checkIn','bond'].includes(r.outreachReason));
 if(goal)scene.personalGoal=goal;
 if(why&&!meetingAt(p,current)&&!/routine|this scene|Contacted you by phone|private meeting|Finishing a conversation|Remaining behind|invited|recent meeting/i.test(why)){
   scene.reason=shieldBackground(s,id,{history:why}).history;
 }
 const scheduleQuestion=/\b(?:free|shift|doing|work|class|after|break|leave|coming|busy|later|off|finish|plans?|dinner|lunch|tonight|available|today|tomorrow|when)\b/i.test(input);
 const discussDay=r.initiative||/\b(?:your day|how (?:are|were|have) you|what happened|up to|anything (?:new|interesting)|have you been|how did|earlier|this morning|did you)\b/i.test(input);
 if(!channel&&!s.trip&&place){
   const here=actorRoom(s,id,current,place);
   if(here!=='main')scene.setting=areas(s,place).find(([key])=>key===here)?.[2];
   // Other people are visible by role. Share names only if the speaker
   // has a relationship with, or has been introduced to, that actor.
   const others=r.witnesses.filter(k=>k!==id&&cast[k]);
   if(others.length)scene.inEarshot=others.slice(0,6).map(k=>{
     const tie=p.castTies?.[k];
     const known=life.encounters.some(e=>e.other===k)||(!tie?.quiet&&(!!tie||life.contacts[k]>=45));
     const role=shieldBackground(s,k,cast[k]).role;
     return known?cast[k].name+' ('+role+')':role;
   });
 }
 if(discussDay){
    const e=life.encounters.find(x=>x.outcome&&x.time<=current&&current-x.time<720);
    if(e)scene.experience={when:dayTime(e.time),where:e.formerPlace||spots[e.place]?.name,what:e.outcome};
 }
 if(!s.trip&&!meetingAt(p,current)){
    const dayStart=current-current%1440;
    const events=new Set([s.scene?.until,p.visit?.until,p.dismissed?.until,
      ...weeklyAt(cast[id],current).map(([m])=>dayStart+m),
      ...life.plans.flatMap(x=>[x.from,x.to]),
      life.meeting?.time,(life.meeting?.time??-31)+30,
      ...(p.arrangements||[]).filter(a=>a.status==='confirmed').map(a=>a.depart)]);
    const next=[];
    let previous=task;
    for(const t of [...events].filter(n=>n>current&&n<(day(s.time)*1440)).sort((a,b)=>a-b)){
       if(!scheduleQuestion&&t-current>20)break;
       const [,venue,nextTask]=activity(id,t,s);
       if(!nextTask||nextTask===previous)continue;
       previous=nextTask;
       next.push({time:clock(t),activity:nextTask,where:venue?spots[venue]?.name:undefined,
          room:venue?roomTitle(s,venue,actorRoom(s,id,t,venue)):undefined});
       if(next.length>=(scheduleQuestion?4:1)||meetingAt(p,t))break;
    }
    if(next.length)scene.laterToday=next;
 }
 return Object.keys(scene).length?scene:undefined;
}
