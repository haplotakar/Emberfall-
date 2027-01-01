import {inclination,learnFrom} from './temperament.js';
import {participating} from './pastimes.js';
import {townOf} from './locality.js';
import {fieldWeight} from './city-profile.js';
import {populationIn} from './population.js';
// A deterministic utility planner for discretionary time. No AI call, wall
// clock, DOM, global random stream or speculative changes to game state.
// The catalogue is shared by all residents. Only viable actions for this
// moment compete. A visit, trip, class or accepted appointment takes priority.
import {fields,projectOptions} from './activities.js';
import {pursue,pursuitWeight} from './pursuits.js';
import {actions,everyday,logFor,recordDecision,recentCodes} from './decision-log.js';
import {bondMode,relationshipOptions,invitation} from './bonds.js';
import {meetingAt} from './agenda.js';
import {mayCast} from './magic.js';
import {modernWorld} from './regions.js';
import {placeKind} from './map.js';
import {seedOf} from './names.js';
const day=1440;
// Short windows of discretion, in minutes since midnight. Use a
// per-character schedule generated from stable ids and the in-world day.
// Rendering, time slicing and the presence of other residents cannot
// change a person's opportunity. No per-minute full-cast polling.
const windows={
 day:[[445,20],[748,25],[930,35],[1060,40],[1168,57],[1285,65]],
 home:[[460,46],[563,40],[668,42],[764,49],[894,75],[1055,38],[1180,64],[1310,52]],
 late:[[742,52],[851,52],[970,32],[1054,25],[1265,35]],
 traveler:[[484,55],[630,54],[767,49],[924,50],[1090,40],[1190,44],[1304,30]]
};
export function decisionQueue(cast,ids,index,start,end){
 const queue=new Map(),base=index*day;
 for(const id of ids){
   const plan=windows[cast[id].routine]||windows.day;
   const seed=mix(seedOf(id)^Math.imul(index+1,958723));
   for(const [offset,span] of plan){
      if(base+offset>end||base+offset+span<=start)continue;
      const minute=offset+Math.floor(vary(seed,offset)*span);
      if(base+minute<=start||base+minute>end)continue;
      if(!queue.has(minute))queue.set(minute,[]);
      queue.get(minute).push(id);
   }
 }
 return queue;
}
const effort=[0,1,2,1,2,3,1,1],duration=[10,15,20,15,25,35,12,20],advanceBy=[1,1,2,1,2,3,1,1];
const expertise=[1,2,1,2,3,4,2,3];
const allowed=(f,modern,magic)=>f.world==='any'||(f.world==='modern'?modern:f.world==='old'?!modern:magic);
function fieldsFor(s,id){
 const c=s.config.cast[id],modern=modernWorld(s.config.preset),magic=mayCast(s.config,c)&&c.awareness!=='unaware';
 return fields.filter(f=>allowed(f,modern,magic));
}
// Carry a share of background practice and work experience into skills
// the person can actually use. It is not an invented player memory.
const jobFields=[[16,9,7],[7,16,9],[19,22,13],[13,3,5],[4,5,12],[17,9,23],[9,14],[1,12,6,21],[8,20,23]];
export function carryExperience(s,id,resident){
 const skill=Math.min(35,Math.floor(resident.skill/7)+resident.rank*2);
 if(!skill)return;
 const fields=fieldsFor(s,id),list=jobFields[resident.job];
 const occupation=fields.filter(f=>list.includes(f.id));
 const matched=occupation.filter(f=>f.match.test(resident.role));
 const work=matched[0]||occupation[resident.bits%occupation.length];
 const hobby=fields.find(f=>f.id!==work?.id&&f.match.test(resident.interest));
 const d=logFor(s,id);
 if(work)d.skills[work.id]=skill;
 if(hobby&&skill>2)d.skills[hobby.id]=Math.floor(skill/3);
}
export const projectCount=(s,id)=>fieldsFor(s,id).reduce((n,f)=>n+8*f.items.length,0);
export function availableSubjects(s,id){
 return fieldsFor(s,id).map(f=>f.id);
}
// Local random-access noise. The same timestamp, actor and option have the
// same tie-break even if another character or a new option is added.
function mix(n){
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
const vary=(seed,code)=>mix(seed^Math.imul(code,0x45d9f3b))/4294967296;
function context(s,id,activity){
 const p=s.people[id],l=p.life,d=l.decisions,t=s.time;
 // An unopened message is an opportunity for the player. It does not
 // reserve the sender's time or stop them from living their day.
 if(s.trip?.id===id||s.phone?.active?.id===id||
    s.scene?.guests?.includes(id)&&t>=s.scene.since&&t<s.scene.until||
    participating(s,id,t)||p.visit&&t>=p.visit.since&&t<p.visit.until||p.dismissed?.until>t||
    meetingAt(p,t)||l.meeting&&t>=l.meeting.time&&t<l.meeting.time+30||
    t-(p.lastContact??-day)<20||t-(d?.soloAt??-day)<90||t-(d?.at??-day)<12||
    p.promises?.some(a=>a.by==='npc'&&a.status==='open'&&a.scheduledAt===t))return;
 const [,place,task]=activity(id,t,s);
 if(l.plans?.some(plan=>plan.from<=t&&t<plan.to&&
    (plan.goal==='income'||plan.goal==='duty'&&!/studying/i.test(task))))return;
 if(!task||/\b(?:away|asleep|on the way|sleep|sleeping|resting|patrol|on duty|in conversation|tending|serving|teaching|attending|lecture|in (?:an? )?(?:afternoon |morning )?class|waiting for|traveling|visiting|spending time|meeting|working|shift|finishing up work|finishing work|picking up extra work|trading supplies|delivering|starting patrol|checking cargo|keeping accounts)\b/i.test(task))return;
 const kind=placeKind(s.config,place),tags=[];
 const atHome=!place||['home','apartment','house'].includes(kind);
 if(!place&&!/home|breakfast|getting ready|lunch|dinner|relax|reading|winding down/i.test(task))return;
 const studying=/studying|library|lesson|coursework|project|preparing tomorrow/i.test(task);
 const ready=/getting ready|breakfast/i.test(task);
 if(studying)tags.push('quiet');
 else if(ready)tags.push('morning');
 else if(atHome||/at home|making lunch|winding down|relaxing|reading at home/i.test(task))tags.push('home');
 else if(/lunch|taking a break|drink/i.test(task))tags.push('break');
 else if(/walk|explor|taking in|route/i.test(task)||['park','landmark'].includes(kind))tags.push('outside');
 else if(kind==='market'||/shopping|groceries|picking up|errands/i.test(task))tags.push('errands');
 else if(kind==='work'||kind==='campus')tags.push('workshop');
 else tags.push('break');
 // A session describes the minutes just spent here, never future events.
 // Do not claim work during a class, journey or meeting that just ended.
 let minutes=0;
 for(const n of [35,25,20,15,12,10]){
   if(t-n<(s.scene?.since??0)||t-n<(d?.at??0)||t-n<(p.lastContact??0))continue;
   const before=activity(id,t-n,s);
   if(before[1]===place&&before[2]===task){minutes=n;break;}
 }
 if(!minutes)return;
 return {tags,place,task,minutes,studying,ready,atHome};
}
function allows(method,step,snag){
 if(!step)return method<=2;
 if(snag)return method===1||method===6;
 if(step>=5)return method===7;
 return method===3||method===4||method===5&&step>=2||method===6&&step>=3||method===7&&step>=4;
}
function agendaScore(d,s,f){
 if(!d)return 0;
 if(f.goal==='income'&&d.budgetAt!=null&&s.time-d.budgetAt<day)return 8;
 return 0;
}
export function decide(s,id,activity,inspect=false){
 const p=s.people[id],c=s.config.cast[id];
 if(!p?.life||!c||!s.config.atlas)return;
 const ctx=context(s,id,activity);
 if(!ctx)return;
 const l=p.life,d=l.decisions;
 const seed=mix(seedOf(id)^Math.imul(s.time+1,3051053));
 const seedPreference=seedOf(id+'|'+(c.interest||'')+'|'+(c.goal||''));
 const recent=recentCodes(d,10);
 const lastField=recent.map(k=>projectOptions.get(k)?.field).find(Boolean);
 const pool=inspect?[]:null;
 let choice,second,count=0;
 function consider(code,base,why){
   const previous=recent.indexOf(code);
   const penalty=previous<0?0:previous<3?58:21;
   const learned=Math.min(30,5*Math.log2(1+(d?.counts[code]||0)));
   const score=base+vary(seed,code)*40-penalty-learned;
   count++;
   if(pool)pool.push({code,score,why});
   if(!choice||score>choice.score){
     second=choice;choice={code,score,why};
   }else if(!second||score>second.score)second={code,score,why};
 }
 const offer=(key,weight,why)=>consider(everyday[key].code,weight,why);
 const energy=l.energy;
 const tired=energy<38;
 offer('breathe',tired?56:5,tired?'energy':'rest');
 offer('pace',tired?62:8,tired?'energy':'routine');
 if(!ctx.studying){
    const prepare=d?.goal?.kind==='challenge'&&!d.goal.experiments&&energy<54;
    if(energy<85)offer('rest',prepare?108:tired?86:energy<56?35:7,prepare?'pursuit':'energy');
    if(ctx.tags.includes('outside'))offer('clearHead',(tired?60:10)+inclination(p,c,'clearHead'),'rest');
    if(ctx.atHome)offer('stretch',tired?64:11,'rest');
    if(l.money<9||l.loan)offer('budget',d?.budgetAt!=null&&s.time-d.budgetAt<day?3:61,'cash');
    if(p.anger>10)offer('reflect',40+inclination(p,c,'reflect'),'tension');
 }
 if(ctx.ready||ctx.studying||c.goal==='duty')offer('prioritize',ctx.ready?36:13,'duty');
 if(!ctx.studying&&!tired&&(s.time-(d?.bondAt??-day)>=720)&&s.time-(p.lastInitiative??-day)>=120){
   for(const option of relationshipOptions(s,id)){
      if(d?.intent&&s.time-d.intent.at<day&&invitation(d.intent.code)&&invitation(option.code))continue;
      consider(option.code,option.weight,option.why);
   }
 }
 if(!tired&&!ctx.ready){
   const profile=[c.interest,c.role,c.temperament?.ambition,c.temperament?.habit,c.personality].filter(Boolean).join(' ').slice(0,700);
   const full=d&&Object.values(d.active).filter(r=>s.time-r.time<=30*day).length>=6;
   // Occasionally explore a less familiar field. Normal choices still
   // favor the person's interests and ongoing projects. A rotating seed
   // makes exploration reproducible after a reload or a long time skip.
   const explore=!full&&!ctx.studying&&vary(seed,7001)<.19;
   const city=populationIn(s,townOf(s.config,c))?.profile;
   for(const f of fieldsFor(s,id)){
     if(!f.places.some(tag=>ctx.tags.includes(tag)))continue;
     if(ctx.studying&&![7,8,9,11,13,16,19,22,25].includes(f.id))continue;
     if(f.world==='magic'&&!ctx.atHome&&s.config.laws?.visibility!=='common')continue;
     const passion=f.match.test(profile),goal=f.goal===c.goal;
     const familiar=(d?.skills[f.id]||0)>=20;
     const interest=explore?Math.floor(32*vary(seed,f.id+4000))-(familiar?12:0):
        (passion?25:0)+(goal?9:0)+Math.floor(12*vary(seedPreference,f.id));
     const base=10+interest+fieldWeight(city,f)+(familiar?3:0)-(lastField===f.id?13:0)+agendaScore(d,s,f);
     for(const t of f.items){
       const old=d?.active[t.key];
       if(!old&&full)continue;
       const step=old?.step||0,snag=!!old?.snag;
       const bias=(step?20:explore?25:0)+(step>=4?19:0)+(snag?15:0)+
          Math.floor(vary(seedPreference,t.key+1000)*9);
       for(const o of t.options){
         const n=o.method;
         if(duration[n]>ctx.minutes||!allows(n,step,snag))continue;
         if(n===5&&energy<58||n===4&&energy<50)continue;
         const aim=pursuitWeight(d?.goal,s.time,o);
         const why=snag?'retry':n===7?'finish':aim>5?'pursuit':step?'progress':explore?'novel':passion?'role':goal?f.goal:familiar?'familiar':'novel';
         consider(o.code,base+bias+(n===7?16:0)+aim,why);
       }
     }
   }
 }
 if(!choice)return;
 return {code:choice.code,why:choice.why,alternative:second?.code||0,available:count,place:ctx.place,seed,
    ...(pool?{options:pool.sort((a,b)=>b.score-a.score),context:ctx}:{})};
}
export function gainSkill(d,field,n){
 const before=d.skills[field]||0;
 d.skills[field]=Math.min(9999,before+n);
 return d.skills[field]-before;
}
export function chooseActivity(s,id,activity){
 const choice=decide(s,id,activity);
 if(!choice)return;
 const d=logFor(s,id),p=s.people[id],life=p.life;
 const a=actions.get(choice.code);
 const before=life.energy;
 let outcome='done',change=0,progress=0,skill=0;
 if(a.field){
   const step=d.active[a.key]?.step||0,method=a.method;
   for(const [k,old] of Object.entries(d.active))if(+k!==a.key&&s.time-old.time>day*30)delete d.active[k];
   const chance=Math.min(.93,.53+(d.skills[a.field]||0)*.012);
   const failed=method===4&&vary(choice.seed^0x315b717,a.code)>chance;
   change=-effort[method];
   progress=failed?step:Math.min(5,step+advanceBy[method]);
   if(method===7){
     outcome='finish';
     d.finished++;d.completedAt=s.time;d.latest=a.key;
     learnFrom(s.people[id],'success',s.time);
     delete d.active[a.key];
   }else{
     outcome=failed?'snag':d.active[a.key]?.snag?'recover':progress===5?'ready':
       !step?'start':method===4?'insight':'advance';
     d.active[a.key]={step:progress,time:s.time,snag:failed};
   }
   const achieved=pursue(d,s.config.cast[id],id,s.time,a,outcome);
   skill=gainSkill(d,a.field,(failed?1:expertise[method])+(achieved?3:0));
   if(achieved)choice.milestone=true;
   if(outcome==='finish')choice.finished=a.key;
 }else if(a.group==='Your relationship'){
   d.bondAt=s.time;
   if(invitation(a.code))d.intent={code:a.code,at:s.time};
 }else{
   if(a.key==='budget')d.budgetAt=s.time;
   change=({breathe:3,rest:9,pace:2,stretch:5,clearHead:4,reflect:2,prioritize:1})[a.key]||0;
 }
 life.energy=Math.min(100,Math.max(0,before+change));
 d.soloAt=s.time;
 recordDecision(s,id,{option:a.code,why:choice.why,outcome,place:choice.place,progress,skill,energy:life.energy-before,
    alternative:choice.alternative,available:choice.available});
 return choice;
}
export function discretionaryStep(s,ids,activity,observe){
 if(!s.config?.atlas||!ids?.length)return;
 for(const id of ids){
    const pick=chooseActivity(s,id,activity);
    if(pick?.finished&&pick.place===s.place)observe?.(id,pick);
 }
}
export function planInfluence(s,id,goal){
 const p=s.people[id],d=p.life?.decisions;
 if(!d)return 0;
 if(goal==='income'&&d.budgetAt!=null&&s.time-d.budgetAt<=day)return 14;
 if(goal==='social'&&d.intent&&bondMode(s,id)==='partner'&&s.time-d.intent.at<day)return 10;
 if(goal==='duty'&&Object.values(d.active).some(r=>r.step>=4&&s.time-r.time<day))return 6;
 if(goal==='rest'&&p.life.energy<50)return 9;
 return 0;
}

