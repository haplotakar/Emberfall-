// Within each collection the one-based number is saved on cards and worlds.
// Keep the order fixed. A portrait is art only, independent of role or species.
export const collections={all:'All collections',saved:'Favorites',city:'City life',heart:'After hours',wild:'Otherworld',guild:'Adventurers',spell:'Magic & royalty',stars:'Futures',classic:'Originals'};
const sheets={
 city:[
   'Flower shop|Chestnut hair and brown eyes, white daisies|florist brown bun smile apron',
   'City architect|Black bob, dark eyes and silver earrings|office suit business',
   'Backstage|Dark curls and gold hoops|drummer jazz dark skin brown eyes curly',
   'Bookshop|Blonde braid, green eyes and glasses|books scarf braids',
   'Coffee break|Tousled black hair and brown eyes|barista cafe apron blush',
   'The reporter|Short twists and glasses|journalist dark skin brown eyes smile',
   'At the bakery|Ginger hair, stubble and freckles|red green eyes cheerful baker',
   'Office hours|Slicked black hair and navy suit|business office sharp',
   'Courtroom|Dark brown waves, gold earrings|lawyer red blazer mature parent',
   'The inn|Dark hair with a silver streak|kimono bun mature parent mother',
   'The doctor|Black curls, dark eyes and teal shirt|medical stethoscope brown skin mature parent',
   'Sunday tea|Silver hair and a lilac scarf|teacher older retired grandmother kind',
   'Innkeeper|White hair and a curled mustache|moustache older grandfather wrinkles',
   'Clockmaker|Gray beard and round glasses|older grandfather parent dark skin watchmaker',
   'First responder|Short dark hair, warm smile|father mature paramedic uniform',
   'The artist|Long black curls and a trimmed beard|painter black turtleneck parent mature'
 ],
 heart:[
   'First snowfall|Strawberry blonde ponytail, blue eyes|laugh smile turtleneck',
   'Midnight moon|Long black hair, violet eyes, crescent clip|musician pin purple',
   'Bright spark|Black curls with a teal streak|yellow brown skin photographer',
   'Quiet afternoon|Long brown waves, amber eyes and freckles|illustrator blush sweater',
   'Late train|Black hair, brown eyes, shy smile|blush actor turtleneck',
   'Moonlight|Silver hair tied back and blue eyes|piercing ice cool black coat',
   'Dance rehearsal|Braids and black headphones|dark skin coach dancer brown eyes',
   'Dinner date|Tumbled brown hair and a grin|blue chef smiling',
   'Indie night|Midnight blue hair and golden eyes|band singer hair clips',
   'Lavender|Dark braids and violet eyes|purple gold scarf dark skin',
   'Firecracker|Cropped pink hair and a wink|short earrings red jacket laugh',
   'After hours|Dark bun and slim gold glasses|mature manager professional office',
   'Rooftop jog|Auburn curls, green eyes and freckles|athlete tan red hair',
   'Golden hour|Long blonde hair and green eyes|blue scarf wavy',
   'Old rival|Spiked brown hair, scar across the eyebrow|jacket stubble tan',
   'The cellist|Long black hair with a crimson scarf|cello musician mature'
 ],
 wild:[
   'Mountain dragon|Crimson hair, amber eyes and dark horns|dragonkin red golden',
   'Autumn kitsune|White braid, fox ears and golden eyes|kimono shrine red',
   'Forest elf|Ice blue hair and green eyes|ranger pointed ears dark skin hood',
   'Ginger tabby|Orange cat ears, green eyes and whiskers|neko feline catkin',
   'Jade dragon|Dark teal hair, antlers and amber eyes|dragonkin horns scales',
   'Snow kitsune|Silver hair, fox ears and red eyes|white kimono',
   'Woodland elf|Blonde hair, blue eyes and leaves|archer pointed ears green',
   'Grey wolf|Gray fur, golden eyes and burgundy scarf|beastkin wolf ears',
   'Orc chieftain|Green skin and red braids|tusks fur warrior mature',
   'Ribbon minstrel|Blonde half-elf, blue eyes and red bow|hair ribbon ponytail sapphire traveler',
   'Tide guardian|Blue skin and pearl-white eyes|fin ears ocean mermaid aquatic',
   'Desert lynx|Dark brown hair and golden hood|archer cat ears freckles tan',
   'Orc swordsman|Red skin with black hair and tusks|armor soldier',
   'Master smith|Copper beard and braids|red ginger dwarf blacksmith laughing mature',
   'Raven spirit|White hair, black feathers and amber eyes|bird wings shapeshifter',
   'Mountain tiger|Striped white fur and blue eyes|monk beastkin beads'
 ],
 guild:[
   'Knight captain|Red hair, green eyes and blue mantle|armor paladin sword soldier',
   'Sanctuary|Black braids, gold beads and ivory veil|healer cleric dark skin',
   'Tavern keeper|Brown braid, blue ribbon and a big smile|inn host laughing',
   'Elven archer|Long lilac hair and blue eyes|elf lavender ranger pointed ears',
   'Mercenary|Short twists and a long cheek scar|dark skin sword gray eyes armor',
   'The scholar|Blonde hair, violet eyes and glasses|purple books',
   'Wayfarer|Black hair, blue eyes and red scarf|isekai adventurer smile',
   'Night thief|Teal hair and a hood with gold trim|rogue assassin dark',
   'The tinkerer|Red braids, freckles and goggles|ginger dwarf engineer steampunk',
   'Guild leader|Silver hair, amber eyes and gilded collar|mature commander parent',
   'Warrior|Black ponytail and geometric cheek markings|tattoo tan fur mature',
   'Temple elder|White braids and blue eyes|silver older cleric grandmother',
   'The wizard|White beard and a starry hat|grandfather dark skin older mage glasses',
   'Royal guard|Red hair, scar and gold armor|beard blue eyes paladin knight mature',
   'A warm welcome|Curled brown mustache and joyful smile|moustache tavern innkeeper older father',
   'Desert guide|Indigo turban and short dark beard|traveler brown eyes tan mature'
 ],
 spell:[
   'Princess|Strawberry blonde hair and teal eyes|blue gown tiara aqua',
   'Night queen|Black waves and a purple crystal crown|dark skin royalty regal',
   'Court diviner|Black fringe and red eyes|gold crescent ruby kimono',
   'Spell archive|Mint green curls and round glasses|books freckles archivist',
   'Prince|Blonde hair and green eyes|crown royalty',
   'Blood moon|Long black hair and crimson eyes|sorcerer villain red vampire',
   'High king|Auburn locs and a gold crown|dark skin beard royalty mature parent',
   'Apprentice|Lilac hair and oval glasses|wizard purple mage violet eyes',
   'Violet witch|Auburn waves and purple eyes|hat flowers magic',
   'Queen mother|White curls and a pearl necklace|older crown grandmother royal',
   'Elven enchantress|Forest green hair and golden eyes|elf leaves flowers',
   'Moon oracle|Silver hair, violet eyes and white hood|crescent priestess',
   'Rune master|Gray beard and gold spectacles|teacher professor gray hair older glasses',
   'Velvet court|Burgundy hair and golden eyes|red amber noble lord',
   'Jade emperor|Dark topknot, beard and gold crown|parent mature royalty',
   'Elven king|Long white hair and blue eyes|older elf beard silver crown'
 ],
 stars:[
   'The captain|Black hair, blue eyes and crisp uniform|starship military',
   'Sky pilot|Coral curls and amber eyes|pink headset freckles tan',
   'Ship mechanic|White braids and raised goggles|dark skin engineer silver hair',
   'Android|Silver bob, gold eyes and body plating|robot cybernetic white',
   'Salvager|Dark curls and a cheek scar|beard tan spacesuit',
   'The inventor|Brown hair and thin glasses|scientist robotics lab',
   'Blue android|Pale blue hair and bright blue eyes|robot cybernetic',
   'Orbital courier|Dark blue skin and pointed ears|alien silver bald',
   'Veteran|White undercut and a glowing red eye|cyborg cybernetic armor dark skin mature',
   'Pop idol|Blue and pink waves with star earrings|music singer purple',
   'Neon detective|Wet black hair and red highlights|rain noir cyberpunk',
   'Ship physician|White hair, teal eyes and lavender skin|doctor alien pointed ears',
   'The admiral|Silver hair and a diagonal scar|uniform older military',
   'Explorer|Shaved head and a short beard|bald dark skin spacesuit mature',
   'Deck officer|Auburn hair, freckles and green eyes|red smile',
   'The ambassador|Violet skin, horns and a silver beard|alien older diplomat'
 ]
};
export const newFaces=Object.entries(sheets).flatMap(([set,rows])=>rows.map((row,i)=>{
 const [name,detail,tags]=row.split('|');
 return {key:'face-'+set+String(i+1).padStart(2,'0'),set,name,detail,tags,gender:i%8<4?'Female':'Male'};
}));

const words=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .replace(/\bgrey\b/g,'gray').replace(/\bblond\b/g,'blonde').replace(/\belven\b/g,'elf')
 .split(/[^a-z0-9]+/).filter(Boolean);
export function catalog(classic,presets){
 const originals=Object.values(presets).flatMap(p=>p.people);
 const old=classic.map((key,i)=>{
   if(key==='ribbon')return {key,set:'classic',gender:'Female',name:'Ribbon traveler',detail:'Blonde half-elf with blue eyes',tags:'red bow ponytail hair sapphire'};
   const n=(i-1)%originals.length,[name,job]=originals[n];
   return {key,set:'classic',gender:n%2?'Male':'Female',name,detail:job,tags:''};
 });
 // The ribbon traveler also includes the original full-length illustration.
 return [old[0],...newFaces,...old.slice(1)].map(p=>({...p,
    tokens:words([collections[p.set],p.name,p.detail,p.tags].join(' '))}));
}
export function findFaces(all,{set='all',gender='',text='',favorites=[]}={}){
 const terms=words(text);
 return all.filter(p=>(set==='all'||(set==='saved'?favorites.includes(p.key):p.set===set))&&
   (!gender||p.gender===gender)&&terms.every(word=>p.tokens.some(t=>t.startsWith(word))));
}
export function favoriteKeys(all,value){
 const allow=new Set(all.map(p=>p.key));
 try{
   const keys=JSON.parse(value);
   if(Array.isArray(keys))return [...new Set(keys.filter(k=>allow.has(k)))];
 }catch{}
 return [];
}

// Start with a mix suited to the world. Filtering always uses the whole library.
export function forWorld(all,preset){
 const sets={
   modern:['city','heart','stars','wild','guild','spell'],
   fantasy:['wild','guild','spell','heart','city','stars'],
   arcane:['heart','wild','city','spell','guild','stars'],
   isekai:['guild','spell','wild','stars','city','heart']
 };
 const groups=(sets[preset]||sets.modern).map(key=>all.filter(p=>p.set===key));
 const originals=all.filter(p=>p.set==='classic');
 const result=[originals[0]];
 for(let i=0;i<4;i++)for(const group of groups){
   const j=(i%2)*2+(i>1?8:0);
   result.push(...group.slice(j,j+2),...group.slice(j+4,j+6));
 }
 return [...result,...originals.slice(1)];
}
