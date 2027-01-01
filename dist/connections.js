import {commitmentStage,titleFor} from './relationship-titles.js';
import {feelings,openToRomance} from './feelings.js';
import {modernWorld,fold} from './regions.js';
import {audible} from './performance.js';
import {relativeTerm} from './addressing.js';

// The name a character knows for the player (knownName), the name the
// player has learned (introduced), and exchanging numbers are independent.
export const knownToPlayer=p=>!!p&&(p.introduced!=null||!['stranger',undefined].includes(p.relation)||!!p.dating||p.endedAt!=null);
// An introduction by relationship need not disclose a stranger's name.
export function invitedRelative(s,id){
 const by=s.people[id]?.arrangements?.findLast(a=>a.invitedBy&&a.visit)?.invitedBy;
 if(!by||!knownToPlayer(s.people[by]))return;
 const role=relativeTerm(s,by,id,false);
 if(role)return s.config.cast[by].name.split(' ')[0]+'’s '+role;
}
export function labelFor(s,id){
 const card=s.config.cast[id];
 if(!card)return id==='player'?s.name:'Someone';
 if(knownToPlayer(s.people[id]))return card.name;
 const relation=invitedRelative(s,id);
 if(relation)return relation;
 return (card.role||'Stranger')+' · '+(card.gender==='Female'?'woman':card.gender==='Male'?'man':'adult');
}
export function displayFor(s,text){
 if(!text)return text;
 // Only use this on game-generated labels. Do not alter what the player
 // typed or censor an actor's own spoken introduction.
 for(const [id,card] of Object.entries(s.config.cast)){
   if(!card.name||knownToPlayer(s.people[id]))continue;
   if(text.includes(card.name)){
     const name=card.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
     const match=new RegExp('(^|[^\\p{L}\\p{N}\\p{M}])'+name+'(?![\\p{L}\\p{N}\\p{M}])','gu');
     text=text.replace(match,(_,before)=>before+labelFor(s,id));
   }
 }
 return text;
}
const yes=(p,key)=>p.relationshipTalk?.answers?.[key]?.status==='yes';
export {commitmentStage};
export function friendship(p){
 if(!knownToPlayer(p))return 'Stranger';
 if(p.relation==='family')return 'Family';
 if(p.relation==='ex'||!p.dating&&p.endedAt!=null)return 'Former partner';
 if(p.relation==='rival'&&p.trust<55)return 'Rival';
 if(p.relation==='ally')return 'Trusted ally';
 const days=p.familiarity?.days||0,turns=p.familiarity?.turns||0;
 if(p.relation==='friend'&&p.trust>=62||days>=4&&turns>=12&&p.trust>=65)return 'Close friend';
 if(['friend','crush'].includes(p.relation)||p.trust>=48&&days>=2&&turns>=5)return 'Friend';
 return 'Acquaintance';
}
export function playerStage(p,card){
 if(p.relation==='family'&&card?.playerFamily)return card.playerFamily;
 const partner=commitmentStage(p);
 if(partner)return card?titleFor(partner,card):partner;
 if(!p.noRomance&&!p.rejected&&p.endedAt==null){
   if(p.loveDeclaredAt!=null&&p.relation!=='family')return 'Confessed feelings';
   if(yes(p,'mutual')||yes(p,'more'))return 'Mutual interest';
   if(yes(p,'firstDate')||yes(p,'secondDate'))return 'Seeing each other';
   if(p.relation==='crush')return 'Crush';
 }
 return friendship(p);
}
// This is player-only information. No numeric signal or thresholds enter
// a model prompt, and no amount of attraction can start a relationship.
export function interestLevel(s,id){
 const p=s.people[id];
 if(!p||p.noRomance||p.relation==='family'||s.config.romance==='off')return {label:'Platonic',value:0};
 if(!knownToPlayer(p)&&!p.familiarity?.turns)return {label:'Too soon to tell',value:null};
 if(p.rejected||p.spaceRequested)return {label:p.spaceRequested?'Wants space':'Not interested',value:0};
 if(!openToRomance(s,id))return {label:'Platonic',value:0};
 const a=feelings(s,id).meters.attraction;
 const value=a>=45?5:a>=30?4:a>=18?3:a>=10?2:a>=5?1:0;
 return {label:['No clear interest','Curious','Interested','Attracted','Strong feelings','Deep feelings'][value],value};
}
export const hasNumber=(s,id)=>!!(modernWorld(s.config.preset)&&Object.hasOwn(s.config.cast,id)&&
    (s.people[id]?.number||s.config.cast[id].sharedNumber));
export function exchangeNumber(s,id,how){
 const p=s.people[id];
 if(!p||!modernWorld(s.config.preset)||hasNumber(s,id))return false;
 p.number={time:s.time,how};
 return true;
}
export function restoreNumbers(s){
 if(!modernWorld(s.config.preset))return;
 // Prior releases let any member of the cast appear in the phone. Keep
 // real conversations. Do not silently turn that old list into contacts.
 for(const item of [...(s.phone?.book||[]),...(s.phone?.active?[s.phone.active]:[])]){
    if(s.people[item.id])exchangeNumber(s,item.id,'earlier');
 }
 for(const item of s.log||[]){
   if(item.channel&&item.peer&&s.people[item.peer])exchangeNumber(s,item.peer,'earlier');
 }
 if(s.outreach?.channel&&!hasNumber(s,s.outreach.id))delete s.outreach;
}
const nameQuestion=/\b(?:your name|who are you|introduce yourself|what (?:do|should|can|may) i call you|can i get (?:a|your) name|you go by)\b/i;
const number=/\b(?:(?:phone|cell|mobile|contact)(?: phone)? (?:number|details|info(?:rmation)?)|numbers?|digits|contact details|contact info)\b/i;
const negative=/\b(?:not|never|no|nope|nah|rather not|won['’]?t|can['’]?t|don['’]?t|do not|shouldn['’]?t|too soon|no thanks|maybe later|someday|another time|instead|not yet|wrong number|haven['’]?t|wouldn['’]?t|refuse|decline|declines)\b/i;
const hypothetical=/\b(?:wish|if|maybe|perhaps|suppose|pretend|thought about|imagine|dream|used to|might|one day|eventually|consider(?:ing)?|jok(?:e|ing)|wonder|thinking about|plan(?:ning)? to)\b/i;
export function contactRequest(s,id,input,action=false){
 if(!input)return;
 const line=input.replace(/[’]/g,"'");
 if(nameQuestion.test(line))return 'name';
 if(!modernWorld(s.config.preset)||hasNumber(s,id)||!number.test(line)||negative.test(line)||hypothetical.test(line))return;
 if(/\b(?:order|table|flight|account|reservation|room|locker|serial|ticket|street|bank|jersey|seat|bus|train|lottery|license|plate|route|work|employee|tax|student|credit card|tracking|lucky|favorite|pin)\s+numbers?\b/i.test(line))return;
 if(/\b(?:exchange|trade|swap|share)\s+(?:our\s+)?(?:(?:phone|contact|cell)\s+)?(?:numbers|details|info)\b/i.test(line))return 'swap';
 if(/\b(?:your|yours|get (?:a )?(?:phone|cell|contact))\b/i.test(line)&&
   /\b(?:can|may|could|would|will|mind|what(?:'s| is)|ask|give|send|tell|share|have|get)\b/i.test(line))return 'ask';
 if(/\bmy (?:phone |cell |mobile |contact )?(?:number|digits|details|info)\b/i.test(line)){
   if(/\b(?:want|like|could|would|should|may|can|offer|interested)\b/i.test(line)||line.includes('?'))return 'offer';
   if(/\b(?:here(?:'s| is)|this is|take|save|give|give you|giving|hand|pass|write|leave|share|text|show|slip)\b/i.test(line)){
     if(action&&/\b(?:him|her|them|you|i|my)\b/i.test(line)||/here(?:'s| is)|this is|take my|save my/i.test(line))return 'give';
   }
 }
}
const selfOffer=/\b(?:here(?:'s| is)|this is|take|save|have|gives?|writ(?:es?|ing)|jots?|hands?|slips?|puts?|shares?|offers?|pass(?:es)?|sends?)\b.{0,49}\b(?:my|her|his|their|our) (?:phone |cell |contact |mobile )?(?:number|digits|details|info)\b/i;
const exchanged=/\b(?:swap|swapped|exchange|exchanged|exchanging|traded|trade|saved|saving|saves)\b.{0,30}\b(?:our |your |her |his |their )?(?:phone |cell |contact )?(?:numbers?|details|digits|info)\b/i;
const agreement=/^(?:(?:of course|sure|yes|yeah|okay|ok|all right|alright|go ahead|absolutely|why not|fine|i['’]d love to|i['’]d like that|sounds good|please do|here you go)\b)/i;
function clearIntroduction(card,line,asked){
 const words=fold(line),name=fold(card.name);
 if(!words||!name||/\b(?:do not call me|don t call me|my name is not|i m not|won t tell|isn t my name)\b/.test(words))return false;
 return [name,name.split(' ')[0]].some(n=>{
   const re=new RegExp('(?:^| )(?:my name is|my name s|name s|i am|i m|im|call me|i go by|people call me|this is|it s|it is|friends call me|everyone calls me) '+n+'(?: |$)');
   return re.test(words)||(asked&&(words===n||words.startsWith(n+' ')));
 });
}
export function introduceByName(s,id,line,asked=false){
 const p=s.people[id];
 if(!p||knownToPlayer(p)||!clearIntroduction(s.config.cast[id],line,asked))return false;
 p.introduced=s.time;
 return true;
}
export function connectionTurn(s,r){
 const p=s.people[r.id];
 if(!r.shown&&!r.initiative&&!r.channel)r.contactRequest=contactRequest(s,r.id,r.input,r.action);
 if(r.contactRequest==='give')exchangeNumber(s,r.id,'gave');
 if(r.shown||r.initiative||!r.input)return;
 const day=Math.floor(s.time/1440),n=p.familiarity??={days:0,turns:0};
 if(n.turn!==s.turn){
   n.turns++;n.turn=s.turn;
   if(n.day!==day){n.days++;n.day=day;}
 }
}
export function connectionReply(s,r,row){
 const id=r.id,p=s.people[id],line=audible(row)||'',asked=r.contactRequest;
 if(!p)return;
 // A regenerated last line replaces exactly the disclosures it made.
 if(r.disclosure?.intro!=null&&p.introduced===r.disclosure.intro)delete p.introduced;
 if(r.disclosure?.number&&p.number?.time===r.disclosure.number.time&&p.number?.how===r.disclosure.number.how)delete p.number;
 delete r.disclosure;
 if(introduceByName(s,id,line,asked==='name'))(r.disclosure??={}).intro=p.introduced;
 if(r.channel||r.shown||hasNumber(s,id)||!modernWorld(s.config.preset))return;
 const actual=row.text.replaceAll('’',"'");
 if(negative.test(actual)||hypothetical.test(actual)||/\b(?:later|tomorrow|some other day|next time|sometime|can i|could i|would you like|do you want|want me to|let me know if)\b/i.test(actual))return;
 const words=line.replace(/^["“'\s]+/,'');
 if(selfOffer.test(actual)||exchanged.test(actual)||['ask','swap','offer'].includes(asked)&&agreement.test(words)){
   const how=asked==='offer'?'gave':asked==='swap'||exchanged.test(actual)?'swapped':'received';
   if(exchangeNumber(s,id,how))(r.disclosure??={}).number={...p.number};
 }
}
export function contactAnswer(s,id,request){
 const p=s.people[id],c=s.config.cast[id];
 if(request==='name')return p.anger>=15?'I’d rather keep that to myself.':c.style==='Formal'?'My name is '+c.name+'.':'I’m '+c.name+'. What should I call you?';
 if(!request)return;
 if(request==='give')return p.spaceRequested?'I need a little space right now.':'Got it. I’ll save it under '+(p.knownName||'our meeting place')+'.';
 if(p.spaceRequested||p.anger>=12||p.trust<30||!knownToPlayer(p)&&p.trust<44)return 'I’d like to get to know you a little better first.';
 if(request==='offer')return 'Sure, I’ll save your number.';
 return c.style==='Wry'?'Sure. I’m trusting you with this. Here’s my number.':
   c.style==='Formal'?'Of course. Here’s my number.':'Yeah, here’s my number. Send me a message so I know it’s you.';
}
export function connectionContext(s,r){
 const p=s.people[r.id];
 return {theyKnowYourName:knownToPlayer(p),youKnowTheirName:!!p.knownName,
    ...(modernWorld(s.config.preset)?{exchangedNumbers:hasNumber(s,r.id)}:{}),
    ...(r.contactRequest?{request:r.contactRequest}:{}),
    status:playerStage(p)};
}
export function validateConnections(s,valid){
 for(const [id,p] of Object.entries(s.people)){
   const card=s.config.cast[id],n=p.familiarity;
   if(card.commitment!==undefined)valid(Object.hasOwn(startingCommitments,card.commitment)&&card.relation==='partner');
   if(card.sharedNumber!==undefined)valid(typeof card.sharedNumber==='boolean'&&(!card.sharedNumber||modernWorld(s.config.preset)));
   if(p.introduced!==undefined)valid(Number.isSafeInteger(p.introduced)&&p.introduced>=0&&p.introduced<=s.time);
   if(p.number!==undefined)valid(modernWorld(s.config.preset)&&p.number&&['earlier','gave','received','swapped','opening'].includes(p.number.how)&&Number.isSafeInteger(p.number.time)&&p.number.time>=0&&p.number.time<=s.time);
   if(n!==undefined)valid(n&&['days','turns','turn','day'].every(k=>Number.isSafeInteger(n[k])&&n[k]>=0)&&n.days<=n.turns&&n.day<=Math.floor(s.time/1440)&&n.turn<=s.turn);
   for(const key of ['marriedAt','engagedAt','loveDeclaredAt'])if(p[key]!=null)valid(Number.isSafeInteger(p[key])&&p[key]>=0&&p[key]<=s.time);
 }
}
export const startingCommitments={dating:'Dating',engaged:'Engaged',married:'Married'};
export function setStartingCommitment(p,c,time){
 delete p.loveDeclaredAt;
 delete p.marriedAt;delete p.engagedAt;
 if(c.relation!=='partner')return;
 if(c.commitment==='engaged')p.engagedAt=time;
 if(c.commitment==='married')p.marriedAt=time;
}
