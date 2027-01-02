import {arr,btn,ib,esc,hint,heading,confirm,pick,textBox,options,tile,row,face,backdrop,
 personRow,summary,step,grid,cards,chips,nextStep} from './stories-card.js';
import {adventureArt,draftWorld,generateFriend,setWorld,stockParty,checkSetup,suggestedName,validCard,portraitGender,storyTitle,
  arts,genders,teenAges,origins,races,paths,termTypes,styles,ties,moods,rosterLimit,hasMagic,venue} from './anime-cast.js';
import {clubs} from './school.js';
import {sets,settings,themes,tales,relationshipArcs} from './anime-stories.js';
import {tropes,tones,suggestedTales} from './anime-genres.js';
import {draftSave} from './anime-store.js';

const toggled=(list,key)=>list.includes(key)?list.filter(v=>v!==key):list.concat(key);
const tabs={genres:'Genres',tropes:'Tropes',tone:'Feel'};
const kindOf=k=>k==='genres'?themes:k==='tropes'?tropes:tones;
const matches=(candidate,term)=>candidate.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').includes(
   term.toLowerCase().trim().normalize('NFD').replace(/\p{M}/gu,''));
const settingPicture={modern:1,arcane:0,fantasy:3,isekai:8,future:7};
const pages=['world','setting','mix','player','cast','start'];
export function creator(u){
 let d,view,tab='genres',query='',at,person,stamp,active=false,writing=Promise.resolve(),editing='';
 const player=()=>view==='player',character=()=>player()?d.player:person;
 const ongoing=()=>!!editing;
 const ageLabel=()=>u.extra?'Ages 13–17 · Offline dialogue choices':'Ages 13–17 · Saved on this device';
 const back=()=>view==='person'?'cast':view==='player'?'mix':view==='setting'?'world':view==='cast'?'player':view==='start'?'cast':
    view==='event'?'start':view==='mix'?'setting':'leave';
 const headingBar=()=>view==='player'?'Your character':view==='person'?'Cast member':view==='cast'?'Your cast':
    view==='mix'?'Genres & tropes':view==='start'?'Opening scene':view==='event'?'Choose an event':'New world';
 function persist(){
   clearTimeout(stamp);
   if(!active||ongoing())return writing;
   const value=structuredClone({d,view,tab,at,person});
   writing=writing.catch(()=>{}).then(()=>draftSave(value));
   return writing;
 }
 function schedule(){
   clearTimeout(stamp);
   if(!active||ongoing())return;
   stamp=setTimeout(()=>persist().catch(u.error),320);
 }
 function resume(saved){
   editing='';active=true;d=saved?.d||draftWorld();view=saved?.view||'world';at=saved?.at;person=saved?.person;
   tab=saved?.tab||'genres';query='';draw();
 }
 function edit(s,key){
   active=true;d=structuredClone(s.setup);editing=key;query='';tab='genres';
   if(key==='add'){at=d.cast.length;person=generateFriend(d);view='person';}
   else view='mix';
   draw();
 }
 function fields(){
   const card=character(),self=player();
   const age=pick('age','Age',arr(teenAges),card.age),sex=pick('gender','Gender',arr(genders),card.gender);
   const portraits=order=>'<div class="faces">'+arts.map((label,i)=>portraitGender(i)===card.gender&&(i>=16)===order?
     tile('face:'+i,face(i),'portrait',card.face===i,label):'').join('')+'</div>';
   const academy=d.set==='school';
   const club=pick('club',academy?'Club':'Interest',options(clubs,key=>key!=='magic'||hasMagic(d)),card.club);
   return (self?step(3,'Who will you play?'):heading(at===d.cast.length?'A new face':card.name))+
     '<div class="name">'+face(card.face,'big')+textBox('name',self?'Character name':'Name',card.name,'A fictional name')+
     ib('nameIdea','spark','Suggest a name')+'</div>'+hint('Use made-up names. Tap the sparkle for a suggestion.')+
     grid(age+sex)+heading('Portrait')+portraits(adventureArt(d))+portraits(!adventureArt(d))+
     (self?'':pick('role','How you know each other',ties,card.role))+
     pick('mood','Personality',moods,card.mood)+hint(moods[card.mood][1])+
     (races(d.preset).length>1?pick('species','Ancestry',arr(races(d.preset)),card.species):'')+
     (d.style==='life'?'':pick('path','Adventure role',options(paths,key=>key!=='weaver'||hasMagic(d)),card.path))+
     (academy?grid(pick('section','Homeroom',{A:'Class A',B:'Class B'},card.section)+
        pick('lunch','Lunch spot',{cafe:'Cafeteria',courtyard:'Courtyard'},card.lunch||'cafe')):'')+
      club+hint(clubs[card.club][2])+
     (!self&&at<d.cast.length?btn('remove','Remove from cast','trash','danger'):'');
 }
 function world(){
   return step(1,'Where does it begin?')+hint(ageLabel())+
    grid(cards(settings,(key,[title,desc])=>tile('preset:'+key,backdrop(settingPicture[key])+
       '<strong>'+esc(title)+'</strong>'+hint(desc),'option',d.preset===key)))+
    pick('country',['fantasy','isekai'].includes(d.preset)?'Inspiration for names':'Country',arr(origins),d.country);
 }
 function setting(){
   return step(2,'Where will you spend time?')+
    hint('Start with a home base. Each has its own places, routines and challenges.')+
    grid(cards(sets,(key,[title,,desc],i)=>tile('set:'+key,backdrop(i)+'<strong>'+esc(title)+'</strong>'+
       hint(desc),'option',d.set===key)))+
    textBox('title','World name · optional',d.title,storyTitle(d),44)+
    pick('style','Play style',styles,d.style)+hint(d.style==='life'?'Focus on friendships, routines and stories.':
      d.style==='hybrid'?'Everyday time with friends, quests and optional dice challenges.':'Lead a party in challenges. Earn experience and keep exploring.')+
    pick('arc','Relationships',relationshipArcs,d.arc)+hint(relationshipArcs[d.arc][1]);
 }
 function mixItems(){
   const filtered=options(kindOf(tab),k=>{
     const v=kindOf(tab)[k];return matches(Array.isArray(v)?v.join(' '):v,query);
   });
   if(!Object.keys(filtered).length)return hint('No matches. Try a shorter word.');
   if(tab==='genres')return chips(filtered,'blend',d.genres);
   return cards(filtered,(k,[name,desc])=>row('blend:'+k,name,desc,'','',tab==='tone'?d.tone===k:d.tropes.includes(k)));
 }
 function mix(){
   return (editing?pick('style','Play style',styles,d.style):'')+
     '<div class="accent"><b>What makes it yours?</b>'+hint('Choose any mix. These influences stay with your world as you play.')+'</div>'+
     '<div class="tabs">'+cards(tabs,(k,label)=>tile('tab:'+k,esc(label+(k!=='tone'&&d[k].length?' '+d[k].length:'')),'',tab===k))+'</div>'+
     (tab==='tone'?'':'<input type="search" placeholder="Find '+tabs[tab].toLowerCase()+'…" aria-label="Search" data-set="filter" value="'+esc(query)+'">')+
     '<div id="mix">'+mixItems()+'</div>'+btn('clear','Clear mix','refresh','link');
 }
 function cast(){
   return step(4,'Who else is in your story?')+
     hint('Start alone, make a character or add a few at once. You can meet more people later.')+
     row('person:new','Create a character',d.cast.length+' of '+rosterLimit+' cast places used','plus')+
     (d.cast.length<rosterLimit?btn('fill','Suggest a group','group','light'):'')+
     d.cast.map((c,i)=>personRow('person:'+i,c,ties[c.role])).join('')+
     hint('Crushes can grow between unrelated friends within a year of each other. Both people get a say.');
 }
 function start(){
   return step(5,'Your first scene')+
    '<div class="preview">'+backdrop(Object.keys(sets).indexOf(d.set))+
    '<section><strong>'+esc(storyTitle(d))+'</strong>'+hint([settings[d.preset][0],sets[d.set][0],styles[d.style]].join(' · '))+'</section></div>'+
    personRow('player',d.player,'You')+
    row('mix',summary(d),'Genres, tropes and feel','spark')+
    pick('start','Starting moment',options(termTypes,k=>k!=='chapter'||d.stories.length),d.start)+
    heading('Events · '+d.stories.length+' / 3','Each event is optional. Keep going as long as you like.')+
    d.stories.map(k=>row('unpick:'+k,tales[k].name,'Tap to remove','close')).join('')+
    (d.stories.length<3?row('event','Find an event','Preview the opening before you pick.','journal'):'')+
    hint('Choose what to say, do or think. Each turn saves automatically on this device.');
 }
 function event(){
   return hint('Pick up to three. You can add more later.')+
     suggestedTales(d).map(t=>row('toggle:'+t.id,t.name,venue(d,t.scenes[0].room)+' · '+t.scenes[0].line,
       'journal','',d.stories.includes(t.id))).join('');
 }
 function draw(keep=false){
   const body={world,setting,mix,player:fields,person:fields,cast,start,event}[view]();
   const action=view==='person'?confirm('keep','Keep character'):editing?confirm('keepMix','Apply choices'):
     view==='event'?confirm('start','Done · '+d.stories.length+'/3'):view==='start'?confirm('begin','Begin story','spark'):
     nextStep({world:'Choose a home base',setting:'Genres & tropes',mix:'Create your character',player:'Meet your cast',cast:'Set the scene'}[view]);
   u.page(headingBar(),body,action,editing?'cancelEdit':back(),editing?'':ib('leave','bookmark','Save draft and exit'),keep);
   schedule();
 }
 function change(input){
   const k=input.dataset.set,value=input.value;
   if(k==='filter'){
     query=value;u.find('#mix').innerHTML=mixItems();return;
   }
   const who=character();
   if(k==='name'||k==='title'){
     (k==='name'?who:d)[k]=value;schedule();return;
   }
   if(['gender','age','club','lunch','section','role','species','path','mood'].includes(k)){
     who[k]=k==='age'?Number(value):value;
     if(k==='gender'&&portraitGender(who.face)!==value)who.face+=value==='Female'?-4:4;
   }else if(['country','style','start','arc'].includes(k)){
     d[k]=value;
     if(k==='arc'&&value==='off'){
       d.stories=d.stories.filter(key=>tales[key].group!=='romcom');
       if(!d.stories.length&&d.start==='chapter')d.start='first';
     }
   }
   draw(true);
 }
 function acceptable(c,index){
   c.name=c.name.trim();
   if(!validCard(c,d.preset))throw Error('Choose a fictional name with up to 32 letters. You can tap the sparkle for an idea.');
   const all=index<0?d.cast:[d.player,...d.cast.filter((_,i)=>i!==index)];
   if(all.some(other=>other.name.normalize('NFKC').toLowerCase()===c.name.normalize('NFKC').toLowerCase()))
      throw Error('Someone already has this name. Try a surname or a different name.');
 }
 async function action([key,k]){
   let keep=true;
   switch(key){
     case 'leave':
       await persist();await u.home();return;
     case 'cancelEdit':active=false;return u.play();
     case 'preset':setWorld(d,k);break;
     case 'set':d.set=k;break;
     case 'tab':tab=k;query='';keep=false;break;
     case 'blend':
       if(tab==='tone')d.tone=k;
       else d[tab]=toggled(d[tab],k);
       break;
     case 'clear':d.genres=[];d.tropes=[];d.tone='slice';query='';break;
     case 'nameIdea':character().name=suggestedName(d,character());break;
     case 'face':character().face=Number(k);character().pickedFace=true;break;
     case 'person':
       at=k==='new'?d.cast.length:Number(k);
       person=k==='new'?generateFriend(d):structuredClone(d.cast[at]);
       view='person';keep=false;break;
     case 'keep':
       acceptable(person,at);
       if(ongoing()){
         await u.turn({kind:'add',card:person});active=false;return;
       }
       d.cast[at]=person;person=null;view='cast';keep=false;break;
     case 'keepMix':
       await u.turn({kind:'mix',genres:d.genres,tropes:d.tropes,tone:d.tone,style:d.style});
       active=false;return;
     case 'remove':d.cast.splice(at,1);person=null;view='cast';keep=false;break;
     case 'fill':stockParty(d,3);break;
     case 'toggle':case 'unpick':
       if(!d.stories.includes(k)&&d.stories.length>=3)throw Error('Remove an event to make room for another.');
       d.stories=toggled(d.stories,k);
       if(!d.stories.length&&d.start==='chapter')d.start='first';
       break;
     case 'next':
       if(player())acceptable(d.player,-1);
       if(view==='mix'&&!d.player.pickedFace)d.player.face=d.player.face%16+(adventureArt(d)?16:0);
       d.title=d.title.trim();
       view=pages[pages.indexOf(view)+1];query='';keep=false;break;
     case 'begin':
       checkSetup(d);await persist();await u.create(d);active=false;return;
     default:
       if(!pages.includes(key)&&key!=='event')return;
       view=key;query='';keep=false;
   }
   draw(keep);
 }
 return {resume,edit,action,change,persist,get active(){return active;},stop(){active=false;clearTimeout(stamp);}};
}
