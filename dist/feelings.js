import {noteImpression} from './life-story.js';
import {learnFrom} from './temperament.js';
// Each timeline owns these records. A feeling ages in world minutes. No
// wall timers, random rolls or per-tick subtraction when the app is closed.
import {eligible} from './romance.js';
import {registerIncident} from './relationship-health.js';
import {socialCues} from './social-cues.js';
const bound=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,Math.round(n)));
const hour=60,day=24*hour;
export const dimensions=['trust','attraction','attachment','comfort','jealousy','resentment','respect','curiosity'];
const foundations={partner:84,family:82,friend:69,ally:57,crush:40,ex:42,rival:18,familiar:22,custom:25,stranger:5};
// Separate the recent affect from what remains after the feeling subsides.
// Only incidents with the player affect the long-term relationship.
const incidents={
  slight:['hurt','a personal insult',2*day,{comfort:-13,respect:-6,attachment:-3,resentment:19}],
  apology:['cautiously relieved','an apology after tension',9*hour,{comfort:5,respect:4,resentment:-6}],
  kindness:['appreciated','a kind gesture',6*hour,{comfort:3,attachment:2,respect:1}],
  support:['grateful','a show of support',14*hour,{comfort:5,attachment:4,respect:4}],
  vulnerability:['concerned','the player shared a worry',day,{attachment:2,curiosity:3}],
  confidence:['protective','being trusted with a confidence',day,{attachment:3,comfort:3,respect:2}],
  closeness:['touched','a welcome expression of affection',10*hour,{attraction:3,attachment:2,comfort:2}],
  surprised:['taken aback','an unexpected advance',5*hour,{curiosity:3}],
  space:['reflective','a request to keep things platonic',12*hour,{}],
  rival:['unsettled','seeing affection directed at someone else',18*hour,{}],
  discovery:['intrigued','something unexpected they witnessed',12*hour,{curiosity:7}],
  met:['glad','meeting as arranged',9*hour,{attachment:3,comfort:3,respect:4}],
  missed:['disappointed','missing each other despite plans',20*hour,{}],
  kept:['reassured','the player followed through',day,{comfort:5,attachment:4,respect:7,resentment:-3}],
  broken:['let down','an unkept promise from the player',3*day,{comfort:-9,respect:-10,resentment:16}],
  ownKept:['relieved','keeping a promise to the player',10*hour,{attachment:2}],
  ownBroken:['regretful','breaking a promise to the player',2*day,{}],
  helped:['relieved','a friend helped with an expense',8*hour,{}],
  repaid:['pleased','a debt was settled',6*hour,{}],
  stoodUp:['disheartened','a missed meeting with a friend',8*hour,{}],
  reunion:['in good spirits','time with a friend',5*hour,{}]
};
export const emotionKinds=Object.keys(incidents);
export function openToRomance(s,id){
 const p=s.people[id];
 return !!s.config?.cast?.[id]&&p?.relation!=='family'&&eligible(s,id);
}
const calm=c=>['Kuudere','Dandere','Shundere'].includes(c.dere)||c.style==='Formal';
const sensitive=c=>['Tsundere','Hinedere','Dorodere','Yandere'].includes(c.dere);
function residual(p,t){
 const h=p.heart;
 return Math.max(0,(h?.resentment||0)-Math.floor(Math.max(0,t-(h?.changed||0))/(3*day)));
}
export function feel(s,id,kind,detail=''){
 const p=s.people[id],c=s.config?.cast?.[id];
 if(!p||!c||!Object.hasOwn(incidents,kind))return false;
 const h=p.heart??={moments:[]};
 const previous=h.moments.find(e=>e.kind===kind);
 // Repeating a compliment in a single conversation is not a new bond.
 const repeat=['kept','broken','ownKept','ownBroken','met','missed'].includes(kind)?0:kind==='kindness'?180:90;
 if(previous&&s.time-previous.at<repeat)return false;
 const before={ease:p.development?.ease,security:p.development?.security};
 learnFrom(p,kind,s.time);
 noteImpression(s,id,before,kind);
 registerIncident(p,s.time,kind);
 const values=incidents[kind][3];
 for(const [name,n] of Object.entries(values)){
   if(name==='resentment'){
     h.resentment=bound(residual(p,s.time)+n);h.changed=s.time;
   }else{
     const weight=name==='comfort'&&n>0&&calm(c)?0.7:name==='comfort'&&n<0&&sensitive(c)?1.25:1;
     h[name]=bound((h[name]||0)+weight*n,-52,58);
   }
 }
 const softened={apology:['slight','broken','missed'],kept:['broken'],ownKept:['ownBroken'],space:['closeness','rival'],met:['missed']}[kind]||[];
 for(const e of h.moments)if(softened.includes(e.kind))e.softened=true;
 h.moments=h.moments.filter(e=>e.kind!==kind&&s.time-e.at<4*day);
 h.moments.unshift({kind,at:s.time,...(detail?{detail:detail.slice(0,90)}:{})});
 h.moments.length=Math.min(16,h.moments.length);
 return true;
}
export function feelings(s,id){
 const p=s.people[id],h=p.heart||{},c=s.config?.cast?.[id]||{};
 const romance=openToRomance(s,id),trust=bound(p.trust),anger=bound(p.anger);
 const resentment=bound(residual(p,s.time));
 const moods=[];
 for(const e of h.moments||[]){
   const [mood,cause,duration]=incidents[e.kind];
   if((e.kind==='closeness'||e.kind==='rival'||e.kind==='surprised')&&!romance)continue;
   const elapsed=s.time-e.at;
   const span=duration*(sensitive(c)&&['slight','rival','broken'].includes(e.kind)?1.3:1);
   if(elapsed<0||elapsed>=span)continue;
   const strength=bound((1-elapsed/span)*(e.softened?35:100));
   if(strength>6)moods.push({kind:e.kind,mood,cause,at:e.at,strength,detail:e.detail});
 }
 moods.sort((a,b)=>b.strength-a.strength||b.at-a.at);
 const jealousy=romance?bound((moods.find(e=>e.kind==='rival')?.strength||0)*(sensitive(c)?0.63:0.38)):0;
 const attachment=bound((foundations[p.dating&&romance?'partner':p.relation]??12)+(h.attachment||0));
 const attraction=romance?bound(p.affection+(h.attraction||0)):0;
 const comfort=bound(.58*trust+.35*attachment+(h.comfort||0)-anger*.5-resentment*.3-(calm(c)?7:0));
 const respect=bound(26+.46*trust+(p.relation==='rival'?18:0)+(h.respect||0)-resentment*.24);
 const curiosity=bound(29+(p.met?8:0)+(c.goal==='social'?10:0)+(p.relation==='rival'?12:0)+(h.curiosity||0)-resentment*.2);
 return {meters:{trust,attraction,attachment,comfort,jealousy,resentment,respect,curiosity},moods};
}
export function feelingContext(s,id,privateTurn){
 const {meters:m,moods}=feelings(s,id),notes=[];
 if(m.comfort<24)notes.push('guarded around this person');
 else if(m.comfort>=60)notes.push('at ease with them');
 if(m.attachment>=65)notes.push('personally invested in them');
 if(m.respect>=68)notes.push('take their judgment seriously');
 else if(m.respect<30)notes.push('doubt their judgment');
 if(m.resentment>=10)notes.push('hurt still lingers even when calm');
 if(m.curiosity>=55)notes.push('curious about them');
 if(m.attraction>=25)notes.push(s.people[id].dating&&privateTurn?'drawn to your partner':'drawn to them, without assuming reciprocation');
 if(m.jealousy>=12)notes.push('a pang of jealousy is yours to manage');
 const recent=moods.slice(0,2).map(e=>(e.strength<38?'still a little ':'')+e.mood+
   (privateTurn?' after '+e.cause+(e.detail?' ('+e.detail+')':''):''));
 if(!notes.length&&!recent.length)return;
 return {towardPlayer:notes,feelingNow:recent};
}
export function respondEmotionally(s,id,input,{witnesses,quiet,confidential}){
 const p=s.people[id],cues=socialCues(input.replaceAll('*',' '));
 const romance=openToRomance(s,id);
 const signal=input.replace(/\*[^*]*\*/g,' ').trim();
 if(cues.insult)feel(s,id,'slight',signal);
 else if(cues.reject||cues.endRelationship&&p.endedAt===s.time)feel(s,id,'space');
 else if(cues.apology){
   if(p.anger||p.heart?.moments.some(m=>!m.softened&&s.time-m.at<4*day&&['slight','broken','missed'].includes(m.kind)))feel(s,id,'apology');
 }else if(cues.feelings&&romance&&!input.includes('?')){
   const welcome=p.trust>=45&&p.anger<15&&(p.dating||p.affection>=10);
   feel(s,id,welcome?'closeness':'surprised');
   // Only an unmistakable public display can affect another onlooker.
   if(!quiet&&s.scene?.dynamic!=='poly'&&/\b(?:i (?:really )?love you|i(?:'m| am) in love with you|kiss(?:es)? (?:you|her|him|them))\b/i.test(input)){
     for(const other of witnesses){
       if(id===other||!openToRomance(s,other))continue;
       const q=s.people[other];
       if(q.dating||q.confessed||q.affection>=24)feel(s,other,'rival');
     }
   }
 }else if(confidential)feel(s,id,'confidence');
 else if(/^(?:[Hh]ey[, ]+)?i(?:'m|’m| am| feel) (?:really |so )?(?:scared|afraid|lonely|worried|anxious|heartbroken|struggling|overwhelmed|lost|sad)\b/i.test(signal))feel(s,id,'vulnerability',signal);
 else if(cues.kind){
   feel(s,id,/\b(?:support|comfort|help you|protect|here for you|got your back|count on me)\b/i.test(input)?'support':'kindness');
 }
}
