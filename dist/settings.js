import {autoScenery,chosenScenery,roomPicture} from './scenery-pick.js';
import {sceneryFile} from './scenery.js';
import {newFaces} from './face-catalog.js';
import {calendar} from './weekly.js';
import {setStartingCommitment} from './connections.js';
import {townOf} from './locality.js';
import {workKey,roleKey,storyKey,startKey,isAddress} from './map.js';
import {homeOf} from './residences.js';
import {cast,ids,spots} from './world-registry.js';
import {begin,present,memory,observe} from './world.js';

import {shieldBackground} from './identity.js';
import {initialLaws,knowsNature} from './magic.js';
import {planDay} from './life.js';
import {placeAliases,placeKeys,placeScene,placeArt} from './geography.js';
import {formatMoney} from './regions.js';
import {fundWorld,startingMoney} from './finance.js';
import {setGender,seedOf} from './names.js';
import {classSchedule,hasSchool,schoolStudent} from './school.js';
import {campusAt} from './rooms.js';
const originals=structuredClone(cast),baseSpots=structuredClone(spots);
export const core=Object.keys(originals);
export const presets={
  fantasy:{title:'Fantasy',city:'Emberfall',blurb:'An old river town, quiet magic and an unpaid debt.',magic:true,
    lore:'A trading town below a mountain pass. Guilds govern trade, and bargains sealed by the river are binding.',
    names:['Riverside Tavern','Market Square','Moonlit Docks'],faces:'',people:[
      ['Elara','Tavern keeper',30,'Auburn curls, green eyes, a teal dress and silver earrings.'],
      ['Marcus','Town guard',34,'Dark tousled hair, leather and steel armour, a navy cloak.'],
      ['Nia','River courier',26,'Braids with an ochre scarf and a weathered coat.'],
      ['Darius','Moneylender',48,'A neat silver beard, burgundy coat and a watchful gaze.']
    ]},
  modern:{title:'Modern',city:'Rainhaven',blurb:'A late café, a restless city and a secret under the counter.',magic:false,
    lore:'A present-day coastal city of night buses, neon shop signs and small independent businesses. The last ferry runs at midnight.',
    names:['Afterhours Café','Night Market','West Marina'],faces:'now',people:[
      ['June','Café owner',28,'Black bob with bangs and a red scarf.'],
      ['Miles','Police officer',32,'Short curls, a navy uniform and an easy smile.'],
      ['Rosa','Bike courier',29,'A red baseball cap, ponytail and yellow jacket.'],
      ['Victor','Debt collector',40,'Red hair, tailored suit and a tidy beard.']
    ]},
  arcane:{title:'Modern magic',city:'Vesper City',blurb:'Rooftop bars and an enchanted city behind the neon.',magic:true,
    lore:'A modern metropolis where some residents see the spirits living in reflections. The city wards keep a bargain ledger for every citizen.',
    names:['Prism Lounge','Spell Market','Spirit Pier'],faces:'magic',people:[
      ['Mira','Alchemist',32,'Violet curls, silver nose ring and a black turtleneck.'],
      ['Ash','Ward officer',31,'Platinum hair, a leather jacket and a scar through one brow.'],
      ['Kit','Charm courier',27,'Mint green bob, glasses and purple jacket.'],
      ['Silas','Pact broker',53,'Silver hair, glowing amber eyes, midnight blue suit.']
    ]},
  isekai:{title:'Isekai',city:'Aster Reach',blurb:'One wrong turn on Earth. A new life above the clouds.',magic:true,
    lore:'You have fallen from modern Earth into a realm of floating islands. Airships connect the islands. A door in the guild hall might be a way home.',
    names:['Wayfarers’ Guild','Sky Bazaar','Cloud Docks'],faces:'sky',people:[
      ['Lyra','Guild keeper',31,'Pointed ears, silver braid and a dark blue tunic.'],
      ['Ren','Sky knight',30,'A scar across the nose, gold armour and a red cape.'],
      ['Pip','Airship courier',27,'Bronze goggles, copper curls and an emerald scarf.'],
      ['Venn','Guild treasurer',43,'Long black hair, red eyes and a crimson robe.']
    ]}
};
export const romances={off:'Platonic',slow:'Slow burn',natural:'Natural',bold:'Flirtatious'};
export const diceModes={ask:'Ask before rolling',auto:'Roll automatically',story:'Story mode · skip checks'};
export const speeds={off:0,slow:0.45,natural:1,bold:1.65};
export const relations={
  stranger:['Stranger',28,0,'You haven’t met before.'],
  familiar:['Acquaintance',40,0,'You know each other by sight.'],
  friend:['Close friend',70,6,'You have seen each other through hard times.'],
  rival:['Rival',22,0,'You always seem to want the same prize.'],
  ally:['Trusted ally',66,2,'You once protected each other.'],
  family:['Family',78,0,'You are family.'],
  crush:['Mutual crush',54,18,'Neither of you has quite said how you feel.'],
  ex:['Former partner',38,8,'You were together once and have unresolved feelings.'],
  partner:['Partner',82,50,'You are in an established relationship.'],
  custom:['Custom',42,0,'']
};
export const romantic=['crush','partner','ex'];
export const styles=['Natural','Wry','Formal','Direct','Gentle','Playful','Poetic'];
export const skills={insight:'Reading people',agility:'Quick hands',strength:'Fighting',charm:'Persuasion',magic:'Spellcraft'};
const baseFaces=Object.values(presets).flatMap(p=>core.map(id=>p.faces+id));
export const classicFaces=['ribbon',...baseFaces.map(k=>'a'+k),...baseFaces];
export const portraitKeys=[...classicFaces,...newFaces.map(p=>p.key)];
export const avatarFile=key=>'./art/'+key+'.webp';
export const defaultSceneFile=(cfg,place,room='',title='')=>roomPicture(cfg,place,room)||sceneryFile(chosenScenery(cfg,place))||
 sceneryFile(autoScenery(cfg,place,room,title))||avatarFile(placeArt(cfg,place));
export const sceneFile=(cfg,place,room='',title='')=>roomPicture(cfg,place,room)||sceneryFile(chosenScenery(cfg,place))||cfg.placeImages?.[place]||defaultSceneFile(cfg,place,room,title);
export const currency=cfg=>['modern','arcane'].includes(cfg.preset)?'credits':'gold';
export const pronouns=['She / her','He / him'];
export function defaultConfig(preset='fantasy'){
  const p=presets[preset];
  return {preset,dice:'ask',laws:initialLaws(preset),title:p.city,lore:p.lore,magic:p.magic,romance:'natural',story:true,
    player:{name:'Traveler',mana:100,maxMana:100,species:'Human',customSpecies:'',form:'Human',hidden:false,trueLook:'',abilities:'',gender:'Male',pronouns:'He / him',age:27,appearance:'',bio:'',goal:preset==='isekai'?'Find a way home':'',skill:'insight',portrait:''},
    cast:Object.fromEntries(core.map((id,i)=>{
      const [name,role,age,appearance]=p.people[i];
      const relation=preset==='isekai'?'stranger':i===0?'familiar':'stranger';
      return [id,{name,role,age,goal:['income','duty','social','income'][i],species:preset==='isekai'&&i===0?'Elf':'Human',maxMana:[300,60,120,400][i],mana:[300,60,120,400][i],gender:i%2?'Male':'Female',pronouns:pronouns[i%2],appearance,portrait:'a'+p.faces+id,dere:['Tsundere','Kuudere','Deredere','Kamidere'][i],relation,history:'',personality:originals[id].voice.replace('tavern',p.names[0]).replace('river',preset==='isekai'?'sky':'river'),style:'Natural',sample:'',route:id}];
    }))};
}
export function extraPerson(n){
  return {species:'Human',maxMana:100,mana:100,name:'Rowan'+(n?' '+(n+1):''),role:'Writer',age:29,gender:'Female',pronouns:pronouns[0],appearance:'',portrait:'anownia',dere:'Dandere',relation:'stranger',history:'',personality:'A curious observer with a secret love of tall tales.',style:'Natural',sample:'',route:'elara'};
}
export function blankConfig(type='fantasy'){
  const cfg=defaultConfig(type);
  Object.assign(cfg,{cast:{},title:'',lore:'',story:false,guided:true,encounters:'natural'});
  Object.assign(cfg.player,{name:'',goal:''});setGender(cfg.player,'');
  return cfg;
}
// Releases before world generation had three named destinations and no
// atlas. Offer them in the editor without saving anything until an edit
// is actually confirmed. Keep the active story's original descriptions.
export function editableMap(cfg){
  if(cfg.atlas)return cfg;
  const keys=placeKeys(cfg);
  const names=Object.fromEntries(keys.map((k,i)=>[k,cfg.locations?.[k]||presets[cfg.preset].names[i]]));
  const descriptions=Object.fromEntries(keys.map(k=>[k,(current===cfg&&spots[k]||baseSpots[k]).scene]));
  const atlas={city:cfg.title,region:cfg.title,country:'',district:'',land:'',job:'',occupation:'',season:'',weather:'',
    household:'',people:'',transport:'On foot',folk:'',known:'',publicLore:'',veil:false,rural:false,water:true,
    playerHome:null,removed:['home','work','park','landmark'],names,descriptions,
    lead:{title:'A day in town',at:'tavern',message:'Take a look around.',discovery:'A faded map of the neighborhood hangs on the wall.'}};
  return {...cfg,atlas,locations:{...names},encounters:cfg.encounters||'off'};
}
export function dailyRoute(c,id='',cfg=null){
  const town=townOf(cfg,c);
  const home=cfg?.atlas?homeOf(cfg,id):c.resides?'home':null,base=workKey(cfg,c.base,town);
  const market=roleKey(cfg,'market',town),park=roleKey(cfg,'park',town),tavern=roleKey(cfg,'tavern',town);
  const docks=roleKey(cfg,'docks',town),landmark=roleKey(cfg,'landmark',town);
  const route=[[0,home,'Resting at home'],[390,home,'Getting ready for the day'],[480,docks,'On the way to work'],
    [510,base,'Working as '+c.role.toLowerCase()],[720,base===tavern?park:tavern,'Taking a lunch break'],
    [785,base,'Finishing up work'],[1020,c.resides?market:park,'Out for a walk'],
    [1120,home||base,'Winding down'],[1280,home,'Relaxing'],[1380,home,'Resting at home']];
  if(c.routine==='late')return [[0,base,'Working a late shift'],[150,home,'Getting some sleep'],[700,market,'Picking up supplies'],[1020,park,'Taking a walk'],[1080,base,'Starting a late shift']];
  if(c.routine==='home')return [[0,home,'Resting'],[420,home,'Preparing breakfast'],[620,market,'Running errands'],[720,home,'Making lunch'],[1020,park,'Taking a walk'],[1100,home,'Reading at home']];
  if(c.routine==='traveler')return [[0,home,'Resting'],[440,docks,'Checking the route'],[570,market,'Picking up supplies'],[730,tavern,'Having lunch'],[845,base,'Exploring'],[1040,landmark,'Taking in the view'],[1150,tavern,'Catching up on the news'],[1340,home,'Resting']];
  if(!cfg?.atlas)return route;
  // Stagger ordinary breaks and commutes. A stable id keeps the timing
  // unchanged when someone edits a portrait, name or voice.
  const seed=seedOf(id),shift=5*(seed%5-2);
  if(hasSchool(cfg,base)&&schoolStudent(c))return classSchedule(c,base,home,docks);
  const campus=campusAt(cfg,base),student=campus&&/student|classmate|pupil|scholar/i.test(c.role);
  const teaching=campus&&/teacher|professor|lecturer|instructor/i.test(c.role);
  const evening=seed%3;
  if(student||teaching){
    return [[0,home,'Sleeping at home'],[390+shift,home,'Getting ready for class'],
      [470+shift,docks,'On the way to campus'],[510,base,student?'Attending a morning lecture':'Teaching a morning class'],
      [720,base,'Having lunch between classes'],[785,base,student?'In an afternoon class':'Teaching an afternoon class'],
      [900,base,student?'Studying after class':'Preparing tomorrow’s lesson'],
      [1020+shift,evening===0?park:evening===1?market:base,evening===0?'Walking after class':evening===1?'Picking up something for dinner':'Finishing a project'],
      [1110+shift,home,'Having dinner at home'],[1260+shift,home,'Winding down at home'],[1380+shift,home,'Sleeping at home']];
  }
  route[1][0]+=shift;route[2][0]+=shift;
  route[3][0]-=5*(seed%4);route[4][0]+=shift;route[5][0]+=shift;
  route[6]=[1020+Math.max(0,shift),c.resides||evening===1?market:evening===0?park:tavern,
       c.resides||evening===1?'Picking up groceries':evening===0?'Taking a walk after work':'Stopping for a drink'];
  route[7]=[1120+shift,home,'Winding down at home'];
  return route;
}
let current;
export function activate(cfg){
  current=cfg;
  const preset=presets[cfg.preset];
  for(const key of Object.keys(cast))delete cast[key];
  ids.splice(0,ids.length,...Object.keys(cfg.cast));
  for(const [id,c] of Object.entries(cfg.cast)){
    const classic=core.includes(id);
    let schedule=cfg.atlas&&!classic?dailyRoute(c,id,cfg):originals[classic?id:c.route].schedule;
    if(cfg.atlas&&classic){
      const home=homeOf(cfg,id);
      schedule=schedule.map(([m,role,task])=>{
        if(!role)return [m,home,task];
        const key=roleKey(cfg,role)||storyKey(cfg,role);
        return [m,isAddress(cfg,key)?null:key,task];
      });
    }
    cast[id]={...c,calendar:classic?undefined:calendar(cfg,id,c,schedule),voice:c.personality,schedule:cfg.atlas||core.includes(id)?schedule:schedule.map(([m,k])=>[m,k,'Taking a break'])};
  }
  for(const key of Object.keys(spots))delete spots[key];
  if(cfg.atlas){
    for(const key of placeKeys(cfg))spots[key]={name:cfg.locations[key],aliases:placeAliases(key,cfg),scene:placeScene(cfg,key)};
    return;
  }
  Object.keys(baseSpots).forEach((k,i)=>{
    spots[k]={...baseSpots[k],name:cfg.locations?.[k]||preset.names[i]};
  });
  if(cfg.preset==='modern'||cfg.preset==='arcane'){
    spots.tavern.scene='An espresso machine hisses. Drops of rain race one another down the high windows overlooking the city.';
    spots.market.scene='A canopy of string lights hangs over the street. A scooter hums past a row of stalls.';
    spots.docks.scene='The city skyline shimmers in the water. Beside a blue skiff, a brass-bound box is wedged between the pilings.';
  }
  if(cfg.preset==='isekai'){
    spots.tavern.scene='Tall arches frame an endless sky. Adventurers trade stories at the guild counter, their bags still dusted with cloud frost.';
    spots.market.scene='Silk awnings snap in the high wind. Beyond them, a merchant airship eases into its berth.';
    spots.docks.scene='A blue skiff rocks above a sea of clouds. A brass-bound box is wedged beside its mooring.';
  }
}
const escaped=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
export function canonical(raw){
  const pairs=[...Object.entries(cast).map(([id,c])=>[c.name,id]),...Object.entries(spots).map(([id,c])=>[c.name,id])];
  pairs.sort((a,b)=>b[0].length-a[0].length);
  const lower=raw.toLowerCase();
  let value=lower;
  for(const [label,key] of pairs)if(label.toLowerCase()!==key)value=value.replace(new RegExp('(?<![\\p{L}0-9])'+escaped(label)+'(?![\\p{L}0-9])','giu'),key);
  return value.replace(/\b(caf[eé]|lounge|guildhall|pub)(?![\p{L}0-9])/gu,'tavern').replace(/\bguild hall\b/g,current?.atlas?'work':'tavern').replace(/\bmarina\b/g,'docks').replace(/\b(?:dollars?|credits?)\b/g,'gold');
}
function replaceWords(str,pairs){
  const map=new Map(pairs.filter(([key])=>key));
  return str.replace(new RegExp('\\b(?:'+[...map.keys()].sort((a,b)=>b.length-a.length).map(escaped).join('|')+')\\b','g'),k=>map.get(k));
}
export function themeText(str,who='',cfg=current){
  if(!str)return '';
  let txt=str;
  if(!cfg)return str;
  const modern=currency(cfg)==='credits',sky=cfg.preset==='isekai';
  if(modern&&cfg.atlas){
    txt=txt.replace(/\b(\d+|one|two|three|five|eight) (?:gold(?: coins?)?|coins?|credits?)\b/gi,(_,v)=>formatMoney(cfg,+v||({one:1,two:2,three:3,five:5,eight:8})[v.toLowerCase()]||0))
      .replace('Not enough gold.', 'You don’t have enough money.').replace('earn 3.',()=> 'earn '+formatMoney(cfg,3)+'.');
  }
  const building=sky?'guild':cfg.preset==='modern'?'café':cfg.preset==='arcane'?'lounge':'tavern';
  if(modern||sky)txt=txt.replace(/Riverside Tavern/g,()=>cfg.locations?.[storyKey(cfg,'tavern')]||presets[cfg.preset].names[0]);
  if(modern||sky)txt=replaceWords(txt,[['tavern',building],['Tavern',building[0].toUpperCase()+building.slice(1)],['peat','coffee'],['barmaid','bartender'],
    ['tavern seal',building+' seal'],['town','city'],['river',sky?'sky':'bay'],['gold',currency(cfg)],['jetty','pier'],['Ferry','Boat'],['coins',modern?'credits':'coins'],
    ['horse',modern?'motorcycle':'airship'],['helmet','helmet'],['watchtower',modern?'rooftop':'watchtower'],['the guard',modern?'the force':'the guard'],['healer',modern?'medic':'healer'],['sword',modern?'badge':'sword']]);
  if(modern)txt=txt.replace('A knot of pine cracks in the fire.','The speakers crackle.').replace('The common room is quiet. A few coals still glow in the grate.','The room is empty. The last light flickers above the door.').replace('the fire','the window').replace('the hearth','a lamp');
  const person=cfg.cast[who];
  if(person){
    const gender=person.pronouns;
    if(gender===pronouns[1])txt=replaceWords(txt,[['She','He'],['she','he'],['her','his'],['Her','His'],['hers','his']]);
    if(gender===pronouns[0])txt=replaceWords(txt,[['He','She'],['he','she'],['his','her'],['His','Her'],['him','her']]);
    if(gender==='They / them')txt=txt.replace(/\b([Ss]he|[Hh]e) (\w+)s\b/g,(_,subject,verb)=>(subject==='She'||subject==='He'?'They ':'they ')+({i:'are',ha:'have',doe:'do',fishe:'fish',passe:'pass',watche:'watch',catche:'catch'}[verb]||verb)).replace(/\b(his|her)\b/g,'their').replace(/\b(His|Her)\b/g,'Their').replace(/\bhim\b/g,'them');
  }
  return replaceWords(txt,[...core.filter(k=>cfg.cast[k]).map(k=>[originals[k].name,cfg.cast[k].name]),...Object.keys(baseSpots).map((k,i)=>[baseSpots[k].name,cfg.locations?.[storyKey(cfg,k)]||presets[cfg.preset].names[i]])]);
}
export function newStory(cfg=defaultConfig()){
  cfg=fundWorld(cfg);
  activate(cfg);const standard=core.every(k=>cfg.cast[k]);const s=begin(standard,storyKey(cfg,'tavern'));s.config=cfg;s.coins=startingMoney(cfg,cfg.player,true);s.name=cfg.player.name;s.mana=cfg.player.mana;s.transformed=false;
  for(const id of ids){
    const c=cfg.cast[id],r=relations[c.relation],p=s.people[id];
    p.knowsForm=knowsNature(cfg.player,c.relation,c);p.mana=c.mana;p.trust=r[1];p.dating=c.relation==='partner';p.affection=r[2];p.relation=c.relation;
    setStartingCommitment(p,c,0);
    p.noRomance=cfg.romance==='off'||c.relation==='family';
    if(p.noRomance)p.affection=0;
    if(c.relation!=='stranger'){p.met=true;p.knownName=s.name;}
    if(c.history)memory(s,id,shieldBackground(s,id,{history:c.history}).history);
  }
  if(!standard){s.place=startKey(cfg);planDay(s,cast);return s;}
  const host=shieldBackground(s,'elara',cast.elara),venue=spots[storyKey(cfg,'tavern')],place=venue.name;
  const opening={
    fantasy:'Rain taps against the tavern windows. As you pull up a stool, Elara slips a sealed letter beneath the bar. Across the room, Marcus looks up from his drink.',
    modern:'A bus splashes past the windows of Afterhours Café. Elara slides a letter under the till as Marcus looks up from a half-finished coffee.',
    arcane:'A train glides between the towers outside Prism Lounge. Elara folds a letter stamped with a silver eye and slips it under the counter. Marcus watches from the window.',
    isekai:'One moment you were waiting for a train on Earth. Now a sea of clouds stretches beyond the guild hall. Elara hides a sealed letter while Marcus watches you step through the doorway.'
  }[cfg.preset];
  if(!cfg.story){
    s.journal=[];s.quest.resolved=true;s.quest.free=true;
    s.people.elara.memories=s.people.elara.memories.filter(m=>!m.text.includes('hid a sealed'));
  }
  s.log[0].text=cfg.story?opening.replace(presets[cfg.preset].names[0],()=>place):(cfg.preset==='isekai'?'The station on Earth is gone. ':'')+venue.scene;
  const greeting={stranger:'A new face. I’m '+host.name+'.',familiar:'You’re back.',friend:'There you are, '+s.name+'! I’ve missed our talks.',rival:'Well, look who finally showed up.',family:'There you are. It’s good to have family here.',ally:'Just the person I was hoping for.',crush:'Oh, it’s you. I was hoping you’d come.',partner:'There you are, love. I saved your seat.',ex:'I wasn’t sure you’d want to see me again.',custom:'There you are, '+s.name+'.'}[host.relation];
  const follow=cfg.preset==='isekai'?'You look like you’ve fallen between worlds. What do you remember?':cfg.story?'Tell me, are you here for a drink or a little trouble?':'What brings you in tonight?';
  s.log[1].text='“'+(host.sample||greeting)+'” '+(host.pronouns===pronouns[0]?'She slides':host.pronouns===pronouns[1]?'He slides':'They slide')+' a glass your way. “'+follow+'”';
  if(!cfg.story&&cfg.preset!=='isekai')s.log[1].text='“'+(host.sample||greeting)+' What’s on your mind?”';
  planDay(s,cast);observe(s);return s;
}
