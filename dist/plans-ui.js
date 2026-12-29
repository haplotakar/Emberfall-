import {$,esc,btn,icon,choice,panel,field,sel,readFields,toast} from './ui.js';
import {cast,ids,spots,day,clock,journey,present} from './world.js';
import {areaKey,areas} from './rooms.js';
import {allPlans,ongoing,wherePlan,book,cancelPlan} from './plans.js';
import {currentProposal,planStatus,dayTime} from './agenda.js';

const tiny=text=>'<small>'+esc(text)+'</small>';
const arrow=icon('chev',16);
export function planLink(s){
 const next=allPlans(s).find(({a})=>ongoing(s,a));
 const subtitle=next?cast[next.id].name+' · '+dayTime(next.a.time)+' · '+wherePlan(s,next.a):'Check agreements, set a time or change a meeting.';
 return choice('plans','Plans',subtitle,'hourglass',arrow);
}
export function planChip(row){
 const a=row.planChange;
 if(!a)return '';
 const label={confirmed:'Plan confirmed',proposal:'Proposed',rescheduled:'Rescheduled',cancelled:'Plan cancelled',conflict:'Schedule conflict · Review plans'}[a.kind];
 return label?btn('plans',label+(a.time!=null?' · '+dayTime(a.time):''),'hourglass','placeChip planChip'):'';
}
function attribution(id,a){
 const first=a.original||a;
 const who=first.from==='npc'?cast[id].name:'You';
 const via=({text:'by text',call:'on a call',room:'in person'})[first.channel];
 const label=via?who+' suggested this '+via:'Set in Journal';
 return (a.restored?'Recovered from saved texts · ':'')+label+(a.original?' · Updated':'');
}
const item=(s,id,a)=>'<div class="agendaCard">'+
   '<div class="agendaStatus">'+icon('hourglass',15)+' '+esc(dayTime(a.time))+'<span>'+esc(planStatus(a,s.time))+'</span></div>'+
   '<b>'+esc(a.title+' · '+cast[id].name)+'</b>'+tiny(wherePlan(s,a))+
   tiny(attribution(id,a))+
   (ongoing(s,a)?'<div class="pairs">'+btn('planEdit:'+id+':'+a.time,'Edit','edit','secondary')+btn('planCancel:'+id+':'+a.time,'Cancel plan','','light')+'</div>':'')+'</div>';
export function agenda(s){
 const all=allPlans(s);
 const now=all.filter(({a})=>ongoing(s,a));
 const proposed=ids.map(id=>[id,currentProposal(s.people[id],s.time)]).filter(([,q])=>q);
 const old=all.filter(({a})=>!ongoing(s,a)).reverse();
 const next=now[0],a=next?.a;
 const travel=a?journey(s.place,a.place,s.config)+(a.room!=='main'&&(s.place!==a.place||a.room!==areaKey(s))?2:0):0;
 const guidance=next&&a.status==='confirmed'&&!s.trip?(travel?
   tiny('Allow about '+travel+' min to get there. '+(s.time+travel<=a.time?'Leave by '+clock(a.time-travel)+'.':'You may arrive late.'))+
   btn(s.place!==a.place?'travel':'rooms',s.place!==a.place?'View travel options':'Find the room','pin','secondary'):
   tiny('You’re at the meeting spot.')):'';
 panel('Plans',tiny('Now · '+dayTime(s.time))+
   (now.length?now.map(({id,a},i)=>item(s,id,a)+(i?'':guidance)).join(''):'<p>No upcoming plans.</p>')+
   (proposed.length?'<h3>Still discussing</h3>'+tiny('Reply in conversation or record the agreement yourself.')+proposed.map(([id,q])=>
     choice('planEdit:'+id+':draft',cast[id].name+' · '+q.title,[q.time!=null?dayTime(q.time):'Time not set',wherePlan(s,q)].join(' · '),'edit',arrow)).join(''):'')+
   (old.length?'<h3>Earlier plans</h3>'+old.slice(0,24).map(({id,a})=>item(s,id,a)).join(''):'')+
   tiny('People travel to confirmed meetings and normally wait up to an hour. The Journal also lets you record a plan the conversation missed.'),
   ids.length?btn('planEdit','Add a plan','plus','primary'):btn('characters','Characters','group','primary'),'journal');
}
const withPerson=(s,id,t)=>s.people[id]?.arrangements?.find(a=>a.time===Number(t)&&ongoing(s,a));
const localTime=t=>String(Math.floor(t%1440/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const areaInput=(s,place,room='main')=>sel('planRoom','Where inside?',Object.fromEntries(areas(s,place).map(([key,name])=>[key,name])),room);
function edit(s,id,ref){
 const draft=ref==='draft'&&id?currentProposal(s.people[id],s.time):null;
 const prior=ref&&!draft?withPerson(s,id,ref):null;
 const q=draft||prior||{};
 if(ref&&!draft&&!prior)return agenda(s);
 const initial=id||present(s)[0]||ids[0];
 if(!initial)return;
 const when=Math.max(q.time??s.time+60+(q.nextDay||0)*1440,s.time);
 const options=Object.fromEntries(Array.from({length:Math.min(32,Math.max(8,day(when)-day(s.time)+1))},(_,i)=>[day(s.time)+i,(i===0?'Today':i===1?'Tomorrow':'In '+i+' days')+' · Day '+(day(s.time)+i)]));
 const where=q.place||s.place;
 panel(prior?'Edit plan':draft?'Record agreement':'Add a plan',
   (id?'<h3>'+esc(cast[id].name)+'</h3>':sel('planPerson','Who are you meeting?',Object.fromEntries(ids.map(k=>[k,cast[k].name])),initial))+
   field('planTitle','What are you doing?',q.title||'Meet up','maxlength=70')+
   '<div class="pairs">'+sel('planDay','Day',options,day(when))+field('planTime','Time',localTime(when),'required','time')+'</div>'+
   sel('planPlace','Location',Object.fromEntries(Object.entries(spots).map(([key,spot])=>[key,spot.name])),where)+
   (s.config.atlas?'<div id="areaInput">'+areaInput(s,where,q.place?q.room:areaKey(s))+'</div>':'')+
   tiny('This sets a commitment for both of you. It doesn’t send a message or move you.'),
   btn('savePlan:'+(id||'')+':'+(ref||''),prior?'Save changes':'Confirm plan','check','primary'),'plans');
 $('[data-field=planPlace]').onchange=e=>{if($('#areaInput'))$('#areaInput').innerHTML=areaInput(s,e.target.value);};
}
export async function plansAction(s,key,storyChoice,latest){
 const [action,id,ref]=key.split(':');
 if(action==='plans')return agenda(s);
 if(action==='planEdit')return edit(s,id,ref);
 if(action==='planCancel'){
   const a=withPerson(s,id,ref);if(!a)return agenda(s);
   return panel('Cancel this plan?', '<p>'+esc(a.title+' with '+cast[id].name)+'</p>'+tiny(dayTime(a.time)+' · '+wherePlan(s,a))+
    tiny('This removes the commitment from both schedules. No message will be sent.'),
    btn('plans','Keep plan','','secondary')+btn('dropPlan:'+id+':'+ref,'Cancel plan','','danger'),'plans');
 }
 if(action==='savePlan'){
   const o={};readFields($('#panel'),o);
   if(!o.planTitle||!o.planTime||!o.planDay)return toast('Choose a title, day and time.');
   const [hour,minute]=o.planTime.split(':').map(Number);
   const time=(Number(o.planDay)-1)*1440+hour*60+minute;
   if(!Number.isSafeInteger(time)||time<s.time)return toast('Choose a time from now onward.');
   const person=id||o.planPerson;
   const result=await storyChoice(next=>{
     const replace=ref==='draft'?currentProposal(next.people[person],next.time)?.replace:ref;
     const prior=replace?withPerson(next,person,replace):null;
     if(replace&&!prior)return false;
     const saved=book(next,person,{title:o.planTitle,place:o.planPlace,room:o.planRoom||'main',time,channel:'manual'},next.time,prior);
     if(saved.error)throw Error(saved.error);
   });
   if(!$('#panel').open)agenda(latest());
   return result;
 }
 if(action==='dropPlan'){
   await storyChoice(next=>!!cancelPlan(next.people[id],withPerson(next,id,ref),next.time));
   if(!$('#panel').open)agenda(latest());
 }
}
