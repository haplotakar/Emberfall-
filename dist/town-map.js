// An explicit Director lens over the town register. Navigation is a small
// breadcrumb stack, separate from the simulation and player discoveries.
import {btn,choice,icon,esc,panel,toast} from './ui.js';
import {connectionWheel,showNetwork} from './network-ui.js';
import {nodePage} from './relationship-map.js';
import {dressed} from './wardrobe.js';
import {portrait} from './screen.js';
import {dayTime} from './agenda.js';
import {titleFor} from './relationship-titles.js';
import {currentTown,townOf,townName} from './locality.js';
import {populationIn} from './population.js';
import {residentLook,residentFace} from './resident-look.js';
import {townCircle} from './town-links.js';

const home='network:player:director';
const mine='network:player:story';
const route='townMap:';
const arrow=icon('chev',16);
const note=text=>'<small>'+esc(text)+'</small>';
const tone=row=>row.level>=4?'romance':row.level>=2?'friends':'met';
const title=row=>titleFor(row.kind,row)||row.kind;
const date=row=>row.record?.years?row.record.years+' year'+(row.record.years===1?'':'s')+' before the story':
  row.record?'Met on '+dayTime(row.record.at):'Regular contact';
function picture(s,row,css=''){
 if(row.actor)return portrait(dressed(s,row.actor),css);
 const c={...row,look:residentLook(s.config,row,row.bits)};
 return '<span class="face '+css+'">'+residentFace(c)+'</span>';
}
let trail;
function directory(s){
 const town=currentTown(s),name=townName(s.config,town);
 const members=Object.entries(s.config.cast).filter(([,c])=>populationIn(s,townOf(s.config,c)));
 const rows=members.map(([id,c])=>choice(route+'start:'+id,c.name,[c.role,townName(s.config,townOf(s.config,c))].filter(Boolean).join(' · '),
    '',portrait(dressed(s,id)))).join('');
 const pop=populationIn(s,town);
 let sample=0;
 while(pop&&pop.linked[sample])sample++;
 panel('Town connections',note('Director view · Explore local connections. Looking here won’t introduce you or share your number.')+
   (pop?choice(route+'sample:'+sample,'Explore '+name,'Start with a resident outside the cast.','world',arrow):'')+
   (rows?'<h3>Start with a character</h3><div class="netRows">'+rows+'</div>':'')+
   note('New introductions happen in public places. You can change this in Independent life.'),
   btn(home,'Cast map','network','secondary')+btn(mine,'My view','eye','primary'),home);
}
function pair(s,c,row){
 const other=townCircle(s,row.key,c.town)?.rows.find(x=>x.key===c.self.key);
 const node=person=>'<div>'+picture(s,person,'large')+'<b>'+esc(person.name)+'</b></div>';
 const view=(p,m)=>'<section class="townView"><b>'+esc(p.name)+'</b><p>'+esc(m)+'</p></section>';
 const back=route+'list';
 const origin=row.record?date(row)+' · '+row.why:'Regular contact in '+townName(s.config,c.town);
 panel('How they met','<div class="netDetail tone-'+tone(row)+'">'+node(c.self)+icon('network',28)+node(row)+'</div>'+
    '<section class="netSummary"><small>Director view</small><h3>'+esc(title(row))+'</h3>'+note(origin)+'</section>'+
    (row.memory?view(c.self,row.memory):'')+(other?.memory?view(row,other.memory):'')+
    (row.actor?choice('network:'+row.actor+':director','Cast connections',row.name,'network',arrow):'')+
    note('Knowing someone doesn’t mean they’re here or that your character has met them.'),
    btn(back,'Back','back','secondary')+btn(route+'go:'+c.rows.indexOf(row),'Explore their circle','network','primary'),back);
}
function draw(s,c,page){
 const {self,rows,town}=c;
 const start=page*nodePage,visible=rows.slice(start,start+nodePage);
 const people=new Map([self,...visible].map(row=>[row.key,row]));
 const nameOf=id=>people.get(id).name;
 const face=id=>picture(s,people.get(id));
 const detail=row=>route+'pair:'+rows.indexOf(row);
 const back=trail.stack.length>1?route+'back':trail.back;
 const center=self.actor?'network:'+self.actor+':director':route+'directory';
 const link=visible.map(row=>({id:row.key,kind:tone(row),label:title(row)}));
 const between=[];
 for(let i=0;i<visible.length-1;i++){
    const around=townCircle(s,visible[i].key,town);
    for(let j=i+1;j<visible.length;j++){
       const other=around?.rows.find(x=>x.key===visible[j].key);
       if(other)between.push({from:i,to:j,kind:tone(other)});
    }
 }
 const wheel=connectionWheel({focus:self.key,visible:link,page,pages:Math.ceil(rows.length/nodePage),between},
    {nameOf,face,actionFor:e=>e.id===self.key?center:detail(people.get(e.id)),turn:n=>route+'page:'+n});
 const summary='<div class="netTop"><div>'+note('Director view · '+townName(s.config,town))+
    '<h3>'+esc(self.name)+'</h3>'+note([self.role,self.age,rows.length+(rows.length===1?' connection':' connections')].filter(Boolean).join(' · '))+
    '</div>'+btn(route+'directory','Browse','group','secondary')+'</div>';
 const list=visible.map(row=>choice(detail(row),row.name,title(row)+' · '+date(row),'',picture(s,row),'netRow tone-'+tone(row))).join('');
 panel('Town connections',summary+(list?wheel+note('Tap a face for shared history. Dotted lines show mutual connections.')+
   '<div class="netRows">'+list+'</div>':note('No local connections yet.'))+
   (self.actor?choice(center,'Cast connections','See family and story relationships.','network',arrow):'')+
   note('Exploring this map won’t change the story.'),
   btn(back,'Back','back','secondary')+btn(mine,'My view','eye','primary'),back);
}
export function townMap(s,key){
 const [,action,val,...origin]=key.split(':');
 if(action==='directory')return directory(s);
 if(['start','cast','sample','resident'].includes(action)){
    const resident=action==='resident'||action==='sample';
    const town=resident?currentTown(s):townOf(s.config,s.config.cast[val]);
    const back=action==='cast'?'network:'+val+':director':action==='resident'?['residentHistory',val,...origin].join(':'):route+'directory';
    trail={id:s.id,town,back,stack:[{key:resident?Number(val):val,page:0}]};
 }
 if(!trail||trail.id!==s.id)return showNetwork(s,home);
 const {stack,town}=trail;
 if(action==='back'&&stack.length>1)stack.pop();
 const current=stack.at(-1),c=townCircle(s,current.key,town);
 if(!c){toast('This resident is no longer here.');return directory(s);}
 if(action==='page'&&Number.isInteger(+val)&&+val>=0&&+val*nodePage<c.rows.length)current.page=+val;
 const row=c.rows[+val];
 if(action==='pair'&&row)return pair(s,c,row);
 if(action==='go'&&row){
   const next=townCircle(s,row.key,town);
   if(next){
     stack.push({key:row.key,page:0});
     if(stack.length>24)stack.splice(1,1);
     return draw(s,next,0);
   }
 }
 return draw(s,c,current.page);
}
