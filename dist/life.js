import {hasSchool,schoolStudent} from './school.js';
import {workDone} from './community.js';
import {freeDay} from './weekly.js';
import {townOf} from './locality.js';
import {planInfluence} from './decisions.js';
import {reviewGoal} from './pursuits.js';
import {recordDecision} from './decision-log.js';
import {workKey,roleKey} from './map.js';
import {startingMoney} from './finance.js';
import {homeOf} from './residences.js';
import {seedOf} from './names.js';
import {modernWorld} from './regions.js';
import {campusAt} from './rooms.js';
const starts=[885,900,915,930],ends=[985,1000,1010,1020];
import {meetEnd,socialStep,meetingBoundaries} from './social.js';
export const dailyBoundaries=[...starts,...ends,...meetingBoundaries];
// Small goal planner. Characters spend their own money, prioritize work, and
// share specific facts with co-located acquaintances. No transcript is sent to an API.
export const aims={income:'Earn money',social:'Build friendships',duty:'Finish work',rest:'Recover energy'};
export function citizen(id,ids,initial=8){
  return {money:initial,energy:75,contacts:Object.fromEntries(ids.filter(i=>i!==id).map(k=>[k,id==='nia'&&k==='marcus'?58:38])),plans:[],facts:[],encounters:[]};
}
export function planDay(s,cast,only=null){
  const start=Math.floor(s.time/1440)*1440;
  for(const [id,c] of Object.entries(cast)){
    if(only&&id!==only)continue;
    const n=s.people[id];n.life||=citizen(id,Object.keys(cast),s.config?startingMoney(s.config,c,false):8);
    const life=n.life,dayIndex=start/1440,urgent=id==='nia'&&dayIndex%3===1;
    const priorities=[
      ['duty',urgent?140:35+(c.goal==='duty'?22:0),'docks','Finishing a delivery',urgent?'An urgent package must leave before nightfall.':'There is work waiting by the water.'],
      ['income',Math.max(5,60-life.money*3)+(c.goal==='income'?32:0)+(life.loan?52:0),'market','Trading supplies',life.loan?'Earning enough to pay back a loan.':'Building up savings for the coming week.'],
      ['social',30+(dayIndex%3)*12+(c.goal==='social'?35:0),'tavern','Catching up with friends','Keeping in touch with neighbors.'],
      ['rest',100-life.energy+(c.goal==='rest'?28:0),null,'Resting at home','Recovering energy after a long shift.']
    ];
    if(s.config?.atlas)for(const choice of priorities)choice[1]+=planInfluence(s,id,choice[0]);
    if(freeDay(c,s.time)){
       priorities[0][1]-=75;
       if(life.money>=6&&!life.loan)priorities[1][1]-=35;
       priorities[3][1]+=12;
    }
    const best=priorities.sort((a,b)=>b[1]-a[1])[0];
    if(s.config?.atlas){
      if(best[0]==='duty'){best[2]=workKey(s.config,c.base,townOf(s.config,c));best[3]='Finishing work';best[4]='There is work to finish before evening.';}
      if(best[0]==='rest')best[2]=homeOf(s.config,id);
      const pick=(seedOf(id)+dayIndex)%4;
      const student=campusAt(s.config,workKey(s.config,c.base,townOf(s.config,c)))&&/student|classmate|pupil|scholar/i.test(c.role);
      if(best[0]==='duty'&&student){best[3]='Studying in the library';best[4]='Catching up on coursework.';}
      if(best[0]==='income'&&modernWorld(s.config.preset))best[3]=student?'Working a part-time shift':'Picking up extra work';
      if(best[0]==='social'){
        best[2]=pick===1?'park':pick===2?'landmark':'tavern';
        best[3]=best[2]==='park'?'Taking a walk':best[2]==='landmark'?(student?'Taking a break after class':'Making time for a visit'):'Taking a break over a drink';
        best[4]='Making time to catch up with friends.';
      }
    }
    if(s.config?.atlas&&['social','income'].includes(best[0]))best[2]=roleKey(s.config,best[2],townOf(s.config,c));
    const index=seedOf(id)+dayIndex;
    const classEnd=/student|classmate|teacher|professor|lecturer|scholar|pupil/i.test(c.role)?900:0;
    const window=s.config?.atlas?[Math.max(classEnd,starts[(index+(best[0]==='rest'?1:0))%4]),ends[(index*3+dayIndex)%4]]:
       id==='nia'&&urgent?[1230,1320]:[900,1020];
    const enrolled=s.config?.atlas&&schoolStudent(c)&&c.routine==='day'&&!freeDay(c,start)&&hasSchool(s.config,workKey(s.config,c.base,townOf(s.config,c)));
    if(enrolled){window[0]=1060;window[1]=1100;}
    life.plans=[{from:start+window[0],to:start+window[1],goal:best[0],loc:best[2],task:best[3],reason:best[4]}];
    if(id==='marcus'&&s.quest.resolved&&!s.quest.free)life.plans.push({from:start+1200,to:start+1215,goal:'duty',loc:roleKey(s.config,'docks'),task:'Starting patrol early',reason:'The dispute is settled. There is no need to stay.'});
    if(id==='darius'&&s.quest.resolved&&!s.quest.free)life.plans.push({from:start+1200,to:start+1260,goal:'income',loc:roleKey(s.config,'market'),task:'Keeping accounts',reason:'The debt has been settled.'});
    if(urgent)life.plans.push({from:start+1190,to:start+1230,goal:'duty',loc:roleKey(s.config,'docks'),task:'Packing an urgent order',reason:'The courier has to catch the last shipment.'});
  }
}
export function interaction(s,cast,activity,memory,add,witness){
  const m=s.time%1440,ids=Object.keys(cast);
  if(m===0){
    for(const id of ids){
      const l=s.people[id].life;if(!l)continue;
      reviewGoal(l.decisions,s.time);
      l.energy=Math.min(100,l.energy+43);l.money=Math.max(0,l.money-3);
    }
    planDay(s,cast);
  }
  if(m===1020||m===1320||s.config?.atlas&&ends.includes(m)){
    for(const id of ids){
      const l=s.people[id].life;if(!l)continue;
      const plan=l.plans.find(p=>p.to===s.time);
      if(plan&&activity(id,s.time-1,s)[1]===plan.loc&&activity(id,s.time-1,s)[2]===plan.task){
        const money=l.money,energy=l.energy;
        workDone(s,id,plan.goal);
        l.money+=plan.goal==='income'?6:plan.goal==='duty'?3:0;
        l.energy=Math.min(100,Math.max(0,l.energy+(plan.goal==='rest'?40:-29)));
        if(s.config?.atlas)recordDecision(s,id,{option:plan.goal==='rest'?'recover':plan.goal,why:plan.goal,place:plan.loc,energy:l.energy-energy,money:l.money-money});
      }
    }
  }
  const socialTime=[510,750,950,1125,meetEnd,1192,1220,1275,1340].includes(m);
  if(s.config?.atlas&&!cast.elara){
    if(socialTime)socialStep(s,cast,activity,memory,add,witness);
    else if(meetingBoundaries.includes(m)&&ids.some(id=>{
       const at=s.people[id].life?.meeting?.time;
       return at===s.time||at+30===s.time;
    }))socialStep(s,cast,activity,memory,add,witness,true);
    return;
  }
  if(!socialTime)return;
  if(m===meetEnd)return;
  // Preserve the timed clues and conversations from legacy saves.
  const loc=id=>activity(id,s.time,s)[1];
  const pairs=[];
  if(m===1220&&cast.nia&&cast.marcus)pairs.push(['nia','marcus']);
  else if(m===1192&&cast.elara&&cast.marcus)pairs.push(['elara','marcus']);
  else for(const place of (s.config?.atlas?Object.keys(s.config.locations):['tavern','market','docks'])){
    const here=ids.filter(id=>loc(id)===place);
    if(here.length>=2)pairs.push([here[0],here[1]]);
  }
  for(const [a,b] of pairs){
    const place=loc(a);
    if(!place||place!==loc(b))continue;
    const x=s.people[a].life,y=s.people[b].life;
    if(!x||!y)continue;
    const names=[cast[a].name,cast[b].name];
    let outcome='',quote='',fact=null,delta=3;
    if(!s.quest.resolved&&a==='nia'&&b==='marcus'){
      if(x.contacts[b]>=50){
        quote='I locked the post in the brass box by the blue skiff. Tell the keeper if you see them.';
        outcome=names[0]+' told '+names[1]+' where the missing post was kept.';
        fact='The missing post is in the brass box at the docks.';delta=7;
      }else{
        quote='I can’t discuss someone else’s post. Ask the sender.';outcome=names[0]+' refused to discuss the missing post.';delta=-2;
      }
    }else if(!s.quest.resolved&&a==='elara'&&b==='marcus'){
      quote='Keep an eye on the door for me. I’m expecting trouble at eight.';
      outcome=names[1]+' agreed to watch the door for '+names[0]+'.';fact='A visitor is expected at eight.';
    }else if(x.money<4&&y.money>=5&&y.contacts[a]>=45){
      quote='I’ll pay you back after my next shift. Thank you.';x.money+=2;y.money-=2;delta=5;
      outcome=names[1]+' lent '+names[0]+' two coins.';
    }else if(x.energy<50&&y.energy>40){
      quote='Can you cover the next job? I need to sit down.';x.energy+=8;y.energy-=5;
      outcome=names[1]+' took over a task so '+names[0]+' could rest.';
    }else{
      const option=(Math.floor(s.time/1440)+m+ids.indexOf(a))%3;
      quote=['The market is short on bread again. Shall we split a loaf?','Want to walk back together after work?','Heard the new song everyone is humming?'][option];
      outcome=names.join(' and ')+[' shared a meal.',' made plans to walk home together.',' tried to recall a song together.'][option];
    }
    for(const [i,j] of [[a,b],[b,a]]){
      const l=s.people[i].life;l.contacts[j]=Math.max(0,Math.min(100,l.contacts[j]+delta));
      l.encounters.unshift({time:s.time,place,other:j,outcome});l.encounters.length=Math.min(l.encounters.length,25);
    }
    if(fact){y.facts.push({from:a,fact,time:s.time});y.facts=y.facts.slice(-25);}
    for(const id of ids.filter(id=>loc(id)===place))memory(s,id,outcome+' '+(fact||''),fact?'important':'overheard',place);
    if(witness&&place===s.place){add(s,a,'“'+quote+'”',{literal:true});add(s,'narrator',outcome,{literal:true});}
  }
}
