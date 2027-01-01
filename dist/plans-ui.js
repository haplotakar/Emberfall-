import {$,esc,btn,icon,choice,panel,field,sel,readFields,toast} from './ui.js';
import {hasNumber,labelFor,knownToPlayer,displayFor} from './connections.js';
import {hasPhone} from './handset.js';
import {nextVisitor,visitRoute} from './visits.js';
import {visitChange,guestLabel,recordAgreement,reachableBy} from './visit-calls.js';
import {ids,spots,add,advance,day,clock,journey,present} from './world.js';
import {areaKey,areas} from './rooms.js';
import {allPlans,ongoing,wherePlan,book,cancelPlan} from './plans.js';
import {currentProposal,planStatus,dayTime} from './agenda.js';

const tiny=text=>'<small>'+esc(text)+'</small>';
const arrow=icon('chev',16);
export function planLink(s){
 const next=allPlans(s).find(({a})=>ongoing(s,a));
 const subtitle=next?guestLabel(s,next.id,next.a)+' · '+dayTime(next.a.time)+' · '+wherePlan(s,next.a):'Check agreements, set a time or change a meeting.';
 return choice('plans','Plans',subtitle,'hourglass',arrow);
}
export function planChip(row,s){
 const a=row.planChange;
 if(!a)return '';
 if(a.guest&&s&&Object.hasOwn(s.people,a.guest)){
   const visit=s.people[a.guest].arrangements?.find(x=>x.visit&&x.time===a.time&&x.created===a.created);
   const name=guestLabel(s,a.guest,visit);
   const current=visit&&planStatus(visit,s.time);
   const eta=visit&&(day(visit.arrival)===day(s.time)?clock(visit.arrival):dayTime(visit.arrival));
   const status=visit?current+(['On the way','Confirmed'].includes(current)?' · ETA '+eta:''):
      ({here:'Already here',unavailable:'Visit not confirmed',conflict:'Schedule conflict',visiting:'Visit changed'})[a.kind];
   const details=visit&&ongoing(s,visit)?wherePlan(s,visit):'';
   if(status)return btn('plans',name+' · '+status+(details?'\n'+details:''),'pin','placeChip planChip visitChip');
 }
 const label={confirmed:'Plan confirmed',proposal:'Proposed',rescheduled:'Rescheduled',cancelled:'Plan cancelled',conflict:'Schedule conflict · Review plans'}[a.kind];
 return label?btn('plans',label+(a.time!=null?' · '+dayTime(a.time):''),'hourglass','placeChip planChip'):'';
}
export function waitButton(s,style='secondary',guest){
 const visit=nextVisitor(s);
 if(!visit||guest&&guest!==visit.a)return '';
 const {a,id}=visit;
 return btn('waitVisit:'+id+':'+a.arrival,'Wait for '+guestLabel(s,id,a)+' · '+(a.arrival-s.time)+' min','hourglass',style+' waitVisit');
}
function attribution(s,id,a){
 if(a.invitedBy)return 'Invited by '+labelFor(s,a.invitedBy)+(a.channel==='manual'?' · Recorded in Plans':a.channel==='text'?' by text':' on a call');
 if(a.visit&&a.channel==='manual')return 'Visit recorded in Plans';
 const first=a.original||a;
 const who=first.from==='npc'?labelFor(s,id):'You';
 const via=({text:'by text',call:'on a call',room:'in person'})[first.channel];
 const label=via?who+' suggested this '+via:'Set in Journal';
 return (a.restored?'Recovered from saved texts · ':'')+label+(a.original?' · Updated':'');
}
const item=(s,id,a)=>'<div class="agendaCard">'+
   '<div class="agendaStatus">'+icon('hourglass',15)+' '+esc(dayTime(a.time))+'<span>'+esc(planStatus(a,s.time))+'</span></div>'+
   '<b>'+esc(a.title+' · '+guestLabel(s,id,a))+'</b>'+tiny(wherePlan(s,a))+
   tiny(attribution(s,id,a))+waitButton(s,'secondary',a)+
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
     choice('planEdit:'+id+':draft',labelFor(s,id)+' · '+q.title,[q.visit?'Come over now':q.time!=null?dayTime(q.time):'Time not set',wherePlan(s,q)].join(' · '),'edit',arrow)).join(''):'')+
   (old.length?'<h3>Earlier plans</h3>'+old.slice(0,24).map(({id,a})=>item(s,id,a)).join(''):'')+
   (hasPhone(s.config)&&!s.trip&&!s.invite&&ids.some(id=>hasNumber(s,id)||knownToPlayer(s.people[id]))?
     choice('recordVisit','Record a visit','Already agreed in chat? Start their trip to this room.','pin',arrow):'')+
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
   (id?'<h3>'+esc(guestLabel(s,id,q))+'</h3>':sel('planPerson','Who are you meeting?',Object.fromEntries(ids.map(k=>[k,labelFor(s,k)])),initial))+
   field('planTitle','What are you doing?',q.title||'Meet up','maxlength=70')+
   '<div class="pairs">'+sel('planDay','Day',options,day(when))+field('planTime','Time',localTime(when),'required','time')+'</div>'+
   sel('planPlace','Location',Object.fromEntries(Object.entries(spots).map(([key,spot])=>[key,spot.name])),where)+
   (s.config.atlas?'<div id="areaInput">'+areaInput(s,where,q.place?q.room:areaKey(s))+'</div>':'')+
   tiny('This sets a commitment for both of you. It doesn’t send a message or move you.'),
   btn('savePlan:'+(id||'')+':'+(ref||''),prior?'Save changes':'Confirm plan','check','primary'),'plans');
 $('[data-field=planPlace]').onchange=e=>{if($('#areaInput'))$('#areaInput').innerHTML=areaInput(s,e.target.value);};
}
// A deliberate recovery path for agreements in older saves or unusual
// wording. Merely opening a thread or this panel cannot create a trip.
const familiar=(s,id)=>knownToPlayer(s.people[id])||hasNumber(s,id);
function recordVisit(s){
 const people=ids.filter(id=>familiar(s,id));
 if(!people.length)return;
 const options=Object.fromEntries(people.map(id=>[id,labelFor(s,id)]));
 const last=s.phone?.active?.id||[...s.log].reverse().find(row=>row.peer)?.peer;
 const spot={place:s.place,room:areaKey(s)};
 panel('Record a visit',tiny('Use this only if they already agreed to come. This records the visit without a new call or AI reply.')+
    sel('visitCaller','Who invited them?',{player:'You',...options},'player')+
    '<div id="chooseVisitor"></div>'+
    '<div class="agendaCard"><b>'+esc(wherePlan(s,spot))+'</b><small id="visitPreview"></small></div>'+
    tiny('They’ll head here now. You can keep talking, leave, or wait for them.'),
    btn('saveVisit','Start their trip','pin','primary'),'plans');
 const caller=$('[data-field=visitCaller]');
 function update(){
    const host=caller.value;
    const guests=host==='player'?options:Object.fromEntries(ids.filter(id=>reachableBy(s,host,id)).map(id=>[id,guestLabel(s,id,{invitedBy:host})]));
    const list=Object.keys(guests);
    $('#chooseVisitor').innerHTML=list.length?sel('visitor','Who agreed to come?',guests,list.includes(last)?last:list[0]):tiny('They have no known contacts in this scene.');
    const person=$('[data-field=visitor]');
    const preview=()=>{
       const route=person?visitRoute(s,person.value,spot):{};
       $('#visitPreview').textContent=!person?'Choose a different caller.':route.here?'Already in the room.':route.previous?'This visit is in Plans.':
         route.error||'Expected '+dayTime(route.arrival)+' · '+(route.arrival-s.time)+' min away';
       $('[data-act=saveVisit]').disabled=!route.arrival;
    };
    if(person)person.onchange=preview;
    preview();
 }
 caller.onchange=update;update();
}
export async function plansAction(s,key,storyChoice,latest){
 const [action,id,ref]=key.split(':');
 if(action==='plans')return agenda(s);
 if(action==='recordVisit'&&hasPhone(s.config))return recordVisit(s);
 if(action==='saveVisit'&&hasPhone(s.config)){
   const guest=$('[data-field=visitor]')?.value;
   const host=$('[data-field=visitCaller]')?.value;
   if(!guest||!s.people[guest]||!host)return;
   if(host==='player'?!familiar(s,guest):!familiar(s,host)||!reachableBy(s,host,guest))return;
   return storyChoice(next=>{
     const q={place:next.place,room:areaKey(next),channel:'manual'};
     if(!visitRoute(next,guest,q).arrival)return false;
     const visit=recordAgreement(next,host,guest,q);
     if(!visit.a)throw Error(visit.error||'This visit could not be recorded.');
     add(next,'narrator',guestLabel(next,guest,visit.a)+' is on the way to '+wherePlan(next,visit.a)+'.',{literal:true,planChange:visitChange(visit)});
   },'Record a visit');
 }
 if(action==='waitVisit'){
   return storyChoice(next=>{
     const guest=nextVisitor(next);
     if(!guest||guest.id!==id||guest.a.arrival!==Number(ref))return false;
     add(next,'you','I wait for '+guestLabel(next,id,guest.a)+'.',{literal:true,action:true});
     advance(next,guest.a.arrival-next.time,true);
   },'Wait for a visitor');
 }
 if(action==='planEdit')return edit(s,id,ref);
 if(action==='planCancel'){
   const a=withPerson(s,id,ref);if(!a)return agenda(s);
   return panel('Cancel this plan?', '<p>'+esc(a.title+' with '+guestLabel(s,id,a))+'</p>'+tiny(dayTime(a.time)+' · '+wherePlan(s,a))+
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
     if(saved.error)throw Error(displayFor(s,saved.error));
   });
   if(!$('#panel').open)agenda(latest());
   return result;
 }
 if(action==='dropPlan'){
   await storyChoice(next=>!!cancelPlan(next.people[id],withPerson(next,id,ref),next.time));
   if(!$('#panel').open)agenda(latest());
 }
}
