// Questions collect authored canon. No option is selected until the player chooses it.
export const q=(key,label,...options)=>({key,label,options});
import {countries,cityNames,districtNames,modernWorld} from './regions.js';
const dependent=(key,label,options)=>({key,label,options});
export const resolveChoices=(item,a)=>typeof item.options==='function'?item.options(a):item.options;
export const resolveLabel=(item,a)=>typeof item.label==='function'?item.label(a):item.label;
export function worldQuestions(type){
 const modern=modernWorld(type),arcane=type==='arcane',crossing=type==='isekai';
 const geography=modern?[
  q('country','Which country do you live in?',...countries),
  dependent('city',a=>a.country?'Where in '+a.country+' do you live?':'Which city, town or region?',a=>cityNames(a.country)),
  dependent('district',a=>'Which neighborhood'+(a.city?' in '+a.city:'')+' feels like home?',districtNames),
  q('land','What is this part of town like?','A lively shopping street','A sleepy suburb','A high-rise district','A historic quarter','A seaside community','A university district','An arts neighborhood','A rural village','A commuter town'),
  q('home','What kind of home do you have?','Studio apartment','Apartment in a high-rise','Room in a shared house','Room above a shop','Detached house','Family townhouse','University residence for adults','Renovated old house','Penthouse','A place I am staying temporarily'),
 ]:[
  ...(crossing?[
    q('earth','Where on Earth did your previous life begin?',...countries),
    dependent('hometown',a=>'Which place do you remember most'+(a.earth?' in '+a.earth:'')+'?',a=>cityNames(a.earth)),
    q('arrival','How did you cross between worlds?','Reincarnation','A summoning ritual','An accidental portal','I woke up inside a game','I was pulled into a book','A deal with a deity','I switch worlds in my sleep','A deliberate journey'),
    q('keepsake','What crossed over with you?','A phone with no signal','My old skills','A strange inventory screen','A familiar pet','A family heirloom','Pieces of my memory','Nothing at all'),
    q('returning','Is going home possible?','Nobody knows','A portal opens on a certain day','I can travel back and forth','I must complete a quest','There is no way back','I would rather stay'),
    q('land','What world did you enter?','A kingdom in the clouds','A ruined game world','A peaceful farming realm','A realm ruled by monsters','An empire of spirits','An enchanted academy for adults','A giant dungeon city','A steam-powered republic'),
    q('status','Who are you in this place?','An unknown outsider','A hero by mistake','A visitor hiding their origin','A noble with memories of Earth','A local with a second life','The supposed villain','A traveling merchant'),
    q('gift','Did crossing change your abilities?','A knack for languages','A rare magical affinity','An appraisal skill','The power to craft','An unusually large mana pool','A hidden curse','No special advantage')
  ]:[
    q('land','What kind of fantasy world is this?','A high fantasy kingdom','A misty frontier','An archipelago of city-states','An ancient forest','A fallen empire','A dragon dominion','A desert of moving cities','A land of eternal winter','A realm of floating islands','A clockwork civilization'),
    q('ageOf','What is this era known for?','Ancient ruins','An age of exploration','A long peace','A war just ended','A magical renaissance','The return of dragons','The birth of machines'),
    q('wild','What lies beyond the roads?','Hidden shrines','A maze of dungeons','Territorial beasts','Ruins under the lake','Wandering spirits','Enemy territory','Safe and settled farms')
  ]),
  dependent('settlement','Where do you live?',a=>[...(/cloud|floating/i.test(a.land)?['An airship port','A floating citadel']:/forest/i.test(a.land)?['A treetop village','A woodland sanctuary']:/desert/i.test(a.land)?['An oasis caravanserai','A city on wheels']:/winter/i.test(a.land)?['A fjord village','An ice citadel']:/monster|dragon/i.test(a.land)?['A cliffside stronghold','A lair in the mountains']:[]),'The royal capital','A trading port','A frontier village','A fortified town','A farming village','A guild city','A remote temple','An independent city-state']),
  q('home','Where do you stay?','Room above an inn','Cottage','Guild quarters','Family estate','Tower apartment','Room at a temple','Forest hideaway','A cave in the hills','A traveling caravan','A cabin aboard a ship')
 ];
 return [
   ...geography,
   q('household','Who shares your home?','I live alone','A roommate','A childhood friend','A sibling','A parent','My partner','A trusted companion','A new acquaintance'),
   modern?q('job','How do you spend most weekdays?','Office work','University studies as an adult','Freelance work','Running a small shop','Working at a café','Making art or music','Night shifts','Looking for work','Taking time off','Final year of high school (18+)',...(arcane?['Magic academy student (18+)']:[])):
    q('job','How do you make a living?','An adventurer at the guild','A student of the archives','An artisan','A merchant','A healer','A guard','A farmer','A wandering scholar','Between jobs','Adventurer academy student (18+)','Magic academy student (18+)'),
   q('people','Who do you know around here?','A circle of old friends','Coworkers','New neighbors','A creative community','A friendly rival','A teacher or mentor','Nobody yet'),
   ...(modern&&!arcane?[]:[arcane?
     q('folk','Who walks among ordinary people?','Spirits','Shapeshifters','Vampire families','Kitsune and other yokai','People with inherited powers','Dragons in human form','A mixture of magical peoples','Only humans'):
     q('folk','Who lives in this realm?','Many peoples living together','Only humans','Elves and half-elves','Dragons in human form','Beastfolk clans','Spirits and fae','Demons and angels','Kitsune and other yokai','Vampire families')]),
   ...(arcane?[
     q('veil','How do the two worlds meet?','A station after the last train','A market visible at dusk','Reflections in shop windows','Hidden doors in plain sight','They coexist openly','Only during storms'),
     q('price','What keeps the peace?','An old treaty','A network of wards','Fear of exposure','A citizen patrol','A fragile balance of favors','Nothing does')
   ]:[]),
   modern?arcane?q('ruler','Who watches the supernatural?','A secret agency','Ancient families','Licensed guilds','Local spirit guardians','A research institute','No one'):
    q('ruler','Who has the most influence locally?','Independent businesses','The arts scene','A university','City hall','An influential company','A neighborhood association','Community organizers'):
    q('ruler','Who holds power?','A royal house','A council of guilds','An ancient dragon','Independent communities','A temple order','A demon court','A merchant league','A rebel alliance'),
   modern?q('transport','How do you usually get around?','On foot','By train','By bus','By bicycle','By car','By motorcycle'):
    q('transport','How do you travel locally?','On foot','On horseback','By carriage','By boat','By airship','Through gates'),
   q('season','What season is it?','Spring','Summer','Autumn','Winter','Rainy season','Dry season',...(modern?[]:['Eternal twilight','A second spring'])),
   q('tension','What is happening in the community?','A peaceful routine','A rivalry between factions','Scarce resources','A growing mystery','An approaching festival','A wave of newcomers','A competition','A disappearance','A struggle over a local landmark'),
   q('magic','Does magic exist?',...(type==='modern'?['No','Yes']:['Yes','No']),'Only a hidden few know about it')
 ];
}
export function magicQuestions(){
 return [q('source','Where does magic come from?','Innate gifts','Learned spells','Divine favor','A pact','Runes & artifacts'),
   q('users','Who can use magic?','Anyone with training','Certain bloodlines','Only nonhumans','Chosen individuals','Only the player'),
   q('cost','What does a spell consume?','Mana','Health','Money','No resource'),
   q('visibility','How does society treat magic?','Everyday magic','Rare and wondrous','Kept secret','Outlawed'),
   q('limits','What can magic never do?','Change someone’s feelings','Bring back the dead','Alter time','Break a sworn oath','No known limits')];
}
const talents={
 Human:['A sharp memory','Reading people','A knack for languages','Athletics','Craftsmanship','Playing music by ear','Drawing from memory','Cooking for a crowd','First aid','Negotiating','Finding a way through unfamiliar places','Solving puzzles','Making people laugh'],
 Dragon:['Fire breath','Storm calling','Healing scales','Shapeshifting','Guarding a hoard'],
 Elf:['Archery','Plant lore','Keen hearing','Rune reading','Long memory'],
 'Half-elf':['Diplomacy','Archery','Light magic','Rapid learning','Finding hidden paths'],
 Demon:['Shadow stepping','Bargains','Hellfire','Fearless resolve','Rune carving'],
 Angel:['Healing','Protective light','Flight','Warding','Sensing distress'],
 Spirit:['Passing through walls','Whispering on the wind','Shaping mist','Sensing memories','Invisibility'],
 Vampire:['Night vision','Mists','Unusual strength','Rapid healing','Keen hearing'],
 Werewolf:['Tracking by scent','Pack coordination','Shifting form','Great endurance','Healing'],
 Kitsune:['Foxfire','Shapeshifting','Illusions','Reading emotions','Warding a shrine'],
 Fae:['Glamour','Bargains','Growth magic','Finding hidden paths','Flight'],
 Beastfolk:['Agility','Tracking','Animal empathy','Climbing','Powerful senses'],
 Merfolk:['Water shaping','Underwater navigation','Song magic','Mending coral','Storm sense'],
 Shapeshifter:['Copying an appearance','Animal forms','Blending in','Changing voice','Rapid adaptation'],
 Android:['Pattern recognition','Machine interfaces','Extreme precision','Strength','Repair'],
 Celestial:['Gravity','Starlight','Navigation','Astral projection','Reading constellations'],
 'Reincarnated hero':['A former profession','Appraisal','Crafting','An unusual skill tree','A gifted memory']
};
function originOptions(species){
 if(species==='Dragon')return ['An ancient mountain clutch','The last of a royal line','A guardian sworn to a city','Raised among humans','An egg found in the ruins'];
 if(species==='Kitsune')return ['A mountain shrine','A family of wandering foxes','A human household','A spirit court','A city hidden in plain sight'];
 if(species==='Android')return ['An independent workshop','A corporate lab','A forgotten factory','A family project','A distant future'];
 if(species==='Human')return ['Born locally','A different country','A rural community','A large city','Always on the move','A seaside town','Above the family shop','A quiet suburb','A mountain village','A boarding school','Between two households'];
 return ['A family of my own kind','A human community','A hidden realm','A mixed household','A forgotten age','My past is a mystery'];
}
export function speciesQuestions(species){
 return [
 q('origin',species==='Human'?'Where did you grow up?':'How did your story begin?',...originOptions(species),...(species==='Human'?[]:hiddenOrigins)),
 q('upbringing','Who shaped your early life?','My family','A mentor','A close friend','An entire community','I raised myself','I remember very little',...(species==='Human'?['My foster family','My grandparents','An older sibling','A coach','A neighbor who took me in']:['A human foster family']),'My adoptive parents','The people at a sanctuary'),
 q('training','How did you learn your skills?','Formal training','Trial and error','An apprenticeship','On the road','By necessity','An inherited gift'),
 q('promise','What do you carry from your past?','An unfinished promise','A debt','A treasured friendship','An unanswered question','A clean slate','A family recipe','A second chance','A rivalry','An unsent letter'),
 q('abilities','What talent sets you apart?',...(talents[species]||['Unusual strength','A sharp memory','Healing','Reading people','Stealth'])),
 q('goal','What do you want most?','Find a home','Protect a friend','Build a new life','Discover the truth','Become powerful','Understand myself','Make the team','Reunite with an old friend','Open a shop','See the world','Find someone to love')];
}
export function personalityQuestions(type){
 const specific={
  Tsundere:['What brings out their defensive side?','Being complimented','Being caught helping','Public attention','Fear of rejection'],
  Dandere:['What lets them open up?','A private walk','A shared hobby','Patient silence','A familiar place'],
  Kuudere:['How does their composure slip?','A rare smile','An overly practical gift','A moment of honesty','A protective gesture'],
  Yandere:['What feeds their jealousy?','Fear of being forgotten','A past betrayal','A rival','A secret they cannot share'],
  Deredere:['How do they express their joy?','Open compliments','Thoughtful gifts','Shared adventures','Cheerful jokes']
 };
 return [q('trigger',...(specific[type]||['When is their '+type+' side most noticeable?','Around close friends','When nervous','In private','Under pressure'])),
 q('voice','How do they usually speak?','Wry','Formal','Direct','Gentle','Playful','Poetic'),
 q('care','How do they show they care?','Acts of service','Teasing banter','Remembering little details','Spending time together','Direct honesty'),
 q('fear','What do they find hard to admit?','Loneliness','Their ambitions','A past mistake','They need help','Their feelings')];
}
export function historyQuestions(rel){
 return [q('past',rel==='stranger'?'Why have you never met?':'What history do you share?',...(rel==='stranger'?['I just arrived','They are passing through','Our paths never crossed']:rel==='rival'?['A disputed victory','A broken promise','A family feud','A friendly competition']:['Grew up together','Traveled together','Shared a workplace','One saved the other','An old promise'])),
 q('now','Where do things stand?','At ease','A little awkward','Guarded but curious','Keeping a secret','Unresolved tension')];
}
export function arcQuestions(arc){
 const childhood=arc.includes('Childhood'),rival=/rival|enemies|frenem/i.test(arc);
 return [q('shared',childhood?'Which childhood memory still matters?':rival?'Why are you at odds?':'What connects you in this arc?',...(childhood?['A hidden treehouse','A promise under fireworks','An old summer by the water','A farewell at the station']:rival?['A past betrayal','Competing ambitions','Families on opposing sides','A misunderstanding']:['A shared ambition','A difficult choice','Unfinished business','A chance encounter'])),
 q('turn',childhood?'What has changed between you?':'What starts to change things?','A reunion after years apart','A moment of unexpected kindness','A crisis','A secret revealed','An ordinary day together'),
 q('first','How might feelings begin?','They fall first','They deny their feelings','A slow discovery','Leave it to the story')];
}
export function sceneQuestions(genre,kind){
 const adventure=['Magic','Mystery','Intrigue','Adventure','Everyday','Survival'].includes(genre);
 return [
 q('setup',adventure?'What draws you into this '+genre.toLowerCase()+' story?':'What brings everyone together?',...(adventure?['Someone needs help','Personal curiosity','A debt to repay','A paid job','A threat to my home']:['A chance encounter','An invitation','A planned meeting','A shared obligation'])),
 q('stake',adventure?'What is at stake?':'What matters in this scene?','A friendship','A reputation','An important secret','The whole community','Nothing yet'),
 q('complication',kind==='festival'?'What happens during the festival?':'What complicates things?','Nothing, let it unfold','Someone arrives unexpectedly','A rumor spreads','A sudden storm','Time is running out'),
 q('tone','What should it feel like?','Cozy','Anime comedy','Drama','Suspense','Bittersweet','Adventure')];
}
export const canon=(qs,answers)=>qs.filter(item=>answers[item.key]).map(item=>resolveLabel(item,answers)+' '+answers[item.key]).join('\n');


export function castQuestions(species,name){
 const qname=name||'this character';
 return [
   q('origin','What shaped '+qname+' growing up?',...(species==='Dragon'?['A remote mountain home','Ancient guardianship','Exile from the clan','Living among humans']:['A tight-knit community','An isolated childhood','Years on the road','A life of privilege','A new life in this world']),...(species==='Human'?['A family business','Moving between schools','A big extended family','Life in a coastal town','Being raised by grandparents','A childhood friend who moved away']:hiddenOrigins)),
   q('feature',species==='Human'?'How would you recognize '+qname+' in a crowd?':'What makes this '+species.toLowerCase()+' recognizable?',...(species==='Half-elf'?['Fine pointed ears','Bright eyes and a red ribbon','A leaf-shaped pendant','An unusual accent']:species==='Dragon'?['Curved horns','Scales like gemstones','A long shadow with wings','Glowing eyes']:['A distinctive voice','A well-worn pendant','A bright smile','A careful, formal manner','A quick wave','A contagious laugh','A favorite scarf','A sketchbook always in hand'])),
   q('priority','What drives '+qname+' today?','Earn money','Build friendships','Finish work','Recover energy'),
   q('training','How did they learn their skills?','Formal training','Trial and error','An apprenticeship','On the road','An inherited gift'),
   q('abilities','What talent makes them stand out?',...(talents[species]||['Strength','Memory','Healing','Empathy','Stealth'])),
   q('weakness','What makes life difficult?','A broken promise','Someone counting on them','A shortage of money','A forbidden talent','No pressing problem','Fear of disappointing family','A new job','A friendship on the rocks','Too many commitments')
 ];
}
const setups={
 'Someone needs help':'A request for help arrives.',
 'Personal curiosity':'One detail refuses to fit the rest of the story.',
 'A debt to repay':'An old debt has come due.',
 'A paid job':'Someone has offered a reward.',
 'A threat to my home':'Home is in danger.',
 'A chance encounter':'No one planned to meet here.',
 'An invitation':'A handwritten invitation brought everyone here.',
 'A planned meeting':'The appointed hour has come.',
 'A shared obligation':'A promise brought everyone together.'
};
const stakes={'A friendship':'A friendship hangs in the balance.','A reputation':'Someone’s reputation is on the line.','An important secret':'An important secret may come to light.','The whole community':'Everyone here has something to lose.','Nothing yet':''};
const complications={'Nothing, let it unfold':'','Someone arrives unexpectedly':'Footsteps approach from an unexpected direction.','A rumor spreads':'The same rumor passes from table to table.','A sudden storm':'Thunder interrupts the conversation.','Time is running out':'There is little time left.'};
export function sceneNotes(o){
 const sentence=(map,key)=>!key?'':Object.hasOwn(map,key)?map[key]:key+(/[.?!…]$/.test(key)?'':'.');
 return [sentence(setups,o.setup),sentence(stakes,o.stake),sentence(complications,o.complication)].filter(Boolean).join(' ');
}

// A separate set of optional follow-ups. Birth, upbringing and present-day
// belief can disagree without the narrator silently correcting the author.
export const hiddenOrigins=[
 'Abandoned and raised by humans','Found as a baby after a disaster','Secretly exchanged at birth',
 'Sent away to escape a hunt','An egg left on a doorstep','Adopted after crossing worlds',
 'Raised in a sanctuary','Taken in by another species','Survived the fall of a clan',
 'Born under a human disguise','Memories sealed by magic','Reborn without memories'
];
export function lineageQuestions(){
 return [
   q('beginnings','How did this story begin?',...hiddenOrigins,'Born into a family in hiding','Grew up among their own kind','No one knows'),
   q('guardians','Who raised them?','A human family','One human parent','Human foster parents','Two human shopkeepers','A human farming village','Staff at a children’s home','A wandering healer','A shrine keeper','An adventuring party','A magical creature in disguise','Family of their own kind','They grew up alone'),
   q('truth','Did the people raising them know the truth?','They never knew','They suspected something','They knew and kept it secret','They knew and told the child','Only one of them knew','No one was there to tell them'),
   q('belief','What do they believe about themselves now?','They believe they are human','They believe their everyday form is real','They have doubts','They know exactly what they are'),
   q('memory','What do they actually remember?','A kitchen full of familiar voices','A lullaby in a forgotten language','Being carried through a storm','A name no one uses now','Growing up in an ordinary human home','Waking up alone in a strange place','Nothing before the day they were found'),
   q('token','What survives from their past?','A locket that never opens','A blanket embroidered with a crest','A letter in an unfamiliar hand','A cracked fragment of shell','A photograph with a face missing','A charm that grows warm at night','A recurring dream','A birthmark that changes shape','No keepsake'),
   q('clue','What might make them question their past?','A stranger recognizes a family crest','An impossible reflection','A familiar song in a language they never learned','An old record gives a different name','A power surfaces in a moment of danger','An animal responds to an unspoken thought','A sealed letter opens on its own','An unexpected family confession')
 ];
}
