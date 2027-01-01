// The large register has implicit edges. Only an actual meeting with the
// detailed cast needs an additional record. All IDs are scoped to one town.
import {currentTown,townOf,townAt,townInfo} from './locality.js';
import {seedOf,familyOrder} from './names.js';
import {populationIn,initialCount,arrivalTime,localId,scatter,stateAt,peerOf,peerStages,residentSeed} from './population.js';
import {townRegister,meetingSample,zoneFor} from './residents.js';
import {actorRoom,locationLabel} from './rooms.js';
import {meetingAt,hostingAt} from './agenda.js';

const day=1440;
const limit=8;
const stories=[
 ['I saved a dry seat for @. We watched the rain for a while without talking.','My sleeves were dripping. @ still moved over and offered me a seat.'],
 ['I lent @ a pencil. When I got it back there was a little drawing with it.','I drew a tiny picture to thank @ for lending me a pencil.'],
 ['@ helped me look for my key. It had slipped inside the lining.','I felt something catch in the seam. It was the key @ had been looking for.'],
 ['I tried a card trick on @. My hands gave it away.','I caught @ hiding a card. We both laughed.'],
 ['I found a pressed flower that fell out of a book. @ came looking for it.','I thought that pressed flower was gone for good. @ kept it safe for me.'],
 ['I was the only one who recognized the tune @ was humming.','@ knew the tune I was humming. I told the story of how I learned it.'],
 ['I shared a recipe with @ and got some advice about seasoning.','@ had a recipe that sounded just like ours. I suggested an extra pinch of salt.'],
 ['I wrote a name on a scrap of paper so @ could remember it.','I was struggling to remember a name. @ wrote it down for me.'],
 ['I helped @ get a knot out of a bag strap.','I nearly cut that tangled strap off. @ got it loose.'],
 ['I drew @ a shortcut on an old receipt.','I kept a little map that @ drew on the back of a receipt.'],
 ['I asked @ to settle an argument about the oldest building in town.','@ asked which building was the oldest. We had different guesses.'],
 ['I offered to help @ carry a stack of books.','I was about to drop a whole stack of books. @ caught the top one.'],
 ['@ and I traded stories about some truly terrible first attempts at cooking.','I told @ about the time I burned soup. Apparently I have company.'],
 ['A tiny bird landed near my shoe. @ noticed it too.','I pointed out a fearless little bird to @. We both stood still until it left.'],
 ['@ showed me how to fold a paper crane. Mine came out lopsided.','I taught @ a paper fold. The second try came out much better.'],
 ['I was waiting around with @ and started a game of guessing where everyone was going.','@ had a whole story for every passerby. I joined in.'],
 ['I picked up a loose button. It matched the cuff of the stranger beside me. That was @.','I still have that button @ spotted before I could lose it.'],
 ['I warned @ about a slippery step and almost slipped myself.','@ saved me a very embarrassing fall. We both started laughing.'],
 ['I asked @ how to pronounce a name on a sign. We ended up comparing accents.','@ asked me how to say a name. My answer started a long conversation about accents.'],
 ['I asked @ where to get a decent cup of tea. I got a list.','I gave @ far too many tea recommendations.'],
 ['I remember @ asking about the little sketch in the margin of my notes.','I complimented a sketch @ had made in the middle of some notes.'],
 ['I was tapping a rhythm. @ quietly picked up the other half.','I answered the beat @ was tapping. That broke the ice.'],
 ['@ had a spare length of string. It was just enough to tie my parcel.','I offered @ a piece of string for a parcel that was coming loose.'],
 ['I was thinking aloud about a riddle. @ had the answer in seconds.','I knew the answer to a riddle @ was puzzling over. I tried to give a hint first.']
];
const reason=(a,b)=>a.interest&&a.interest===b.interest?'A shared interest':a.job!=null&&a.job===b.job?'Similar work':
 a.district&&a.district===b.district?'Same neighborhood':Math.abs(a.age-b.age)<=5?'Similar age':'Around town';
const strength=(a,b)=>(a.interest&&a.interest===b.interest?3:0)+(a.job!=null&&a.job===b.job?2:0)+
 (a.district&&a.district===b.district?2:0)+(Math.abs(a.age-b.age)<=7?1:0);
const home=(s,id)=>townOf(s.config,s.config.cast[id]);
const matching=(s,town)=>Object.keys(s.people).filter(id=>s.config.cast[id]&&home(s,id)===town);
const yearsFor=(a,b,bits)=>Math.max(1,Math.min(1+bits%8,a.age-10,b.age-10));
function stageAt(record,t,bonus){
 const rounds=record.years?12:Math.floor((t-record.at)/day);
 if(rounds>=8&&bonus>=3&&record.event%3!==0)return 3;
 if(rounds>=2&&(bonus>0||record.event%2===0))return 2;
 return 1;
}
function memoryOf(s,record,other){
 const words=other.name.split(/\s+/);
 const name=words.length>1&&other.actor&&familyOrder(s.config,s.config.cast[other.actor])?.first?words.at(-1):words[0];
 return stories[record.event][record.first?0:1].replace('@',()=>name);
}
const reverse=edge=>({...edge,first:!edge.first});
const keyFor=(s,id)=>s.config.cast[id].worldKey||id;

// An authored character has two background acquaintances before play. Use
// the original population so arrivals never change an established identity.
function existing(s,town,pop,id){
 const card=s.config.cast[id];
 if(card.residentId!=null||card.storyEnemy)return [];
 const size=initialCount(pop),seed=scatter(pop.seed^seedOf('home|'+keyFor(s,id)));
 return [seed%size,(seed%size+1+scatter(seed)%11)%size];
}
function actorEdges(s,town,pop,id){
 const records=s.people[id].life?.townContacts||[];
 const base=seedOf('memory|'+keyFor(s,id));
 const previous=existing(s,town,pop,id).map((n,i)=>{
    const bits=scatter(residentSeed(pop,n)^base);
    return {town,n,event:(base+i*(1+bits%(stories.length-1)))%stories.length,first:!!(bits&32),years:1+(bits>>>5)%7,at:pop.start};
 });
 return [...previous,...records.filter(r=>r.town===town)];
}
function contacts(pop,n,get){
 const a=get(n),rows=[];
 // Two neighbors, a friend-of-a-friend ring and two longer links. Visiting
 // either end at the same game minute gives the same date and both views.
 const offsets=[1,2,7+(pop.seed%29),151+(pop.seed%113)];
 for(const [i,step] of offsets.entries())for(const d of [-1,1]){
    const peer=(n+pop.target+d*step)%pop.target;
    if(peer>=pop.count||peerOf(n)===peer)continue;
    const left=Math.min(n,peer),right=Math.max(n,peer);
    const bits=scatter(residentSeed(pop,left)^Math.imul(right+1,0x517cc1b7));
    const b=get(peer),affinity=strength(a,b);
    const start=Math.max(arrivalTime(pop,n),arrivalTime(pop,peer));
    const years=i===0&&start===pop.start?yearsFor(a,b,bits):0;
    const wait=Math.max(0,[0,1,4,11][i]-Math.floor(affinity/2));
    const at=years?pop.start:start+day*wait+60+(bits>>>8)%(day*(i+1)-60);
    if(at>pop.now)continue;
    rows.push({n:peer,at,event:bits%stories.length,first:(n===left)===!!(bits&64),years});
 }
 return rows;
}
// Read-only. No guesses enter another character's notes or a player's contacts.
export function townCircle(s,focus,town=currentTown(s)){
 const pop=populationIn(s,town);
 if(!pop||!townInfo(s.config,town))return;
 const get=townRegister(s,town,pop),cast=s.config.cast;
 const person=key=>{
    const actor=typeof key==='string'?key:pop.linked[key];
    if(actor&&Object.hasOwn(s.people,actor)&&cast[actor]&&home(s,actor)===town){
       const c=cast[actor];
       return {key:actor,actor,n:c.residentId,name:c.name,role:c.role,age:c.age,gender:c.gender,interest:c.interest,job:c.residentJob};
    }
    const who=typeof key==='number'&&get(key);
    return who?{...who,key,n:key,bits:residentSeed(pop,key)}:undefined;
 };
 const self=person(focus);
 if(!self)return;
 const {n,actor}=self,rows=[],seen=new Set([self.key]);
 const include=(key,record,stage)=>{
    const other=person(key);
    if(!other||seen.has(other.key))return;
    if(actor&&other.actor&&!stage)return;
    if(record&&record.at>pop.now)return;
    const level=stage||stageAt(record,pop.now,strength(self,other));
    seen.add(other.key);
    rows.push({...other,level,kind:peerStages[level],record,why:record?.where||reason(self,other),
       memory:record?memoryOf(s,record,other):''});
 };
 if(actor){
    const life=s.people[actor].life;
    for(const [key,link] of Object.entries(life.connections||{})){
       if(link.townStory&&link.townStory.town===town){
          const record=link.townStory;
          include(key,{...record,first:record.lead===actor},link.stage);
       }
    }
    for(const edge of actorEdges(s,town,pop,actor))include(edge.n,edge);
 }
 if(n!=null&&n<pop.count){
    const peer=peerOf(n),stage=actor?s.people[actor].life.peer?.stage:stateAt(pop,n)?.peerStage;
    if(stage&&peer<pop.count&&arrivalTime(pop,peer)<pop.now)include(peer,null,stage);
    for(const edge of contacts(pop,n,get))include(edge.n,{...edge,town});
    for(const key of matching(s,town)){
       if(key===actor)continue;
       const edge=actorEdges(s,town,pop,key).find(x=>x.n===n);
       if(edge)include(key,reverse(edge));
    }
 }
 rows.sort((a,b)=>(b.record?.at??0)-(a.record?.at??0)||b.level-a.level||String(a.key).localeCompare(String(b.key)));
 return {self,rows,town,now:pop.now};
}

// At most one real introduction per character per day. Protect hosted visits,
// conversations, private locations and existing engagements. The friends of
// an absent character can still meet each other. Never initiate phone jobs.
export function meetLocals(s,activity,present){
 if(!s.config.atlas||s.lifeOptions?.townGrowth===false)return;
 const town=currentTown(s),pop=populationIn(s,town);
 if(!pop)return;
 const today=Math.floor(s.time/day),minute=s.time%day;
 const eligible=[],places=new Set();
 for(const id of matching(s,town)){
    const p=s.people[id],c=s.config.cast[id],life=p.life,prior=life?.townContacts||[];
    if(!life||prior.length>=limit||present.includes(id)||s.phone?.active?.id===id||
       s.trip?.id===id||c.storyEnemy||life.energy<20||meetingAt(p,s.time)||hostingAt(s,id,s.time))continue;
    if(prior.length&&s.time-prior.at(-1).at<day)continue;
    const bits=scatter(pop.seed^seedOf(keyFor(s,id)+'|circle|'+today));
    if((bits&1?750:1125)!==minute||bits%100>=(c.goal==='social'?68:c.goal==='rest'?25:44))continue;
    const [,place,task]=activity(id,s.time,s);
    if(!place||townAt(s.config,place)!==town||!zoneFor(s.config,place)||/sleep|waiting for|spending time with|visiting|on the way/i.test(task))continue;
    const room=actorRoom(s,id,s.time,place);
    if(!room)continue;
    places.add(place);
    eligible.push({id,c,life,place,room,bits});
 }
 if(!eligible.length)return;
 const groups=meetingSample(s,places,scatter(pop.seed^s.time));
 const get=townRegister(s,town,pop);
 const names=new Set([s.config.player,...Object.values(s.config.cast)].map(c=>c.name.toLowerCase()));
 for(const {id,c,life,place,room,bits} of eligible){
    const candidates=groups.get(place+'/'+room);
    if(!candidates?.length)continue;
    const known=new Set(actorEdges(s,town,pop,id).map(row=>row.n));
    if(c.residentId!=null){
       known.add(peerOf(c.residentId));
       for(const r of contacts(pop,c.residentId,get))known.add(r.n);
    }
    let choice,best=-1;
    for(let i=0;i<Math.min(candidates.length,18);i++){
       const n=candidates[(i+bits)%candidates.length];
       if(known.has(n)||!localId(pop,n))continue;
       const nearby=get(n);
       if(names.has(nearby.name.toLowerCase()))continue;
       const score=strength(c,nearby)*26+(scatter(bits^n)%100);
       if(score>best){best=score;choice=n;}
    }
    if(choice===undefined)continue;
    const used=new Set(actorEdges(s,town,pop,id).map(e=>e.event));
    let event=(bits>>>8)%stories.length;
    for(let k=0;k<stories.length&&used.has(event);k++)event=(event+1)%stories.length;
    (life.townContacts??=[]).push({town,n:choice,at:s.time,where:locationLabel(s,place,room).slice(0,250),
      event,first:!!(bits&128),years:0});
 }
}

// Before linking the resident ID to a cast seat, resolve any edges to people
// who already have seats. Existing romantic, family and authored ties win.
export function bringTownTies(s,id,visitor,linkPair,memory){
 const circle=townCircle(s,visitor.id,visitor.town);
 if(!circle)return;
 for(const row of circle.rows){
    const other=row.actor,record=row.record;
    if(!other||other===id||!record||visitor.peer!=null&&row.n===visitor.peer)continue;
    if(s.people[id].castTies?.[other]||s.people[other].castTies?.[id]||s.people[id].life.connections?.[other])continue;
    const {event,at,where,years,town}=record;
    const lead=record.first?id:other;
    linkPair(s,id,other,row.level);
    for(const [who,friend] of [[id,other],[other,id]]){
       const life=s.people[who].life,link=life.connections[friend];
       link.townStory={event,at,years,town,lead,...(where?{where}:{})};
       life.contacts[friend]=Math.max(life.contacts[friend]||0,[0,39,52,65][row.level]);
       const before=years?'We have known each other for '+years+' year'+(years===1?'':'s')+'. ':'';
       const eventText=memoryOf(s,{event,first:lead===who},{actor:friend,name:s.config.cast[friend].name});
       const m=memory(s,who,s.config.cast[friend].name+' · '+before+eventText,'personal',null);
       if(!years)m.time=at;
    }
 }
}
const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
function validStory(s,r){
 return r&&typeof r.town==='string'&&/^(?:local|town[1-9]\d?)$/.test(r.town)&&!!populationIn(s,r.town)&&whole(r.event,stories.length-1)&&
   whole(r.at,s.time)&&whole(r.years,8)&&(r.where==null||typeof r.where==='string'&&r.where.length<=250);
}
export function validContacts(s,id){
 const life=s.people[id].life,items=life?.townContacts;
 if(items===undefined)return true;
 if(!Array.isArray(items)||items.length>limit||new Set(items.map(r=>r?.town+'/'+r?.n)).size!==items.length)return false;
 return items.every((r,i)=>validStory(s,r)&&r.years===0&&typeof r.first==='boolean'&&typeof r.where==='string'&&
   (!i||items[i-1].at+day<=r.at)&&whole(r.n,populationIn(s,r.town).count-1)&&
   arrivalTime(populationIn(s,r.town),r.n)<=r.at&&populationIn(s,r.town).linked[r.n]!==id);
}
export function validTownStory(s,id,other,a,b){
 if(a===undefined&&b===undefined)return true;
 return !!(validStory(s,a)&&validStory(s,b)&&[id,other].includes(a.lead)&&
   ['town','lead','years','at','event','where'].every(k=>a[k]===b[k]));
}

// Only the speaker's own ties may be recalled. Names of strangers never go
// into an ordinary conversation just because a director explored the map.
const socialQuestion=/\b(?:who (?:else )?(?:are (?:some of )?your friends|do you (?:know|hang out with|spend time with))|tell me about (?:your|some|a) (?:local |other )?(?:friends?|acquaintances?)|(?:have you|did you) (?:meet|met) (?:anyone|somebody|someone) new|made any (?:new )?friends)\b/i;
const about=/\b(?:know|tell me|friends?|met|meet|who|about|remember|related|acquaintance|hang out)\b/i;
const words=value=>' '+String(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
export function localKnowledge(s,id,input,privately){
 if(!privately||!s.config.atlas||!input||!about.test(input)||!Object.hasOwn(s.people,id))return;
 const circle=townCircle(s,id,home(s,id));
 if(!circle)return;
 const question=words(input),general=socialQuestion.test(input);
 const fresh=/\bnew\b/i.test(input);
 const selected=circle.rows.filter(row=>{
    if(row.actor&&(s.people[id].castTies?.[row.actor]||s.people[row.actor].castTies?.[id]))return false;
    if(question.includes(words(row.name)))return true;
    if(!general||row.level>3||fresh&&(!row.record||row.record.years))return false;
    return !/\bfriends?\b/i.test(input)||row.level>=2;
 });
 if(!selected.length)return;
 return selected.slice(0,2).map(row=>{
    const entry={name:row.name,connection:row.kind};
    if(row.record){
       if(row.record.years)entry.yearsKnown=row.record.years;
       else entry.metOnDay=1+Math.floor(row.record.at/day);
       entry.yourMemory=row.memory;
       if(row.record.where)entry.metAt=row.record.where;
    }
    return entry;
 });
}
export function localAnswer(s,id,input,privately){
 const [item]=localKnowledge(s,id,input,privately)||[];
 if(!item)return;
 const relation=item.connection.toLowerCase(),article=/^[aeiou]/.test(relation)?'an ':'a ';
 return item.name+'? '+(item.yearsKnown?'We’ve known each other for '+item.yearsKnown+' year'+(item.yearsKnown===1?'':'s')+'.':
    item.metAt?'We met at '+item.metAt+'.':relation==='acquaintance'||relation.includes('friend')?'They’re '+article+relation+' of mine.':'We know each other.')+
    (item.yourMemory?' '+item.yourMemory:'');
}
