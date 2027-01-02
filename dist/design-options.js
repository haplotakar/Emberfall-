// Shared by the detailed questions, quick editor, generator and wardrobe.
// The options are suggestions. A custom answer can be used for every field.
import {modernWorld} from './regions.js';
import {sexOf} from './names.js';

const man={
 style:['Loose','Swept back','Side part','Textured crop','Fade','Undercut','Short spikes','Curly fringe','Low ponytail','Half-up','Locs','Man bun','Braided topknot'],
 build:['Slender','Lean and toned','Athletic','Average build','Wiry','Stocky','Broad and muscular','Heavyset','Tall and rangy','Powerfully built'],
 proportions:['Even torso and leg length','Long torso and shorter legs','Short torso and long legs','Long arms and legs','Compact proportions','Broad upper body and tapered waist'],
 waist:['Straight waist','Narrow waist','Athletic taper','Wide waist','Soft waist','Thick, sturdy core'],
 hips:['Narrow hips','Straight hip line','Balanced hips','Broad hips','Solid lower frame'],
 legs:['Lean legs','Strong thighs and calves','Sturdy legs','Powerful sprinter’s legs','Long, straight legs','Slender ankles'],
 muscle:['Soft contours','Light muscle definition','Defined forearms','Pronounced back and arm muscles','Well-defined musculature','Strong, stocky musculature'],
 grooming:['Clean-shaven','Faint stubble','Short boxed beard','Neat moustache','Trimmed goatee','Full beard','Close-trimmed sideburns'],
 cut:['A tailored fit','Relaxed fit','Oversized silhouette','Straight cut','A slim fit','A structured shoulder line'],
 hairDetail:['None','Side-swept fringe','A white streak','Short tapered sides','A sharp side part','Long bangs','A narrow hair tie','Tied with a leather cord','Fringe over one eye'],
 accessory:['None','An old watch','A silver chain','A signet ring','Round glasses','Leather wristbands','A messenger bag','A red scarf','A pendant','An ear cuff'],
 voice:['Low and warm','Quiet and measured','Crisp and quick','Warm baritone','Light and clear','Deep and resonant','Soft and breathy','A faint rasp'],
 everyday:['A knit sweater and jeans','A rolled-sleeve shirt and chinos','A hoodie and cargo trousers','A bomber jacket and joggers','A tailored suit and tie','A fitted tee and straight jeans','A denim overshirt and chinos','A linen shirt and shorts','A leather jacket with dark jeans','A long coat and turtleneck','A varsity jacket and jeans','A casual yukata','A track jacket and training pants','A cardigan and tapered trousers','Work overalls over a tee','A linen suit with an open collar'],
 fantasy:['A linen shirt and fitted trousers','A leather jerkin and breeches','A high-collared duelist’s coat and trousers','Layered scholar robes','A quilted gambeson and trousers','A brocade doublet and breeches','An embroidered silk tunic and sash','A long ranger’s tunic and trousers','A knight’s surcoat over armor','A work apron over a linen tunic','A formal coat and riding trousers','Full plate armor','A fisherman’s tunic and rolled trousers','A sleeveless tabard over chain mail','A long silk robe and woven belt'],
 modernShoes:['High-top sneakers','Suede desert boots','Oxford shoes','Leather loafers','Running shoes','Work boots','Low canvas sneakers','Sandals','Bare feet'],
 fantasyShoes:['Traveling boots','Riding boots','Leather shoes','Armored sabatons','Soft leather boots','Wrapped sandals','Fur-lined boots','Bare feet'],
 modernLayer:['None','A denim jacket','An open overshirt','A canvas field coat','A knitted cardigan','A fitted waistcoat','A long wool overcoat'],
 fantasyLayer:['None','A hooded traveling cloak','A padded vest','A fur mantle','A long riding coat','A short cape','A leather shoulder guard'],
 modernLegs:['None','Ankle socks','Crew socks','Ribbed dress socks','Athletic compression tights','Wool hiking socks'],
 fantasyLegs:['None','Wrapped puttees','Linen leg wraps','Wool stockings','Reinforced knee guards','Engraved greaves'],
 extra:['Nothing else','A wide belt','A light fragrance','Fingerless gloves','A long scarf','A leather notebook','A wrist tattoo','A shoulder bag','A braided cord bracelet']
};
const woman={
 style:['Loose','High ponytail','Low ponytail','Twin tails','Half-up','Side braid','Braided crown','Bob','Messy bun','Swept back','Locs','Undercut','Short spikes'],
 build:['Slender','Lean and toned','Athletic','Soft and rounded','Curvy','Broad and muscular','Stocky','Full-figured','Long-limbed','Average build','Petite frame','Tall and statuesque'],
 proportions:['Even torso and leg length','Long torso and shorter legs','Short torso and long legs','Long arms and legs','Compact proportions','Long-legged dancer’s proportions'],
 waist:['Straight waist','Gently defined waist','Narrow waist','Strong, athletic waist','High waist','Soft waist','Wide waist'],
 hips:['Narrow hips','Straight hip line','Balanced hips','Rounded hips','Wide hips','Athletic hips'],
 legs:['Slender legs','Strong thighs and calves','Soft, rounded legs','Toned legs','Long, straight legs','Sturdy legs'],
 muscle:['Soft contours','Light muscle definition','Toned arms','Defined shoulders and arms','Strong athletic musculature','Powerful, pronounced muscles'],
 grooming:['Natural look','Subtle blush','Soft eyeliner and tinted lips','Defined lashes','A bold lip color','Fine gold eye accents','Graphic eyeliner'],
 cut:['A softly draped fit','Tailored at the waist','Relaxed fit','Fitted silhouette','Oversized silhouette','An A-line silhouette','A structured cut'],
 hairDetail:['None','A red ribbon','Side-swept bangs','Straight bangs','A white streak','A gold hairpin','A flower clip','A thin headband','Fringe over one eye','A large bow','Twin barrettes'],
 accessory:['None','A silver necklace','A red scarf','A charm bracelet','Glasses','Hoop earrings','A satchel','A choker','An old watch','Pearl drop earrings','A pendant'],
 voice:['Soft and clear','Bright and quick','Low and warm','Deep and resonant','Light and airy','A faint rasp','Quiet and measured','Musical'],
 everyday:['A pleated skirt and blouse','A knit sweater and jeans','A shirt dress with a belt','A summer dress','A cropped cardigan and high-rise jeans','A fitted blazer and slacks','A hoodie and joggers','A long coat and knit dress','A wide-leg jumpsuit','A leather jacket and dark trousers','A denim jacket over a midi dress','A floral yukata','A track jacket and training pants','A cardigan and wide-leg jeans','Work overalls over a tee','A blazer and pleated skirt'],
 fantasy:['A fitted bodice and pleated skirt','Traveler’s cloak and tunic','Layered robes','A laced vest over a linen dress','A formal gown','An embroidered coat and trousers','Shrine robes','A linen shirt and fitted trousers','Light leather armor','Full plate armor','A practical work apron over a dress','A riding jacket and breeches','A long silk robe and woven belt','An archer’s tunic and trousers','A split riding skirt and quilted vest'],
 modernShoes:['Sneakers','Ankle boots','Loafers','Ballet flats','Block heels','Strappy sandals','Knee-high boots','Running shoes','Pumps','Bare feet'],
 fantasyShoes:['Traveling boots','Lace-up ankle boots','Knee-high boots','Leather slippers','Riding boots','Embroidered flats','Armored sabatons','Sandals','Bare feet'],
 modernLayer:['None','A long cardigan','A cropped denim jacket','A tailored blazer','A soft shawl','A wrap coat','A quilted vest'],
 fantasyLayer:['None','A velvet mantle','An embroidered capelet','A hooded traveling cloak','A lace shawl','A fitted riding coat','A leather shoulder guard'],
 modernLegs:['None','Ankle socks','Crew socks','Knee socks','Over-the-knee socks','Opaque tights','Sheer tights','Sheer thigh-high stockings','Patterned leggings'],
 fantasyLegs:['None','Linen leg wraps','Wool stockings','Sheer thigh-high stockings','Opaque tights','Embroidered stockings','Leather greaves','Knee socks'],
 extra:['Nothing else','A wide belt','A light fragrance','Fingerless gloves','A long scarf','A lace collar','A ribbon belt','A small embroidered purse','A wrist tattoo']
};
export function designOptions(cfg,c){
 const source=sexOf(c)==='Male'?man:woman;
 const modern=modernWorld(cfg.preset);
 return {...source,outfit:modern?source.everyday:source.fantasy,shoes:modern?source.modernShoes:source.fantasyShoes,
    layer:modern?source.modernLayer:source.fantasyLayer,legwear:modern?source.modernLegs:source.fantasyLegs};
}
export const fitKeys=['proportions','waist','hips','legs','muscle','grooming','cut','layer','legwear'];
export const bodyLabels={height:'Height',build:'Build',bust:'Bust',shoulders:'Shoulders & chest',proportions:'Torso & leg proportions',
 waist:'Waist',hips:'Hips',legs:'Legs',muscle:'Muscle definition',posture:'Posture',grooming:'Grooming'};
export const clothesLabels={outfit:'Everyday outfit',cut:'Cut & fit',palette:'Colors',layer:'Outer layer',legwear:'Socks & legwear',
 shoes:'Shoes',accessory:'Accessory',extra:'Finishing touch'};
export function sampleStyle(c,a,options,random){
 const pick=list=>list[Math.floor(random()*list.length)];
 if(['Cropped','Ear-length','Chin-length'].includes(a.length))
    return pick(sexOf(c)==='Male'?['Swept back','Side part','Curly fringe','Textured crop','Undercut','Short spikes']:['Swept back','Bob','Loose','Short spikes']);
 return pick(options.filter(x=>!['Bob','Textured crop','Short spikes','Fade','Curly fringe'].includes(x)));
}
export function fillFit(c,a,options,random){
 const pick=arr=>arr[Math.floor(random()*arr.length)];
 const strong=/muscular|powerful|athletic/i.test(a.build);
 const soft=/soft|slender/i.test(a.build);
 const choices=(k,list)=>{if(!a[k])a[k]=pick(list);};
 choices('proportions',options.proportions.slice(0,4));
 choices('waist',options.waist.slice(0,4));
 choices('hips',options.hips);
 choices('legs',strong?options.legs.filter(x=>/strong|toned|sturdy|powerful/i.test(x)):options.legs.slice(0,4));
 choices('muscle',strong?options.muscle.slice(2):options.muscle.slice(0,soft?2:3));
 choices('grooming',options.grooming.slice(0,c.age>=28?5:3));
 choices('cut',options.cut.slice(0,4));
 if(!a.layer)a.layer=/coat|armor|jacket|robes?|cloak|gown|suit|yukata|blazer/i.test(a.outfit)||random()<.68?'None':pick(options.layer);
 if(!a.legwear)a.legwear=/bare|sandals/i.test(a.shoes)?'None':/skirt|dress|bodice|gown/i.test(a.outfit)?pick(options.legwear):'None';
 return a;
}
