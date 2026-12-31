import {core,reserve,ledger} from './blood.js';
import {participating} from './pastimes.js';
import {townOf} from './locality.js';
import {fieldWeight} from './city-profile.js';
import {populationIn} from './population.js';
// A deterministic utility planner for discretionary time. No AI call, wall
// clock, DOM, global random stream or speculative changes to game state.
// The catalogue is shared by all residents. Only viable actions for this
// moment compete. A visit, trip, class or accepted appointment takes priority.
import {fields,projectOptions} from './activities.js';
import {pursue} from './pursuits.js';
import {actions,reasons,effects,logFor,recordDecision,recentCodes} from './decision-log.js';
import {bondMode,relationshipOptions,invitation} from './bonds.js';
import {meetingAt} from './agenda.js';
import {mayCast} from './magic.js';
import {modernWorld} from './regions.js';
import {placeKind} from './map.js';
import {seedOf} from './names.js';
const day=1440;
export {opportunities as decisionQueue} from './blood-calendar.js';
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
// Bind story-specific information (text tags, places and journal records)
// to the numeric catalogue. Blood enumerates and scores the legal options.
const inputWords=3112,outputWords=6144,params=reserve(inputWords*4),scores=reserve(outputWords*8);
export function decide(s,id,activity,inspect=false){
 const p=s.people[id],c=s.config.cast[id];
 if(!p?.life||!c||!s.config.atlas)return;
 const ctx=context(s,id,activity);
 if(!ctx)return;
 const l=p.life,d=l.decisions,g=d?.goal,t=s.time;
 const recent=recentCodes(d,10);
 const lastField=recent.map(k=>projectOptions.get(k)?.field).find(Boolean);
 const a=new Uint32Array(core.memory.buffer,params,inputWords);
 a.fill(0);
 a[0]=seedOf(id);a[1]=t;a[2]=seedOf(id+'|'+(c.interest||'')+'|'+(c.goal||''));
 a[3]=l.energy;a[4]=ctx.minutes;
 const budget=d?.budgetAt!=null&&t-d.budgetAt<day;
 const challenge=g?.kind==='challenge'&&!g.experiments;
 const full=d&&Object.values(d.active).filter(r=>t-r.time<=30*day).length>=6;
 a[5]=(ctx.studying?1:0)|(ctx.ready?2:0)|(ctx.atHome?4:0)|(ctx.tags.includes('outside')?8:0)|
      (l.money<9||l.loan?16:0)|(budget?32:0)|(p.anger>10?64:0)|(c.goal==='duty'?128:0)|
      (challenge?256:0)|(full?512:0);
 a[6]=lastField||0;
 if(g&&t-g.last<6*day&&t-g.started<21*day){
    a[7]=g.field;
    a[8]=t-g.last>=2*day?25:Math.floor(g.last/day)<Math.floor(t/day)?18:5;
    a[9]=+challenge;
    if(g.kind==='series')for(const key of g.finished)a[10]|=1<<(key%10);
 }
 a[14]=+inspect;
 a.set(recent,16);
 if(l.energy>=38&&!ctx.ready){
    const profile=[c.interest,c.role,c.personality].filter(Boolean).join(' ').slice(0,700);
    const city=populationIn(s,townOf(s.config,c))?.profile;
    for(const f of fieldsFor(s,id)){
       if(!f.places.some(tag=>ctx.tags.includes(tag)))continue;
       if(ctx.studying&&![7,8,9,11,13,16,19,22,25].includes(f.id))continue;
       if(f.world==='magic'&&!ctx.atHome&&s.config.laws?.visibility!=='common')continue;
       const at=26+4*a[11]++;
       a[at]=f.id;
       a[at+1]=(f.match.test(profile)?1:0)|(f.goal===c.goal?2:0)|((d?.skills[f.id]||0)>=20?4:0)|(f.goal==='income'?8:0);
       a[at+2]=reasons.indexOf(f.goal);
       a[at+3]=fieldWeight(city,f);
    }
 }
 if(l.energy>=38&&!ctx.studying&&t-(d?.bondAt??-day)>=720&&t-(p.lastInitiative??-day)>=120){
   for(const option of relationshipOptions(s,id)){
      if(d?.intent&&t-d.intent.at<day&&invitation(d.intent.code)&&invitation(option.code))continue;
      const at=128+3*a[12]++;
      a[at]=option.code;a[at+1]=option.weight;a[at+2]=reasons.indexOf(option.why);
   }
 }
 if(d){
   for(const key in d.active){const old=d.active[key];a[192+Number(key)]=16|old.step|(old.snag?8:0);}
   for(const code in d.counts)a[512+Number(code)]=Math.min(63,d.counts[code]);
 }
 const count=core.ember_decide(params,inputWords,scores,outputWords);
 if(count<1)throw Error('Unable to rank character choices ('+count+').');
 ledger.decisions++;
 const out=new Float64Array(core.memory.buffer,scores,outputWords);
 const choice={code:out[0],why:reasons[out[1]],alternative:out[2],available:count,place:ctx.place,seed:out[3]};
 if(inspect){
    const list=[];
    for(let i=0;i<count;i++){
       const k=4+i*3;
       list.push({code:out[k],score:out[k+2],why:reasons[out[k+1]]});
    }
    choice.options=list.sort((a,b)=>b.score-a.score);
    choice.context=ctx;
 }
 return choice;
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
   const result=core.ember_progress(choice.seed,a.code,d.skills[a.field]||0,step|(d.active[a.key]?.snag?8:0));
   outcome=effects[result&15];progress=result>>4&15;change=-(result>>8&15)||0;
   if(method===7){
     d.finished++;d.completedAt=s.time;d.latest=a.key;
     delete d.active[a.key];
   }else{
     d.active[a.key]={step:progress,time:s.time,snag:outcome==='snag'};
   }
   const achieved=pursue(d,s.config.cast[id],id,s.time,a,outcome);
   skill=gainSkill(d,a.field,(result>>>12)+(achieved?3:0));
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

