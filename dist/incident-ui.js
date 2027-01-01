import {present} from './world.js';
import {ideaBy,ideaTitle,saveIdea,forgetIdea,runIdea,planIncident} from './incident-ideas.js';
import {placeKeys} from './map.js';
import {$,area,btn,choice,esc,field,panel,sel,toast,toggle,readFields} from './ui.js';
import {incidentFamilies,incidentKinds,allowedIncident,threatLevels} from './incident-catalog.js';
import {rulesFor,activeTrail,saveRules} from './world-events.js';
import {eventFields,readEvents} from './event-options.js';
import {townName} from './locality.js';
import {beginIncident,incidentActions,incidentActors,inDanger,endIncident} from './incidents.js';
import {locationLabel,areas,areaKey} from './rooms.js';
import {labelFor} from './connections.js';
import {dayTime} from './agenda.js';

const small=t=>'<small>'+esc(t)+'</small>';
const input=k=>$('[data-field="'+k+'"]');
const read=k=>input(k)?.value.trim();
export const incidentLink=s=>choice('incident',inDanger(s)?s.incident.title:'Start an incident',
 inDanger(s)?'Respond, view the situation or end the scene.':'Adversaries, obstacles and your own situations.','do');
function catalog(s,section='threat'){
 const allowed=Object.fromEntries(Object.entries(incidentFamilies).filter(([group])=>
    Object.entries(incidentKinds).some(([k,t])=>t.group===group&&allowedIncident(s.config,k))));
 panel('Start an incident',
  small('Right here · '+locationLabel(s))+
  (s.incidentIdeas?.length?choice('incident:saved','Saved incidents · '+s.incidentIdeas.length,'Start one now or set it up for a room.','bookmark'):'')+
  sel('incidentGroup','Type of encounter',allowed,section)+
  '<div id="situations"></div>',
  btn('incident:history','History','journal','secondary')+btn('incident:options','Surprises','spark','secondary'),'actions');
 const draw=()=>{
   const list=Object.entries(incidentKinds).filter(([key,t])=>allowedIncident(s.config,key)&&t.group===read('incidentGroup'));
   $('#situations').innerHTML=list.map(([k,t])=>choice('incident:prepare:'+k,t.title,t.hook||
     (t.role?'Choose a goal and someone to play the role.':'Describe the obstacle and a possible outcome.'),t.role?'do':'compass')).join('');
 };
 input('incidentGroup').onchange=draw;draw();
}
function options(s){
 const lead=activeTrail(s);
 const warning=lead?.warned!=null?choice('incident:dismissTrail','Let this lead go','A tracker is asking around '+townName(s.config,lead.town)+'. Tap to end this search.','eye'):'';
 panel('Chance events',warning+eventFields(s.config,rulesFor(s))+
   '<p>Adversaries can join the cast as strangers. You decide whether to talk, act, walk away or end the incident. Your changes apply to this timeline and new scenes made from it.</p>',
   btn('incident:settings','Save','check','primary'),'incident');
}
function prepare(s,k,idea){
 const defaults=idea?.opts||{},suffix=idea?':'+idea.key:'';
 const t=incidentKinds[k],custom=t.group==='own',full=Object.keys(s.people).length>=64;
 const roster=Object.fromEntries([...(full?[]:[['new','Create a new stranger']]),['narrator','Narration only'],
     ...incidentActors(s).map(id=>[id,(s.people[id].antagonist?'Returning · ':'Here · ')+labelFor(s,id)+(s.people[id].antagonist?' · '+s.config.cast[id].name:'')])]);
 if(defaults.actor&&!Object.hasOwn(roster,defaults.actor))roster[defaults.actor]=defaults.actor==='new'?'New stranger · Cast full':labelFor(s,defaults.actor)+' · Away';
 panel(t.title,
   small('Starts now · '+locationLabel(s))+
   (custom||idea?field('incidentName','Title',defaults.title||'','maxlength=52 placeholder="Give the incident a name"'):'')+
   area('hook','What happens',defaults.hook||t.hook,'Describe what you can see and hear…',450)+
   sel('pressure','Pressure',threatLevels,defaults.level||'normal')+
   small(s.config.dice==='story'?'Story mode skips rolls. Pressure controls how long you have.':'DC is the number to meet with a roll and bonuses. Choose story mode in settings to skip checks.')+
   (t.role?sel('adversary','Who plays this role?',roster,defaults.actor||(full?'narrator':'new'))+
      '<div id="actorSetup">'+field('adversaryRole','Role in this scene',defaults.role||t.role,'maxlength=48')+
      area('adversaryGoal','What do they want?',defaults.goal||t.agenda,'Their private motive…',280)+
      '<details class="sceneWrite"><summary>Write the opening performance</summary>'+
      area('firstMotion','Visible action',defaults.firstMotion||'','She taps the envelope against the table.',240)+
      area('firstLine','What they say',defaults.firstLine||'','Open it. We both know what’s inside.',320)+
      small('Optional. Leave both blank for a built-in opening. A saved setup keeps these lines.')+'</details>'+
      '<div id="newCharacter">'+sel('adversaryGender','New character',{'':'Generate for me',Female:'Female',Male:'Male'},defaults.gender||'')+
      field('adversaryName','Name · optional',defaults.name||'','maxlength=48 placeholder="Generate a local name"')+
      small('A new adult character keeps their own memories. You can edit their card or bring them back later.')+'</div>'+
      '<div id="hereCharacter">'+small('This gives them a temporary role in this encounter. Their card and relationships stay intact.')+'</div></div>':'')+
   (custom&&!t.role?field('customTask','Action to try',defaults.task||'','maxlength="48" placeholder="Try to resolve it"'):'')+
   (custom?area('solution','What success looks like',defaults.outcome||'','Optional…',240)+area('setback','What happens after three misses',defaults.setback||'','Optional…',240):'')+
   (s.usingModel&&(t.role||present(s).length)?'<div id="modelOpening">'+toggle('firstAI','Let AI open the scene',false,'1 character reply. Replaces the built-in opening for the first speaker. OpenRouter may charge credits.')+'</div>':'')+
   small('The scene plays in chat. Built-in openings and room triggers use no AI credits.'),
   btn('incident:save:'+k+suffix,idea?'Save changes':'Save for later','bookmark','secondary')+
   btn('incident:begin:'+k+suffix,'Start now','spark','primary'),idea?'incident:idea:'+idea.key:'incident:catalog:'+t.group);
 if(t.role){
   const sync=()=>{
     $('#actorSetup').hidden=read('adversary')==='narrator';$('#newCharacter').hidden=read('adversary')!=='new';
     $('#hereCharacter').hidden=read('adversary')==='new';
     if($('#modelOpening'))$('#modelOpening').hidden=read('adversary')==='narrator'&&!present(s).length;
   };
   input('adversary').onchange=sync;sync();
 }
}
function active(s){
 const x=s.incident;
 panel(x.title,small(locationLabel(s)+' · '+(x.until-s.time)+' min remaining')+'<p>'+esc(x.hook)+'</p>'+
    (x.latest?'<div class="hint">'+esc(x.latest)+'</div>':'')+
    (x.actor?choice('to:'+x.actor,'Speak to '+(s.people[x.actor].antagonist?'the '+x.role.toLowerCase():labelFor(s,x.actor)),'Write your own dialogue or *action* in chat.','chat'):'')+
    '<p>Say or do anything in chat. Tap an idea to edit it, Cast to give someone a turn, or My move to pick a skill and outcome.</p>'+
    '<h3>Quick checks</h3>'+incidentActions(s).filter(o=>o.code!=='stop').map(o=>choice(o.code==='pay'?'spot:cash':'incident:try:'+o.code,o.label,o.description,
    o.code==='pay'?'coins':o.code==='spell'?'spark':o.code!=='reason'&&o.skill&&s.config.dice!=='story'?'dice':'compass')).join('')+
    small('A miss gives you a better chance next time. After three misses the encounter ends. Other actions and dialogue can still use time.'),
    btn('incident:stop','End incident','','secondary')+btn('close','Back to chat','chat','primary'));
}
function history(s){
 panel('Incident history',(s.incidentLog||[]).map(e=>'<div><h3>'+esc(e.title)+'</h3>'+
   small(dayTime(e.time)+' · '+e.where)+'<p>'+esc(e.outcome)+'</p>'+
   (e.who?choice('who:'+e.who,labelFor(s,e.who),'View character','user'):'')+'</div>').join('')||
    '<p>When an incident ends, its outcome will appear here.</p>','','incident');
}
function savedList(s){
 panel('Saved incidents',(s.incidentIdeas||[]).map(e=>choice('incident:idea:'+e.key,ideaTitle(e),
    e.trigger?'Next arrival · '+locationLabel(s,e.trigger.place,e.trigger.room):e.opts.hook,'bookmark')).join('')||
    '<p>Choose an incident, then tap Save for later.</p>','','incident');
}
function savedDetails(s,e){
 if(!e)return savedList(s);
 const k=e.key,place=e.trigger?.place||s.place;
 panel(ideaTitle(e),small(incidentKinds[e.kind].title)+'<p>'+esc(e.opts.hook)+'</p>'+
   (s.people[e.opts.actor]?small('Character · '+s.config.cast[e.opts.actor].name):'')+
   choice('incident:edit:'+k,'Edit setup','Adjust the opening, pressure or cast.','edit')+
   '<h3>On arrival</h3>'+small(e.trigger?'Ready · '+locationLabel(s,place,e.trigger.room):'Optional · Start once when you next enter the chosen room. Includes private places that you select.')+
   sel('atPlace','Place',Object.fromEntries(placeKeys(s.config).map(key=>[key,s.config.locations[key]])),place)+
   '<div id="atRoom"></div>'+btn('incident:arm:'+k,e.trigger?'Update trigger':'Set arrival trigger','pin','secondary')+
   (e.trigger?btn('incident:disarm:'+k,'Clear trigger','','light'):'')+
   small('You keep the setup after it runs. A new antagonist can return with the same memories.')+
   btn('incident:remove:'+k,'Remove saved setup','trash','light'),
   btn('incident:run:'+k,'Start here now','spark','primary'),'incident:saved');
 const rooms=()=>{const p=read('atPlace');$('#atRoom').innerHTML=sel('atArea','Room',Object.fromEntries(areas(s,p).map(([id,name])=>[id,name])),
    e.trigger?.place===p?e.trigger.room:s.place===p?areaKey(s):'main');};
 input('atPlace').onchange=rooms;rooms();
}
export async function incidentAction(s,key,change,send,latest){
 const [,a,k,index]=key.split(':');
 if(a==='options')return options(s);
 if(a==='history')return history(s);
 if(a==='dismissTrail'&&activeTrail(s)?.warned!=null){
   return change(next=>{delete next.hunterTrail;},'Let the lead go');
 }
 if(a==='settings'){
    const o={};readFields($('.chanceFields'),o);
    const rules=readEvents(s.config,o);
    return change(next=>saveRules(next,rules),'Chance events');
 }
 if(s.trip||s.invite||s.phone?.active)return toast('Finish the call or journey first.');
 if(a==='stop')return change(next=>endIncident(next),'End incident');
 if(a==='try'){
   const action=incidentActions(s).find(o=>o.code===k);
   if(!action)return toast('That option is no longer available.');
   return send({text:action.label,mode:'do',incident:k});
 }
 if(inDanger(s))return active(s);
 if(a==='saved')return savedList(s);
 const idea=ideaBy(s,k);
 if(a==='idea')return savedDetails(s,idea);
 if(a==='edit'&&idea)return prepare(s,idea.kind,idea);
 if(a==='run'&&idea)return change(next=>runIdea(next,k,beginIncident),'Start incident');
 if(a==='remove'&&idea)return panel('Remove this setup?',small('This clears the saved trigger. The characters and their memories stay in your story.'),
    btn('incident:idea:'+k,'Cancel','','secondary')+btn('incident:forget:'+k,'Remove','trash','primary'));
 if(a==='forget'&&idea){await change(next=>forgetIdea(next,k));return savedList(latest());}
 if(['arm','disarm'].includes(a)&&idea){
    const p=a==='arm'?read('atPlace'):null,room=read('atArea');
    await change(next=>planIncident(next,k,p,room));
    if(latest()!==s)return savedDetails(latest(),ideaBy(latest(),k));
    return;
 }
 if(a==='prepare'&&allowedIncident(s.config,k))return prepare(s,k);
 if(a==='begin'||a==='save'){
   const actor=read('adversary'),opts={actor,firstLine:read('firstLine'),firstMotion:read('firstMotion'),role:read('adversaryRole'),goal:read('adversaryGoal'),level:read('pressure'),
      name:read('adversaryName'),gender:read('adversaryGender'),hook:read('hook'),title:read('incidentName'),outcome:read('solution'),setback:read('setback'),task:read('customTask')};
   if(a==='save'){
      let e;await change(next=>{e=saveIdea(next,k,opts,index);});
      if(e)return savedDetails(latest(),e);
      return;
   }
   const modelFirst=!!(s.usingModel&&input('firstAI')?.checked&&!$('#modelOpening').hidden);
   const begin=(next,kind,o)=>beginIncident(next,kind,{...o,modelFirst});
   if(index)return change(next=>runIdea(next,saveIdea(next,k,opts,index).key,begin),'Start incident',false,modelFirst);
   return change(next=>begin(next,k,opts),'Start incident',false,modelFirst);
 }
 return catalog(s,k);
}
