// Persistent changes and gatherings for named cast. Compact population
// updates remain independent. The clock does no I/O or language generation.
import {seedOf} from './names.js';
import {dayTime,conflicts} from './agenda.js';
import {peerExchange} from './peer-bonds.js';
import {kin} from './cast-links.js';
import {townOf,townAt} from './locality.js';
import {roleKey,placeKind,playerHome} from './map.js';
import {homeOf,residence,moveIn} from './residences.js';
import {knownToPlayer,hasNumber} from './connections.js';
import {modernWorld} from './regions.js';
import {registerSite} from './discovery.js';
import {keepMilestone,lifeEntries,due} from './life-story.js';
import {participating} from './pastimes.js';

const day=1440,eventLimit=120;
const active=s=>s.lifeOptions?.society;
const name=(s,id)=>s.config.cast[id].name;
const placeName=(s,key)=>s.config.locations?.[key]||'the meeting place';
const together=(s,a,b)=>townOf(s.config,s.config.cast[a])===townOf(s.config,s.config.cast[b]);
const hash=(s,word)=>seedOf([s.config.populationSeed,s.config.title,word,Math.floor(s.time/day)].join('|'));
const pair=(a,b)=>[a,b].sort().join('/');
const score=(s,a,b)=>Math.min(s.people[a].life.contacts[b]??35,s.people[b].life.contacts[a]??35);
const live=s=>s.community??={seq:0,start:s.time,gatherings:[],events:[],ideas:[],careers:{},ties:[]};
export const eventNames={friends:'Outing',party:'Celebration',introduction:'Introductions',family:'Family dinner',union:'Relationship',career:'Career',business:'New shop',move:'Household',rivalry:'Competition',truce:'Reconciliation',appointment:'A change of plan'};
export function changeLife(s,settings){
 const previous=active(s);s.lifeOptions={...s.lifeOptions,...settings};
 if(!s.lifeOptions.changes&&s.community)s.community.ideas=[];
 if(previous&&!active(s)&&s.community){
   s.community.gatherings=[];s.community.ideas=[];
 }
 if(active(s))live(s);
}
function tell(s,type,actors,text,{place=null,visible=false,quiet=false}={}){
 const hub=live(s);
 const event={id:++hub.seq,time:s.time,type,actors,text:text.slice(0,410),seen:visible&&!quiet,quiet};
 if(place){event.place=place;event.where=placeName(s,place).slice(0,95);}
 hub.events.unshift(event);
 if(hub.events.length>eventLimit)hub.events.length=eventLimit;
 return event;
}
export function considerPair(s,a,b,delta,place,visible,milestone,topic){
 if(!active(s))return;
 const h=live(s),link=s.people[a].life.connections?.[b],key=pair(a,b);
 const quiet=!!(s.people[a].castTies?.[b]?.quiet||s.people[b].castTies?.[a]?.quiet);
 if(milestone>=2){
   const moment=['','','became friends','grew close','realized their feelings were mutual','started dating','got engaged','got married'][milestone];
   const line=name(s,a)+' and '+name(s,b)+' '+moment+'.';
   tell(s,'union',[a,b],line,{place,visible:false,quiet});
   for(const id of [a,b])keepMilestone(s,id,'milestone',line);
 }
 if(!link||link.stage>=4||kin(s.people[a].castTies?.[b]?.kind))return;
 const present=h.ties.find(t=>t.key===key);
 const negative=delta<0||topic==='missed',rival=s.people[a].castTies?.[b]?.kind==='rivals';
 if(!present&&!negative&&!rival)return;
 const tie=present||{key,actors:[a,b],failures:0,positives:0,rival,quiet};
 if(tie.at!=null&&Math.floor(tie.at/day)===Math.floor(s.time/day))return;
 tie.at=s.time;
 if(negative){tie.failures++;tie.positives=0;}
 else if(delta>0){tie.positives++;tie.failures=Math.max(0,tie.failures-1);}
 if(!tie.rival&&tie.failures>=3&&score(s,a,b)<42){
   tie.rival=true;tie.since=s.time;
   tell(s,'rivalry',[a,b],name(s,a)+' and '+name(s,b)+' have become competitive after several difficult meetings.',{place,quiet});
 }else if(tie.rival&&tie.positives>=5&&score(s,a,b)>=56){
   tie.rival=false;tie.resolved=s.time;
   tell(s,'truce',[a,b],name(s,a)+' and '+name(s,b)+' have found common ground after helping each other.',{place,quiet});
 }
 h.ties=[tie,...h.ties.filter(t=>t!==tie)].slice(0,120);
}
export function gatheringAt(s,id,t){
 return active(s)&&s.community?.gatherings.find(e=>t>=e.at&&t<e.until&&e.guests.includes(id)&&(!e.attended||e.attended.includes(id))&&
    !e.cancelled&&s.config.locations?.[e.place]&&townAt(s.config,e.place)===townOf(s.config,s.config.cast[id]));
}
function free(s,id,at){
 const p=s.people[id],time=p.life.meeting?.time;
 return !conflicts(p,at-15,at+36)&&!(p.dismissed?.until>at)&&!participating(s,id,at)&&
   !(p.visit?.since<at+30&&p.visit.until>at)&&!(time!=null&&Math.abs(time-at)<45)&&
   !(s.scene?.guests?.includes(id)&&s.scene.until>at)&&!(s.trip?.id===id&&s.trip.due>at)&&
   !p.promises?.some(pr=>pr.by==='npc'&&pr.status==='open'&&Math.abs(pr.scheduledAt-at)<35);
}
const intimate=t=>t?.quiet||['enemies','ex'].includes(t?.kind);
function canHost(s,id,at){
 const p=s.people[id];
 return free(s,id,at)&&p.life.energy>=22&&p.life.connections&&
    !s.community.gatherings.some(e=>e.guests.includes(id)&&Math.abs(e.at-at)<day);
}
function plan(s,activity,here){
 const h=live(s),dayStart=s.time-s.time%day;
 const slots=[1125,1170,1220],first=hash(s,'hour')%3;
 const hours=slots.map((_,i)=>dayStart+slots[(i+first)%slots.length]);
 if(!s.config.atlas||h.gatherings.some(e=>hours.includes(e.at)))return;
 const options=[];
 for(const [id,p] of Object.entries(s.people)){
   const at=hours.find(t=>canHost(s,id,t));
   if(!at||s.config.cast[id].routine==='late'||p.life.energy<32)continue;
   const c=s.config.cast[id],town=townOf(s.config,c),roll=hash(s,'meeting:'+id);
   const special=p.met&&knownToPlayer(p)&&!p.spaceRequested&&p.anger<10&&p.trust>=50&&
      lifeEntries(s,id).some(e=>e.kind==='birthday'&&due(e,s.time));
   if(!special&&h.lastOuting!=null&&s.time-h.lastOuting<2*day)continue;
   const friends=Object.entries(p.life.connections).filter(([other,r])=>{
      if(!s.people[other]||r.stage<1||intimate(p.castTies?.[other])||score(s,id,other)<44||!together(s,id,other)||
         s.config.cast[other].routine==='late'||s.people[other].life.energy<20||!free(s,other,at)||
         h.ties.some(t=>t.key===pair(id,other)&&t.rival))return false;
      return true;
   }).map(([other,r])=>({id:other,family:kin(p.castTies?.[other]?.kind),
        rank:score(s,id,other)+Math.min(10,r.stage*3)+hash(s,id+'/'+other)%25})).sort((a,b)=>b.rank-a.rank);
   if(!friends.length)continue;
   const family=friends.filter(f=>f.family);
   const kind=special?'party':family.length&&roll%3===0?'family':'friends';
   const invitees=kind==='family'?family:friends;
   const group=[id];
   for(const f of invitees){
      if(group.length>=3+roll%3)break;
      if(group.some(g=>intimate(s.people[g].castTies?.[f.id])||h.ties.some(t=>t.key===pair(g,f.id)&&t.rival)))continue;
      group.push(f.id);
   }
   if(group.length<2)continue;
   const roles=kind==='family'||special?['tavern','park']:roll%2?['park','tavern']:['tavern','park'];
   const place=roles.map(k=>roleKey(s.config,k,town)).find(Boolean);
   if(!place)continue;
   const desire=(special?150:0)+roll%38+(c.goal==='social'?20:0)+Math.round(p.life.energy/4)+group.length*5+
      (/calling a friend|quality time/i.test([c.temperament?.habit,c.temperament?.care].join(' '))?14:0);
   if(desire<54)continue;
   const accessible=here.includes(id)||hasNumber(s,id);
   if(special&&!accessible)continue;
   const invited=!!(accessible&&p.met&&knownToPlayer(p)&&!p.spaceRequested&&p.anger<10&&p.trust>=50&&
      (special||kind==='family'&&p.relation==='family'||kind==='friends'&&(roll%4===0||p.dating)));
   const activityTitle=kind==='party'?'A small celebration':kind==='family'?'A family meal':placeKind(s.config,place)==='park'?
      'An evening walk':modernWorld(s.config.preset)?'Dinner together':'Supper together';
   options.push({host:id,guests:group,place,kind,at,until:at+30,title:activityTitle,invited,desire});
 }
 const picked=options.sort((a,b)=>b.desire-a.desire)[0];
 if(!picked)return;
 const {desire,...event}=picked;
 event.id=++h.seq;event.made=s.time;
 h.gatherings.push(event);h.lastOuting=s.time;
 return event;
}

function hold(s,g,arrived,visible,add,memory){
 g.attended=arrived;
 if(!arrived.includes(g.host)||arrived.length<2){
   g.cancelled=true;
   const words=name(s,g.host)+' had to postpone the outing at '+placeName(s,g.place)+'.';
   tell(s,'appointment',g.guests,words,{place:g.place,visible:g.invited||visible});
   for(const id of g.guests)memory(s,id,'Our outing at '+placeName(s,g.place)+' fell through.','private',g.place);
   if(g.invited||visible)add(s,'event',words,{literal:true});
   return;
 }
 const guests=arrived.filter(id=>id!==g.host),host=name(s,g.host);
 const words=host+' met '+guests.map(k=>name(s,k)).join(' and ')+' for '+g.title.toLowerCase()+' at '+placeName(s,g.place)+'.';
 tell(s,g.kind,arrived,words,{place:g.place,visible});
 if(visible)add(s,'narrator',words,{literal:true,ambient:true});
 for(const id of arrived){
   memory(s,id,words,'private',g.place);
   const p=s.people[id];p.life.energy=Math.max(0,p.life.energy-3);
   if(g.kind==='party')keepMilestone(s,id,'happy','A small celebration with '+arrived.filter(x=>x!==id).map(k=>name(s,k)).join(' and ')+'.');
 }
 for(let i=0;i<arrived.length;i++)for(const b of arrived.slice(i+1)){
    const a=arrived[i],newPair=!s.people[a].life.connections?.[b];
    for(const [id,other] of [[a,b],[b,a]]){
       const life=s.people[id].life;
       life.contacts[other]=Math.min(100,(life.contacts[other]??35)+(newPair?2:4));
    }
    const milestone=peerExchange(s,a,b,3);
    considerPair(s,a,b,3,g.place,visible,milestone,'outing');
    if(newPair&&a!==g.host&&b!==g.host){
       const text=host+' introduced '+name(s,a)+' to '+name(s,b)+'.';
       tell(s,'introduction',[g.host,a,b],text,{place:g.place,visible});
       for(const id of [g.host,a,b])memory(s,id,text,'private',g.place);
       if(visible)add(s,'event',text,{literal:true});
    }
 }
}
const currentJob=(s,id)=>live(s).careers[id]??={shifts:0,rank:0};
export function workDone(s,id,goal){
 if(!active(s)||!s.config.atlas||!['income','duty'].includes(goal))return;
 const job=currentJob(s,id);
 if(job.last!=null&&Math.floor(s.time/day)===Math.floor(job.last/day))return;
 job.last=s.time;job.shifts++;
 if(job.shop&&s.config.cast[id].base===job.shop&&placeKind(s.config,job.shop)==='market'){
    const earned=2+hash(s,'business:'+id)%4;
    s.people[id].life.money+=earned;job.profit=(job.profit||0)+earned;
 }
}
function nextRole(cfg,c){
 const modern=modernWorld(cfg.preset);
 if(/lead |senior |master |owner|head |research assistant|apprentice scholar/i.test(c.role))return;
 if(/student|classmate|pupil/i.test(c.role))return modern?'Student research assistant':'Apprentice scholar';
 if(/apprentice|trainee|assistant|junior/i.test(c.role))return (c.role.replace(/apprentice|trainee|assistant|junior/i,'').trim()||'Craft specialist').slice(0,48);
 return ((modern?'Senior ':'Master ')+c.role).trim().slice(0,48);
}
function offer(s,id,fields){
 const h=live(s);
 if(h.ideas.length>=14||h.ideas.some(e=>e.id===id||fields.partner&&e.id===fields.partner||e.partner===id))return;
 h.ideas.unshift({key:++h.seq,id,at:s.time,...fields});
}
function proposals(s){
 const h=live(s);
 if(!s.config.atlas||!s.lifeOptions.changes)return;
 h.ideas=h.ideas.filter(e=>s.time-e.at<21*day&&s.config.cast[e.id]&&(!e.partner||s.people[e.id].life.partnerId===e.partner));
 for(const [id,p] of Object.entries(s.people)){
   const c=s.config.cast[id],job=h.careers[id],other=p.life.partnerId;
   if(!c)continue;
   if(other&&id<other&&together(s,id,other)){
     const link=p.life.connections[other],a=homeOf(s.config,id),b=homeOf(s.config,other);
     const wants=link.stage>=6||link.stage===5&&s.time-link.since>60*day;
     if(wants&&s.time-link.since>=7*day&&score(s,id,other)>=65&&(!a||a!==b)&&
         a!==playerHome(s.config)&&b!==playerHome(s.config)&&s.time-(h.careers[id]?.housing??-Infinity)>60*day)
       offer(s,id,{type:'move',partner:other,home:a||b||null,reason:'A committed couple with a history of spending time together.'});
     if(link.stage===7&&s.time-link.since>=21*day&&s.time-(h.careers[id]?.reunion??-Infinity)>100*day&&
         !Object.values(p.castTies||{}).some(t=>kin(t.kind))&&Object.keys(s.people).length<64)
       offer(s,id,{type:'family',partner:other,reason:'A chance to introduce an adult relative after the wedding.'});
   }
   if(!job||job.shop||job.shifts<7||s.time-(job.review??-Infinity)<21*day||s.time-h.start<7*day)continue;
   const interest=/business|shop|trade|merchant|market|baker|cook|artisan/i.test([c.temperament?.ambition,c.role,c.interest].join(' '));
   if(interest&&job.shifts>=12&&p.life.money>=42&&!p.life.loan&&c.goal!=='rest'){
      const market=(c.name.split(' ')[0].replace(/[^\p{L}\p{N}-]/gu,'').slice(0,25)||'Local')+
        (/cook|baker|chef|food/i.test(c.role)?'’s Bakehouse':'’s Workshop');
      offer(s,id,{type:'business',market,role:c.role,reason:'They have the experience and savings for a shop of their own.'});
   }else if(!job.rank){
      const role=nextRole(s.config,c),goal=c.goal==='duty'||/master|recognition|career|success/i.test(c.temperament?.ambition);
      const completed=p.life.decisions?.finished||0;
      const threshold=(goal?17:c.goal==='income'?28:45)+seedOf(id+'-'+s.config.populationSeed)%8;
      if(role&&role!==c.role&&job.shifts>=threshold&&completed>=2)
        offer(s,id,{type:'career',role:c.role,next:role,reason:job.shifts+' completed work or study days and '+completed+' finished projects.'});
   }
 }
}
export function stepCommunity(s,activity,here,add,memory,witness){
 if(!active(s)||!s.config.atlas)return;
 const m=s.time%day,h=live(s);
 if(m===0){
    h.gatherings=h.gatherings.filter(e=>e.until>s.time&&!!s.config.locations[e.place]);
    proposals(s);
 }
 if(m===750){
    const g=plan(s,activity,here);
    if(g?.invited){
       const text=name(s,g.host)+' invites you to join them at '+placeName(s,g.place)+' · '+dayTime(g.at)+'.';
       add(s,'event',text,{literal:true});
    }
 }
 if([1125,1170,1220].includes(m)){
   for(const e of h.gatherings)if(e.at===s.time&&!e.attended&&!e.cancelled){
     const arrived=e.guests.filter(id=>free(s,id,e.at)&&s.phone?.active?.id!==id&&
       s.trip?.id!==id&&activity(id,s.time,s)[1]===e.place);
     const visible=!!(witness&&!s.trip&&s.place===e.place&&(s.room||'main')==='main'&&arrived.some(id=>here.includes(id)));
     hold(s,e,arrived,visible,add,memory);
   }
 }
}
export function gatherReply(s,key,join){
 const e=s.community?.gatherings.find(e=>e.id===key&&e.invited&&!e.cancelled&&e.until>s.time);
 if(!e||!active(s))throw Error('That invitation has expired.');
 e.rsvp=join?'going':'pass';
}
export function communityContext(s,r,privateTurn){
 const h=s.community;
 if(!active(s)||!h)return;
 const id=r.id,guard=user=>privateTurn||!s.people[id].castTies?.[user]?.quiet;
 const plans=h.gatherings.filter(e=>e.guests.includes(id)&&(!e.attended||e.attended.includes(id))&&e.until>s.time&&!e.cancelled&&
   (privateTurn||e.invited)&&e.guests.every(guard)).map(e=>({
      when:dayTime(e.at),venue:placeName(s,e.place),title:e.title,host:name(s,e.host),
      with:e.guests.filter(g=>g!==id).map(g=>name(s,g)),player:e.invited?e.rsvp||'invited':'no invitation'
   }));
 const relevant=/\b(?:friend|family|plans|work|week|business|evening|day|new|how have you been|news|last night|yesterday|what happened)\b/i.test(r.input)||r.initiative;
 const events=h.events.filter(e=>e.actors.includes(id)&&s.time-e.time<14*day&&e.actors.every(guard)&&
   (privateTurn||e.seen&&!e.quiet)&&(relevant||e.actors.some(a=>a!==id&&r.input?.toLowerCase().includes(name(s,a).toLowerCase()))))
   .slice(0,2).map(e=>({when:dayTime(e.time),event:e.text}));
 const views=h.ties.filter(t=>t.rival&&t.actors.includes(id)&&(privateTurn||!t.quiet)).slice(0,2)
    .map(t=>({name:name(s,t.actors.find(w=>w!==id)),feeling:'A competitive relationship. No reason to start a fight.'}));
 if(plans.length||events.length||views.length)return {plans,events,views};
}
export function removeCommunityPlace(s,key){
 const h=s.community;if(!h)return;
 h.gatherings=h.gatherings.filter(e=>e.place!==key);
 h.ideas=h.ideas.filter(e=>e.home!==key);
 for(const e of h.events)if(e.place===key)delete e.place;
 for(const job of Object.values(h.careers))if(job.shop===key)delete job.shop;
}

export function decideChange(s,key,accept,add,memory){
 const h=s.community,e=h?.ideas.find(i=>i.key===key);
 if(!active(s)||!s.lifeOptions.changes||!e||!s.config.cast[e.id])throw Error('This decision is no longer pending.');
 const {id,partner}=e,p=s.people[id],job=currentJob(s,id),c=s.config.cast[id];
 const ids=partner?[id,partner]:[id];
 let cfg=s.config,place,line;
 if(accept){
   const town=townOf(cfg,c),card={...c};
   if(e.type==='move'){
     if(p.life.partnerId!==partner||!together(s,id,partner)||score(s,id,partner)<60||
         ids.some(k=>homeOf(cfg,k)===playerHome(cfg)))throw Error('Their housing or relationship has changed. Check the household first.');
     place=e.home;
     if(place&&(!residence(cfg,place)||townAt(cfg,place)!==town||
        !ids.some(k=>homeOf(cfg,k)===place)))throw Error('Their original home is no longer available.');
     if(!place){
       const title=ids.map(k=>name(s,k).split(' ')[0].replace(/[^\p{L}\p{N}-]/gu,'').slice(0,18)).join(' and ')+
          (modernWorld(cfg.preset)?'’s apartment':'’s cottage');
       const next=registerSite(cfg,{kind:modernWorld(cfg.preset)?'apartment':'home',name:title},town);
       if(next.cfg===cfg)throw Error('There is already a place by that name. Assign their home in Places instead.');
       cfg=next.cfg;place=next.key;
     }
     const cast={...cfg.cast};
     for(const k of ids)cast[k]=moveIn(cast[k],place,playerHome(cfg));
     cfg={...cfg,cast};
     line=name(s,id)+' and '+name(s,partner)+' moved into '+placeName({config:cfg},place)+' together.';
   }else if(e.type==='career'||e.type==='business'){
     if(e.role!==c.role)throw Error('Their job changed in the meantime. Decline this older proposal.');
     if(e.type==='business'){
       if(p.life.loan||p.life.money<42)throw Error('They need enough savings to open a shop and keep a reserve.');
       const next=registerSite(cfg,{kind:'market',name:e.market},town);
       if(next.cfg===cfg)throw Error('That shop name is already in use.');
       cfg=next.cfg;place=next.key;
       p.life.money-=30;job.shop=place;
       card.base=place;card.role='Shop owner';card.goal='duty';
       line=c.name+' opened '+e.market+'.';
     }else{
       card.role=e.next;job.rank++;
       line=c.name+' took on a new role as '+e.next+'.';
     }
     cfg={...cfg,cast:{...cfg.cast,[id]:card}};
   }else throw Error('Use the family editor to introduce a relative.');
   s.config=cfg;
   const quiet=!!(partner&&p.castTies?.[partner]?.quiet);
   tell(s,e.type,ids,line,{place,visible:false,quiet});
   for(const k of ids){
      memory(s,k,line,'private',place||null);
      keepMilestone(s,k,'milestone',line);
   }
 }
 job[e.type==='move'?'housing':e.type==='family'?'reunion':'review']=s.time;
 h.ideas=h.ideas.filter(i=>i.key!==key);
 return accept?ids:[];
}
export function validCommunity(s,actor){
 const h=s.community;
 if(!h)return h==null;
 const array=(a,n,fn)=>Array.isArray(a)&&a.length<=n&&a.every(fn);
 const safe=(t,n)=>typeof t==='string'&&t.length<=n;
 const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=s.time;
 const set=a=>array(a,6,actor)&&!!a.length&&new Set(a).size===a.length;
 const key=v=>Number.isSafeInteger(v)&&v>0&&v<=h.seq;
 const counter=v=>Number.isSafeInteger(v)&&v>=0;
 const place=k=>typeof k==='string'&&Object.hasOwn(s.config.locations||{},k);
 if(!time(h.start)||!counter(h.seq)||h.lastOuting!=null&&!time(h.lastOuting)||
   !h.careers||typeof h.careers!=='object'||Array.isArray(h.careers))return false;
 return array(h.events,eventLimit,e=>e&&key(e.id)&&time(e.time)&&Object.hasOwn(eventNames,e.type)&&set(e.actors)&&
     safe(e.text,410)&&typeof e.seen==='boolean'&&typeof e.quiet==='boolean'&&(e.where==null||safe(e.where,95)))&&
  array(h.ties,120,t=>t&&set(t.actors)&&t.actors.length===2&&t.key===pair(...t.actors)&&time(t.at)&&counter(t.failures)&&counter(t.positives)&&typeof t.rival==='boolean')&&
  array(h.ideas,14,e=>e&&key(e.key)&&time(e.at)&&actor(e.id)&&['move','career','business','family'].includes(e.type)&&
    safe(e.reason,250)&&(e.type==='move'||e.type==='family'?actor(e.partner)&&e.partner!==e.id&&(e.home==null||place(e.home)):
     safe(e.role,160)&&safe(e.type==='business'?e.market:e.next,64)))&&
  array(h.gatherings,10,e=>e&&key(e.id)&&time(e.made)&&set(e.guests)&&e.guests.includes(e.host)&&safe(e.title,160)&&
     place(e.place)&&Number.isSafeInteger(e.at)&&e.at>=e.made&&e.at<=s.time+day&&e.until===e.at+30&&
     ['party','family','friends'].includes(e.kind)&&typeof e.invited==='boolean'&&
     (e.attended==null||array(e.attended,6,id=>e.guests.includes(id)))&&(e.rsvp==null||['going','pass'].includes(e.rsvp)))&&
  Object.entries(h.careers).every(([id,job])=>actor(id)&&job&&counter(job.shifts)&&counter(job.rank)&&
    (job.shop==null||place(job.shop))&&(job.profit==null||counter(job.profit))&&
    ['housing','review','reunion','last'].every(k=>job[k]==null||time(job[k])));
}
