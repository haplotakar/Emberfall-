// Social opportunities depend on two people's actual experience and on
// being in the same room. Either person can take the lead. No private notes,
// secrets or background dialogue requests go through the selector.
import {projectById,projectOptions} from './activities.js';
import {core,reserve} from './blood.js';
import {actions,everyday,logFor,recordDecision} from './decision-log.js';
import {gainSkill} from './decisions.js';
import {pursue} from './pursuits.js';

const roles={
 repayment:['repayment','repaid','loan'],loan:['loan','lend','help'],rest:['help','cover','help'],
 plans:['plans','acceptPlans','social'],meeting:['meeting','meeting','meet'],
 advice:['advice','advise','trust'],show:['show','encourage','success'],practice:['practice','practice','shared'],
 vent:['vent','listen','support'],challenge:['challenge','challenge','shared']
};
const skills={meeting:[1,1],advice:[2,1],show:[1,0],practice:[2,2],challenge:[1,1]};
const energy={rest:[10,-6],vent:[2,0],challenge:[-1,-1]};
const money={loan:[2,-2],repayment:[-2,2]};
export function recordExchange(s,e,place){
 const pair=[e.a,e.b],details=roles[e.topic]||[e.topic,e.topic,'near'];
 const field=e.subject&&Math.floor(e.subject/10);
 for(const [i,id] of pair.entries()){
    const l=s.people[id].life,d=logFor(s,id);
    const milestone=field&&['practice','challenge','advice','meeting'].includes(e.topic)&&
       pursue(d,s.config.cast[id],id,s.time,projectOptions.get(e.subject*10),'shared',true);
    const skill=field?gainSkill(d,field,(skills[e.topic]?.[i]||0)+(milestone?3:0)):0;
    let change=energy[e.topic]?.[i]||0;
    if(e.topic!=='rest'){
       const before=l.energy;
       l.energy=Math.min(100,Math.max(0,before+change));
       change=l.energy-before;
    }
    if(!i&&e.topic==='advice'&&d.active[e.subject]){
       const project=d.active[e.subject];
       project.snag=false;project.step=Math.min(project.step+1,5);project.time=s.time;
    }
    d.socialAt=s.time;
    recordDecision(s,id,{option:details[i],peer:pair[1-i],place,why:details[2],subject:e.subject,
      skill,energy:change,money:money[e.topic]?.[i]||0,available:e.available||1,alternative:e.alternative||0});
 }
}
// Two sets of up to 250 active projects, plus the venue and completion data.
const capacity=16+4*2*250,packet=reserve(capacity*4);
export function chooseExchange(s,a,b,seed,usual,topics){
 const x=s.people[a].life,y=s.people[b].life;
 const trust=Math.min(x.contacts[b]??38,y.contacts[a]??38);
 const data=new Uint32Array(core.memory.buffer,packet,capacity);
 data[0]=seed;data[1]=0;data[2]=usual;data[3]=topics.length;
 for(const e of [...x.encounters.slice(0,3),...y.encounters.slice(0,2)]){
    const code=everyday[e.topic]?.code;
    if(code>=24&&code<=37)data[1]|=1<<(code-24);
 }
 for(const [j,[topic]] of topics.entries())data[4+j]=everyday[topic].code;
 const allowed=k=>projectOptions.get(k*10)?.world!=='magic';
 let i=10;
 if(trust>=45)for(const [l,other] of [[x,y],[y,x]]){
    const d=l.decisions;
    data[i++]=Math.min(1440,s.time-(d?.completedAt??-1440));
    data[i++]=d?.latest&&allowed(d.latest)?d.latest:0;
    const active=i++;data[active]=0;
    if(!d)continue;
    for(const [key,step] of Object.entries(d.active)){
       const code=+key,field=Math.floor(code/10);
       if(!allowed(code)||s.time-step.time>3*1440)continue;
       if(i+4>capacity)throw Error('Unexpected number of active projects.');
       data[active]++;
       data[i++]=code;
       data[i++]=(step.snag?1:0)|(d.goal?.field===field?2:0);
       data[i++]=d.skills[field]||0;
       data[i++]=other.decisions?.skills[field]||0;
    }
 }
 const available=core.ember_conversation(packet,Math.max(16,i),trust,x.energy,y.energy);
 if(available<1)throw Error('Blood rejected a shared activity.');
 const topic=actions.get(data[0]).key,first=data[1]?b:a,second=data[1]?a:b;
 const subject=data[2]||undefined,alternative=data[3]||undefined;
 const A=s.config.cast[first].name,B=s.config.cast[second].name;
 const about=projectById.get(subject)?.topic;
 const event=(q,r,text,one,two,delta=3)=>({a:first,b:second,topic,subject,q,r,text,one,two,delta,available,alternative});
 switch(topic){
   case 'show':return event('Remember that project I was working on? I finished it.','You did? Tell me how the last part went.',
       A+' told '+B+' about finishing '+about+'.','I told '+B+' I finished '+about+'.',A+' finished '+about+' and told me about it.');
   case 'advice':return event('Can I get a second opinion? I keep getting stuck on the same part.','Let’s go back to the last step that worked.',
       A+' and '+B+' found a way forward on '+about+'.',B+' helped me with '+about+'.','I helped '+A+' with '+about+'.',4);
   case 'practice':return event('How do you usually approach this part?','Here, let’s compare.',
       A+' and '+B+' compared techniques for '+about+'.','I compared notes with '+B+' on '+about+'.','I compared notes with '+A+' on '+about+'.');
   case 'challenge':return event('One round, just for fun?','Only if you play fair.',
       A+' and '+B+' challenged each other to improve at '+about+'.','I challenged '+B+' to a little competition.',A+' challenged me to a little competition.');
   case 'vent':return event('Some days just feel twice as long as others.','I’ve got a minute if you want to talk.',
       B+' listened while '+A+' talked through a long day.',B+' listened when I was worn out.','I took a moment to listen to '+A+'.',4);
   default:return {topic,available,alternative};
 }
}

