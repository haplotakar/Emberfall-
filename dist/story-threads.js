import {presets} from './settings.js';
// Optional rumors and adventures. They share real locations and the game
// clock, without taking over an existing mission or starting an AI call.
import {threadThemes} from './thread-themes.js';
import {worldProfile} from './city-profile.js';
import {townAt,currentTown,townName} from './locality.js';
import {placeKeys,roleKey,isAddress} from './map.js';
import {dayTime,dayOf} from './agenda.js';
import {seedOf} from './names.js';
import {present,add,adjust,advance,note,memory} from './world.js';
import {keepMilestone} from './life-story.js';
import {formatMoney} from './regions.js';
const day=1440;
export const arcMoves=['explore','test','slow','kind','paid'];
const board=s=>s.threads??={seq:0,offers:[],history:[],standing:{},enabled:false};
const chosen=(s,key)=>s.threads?.offers.find(e=>e.id===key);
export const currentThread=s=>chosen(s,s.threads?.active);
const destination=q=>q.stage===0?q.first:q.next;
export const threadPlace=(s,key)=>s.config.locations?.[key]||presets[s.config.preset]?.names?.[['tavern','market','docks'].indexOf(key)]||key;
const title=threadPlace;
const findSource=(s,town)=>{
 const h=s.threads,items=[...h.offers,...h.history];
 const used=id=>items.some(e=>e.event===id);
 const incident=s.incidentLog?.find(e=>e.result!=='stopped'&&s.time-e.time<=day*10&&!used('incident'+e.began+e.kind)&&
   (!e.town||e.town===town));
 if(incident)return {key:'witness',event:'incident'+incident.began+incident.kind,why:'After '+incident.title.toLowerCase()+' at '+incident.where+' on Day '+dayOf(incident.time)+'.',
    site:placeKeys(s.config).find(k=>title(s,k)===incident.where)};
 const event=s.community?.events.find(e=>e.seen&&!e.quiet&&s.time-e.time<=day*7&&!used('social'+e.id)&&
    (!e.place||townAt(s.config,e.place)===town));
 if(event)return {key:event.type==='business'?'shipment':event.type==='career'?'shift':event.type==='move'?'moving':'gathering',
    event:'social'+event.id,why:event.text,site:event.place};
};
export function offerStories(s){
 const h=board(s),town=currentTown(s),profile=worldProfile(s.config,town);
 const places=placeKeys(s.config).filter(k=>townAt(s.config,k)===town&&!isAddress(s.config,k)&&k!=='veil');
 if(!places.length||h.offers.length>=5)return;
 const seed=code=>seedOf([s.config.populationSeed,town,Math.floor(s.time/day),h.seq,code].join('|'));
 const recent=h.history.slice(0,3).map(e=>e.key);
 const campus=profile.kind==='campus'||Object.values(s.config.cast).some(c=>/student|professor|lecturer|classmate/i.test(c.role));
 const options=['shipment','trail','moving',...(profile.modern?['shift','festival']:['council',...(profile.festival?['festival']:[])]),
   ...(s.config.magic?['veil']:[]),...(s.config.preset==='isekai'?['crossing','faction']:[])];
 const priority=s.config.preset==='isekai'?'crossing':s.config.magic&&profile.secrecy?'veil':profile.scarce?'shipment':
   profile.modern&&campus||profile.festival?'festival':profile.danger?'trail':!profile.modern?'council':'shift';
 const weight=key=>(key===priority?75:0)+(recent.includes(key)?-125:0)+seed(key)%70;
 const picks=options.map(key=>({key,weight:weight(key)})).sort((a,b)=>b.weight-a.weight);
 const source=findSource(s,town);
 if(source)picks.unshift(source);
 for(const pick of picks){
    if(h.offers.length>=5||h.offers.filter(e=>e.town===town).length>=3)break;
    const {key}=pick;
    if(h.offers.some(e=>e.key===key&&e.town===town)||h.history.some(e=>e.key===key&&e.town===town&&s.time-e.end<3*day))continue;
    const t=threadThemes[key],n=seed(key);
    const match=k=>places.includes(k)&&k;
    const first=match(pick.site)||match(roleKey(s.config,t.first,town))||places[n%places.length];
    const next=match(roleKey(s.config,t.second,town))||places.filter(k=>k!==first)[n%Math.max(1,places.length-1)]||first;
    const why=pick.why||(
      key==='festival'&&campus?'A notice from the local student committee.':
      key==='veil'&&profile.secrecy?'A discreet request about an unexplained sighting.':
      key==='crossing'?'Someone else has crossed between worlds.':
      profile.scarce&&key==='shipment'?'Supplies are running short.':
      'Posted at '+title(s,first)+' · '+townName(s.config,town));
    h.offers.push({id:++h.seq,key,town,first,next,why:why.slice(0,420),...(pick.event?{event:pick.event}:{}),
       created:s.time,due:s.time+day*(3+n%4),stage:0,tries:0,pay:4+n%5,dc:10+n%5,witnesses:[]});
 }
}
function finish(s,q,result,outcome){
 const h=s.threads,wasActive=q.id===h.active;
 if(wasActive)delete h.active;
 h.history.unshift({id:q.id,key:q.key,town:q.town,end:s.time,result,outcome,...(q.event?{event:q.event}:{})});
 h.history.length=Math.min(40,h.history.length);h.offers=h.offers.filter(e=>e.id!==q.id);
 if(wasActive){
   const t=threadThemes[q.key],words=t.title+' · '+outcome;
   add(s,'event',words,{literal:true});note(s,words);
 }
}
export function advanceStories(s){
 const h=s.threads;
 if(!h)return;
 for(const q of [...h.offers])if(s.time>=q.due)finish(s,q,'passed',threadThemes[q.key].missed);
 if(h.enabled&&s.time%day===465)offerStories(s);
}
export function storyClock(s,ticks,d){
 for(const q of s.threads?.offers||[])if(Math.floor(q.due/day)===d)ticks.add(q.due%day);
}
export function refreshThreads(s){
 const h=s.threads;if(!h)return;
 const list=placeKeys(s.config);
 for(const q of [...h.offers])if([q.first,q.next].some(key=>!list.includes(key)||isAddress(s.config,key)||townAt(s.config,key)!==q.town)){
    finish(s,q,'closed','A location changed. The original lead is closed.');
 }
}
export function chooseThread(s,id,option){
 const h=board(s);
 if(option==='refresh'){offerStories(s);return;}
 if(option==='toggle'){h.enabled=!h.enabled;if(h.enabled)offerStories(s);return;}
 const q=chosen(s,id);
 if(!q||s.time>=q.due)throw Error('That lead has closed.');
 if(option==='close'){finish(s,q,'declined','You leave this lead for others.');return;}
 if(h.active&&h.active!==q.id)throw Error('Finish or leave your current lead first.');
 if(currentTown(s)!==q.town)throw Error('Return to this town to take up the lead.');
 h.active=q.id;
 const t=threadThemes[q.key];
 add(s,'event',t.title+' · '+title(s,q.first)+' · Until '+dayTime(q.due),{literal:true});
 add(s,'narrator',t.hook,{literal:true});
}
export function threadGoal(s,q=currentThread(s)){
 if(!q)return;
 const t=threadThemes[q.key];
 return q.stage===2?'Decide what to do with what you’ve learned.':(q.stage?t.test:t.investigate)+' · '+title(s,destination(q));
}
export function threadOptions(s,q=currentThread(s)){
 if(!q||s.place!==destination(q)||s.trip||s.phone?.active||s.incident||s.invite)return [];
 const t=threadThemes[q.key],bonus=Math.min(3,s.threads.standing[q.town]||0);
 if(q.stage===0)return [['explore',t.investigate,'10 min']];
 if(q.stage===1)return [
   ['test',t.test,s.config.dice==='story'?'5 min':t.skill+' · DC '+q.dc+(bonus?' · +'+bonus+' local reputation':'')+' · 5 min'],
   ['slow','Take more time','45 min · No check']];
 return [['kind',t.kind,'+1 local reputation'],['paid',t.paid,'Earn '+formatMoney(s.config,q.pay)]];
}
export function playThread(s,code,check,random){
 const q=currentThread(s),h=s.threads,t=q&&threadThemes[q.key];
 if(!q||!threadOptions(s,q).some(([k])=>k===code)||s.time>=q.due)throw Error('Open your current lead and check the location.');
 const here=present(s),say=line=>{
   add(s,'narrator',line,{literal:true});
   for(const id of here){
      if(code==='explore'&&!q.witnesses.includes(id))q.witnesses.push(id);
      memory(s,id,t.title+' · '+line,'witnessed');
   }
 };
 if(code==='explore'){
    q.stage=1;say(t.clue);advance(s,10);return;
 }
 if(code==='slow'||code==='test'){
   const bonus=2+Math.min(3,h.standing[q.town]||0)+Math.min(6,q.tries*2);
   if(code==='slow'||check(s,t.skill,bonus,q.dc,random)){
      q.stage=2;say('The pieces fit together. '+t.kind+' or '+t.paid.toLowerCase()+'?');
   }else{
      q.tries++;say('One detail is still missing. You can take your time or try again with a better idea of what to look for.');
   }
   advance(s,code==='slow'?45:5);return;
 }
 const kind=code==='kind';
 if(kind)h.standing[q.town]=Math.min(20,(h.standing[q.town]||0)+1);
 else s.coins+=q.pay;
 const result=kind?t.kindResult:t.paidResult;
 for(const id of here){
    if(kind)adjust(s,id,2);
    memory(s,id,t.title+' · '+result,'important');
    keepMilestone(s,id,'milestone',t.title+' · '+result);
 }
 finish(s,q,code,result+' '+(kind?'+1 local reputation':'+'+formatMoney(s.config,q.pay)));
 advance(s,3);
}
export function threadContext(s,r){
 const q=currentThread(s);
 if(!q||!q.witnesses.includes(r.id)||!r.input||!/lead|festival|parcel|council|delivery|shipment|clue|research|plan|where next|what now|help|shadow|witness|map|meeting|assignment|case/i.test(r.input))return;
 const t=threadThemes[q.key];
 return {title:t.title,seenAt:title(s,q.first),whatYouWitnessed:t.clue};
}
export function validThreads(s,actor,place){
 const h=s.threads;
 if(s.pendingCheck?.turn?.thread&&!arcMoves.includes(s.pendingCheck.turn.thread))return false;
 if(h==null)return true;
 const id=k=>Number.isSafeInteger(k)&&k>0&&k<=h.seq;
 const text=t=>typeof t==='string'&&t.length<=450;
 const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=s.time;
 const type=q=>q&&id(q.id)&&Object.hasOwn(threadThemes,q.key)&&typeof q.town==='string'&&q.town.length<90;
 return !!h&&Number.isSafeInteger(h.seq)&&h.seq>=0&&typeof h.enabled==='boolean'&&h.standing&&typeof h.standing==='object'&&
    Object.values(h.standing).every(n=>Number.isInteger(n)&&n>=0&&n<=20)&&
    Array.isArray(h.offers)&&h.offers.length<=5&&new Set(h.offers.map(q=>q?.id)).size===h.offers.length&&
    h.offers.every(q=>type(q)&&time(q.created)&&Number.isSafeInteger(q.due)&&q.due>q.created&&q.due<=q.created+7*day&&
       text(q.why)&&[q.first,q.next].every(k=>place(k)&&townAt(s.config,k)===q.town)&&
       Number.isInteger(q.stage)&&q.stage>=0&&q.stage<=2&&Number.isInteger(q.tries)&&q.tries>=0&&Number.isInteger(q.pay)&&q.pay>=0&&q.pay<=10&&
       Number.isInteger(q.dc)&&q.dc>0&&q.dc<=20&&Array.isArray(q.witnesses)&&q.witnesses.length<=64&&q.witnesses.every(actor))&&
    (h.active==null||!!currentThread(s))&&Array.isArray(h.history)&&h.history.length<=40&&
    h.history.every(e=>type(e)&&time(e.end)&&text(e.result)&&text(e.outcome));
}
