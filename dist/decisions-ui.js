import {contactTitle} from './relationship-titles.js';
import {labelFor} from './connections.js';
import {$,panel,choice,esc,icon} from './ui.js';
import {formatMoney} from './regions.js';
import {topicLink} from './topics-ui.js';
import {decisionHistory,retained,actions} from './decision-log.js';
import {fields,projectById} from './activities.js';
import {projectCount} from './decisions.js';
import {bondMode,bondNames,relationshipOptions} from './bonds.js';
import {dayTime} from './agenda.js';
import {goalView} from './pursuits.js';

const count=n=>n.toLocaleString();
const hint=text=>'<small>'+esc(text)+'</small>';
export function decisionLink(s,id){
 const d=s.people[id].life.decisions;
 return choice('decisions:'+id,'Decisions',d?.total?count(d.total)+' recorded · Review choices and outcomes.':'See what guides their next choice.','clock',icon('chev',16));
}
function pursuits(d){
 if(!d?.goal&&!d?.pastGoals?.length)return '';
 const current=d.goal&&goalView(d.goal),last=d.pastGoals?.[0]&&goalView(d.pastGoals[0]);
 function row(g){
    const info=[g.progress,g.setbacks?count(g.setbacks)+' '+(g.setbacks===1?'setback':'setbacks'):'',
        g.shared?count(g.shared)+' '+(g.shared===1?'shared session':'shared sessions'):''].filter(Boolean);
    return '<div class="decisionItem">'+hint(g.status+' · '+g.field)+'<b>'+esc(g.title)+'</b>'+
      hint(g.why)+'<p>'+esc(info.join(' · '))+'</p>'+hint('Last worked on '+g.recent)+
      hint(g.started+' → '+(g.ended||g.last))+'</div>';
 }
 return '<details class="lifeDetail decisionFactors personalGoals"><summary>Personal goals · '+
      esc(current?.field||last.status)+'</summary>'+
      (current?row(current):hint('Taking a break between goals.'))+
      (!last?'':'<h3>Recent goals</h3>'+hint(count(d.goalsMet||0)+' reached so far')+
          d.pastGoals.map(g=>row(goalView(g))).join(''))+'</details>';
}
function possibility(s,id,d){
 const options=relationshipOptions(s,id).map(o=>actions.get(o.code).action);
 const skills=fields.filter(f=>d?.skills[f.id]).sort((a,b)=>d.skills[b.id]-d.skills[a.id]).slice(0,4);
 const work=Object.entries(d?.active||{}).sort(([,a],[,b])=>b.time-a.time);
 const item=(text,sub)=>'<div class="decisionItem"><b>'+esc(text)+'</b>'+hint(sub)+'</div>';
 const mode=bondMode(s,id),status=mode==='partner'?contactTitle(s,id)||bondNames[mode]:bondNames[mode];
 return '<details class="lifeDetail decisionFactors"><summary>'+esc(status)+' · Current options</summary>'+
    hint('Their relationship with you changes what they can consider. Time, energy and other plans still matter.')+
    (options.length?'<ul>'+options.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':hint(status===bondNames.space?'Voluntary contact is on hold.':'No personal invitation is being considered.'))+
    hint(count(projectCount(s,id))+' possible project actions across this world. Only a small selection fits any particular moment.')+
    (skills.length?'<h3>Most practiced</h3>'+skills.map(f=>item(f.name,count(d.skills[f.id])+' experience')).join(''):'')+
    (work.length?'<h3>In progress</h3>'+work.map(([key,r])=>item(projectById.get(+key).topic,
      (r.snag?'Needs another approach':r.step>=4?'Nearly finished':'Underway')+' · '+dayTime(r.time))).join(''):'')+'</details>';
}
const signed=n=>(n>0?'+':'')+n;
function detail(s,e){
 const gains=[e.energy?'Energy '+signed(e.energy):'',e.skill?'Practice +'+e.skill:'',
     e.money?'Money '+(e.money>0?'+':'−')+formatMoney(s.config,Math.abs(e.money)):''].filter(Boolean);
 const info=[e.field||e.group,e.location,e.person?'With '+e.person:''].filter(Boolean).join(' · ');
 return '<details class="decisionEntry"><summary>'+hint(e.when)+'<b>'+esc(e.title)+'</b>'+hint(info)+'</summary>'+
     '<p>'+esc(e.result)+'</p>'+hint(e.reason)+
     (e.topic?hint('About '+e.topic):'')+(gains.length?'<div class="decisionChange">'+esc(gains.join(' · '))+'</div>':'')+
     (e.alternative?hint('Also considered · '+e.alternative):'')+
     (e.available>1?hint(count(e.available)+' options fit this moment.'):'')+'</details>';
}
export function decisionsPanel(s,id){
 if(!s.people[id])return;
 const d=s.people[id].life.decisions,n=d?.total||0;
 const groups={any:'All',projects:'Projects',people:'People',routine:'Daily life'};
 panel('Decisions','<h3>'+esc(labelFor(s,id))+'</h3>'+
   hint(n?count(n)+' choices · '+count(Object.keys(d.counts).length)+' different actions · '+count(d.finished)+' projects finished':'No choices recorded yet. Advance time to give them a free moment.')+
   topicLink(s,id)+pursuits(d)+possibility(s,id,d)+
   (n?'<div class="recallTools"><input id="findDecision" class="searchbox" type="search" placeholder="Find a decision, person or place" aria-label="Find a decision">'+
    '<div id="decisionGroups" class="pills">'+Object.entries(groups).map(([k,v])=>'<button type="button" data-decision="'+k+'">'+v+'</button>').join('')+'</div></div>'+
    '<div id="decisionRows"></div>':'')+
   hint(n>retained(d)?'Showing the latest '+count(retained(d))+' decisions. Lifetime counts include earlier choices.':'Director view. Reading this history does not tell your character what happened.'),
   '','mind:'+id);
 if(!n)return;
 const list=$('#decisionRows'),rail=$('#decisionGroups'),input=$('#findDecision');
 let group='any',limit=16;
 function draw(){
   const query=input.value.trim().toLowerCase(),out=[];
   for(const b of rail.querySelectorAll('button')){
     b.classList.toggle('active',b.dataset.decision===group);
     b.setAttribute('aria-pressed',String(b.dataset.decision===group));
   }
   for(const e of decisionHistory(s,id)){
     const bucket=e.field?'projects':['Routine','Wellbeing'].includes(e.group)?'routine':'people';
     if(group!=='any'&&group!==bucket)continue;
     if(query&&![e.title,e.when,e.location,e.person,e.result,e.reason,e.field,e.topic,e.group].join(' ').toLowerCase().includes(query))continue;
     if(out.length>=limit){
       out.push('<button type="button" class="secondary" id="moreDecisions">Show earlier choices</button>');
       break;
     }
     out.push(detail(s,e));
   }
   list.innerHTML=out.join('')||hint('No matching decisions. Try another word or filter.');
 }
 rail.onclick=e=>{
   const button=e.target.closest('[data-decision]');if(!button)return;
   group=button.dataset.decision;limit=16;draw();
 };
 input.oninput=()=>{limit=16;draw();};
 list.onclick=e=>{if(e.target.closest('#moreDecisions')){limit+=16;draw();}};
 draw();
}

