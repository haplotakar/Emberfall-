import {diceFor,sexOf,seedOf,familyOrder} from './names.js';
import {modernWorld} from './regions.js';
import {generateRelative,generateAcquaintance,familyCards,roleTitle} from './family.js';
import {yearLimit,generatePast} from './shared-past.js';
import {worldKey,linksOf,withLinks,validateLinks,isPartner,related,copyLinks,scenePair} from './cast-links.js';
import {castLimit,defaultCard,addCast} from './world-cast.js';
import {nextId} from './encounters.js';
import {townOf,local} from './locality.js';
import {homeOf,moveIn} from './residences.js';
import {roleKey,playerHome} from './map.js';
import {houseMember} from './family-homes.js';

// Only create the part of the graph the director asked for. The generator
// has no recursion. Running it again completes missing roles, never clones
// a family or overwrites a connection that has progressed in play.
export const circleDefaults={parents:'both',married:true,siblings:1,contacts:4,reuse:true,home:'family'};
const ties=(row,key)=>row.from===key||row.to===key;
const other=(row,key)=>row.from===key?row.to:row.from;
const label=(c,f,m,any)=>sexOf(c)==='Female'?f:sexOf(c)==='Male'?m:any;
const parent=c=>label(c,'Mother','Father','Parent');
const child=c=>label(c,'daughter','son','child');
const sibling=c=>label(c,'Sister','Brother','Sibling');
const relativeLabel=word=>'my '+word.toLowerCase();
const pair=(x,y)=>JSON.stringify([x,y].sort());
const peerKinds=['childhood','best','friends','coworkers','classmates','neighbors','familiar','guild','allies'];
const socialLabels={best:'Best friend',friends:'Friend',familiar:'Acquaintance',childhood:'Childhood friend',
   coworkers:'Coworker',classmates:'Classmate',neighbors:'Neighbor',allies:'Ally',guild:'Guildmate'};
const gatherings=[
 ['A sudden shower caught everyone at the market. They crowded beneath a single awning until the stalls reopened.',
  ['I had the driest spot, so I held everyone’s bags.','I was the one who suggested making a run for it.','I remember a line of raindrops falling straight down my collar.','I kept trying to count the people under that tiny roof.']],
 ['They made dumplings for a gathering. Someone slipped an extra spicy one onto the serving plate.',
  ['I spotted the crooked fold that gave it away.','I volunteered to fetch more water.','I can still hear the laughter from the kitchen.','I was too busy rolling the dough to see who did it.']],
 ['A breeze carried a paper lantern into the branches. Everybody had a different idea for getting it down.',
  ['I found a long stick and tied a hook to it.','I was convinced it would come down on its own.','I kept watch for the next gust.','I could just reach the lowest branch on tiptoe.']],
 ['They tried to finish a board game before dinner. The last move took so long that the food went cold.',
  ['I remember hiding my grin behind my hand.','I kept track of the turns on a napkin.','I was starting to regret asking for one more round.','I had already worked out how to win next time.']]
];
// Never republish an authored interest, background or private note.
const confidences=['kept a note I wrote on a bad day.','is trying to perfect a secret recipe.',
 'found a peaceful bench on a favorite walking route.','sets aside one day a week for a personal project.',
 'still carries a keepsake from a trip.','once paid for a stranger’s meal without telling anyone else.',
 'used to practice introductions in a mirror.','finds it easier to apologize in writing.',
 'can tell the weather by the smell of the wind.','has a habit of naming the neighborhood cats.'];
const detail=(owner,peer)=>'I remember that '+peer.name+' '+confidences[seedOf(owner.worldKey+peer.worldKey)%confidences.length];

function newHistory(cfg,anchor,person,entry,settings){
 const wish=settings.known?.[entry.slot];
 const mine=anchor.worldKey==='player';
 const household=mine&&entry.group==='family';
 const through=!mine&&entry.group==='family'&&entry.parent;
 const limit=Math.min(yearLimit(person,cfg.player),through?anchor.age:99999);
 const years=wish?.years??(household?limit:mine?Math.min(3,limit):Math.min(limit,anchor.playerPast?.years??(through?3:1)));
 const relation=household?'family':mine?(['friends','best'].includes(entry.kind)?'friend':'familiar'):wish?.relation||'stranger';
 if(!household&&!['stranger','familiar','friend'].includes(relation))throw Error('Check how you know '+person.name+'.');
 Object.assign(entry,{years,limit});
 person.relation=relation;
 person.history='';person.sharedNumber=false;
 if(relation==='stranger')return;
 if(!Number.isInteger(years)||years<0||years>limit)throw Error('Enter 0 to '+limit+' years for '+person.name+'.');
 if(household)person.playerFamily=entry.label;
 person.history=mine?person.name+' is your '+entry.label.toLowerCase()+'.':
    'You know '+person.name+' as '+anchor.name+'’s '+entry.label.toLowerCase()+'.';
 const kind=through?'friendParent':household?entry.parent?'parent':'siblings':mine?entry.kind:relation;
 person.playerPast=generatePast(cfg,cfg.player,person,years,kind,person.worldKey,through?anchor:null);
}

export function planCircle(cfg,key,options={},live=null){
 const settings={...circleDefaults,...options};
 const cards=familyCards(cfg),old=linksOf(cards),lookup=new Map(cards.map(c=>[c.worldKey,c]));
 const ids=new Map(Object.entries(cfg.cast).map(([id,c])=>[worldKey(id,c),id]));
 const personal=key==='player';
 const anchor=personal?{...cfg.player,worldKey:key}:lookup.get(key);
 if(personal)ids.set(key,'player');
 if(!anchor||!anchor.name.trim())throw Error('Choose a named character first.');
 const town=townOf(cfg,anchor),seed=String(settings.seed||seedOf(key+'|'+cards.length));
 const rng=diceFor([key,seed].join('|')),coin=()=>rng()<.5;
 const view={...cfg,cast:{...cfg.cast}},space=castLimit-cards.length;
 const members=[],added=[],links=[],notes=[],pairs=new Set(old.map(t=>pair(t.from,t.to)));
 if(live)for(const [id,p] of Object.entries(live.people)){
    for(const peer of Object.keys(p.life.connections||{}))pairs.add(pair(worldKey(id,cfg.cast[id]),worldKey(peer,cfg.cast[peer])));
 }
 const occupied=(a,b)=>pairs.has(pair(a.worldKey,b.worldKey));
 const remembered=old.filter(t=>ties(t,key));
 if(personal)for(const c of cards){
    if(settings.allowed&&!settings.allowed.has(c.worldKey))continue;
    const role=c.playerFamily?.toLowerCase()||'';
    const kind=c.relation==='family'?/^(?:(?:adoptive |step)?(?:mother|father)|parent)$/.test(role)?'parent':
       /^(brother|sister|sibling)$/.test(role)?'siblings':null:
       c.relation==='friend'?'friends':c.relation==='familiar'?'familiar':null;
    if(kind)remembered.push({from:c.worldKey,to:key,kind});
 }
 const quiet=new Set(old.filter(t=>t.quiet).flatMap(t=>[t.from,t.to]).filter(k=>k!==key));
 const parents=remembered.filter(t=>t.kind==='parent'&&t.to===key).map(t=>lookup.get(t.from));
 const siblings=remembered.filter(t=>t.kind==='siblings').map(t=>lookup.get(other(t,key)));
 const peers=remembered.filter(t=>peerKinds.includes(t.kind)&&!t.quiet&&!quiet.has(other(t,key))).map(t=>lookup.get(other(t,key)));
 const created=c=>added.includes(c);
 const remember=(card,group,label)=>members.push({card,label,group,existing:true});
 for(const c of parents)remember(c,'family',parent(c));
 for(const c of siblings)remember(c,'family',sibling(c));
 for(const c of peers)remember(c,'social',socialLabels[remembered.find(t=>ties(t,c.worldKey)).kind]);
 const house=parents.filter(c=>!quiet.has(c.worldKey)).map(c=>homeOf(cfg,ids.get(c.worldKey))).find(Boolean);
 const atHome=homeOf(cfg,ids.get(key));
 const destination=settings.home==='same'?atHome:settings.home==='family'?house:'';
 const root=(familyOrder(cfg,anchor)?.family||anchor.name.trim()).slice(0,44)+' family home';
 const existingNames=new Set(Object.values(cfg.locations).map(x=>x.toLowerCase()));
 let unique=root;
 for(let i=2;existingNames.has(unique.toLowerCase());i++)unique=root+' '+i;
 const houseName=(settings.houseName??unique).trim();
 const makeHouse=cfg.atlas&&settings.home==='family'&&!destination;
 const household={id:'circle-'+seed+'-home',kind:'home',name:houseName,description:''};
 let missing=0;
 const add=(slot,role,asParent=false,maxAge=99999,minAge=18)=>{
    if(added.length>=space){missing++;return;}
    const relative=slot.startsWith('parent')||slot.startsWith('sibling');
    const id='circle-'+seed+'-'+slot;
    if(lookup.has(id))throw Error('Choose another group to avoid duplicate identities.');
    const gender=coin()?'Female':'Male';
    let c;
    for(let i=0;i<64;i++){
       const option=id+(i?'|'+i:'');
       c=relative?generateRelative(view,anchor,role,id,option):generateAcquaintance(view,anchor,gender,id,option);
       if(!settings.reserved?.has(c.name.toLowerCase()))break;
       c=null;
    }
    if(!c)throw Error('Names overlap with the current story. Reuse an existing character instead.');
    if(!c.name)throw Error('Try another set of names.');
    c.age=Math.min(maxAge,Math.max(minAge,c.age));
    if(c.age<23&&modernWorld(cfg.preset)&&/^(Accountant|Architect|Nurse|Café owner|Music teacher)$/.test(c.role))
       c.role=coin()?'University student':'Café assistant';
    c.base=roleKey(cfg,'work',town)||'';
    if(town!==local)c.town=town;
    if(relative&&destination)c=moveIn(c,destination,playerHome(cfg));
    else if(relative&&makeHouse){
       if(!houseName||houseName.length>64)throw Error('Give the family home a name of up to 64 characters.');
       c.homePlan={...household};
    }
    if(!relative&&role==='coworkers'&&anchor.base)c.base=anchor.base;
    const entry={card:c,slot,kind:role,group:relative?'family':'social',label:relative?roleTitle(role):socialLabels[role],parent:asParent};
    newHistory(cfg,anchor,c,entry,settings);
    view.cast[nextId(view)]=c;
    lookup.set(id,c);
    members.push(entry);added.push(c);
    return c;
 };
 const filled=new Set(parents.map(c=>parent(c).toLowerCase()));
 const oldest=Math.max(anchor.age,...siblings.map(c=>c.age));
 const roles=settings.parents==='both'?['mother','father']:settings.parents==='none'?[]:[settings.parents];
 for(const role of roles){
    if(parents.length>=2||filled.has(role))continue;
    if(oldest+18>99999){notes.push('Age limits prevent creating a parent.');break;}
    const c=add('parent-'+role,role,true,99999,oldest+18);
    if(c)parents.push(c);
 }
 const oldestSibling=Math.min(99999,...parents.map(c=>c.age-18));
 const totalSiblings=Math.max(0,Math.min(3,Math.floor(settings.siblings)));
 for(let i=siblings.length;i<totalSiblings;i++){
    if(oldestSibling<18){notes.push('Check the parents’ ages before adding siblings.');break;}
    const c=add('sibling-'+i,coin()?'sister':'brother',false,oldestSibling);
    if(c)siblings.push(c);
 }
 const family=[anchor,...parents,...siblings];
 const total=Math.max(0,Math.min(6,Math.floor(settings.contacts)));
 const city=modernWorld(cfg.preset);
 const kinds=['best','friends',city?'coworkers':'guild','familiar','neighbors','friends'];
 // Overlap with an existing social circle is explicit in the preview.
 // Do not treat matching surnames, secrets or an existing rivalry as a tie.
 if(!personal&&settings.reuse&&peers.length<total){
    const possible=cards.filter(c=>!c.unavailableForMarriage&&(!settings.allowed||settings.allowed.has(c.worldKey))&&!family.includes(c)&&!occupied(anchor,c)&&!quiet.has(c.worldKey)&&
      townOf(cfg,c)===town&&Math.abs(c.age-anchor.age)<=10&&
      !related(old,key,c.worldKey)&&!c.storyEnemy&&c.relation!=='rival'&&c.relation!=='ex');
    if(possible.length){
       const c=possible[Math.floor(rng()*possible.length)];
       peers.push(c);remember(c,'social','Friend');
    }
 }
 for(let i=peers.length;i<total;i++){
    const c=add('friend-'+i,kinds[i]);
    if(c)peers.push(c);
 }
 const occasion=gatherings[seedOf(seed+'-supper')%gatherings.length];
 const social=peers.slice(0,total);
 const guests=[anchor,...parents,...siblings,social[0]].filter(c=>c&&!quiet.has(c.worldKey)).slice(0,7);
 const familyStory=(a,b,past)=>{
    const [text,voices]=occasion;
    const views=[a,b].map(c=>{
       const index=guests.indexOf(c);
       return index<voices.length?voices[index]:'I still think of '+anchor.name+' whenever I tell this story. '+voices[index%voices.length];
    });
    const people=guests.map(c=>c.name).join(', ');
    const names=people.length<154?'At a gathering with '+people+', ':'';
    const memory={ago:0,text:names?names+text[0].toLowerCase()+text.slice(1):text,views};
    // Keep all authored and generated milestones. Adding this recollection
    // may put two events in the same year, which the editor supports.
    if(past.events.length<12)past.events.push(memory);
 };
 function connect(a,b,kind,years,extra={}){
    if(!a||!b||a===b||occupied(a,b)||quiet.has(a.worldKey)||quiet.has(b.worldKey))return;
    if(!created(a)&&!created(b)&&!settings.reuse)return;
    if(personal&&(a===anchor||b===anchor)){
       const peer=a===anchor?b:a;
       if(created(peer)&&guests.includes(peer)&&peer.playerPast)familyStory(anchor,peer,peer.playerPast);
       return;
    }
    const from=a.worldKey,to=b.worldKey,through=extra.through;
    years=Math.max(0,Math.min(years,yearLimit(a,b),through?.age??99999));
    const past=generatePast(cfg,a,b,years,kind,seed+from+to,through);
    if(guests.includes(a)&&guests.includes(b)&&kind!=='married')familyStory(a,b,past);
    const addNote=!['familiar','neighbors'].includes(kind);
    const row={from,to,kind,shared:through?a.name+' knows '+b.name+' through '+through.name+'.':'',
       knows:addNote&&created(b)?detail(a,b):'',knownBy:addNote&&created(a)?detail(b,a):'',quiet:false,past};
    if(extra.roles)row.familyRoles=extra.roles.map(relativeLabel);
    pairs.add(pair(from,to));links.push(row);
    return row;
 }
 const [one,two]=parents;
 if(settings.married&&one&&two&&!occupied(one,two)&&(created(one)||created(two))){
    const available=c=>!c.unavailableForMarriage&&c.relation!=='partner'&&!old.some(t=>ties(t,c.worldKey)&&isPartner(t.kind));
    if(available(one)&&available(two)&&!related(old,one.worldKey,two.worldKey))
       connect(one,two,'married',Math.min(Math.max(oldest,...siblings.map(c=>c.age))+2,yearLimit(one,two)-18));
    else notes.push('An existing commitment or family link rules out a marriage.');
 }
 const children=[anchor,...siblings];
 for(const p of parents)for(const c of children){
    if(p.age>=c.age+18)connect(p,c,'parent',c.age,{roles:[child(c),parent(p)]});
 }
 for(const [i,a] of children.entries())for(const b of children.slice(i+1)){
    connect(a,b,'siblings',yearLimit(a,b),{roles:[sibling(b),sibling(a)]});
 }
 for(const [i,c] of social.entries()){
    const kind=created(c)?kinds[i]:'friends';
    const years=kind==='best'?Math.max(1,Math.min(15,yearLimit(anchor,c)-6)):kind==='familiar'?1:Math.min(5,Math.max(1,yearLimit(anchor,c)-18));
    connect(anchor,c,kind,years);
    if(i>0)connect(social[i-1],c,i%2?'friends':'familiar',Math.min(2,years));
    if(i===0){
       for(const p of parents)connect(c,p,'familiar',Math.min(years,6),{through:anchor});
       if(siblings.length)connect(c,siblings[0],'friends',Math.min(3,years));
    }else if(i===2&&siblings.length)connect(c,siblings[0],'familiar',1);
 }
 if(missing)notes.push('Cast limit reached. '+missing+' suggested '+(missing===1?'person was':'people were')+' left out.');
 if(!added.length&&!links.length)notes.push('These roles are already filled. Try a larger circle or another character.');
 const designs=added.map(c=>defaultCard(cfg,c));
 const result=validateLinks(withLinks([...cards,...designs],[...old,...links]),cfg.player);
 return {anchor,personal,added:designs,links,members,notes,cards:result,houseName:makeHouse&&designs.some(c=>c.homePlan)?houseName:'',atHome,existing:destination};
}

export function circleInWizard(cfg,plan){
 let next={...cfg,cast:Object.fromEntries(Object.entries(cfg.cast).map(([id,c])=>[id,{...c}]))};
 for(const design of plan.added){
    let {config,card}=houseMember(next,{...design});
    next=config;next.cast[nextId(next)]=card;
 }
 copyLinks(next,plan.cards);
 return next;
}
export function addCircle(s,plan){
 const next=addCast(s,plan.added.map(c=>({...c,sceneOnly:true})),plan.links,{existing:true});
 for(const link of plan.links){
    const [a,b]=scenePair(next,link);
    if(!next.people[a]?.castTies?.[b])throw Error('The cast has changed. Open the circle again before saving.');
 }
 return next;
}
