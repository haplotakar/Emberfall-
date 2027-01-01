import {titleFor} from './relationship-titles.js';
import {residentLook,residentFace} from './resident-look.js';
import {residentSeed} from './population.js';
// The simulation register is a director tool. No list or resident card
// goes into a dialogue request. Only an in-room introduction creates a cast member.
import {census,peopleHere,canSeeResidents,registry,resident,zoneNames,mean,recentFlow,currentTask} from './residents.js';
import {nextArrival,peerStages} from './population.js';
import {townName} from './locality.js';
import {districtTypes} from './city-profile.js';
import {areaKey,roomTitle} from './rooms.js';
import {canMeet} from './encounters.js';
import {dayTime} from './agenda.js';
import {formatMoney} from './regions.js';
import {$,esc,choice,btn,icon,panel,sel,toast} from './ui.js';

const fmt=n=>n.toLocaleString('en-US');
const note=t=>'<small>'+esc(t)+'</small>';
const arrow=icon('chev',16);
const pageSize=12;
const publicRooms=s=>canSeeResidents(s)?peopleHere(s):[];
function likeness(s,info,bits){
 const look=residentLook(s.config,info,bits);
 return '<span class="face">'+residentFace({...info,look})+'</span>';
}
function flowText(s){
 const flow=recentFlow(s);
 if(!flow)return '';
 const {entered,left,minutes,passed}=flow;
 return (minutes===1?'Last minute':'Last '+minutes+' min')+' · '+entered+' entered · '+left+' left'+(passed?' · '+passed+' passed through':'');
}
const profileLines=p=>[districtTypes[p.kind],p.festival?'Festival preparations':'',p.sheltered?'More indoor activity':'',
 p.scarce?'Supply shortages':'',p.danger?'Hazardous surroundings':'',p.arcane?(p.secrecy?'Concealed magic':'Magic in everyday life'):''].filter(Boolean);
function breakdown(bucket){
 if(!bucket?.count)return '';
 const ages=['18–28','29–37','38–46','47–55'];
 return '<div class="ageBars">'+ages.map((age,i)=>{
   const count=bucket.ages[i],pct=100*count/bucket.count;
   return '<div><span>'+age+'</span><span class="ageTrack"><i style="width:'+pct+'%"></i></span><b>'+fmt(count)+'</b></div>';
 }).join('')+'</div>';
}
export function townLife(s){
 const {pop,town,all,zones,venues,newcomers}=census(s),here=venues[s.place],next=nextArrival(pop);
 const local=canSeeResidents(s),present=local?publicRooms(s).length:0,linked=Object.keys(pop.linked).length;
 const timing=next==null?'Population target reached':'Next arrivals · '+dayTime(next);
 const profile=profileLines(pop.profile);
 const row=(key,name,bucket)=>choice('strangers:'+key,name,fmt(bucket.count)+' people'+(bucket.count?' · Average age '+mean(bucket):''),'',arrow);
 const zoneRows=Object.entries(zones).filter(([,bucket])=>bucket.count).sort((a,b)=>b[1].count-a[1].count).map(([key,bucket])=>row(key,zoneNames[key],bucket)).join('');
 const flow=local?flowText(s):'';
 const localBlock=here&&local?'<h3>'+esc(s.config.locations[s.place])+'</h3>'+
   choice('strangers:here',roomTitle(s),fmt(present)+' strangers here','group',arrow)+
   (flow?note(flow):'')+(here.count?row('venue','Across this location',here)+breakdown(here):''):'';
 panel('Town life','<section class="censusSummary">'+note('Director view · '+dayTime(s.time))+'<h3>'+esc(townName(s.config,town))+'</h3>'+
    '<b>'+fmt(pop.count)+'</b> '+note('of '+fmt(pop.target)+' local residents'+(linked?' · '+linked+' in your cast':''))+
    '<progress max="'+pop.target+'" value="'+pop.count+'" aria-label="Local population"></progress>'+note(timing)+
    '<div>'+profile.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div></section>'+
    localBlock+'<h3>Across town</h3>'+
    row('all','People you haven’t met',all)+breakdown(all)+
    (newcomers.count?row('new','Moved in during the last day',newcomers):'')+
    '<h3>Where people are now</h3>'+zoneRows+
    note('Includes places beyond your map. These counts exclude your detailed cast. Looking here never introduces anyone.'),
    btn('towns','Towns & cities','world','secondary'),'journal');
}
function sections(s,book){
 const local=canSeeResidents(s);
 return {...(local?{here:'Here · '+roomTitle(s),venue:'This location'}:{}),all:'Across town',new:'New arrivals',...zoneNames};
}
function ageBand(age){
 return age<=28?'18–28':age<=37?'29–37':age<=46?'38–46':'47–55';
}
function bucket(s,book,where){
 if(where==='here')return publicRooms(s);
 if(where==='venue')return canSeeResidents(s)?book.venues[s.place]?.ids||[]:[];
 if(where==='new')return book.newcomers.ids;
 if(Object.hasOwn(book.zones,where))return book.zones[where].ids;
 return book.all.ids;
}
export function strangers(s,where='all',page=0,age='all',source=''){
 const book=census(s),lookup=registry(s),places=sections(s,book);
 if(!Object.hasOwn(places,where))where='all';
 const inScene=where==='here';
 const flow=inScene?flowText(s):'';
 const bands=['18–28','29–37','38–46','47–55'];
 if(!bands.includes(age))age='all';
 const key=':'+age+':'+source;
 const list=bucket(s,book,where);
 const filtered=age==='all'?list:list.filter(id=>ageBand(lookup(id).age)===age);
 const last=Math.max(0,Math.ceil(filtered.length/pageSize)-1);
 page=Math.max(0,Math.min(last,Math.floor(page)||0));
 const start=page*pageSize,end=Math.min(start+pageSize,filtered.length);
 const cards=filtered.slice(start,end).map(id=>{
    const info=lookup(id),location=book.visible.get(id);
    const whereAt=location&&where==='venue'?roomTitle(s,location.key,location.room):'';
    const details=[info.gender,ageBand(info.age),whereAt,currentTask(book.pop,id,location)].filter(Boolean).join(' · ');
    const act='resident:'+id+':'+where+':'+page+key;
    return '<button type="button" class="row localCitizen" data-act="'+esc(act)+'">'+likeness(s,info,residentSeed(book.pop,id))+
      '<span><b>'+esc(info.role)+'</b>'+note(details)+'</span>'+arrow+'</button>';
 }).join('');
 const back=source==='nearby'?'nearby':source==='characters'?'characters':'townLife';
 const link=n=>'strangers:'+where+':'+n+key;
 const pager=last?'<div class="residentPages">'+btn(link(page-1),'Previous','','secondary',page?'':'disabled')+
    '<span>'+fmt(page+1)+' / '+fmt(last+1)+'</span>'+btn(link(page+1),'Next','','secondary',page<last?'':'disabled')+'</div>':'';
 panel(inScene?'Passing through':'Strangers',
    note((inScene?'': 'Director view · ')+townName(s.config,book.town)+' · '+dayTime(s.time))+
    '<div class="residentFilter">'+sel('crowd','Where',places,where)+sel('band','Age',{all:'Any',...Object.fromEntries(bands.map(label=>[label,label]))},age)+'</div>'+
    (flow?note(flow):'')+
    (cards?note(fmt(start+1)+'–'+fmt(end)+' of '+fmt(filtered.length)+' · Names stay private until you learn them.')+cards:
    '<p>'+(inScene?'No one else is passing through this room right now.':'No one matches this selection right now.')+'</p>'),
    pager||btn('townLife','Town life','world','secondary'),back);
 const filter=()=>strangers(s,$('[data-field=crowd]').value,0,$('[data-field=band]').value,source);
 $('[data-field=crowd]').onchange=filter;
 $('[data-field=band]').onchange=filter;
}
function townPerson(s,id,where,page,age,source,inspecting=false){
 const card=resident(s,id);
 if(!card)return toast('That person is no longer in this list.');
 const here=canSeeResidents(s)&&card.at?.key===s.place&&card.at.room===areaKey(s);
 const can=here&&canMeet(s);
 const location=here?roomTitle(s):zoneNames[card.zone];
 const details=[card.gender,ageBand(card.age),location].join(' · ');
 const route=[id,where,page,age,source].join(':');
 const back=['strangers',where,page,age,source].join(':');
 const disabled=s.config.encounters==='off'?'New people are restricted to characters you create. Change this in Settings.':
    Object.keys(s.config.cast).length>=64?'This timeline has 64 detailed characters.':'You can introduce yourself if you cross paths.';
 if(inspecting){
   const log=card.highlights.slice().sort((a,b)=>b.time-a.time);
   const rows=items=>items.map(item=>'<div>'+note(dayTime(item.time??item.since))+'<p>'+esc(item.summary||item.task)+'</p></div>').join('');
   panel('Resident history',note('Director view · '+townName(s.config,card.town))+
      '<h3>'+esc(card.role)+'</h3>'+note('Age '+card.age+' · '+card.district+' · '+formatMoney(s.config,card.money))+
      '<p>'+esc(card.task)+'. '+esc(card.why)+'</p>'+
      '<p>Personal project · '+esc(card.interest)+'</p>'+
      (card.contact?note('Regular contact · '+(titleFor(peerStages[card.peerStage],{gender:card.contactGender})||peerStages[card.peerStage])):'')+
      choice('townMap:resident:'+route,'Town connections','Director view · Explore the people they know.','network',arrow)+
      '<h3>Recent activity</h3>'+rows(card.history)+
      (log.length?'<h3>Highlights this week</h3>'+rows(log):'')+
      note('A short history rolls forward for seven game days. Skills, savings and relationships can last longer.'),'','resident:'+route);
   return;
 }
 panel('Stranger',note(here?'Nearby · '+s.config.locations[s.place]:'Director view · '+townName(s.config,card.town))+
    '<section class="censusSummary"><header class="residentIntro">'+likeness(s,card,card.bits)+'<div><h3>'+esc(card.role)+'</h3>'+note(details)+'</div></header><p>'+esc(card.task)+'</p></section>'+
    note(can?'You can say hello without learning their name or exchanging numbers.':disabled)+
    choice('residentHistory:'+route,'Recent activity','Director view only. Your character won’t learn these details.','journal',arrow),
    can?btn('approach:'+id,'Say hello','chat','primary'):'',back);
}
export function residentPanel(s,key){
 const [action,a,b,c,d='',e='']=key.split(':');
 if(action==='townLife')return townLife(s);
 if(action==='strangers'){
   if(!a)return strangers(s,'all',0,'all','characters');
   return strangers(s,a,+b,c,d);
 }
 return townPerson(s,+a,b,c,d,e,action==='residentHistory');
}
