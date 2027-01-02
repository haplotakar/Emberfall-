import {q,resolveChoices} from './questions.js';
import {speciesOf} from './magic.js';
import {designOptions,fillFit,sampleStyle} from './design-options.js';
import {sexOf} from './names.js';

// Six individual heritage questions for every selectable ancestry. These are fiction
// prompts, not game permissions. Mechanical effects remain with the simulation.
export const heritage={
 Human:[
  'What helped shape their features?|A coastal upbringing|Mountain life|City life|Years on the road|A family of artists',
  'What feature runs in the family?|A dimple on one side|Thick curls|An angular nose|A distinctive smile|Unusual eyes',
  'What does their work leave behind?|Ink on their fingers|Weathered hands|A pencil behind one ear|A dancer’s posture|Trace of flour',
  'What is their most recognizable gesture?|Tucking back a strand of hair|Drumming their fingers|Touching a pendant|Adjusting their glasses|A small half-smile',
  'What links them to home?|An embroidered cuff|An heirloom ring|A woven bracelet|A worn photograph|A lucky coin',
  'What subtle detail tells a story?|A faded travel stamp|A tiny burn mark|A carefully mended sleeve|A second watch|A name inside a locket'],
 Dragon:[
  'How large is the true form?|As tall as a castle|Large enough for a rider|As large as a horse|A long river serpent|Small enough to perch on a shoulder',
  'What do the scales look like?|Black with gold edges|White as frost|Iridescent sapphire|Jade and pearl|Burnished copper|Ruby red',
  'What kind of horns?|Sweeping silver horns|Antler-like branches|Two short black horns|A crown of crystal|No horns',
  'What carries them through the air?|Great leather wings|Feathered wings|A current of cloud|A ring of flame|They cannot fly',
  'How is their tail shaped?|Long and barbed|Feathered tip|A broad fin|Spiked armor|A slender whip',
  'What is their breath like?|Blue fire|Golden flame|Ice crystals|Lightning|Healing mist|A cloud of stars'],
 Elf:[
  'How long are their ears?|Short pointed ears|Long upward tips|Long swept-back ears|Nearly human ears|One notched tip',
  'How are their ears adorned?|Silver chains|Moonstone studs|Leaf cuffs|A family crest|No ornaments',
  'Which elven lineage shapes them?|Forest kin|High citadel clan|Sea elves|Nomadic sky elves|An urban family',
  'How do their eyes catch the light?|Fine gold ring|Soft green glimmer|Starry flecks|Vertical pupils|No unusual glow',
  'What marks their age?|An ageless face|Silver at the temples|Lines from laughter|A growing vine tattoo|A bead for each decade',
  'What follows their magic?|Floating leaves|Soft chimes|A scent of pine|Pale motes of light|A breeze'],
 'Half-elf':[
  'How pointed are their ears?|Barely pointed|Short and sharp|One ear more pointed|Long swept tips|Round like a human’s',
  'How do they wear their hair around their ears?|Tucked behind both ears|Hiding the tips|Braided back on one side|Framing the ears|A ribbon above one ear',
  'What did they inherit from their elven family?|Luminous eyes|A graceful stride|A leaf-shaped birthmark|Silver hair streaks|An unusually clear voice',
  'What did they inherit from their human family?|Freckles|A strong jaw|A dimple|Curly hair|A crooked smile',
  'How does their mixed heritage show over time?|Slow aging|A single white lock|Seasonal eye color|Ordinary aging|A marking that changes shape',
  'What connects their two families?|A double-strand necklace|Two rings|An embroidered crest|A red ribbon|A travel journal'],
 Demon:[
  'How do their horns grow?|Sweeping black horns|Two red spirals|Crown of small points|Single ivory horn|No horns',
  'What shape are their pupils?|Vertical slits|Glowing rings|Dark stars|Solid black|Human pupils',
  'What kind of tail?|Spade tip|Thin and barbed|Forked|Armored|No tail',
  'How do their wings look?|Bat wings|Smoke|Fallen feathers|Scarlet glass|No wings',
  'Which marks show their power?|Ember tattoos|Glowing runes|Gold cracks|Dark veins|A seal on the hand',
  'What happens to their shadow?|Moves independently|Has horns of its own|Becomes wings|Turns red|Disappears'],
 Angel:[
  'How many wings?|One pair|Two pairs|Three pairs|A single wing|Wings of light',
  'What covers them?|White feathers|Golden feathers|Black flight feathers|Translucent crystal|Veils of light',
  'What forms their halo?|A ring of sunlight|An orbit of stars|A broken circle|Twin crescents|No halo',
  'Where is their sacred mark?|Forehead|Left palm|Above the heart|Shoulder blades|Both wrists',
  'What do their eyes reflect?|Sunrise|The night sky|Pure white light|Gold dust|The sea',
  'What follows them in flight?|Petals|Snow|Feathers|A single clear note|Sparks of light'],
 Spirit:[
  'What anchors their existence?|A sacred tree|A river|An old home|A family heirloom|An abandoned shrine',
  'How solid are they?|Fully tangible|Translucent edges|Made of mist|Only a silhouette|Solid in moonlight',
  'What color is their aura?|Pale blue|Jade|Warm amber|Lavender|Silver',
  'What happens where they step?|Flowers open|Puddles ripple|Frost appears|Nothing leaves a trace|Dust lifts',
  'What accompanies them?|Will-o’-wisps|A paper bird|Little bells|A ribbon of light|A drifting lantern',
  'How do they vanish?|Dissolve into leaves|Fade into glass|Become rain|Scatter into sparks|Disappear in a blink'],
 Vampire:[
  'How visible are their fangs?|Delicate points|Long ivory fangs|Only when hungry|One chipped fang|Hidden at will',
  'What changes in their eyes?|Scarlet irises|Black sclera|A golden ring|Glassy pupils|A violet shine',
  'How does moonlight affect their skin?|Pearl sheen|Luminous veins|A silver glow|Marble stillness|No change',
  'What hints at their era?|An antique watch|A mourning ring|A lace collar|An old signet|A fountain pen',
  'How do they appear in mirrors?|Perfectly ordinary|No reflection|A younger reflection|A blurred silhouette|A delayed echo',
  'How do they travel at night?|A flock of bats|Crimson mist|A wolf|An unusually quick stride|They walk normally'],
 Werewolf:[
  'What is the wolf form like?|Enormous quadruped|Tall upright wolf|Lean forest wolf|Heavy mountain wolf|Only a partial shift',
  'What color is the fur?|Charcoal|Reddish brown|Snow white|Gray with silver tips|Black and tan',
  'How do their ears look?|Tall and alert|Small and rounded|One torn ear|White-tipped|Dark with pale edges',
  'What distinguishes their tail?|Thick and expressive|Long and sleek|Short and curled|White tip|A black stripe',
  'How do their claws look?|Black curved claws|Ivory tips|Steel gray|Retractable|One broken claw',
  'What triggers visible changes?|The full moon|Strong emotions|A familiar scent|Danger|A conscious choice'],
 Kitsune:[
  'How many fox tails do they have?|One tail|Two tails|Three tails|Four tails|Five tails|Six tails|Seven tails|Eight tails|Nine tails',
  'What color is their fur?|Snow white|Golden blonde|Red fox|Deep black|Silver gray|White with red tips',
  'What do their fox ears look like?|Tall and pointed|Small and soft|Fluffy white ears|Black-tipped ears|One ear with a gold cuff',
  'What markings appear on their face?|Red cheek markings|A crescent on the forehead|Gold whisker lines|A white muzzle|No markings',
  'What color is their foxfire?|Sapphire blue|Pale green|Golden amber|Violet|Crimson|No foxfire',
  'What is their true shape?|A many-tailed fox spirit|A human silhouette with fox features|A giant shrine fox|A small fox with luminous eyes|A fox made of flame'],
 Fae:[
  'How large is the fae form?|Palm-sized|Human height|As tall as a tree|Size changes with the moon|The size of a songbird',
  'What wings do they have?|Butterfly|Dragonfly|Moth|Leaf veins|No wings',
  'Which court do they resemble?|Spring blossoms|Summer sun|Autumn leaves|Winter ice|The wild court',
  'What patterns shimmer on their skin?|Vines|Stars|Butterfly eyes|Snowflakes|Gold speckles',
  'What do they wear as a crown?|Thorns|Flowers|Acorns|Dewdrops|A single feather',
  'What spills from their magic?|Pollen|Glittering dust|Tiny seeds|Illusory fireflies|Glass petals'],
 Beastfolk:[
  'Which animal is their heritage?|Cat|Wolf|Rabbit|Lion|Tiger|Deer|Red panda|Bird of prey',
  'How much of the animal is visible?|Only ears and tail|Furred limbs|Animal head|Full coat|A few markings',
  'What colors are in the coat?|Black and white|Tawny|Silver|Red and gold|Brown with white spots',
  'What kind of ears or crest?|Triangular ears|Long and upright|Rounded ears|A feather crest|Soft folded ears',
  'What kind of tail?|Plumed|Long and agile|Short and fluffy|Striped|Feathered|No tail',
  'What feature do they use most?|Sharp claws|Quick paws|Strong hooves|A keen nose|Sensitive whiskers'],
 Merfolk:[
  'What shape is their aquatic form?|Fish tail|Serpentine tail|Twin fins|Webbed limbs|A seal-like body',
  'What colors are their scales?|Lagoon blue|Pearl|Sea green|Sunset orange|Dark iridescence',
  'How do they breathe in water?|Gills at the neck|Gills along the ribs|A pearl charm|Magic|They hold their breath',
  'What distinguishes their fins?|Flowing ribbons|Lionfish spines|Clear fan fins|Leaflike edges|Bioluminescent tips',
  'What do they carry from the sea?|Shell comb|Coral necklace|A broken compass|A string of pearls|Sea glass',
  'What lets them walk on land?|A change at low tide|A borrowed skin|A pair of legs at will|A spell|A mobility aid'],
 Shapeshifter:[
  'What shape do they return to?|A familiar human likeness|A great cat|A raven|A living shadow|A fluid mass of light',
  'What stays the same in every form?|Eye color|A birthmark|Voice|A silver strand of hair|The shape of the shadow',
  'How does a shift begin?|A ripple through the skin|A bright flash|A flicker in a mirror|Smoke gathers|A change in the eyes',
  'How precise are the disguises?|Exact likeness|Only broad features|A stylized copy|Only animals|Entirely original shapes',
  'What is hard to imitate?|Hands|Accents|Scars|The way someone walks|Reflections',
  'What do they leave behind?|A loose feather|Glittering dust|A scrap of fur|A damp footprint|No trace'],
 Android:[
  'What is their frame made of?|Brushed steel|White ceramic|Black carbon fiber|A synthetic skeleton|Living metal',
  'Where are the seams?|Around the wrists|At the jaw|Along the spine|At each joint|Completely hidden',
  'What do their optics look like?|Aperture rings|Faint display light|Natural irises|Twin camera lenses|A visor',
  'What is the color of their status lights?|Cyan|Amber|Pink|Lime|White',
  'What is their power source?|A visible chest core|A hidden battery|Solar panels|Clockwork|A magic crystal',
  'What detail suggests a personal history?|Serial number|Replacement forearm|Painted design|Worn edges|A handmade modification'],
 Celestial:[
  'What celestial body is their origin?|A dying star|A new moon|A wandering comet|A constellation|An eclipse',
  'How does their body appear?|Living starlight|A dark silhouette|Opalescent skin|A shifting nebula|A mirror of the sky',
  'What circles them?|Small moons|Rings of dust|Stars|Empty space|A single orbiting light',
  'What shines in their eyes?|An eclipse|Twin suns|Constellations|Crescent moons|A spiral galaxy',
  'Which symbol do they carry?|Astrolabe|Star chart|Sun disk|Moon pendant|Crystal sphere',
  'How does their presence change the air?|Gravity eases|Colors deepen|Time seems still|Stars appear overhead|Sounds soften'],
 'Reincarnated hero':[
  'What feature carried over from their previous life?|A scar|An eye color|A birthmark|A familiar smile|A way of moving',
  'What shows that they are a hero?|A sword crest|A glowing rune|An old injury|A divine tattoo|Nothing obvious',
  'How does their power manifest?|A radiant outline|Runes underfoot|A mantle of wind|A phantom weapon|A floating interface',
  'What remnant do they carry?|A broken phone|A medal|A key|A notebook|A faded photo',
  'What hints at their new lineage?|A family ring|Unusual ears|A lock of white hair|A tiny horn|An inherited weapon',
  'When do the two lives overlap?|During dreams|When they draw a weapon|In a mirror|At sunset|Under pressure'],
 Custom:[
  'What is their natural body like?|Humanlike|Animal-like|Avian|Reptilian|Aquatic|Made of energy|Entirely mechanical',
  'How large are they in that form?|Tiny|Small|Human-sized|Much taller than a human|Enormous|Variable',
  'What covers their body?|Skin|Fur|Scales|Feathers|Stone|Metal|Flame',
  'What special features do they have?|Antennae|Wings|Horns|Tails|Extra arms|Fins|Unusual ears',
  'What colors or patterns stand out?|Iridescence|Stripes|Gold markings|A dark gradient|Glowing lines',
  'What sets them apart from their kin?|An unusual voice|An old injury|A rare marking|A unique power|A family crest']
};
// The name is stored in cards and prompts. Swatches are a visual aid only.
export const eyeColors={
 'Sapphire blue':'#316cd9','Sky blue':'#91cffb',Teal:'#149994','Deep teal':'#096064',
 Turquoise:'#32d4c6',Aquamarine:'#8de9d3','Ice blue':'#c7ebf7','Midnight blue':'#293f80',
 'Emerald green':'#25ad71','Jade green':'#57bd8d','Forest green':'#267251',Olive:'#84844a',
 Hazel:'#a69249','Dark brown':'#563427','Honey brown':'#bd773c',Chestnut:'#95462e',
 Amber:'#e58d25',Golden:'#f8cf57',Black:'#27232c','Steel gray':'#697a89',
 Silver:'#c3ccd5','Pearl white':'#f7f5fc',Violet:'#8c52d3',Lavender:'#c4a2fa',
 Amethyst:'#a851bc',Indigo:'#5445bd','Rose pink':'#f481ad',Coral:'#ff8176',
 Crimson:'#b82447','Ruby red':'#ed334f',Copper:'#ba6644','Two different colors':'linear-gradient(90deg,#129a98 50%,#efaf40 50%)'
};
const entries=(section,rows)=>rows.map(([key,title,...options])=>({...q(key,title,...options),section}));
// Keep the three opening slots even on old drafts. Their remaining
// questions use numeric positions, and eye color has always been at 9.
const humanDetails=entries('Facial details',[
 ['brows','How are their eyebrows shaped?','Softly arched brows','Straight brows','Bold angled brows','Fine curved brows','Thick brows','An eyebrow with a small gap'],
 ['nose','What shape is their nose?','A straight nose','A softly rounded nose','A small upturned nose','A broad nose','A strong nose bridge','A gently curved nose'],
 ['smile','What stands out when they smile?','An easy grin','A shy smile','A smile that reaches the eyes','A crooked grin','A dimple on one cheek','A small gap between their front teeth','A reserved smile']
]);
const formKeys=['vessel','publicTrait','knows'];
const otherworldly=['Cool gray','Pale blue','Lavender','Otherworldly glow'];
const marks=['A streak of scales','A dusting of gold'];
export function lookAnswers(c,answers,legacy=false){
 const a={...answers};
 // Older Human drafts could have a form answer. Never promote it to a
 // disguise when finishing a draft or changing an unrelated detail.
 if(c.species==='Human'){
   for(const key of formKeys)delete a[key];
   if(legacy){
     if(otherworldly.includes(a.skin))delete a.skin;
     if(marks.includes(a.mark))delete a.mark;
     if(a.eyeShape==='Glowing irises')delete a.eyeShape;
   }
 }else for(const {key} of humanDetails)delete a[key];
 return a;
}
export function appearanceQuestions(cfg,c){
 const human=c.species==='Human',custom=c.species==='Custom',female=sexOf(c)==='Female',options=designOptions(cfg,c);
 const kind=speciesOf(c);
 const start=human?humanDetails:entries('Everyday form',[
   ['vessel','What does this '+kind+' look like in daily life?','Human','My true form','Human with a few visible traits','An illusion','An animal form'],
   ['publicTrait','Which heritage traits are visible in daily life?','None','Just the eyes','Just the ears','A tail','Small horns','A distinctive marking','All natural traits'],
   ['knows','Who knows their true nature?','Nobody','My closest friends','My family','Everyone'],
 ]);
 const shape=entries('Height & figure',[
   ['height','How tall are they in everyday life?','150 cm · 4′11″','155 cm · 5′1″','160 cm · 5′3″','165 cm · 5′5″','170 cm · 5′7″','175 cm · 5′9″','180 cm · 5′11″','185 cm · 6′1″','190 cm · 6′3″','200 cm · 6′7″'],
   ['build','What is their build like?',...options.build],
   female?['bust','How would you describe their bust?','Flat','Small','Medium','Full','Large','Very large']:['shoulders','How are their shoulders and chest built?','Narrow shoulders','Slender chest','Average proportions','Broad shoulders','Defined chest','Heavily muscled'],
   ['posture','How do they carry themselves?','Upright and composed','Relaxed','Poised and graceful','Light on their feet','Broad, confident stance','A slight slouch','Deliberate movements'],
   ['skin','What is their complexion?','Porcelain','Fair','Warm beige','Olive','Sun-kissed','Caramel','Brown','Deep brown','Ebony',...(human?['Warm tan','Golden brown','Light brown','Deep umber']:otherworldly)]
 ]);
 const face=entries('Face & eyes',[
   ['face','What shape is their face?','Oval','Heart-shaped','Round','Angular','Square jaw','High cheekbones','Soft and delicate','Long and narrow'],
   ['eyes','What color are their eyes?',...Object.keys(eyeColors)],
   ['eyeShape','What shape or quality do their eyes have?','Large and expressive','Almond-shaped','Sharp and upturned','Soft and downturned','Narrow and intense','Hooded','Round','Long lashes',human?'Deep-set eyes':'Glowing irises'],
   ['expression','What is their usual expression?','A warm smile','Quietly curious','A subtle smirk','Calm and unreadable','Serious','Sleepy','Bright and eager','A guarded look'],
   ['mark','Any distinctive details?','None','Light freckles','Beauty mark below one eye','An eyebrow scar','Dimples','A tattoo','A birthmark',...(human?['Sun freckles across the nose','A small scar on the chin','A mole on the cheek','A dimple on the chin']:marks)]
 ]);
 const hair=entries('Hair',[
   ['hair','What color is their hair?','Black','Dark brown','Chestnut','Blonde','Platinum blonde','Auburn','Copper red','Silver','White','Pink','Midnight blue','Purple','Mint green','Two-tone','Ash brown','Strawberry blonde','Dark auburn','Indigo','Teal tips'],
   ['length','How long is their hair?','Cropped','Ear-length','Chin-length','Shoulder-length','Mid-back','Waist-length','Hip-length','Floor-length','Shaved head'],
   ['texture','What is its texture?','Silky straight','Gently wavy','Curly','Coily','Fluffy','Tousled','Thick and layered','Fine and wispy'],
   ['style','How do they usually style it?',...options.style],
   ['hairDetail','What finishes the hairstyle?',...options.hairDetail]
 ]);
 const details=entries('Clothes & presence',[
   ['outfit','What do they usually wear?',...options.outfit],
   ['palette','Which colors define their outfit?','Black and red','White and gold','Navy and silver','Forest green and brown','Soft pastels','Midnight black','Cream and lavender','Teal and copper','Earth tones'],
   ['shoes','What do they wear on their feet?',...options.shoes],
   ['accessory','What accessory is always with them?',...options.accessory],
   ['voice','What does their voice sound like?',...options.voice],
   ['extra','What else completes the look?',...options.extra]
 ]);
 const traits=(heritage[c.species]||heritage.Custom).map((line,i)=>{
   const [title,...choices]=line.split('|');
   return {...q('trait'+i,title,...choices),section:human?'Personal details':(custom?kind:c.species)+' traits'};
 });
 return [...start,...shape,...face,...hair,...details,...traits];
}
export function completeLook(cfg,c,answers={},random=Math.random){
 const a=lookAnswers(c,answers);
 for(const question of appearanceQuestions(cfg,c)){
   const k=question.key;if(a[k])continue;
   const items=resolveChoices(question,a);
   const pick=list=>list[Math.floor(random()*list.length)];
   const ordinary=c.species==='Human'||a.vessel==='Human';
   if(k==='vessel')a[k]=c.hidden?'Human':'My true form';
   else if(k==='knows')a[k]=c.knows||'Nobody';
   else if(k==='publicTrait')a[k]=ordinary?'None':a.vessel==='My true form'?'All natural traits':'None';
   else if(k==='hair'&&c.species==='Human'&&!cfg.magic)a[k]=pick(items.slice(0,8));
   else if(k==='skin'&&(!cfg.magic||ordinary))a[k]=pick(items.slice(0,9));
   else if(k==='mark'&&(!cfg.magic||ordinary))a[k]=pick(items.slice(0,7));
   else if(['texture','style','hairDetail'].includes(k)&&a.length==='Shaved head')continue;
   else if(k==='height')a[k]=pick(sexOf(c)==='Male'?items.slice(2,9):items.slice(0,7));
   else if(k==='length')a[k]=pick(items.slice(0,sexOf(c)==='Male'?4:7));
   else if(k==='style')a[k]=sampleStyle(c,a,items,random);
   else if(k==='extra')a[k]=pick(items.slice(0,5));
   else a[k]=pick(items);
 }
 return fillFit(c,a,designOptions(cfg,c),random);
}
// Retain authored details and options shared by both sets. Changing the
// selection deliberately drops any old preset unique to the previous set.
export function switchLook(cfg,c,previous){
 if(!c.look||!previous||previous===sexOf(c))return;
 const before=designOptions(cfg,{gender:previous}),after=designOptions(cfg,c);
 const next={...c.look};
 for(const key of Object.keys(before))if(before[key].includes(next[key])&&!after[key].includes(next[key]))delete next[key];
 applyFit(c,next);
}
const descriptive=v=>v&&!['None','Nothing else'].includes(v)?v:'';
const list=(values,sep=', ')=>values.filter(Boolean).join(sep);
const withNoun=(s,noun)=>s?String(s).toLowerCase().includes(noun.toLowerCase())?s:s+' '+noun:'';
export function describeLook(c,a=c.look||{}){
 const human=c.species==='Human';
 const traits=Array.from({length:6},(_,i)=>a['trait'+i]).filter(Boolean);
 const heritageLine=list(traits);
 const hair=a.length==='Shaved head'?a.length:list([withNoun(list([a.length,a.texture,a.hair],' '),'hair'),a.style,descriptive(a.hairDetail)]);
 const physique=list([a.height,a.build,sexOf(c)==='Female'?withNoun(a.bust,'bust'):a.shoulders,
     a.proportions,a.waist,a.hips,a.legs,a.muscle,a.posture]);
 const features=human?humanDetails.map(({key})=>descriptive(a[key])):[];
 const face=list([withNoun(a.skin,'skin'),withNoun(a.face,'face'),withNoun(a.eyes,'eyes'),a.eyeShape,...features,a.expression,descriptive(a.mark),descriptive(a.grooming)]);
 const costume=list([a.palette,a.outfit,a.cut,descriptive(a.layer),descriptive(a.legwear),a.shoes,descriptive(a.accessory),descriptive(a.extra)]);
 // A card can have been put in disguise after the full appearance quiz.
 const stale=!human&&c.hidden&&a.vessel==='My true form';
 const natural=human||!stale&&(a.vessel==='My true form'||a.publicTrait==='All natural traits');
 let observable=natural?heritageLine:stale?'':descriptive(a.publicTrait);
 if(!natural&&a.publicTrait==='Just the ears')observable=traits.find(x=>/ear[s]?\b/i.test(x))||'Unusual ears';
 if(!natural&&a.publicTrait==='A tail')observable=traits.find(x=>/tails?\b/i.test(x))||'A visible tail';
 const sentence=parts=>{const s=list(parts,'. ');return s?s.replace(/[. ]+$/,'')+'.':'';};
 return {visible:sentence([face,hair,physique,costume,observable,withNoun(a.voice,'voice')]),traits:heritageLine,
   portrait:sentence([withNoun(a.eyes,'eyes'),hair,physique,costume,observable,face&&!a.eyes?face:list([a.skin,a.face,a.eyeShape,...features,a.expression,descriptive(a.mark),descriptive(a.grooming)])])};
}
export function applyLook(c,answers,replace=false){
 const old=c.generatedAppearance||'',oldTrue=c.generatedTrue||'';
 const residue=replace?'':(c.appearance||'').replace(old,'').trim();
 const other=(c.trueLook||'').replace(oldTrue,'').trim();
 const a=c.look=lookAnswers(c,answers);
 if(sexOf(c)==='Female')delete a.shoulders;else delete a.bust;
 const person=c.species==='Human';
 if(a.vessel){
   const natural=a.vessel==='My true form';
   c.hidden=!natural;c.form=natural?speciesOf(c):a.vessel==='Human with a few visible traits'?'Human':a.vessel;
 }
 if(a.knows)c.knows=a.knows;
 const info=describeLook(c);
 c.generatedAppearance=info.visible;
 c.appearance=list([info.visible,residue],' ').slice(0,5000);
 c.generatedTrue=person?'':info.traits;
 if(person&&c.background?.trueLook===other)c.trueLook='';
 else c.trueLook=list([c.generatedTrue,c.generatedTrue&&other===c.background?.trueLook?'':other],'. ').slice(0,3000);
}
// Edit a narrow part of a design without changing a disguise, knowledge,
// real appearance or handwritten description elsewhere on an older card.
export function applyFit(c,answers){
 const next={...c};
 if(c.hidden&&c.species!=='Human'&&answers.vessel==='My true form')
    answers={...answers,vessel:c.form||'Human',publicTrait:'None'};
 applyLook(next,answers);
 const residue=(c.appearance||'').replace(c.generatedAppearance||'','').trim();
 if(list([next.generatedAppearance,residue],' ').length>5000)
    throw Error('Shorten the appearance or your custom details to fit 5,000 characters.');
 c.look=next.look;
 c.appearance=next.appearance;
 c.generatedAppearance=next.generatedAppearance;
}
// A race change or card import can retire a generated biography. Keep
// handwritten history even when the old quiz has since been completed.
export function clearSpeciesHistory(c){
 const b=c.background;
 if(b){
   if(c.bio===[b.origin,b.upbringing,b.training,b.promise].filter(Boolean).join('. '))c.bio='';
   if(c.abilities&&c.abilities===b.abilities)c.abilities='';
 }
 delete c.background;delete c.features;
}
export function clearHeritage(c){
 clearSpeciesHistory(c);
 c.trueLook='';delete c.generatedTrue;
 if(!c.look)return;
 const a=lookAnswers(c,c.look,true);
 for(const k of Object.keys(a))if(/^trait[0-9]+$/.test(k)||formKeys.includes(k))delete a[k];
 applyLook(c,a);
}
export function pictureLook(c,trueForm=false){
 const v=c.appearance||'',authored=c.generatedAppearance&&v.includes(c.generatedAppearance)?v.replace(c.generatedAppearance,'').trim():v;
 const design=c.look&&c.generatedAppearance&&v.includes(c.generatedAppearance)?describeLook(c):null;
 if(trueForm&&c.species!=='Human'){
   const traits=c.trueLook||design?.traits;
   return list([traits,design?describeLook(c,{...c.look,vessel:'Human',publicTrait:'None'}).portrait:'',authored],'. ');
 }
 return list([design?.portrait,authored],' ');
}
