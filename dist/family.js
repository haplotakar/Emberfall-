import {extraPerson} from './settings.js';
import {completeLook,applyLook} from './appearance.js';
import {diceFor,nameIdeas,setGender,sexOf,seedOf,familyOrder,styleFor,localStyle} from './names.js';
import {pools} from './magic.js';
import {modernWorld} from './regions.js';
import {local,townAt,townOf,townInfo} from './locality.js';
import {isAddress,playerHome,roleKey} from './map.js';
import {moveIn} from './residences.js';
import {houseMember} from './family-homes.js';
import {defaultCard,addToScene,castLimit} from './world-cast.js';
import {familyConfig,worldKey,linksOf,withLinks,validateLinks} from './cast-links.js';
import {checkPast,yearLimit} from './shared-past.js';

// The title is always relative to the person whose profile was opened.
// A friend's mother starts as a stranger to the player unless explicitly linked.
const roles={
 wife:['Wife','Female','married','wife','husband',0],
 husband:['Husband','Male','married','wife','husband',0],
 mother:['Mother','Female','parent','daughter','son',18],
 father:['Father','Male','parent','daughter','son',18],
 sister:['Sister','Female','siblings','sister','brother',0],
 brother:['Brother','Male','siblings','sister','brother',0],
 daughter:['Daughter','Female','parent','mother','father',-18],
 son:['Son','Male','parent','mother','father',-18],
 aunt:['Aunt','Female','family','niece','nephew',0],
 uncle:['Uncle','Male','family','niece','nephew',0],
 cousinF:['Cousin','Female','cousins','cousin','cousin',0],
 cousinM:['Cousin','Male','cousins','cousin','cousin',0],
 grandmother:['Grandmother','Female','family','granddaughter','grandson',36],
 grandfather:['Grandfather','Male','family','granddaughter','grandson',36],
 niece:['Niece','Female','family','aunt','uncle',0],
 nephew:['Nephew','Male','family','aunt','uncle',0],
 adoptiveMother:['Adoptive mother','Female','parent','daughter','son',18],
 adoptiveFather:['Adoptive father','Male','parent','daughter','son',18],
 stepmother:['Stepmother','Female','parent','stepdaughter','stepson',18],
 stepfather:['Stepfather','Male','parent','stepdaughter','stepson',18]
};
export const roleTitle=role=>roles[role][0];
export const familyTypes=anchor=>Object.fromEntries(Object.entries(roles)
 .filter(([,r])=>r[5]>=0?anchor.age+r[5]<=99999:anchor.age+r[5]>=18)
 .map(([id,[label,gender]])=>[id,label==='Cousin'?label+' · '+gender:label]));
export const spouseRole=role=>roles[role]?.[2]==='married';
export const parentRole=role=>roles[role]?.[2]==='parent'&&roles[role][5]>0;
export function familyYears(anchor,member,role){
 const years=yearLimit(anchor,member);
 return spouseRole(role)?Math.min(40,Math.max(0,years-18)):role.startsWith('step')?Math.min(5,years):years;
}
export const familyCards=cfg=>Object.entries(cfg.cast).map(([id,c])=>({...c,worldKey:worldKey(id,c)}));
export const familyContacts={familiar:'Acquaintances',neighbors:'Neighbors',friends:'Friends',best:'Best friends',coworkers:'Coworkers',classmates:'Classmates',childhood:'Childhood friends',family:'Family',siblings:'Siblings',cousins:'Cousins',allies:'Allies',rivals:'Rivals'};
// The new relative may hold a different family role for a second person.
// For example, one woman can be both siblings’ mother and a coworker of a friend.
export function contactTypes(peer,member){
 const specific={};
 for(const [role,title] of Object.entries(familyTypes(peer))){
    const r=roles[role];
    if(r[1]!==sexOf(member)||r[5]>0&&member.age<peer.age+r[5]||r[5]<0&&member.age>peer.age+r[5])continue;
    specific['kin:'+role]=title+' of '+peer.name;
 }
 return {...familyContacts,...specific};
}
const playerRelation={familiar:'familiar',neighbors:'familiar',friends:'friend',best:'friend',coworkers:'familiar',classmates:'familiar',childhood:'friend',family:'family',siblings:'family',cousins:'family',allies:'ally',rivals:'rival'};
const profiles=[
 ['Gentle','Dandere','A careful listener who remembers tiny details. Gets stubborn when someone tries to solve a problem without asking first.','Do you want me to listen, or do you want an idea?','social'],
 ['Wry','Natural','Has a dry sense of humor and a weakness for harmless practical jokes. Avoids apologies until there is time to get the words right.','Well, that’s one way to fix a window.','rest'],
 ['Direct','Kuudere','Values plain answers and keeps a tidy calendar. Shows affection with small repairs and packed lunches.','I set a portion aside. There’s a clean spoon on the left.','duty'],
 ['Playful','Deredere','Goes all in on small celebrations. Talks fast when excited, then falls quiet at the first sign of bad news.','I know it’s a Tuesday. Since when did we need an excuse?','social'],
 ['Formal','Natural','Proud of a job done well. Patient with beginners, easily flustered by sincere praise.','Please, let me show you the part that took three tries.','income'],
 ['Natural','Natural','Loves a good puzzle and asks one question at a time. Collects odd facts and admits when a guess was wrong.','Hold on, go back a bit. Which door did you try first?','duty']
];
const modernRoles=['Florist','Baker','Librarian','Accountant','Architect','Music teacher','Tailor','Café owner','Nurse','Museum guide','Photographer'];
const fantasyRoles=['Apothecary','Cartographer','Scribe','Carpenter','Baker','Weaver','Gardener','Innkeeper','Herbalist','Glassblower','Bookbinder'];
const hobbies=['growing herbs','sketching birds','collecting recipes','restoring old books','singing folk songs','carving small animals','teaching board games','making kites','spotting constellations','mending pottery'];
export function generateAcquaintance(cfg,anchor,gender,key,seed=key){
 return buildPerson(cfg,anchor,gender==='Female'?'sister':'brother',key,seed,false);
}
export function generateRelative(cfg,anchor,role,key,seed=key){
 return buildPerson(cfg,anchor,role,key,seed,true);
}
function buildPerson(cfg,anchor,role,key,seed,relative){
 if(!Object.hasOwn(familyTypes(anchor),role))throw Error('Choose a family role that fits their ages.');
 const random=diceFor(seed+'|'+role),pick=items=>items[Math.floor(random()*items.length)];
 const [,gender,,,,gap]=roles[role];
 const [style,dere,personality,sample,goal]=pick(profiles);
 const offset=gap===36?46:gap===18?23:gap===-18?-30:
     ['aunt','uncle'].includes(role)?21:['niece','nephew'].includes(role)?-24:-5;
 const age=Math.min(99999,Math.max(18,Math.min(gap<0?anchor.age-18:99999,anchor.age+offset+Math.floor(random()*11))));
 const job=pick(modernWorld(cfg.preset)?modernRoles:fantasyRoles);
 // Never infer hidden ancestry, a disguised form, powers or secrets.
 const same=relative&&!spouseRole(role)&&!anchor.hidden&&!/^(step|adoptive)/.test(role);
 const species=same&&Object.hasOwn(pools,anchor.species)&&anchor.species!=='Custom'?anchor.species:'Human';
 const c={...extraPerson(0),worldKey:key,age,role:job,style,dere,personality,sample,goal,species,custom:true,
    maxMana:pools[species],mana:pools[species],portrait:'',route:gender==='Female'?'nia':'marcus',
    interest:pick(hobbies),routine:'day',week:'auto',resides:false};
 setGender(c,gender);
 const home=townOf(cfg,anchor);
 if(home!==local)c.town=home;
 const code=styleFor(cfg,c),variation=seedOf(seed+'|'+role+'|origin');
 const nameStyle=relative?code:localStyle(code,variation);
 const branch=/^(aunt|uncle|cousin|niece|nephew|step|grand)/.test(role);
 const sameFamily=relative&&(!branch||variation%3!==0)&&familyOrder(cfg,anchor,gender);
 const taken=new Set([cfg.player,...Object.values(cfg.cast)].map(x=>x.name.toLowerCase()));
 const options=nameIdeas(cfg,c,nameStyle,sameFamily?'firstOnly':'full',random,24);
 const match=given=>!sameFamily?given:sameFamily.first?sameFamily.family+' '+given:given+' '+sameFamily.family;
 c.name=options.map(match).find(x=>x.length<80&&!taken.has(x.toLowerCase()))||nameIdeas(cfg,c,nameStyle,'full',random,1)[0]||'';
 const hint={};
 if(same&&anchor.look){
    const trait=pick(['eyes','hair','face']);
    if(anchor.look[trait])hint[trait]=anchor.look[trait];
 }
 applyLook(c,completeLook(cfg,c,hint,random),true);
 return c;
}
export function checkRelative(anchor,card,role){
 const gap=roles[role]?.[5];
 if(!Object.hasOwn(familyTypes(anchor),role)||!Number.isInteger(card.age)||card.age<18||card.age>99999)
    throw Error('Choose an adult between 18 and 99,999.');
 if(gap>0&&card.age-anchor.age<gap)throw Error('Choose an age of at least '+(anchor.age+gap)+' for their '+roleTitle(role).toLowerCase()+'.');
 if(gap<0&&anchor.age-card.age<18)throw Error('Choose an age of at most '+(anchor.age-18)+' for their adult child.');
 if(!card.name.trim()||card.name.length>=80||!card.role.trim()||card.role.length>64||/sk-or-/i.test(card.name+card.role))
    throw Error('Give the character a name and an occupation.');
}
function kinship(anchor,role){
 const [label,,kind,female,male,gap]=roles[role];
 const inverse=sexOf(anchor)==='Female'?female:sexOf(anchor)==='Male'?male:kind==='parent'?(gap>0?'child':'parent'):kind==='siblings'?'sibling':'relative';
 return {kind,roles:['my '+label.toLowerCase(),'my '+inverse],flip:kind==='parent'&&gap>0};
}
// The editor holds each timeline in the order [existing person, newcomer].
// Parent links in the simulation are always [parent, grown child].
const flipNames=text=>text.replace(/\{([ab])\}/g,(_,key)=>key==='a'?'{b}':'{a}');
const flipPast=past=>past&&({...past,events:past.events.map(e=>({...e,text:flipNames(e.text),
 ...(e.views?{views:e.views.map(flipNames).reverse()}:{})}))});
export function familyDesign(cfg,{card,role,anchor,past,shared='',notes='',other=[],address='',name='',town=local,description=''}){
 const cards=familyCards(cfg),links=linksOf(cards),newLinks=[];
 if(cards.length>=castLimit)throw Error('This cast has reached 64 characters.');
 const people=new Map([['player',cfg.player],...cards.map(c=>[c.worldKey,c])]);
 if(!people.has(anchor)||people.has(card.worldKey))throw Error('Choose another character.');
 const person=people.get(anchor);
 checkRelative(person,card,role);
 const norm=x=>x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 if([...people.values()].some(c=>norm(c.name)===norm(card.name)))throw Error('That name is already in this world.');
 let member={...card,name:card.name.trim(),role:card.role.trim(),relation:'stranger',history:'',sharedNumber:false};
 const used=new Set();
 for(const edge of [{key:anchor,kind:'kin:'+role,past,shared,notes},...other]){
    const peer=people.get(edge.key);
    const through=anchor!=='player'&&parentRole(role)&&edge.kind==='friendParent';
    if(!peer||used.has(edge.key)||!through&&!Object.hasOwn(contactTypes(peer,member),edge.kind))
       throw Error('Choose a different person for each connection.');
    const as=edge.kind.startsWith('kin:')?edge.kind.slice(4):null;
    const kin=as?kinship(peer,as):null;
    if(kin?.kind==='married'&&peer.unavailableForMarriage)throw Error(peer.name+' already has a partner in this story.');
    used.add(edge.key);
    checkPast(edge.past,peer,member);
    if(edge.key==='player'){
       if(kin?.kind==='married')throw Error('Set your own spouse on the character’s relationship screen.');
       member.relation=through?'familiar':kin?'family':playerRelation[edge.kind];
       if(kin)member.playerFamily=roleTitle(as);
       member.history=edge.shared||(through?'You know '+member.name+' as '+person.name+'’s '+roleTitle(role).toLowerCase()+'.':'');
       if(edge.past)member.playerPast=structuredClone(edge.past);
       continue;
    }
    const flip=kin?.flip;
    const row={from:flip?member.worldKey:peer.worldKey,to:flip?peer.worldKey:member.worldKey,kind:through?'familiar':kin?.kind||edge.kind,
      shared:edge.shared||(through?peer.name+' knows '+member.name+' as '+person.name+'’s '+roleTitle(role).toLowerCase()+'.':''),knows:flip?edge.notes||'':'',knownBy:flip?'':edge.notes||'',quiet:!!edge.quiet};
    if(kin&&kin.kind!=='married')row.familyRoles=flip?kin.roles.slice().reverse():kin.roles;
    if(edge.past)row.past=flip?flipPast(edge.past):structuredClone(edge.past);
    newLinks.push(row);
 }
 if(address==='apartment'||address==='home:new'){
    if(!townInfo(cfg,town)&&town!==local)throw Error('Choose a town on the map.');
    member.homePlan={id:member.worldKey,name:name.trim(),kind:address==='apartment'?'apartment':'home',description};
 }else if(address){
    if(!isAddress(cfg,address))throw Error('Choose an address on the map.');
    member=moveIn(member,address,playerHome(cfg));
    town=townAt(cfg,address);
 }else town=townOf(cfg,person);
 if(town!==local)member.town=town;
 member.base=roleKey(cfg,'work',town)||'';
 const ready=houseMember(cfg,member);
 const design=defaultCard(ready.config,ready.card);
 const defaults=validateLinks(withLinks([...cards,design],[...links,...newLinks]),cfg.player);
 return {config:ready.config,card:ready.card,design:defaults.at(-1),cards:defaults,links:newLinks};
}
export function addRelative(s,options){
 const {design,cards}=familyDesign(familyConfig(s),options);
 return addToScene(s,{...design,sceneOnly:true},cards);
}

// A suggested family connection must follow an actual, public sibling or
// parent. Never infer one from a name, address or an undisclosed relationship.
export function suggestedFamily(cfg,anchor,role,member,skip=[]){
 if(anchor==='player'||!parentRole(role)&&!['sister','brother'].includes(role))return [];
 const cards=familyCards(cfg),lookup=new Map(cards.map(c=>[c.worldKey,c])),proposals=[];
 for(const t of linksOf(cards)){
    if(t.quiet||t.to!==anchor&&t.from!==anchor)continue;
    const key=t.to===anchor?t.from:t.to,peer=lookup.get(key);
    if(!peer||skip.includes(key))continue;
    const as=t.kind==='siblings'?role:t.kind==='parent'&&t.to===anchor&&!parentRole(role)?
       role==='sister'?'daughter':'son':null;
    const kind='kin:'+as;
    if(!as||!Object.hasOwn(contactTypes(peer,member),kind))continue;
    proposals.push({key,kind,name:peer.name,role:roleTitle(as),years:yearLimit(peer,member)});
 }
 return proposals;
}
