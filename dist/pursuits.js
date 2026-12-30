// Personal goals span many short actions. Only work actually performed
// can move them forward, at most one practice day per calendar day.
// These goals are separate from the player's quests and relationships.
import {fields,projectById,projectOptions} from './activities.js';
import {seedOf} from './names.js';
import {dayTime} from './agenda.js';
const day=1440;
const date=t=>Math.floor(t/day);
const fieldById=new Map(fields.map(f=>[f.id,f]));
const name=g=>fieldById.get(g.field).name;
const paths={
 series:['Finish two different projects',3,2],
 practice:['Build a regular practice habit',5,1],
 challenge:['Try an unfamiliar technique and finish a project',3,1]
};
const tests=g=>g.kind!=='challenge'||g.experiments>0;
const achieved=g=>g.days>=paths[g.kind][1]&&g.finished.length>=paths[g.kind][2]&&tests(g);
const recently=(d,time)=>d.pastGoals?.[0]&&time-d.pastGoals[0].ended<2*day;
const goals=Object.keys(paths);
function start(d,card,id,a,now){
 const field=fieldById.get(a.field);
 // An observed affinity or a stated aim provides the basis for a longer
 // interest. A single passing experiment need not become a lasting goal.
 if(field.world==='magic'||recently(d,now)||a.method===7)return;
 const profile=[card.interest,card.role,card.personality].filter(Boolean).join(' ').slice(0,700);
 const role=field.match.test(profile),aligned=card.goal===field.goal;
 const familiarity=(d.skills[field.id]||0)>=14;
 if(!role&&!aligned&&!familiarity)return;
 const seed=seedOf(id+'|'+field.id+'|'+date(now)+'|'+(d.goalsMet||0));
 if(!role&&(!aligned||familiarity)&&seed%3!==0)return;
 if(!role&&d.pastGoals?.[0]?.field===field.id&&d.pastGoals[0].status==='paused')return;
 const previous=d.pastGoals?.[0]?.kind;
 const kinds=goals.filter(k=>k!==previous);
 return {field:field.id,kind:kinds[seed%kinds.length],why:role?'interest':aligned?'priority':'experience',
    started:now,last:now,days:0,steps:0,experiments:0,setbacks:0,shared:0,finished:[]};
}
function archive(d,now,status){
 const g=d.goal;
 (d.pastGoals??=[]).unshift({...g,status,ended:now});
 d.pastGoals.length=Math.min(d.pastGoals.length,12);
 if(status==='reached')d.goalsMet=(d.goalsMet||0)+1;
 delete d.goal;
}
export function reviewGoal(d,now){
 const g=d?.goal;
 if(!g)return;
 // Shelve a stalled project. It doesn't turn into a success, a failure
 // of the relationship, or a reason to abandon work or an appointment.
 if(now-g.last>=6*day||now-g.started>=21*day)archive(d,now,'paused');
}
export function pursue(d,card,id,now,action,outcome,withHelp=false){
 reviewGoal(d,now);
 if(!d.goal&&!withHelp){
    const chosen=start(d,card,id,action,now);
    if(chosen)d.goal=chosen;
 }
 const g=d.goal;
 if(!g||action.field!==g.field)return;
 if(!g.steps||date(g.last)!==date(now))g.days++;
 g.last=now;g.steps++;g.latest=action.key;
 if(withHelp)g.shared++;
 else{
   if(action.method===4)g.experiments++;
   if(outcome==='snag')g.setbacks++;
   if(outcome==='finish'&&!g.finished.includes(action.key))g.finished.push(action.key);
 }
 if(!achieved(g))return;
 archive(d,now,'reached');
 return true;
}
// The next decision can prefer a useful step today. Other priorities,
// lack of time, lack of energy, existing plans and delays still matter.
export function pursuitWeight(g,now,action){
 if(!g||g.field!==action.field)return 0;
 if(now-g.last>=6*day||now-g.started>=21*day)return 0;
 if(g.kind==='series'&&g.finished.includes(action.key))return 0;
 const startOfDay=date(g.last)<date(now);
 const needTrial=g.kind==='challenge'&&!g.experiments&&action.method===4;
 const resume=now-g.last>=2*day;
 return (resume?25:startOfDay?18:5)+(needTrial?19:0);
}
function progress(g){
 const [,days,total]=paths[g.kind];
 const done=g.finished.length;
 return Math.min(days,g.days)+' of '+days+' days · '+Math.min(done,total)+' of '+total+(total===1?' project':' projects')+
    (g.kind==='challenge'?' · '+(g.experiments?'Tried a new approach':'New approach still needed'):'');
}
export function goalView(g){
 const why={interest:'Fits a personal interest or occupation.',priority:'Supports a daily priority.',experience:'Builds on a skill they already use.'};
 return {field:name(g),title:paths[g.kind][0],progress:progress(g),
    recent:projectById.get(g.latest).topic,why:why[g.why],
    started:dayTime(g.started),last:dayTime(g.last),ended:g.ended!=null?dayTime(g.ended):undefined,
    status:g.status==='reached'?'Reached':g.status==='paused'?'Set aside':'Working toward it',
    setbacks:g.setbacks,shared:g.shared};
}
const goalQuery=/\b(?:your (?:personal )?(?:goals?|ambitions?|priorities|dreams?)|working (?:towards?|on)|what (?:are you|have you been) (?:trying|hoping|practicing|practising)|how (?:did|is|has) (?:your|the) (?:goal|practice|project)|what (?:have you|did you) (?:accomplish|finish)|proud of|what (?:do you|would you like to) (?:want to )?achieve)\b/i;
export function personalGoal(s,id,input='',share=false){
 const d=s.people[id].life?.decisions;
 if(!d)return;
 const explicit=goalQuery.test(input);
 const last=d.pastGoals?.[0],recent=last&&s.time-last.ended<day;
 const retrospective=/\b(?:accomplish|finish|proud of|what happened to|how did|did you meet|did you reach)\b/i.test(input);
 if(!explicit&&!(share&&recent&&last.status==='reached'))return;
 const g=retrospective&&last||(!explicit&&recent?last:d.goal||last);
 if(!g)return;
 const {field,title,last:when,status,progress,recent:subject,shared,setbacks}=goalView(g);
 return {field,aim:title,status,progress,lastWork:when,subject,...(shared?{practicedWithOthers:true}:{}),...(setbacks?{hitASetback:true}:{})};
}
export function goalAnswer(s,id,input){
 const g=personalGoal(s,id,input);
 if(!g)return;
 const work=g.subject;
 if(g.status==='Reached'){
    const step=g.aim.startsWith('Finish')?'finished two different projects':g.aim.startsWith('Build')?'managed to keep up a practice habit':'tried a new technique and finished a project';
    return 'I finally '+step+'. The last thing I worked on was '+work+'.';
 }
 if(g.status==='Set aside')return 'I put that goal on hold for a while. I was working on '+work+'.';
 const aim=g.aim[0].toLowerCase()+g.aim.slice(1);
 return 'I’m trying to '+aim+'. I’ve been working on '+work+'.';
}
export function validateGoals(d,time,valid){
 if(!d)return;
 const number=(n,max=time,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 function check(g,past){
   valid(!!g&&Object.hasOwn(paths,g.kind)&&['interest','priority','experience'].includes(g.why));
   valid(fieldById.has(g.field)&&fieldById.get(g.field).world!=='magic');
   const inField=k=>number(k,259)&&projectOptions.get(k*10)?.field===g.field;
   valid(inField(g.latest)&&number(g.last)&&number(g.started,g.last)&&number(g.days,date(g.last)-date(g.started)+1,1));
   valid(number(g.steps,d.total,g.days)&&number(g.experiments,g.steps)&&number(g.setbacks,g.experiments)&&number(g.shared,g.steps));
   valid(Array.isArray(g.finished)&&g.finished.length<=Math.min(g.steps,10)&&new Set(g.finished).size===g.finished.length&&g.finished.every(inField));
   if(past)valid(['paused','reached'].includes(g.status)&&number(g.ended,time,g.last)&&(g.status==='reached')===achieved(g));
   else valid(g.status==null&&g.ended==null&&!achieved(g));
 }
 if(d.goal!=null)check(d.goal,false);
 if(d.goalsMet!=null)valid(number(d.goalsMet,d.finished));
 if(d.pastGoals==null)return valid(!d.goalsMet);
 valid(Array.isArray(d.pastGoals)&&d.pastGoals.length<=12);
 let latest=d.goal?.started??time;
 for(const g of d.pastGoals){
    check(g,true);valid(g.ended<=latest);latest=g.started;
 }
 valid(d.pastGoals.filter(g=>g.status==='reached').length<=(d.goalsMet||0));
}
