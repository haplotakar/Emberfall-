import {carryExperience} from './decisions.js';
import {residentLook} from './resident-look.js';
import {linkPair} from './peer-bonds.js';
import {bringTownTies} from './town-links.js';
import {introduceByName,labelFor,setStartingCommitment} from './connections.js';
import {currentTown,local} from './locality.js';
import {activePopulation,student,faculty,peerStages} from './population.js';
import {canSeeResidents,peopleHere,resident,registry} from './residents.js';
import {playerHome,placeKind,roleKey} from './map.js';
// Only the people you approach or actually encounter join the detailed cast.
import {residence} from './residences.js';
import {makePerson,cast,ids,spots,add,present,observe,memory,note,activity} from './world.js';
import {proposeFromOpening} from './plans.js';
import {conflicts} from './agenda.js';
import {roomTitle,campusAt,areaKey} from './rooms.js';
import {extraPerson,core,presets,relations,activate} from './settings.js';
import {shieldBackground} from './identity.js';
import {knowsNature,pools,origins} from './magic.js';
import {planDay,citizen} from './life.js';
import {startingMoney,withOpening} from './finance.js';
import {modernWorld,formatMoney} from './regions.js';
import {nameIdeas,setGender,diceFor} from './names.js';
import {completeLook,applyLook} from './appearance.js';
const profiles=[
 ['Kuudere','Wry','Looks for a practical way to help. Rarely says what is worrying them.','duty','fixing things that everyone else gave up on','A half-finished repair kit is sticking out of a pocket.'],
 ['Dandere','Gentle','Takes a while to speak but notices every kindness. Sketches places from memory.','rest','drawing the quiet corners of this place','There is a pencil tucked behind one ear.'],
 ['Tsundere','Direct','Ambitious and proud. Acts annoyed when caught doing small favors.','income','saving enough to open a place of my own','A folded list of expenses sticks out of a worn notebook.'],
 ['Deredere','Playful','Makes people feel welcome. Gets excited about finding unexpected friends.','social','getting to know my neighbors','A bright smile breaks the ice.'],
 ['Natural','Formal','Polite and patient, meticulous about the details of a promise.','duty','finding out how this neighborhood came to be','A small notebook opens to a neatly written map.'],
 ['Natural','Poetic','Observant and a little dreamy. Records snippets of overheard stories.','social','collecting stories about unlikely meetings','A pressed leaf peeks out from between the pages of a book.']
];
const relationships={
 'A roommate':['familiar','Roommate','We split the household expenses and share the kitchen.'],
 'A childhood friend':['friend','Childhood friend','We grew up together and now share this home.'],
 'A sibling':['family','Sibling','We grew up in the same family and share this home.'],
 'A parent':['family','Parent','I am your parent. We live under the same roof.'],
 'My partner':['partner','Partner','We chose a place together and share a home.'],
 'A trusted companion':['ally','Companion','We have watched out for each other for years.'],
 'A new acquaintance':['familiar','Housemate','We have only just started sharing a place.']
};
const networks={
 'A circle of old friends':['friend','We used to meet on our days off. It has been a while.'],
 'Coworkers':['familiar','We work in the same place and occasionally share lunch.'],
 'New neighbors':['familiar','We recently moved into the same neighborhood.'],
 'A creative community':['familiar','We have seen each other at local art events.'],
 'A friendly rival':['rival','We keep trying to outdo each other in friendly contests.'],
 'A teacher or mentor':['ally','We have worked on a difficult skill together for years.']
};
const own=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:undefined;
export const nextId=cfg=>{let n=0;while(cfg.cast['guest'+n])n++;return 'guest'+n;};
export const sharesHome=cfg=>Object.values(cfg.cast||{}).some(c=>c.resides)||!!cfg.atlas?.household&&!/live alone|by myself|nobody|no one|alone|myself only/i.test(cfg.atlas.household);
export const canMeet=s=>!!s.config.atlas&&!residence(s.config,s.place)&&s.config.encounters!=='off'&&ids.length<64;
const peopleFor=(t,magic)=>{
 const k=t.folk||'';
 if(!magic||/only human/i.test(k)||!k)return ['Human'];
 if(/kitsune/i.test(k))return ['Kitsune','Human','Spirit'];
 if(/dragon/i.test(k))return ['Dragon','Human'];
 if(/elf|elves/i.test(k))return ['Half-elf','Elf','Human'];
 if(/vampire/i.test(k))return ['Vampire','Human'];
 if(/spirit/i.test(k))return ['Spirit','Fae','Human'];
 if(/beast/i.test(k))return ['Beastfolk','Werewolf','Human'];
 if(/demon/i.test(k))return ['Demon','Angel','Human'];
 if(/shapeshifter/i.test(k))return ['Shapeshifter','Human'];
 if(/inherited/i.test(k))return ['Human'];
 return ['Human','Elf','Kitsune','Dragon','Half-elf','Spirit','Beastfolk'];
};
const workplace=(s)=>{const t=s.config.atlas,modern=modernWorld(s.config.preset);return {
 tavern:modern?'Barista':'Innkeeper',market:modern?'Shopkeeper':'Market trader',docks:t.water?'Ferry attendant':t.rural&&modern?'Local guide':modern?'Commuter':'Caravan guide',
 park:modern?'Photographer':'Herbalist',work:t.occupation,landmark:modern?'Local guide':'Historian',veil:'Keeper of secrets',home:'Housemate'
}[placeKind(s.config,s.place)]||'Resident';};
function createEncounter(s,request,rng,visitor=null){
 const cfg=s.config,t=cfg.atlas,where=placeKind(cfg,s.place),home=s.place===playerHome(cfg),social=['work','tavern','park'].includes(where);
 const pick=l=>l[Math.floor(rng()*l.length)];
 const [dere,style,personality,goal,interest,detail]=pick(profiles);
 const gender=visitor?.gender||(/\b(woman|female|lady|sister|mother|wife)\b/i.test(request)?'Female':/\b(man|male|gentleman|brother|father|husband)\b/i.test(request)?'Male':pick(['Male','Female']));
 const linked=home&&sharesHome(cfg)?own(relationships,t.household)||['familiar','Housemate',t.household]:null;
 const network=(!linked&&!visitor&&currentTown(s)===local&&social&&!ids.some(id=>cfg.cast[id].network)&&(!/coworker/i.test(t.people)||where==='work'))?own(networks,t.people):null;
 const role=linked?linked[1]:(request.match(/\b(barista|innkeeper|merchant|guard|mage|adventurer|healer|librarian|knight|traveler|bard|clerk|artist|classmate|coworker|teacher|nurse|doctor|chef|neighbor|baker|courier)\b/i)?.[1]||workplace(s)).replace(/^./,m=>m.toUpperCase());
 const explicit=origins.filter(x=>x!=='Custom').sort((a,b)=>b.length-a.length).find(k=>new RegExp('\\b'+k+'\\b','i').test(request));
 const species=explicit||pick(peopleFor(t,cfg.magic));
 const key=pick(gender==='Female'?['elara','nia']:['marcus','darius']);
 const face=presets[cfg.preset],basis=face.people[core.indexOf(key)];
 const relation=linked?.[0]||network?.[0]||'stranger';
 const town=currentTown(s);
 const c={...extraPerson(0),...(town===local?{}:{town}),generated:true,custom:true,week:'auto',network:!!network,role,relation,history:linked?.[2]||network?.[1]||'',
  resides:!!linked,age:role==='Parent'?Math.min(55,Math.max(45,cfg.player.age+22)):Math.min(55,Math.max(18,basis[2]+Math.floor(rng()*6))),interest,goal,detail,species,maxMana:pools[species],mana:pools[species],
  hidden:cfg.magic&&species!=='Human'&&(/human form/i.test(t.folk)||cfg.laws.visibility==='hidden'||where!=='veil'&&cfg.preset==='arcane'),
  portrait:'a'+face.faces+key,personality,dere,style,base:linked?roleKey(cfg,'work',town)||'':s.place,routine:home?'day':s.time%1440<360||s.time%1440>=1250?'late':['docks','park','landmark'].includes(where)?'traveler':'day'};
 setGender(c,gender);
 c.name=nameIdeas(cfg,c,'world','given',rng,1)[0]||'Visitor '+(ids.length+1);
 if(visitor){
    c.name=visitor.name;c.age=visitor.age;c.residentId=visitor.id;c.residentJob=visitor.job;c.town=town;
    const classmate=visitor.job===student&&cfg.atlas.occupation==='Classmate'&&campusAt(cfg,s.place);
    c.role=classmate?'Classmate':visitor.role;
    c.interest=visitor.interest;
    c.base=visitor.workplace||'';
    c.routine=visitor.shift===4?'late':'day';
    c.wallet={mode:'exact',units:visitor.money,opening:visitor.money};
    c.detail=visitor.task+'. '+detail;
 }
 c.form=c.hidden?'Human':species;
 const look=completeLook(cfg,c,{...(visitor?residentLook(cfg,visitor):{}),vessel:c.hidden?'Human':species==='Human'?'My usual appearance':'My true form',publicTrait:c.hidden?'None':species==='Human'?'None':'All natural traits',knows:c.hidden?'Nobody':'Everyone'},rng);
 if(visitor){
    c.portrait='';
    // Family history isn't visible. Generate anatomy for magical forms,
    // but never attach a second, conflicting biography to a human face.
    if(c.species==='Human')for(let i=0;i<6;i++)delete look['trait'+i];
 }else{
    // The gallery illustration is the model sheet for a preset encounter.
    for(const k of ['hair','length','texture','style','hairDetail','eyes','outfit','palette','mark','skin','accessory','shoes','extra','legwear','cut','layer'])delete look[k];
    c.appearance=basis[3];
 }
 applyLook(c,look);
 if(cfg.magic&&['Certain bloodlines','Chosen individuals'].includes(cfg.magicAnswers?.users))c.caster=rng()<.5;
 return c;
}
export function introduce(s,c,{duration=60,announce=true,source='encounter',visitor=null}={}){
 if(Object.keys(s.config.cast).length>=64)return null;
 const id=nextId(s.config);
 c=withOpening(s.config,c,false,Object.keys(s.config.cast).length);
 // Copy on write. A staged roll or a rewind must not leak a new person into the old timeline.
 s.config={...s.config,cast:{...s.config.cast,[id]:c}};
 activate(s.config);
 const r=relations[c.relation];
 const p=s.people[id]={...makePerson(),trust:r[1],affection:r[2],relation:c.relation,mana:c.mana,knowsForm:knowsNature(s.config.player,c.relation,c),life:citizen(id,ids,startingMoney(s.config,c,false)),met:true,dating:c.relation==='partner',noRomance:s.config.romance==='off'||c.relation==='family'};
 setStartingCommitment(p,c,s.time);
 if(p.noRomance)p.affection=0;
 if(c.relation!=='stranger')p.knownName=s.name;
 for(const other of ids)if(other!==id)s.people[other].life.contacts[id]=38;
 const sc=s.scene;sc.arcs[id]='Open-ended';
 if(source!=='mention'&&!p.noRomance&&sc.newRomance!==false&&sc.focus.length<(sc.dynamic==='single'?1:sc.dynamic==='triangle'?2:64))sc.focus.push(id);
 if(visitor){
    const pop=activePopulation(s);
    bringTownTies(s,id,visitor,linkPair,memory);
    pop.linked[visitor.id]=id;
    p.life.energy=visitor.energy;
    p.life.localHistory={arrived:visitor.arrived,district:visitor.district,skill:visitor.skill,morale:visitor.morale,rank:visitor.rank};
    carryExperience(s,id,visitor);
    if(visitor.contact&&visitor.peerStage>0){
      p.life.peer={person:visitor.peer,stage:visitor.peerStage};
      if(visitor.peerStage>=5)p.noRomance=true;
      memory(s,id,'My connection with '+visitor.contact+' · '+peerStages[visitor.peerStage]+'.','important',null);
    }
    const friend=pop.linked[visitor.peer];
    if(friend&&s.people[friend]){
       linkPair(s,id,friend,visitor.peerStage,Math.max(1,visitor.visits));
       const closeness=Math.max(40,visitor.familiarity);
       s.people[friend].life.contacts[id]=p.life.contacts[friend]=closeness;
       memory(s,id,'I know '+cast[friend].name+' from before we met the traveler.','important',null);
       memory(s,friend,'I know '+c.name+' from before we met the traveler.','important',null);
    }
    for(const highlight of [...visitor.highlights].reverse()){
       if(highlight.time>=visitor.history.at(-1).since)continue;
       const m=memory(s,id,highlight.summary+'.','personal',null);m.time=highlight.time;
    }
    for(const entry of visitor.history.slice(1,5).reverse()){
       const m=memory(s,id,'Earlier in town · '+entry.task+'. '+entry.why,'personal',null);
       m.time=entry.since;
    }
 }
 planDay(s,cast,id);
 if(source==='contact'||source==='mention'){
   if(c.history)memory(s,id,shieldBackground(s,id,c).history,'important',null);
   p.met=c.relation!=='stranger';
   return id;
 }
 p.visit={place:s.place,room:s.room||'main',since:s.time,until:s.time+duration,task:c.resides?'At home':source==='authored'?'Joining you':'Taking a moment to talk',reason:'Meeting at '+spots[s.place].name+'.'};
 const safe=shieldBackground(s,id,c);
 if(c.history)memory(s,id,safe.history,'important');
 const greeting=visitor&&c.relation==='stranger'?(c.style==='Formal'?'Good day. Did you need something?':c.style==='Wry'?'You caught me between things. What’s up?':c.style==='Gentle'?'Oh, hi. Is everything okay?':'Hey. How’s it going?'):safe.sample||(c.relation!=='stranger'?c.resides?'There you are. I was about to put the kettle on. Want some?':'Hey, '+s.name+'. You have a minute?':{
  tavern:'Hi, I’m '+c.name+'. The window seat just opened up. What can I get you?',market:'I’m '+c.name+'. Looking for anything in particular?',work:'I’m '+c.name+'. Is this your first time here too?',park:'I’m '+c.name+'. Mind if I share this bench?',docks:'I’m '+c.name+'. Are you heading out or just getting in?',veil:'You can see this place too? I’m '+c.name+'.'
 }[placeKind(s.config,s.place)]||'Hello. I’m '+c.name+'.');
 const line=(c.relation==='stranger'?labelFor(s,id):c.name+' · '+c.role)+' · '+spots[s.place].name;
 const why=source==='authored'?'':visitor?'You cross paths at '+roomTitle(s)+'.':c.resides?'You share this home. '+(c.history||''):
   c.history||({work:campusAt(s.config,s.place)?'A student is checking the same timetable by the notice board.':'A colleague pauses at the start of a shift.',
     tavern:'Someone behind the counter notices you waiting to order.',market:'A seller catches your eye while arranging the display.',
     park:'Someone shifts their bag to make room on the bench.',docks:'A traveler checks the departures board beside you.'
   }[placeKind(s.config,s.place)]||'You cross paths at '+roomTitle(s)+'.');
 if(why)p.visit.reason=why;
 note(s,'Met '+line+'.');
 memory(s,id,'Met the traveler at '+spots[s.place].name+'.','important');
 if(announce){
    add(s,'narrator',[line,why,c.detail].filter(Boolean).join('\n'),{literal:true});
    if(!s.usingModel){
      introduceByName(s,id,greeting);
      proposeFromOpening(s,id,add(s,id,'“'+greeting+'”',{literal:true}));
      for(const other of present(s))memory(s,other,c.name+': '+greeting);
    }
 }
 s.last=id;delete s.awaitAddress;observe(s);return id;
}
const seek=/\b(?:meet|find|approach|greet|call out to|talk to|look for|introduce myself to|introduce me to|speak to|wave to|say (?:hello|hi) to|knock on)\b.{0,55}\b(?:someone|somebody|a person|new people|stranger|resident|roommate|housemate|sibling|parent|partner|neighbor|friend|passerby|cashier|barista|innkeeper|guard|mage|merchant|bartender|clerk|woman|man|elf|kitsune|dragon|adventurer|traveler|coworker|classmate|shopkeeper|guide|artist|healer|waiter|waitress|teacher|nurse|baker|courier|doctor)\b/i;
export const seeksContact=text=>seek.test(text);
// An open question can reach a real passerby in an otherwise quiet area.
// Don't synthesize a greeting or pay for a separate introduction.
export function answerOpenCall(s){
 if(s.config.encounters!=='natural'||!canMeet(s)||s.awaitAddress)return;
 const locals=peopleHere(s);
 if(!locals.length)return;
 const pick=diceFor([s.config.populationSeed,s.place,areaKey(s),s.turn].join('|'));
 const offset=Math.floor(pick()*locals.length);
 for(let i=0;i<Math.min(8,locals.length);i++){
    const number=locals[(offset+i)%locals.length];
    const v=resident(s,number);
    if(v?.energy>=25&&v.morale>=25)return approachResident(s,number,false);
 }
}
export function approachResident(s,number,announce=true){
 if(!canMeet(s)||!canSeeResidents(s)||!Number.isSafeInteger(number))return null;
 const v=resident(s,number);
 if(!v?.at||v.at.key!==s.place||v.at.room!==areaKey(s))return null;
 const card=createEncounter(s,'',diceFor('resident|'+v.bits),v);
 const id=introduce(s,card,{visitor:v,announce,duration:Math.max(5,Math.min((v.at.until??v.next)-s.time,45))});
 if(id)s.lastEncounter=s.time;
 return id;
}
function chooseLocal(s,request,rng){
 if(!canSeeResidents(s))return;
 // Specific, player-authored backstories and species are distinct from
 // approaching an actual person in view.
 if(/\b(?:merchant|healer|mage|guard|knight|roommate|sibling|partner|barista|innkeeper|doctor|nurse|adventurer|bard|angel|demon|kitsune|dragon|fae|elf|spirit|werewolf|vampire|librarian|baker|courier|clerk|chef|neighbor|artist|shopkeeper|waiter|waitress|guide|traveler|friend)\b/i.test(request))return;
 let choices=peopleHere(s);
 const lookup=registry(s);
 if(/\b(woman|female|lady)\b/i.test(request))choices=choices.filter(i=>lookup(i).gender==='Female');
 if(/\b(man|male|gentleman)\b/i.test(request))choices=choices.filter(i=>lookup(i).gender==='Male');
 if(/\b(?:teacher|professor|lecturer)\b/i.test(request))choices=choices.filter(i=>lookup(i).job===faculty);
 else if(campusAt(s.config,s.place)&&s.config.atlas.occupation==='Classmate'||/\bclassmate\b/i.test(request)){
   choices=choices.filter(i=>lookup(i).job===student);
 }
 return choices.length?choices[Math.floor(rng()*choices.length)]:undefined;
}
export function meet(s,request='',explicit=false){
 const cfg=s.config;
 if(!canMeet(s)||!explicit&&cfg.encounters!=='natural')return null;
 const sc=s.scene;
 if(!explicit&&sc.closed&&s.place===sc.place&&s.time>=sc.since&&s.time<sc.until)return null;
 const home=s.place===playerHome(cfg),kind=placeKind(cfg,s.place);
 const here=present(s);
 if(home&&(!sharesHome(cfg)||ids.some(id=>cast[id].resides))){
    if(explicit&&here.length)return here[0];
    if(explicit)add(s,'event',sharesHome(cfg)?'Nobody else is home right now.':'This home is private. Go out to meet someone or invite a character you create.');
    return null;
 }
 // A visit is not a request for a new cast member. Private arrangements,
 // quiet exploration and a recently ended conversation take priority.
 if(!explicit&&!home){
    if(s.trip||s.invite||s.awaitAddress||areaKey(s)!=='main'||!request||s.time%1440<420||s.time%1440>=1200)return null;
    if(ids.some(id=>conflicts(s.people[id],s.time-30,s.time+75)||s.people[id].dismissed?.until>s.time))return null;
    if(s.lastEncounter!=null&&s.time-s.lastEncounter<1440)return null;
    const firstJob=kind==='work'&&!ids.some(id=>!cast[id].resides&&(cast[id].base===s.place||cast[id].role===cfg.atlas.occupation));
    const firstErrand=!ids.length&&kind==='market';
    const chance=['market','tavern','docks'].includes(kind)&&(s.roadCount||0)>2&&diceFor([cfg.title,s.place,Math.floor(s.time/1440),s.world||''].join('|'))()<.12;
    if(!firstJob&&!firstErrand&&!chance)return null;
 }
 const resident=ids.find(id=>cast[id].generated&&cast[id].base===s.place&&!cast[id].resides);
 if(!explicit&&(here.length||resident))return null;
 if(!explicit&&(s.time%1440<360||s.time%1440>=1370)&&!['veil','tavern'].includes(kind))return null;
 if(explicit&&here.length&&!/\b(someone new|somebody new|stranger|new person|another)\b/.test(request)){
    const known=here.find(k=>request.toLowerCase().includes(cast[k].role.toLowerCase()));
    if(known)return known;
 }
 const rng=diceFor([cfg.title,cfg.atlas.region,s.place,s.time,s.turn,ids.length,s.world||''].join('|'));
 const number=chooseLocal(s,request,rng);
 if(number!==undefined)return approachResident(s,number);
 if(!explicit&&!home&&!['work','market'].includes(kind))return null;
 const id=introduce(s,createEncounter(s,request,rng));
 if(id&&!home)s.lastEncounter=s.time;
 return id;
}
