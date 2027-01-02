import {$,esc,icon,choice,btn,panel,panelAlert} from './ui.js';
import {themes,tales,playable,currentBeat,decideBeat,startThread} from './anime-stories.js';
import {tropes,tones,suggestedTales} from './anime-genres.js';
import {summary,natural,direction,atBeat,dailyBeat,objectivePlace} from './anime-direction.js';
import {locationLabel,areas,areaKey} from './rooms.js';
import {present,add,advance,memory,note} from './world.js';
import {hasSchool,period,schoolStudent,clubs} from './school.js';
import {placeKeys,workKey} from './map.js';
import {knownToPlayer,labelFor} from './connections.js';
import {clockAt} from './agenda.js';
import {fold} from './regions.js';

const button=(key,title,glyph='',cls='secondary')=>btn('weave:'+key,title,glyph,cls);
const hint=text=>'<small>'+esc(text)+'</small>';
const arrow=icon('chev',17);
const at=(s,b)=>{const dest=objectivePlace(s,b.room);return locationLabel(s,dest.place,dest.room);};
const groups=[
 ['Daily life','daily comedy school romcom family work rural healing drama food animals'],
 ['Arts & competition','music musicDrama sport sword games comics craft'],
 ['Adventure & magic','quest battle journey fantasy academy guardian isekai historical folklore spirit ocean court'],
 ['Other worlds & mysteries','mystery detective noir survival science mecha space cyber']
];
const categories=[
 ['School & everyday','transfer seat first club council trip exams sportsday rooftop summer bento umbrella festival roomies childhood'],
 ['Relationships','rival found mentor promise promiseRing penpal strange mistaken secret second team disguise'],
 ['Adventure & discovery','guild rivalguild reincarnate dungeon familiar skills training chosen underdog kingdom outsider loop road tournament legend']
];
const tabs={genres:'Genres',tropes:'Tropes',tone:'Feel'};
let editor;
export const mixLink=(action,d,title='Genres & tropes')=>choice(action,title,summary(d),'spark',arrow,'mixLink');
export function editDirection(value,{where,back,save,inherit}){
 editor={value:structuredClone(value||natural()),where,back,save,inherit,tab:'genres',query:''};
 showDirection();
}
function label(key,type){
 if(type==='genres')return [themes[key],''];
 return (type==='tone'?tones:tropes)[key];
}
function options(){
 const {value,tab,query}=editor,field=value[tab],word=fold(query);
 const collections=tab==='tone'?[['How should your story feel?',Object.keys(tones).join(' ')]]:tab==='genres'?groups:categories;
 const results=collections.map(([title,list])=>{
   const items=list.split(' ').filter(id=>fold(label(id,tab).join(' ')).includes(word));
   return items.length?'<h3>'+esc(title)+'</h3><div class="mixChoices '+tab+'">'+items.map(id=>{
     const [name,desc]=label(id,tab),selected=tab==='tone'?field===id:field.includes(id);
     return '<button type="button" aria-pressed="'+selected+'" data-act="weave:pick:'+id+'">'+
       '<span><b>'+esc(name)+'</b>'+(desc?hint(desc):'')+'</span>'+(selected?icon('check',16):'')+'</button>';
   }).join('')+'</div>':'';
 }).join('');
 $('#mixPicks').innerHTML=results||hint('No matches. Try a different word.');
 const count=v=>v?String(v):'';
 for(const key of ['genres','tropes'])$('#mix-'+key).textContent=count(value[key].length);
}
function showDirection(){
 const {tab,where,back,inherit}=editor;
 panel('Genres & tropes',
   '<div class="mixBanner"><strong>'+esc(where)+'</strong><span>Mix as many as you like. They shape how life unfolds, with no set ending.</span></div>'+
   '<div class="mixTabs">'+Object.entries(tabs).map(([key,name])=>'<button data-act="weave:tab:'+key+'" aria-pressed="'+(tab===key)+'">'+name+' <span id="mix-'+key+'"></span></button>').join('')+'</div>'+
   (tab==='tone'?'':'<input class="searchbox" type="search" id="mixSearch" placeholder="Find '+tab+'…" aria-label="Find '+tab+'" maxlength="65">')+
   '<div id="mixPicks"></div>'+
   (inherit?button('inherit','Use world choices','refresh','light'):'')+
   button('clear','Clear selections','close','light'),
   button('apply','Save choices','check','primary'),back,true);
 options();
 if($('#mixSearch'))$('#mixSearch').oninput=e=>{editor.query=e.target.value;options();};
}
export async function mixAction(key){
 const [,a,v]=key.split(':'),e=editor;
 if(!e)return;
 if(a==='tab'&&Object.hasOwn(tabs,v)){e.tab=v;e.query='';return showDirection();}
 if(a==='pick'){
   const {tab,value}=e,field=value[tab];
   if(tab==='tone')value.tone=v;
   else value[tab]=field.includes(v)?field.filter(k=>k!==v):field.concat(v);
   const scroll=$('.pbody').scrollTop;
   options();$('.pbody').scrollTop=scroll;
   $('[data-act="weave:pick:'+v+'"]')?.focus({preventScroll:true});
   return;
 }
 if(a==='clear'){e.value=natural();e.query='';return showDirection();}
 if(a==='apply'||a==='inherit'){
   const value=a==='apply'?structuredClone(e.value):null;
   editor=null;
   return a==='inherit'?e.inherit?.():e.save(value);
 }
}

const schoolAddress=s=>hasSchool(s.config,s.place)?s.place:placeKeys(s.config).find(k=>hasSchool(s.config,k));
export function timetableLink(s){
 const key=schoolAddress(s);
 if(!key)return '';
 const p=period(s.config.player,s.time);
 const weekend=Math.floor(s.time/1440)%7>4;
 return choice('episodes:school','School life',s.config.locations[key]+' · '+(weekend?'Weekend':p?.[1]||'Outside school hours'),'journal',arrow);
}
function timetable(s){
 const key=schoolAddress(s);
 if(!key)return;
 const rooms=areas(s,key),today=Math.floor(s.time/1440),minute=s.time%1440;
 const days=today%7<5&&minute<1050?0:today%7===5?2:today%7===4?3:1;
 const rows=[480,510,540,610,625,720,780,875,900,1020];
 const roster=Object.entries(s.config.cast).filter(([id,c])=>schoolStudent(c)&&workKey(s.config,c.base)===key&&knownToPlayer(s.people[id]));
 const labels=rows.map((m,i)=>{
   const current=!days&&m<=minute&&(rows[i+1]||1050)>minute;
   const [id,task]=period(s.config.player,(today+days)*1440+m);
   const room=rooms.find(r=>r[0]===id)||rooms[0];
   const here=s.place===key&&areaKey(s)===room[0];
   const walk=s.place!==key?'go:'+key:'walkRoom:'+room[0];
   return '<div class="bell'+(current?' current':'')+'">'+hint(clockAt(m))+
      (here||locked(s)?'<span><b>'+esc(room[1])+'</b>'+hint((here?'Here · ':'')+task)+'</span>':
        choice(walk,room[1],task,'',arrow))+'</div>';
 }).join('');
 panel('School life','<h3>'+esc(s.config.locations[key])+'</h3>'+
    hint((days?'Next school day':'Today')+' · Day '+(today+days+1)+' · Follow your timetable or go your own way.')+
    labels+'<h3>Students you know</h3>'+
    (roster.length?roster.map(([id,c])=>choice('who:'+id,labelFor(s,id),'Class '+(c.section||'A')+(c.club?' · '+clubs[c.club][0]:''),'user',arrow)).join(''):
      hint('Give a character the role of student, choose this school under Daily routine, and set a homeroom, lunch spot and club.')),
    '','journal');
}
export function directionLink(s){
 const today=dailyBeat(s);
 return choice('episodes:open','Story ideas',today?today.move+' · '+at(s,today):
    s.episodes?.active?.length?s.episodes.active.length+' ongoing events':'Choose an event or visit a new corner of your world','feather',arrow);
}
function locked(s){
 return !!(s.trip||s.pending||s.pendingCheck||s.phone?.active||s.invite||s.incident||s.pastime);
}
function route(s,b){
 const loc=objectivePlace(s,b.room),name=at(s,b);
 if(locked(s))return hint('Finish the current action to continue.');
 if(!atBeat(s,b))return btn(loc.place===s.place?'walkRoom:'+loc.room:'go:'+loc.place,'Go to '+name,'map','secondary');
 return '';
}
const eventButton=(key,title,glyph,cls)=>btn('episodes:'+key,title,glyph,cls);
function overview(s){
 const d=direction(s.config,s.scene),active=s.episodes?.active||[],today=dailyBeat(s);
 panel('Story ideas',mixLink('episodes:scene',d,'This scene')+mixLink('episodes:world',s.config.anime,'World defaults')+
    hint('You can keep playing as long as you like. Finish a particular event, start another or follow your own plans.')+
    (today?'<h3>Today · '+esc(themes[today.genre])+'</h3>'+choice('episodes:today',today.move,at(s,today),'sun',arrow):'')+
    '<h3>Ongoing events · '+active.length+' / 3</h3>'+active.map(t=>{
      const b=currentBeat(t);
      return choice('episodes:read:'+t.id,b.title,at(s,b)+' · '+b.line,'journal',arrow);
    }).join('')+(active.length?hint('When you reach a destination you can decide what to do.'):hint('No active events. Your current quests stay in the journal.'))+
    (Object.keys(s.episodes?.done||{}).length?'<h3>Finished here</h3>'+Object.entries(s.episodes.done).map(([id,n])=>hint(tales[id].name+(n>1?' × '+n:''))).join(''):''),
    active.length<3?eventButton('find','Find an event','search','primary'):'','journal');
}
function find(s){
 const list=suggestedTales({...direction(s.config,s.scene)||natural(),preset:s.config.preset,arc:s.config.romance,set:''})
    .filter(t=>!s.episodes?.active.some(x=>x.id===t.id)&&(!t.needsMagic||s.config.magic));
 panel('Find an event',hint('Your story choices come first. Tap an event to read the opening before you add it.')+
   list.map(t=>choice('episodes:read:'+t.id,t.name,themes[t.group]+' · '+at(s,t.scenes[0]),'journal',arrow)).join(''),'','episodes:open');
}
function read(s,id){
 const active=s.episodes?.active.find(t=>t.id===id);
 const t=active||startThread(id),b=currentBeat(t);
 const here=atBeat(s,b)&&!locked(s);
 panel(b.title,hint(themes[tales[id].group]+' · '+at(s,b))+(b.previous?hint('Previously · '+b.previous):'')+'<p>'+esc(b.line)+'</p>'+
     (active?route(s,b)+(here?b.choices.map((c,i)=>choice('episodes:pick:'+id+':'+i,c.move,'','do',arrow)).join(''):'')+
      eventButton('leave:'+id,'Leave this event','close','light'):''),
     active?'':eventButton('start:'+id,'Add to journal','plus','primary'),active?'episodes:open':'episodes:find');
}
export function runEpisode(s,id,option){
 const book=s.episodes??={active:[],done:{}};
 if(locked(s))return false;
 if(option==='start'){
   if(book.active.length>=3||book.active.some(x=>x.id===id)||!playable(id,s.config.preset)||!s.config.magic&&tales[id].needsMagic||
      s.config.romance==='off'&&tales[id].group==='romcom')return false;
   book.active.push(startThread(id));
   add(s,'event',tales[id].name+' · '+at(s,tales[id].scenes[0]),{literal:true});
   return true;
 }
 const thread=book.active.find(t=>t.id===id);
 if(option==='leave'){
   if(!thread)return false;
   book.active=book.active.filter(x=>x!==thread);
   return true;
 }
 const b=id==='daily'?dailyBeat(s):thread&&currentBeat(thread);
 if(!b||!atBeat(s,b))return false;
 const witnesses=present(s),line=b.line,first=id==='daily';
 let after='';
 const name=first?themes[b.genre]:b.title;
 const move=first?b.move:decideBeat(thread,option).move;
 if(first)book.daily=Math.floor(s.time/1440);
 else after=thread.results.at(-1);
 if(!first)add(s,'narrator',line,{literal:true});
 add(s,'you',move,{literal:true,action:true});
 add(s,'narrator',after||line,{literal:true});
 for(const who of witnesses)memory(s,who,[name,move,after||line].join(' · '),'important');
 if(!first&&thread.stage===3){
   book.done[id]=(book.done[id]||0)+1;
   book.active=book.active.filter(x=>x!==thread);
   note(s,'Finished '+name+' · '+after);
   add(s,'event',name+' · Event complete',{literal:true});
 }else if(!first){
   const next=currentBeat(thread);
   add(s,'event',name+' · '+at(s,next),{literal:true});
 }
 advance(s,first?15:10);
 return true;
}
export async function episodesAction(s,key,change){
 const [,a,id,n]=key.split(':');
 if(a==='school')return timetable(s);
 if(a==='open')return overview(s);
 if(a==='find')return find(s);
 if(a==='read')return read(s,id);
 if(a==='leave')return panel('Leave this event?',hint('You can start it over later. Memories of earlier choices stay.'),
   eventButton('stop:'+id,'Leave event','check','primary'),'episodes:read:'+id);
 if(a==='today'){
   const b=dailyBeat(s);if(!b)return overview(s);
   return panel(b.move,hint(themes[b.genre]+' · '+at(s,b))+(b.trope?'<p>'+esc(tropes[b.trope][1])+'</p>':'')+
     route(s,b),atBeat(s,b)&&!locked(s)?eventButton('daily',b.move,'do','primary'):'','episodes:open');
 }
 if(a==='world'||a==='scene'){
   const world=a==='world';
   const save=selection=>change(next=>{
     if(world)next.config={...next.config,anime:selection};
     else if(selection)next.scene.anime=selection;
     else delete next.scene.anime;
   },'Change genres and tropes');
   return editDirection(world?s.config.anime:direction(s.config,s.scene),{
     where:world?'World defaults · '+s.config.title:'This scene · '+s.scene.title,back:'episodes:open',save,
     inherit:!world&&s.scene.anime?()=>save(null):null});
 }
 if(locked(s))return panelAlert('Finish the current action first.');
 const value=a==='daily'?'daily':id;
 return change(next=>runEpisode(next,value,a==='pick'?Number(n):a==='stop'?'leave':a),'Story event');
}
