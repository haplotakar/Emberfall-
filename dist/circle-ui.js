import {$,btn,icon,panel,panelAlert,choice,esc,field,toggle,sel} from './ui.js';
import {portrait} from './screen.js';
import {uid} from './store.js';
import {familyCards} from './family.js';
import {circleDefaults,planCircle} from './circles.js';
import {linkTypes} from './cast-links.js';
import {duration,eventText} from './shared-past.js';

let editor;
const input=k=>$('[data-field="'+k+'"]');
const hint=s=>'<small>'+esc(s)+'</small>';
export const circleButton=(key,mine=false)=>choice(key,mine?'Build my circle':'Build their circle','Preview family, friends and the people they know.','network',icon('chev',17),'tieDoor');

export function openCircle(cfg,{focus,allowed,live,scope,save,cancel,reserve}){
 const all=familyCards(cfg).filter(c=>!allowed||allowed.has(c.worldKey));
 if((!focus||focus==='player')&&cfg.player.name)all.push({...cfg.player,worldKey:'player'});
 const index=focus?all.findIndex(c=>c.worldKey===focus):0;
 if(!all[index])throw Error('Choose a character first.');
 editor={cfg,all,focus,live,scope,save,cancel,allowed,reserved:new Set(Object.values(reserve?.cast||{}).map(c=>c.name.toLowerCase()))};
 $('#panel').addEventListener('leavesheet',()=>{editor=null;},{once:true});
 choose(index);
}
function choose(index){
 const f=editor;
 f.index=index;f.draft={...circleDefaults,seed:uid(),known:{},allowed:f.allowed,reserved:f.reserved};
 show();
}
function count(n,singular,plural=singular+'s'){return n+' '+(n===1?singular:plural);}
const summary=plan=>count(plan.added.length,'new person','new people')+' · '+count(plan.links.length,'new link');
function controls(f,p,open){
 const d=f.draft;
 return '<details class="circleOptions"'+(open?' open':'')+'><summary>Choose who to include '+icon('down',17)+'</summary><div class="tieStack">'+
   sel('circleParents','Add missing parents',{both:'Mother and father',mother:'Mother only',father:'Father only',none:'No new parents'},d.parents)+
   toggle('circleMarry','Connect as spouses',d.married,'Only if a new parent joins and both are free to marry.')+
   sel('circleSiblings','Siblings',{0:'No new siblings',1:'Up to one',2:'Up to two',3:'Up to three'},d.siblings)+
   sel('circleFriends','Friends and acquaintances',{0:'Family only',2:'Two close connections',4:'Four people from different parts of life',6:'Six people in a wider circle'},d.contacts)+
   toggle('circleReuse','Include existing people',d.reuse,'Reuse a suitable person from this town and fill gaps between people who already have cards. Existing connections stay intact.')+
   (f.cfg.atlas?sel('circleHome','Where new relatives live',{family:'Family home',...(p.atHome?{same:f.cfg.locations[p.atHome]+' · with '+p.anchor.name}:{}),none:'Decide later'},d.home):'')+
   (p.houseName?field('circleHouse','New family home',p.houseName,'maxlength="64"'):'')+
   hint('Counts include people already in the circle. Existing characters keep their names, homes and history.')+'</div></details>';
}
function member(p,e,open){
 const c=e.card,slot=e.slot;
 const rows=p.links.filter(t=>t.from===c.worldKey||t.to===c.worldKey);
 const list=rows.map(t=>{
    const forward=t.from===c.worldKey;
    const a=p.byKey.get(t.from),b=p.byKey.get(t.to),other=forward?b:a;
    const label=t.familyRoles?t.familyRoles[forward?0:1].replace(/^my /,''):linkTypes[t.kind];
    return '<li><b>'+esc(other.name)+'</b>'+hint(label[0].toUpperCase()+label.slice(1)+' · Known '+duration(t.past.years).toLowerCase())+'</li>';
 }).join('');
 const known=c.relation!=='stranger';
 const inputFields=e.existing?'':(p.personal?'':sel('knows_'+slot,'How do they know you?',{stranger:'We haven’t met',familiar:'We know each other',friend:'We’re friends'},c.relation))+
    (known?field('duration_'+slot,'Years known before Day 1',e.years,'inputmode="numeric" min="0" max="'+e.limit+'" step="1"','number')+
       hint('Up to '+e.limit+' years. 0 means less than a year.')+
       (c.playerPast?'<p class="circleMemory">'+esc(eventText(c.playerPast.events[0],editor.cfg.player,c))+'</p>':''):'');
 return '<details class="circleMember" data-slot="'+esc(slot||'')+'"'+(slot&&open===slot?' open':'')+'><summary>'+portrait(c)+
   '<span><b>'+esc(c.name)+'</b>'+hint(e.label+' · '+c.age+' · '+(e.existing?'Existing':known?'Knows you':'Unmet'))+'</span>'+icon('down',16)+'</summary>'+
   '<div class="tieStack">'+hint(c.role+(c.interest?' · '+c.interest:''))+
   inputFields+(list?'<b>New connections</b><ul>'+list+'</ul>':hint('Keeping existing connections.'))+'</div></details>';
}
function show(options=false,slot,scroll=0){
 const f=editor,{cfg,all,draft:d,scope,live}=f;
 const p=planCircle(cfg,all[f.index].worldKey,d,live);
 f.plan=p;p.byKey=new Map(p.cards.map(c=>[c.worldKey,c]));
 const select=f.focus?'':sel('circlePerson','Whose circle?',Object.fromEntries(all.map((c,i)=>[i,c.name])),f.index);
 const group=(key,title)=>{
    const rows=p.members.filter(e=>e.group===key);
    if(!rows.length)return '';
    return '<section><h3>'+title+'</h3>'+rows.map(e=>member(p,e,slot)).join('')+'</section>';
 };
 const enabled=p.added.length||p.links.length;
 const home=p.houseName||cfg.locations?.[p.existing];
 panel(p.personal?'Build my circle':'Build their circle','<div class="tieStack circleEditor">'+hint(scope)+select+
    '<div class="circleAnchor">'+portrait(p.anchor)+'<span><b>'+esc(p.anchor.name)+'</b>'+
      hint(summary(p))+'</span>'+icon('network',24)+'</div>'+
    controls(f,p,options)+
    (p.notes.length?'<div class="tieNote">'+hint(p.notes.join(' '))+'</div>':'')+
    hint((p.personal?'These are your relatives and contacts. Tap a new person to set your shared years.':'Tap a person to see their ties or decide if they already know you.')+' No phone numbers or AI requests are added.')+
    (home?'<div class="circleAddress">'+icon('pin',16)+esc(home)+'</div>':'')+
    group('family','Family')+group('social','Friends and acquaintances')+
    (p.added.length?btn('circle:again','Suggest a different group','dice','secondary'):'')+
    hint('A suggestion is only a preview. Save once to add the whole group.')+'</div>',
   btn('circle:cancel','Cancel','','secondary')+btn('circle:save',p.added.length?'Add '+count(p.added.length,'person','people'):'Add connections','check','primary',enabled?'':'disabled'),'circle:cancel');
 const body=$('.pbody');
 body.scrollTop=scroll;
 const selection=input('circlePerson');
 if(selection)selection.onchange=()=>choose(Number(selection.value));
 const keys={circleParents:'parents',circleSiblings:'siblings',circleFriends:'contacts',circleReuse:'reuse',circleMarry:'married',circleHome:'home'};
 for(const [id,key] of Object.entries(keys)){
    const el=input(id);
    if(el)el.onchange=()=>{
       d[key]=el.type==='checkbox'?el.checked:el.value;
       show(true,null,body.scrollTop);
    };
 }
 const residence=input('circleHouse');
 if(residence)residence.oninput=()=>{d.houseName=residence.value.trim()||undefined;};
 for(const e of p.members)if(e.slot){
    const k=e.slot,who=input('knows_'+k),time=input('duration_'+k);
    if(who)who.onchange=()=>{
       d.known[k]={relation:who.value,years:e.years};
       show(false,k,body.scrollTop);
       $('[data-slot="'+k+'"]').scrollIntoView({block:'nearest'});
    };
    if(time)time.oninput=()=>{
       const years=time.valueAsNumber;
       if(!Number.isInteger(years)||years<0||years>e.limit)return;
       d.known[k]={relation:who?.value||e.card.relation,years};
       const line=time.closest('details').querySelector('.circleMemory');
       if(line)line.textContent='The new timeline will cover '+duration(years).toLowerCase()+'.';
    };
 }
}
export async function circleAction(action){
 const f=editor;
 if(!f||f.busy)return;
 try{
   if(action==='cancel'){editor=null;return f.cancel();}
   if(action==='again'){
      f.draft.seed=uid();f.draft.known={};return show();
   }
   if(action!=='save')return;
   if(input('circleHouse')&&!input('circleHouse').value.trim())throw Error('Give the family home a name.');
   for(const e of f.plan.members)if(e.slot){
      const year=input('duration_'+e.slot);
      if(year&&(!year.value||!year.validity.valid))throw Error('Choose 0 to '+e.limit+' years for '+e.card.name+'.');
   }
   f.busy=true;
   const plan=planCircle(f.cfg,f.all[f.index].worldKey,f.draft,f.live);
   if(!plan.added.length&&!plan.links.length)return;
   await f.save(plan);
   if(editor===f)editor=null;
 }catch(e){if(editor===f)panelAlert(e.message);}
 finally{f.busy=false;}
}
