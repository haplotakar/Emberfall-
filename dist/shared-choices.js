// Social opportunities depend on two people's actual experience and on
// being in the same room. Either person can take the lead. No private notes,
// secrets or background dialogue requests go through the selector.
import {projectById,projectOptions} from './activities.js';
import {everyday,logFor,recordDecision} from './decision-log.js';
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
export function chooseExchange(s,a,b,seed,usual,topics){
 const x=s.people[a].life,y=s.people[b].life;
 const trust=Math.min(x.contacts[b]??38,y.contacts[a]??38);
 const recent=[...x.encounters.slice(0,3),...y.encounters.slice(0,2)].map(e=>e.topic);
 const choices=[];
 // The venue still informs small talk. Experiences and what the other
 // person can contribute can supersede it, with a strong repetition cost.
 const offer=(topic,score,one=a,two=b,subject)=>{
   const random=((Math.imul(seed^everyday[topic].code,2654435761)>>>0)%25);
   choices.push({a:one,b:two,topic,subject,score:score+random-(recent.includes(topic)?70:0)});
 };
 for(const [j,[topic]] of topics.entries())offer(topic,j===usual?33:13);
 if(trust>=45)for(const [one,two] of [[a,b],[b,a]]){
    const l=s.people[one].life,d=l.decisions,other=s.people[two].life;
    if(l.energy<42&&other.energy>=38)offer('vent',42,one,two);
    if(!d)continue;
    const allowed=k=>projectOptions.get(k*10)?.world!=='magic';
    if(d.latest&&s.time-d.completedAt<1440&&allowed(d.latest))offer('show',61,one,two,d.latest);
    for(const [key,step] of Object.entries(d.active)){
       const code=+key;
       if(!allowed(code)||s.time-step.time>3*1440)continue;
       const field=Math.floor(code/10);
       const experience=other.decisions?.skills[field]||0;
       const focus=d.goal?.field===field;
       if(step.snag||experience>(d.skills[field]||0))offer('advice',(step.snag?73:31)+(focus?11:0),one,two,code);
       if(experience>0){
         offer('practice',focus?49:39,one,two,code);
         if([10,11,12,23].includes(field)&&Math.min(l.energy,other.energy)>55)offer('challenge',43,one,two,code);
       }
    }
 }
 choices.sort((a,b)=>b.score-a.score);
 const {topic,subject,a:first,b:second}=choices[0];
 const A=s.config.cast[first].name,B=s.config.cast[second].name;
 const about=projectById.get(subject)?.topic;
 const available=choices.length,alternative=everyday[choices.find(c=>c.topic!==topic)?.topic]?.code;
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

