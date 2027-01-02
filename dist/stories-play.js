import {btn,ib,icon,esc,hint,heading,confirm,tile,row,face,summary,cards} from './stories-card.js';
import {atlasSlot,mountAtlas} from './atlas.js';
import {sets,settings,themes,tales,currentBeat} from './anime-stories.js';
import {suggestedTales} from './anime-genres.js';
import {locations,storyScenery} from './anime-places.js';
import {scenerySets,sceneryFile} from './scenery.js';
import {talkOptions,hereNow,thoughtChoices,travelMinutes} from './anime-game.js';
import {relation,displayName,shortName,nearby,contacts,card,plans,romanceActions,affection,whenFor,present} from './anime-life.js';
import {storyTitle,phoneWorld,venue,weekdays,position,moods,paths,styles,rosterLimit,ties} from './anime-cast.js';
import {clubs,period} from './school.js';
import {adventure,tactics,level,trialInfo} from './anime-adventure.js';
import {dayTime,dayOf,clockAt,planStatus} from './agenda.js';

const empty=text=>'<div class="blank">'+hint(text)+'</div>';
const choose=(act,title,iconKey)=>btn(act,title,iconKey,'light');
const couple={confess:'Tell them you like them. They can choose how to respond.',date:'Will you ask to start dating?',hand:'Ask if you can hold hands.',
 kiss:'Ask if they feel ready. It’s always okay to wait.',part:'Talk about ending the relationship and staying friends.',friends:'Let them know you’d like to stay friends.'};
const logs=(s,rows)=>rows.map(r=>{
 if(r.who==='world'){
   if(r.type==='roll')return '<div class="roll"><strong>'+r.die+'</strong><span>'+esc(r.text)+'</span></div>';
   return '<p class="'+(['story','event','challenge'].includes(r.type)?'narration':'notice')+'">'+esc(r.text)+'</p>';
 }
 const self=r.who==='me',c=self?s.setup.player:card(s,r.who);
 const type={think:'Thought',do:'Action',text:'Text'}[r.type];
 return '<article class="line '+(self?'self ':'')+(r.type==='think'?'thought':'')+'">'+
   (self?face(c.face):tile('person:'+r.who,face(c.face),'avatar',null,displayName(s,r.who)))+
   '<div><b>'+esc(self?c.name:displayName(s,r.who))+'</b>'+hint([type,clockAt(r.time)].filter(Boolean).join(' · '))+
   (r.gesture?'<em>'+esc(r.gesture)+'</em>':'')+'<p>'+esc(r.text)+'</p></div></article>';
}).join('');
export function playScreen(u){
 let s,d,limit=32,peer='',channel='here',partner='',meeting='',collection='homes';
 function reset(){limit=32;peer='';partner='';channel='here';meeting='';}
 const show=(title,content,foot='',back='play',tools='',keep=false)=>u.page(title,content,foot,back,tools,keep);
 const at=key=>venue(d,key);
 const go=(key,label='Go to ')=>(key===s.place?hint('You’re here.'):choose('place:'+key,label+at(key),'map'));
 const known=id=>s.people[id]?.known;
 const canTalk=id=>!!card(s,id)&&(channel==='text'?s.people[id].contact:present(s,id));
 const tags=(id,detail='')=>row('person:'+id,displayName(s,id),detail||relation(s,id),'',face(card(s,id).face));
 const here=()=>nearby(s).map(id=>tile('person:'+id,face(card(s,id).face,'small')+
   '<span>'+esc(shortName(s,id))+'</span>','near',null,displayName(s,id))).join('');
 function scene(earlier=false){
   s=u.current;d=s.setup;
   const t=s.time,live=plans(s)[0],people=here(),trial=s.trial;
   const body=s.log;
   const first=Math.max(0,body.length-limit);
   const focus=s.threads.find(t=>currentBeat(t).room===s.place);
   const goal=trial?btn('challenge',trialInfo(s).name+' · '+trial.progress+'/4','dice','gold'):
     focus?btn('read:'+focus.id,currentBeat(focus).title,'journal','gold'):'';
   const log=logs(s,body.slice(first));
   const until=live?'<button class="next" data-act="calendar">'+icon('clock',15)+esc(shortName(s,live.id)+' · '+at(live.room)+' · '+dayTime(live.time))+'</button>':'';
   const info=(adventure(s)?'<span>'+icon('heart',14)+s.hp+' / '+s.maxHp+'</span>':'')+
     (s.maxMp?'<span>'+icon('drop',14)+s.mp.toLocaleString('en-US')+' / '+s.maxMp.toLocaleString('en-US')+'</span>':'')+
     (adventure(s)?'<span>Lv '+level(s)+'</span>':'');
   const sceneTop='<div class="spot"><img src="'+storyScenery(s)+'" alt="">'+
     '<section><button data-act="time">'+icon(t%1440>=1080||t%1440<420?'moon':'sun',16)+
     esc(weekdays[(dayOf(t)-1)%7]+' · '+dayTime(t))+'</button>'+
     '<strong>'+esc(at(s.place))+'</strong></section>'+ib('travel','map','Travel')+'</div>'+
     (info?'<div class="stats">'+info+'</div>':'')+
     (people?'<div class="here">'+people+'</div>':'')+until;
   const actions=trial?confirm('challenge','Choose a move','dice'):'<div class="bar">'+
     btn('choose:say','Say','chat')+btn('choose:do','Do','do')+btn('choose:think','Think','think')+btn('travel','Travel','map')+'</div>';
   const header=ib('cast','group','People')+(phoneWorld(d)?ib('inbox','mobile','Phone'):'')+ib('journal','journal','Journal');
   const before=u.find('.timeline');
   const gap=earlier&&before?before.scrollHeight-before.scrollTop:0;
   u.page(storyTitle(d),sceneTop+'<div class="timeline" tabindex="0" aria-label="Conversation">'+
      (first?btn('older','Earlier messages','hourglass','link'):'')+log+'</div>',
      (trial?'':goal)+actions,'menu',header,false,'game');
   const timeline=u.find('.timeline');
   timeline.scrollTop=timeline.scrollHeight-gap;
 }
 function menu(){
   show('Your world',heading(storyTitle(d),settings[d.preset][0]+' · '+sets[d.set][0]+' · '+styles[d.style])+
     row('play','Return to the scene',dayTime(s.time)+' · '+at(s.place),'chat')+
     row('journal','Journal','Events, plans and memories','journal')+
     row('cast','Characters',d.player.name+' and '+d.cast.length+' others','group')+
     (!s.trial?row('edit','Genres & tropes',summary(d),'spark')+row('scenery','Change scenery','Choose a background for '+at(s.place),'picture'):'')+
     (u.depth?row('rewind','Rewind one turn',u.depth+' earlier turn'+(u.depth===1?'':'s')+' available','refresh'):'')+
     row('home','Exit world','All turns saved on this device.','home')+
     btn('delete','Delete this world','trash','danger'));
 }
 function cast(){
   const ids=Object.keys(s.people),unknown=ids.filter(id=>!known(id)&&present(s,id));
   show('People',
    row('myCard',d.player.name,'You · '+d.player.age+' · '+d.player.species,'',face(d.player.face))+
    heading('People you know')+(ids.filter(known).map(id=>tags(id,relation(s,id)+(present(s,id)?' · Here':''))).join('')||
      empty('Meet someone here, or make a friend for the cast.'))+
    (unknown.length?heading('Nearby')+unknown.map(id=>tags(id,'Say hello to introduce yourself')).join(''):'')+
    hint('The town has '+s.population.count.toLocaleString('en-US')+' residents. You decide who joins the cast.'),
    !s.trial&&d.cast.length<rosterLimit?confirm('add','Create a character','plus'):'');
 }
 function profile(id){
   const self=!id,c=self?d.player:card(s,id),p=self?null:s.people[id],met=self||p.known;
   const names=self?c.name:displayName(s,id);
   const where=self?null:position(s,id);
   const here=self||present(s,id);
   const details=met?[c.age,c.gender,c.species].join(' · '):'You haven’t met yet.';
   const title=self?'Your character':names;
   const links=self?[]:Object.values(s.links).filter(l=>l.a===id||l.b===id)
     .map(l=>[l.a===id?l.b:l.a,l.score]).filter(([k])=>known(k));
   const status=self?'':where.room==='away'?where.action:where.action+' · '+at(where.room);
   const heart=self?'':affection(s,id);
   const history=self?s.journal:p.milestones;
   const facts=met?heading(self?'About you':relation(s,id),[self?null:ties[c.role],moods[c.mood][0],clubs[c.club][0]].filter(Boolean).join(' · '))+
     hint(moods[c.mood][1])+(d.set==='school'?hint('Class '+c.section+' · Lunch in the '+at(c.lunch||'cafe').toLowerCase()):'')+
     (adventure(s)?hint(paths[c.path]+(self?' · Level '+level(s)+' · '+s.xp+' XP':'')):'')+
     (heart?'<p class="interest">'+icon('heart',16)+esc(heart)+'</p>':'')+hint(status):'';
   show(title,'<div class="identity">'+face(c.face,'hero')+'<div><h2>'+esc(names)+'</h2>'+hint(details)+'</div></div>'+facts+
     (!self&&met&&p.contact?row('text:'+id,'Text '+shortName(s,id),'Your private conversation','message'):'')+
     (!self&&met&&here&&!s.trial?row('meeting:'+id+':here','Make plans','Choose a time and place','clock')+
       row('together:'+id,'Walk together','Visit another place together','map'):'')+
     (links.length&&met?heading('People you both know')+links.map(([k,v])=>tags(k,v>9?'Close friends':v>4?'Friends':'Acquaintances')).join(''):'')+
     (met&&history?.length?heading('Memories')+history.slice(-8).reverse().map(m=>'<p class="memory">'+
       hint(m.time==null?'Before the story':dayTime(m.time))+esc(m.recall)+'</p>').join(''):'')+
     (met&&!here&&where.room!=='away'?go(where.room):''),
     !self&&here&&!s.trial?confirm('speak:'+id,met?'Talk to '+shortName(s,id):'Introduce yourself','chat'):'','cast');
 }
 function choices(kind,id){
   if(kind==='think'){
     show('Private thoughts',heading('What’s on your mind?','Only you can read this.')+
       cards(thoughtChoices,(k,t)=>row('think:'+k,t,'','think')));return;
   }
   if(kind==='do'&&!id){
     const available=nearby(s).filter(known);
     const activity=hereNow(s);
     return show('What do you do?',
       (activity.room===s.place&&s.motif!==dayOf(s.time)?row('today',activity.move,'Today’s idea','sun'):'')+
       row('journal','Follow an event','Choose your next move','journal')+
       (adventure(s)?row('rpg','Adventure',trialInfo(s).name,'dice'):'')+
       row('time','Wait or rest','Let time pass','clock')+row('travel','Explore','Go somewhere else','map')+
       (available.length?heading('With someone')+available.map(k=>row('do:'+k,shortName(s,k),'Offer help, wave or walk together','',face(card(s,k).face))).join(''):''));
   }
   const people=nearby(s);
   if(!id&&people.length===1)id=people[0];
   if(!id){
     return show('Who do you talk to?',people.length?people.map(k=>row('speak:'+k,displayName(s,k),relation(s,k),'',face(card(s,k).face))).join(''):
       empty('You’re on your own here.')+row('cast','People','See where your friends are','group')+
       row('travel','Explore','Look around somewhere else','map')+(phoneWorld(d)?row('inbox','Send a text','Open your phone','mobile'):''));
   }
   peer=id;
   if(!canTalk(id))return profile(id);
   const name=displayName(s,id),sms=channel==='text',opts=talkOptions(s,id,channel);
   const topics=cards(opts,(key,[line,mode])=>mode===kind?row('line:'+key,line,'',kind==='do'?'do':sms?'message':'chat'):'');
   const relationship=known(id)&&!sms&&(Object.keys(romanceActions(s,id)).length||u.extra?.available(s,id));
   show((kind==='do'?'With ':sms?'Text ':'Talk to ')+name,
     (known(id)?row('meeting:'+id+':'+channel,'Make plans','Agree on a time and place','clock'):'')+
     (kind==='do'?row('together:'+id,'Walk together','Pick a destination','map'):'')+
     (relationship?row('relationship','Feelings',affection(s,id),'heart'):'')+
     hint(sms?'Tap a line to send it.':kind==='do'?'Pick an action.':'Choose what to say.')+topics,'',sms?'text:'+id:'play');
 }
 function feelings(){
   const name=shortName(s,peer);
   const extra=u.extra?.available(s,peer);
   show('Feelings',heading(name,relation(s,peer)+' · '+affection(s,peer))+
     cards(romanceActions(s,peer),(k,title)=>row('ask:'+k,title,couple[k],'heart'))+
     (extra?row('ask:quiet','Talk in private','Discuss trust and boundaries','lock'):'')+
     hint('Nothing changes until you choose. It’s okay if either person wants more time.'),'','speak:'+peer);
 }
 function confirmFeelings(key){
   const label=key==='quiet'?'Ask to talk in private':romanceActions(s,peer)[key];
   show(label,heading(shortName(s,peer),couple[key]||'Check in about trust and boundaries. Both of you can choose to wait.'),
      btn('relationship','Go back','back','light')+confirm('bond:'+key,'Ask now','heart'),'relationship');
 }
 function inbox(){
   show('Your phone',heading('Messages','Only people you’ve exchanged numbers with can text you.')+
     (contacts(s).map(id=>{
       const message=s.log.findLast(r=>r.type==='text'&&r.peer===id);
       return row('text:'+id,displayName(s,id),message?.text||'Start a conversation','',face(card(s,id).face));
     }).join('')||empty('Ask someone in person to exchange numbers first.')),
     choose('cast','Find a friend','group'));
 }
 function textThread(id){
   peer=id;channel='text';
   const rows=s.log.filter(r=>r.type==='text'&&r.peer===id);
   show(displayName(s,id),heading('Messages')+hint('Only you and '+shortName(s,id)+' can see these texts.')+
      (rows.length?logs(s,rows.slice(-60)):empty('Send the first text.')),
      s.trial?'':confirm('compose','Write a text','message'),'inbox');
   const body=u.find('.scroll');body.scrollTop=body.scrollHeight;
 }
 function plan(id,via){
   peer=id;channel=via;
   show('Where to meet?',heading('Plans with '+shortName(s,id),'Pick a place, then choose a time.')+
     cards(locations,(i,r)=>row('when:'+r,at(r),s.place===r?'You’re here':'','pin')),
     '',via==='text'?'text:'+id:'person:'+id);
 }
 function when(room){
   meeting=room;
   const used=new Set();
   const times=cards({soon:'In 20 minutes',lunch:'Lunch',club:'After practice',tomorrow:'Tomorrow at lunch'},(k,v)=>{
      const t=whenFor(s,k);
      if(used.has(t)||t%1440<450||t%1440>1270)return '';
      used.add(t);
      return row('confirmPlan:'+k,v,dayTime(t),'clock');
   });
   show('When to meet?',heading(at(room),'With '+shortName(s,peer))+times,'','meeting:'+peer+':'+channel);
 }
 function calendar(){
   const upcoming=plans(s);
   const when=cards([480,510,540,610,625,720,780,875,900,1020],(_,m)=>{
     const day=Math.floor(s.time/1440);
     const next=day%7===6?1:day%7===5?2:s.time%1440>=1050?(day%7===4?3:1):0;
     const t=(day+next)*1440+m;
     const [room,what]=period(d.player,t);
     return row('place:'+room,clockAt(t)+' · '+at(room),what,'clock','',t<=s.time&&period(d.player,s.time)?.[1]===what&&next===0);
   });
   show('Your plans',heading('Meetings')+(upcoming.map(a=>row('planDetail:'+a.id+':'+a.time,shortName(s,a.id)+' · '+at(a.room),
        dayTime(a.time)+' · '+planStatus(a,s.time),'clock')).join('')||empty('Pick a friend and make plans in person or by text.'))+
     (d.set==='school'?heading('School day','Monday to Friday')+when:''),'','journal');
 }
 function detail(id,time){
   const a=plans(s).find(item=>item.time===+time&&item.id===id);
   if(!a)return calendar();
   const remaining=a.time-s.time;
   show('Your meeting',heading(shortName(s,id)+' · '+at(a.room),dayTime(a.time)+' · '+planStatus(a,s.time))+
     go(a.room)+(s.place===a.room&&remaining>0&&remaining<=1440?choose('wait:'+remaining,'Wait here until '+clockAt(a.time),'clock'):'')+
     (a.status==='confirmed'?btn('cancel:'+id+':'+time,'Cancel meeting','close','danger'):''),'','calendar');
 }
 function time(){
   const waits=[5,15,30,60,120,240].map(m=>row('wait:'+m,m>=60?m/60+(m>60?' hours':' hour'):m+' minutes',dayTime(s.time+m),'clock')).join('');
   show('Pass time',heading(dayTime(s.time),'Plans, classes and other people’s days continue while you wait.')+
     row('rest','Take a break','45 minutes · Full recovery','cup')+
     (s.place==='home'&&s.time%1440>=450?row('sleep','Sleep until morning','Wake at 7:30 AM','moon'):'')+waits+
     (s.place!=='home'?go('home'):''));
 }
 function mapView(){
   const campus=d.set==='school';
   const blocks={main:[3,5],lecture:[2,2],classB:[4,2],corridor:[3,2],library:[1,2],lab:[1,1],
     studio:[2,1],music:[4,1],club:[5,1],gym:[5,3],office:[5,2],cafe:[2,4],courtyard:[3,4],roof:[4,4],home:[1,5]};
   const pins=locations.map(key=>{
     const [x,y]=blocks[key],kind=({home:'home',gym:'gym',cafe:'tavern',courtyard:'park',main:'docks',lecture:'work'})[key]||'landmark';
     return {key,x,y,name:at(key),kind};
   });
   const theme=campus?'campus':d.preset==='modern'?'city':phoneWorld(d)?'dusk':'realm';
   const preview=p=>{
     const here=p.key===s.place,cost=travelMinutes(s,p.key);
     return '<div class="mapIntro"><img alt="" src="'+storyScenery(s,p.key)+'"><div><b>'+esc(p.name)+'</b>'+
        hint(here?'You’re here':cost+' min walk · '+dayTime(s.time+cost))+'</div></div>'+
        (here?choose('play','Back to the scene','back'):confirm('place:'+p.key,'See destination','map'));
   };
   show(campus?'Campus map':'Local map',atlasSlot,'',partner?'together:'+partner:'travel');
   mountAtlas(u.find('.atlas'),{pages:[{name:sets[d.set][0],pins,theme,seed:d.seed}],here:s.place,preview});
 }
 function travel(id){
   partner=id||'';
   show('Travel',heading(partner?'Walk with '+shortName(s,partner):at(s.place),
      partner?'Choose a place to visit together.':'Pick a destination to see who’s there.')+
     choose('map',d.set==='school'?'Campus map':'Local map','map')+
      '<div class="grid">'+locations.map(room=>{
        const here=room===s.place;
        return tile('place:'+room,'<img alt="" loading="lazy" src="'+storyScenery(s,room)+'"><strong>'+esc(at(room))+
          '</strong>'+hint(here?'Here':travelMinutes(s,room)+' min walk'),'option',here);
      }).join('')+'</div>');
 }
 function place(room){
   const people=Object.keys(s.people).filter(k=>known(k)&&position(s,k).room===room);
   const here=room===s.place;
   show(at(room),'<img class="wide" src="'+storyScenery(s,room)+'" alt="">'+
     heading(here?'You’re here':travelMinutes(s,room)+' min walk',partner?'With '+shortName(s,partner):'')+
     (people.length?heading('Friends here')+people.map(id=>tags(id,position(s,id).action)).join(''):hint('No familiar faces here right now.'))+
     s.threads.filter(t=>currentBeat(t).room===room).map(t=>row('read:'+t.id,currentBeat(t).title,'Event','journal')).join(''),
     here?confirm('play','Return to the scene'):confirm('walk:'+room,'Go to '+at(room),'map'),partner?'together:'+partner:'travel');
 }
 function journal(){
   const today=hereNow(s),ideas=s.motif!==dayOf(s.time);
   show('Journal',row('calendar','Plans & schedule',plans(s).length+(plans(s).length===1?' meeting ahead':' meetings ahead'),'clock')+
    row('edit','Genres & tropes',summary(d),'spark')+
    (adventure(s)?row('rpg','Adventure','Level '+level(s)+' · '+s.xp+' XP · '+s.wins+' wins','dice'):'')+
    (ideas?heading('Today · '+themes[today.genre])+row('idea',today.move,at(today.room),'sun'):'')+
    heading('Ongoing events · '+s.threads.length+' / 3')+
    s.threads.map(t=>{
      const b=currentBeat(t);
      return row('read:'+t.id,b.title,at(b.room)+' · '+b.line,'journal');
    }).join('')+(s.threads.length?'':empty('Your world keeps going with or without events.'))+
    (Object.keys(s.finished).length?heading('Completed')+cards(s.finished,(id,n)=>hint(tales[id].name+(n>1?' × '+n:''))):''),
    s.threads.length<3?confirm('find','Find an event','search'):'');
 }
 function findEvent(){
   show('Find an event',hint('Suggestions for your world come first. Preview before adding one.')+
     suggestedTales(d).filter(t=>!s.threads.some(q=>q.id===t.id)).map(t=>
       row('read:'+t.id,t.name,themes[t.group]+' · '+at(t.scenes[0].room),'journal')).join(''),'','journal');
 }
 function readEvent(id){
   const t=s.threads.find(t=>t.id===id);
   const b=t?currentBeat(t):tales[id].scenes[0];
   const choices=b.choices.map((c,i)=>row('beat:'+id+':'+i,c.move,'','do')).join('');
   show(tales[id].name,'<img class="wide" alt="" src="'+storyScenery(s,b.room)+'">'+
      heading(at(b.room),t?'Part '+(t.stage+1)+' of 3':themes[tales[id].group])+
      (b.previous?hint('Earlier · '+b.previous):'')+'<p class="narration">'+esc(b.line)+'</p>'+
      (t?(b.room===s.place?choices:go(b.room))+btn('drop:'+id,'Leave this event','close','link'):''),
      t?'':confirm('begin:'+id,'Add to journal','plus'),t?'journal':'find');
 }
 function rpg(){
   const info=trialInfo(s);
   show('Adventure',heading(info.name,at(info.room))+'<p class="narration">'+esc(info.hook)+'</p>'+
     (s.place!==info.room?go(info.room):row('challenge',s.trial?'Continue challenge':'Take the challenge','Choose your approach for each roll.','dice'))+
     heading('Training','Gain 5 XP in 30 minutes. Training costs 2 HP.')+
     row('train','Practice on your own',paths[d.player.path],'do')+
     nearby(s).filter(known).map(id=>row('train:'+id,'Train with '+shortName(s,id),paths[card(s,id).path],'',face(card(s,id).face))).join('')+
     row('time','Rest','Regain your HP and mana','cup'),'','journal');
 }
 function trial(){
   const info=trialInfo(s),t=s.trial;
   if(!t)return playResult();
   const last=[...s.log].reverse().find(x=>x.type==='roll');
   show(info.name,heading('Round '+(t.round+1)+' of 6',t.progress+'/4 progress · '+s.hp+' HP'+(s.maxMp?' · '+s.mp.toLocaleString('en-US')+' MP':''))+
      (t.round&&last?logs(s,[last]):'<p>'+esc(info.hook)+'</p>')+
      hint('Roll a d20 plus your bonus. Meet the target to make progress. A critical success gives you two points.')+
      tactics(s).map(a=>row('roll:'+a.path,a.move,'+'+a.bonus+' vs '+a.dc+(a.cost?' · '+a.cost+' MP':'')+
         (a.ally?' · '+shortName(s,a.ally)+' helps':''),'dice')).join('')+
      btn('retreat','Step away','back','link'));
 }
 function playResult(){
   scene();
   const last=[...u.find('.timeline').querySelectorAll('.roll strong')].at(-1);
   if(last&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     last.animate([{transform:'scale(.6) rotate(-180deg)'},{transform:'scale(1.2) rotate(15deg)'},{transform:'scale(1) rotate(0)'}],
        {duration:450,easing:'ease-out'});
   }
 }
 function scenery(){
   const album=scenerySets[collection];
   show('Scenery',heading(at(s.place),album.name)+'<div class="strip">'+
    cards(scenerySets,(key,info)=>tile('collection:'+key,esc(info.name),'chip',collection===key))+'</div>'+
    '<div class="grid">'+cards(album.items,(id,name)=>tile('picture:'+id,'<img alt="" loading="lazy" src="'+sceneryFile(id)+'"><strong>'+
      esc(name)+'</strong>','option',s.pictures?.[s.place]===id))+'</div>',choose('picture','Restore original','refresh'),'menu');
   u.find('.strip [aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'center'});
 }
 async function action([a,k,n]){
   s=u.current;d=s.setup;
   if(s.trial&&!['play','menu','older','rewind','undo','delete','challenge','roll','retreat'].includes(a))return trial();
   if(!['place','together','walk','map'].includes(a))partner='';
   switch(a){
     case 'play':return scene();
     case 'older':limit+=32;return scene(true);
     case 'menu':return menu();
     case 'cast':return cast();
     case 'add':return u.edit('add');
     case 'myCard':return profile();
     case 'person':return profile(k);
     case 'edit':return u.edit('mix');
     case 'choose':channel='here';return choices(k);
     case 'think':return u.turn({kind:'think',topic:k});
     case 'speak':case 'do':channel='here';return choices(a==='do'?'do':'say',k);
     case 'line':
       return u.turn({kind:'talk',topic:k,channel,id:peer},channel==='text'?()=>{s=u.current;textThread(peer);}:u.play);
     case 'inbox':return inbox();
     case 'text':return textThread(k);
     case 'compose':channel='text';return choices('say',peer);
     case 'relationship':return feelings();
     case 'ask':return confirmFeelings(k);
     case 'bond':return u.turn(k==='quiet'?{kind:'quiet',id:peer,agree:true}:{kind:'bond',topic:k,id:peer});
     case 'meeting':return plan(k,n);
     case 'when':return when(k);
     case 'confirmPlan':return u.turn({kind:'plan',id:peer,room:meeting,when:k,channel});
     case 'calendar':return calendar();
     case 'planDetail':return detail(k,n);
     case 'cancel':return u.turn({kind:'cancel',id:k,time:+n});
     case 'time':return time();
     case 'wait':return u.turn({kind:'wait',minutes:+k});
     case 'sleep':case 'rest':return u.turn({kind:'rest',overnight:a==='sleep'});
     case 'map':return mapView();
     case 'travel':return travel();
     case 'together':return travel(k);
     case 'place':return place(k);
     case 'walk':return u.turn({kind:'walk',room:k,id:partner});
     case 'journal':return journal();
     case 'find':return findEvent();
     case 'read':return readEvent(k);
     case 'begin':case 'pause':return u.turn({kind:a,id:k});
     case 'beat':return u.turn({kind:'beat',id:k,choice:+n});
     case 'drop':return show('Leave event?',heading(tales[k].name,'Your character keeps the memories. You can start this event again later.'),
          btn('pause:'+k,'Leave event','close','danger'),'read:'+k);
     case 'idea':{
       const b=hereNow(s);
       return show('Today',heading(b.move,at(b.room))+'<p>'+esc(b.line)+'</p>'+go(b.room),
         b.room===s.place?confirm('today',b.move,'do'):'','journal');
     }
     case 'today':return u.turn({kind:'today'});
     case 'rpg':return rpg();
     case 'train':return u.turn({kind:'train',id:k});
     case 'challenge':
       if(s.trial)return trial();
       return u.turn({kind:'challenge'},()=>{s=u.current;trial();});
     case 'roll':return u.turn({kind:'roll',path:k},playResult);
     case 'retreat':return u.turn({kind:'retreat'});
     case 'scenery':return scenery();
     case 'collection':collection=k;return scenery();
     case 'picture':return u.turn({kind:'picture',room:s.place,picture:k});
     case 'rewind':return show('Rewind one turn?',heading('Go back one choice?','The last action and its effects will be removed. All earlier choices stay in place.'),
         confirm('undo','Rewind','refresh'),'menu');
     case 'undo':return u.undo();
     case 'delete':return show('Delete this world?',heading(storyTitle(d),'This permanently removes the story, its cast, memories and earlier turns on this device.'),
         btn('menu','Keep it','back','light')+btn('deleteNow','Delete world','trash','danger'),'menu');
   }
 }
 return {action,reset,scene};
}
