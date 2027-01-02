import {nameIdeas,seedOf,diceFor} from './names.js';
import {clubs,roomLabels,labelForSchool,period} from './school.js';
import {settings,sets,relationshipArcs,magical,playable,tales} from './anime-stories.js';
import {validMix} from './anime-genres.js';
import {meetingAt} from './agenda.js';

export const styles={life:'Everyday life',adventure:'Adventure RPG',hybrid:'Hybrid'};
export const moods={
 spark:['Deredere','Open, affectionate and quick to include someone new.'],
 guarded:['Tsundere','A competitive streak hides a very thoughtful friend.'],
 calm:['Kuudere','Composed, perceptive and dryly funny.'],
 shy:['Dandere','Listens first, then opens up with people they trust.'],
 sunny:['Genki','Energetic, loud and eager to try something new.'],
 dream:['Dreamer','Imaginative, curious and easily distracted.'],
 captain:['Leader','Protective, organized and happiest with a plan.'],
 clever:['Trickster','Playful, inventive and fond of a friendly bet.']
};
export const ties={new:'Just met',friend:'Friend',close:'Best friend',childhood:'Childhood friend',rival:'Rival',neighbor:'Neighbor',sibling:'Sibling'};
export const arts=['Ponytail and ribbon','Curly hair and glasses','Long golden hair','Black bob and barrettes','Brown hair and freckles','Dark hair and glasses','Short curls','Silver hair','Pink bob and hairpin','Long silver hair','Plum curls','Auburn braid','Sunny blond hair','Midnight hair','Mint hair and glasses','Copper hair',
 'Elf with a red ribbon','Tinkerer in goggles','Chestnut fox ears','Indigo braid and dragon horns',
 'Black hair and navy cape','Healer with short locks','Silver fox ears','Chestnut hair and horns',
 'Mint hair and leaves','Knight with braids','Rose hair and wings','Mage with round glasses',
 'Blond elf','Lilac hair and moon pin','Sailor with goggles','Red-haired knight'];
const likeness={16:'Elf',18:'Kitsune',19:'Dragon in human form',22:'Kitsune',23:'Dragon in human form',24:'Fairy',26:'Fairy',28:'Elf'};
export const adventureArt=d=>['fantasy','isekai'].includes(d.preset)||['guild','road','court','frontier'].includes(d.set);
export const genders=['Female','Male'];
export const origins=['Japan','South Korea','United States','United Kingdom','Canada','Brazil','India','Australia','France','Germany','Mexico','Nigeria','Philippines','Thailand','Italy','Spain'];
export const races=key=>magical(key)?['Human','Elf','Kitsune','Dragon in human form','Fairy','Half-elf','Shapeshifter']:key==='future'?['Human','Android','Star traveler']:['Human'];
export const paths={vanguard:'Vanguard',scout:'Scout',envoy:'Envoy',weaver:'Spellweaver'};
export const termTypes={first:'First day',break:'Lunch break',club:'After practice',evening:'Evening',chapter:'At the first objective'};
export const starts={first:510,break:730,club:1020,evening:1170,chapter:540};
export const rosterLimit=16;
export const teenAges=[13,14,15,16,17];
export const portraitGender=n=>genders[Math.floor(n/4)%2];
const choose=(xs,rng)=>xs[Math.floor(rng()*xs.length)];
export const between=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const belongs=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
export const hasMagic=draft=>magical(draft.preset);
export function draftWorld(seed=Date.now()){
 return {seed,preset:'modern',set:'school',title:'',country:'Japan',style:'hybrid',arc:'open',start:'first',
    genres:[],tropes:[],tone:'slice',stories:[],player:{age:16,gender:'Female',name:'',face:0,section:'A',club:'art',role:'friend',species:'Human',mood:'dream',path:'scout'},cast:[]};
}
export function setWorld(draft,preset){
 if(!belongs(settings,preset))return;
 draft.preset=preset;
 for(const c of [draft.player,...draft.cast]){
   if(!races(preset).includes(c.species))c.species='Human';
   if(!hasMagic(draft)){
     if(c.path==='weaver')c.path='envoy';
     if(c.club==='magic')c.club='art';
   }
 }
 draft.stories=draft.stories.filter(k=>playable(k,preset));
 if(!draft.stories.length&&draft.start==='chapter')draft.start='first';
}
export function suggestedName(draft,card,random=Math.random){
 const cfg={preset:draft.preset==='future'?'modern':draft.preset,player:draft.player,cast:draft.cast,
    atlas:{country:draft.country}};
 return nameIdeas(cfg,card,'world','full',random,1)[0];
}
export function generateFriend(draft,random=Math.random){
 if(draft.cast.length>=rosterLimit)throw Error('You have a full cast.');
 const faces=arts.map((_,n)=>n).filter(f=>draft.player.face!==f&&!draft.cast.some(c=>c.face===f));
 const preferred=faces.filter(n=>adventureArt(draft)===(n>=16)&&(hasMagic(draft)||!likeness[n]));
 const face=choose(preferred.length?preferred:faces,random),n=draft.cast.length;
 const arc={childhood:'childhood',rival:'rival',friend:'friend',neighbor:'neighbor',reunion:'childhood'};
 const age=draft.player.age;
 const card={age,gender:portraitGender(face),face,mood:choose(Object.keys(moods),random),
    path:choose(Object.keys(paths).filter(x=>x!=='weaver'||hasMagic(draft)),random),
    section:n%3===2?'B':'A',lunch:n%3===1?'courtyard':'cafe',
    club:n===0?draft.player.club:choose(Object.keys(clubs).filter(k=>k!=='magic'||hasMagic(draft)),random),
    role:!n?arc[draft.arc]||'friend':choose(['new','neighbor','rival','friend','new'],random),
    species:hasMagic(draft)&&likeness[face]||choose(races(draft.preset),random)};
 card.name=suggestedName(draft,card,random);
 return card;
}
export const firstName=c=>c.name.split(' ')[0];
const cleanName=name=>!/\b(?:nsfw|sex|porn|nude|fuck|sexy|hentai|onlyfans|slut|milf|naked|dickpic)\b/i.test(name);
export const nameIsValid=name=>typeof name==='string'&&name===name.trim()&&name.length<=32&&
 /^[\p{L}][\p{L}\p{M} .’'-]*$/u.test(name)&&cleanName(name);
export const titleIsValid=text=>typeof text==='string'&&(!text||text.length<=44&&
 /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'!?,&-]*$/u.test(text)&&cleanName(text));
export const validCard=(card,preset)=>card&&nameIsValid(card.name)&&teenAges.includes(card.age)&&between(card.face,0,arts.length-1)&&
 genders.includes(card.gender)&&portraitGender(card.face)===card.gender&&['A','B'].includes(card.section)&&belongs(moods,card.mood)&&belongs(ties,card.role)&&
 races(preset).includes(card.species)&&belongs(paths,card.path)&&belongs(clubs,card.club)&&
 (card.lunch==null||['courtyard','cafe'].includes(card.lunch))&&
 (magical(preset)||card.club!=='magic'&&card.path!=='weaver');
export function checkSetup(draft){
 const d=draft;
 if(!validMix(d)||!Number.isSafeInteger(d?.seed)||!belongs(settings,d.preset)||!belongs(sets,d.set)||!belongs(styles,d.style)||
   !belongs(relationshipArcs,d.arc)||!belongs(termTypes,d.start)||!origins.includes(d.country))throw Error('Choose a setting and story style.');
 if(!titleIsValid(d.title))throw Error('Use a title of up to 44 letters and numbers, or leave it blank.');
 if(!Array.isArray(d.stories)||d.stories.length>3||new Set(d.stories).size!==d.stories.length||!d.stories.every(k=>typeof k==='string'&&playable(k,d.preset)&&(d.arc!=='off'||tales[k].group!=='romcom')))throw Error('Choose up to three different stories.');
 if(d.start==='chapter'&&!d.stories.length)throw Error('Pick an opening event or a different starting time.');
 if(!validCard(d.player,d.preset))throw Error('Finish your own character. Choose a name and an age from 13 to 17.');
 if(!Array.isArray(d.cast)||d.cast.length>rosterLimit||d.cast.some(c=>!validCard(c,d.preset)))throw Error('Check the names, ages and roles in your cast.');
 const names=[d.player,...d.cast].map(c=>c.name.normalize('NFKC').toLowerCase());
 if(new Set(names).size!==names.length)throw Error('Give everyone a different name, or add a surname.');
 return true;
}
export function storyTitle(d){
 return d.title||({
    school:hasMagic(d)?'Starlight Academy':'After the Bell',city:'Across the Lantern Bridge',court:'The Moonlit Court',
    guild:'The Wayfarers’ Guild',frontier:'On the Frontier',road:'Beyond the Pass',idol:'A Stage of Our Own',fleet:'The Far Orbit'
 })[d.set];
}
const scenes={
 city:['Station square','The arcade','Community center','Tutorial room','Bookshop','Workshop','Corner café','Sports hall','Town office','Neighborhood park','Meeting room','Print studio','Record shop','Observatory'],
 guild:['Guild gates','Hall of banners','Guild hall','Briefing room','Archives','Workshop','Dining hall','Training yard','Quest board','Guild square','Party room','Craft hall','Minstrel stage','Watchtower'],
 court:['Palace gates','Gallery','Great hall','West chamber','Royal library','Royal workshop','Tea room','Training ground','Council room','Palace garden','Drawing room','Tailor’s studio','Ballroom','East tower'],
 frontier:['Town gate','Covered walk','Town hall','Old chapel','Records office','Smithy','Inn','Practice ring','Ranger station','Market square','Common room','Artisan stall','Festival stage','Hill lookout'],
 road:['Caravan stop','Trail','Guide’s tent','Way station','Map wagon','Repair tent','Camp kitchen','Practice field','Leader’s tent','Campfire','Main tent','Trade wagon','Music circle','Mountain overlook'],
 idol:['Stage door','Backstage','Audition room','Green room','Script library','Lighting booth','Canteen','Dance studio','Agency office','Plaza','Rehearsal room','Wardrobe studio','Recording room','Sky lounge'],
 fleet:['Docking bay','Central passage','Bridge','Simulator','Data archives','Engineering','Mess hall','Training deck','Mission control','Botanical deck','Crew lounge','Design bay','Broadcast room','Observation deck']
};
export function venue(d,id){
 if(id==='home')return d.set==='road'?'My tent':d.set==='fleet'?'My cabin':'Home';
 return scenes[d.set]?.[Object.keys(roomLabels).indexOf(id)]||labelForSchool(id,hasMagic(d));
}
export {locationArt} from './anime-places.js';
export const phoneWorld=d=>['modern','arcane','future'].includes(d.preset);
export const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function position(s,id,t=s.time){
 const p=s.people[id],c=s.setup.cast[p.index],minute=t%1440;
 const plan=meetingAt(p,t);
 if(plan)return {room:plan.room,action:plan.status==='kept'?'Spending time together':'Waiting for you'};
 if(p.visit&&p.visit.start<=t&&p.visit.until>t)return {room:p.visit.room,action:'Spending time together'};
 if(c.role==='sibling'&&(minute>=420&&minute<460||minute>=1110&&minute<1320))return {room:'home',action:'At home'};
 if(minute<420||minute>=1320)return {room:'away',action:'Sleeping'};
 if(minute<480||minute>=1110)return {room:'away',action:'At home'};
 const day=Math.floor(t/1440),campus=s.setup.set==='school';
 if(campus&&day%7<5&&minute<1050){
    const [room,action]=period(c,t);
    return {room,action};
 }
 if(campus)return minute>=1050&&day%7<5?{room:'away',action:'Walking home'}:weekend(id,day,minute);
 const destinations=['main','courtyard','cafe','library','studio','roof'];
 const venue=destinations[seedOf(id+'/'+day+'/'+Math.floor(minute/120))%destinations.length];
 if(minute>=1050)return {room:venue,action:'Taking a break'};
 if(minute<600)return {room:'lecture',action:'Planning the day'};
 if(minute>=720&&minute<780)return {room:'cafe',action:'Having lunch'};
 if(minute>=900)return {room:clubs[c.club][1],action:clubs[c.club][2]};
 return {room:venue,action:'Following a lead'};
}
function weekend(id,day,minute){
 if(minute<570||minute>=1050)return {room:'away',action:'At home'};
 const rooms=['courtyard','club','library','gym','main','away'];
 const room=rooms[seedOf(id+'/'+day+'/'+Math.floor(minute/120))%rooms.length];
 return {room,action:room==='away'?'Running errands':'At a weekend activity'};
}
export function stockParty(draft,count,rng=diceFor(draft.seed+'|'+draft.cast.length)){
 for(let n=0;n<count&&draft.cast.length<rosterLimit;n++)draft.cast.push(generateFriend(draft,rng));
}
export function canDate(s,id){
 const p=s.people[id],c=s.setup.cast[p?.index],u=s.setup.player;
 return !!c&&s.setup.arc!=='off'&&p.known&&c.role!=='sibling'&&teenAges.includes(c.age)&&teenAges.includes(u.age)&&Math.abs(c.age-u.age)<=1;
}
