import {snapshot} from './snapshot.js';
import {clockAt,dayOf} from './agenda.js';
import {checkPopulation} from './population.js';
import {interpret} from './expression.js';
import {locations,changeBackdrop} from './anime-places.js';
import {sceneryId} from './scenery.js';
import {tones,mixFor,tropes,validMix} from './anime-genres.js';
import {themes,tales,playable,startThread,currentBeat,decideBeat,validThread} from './anime-stories.js';
import {checkSetup,starts,position,venue,storyTitle,styles,phoneWorld,canDate,hasMagic,between} from './anime-cast.js';
import {startTown,addFriend,townConfig,present,card,entry,remember,response,reaction,nearby,shortName,displayName,
        bookPlan,cancelPlan,romance,advanceLife,share,overhear,plans} from './anime-life.js';
import {adventure,train,beginTrial,finishTrial,rollTrial,trialAt} from './anime-adventure.js';

export const social={
 hello:['Hello! Got a minute?','say'],today:['How’s your day going?','say'],interest:['What are you working on lately?','say'],
 listen:['I’m listening. What’s on your mind?','say'],friends:['Who have you been spending time with?','say'],
 recall:['Do you remember how we first met?','say'],cheer:['I’m rooting for you.','say'],joke:['Tell a lighthearted joke','do'],
 thanks:['Thanks for looking out for me.','say'],wave:['Wave from across the room','do'],smile:['Offer a reassuring smile','do'],
 help:['Offer to lend a hand','do'],whisper:['*I lean closer and whisper* I’m on your side.','say'],
 shout:['*I call out* Good luck today!','say'],number:['Want to trade contact details?','say'],
 goodbye:['See you later!','say']
};
export const thoughtChoices={
 pause:'I need a minute to take all this in.',future:'Where do I want to be a year from now?',
 notice:'What have I been missing?',feeling:'Why am I so nervous all of a sudden?',resolve:'This time, I’ll try something different.'
};
export const hereNow=s=>mixFor(s.setup,dayOf(s.time)-1);
export const meetable=(s,id,channel='here')=>!!card(s,id)&&(channel==='text'?phoneWorld(s.setup)&&s.people[id].contact:
  channel==='here'&&present(s,id));
export function talkOptions(s,id,channel='here'){
 if(!meetable(s,id,channel))return {};
 const p=s.people[id];
 if(!p.known)return {intro:['Hi. I’m '+s.setup.player.name+'. What’s your name?','say']};
 return Object.fromEntries(Object.entries(social).filter(([key,[,mode]])=>{
   if(channel==='text'&&(mode!=='say'||['whisper','shout','number'].includes(key)))return false;
   return key!=='number'||phoneWorld(s.setup)&&!p.contact;
 }));
}
function speak(s,id,topic,channel){
 const opts=talkOptions(s,id,channel);
 if(!Object.hasOwn(opts,topic))throw Error('Choose an available conversation here.');
 const [line,mode]=opts[topic],p=s.people[id],sms=channel==='text';
 const utterance=interpret(line,mode);
 entry(s,line,'me',sms?'text':mode,{peer:id});
 if(!sms&&mode==='say'&&topic!=='whisper')overhear(s,id,utterance.spoken.join(' '),topic==='shout');
 if(topic==='number'){
   p.contact=true;remember(s,id,'exchanging numbers','bond');
   reaction(s,id,'Sure. Send me something so I know it’s you.');
   entry(s,shortName(s,id)+' is now in your contacts.','world','note');
 }else{
   if(topic==='intro'){
     p.known=true;p.met=s.time;
     remember(s,id,'our first meeting at '+venue(s.setup,s.place),'history');
   }
   share(s,id,topic);
   if(['interest','listen','cheer','thanks','joke','help','whisper','smile'].includes(topic)){
     const memory={interest:'talking about my latest project',listen:'the way you stopped to listen',cheer:'the day you cheered me on',thanks:'your thank-you',
       joke:'the joke we shared',help:'the time you offered to help',whisper:'your quiet words of support',smile:'the way you smiled at me'};
     remember(s,id,memory[topic],'chat');
   }
   const type={wave:'hello',smile:'cheer',help:'thanks',whisper:'listen',shout:'cheer'};
   response(s,id,type[topic]||topic,channel);
   if(sms&&present(s,id))entry(s,shortName(s,id)+' glances up from the screen and smiles at you.');
   if(topic==='goodbye'&&!sms)delete p.visit;
 }
 advanceLife(s,sms?2:4);
}
export function startGame(d,id='story-'+d.seed){
 checkSetup(d);
 const setup=structuredClone(d),time=starts[d.start];
 const threads=d.stories.map(startThread);
 const first=d.start==='chapter'&&threads.length?currentBeat(threads[0]).room:
   d.start==='evening'?'home':d.start==='break'?d.player.lunch||'cafe':d.start==='club'?'main':
   d.set==='school'?(d.player.section==='B'?'classB':'lecture'):'lecture';
 const maxMp=!hasMagic(d)?0:d.player.species==='Dragon in human form'?50000:d.player.path==='weaver'?250:100;
 const s={schema:1,id,revision:0,time,place:first,setup,config:townConfig(d),scene:{newRomance:false},people:{},links:{},
   threads,finished:{},log:[],hp:20,maxHp:20,mp:maxMp,maxMp,xp:0,wins:0};
 startTown(s);
 const today=hereNow(s);
 entry(s,storyTitle(setup)+' · '+venue(setup,first),'world','location');
 entry(s,tones[setup.tone][1]+(today.trope?' '+tropes[today.trope][1]:''));
 if(d.start==='chapter'&&threads.length)entry(s,currentBeat(threads[0]).line);
 else if(d.start==='first'&&d.set==='school')entry(s,'A chair scrapes against the floor. The bell sounds, and a folded note lands on your desk.');
 else entry(s,'At '+venue(setup,today.room)+', there’s a chance to '+today.move.toLowerCase()+'.','world','hint');
 const known=nearby(s).find(id=>s.people[id].known);
 if(known)response(s,known,'hello');
 return s;
}
const available=(s,id)=>playable(id,s.setup.preset)&&!s.threads.some(t=>t.id===id)&&
  !(s.setup.arc==='off'&&tales[id].group==='romcom');
export function newThread(s,id){
 if(!available(s,id)||s.threads.length>=3)throw Error('Choose a different event or leave a free slot first.');
 const t=startThread(id);s.threads.push(t);
 const b=currentBeat(t);
 entry(s,b.title+' · '+venue(s.setup,b.room),'world','event');
}
function beat(s,id,choice){
 const t=s.threads.find(t=>t.id===id);
 if(!t||currentBeat(t).room!==s.place)throw Error('Go to the current objective first.');
 const b=currentBeat(t),pick=decideBeat(t,choice);
 entry(s,pick.move,'me','do');
 entry(s,pick.result);
 const next=currentBeat(t);
 const witnesses=nearby(s).filter(key=>s.people[key].known);
 for(const key of witnesses){
   remember(s,key,'our choice in “'+b.title+'” · '+pick.move,next?'event':'chapter');
   share(s,key,'story');
 }
 if(!next){
   s.threads=s.threads.filter(q=>q!==t);s.finished[id]=(s.finished[id]||0)+1;
   if(adventure(s))s.xp+=10;
   entry(s,b.title+' is complete.'+(adventure(s)?' +10 XP.':'')+' You can keep exploring.','world','gain');
 }
 if(witnesses.length){
   const who=witnesses[(t.stage-1)%witnesses.length];
   response(s,who,'story','here',next?'Should we meet at '+venue(s.setup,next.room)+' next?':'Let’s remember this.');
 }
 advanceLife(s,12);
}
export function travelMinutes(s,to){
 if(!locations.includes(to))throw Error('Choose a real destination.');
 return s.place===to?0:to==='home'||s.place==='home'?18:s.setup.set==='school'?3:s.setup.set==='road'?12:6;
}
function walk(s,to,id){
 const n=travelMinutes(s,to);
 if(!n)throw Error('You’re already here.');
 if(id){
   if(!present(s,id)||!s.people[id].known)throw Error('Choose a friend here to walk with.');
   if(plans(s).some(p=>p.id===id&&p.room!==to&&p.time<s.time+n+45&&p.status==='confirmed'))throw Error('They have plans soon. Try walking to the meeting place.');
   entry(s,'Walk with me to '+venue(s.setup,to)+'?','me','say');
   response(s,id,'yes');remember(s,id,'walking together to '+venue(s.setup,to));
 }
 advanceLife(s,n,to,id);
 for(const t of s.threads){
   const b=currentBeat(t);
   if(b.room===s.place)entry(s,b.line,'world','event');
 }
}
const checkHere=(s,id)=>{
 if(!present(s,id)||!s.people[id].known)throw Error('Choose someone you know at this location.');
};
export function nextTurn(before,a,random=Math.random,extra){
 if(!a||!before)throw Error('Choose a current action.');
 const s=snapshot(before),id=a.id,channel=a.channel||'here';
 if(s.trial&&!['roll','retreat'].includes(a.kind))throw Error('Finish the challenge or step away first.');
 switch(a.kind){
   case 'talk':speak(s,id,a.topic,channel);break;
   case 'think':
     if(!Object.hasOwn(thoughtChoices,a.topic))throw Error('Choose a private thought.');
     entry(s,thoughtChoices[a.topic],'me','think');advanceLife(s,2);break;
   case 'bond':
     checkHere(s,id);romance(s,id,a.topic);break;
   case 'plan':
     if(!meetable(s,id,channel)||!s.people[id].known)throw Error('Reach someone here or text an existing contact.');
     bookPlan(s,id,a.room,a.when,channel);break;
   case 'cancel':cancelPlan(s,id,a.time);break;
   case 'walk':walk(s,a.room,id);break;
   case 'wait':
     if(!between(a.minutes,1,1440))throw Error('Choose a time within one day.');
     advanceLife(s,a.minutes);
     entry(s,'Time passes. It’s '+clockAt(s.time)+' at '+venue(s.setup,s.place)+'.','world','time');break;
   case 'rest':{
     const long=a.overnight===true;
     const until=1440+450-s.time%1440;
     if(long&&s.place!=='home')throw Error('Go home before sleeping.');
     if(long&&until>1440)throw Error('Morning is already here.');
     advanceLife(s,long?until:45);
     s.hp=s.maxHp;s.mp=s.maxMp;entry(s,long?'A new morning begins.':'You take a break and feel refreshed.','world','time');break;
   }
   case 'today':{
     const today=hereNow(s);
     if(s.motif===dayOf(s.time)||today.room!==s.place)throw Error('Check today’s destination.');
     s.motif=dayOf(s.time);
     entry(s,today.move,'me','do');entry(s,today.line);
     for(const key of nearby(s))if(s.people[key].known)remember(s,key,'the day we decided to '+today.move.toLowerCase());
     advanceLife(s,15);break;
   }
   case 'begin':newThread(s,id);break;
   case 'pause':
     if(!s.threads.some(t=>t.id===id))throw Error('That event has already passed.');
     s.threads=s.threads.filter(t=>t.id!==id);
     entry(s,'You step away from '+tales[id].name+'. You can start it again later.');break;
   case 'beat':beat(s,id,a.choice);break;
   case 'train':
     if(!adventure(s))throw Error('Enable RPG play to train.');
     if(id)checkHere(s,id);
     train(s,id);
     if(id){share(s,id,'practice');response(s,id,'support');}
     advanceLife(s,30);break;
   case 'challenge':beginTrial(s);break;
   case 'roll':rollTrial(s,a.path,random);advanceLife(s,5);break;
   case 'retreat':finishTrial(s,true);break;
   case 'picture':changeBackdrop(s,a.room,a.picture);break;
   case 'add':{
     s.setup.cast.push(structuredClone(a.card));checkSetup(s.setup);
     const key=addFriend(s,s.setup.cast.length-1);
     entry(s,displayName(s,key)+' joins the cast.','world','note');break;
   }
   case 'mix':{
     if(!validMix(a)||!Object.hasOwn(styles,a.style))throw Error('Choose a play style.');
     s.setup.genres=[...a.genres];s.setup.tone=a.tone;s.setup.tropes=[...a.tropes];s.setup.style=a.style;
     entry(s,[tones[a.tone][0],...a.genres.map(x=>themes[x])].join(' · '),'world','note');break;
   }
   default:
     if(!extra||extra(s,a)!==true)throw Error('Choose an available action.');
 }
 s.revision++;
 return s;
}
// The story player reads only its own versioned records. An ordinary
// Emberfall save or card cannot become a character, story or reply here.
export function checkGame(s){
 const ok=condition=>{if(!condition)throw Error('This story can’t be opened. Your other stories are safe.');};
 ok(s&&s.schema===1&&typeof s.id==='string'&&/^story-[a-z0-9-]{1,60}$/.test(s.id));
 checkSetup(s.setup);
 ok(between(s.time,0,Number.MAX_SAFE_INTEGER)&&between(s.revision,0,Number.MAX_SAFE_INTEGER)&&locations.includes(s.place));
 ok(between(s.hp,0,20)&&s.maxHp===20&&between(s.mp,0,s.maxMp)&&[0,100,250,50000].includes(s.maxMp)&&between(s.xp,0,Number.MAX_SAFE_INTEGER)&&between(s.wins,0,Number.MAX_SAFE_INTEGER));
 ok(Array.isArray(s.threads)&&s.threads.length<=3&&new Set(s.threads.map(t=>t.id)).size===s.threads.length&&
     s.threads.every(t=>validThread(t)&&t.stage<3&&playable(t.id,s.setup.preset)&&(s.setup.arc!=='off'||tales[t.id].group!=='romcom')));
 ok(s.finished&&Object.keys(s.finished).every(k=>playable(k,s.setup.preset)));
 ok(Object.keys(s.people).length===s.setup.cast.length);
 let partnerCount=0;
 for(const [id,p] of Object.entries(s.people)){
   ok(id==='cast'+p.index&&between(p.index,0,s.setup.cast.length-1)&&Array.isArray(p.memories)&&p.memories.length<=60&&
      Array.isArray(p.milestones)&&p.milestones.length<=24&&Array.isArray(p.arrangements)&&p.arrangements.length<=40&&
      (!p.contact||phoneWorld(s.setup)&&p.known)&&(!(p.confessed||p.partner)||canDate(s,id)));
   ok((p.known||!p.partner&&!p.confessed)&&between(p.trust,0,30)&&between(p.interest,0,14));
   if(p.partner){ok(!p.confessed&&between(p.together,0,s.time));partnerCount++;}
   ok(p.arrangements.every(a=>locations.includes(a.room)&&Number.isSafeInteger(a.time)&&a.until===a.time+50&&
      ['confirmed','kept','cancelled','missed'].includes(a.status)));
 }
 ok(partnerCount<=1);
 if(s.trial)ok(adventure(s)&&s.place===trialAt(s)&&between(s.trial.round,0,5)&&between(s.trial.progress,0,3));
 ok(!s.trial||Array.isArray(s.trial.helpers)&&s.trial.helpers.every(id=>s.people[id]?.known));
 ok(s.links&&Object.values(s.links).every(l=>s.people[l.a]&&s.people[l.b]&&locations.includes(l.room)));
 ok(Array.isArray(s.log)&&s.log.length<=320&&s.log.every(x=>typeof x.text==='string'&&x.text.length<=1000&&
    (x.who==='world'||x.who==='me'||Object.hasOwn(s.people,x.who))));
 ok(s.pictures==null||Object.entries(s.pictures).every(([r,id])=>locations.includes(r)&&sceneryId(id)));
 ok(s.population&&s.population.now===s.time&&s.scene?.newRomance===false);
 checkPopulation(s,ok);
 return s;
}
