import {ensurePopulation,advancePopulation} from './population.js';
import {seedOf} from './names.js';
import {dayOf,dayTime,activePlans,savePlan,conflicts} from './agenda.js';
import {position,venue,firstName,phoneWorld,canDate,ties} from './anime-cast.js';
import {locations} from './anime-places.js';
import {throughSchool} from './school.js';
import {mixFor,tropes} from './anime-genres.js';
import {voice} from './anime-voices.js';

const startTrust={new:0,neighbor:2,rival:2,friend:4,close:8,childhood:9,sibling:10};
const push=(list,value,max)=>{list.push(value);if(list.length>max)list.splice(0,list.length-max);};
export const entry=(s,text,who='world',type='story',extra={})=>{
 const item={time:s.time,place:s.place,who,type,text,...extra};
 push(s.log,item,320);
 return item;
};
export const remember=(s,id,recall,type='event',time=s.time)=>{
 const person=s.people[id];
 const mark={time,recall,type};
 push(person.memories,mark,60);
 if(['bond','plan','chapter','history'].includes(type))push(person.milestones,mark,24);
};
export const card=(s,id)=>s.setup.cast[s.people[id]?.index];
export const displayName=(s,id)=>s.people[id]?.known?card(s,id).name:'Someone new';
export const shortName=(s,id)=>s.people[id]?.known?firstName(card(s,id)):'Someone';
export const speakerId=n=>'cast'+n;
export const present=(s,id)=>!!s.people[id]&&position(s,id).room===s.place;
export const nearby=s=>Object.keys(s.people).filter(id=>present(s,id));
export const contacts=s=>Object.keys(s.people).filter(id=>s.people[id].contact);
export const plans=s=>Object.entries(s.people).flatMap(([id,p])=>activePlans(p,s.time).map(a=>({id,...a}))).sort((a,b)=>a.time-b.time);
export const relation=(s,id)=>{
 const p=s.people[id],c=card(s,id);
 if(!p.known)return 'Stranger';
 if(c.role==='sibling')return ties.sibling;
 if(p.partner)return c.gender==='Male'?'Boyfriend':'Girlfriend';
 if(p.confessed)return 'Mutual crush';
 if(p.ex)return 'Former partner';
 if(p.trust>=13)return 'Close friend';
 if(c.role==='rival'&&p.trust<6)return 'Rival';
 return p.trust>=4?'Friend':'Acquaintance';
};
export function affection(s,id){
 const p=s.people[id];
 if(!canDate(s,id))return '';
 if(p.partner)return 'Together';
 if(p.confessed)return 'Mutual crush';
 if(p.cool>s.time)return 'Needs time';
 return p.interest>=7?'A crush':p.interest>=4?'Growing closer':p.interest>=2?'Curious':'Getting to know you';
}
export function partner(s){
 return Object.keys(s.people).find(id=>s.people[id].partner);
}
export function response(s,id,kind,channel='here',extra=''){
 const line=voice(s,id,kind,extra,channel);
 entry(s,line.text,id,channel==='text'?'text':'say',channel==='text'?{peer:id}:{gesture:line.gesture});
}
export function reaction(s,id,words,channel='here'){
 entry(s,words,id,channel==='text'?'text':'say',channel==='text'?{peer:id}:{});
}
function connect(s,a,b,room,at,opening=false){
 const key=a+'-'+b,one=card(s,a),two=card(s,b);
 const shared=one.club===two.club||one.role==='sibling'&&two.role==='sibling';
 if(opening&&!shared&&seedOf(s.setup.seed+key)%4!==0)return;
 const edge=s.links[key]??={a,b,score:opening?shared?5:3:0,meetings:0,room};
 if(edge.at>=at||edge.score>=12&&edge.at>at-1440)return;
 edge.score=Math.min(14,edge.score+1);edge.meetings++;edge.at=at;edge.room=room;
 const detail=opening?shared?'working on a shared project with ':'meeting ':
   edge.score<3?'introductions with ':edge.score<=6?'a long conversation with ':'catching up with ';
 if(edge.meetings===1||edge.score===5||edge.score===10){
   remember(s,a,detail+firstName(two)+' at '+venue(s.setup,room),opening?'history':'town',at);
   remember(s,b,detail+firstName(one)+' at '+venue(s.setup,room),opening?'history':'town',at);
 }
}
export function addFriend(s,index){
 const id=speakerId(index),c=s.setup.cast[index],others=Object.keys(s.people);
 const known=c.role!=='new';
 s.people[id]={known,index,contact:false,trust:startTrust[c.role],interest:0,cool:0,met:known?s.time:null,
    memories:[],milestones:[],arrangements:[],topics:{},visits:0};
 if(known){
   const history={childhood:'our old race home before the streetlights came on',neighbor:'the day you moved in next door',
     sibling:'the fort we built out of spare blankets',friend:'the first time we shared lunch',close:'all the secrets we’ve kept for each other',rival:'our first contest and the rematch we promised'};
   remember(s,id,history[c.role],'history',null);
 }
 for(const other of others)connect(s,other,id,'courtyard',s.time,true);
 return id;
}
export function townConfig(d){
 const district={school:'academy',city:'shops',frontier:'frontier',road:'countryside',guild:'guild',fleet:'harbor',court:'royal court',idol:'arts'}[d.set];
 const title=venue(d,'main'),modern=phoneWorld(d);
 return {title,player:{name:d.player.name},cast:{},romance:'off',atlas:{city:title,region:d.country,country:d.country,district},
   answers:{tension:d.tropes.includes('festival')?'festival':''},preset:d.preset==='future'?'modern':d.preset,
   magic:d.preset==='arcane'||!modern,populationSeed:seedOf(d.seed+'town'),populationTarget:modern?4000:2000};
}
export function startTown(s){
 ensurePopulation(s);
 for(let index=0;index<s.setup.cast.length;index++)addFriend(s,index);
}
const stamps=[515,625,735,910,1010,1070];
function sampleTown(s,at){
 const groups={};
 for(const id of Object.keys(s.people)){
   const {room}=position(s,id,at);
   if(room==='away'||room==='home')continue;
   const list=groups[room]??=[];
   list.push(id);
 }
 for(const [room,ids] of Object.entries(groups)){
   if(ids.length<2)continue;
   // Only a pair at this moment has an actual conversation. Passing
   // through the same room alone is not enough to become friends.
   const bits=seedOf(s.setup.seed+room+at);
   const first=bits%ids.length,second=(first+1+(bits>>>12)%(ids.length-1))%ids.length;
   connect(s,ids[Math.min(first,second)],ids[Math.max(first,second)],room,at);
 }
}
function settle(s,at,room){
 for(const [id,p] of Object.entries(s.people)){
   for(const a of p.arrangements){
     if(a.status!=='confirmed'||at<a.time)continue;
     if(at>=a.until){
       a.status='missed';p.trust=Math.max(0,p.trust-1);
       remember(s,id,'our missed meeting at '+venue(s.setup,a.room),'plan',a.until);
       entry(s,'You missed your plans with '+shortName(s,id)+' at '+venue(s.setup,a.room)+'.','world','plan',{time:a.until});
     }else if(room===a.room){
       a.status='kept';
       p.trust=Math.min(30,p.trust+2);p.visits++;
       remember(s,id,'the time we met at '+venue(s.setup,a.room)+' on day '+dayOf(at),'plan',at);
       entry(s,shortName(s,id)+(at===a.time?' arrives right on time.':' has been waiting for you.')+' You made it.','world','plan',{time:at,place:room});
     }
   }
 }
}
export function advanceLife(s,minutes,destination=s.place,companion){
 if(!Number.isInteger(minutes)||minutes<0||minutes>1440)throw Error('Choose up to one day.');
 const start=s.time,end=start+minutes;
 const walking=s.place!==destination;
 if(walking&&!locations.includes(destination))throw Error('Choose a destination on the map.');
 const times=new Set([end]);
 for(let d=Math.floor(start/1440);d<=Math.floor(end/1440);d++){
   for(const mark of stamps.concat(0))times.add(1440*d+mark);
 }
 for(const p of Object.values(s.people))for(const a of activePlans(p,start)){
   times.add(a.time);times.add(a.until);
 }
 const from=s.place;
 for(const t of [...times].filter(x=>x>start&&x<=end).sort((x,y)=>x-y)){
   const room=walking?t===end?destination:'':s.place;
   settle(s,t,room);
   if(stamps.includes(t%1440))sampleTown(s,t);
   if(t%1440===0){
     const today=mixFor(s.setup,dayOf(t)-1);
     entry(s,'Day '+dayOf(t)+(today.trope?' · '+tropes[today.trope][1]:''),'world','day',{time:t});
     s.hp=s.maxHp;s.mp=s.maxMp;
   }
 }
 advancePopulation(s,end);
 s.time=end;s.place=destination;
 if(companion)s.people[companion].visit={room:destination,start:end,until:end+45};
 if(from!==destination)entry(s,'You arrive at '+venue(s.setup,s.place)+(companion?' with '+shortName(s,companion):'')+'.','world','location');
 settle(s,end,s.place);
 for(const p of Object.values(s.people))if(p.visit?.until<=end)delete p.visit;
}
export const whenFor=(s,when)=>{
 const t=s.time,m=t%1440;
 if(when==='soon')return t+20;
 if(when==='tomorrow')return t-m+1440+735;
 const at=when==='club'?1030:when==='lunch'?735:0;
 if(!at)throw Error('Choose a meeting time.');
 return t-m+at+(m+10>at?1440:0);
};
export function bookPlan(s,id,room,when,channel){
 const time=whenFor(s,when),p=s.people[id];
 if(!locations.includes(room))throw Error('Choose a place to meet.');
 const until=time+50;
 if(time%1440<450||time%1440>1270)throw Error('Choose a time during the day.');
 if(Object.values(s.people).some(other=>conflicts(other,time,until)))throw Error('You have plans then. Try another time, or cancel the earlier meeting first.');
 const label=venue(s.setup,room)+' at '+dayTime(time);
 entry(s,'Want to meet at '+label+'?','me',channel==='text'?'text':'say',channel==='text'?{peer:id}:{});
 if(!savePlan(p,{room,place:room,created:s.time,depart:time,arrival:time,time,until,status:'confirmed'}))throw Error('Your calendar is full.');
 response(s,id,'meet',channel,label+'.');
 remember(s,id,'our promise to meet at '+label,'plan');
 advanceLife(s,2);
}
export function cancelPlan(s,id,time){
 const a=s.people[id]?.arrangements.find(a=>a.status==='confirmed'&&a.time===time);
 if(!a)throw Error('That plan is no longer open.');
 a.status='cancelled';remember(s,id,'the change of plans for '+venue(s.setup,a.room),'plan');
 entry(s,'You cancel the meeting with '+shortName(s,id)+'.','world','plan');
}
export function overhear(s,id,text,loud=false){
 if(s.setup.set!=='school'||s.place==='home')return;
 const heard=[];
 for(const [key,p] of Object.entries(s.people)){
   if(id===key)continue;
   const {room}=position(s,key);
   if(room==='away'||room==='home'||room===s.place)continue;
   if(throughSchool(s.place,room,loud)!=='clear')continue;
   remember(s,key,'hearing “'+text+'” from '+venue(s.setup,s.place),'heard');
   if(p.known)heard.push(shortName(s,key));
 }
 if(heard.length)entry(s,heard.slice(0,3).join(', ')+(heard.length===1?' is':' are')+' within earshot.','world','note');
}
// A familiar move earns trust once a day. Repeated taps cannot rush
// a confession, undo a refusal or create a relationship automatically.
export function share(s,id,topic,romantic=false){
 const p=s.people[id],today=dayOf(s.time);
 if(p.topics[topic]===today)return;
 p.topics[topic]=today;
 p.trust=Math.min(30,p.trust+1);
 if(canDate(s,id)&&p.cool<=s.time){
   const arc=s.setup.arc,c=card(s,id);
   const match=({rival:'practice',secret:'listen',slow:'cheer',friend:'thanks',childhood:'recall',
     reunion:'hello',neighbor:'wave',pretend:'story',triangle:'joke'})[arc]===topic||
     arc==='opposites'&&c.mood!==s.setup.player.mood&&topic==='interest';
   p.interest=Math.min(14,p.interest+(romantic||match?2:1));
 }
}
export function romanceActions(s,id){
 const p=s.people[id];
 if(!canDate(s,id))return {};
 if(p.partner)return {hand:'Offer your hand',...(!p.kissed&&!(p.kissAfter>s.time)?{kiss:'Ask for a first kiss'}:{}),part:'Talk about breaking up'};
 if(p.cool>s.time||partner(s))return {};
 if(p.confessed)return {date:'Ask to start dating',friends:'Stay friends'};
 return {confess:'Tell them how you feel'};
}
export function romance(s,id,choice){
 if(!Object.hasOwn(romanceActions(s,id),choice))throw Error('That choice isn’t available between you.');
 const p=s.people[id],name=shortName(s,id),arc=s.setup.arc;
 if(choice==='part'||choice==='friends'){
   entry(s,'I care about you, but I want to be friends.','me','say');
   reaction(s,id,'Okay. I need some time. I appreciate you telling me.');
   p.ex=!!p.partner;p.confessed=false;p.partner=false;p.hand=false;p.interest=0;p.cool=s.time+2880;
   remember(s,id,'deciding together to stay friends','bond');
 }else if(choice==='confess'){
   entry(s,'I like you. Do you think you might feel the same?','me','say');
   const slow=arc==='slow'&&dayOf(s.time)-dayOf(p.met)<2;
   const ready=p.trust>=(arc==='rival'?8:6)&&p.interest>=4&&!slow;
   if(ready){
     p.confessed=true;p.ex=false;response(s,id,'confess');
     remember(s,id,'the day we told each other how we felt','bond');
   }else{
     response(s,id,'no');p.cool=s.time+1440;
     remember(s,id,'our honest talk about feelings and giving each other time','bond');
   }
 }else if(choice==='date'){
   entry(s,'Would you like to go out with me?','me','say');
   p.partner=true;p.confessed=false;p.together=s.time;p.ex=false;
   for(const [other,friend] of Object.entries(s.people)){
     if(other===id||!friend.confessed)continue;
     friend.confessed=false;friend.cool=s.time+1440;
   }
   response(s,id,'date');
   remember(s,id,'our first day as a couple','bond');
 }else if(choice==='hand'){
   entry(s,'Can I hold your hand?','me','say');
   reaction(s,id,'Yes. Come walk with me.');
   if(!p.hand)remember(s,id,'the first time we held hands','bond');
   p.hand=true;
 }else{
   entry(s,'Can I kiss you?','me','say');
   if(!p.hand||s.time-p.together<30){
     reaction(s,id,'I’d like to take things a little slower. Let’s just talk today.');
     p.kissAfter=s.time+1440;
   }else{
     reaction(s,id,'Yes. I’d like that.');
     entry(s,'You share a brief kiss. For a moment, the whole world goes quiet.');
     if(!p.kissed)remember(s,id,'our first kiss','bond');
     p.kissed=true;
   }
 }
 advanceLife(s,4);
}
