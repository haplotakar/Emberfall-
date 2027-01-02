// Small, device-rendered portraits for the register. The same physical
// traits go into the full card and its art prompt when a resident is met.
// No stored bitmap and no calls out to an image service.
import {diceFor} from './names.js';
import {eyeColors} from './appearance.js';
import {modernWorld} from './regions.js';

const skinTones={'Porcelain':'#ffe4d5',Fair:'#f7d1b9','Warm beige':'#eab794',Olive:'#d9a57d','Sun-kissed':'#ce926d',Caramel:'#be805e',Brown:'#a96c53','Deep brown':'#8a5345',Ebony:'#69403a'};
const hairTones={Black:'#29283a','Dark brown':'#493337',Chestnut:'#83504a',Blonde:'#e3b46e','Platinum blonde':'#ead6b1',Auburn:'#934238','Copper red':'#c1603d',Silver:'#a0a7bd',White:'#e2e5f0',Pink:'#d4869c','Midnight blue':'#373f67',Purple:'#775f9e','Mint green':'#6bafa5'};
// Additional editor colors must not reorder the seeded palettes above.
const renderSkin={...skinTones,'Warm tan':'#cc906c','Golden brown':'#b57947','Light brown':'#b67454','Deep umber':'#54362e'};
const renderHair={...hairTones,'Ash brown':'#776764','Strawberry blonde':'#dfa577','Dark auburn':'#6b342e',Indigo:'#474183','Teal tips':'#297e88'};
const fabric={'Navy and silver':'#344463','Forest green and brown':'#32635d','Teal and copper':'#166175','Black and red':'#763849','White and gold':'#edcf91','Midnight black':'#272339','Soft pastels':'#c28fa7','Cream and lavender':'#877bb1','Earth tones':'#8d6350'};
const heights=['150 cm · 4′11″','155 cm · 5′1″','160 cm · 5′3″','165 cm · 5′5″','170 cm · 5′7″','175 cm · 5′9″','180 cm · 5′11″','185 cm · 6′1″','190 cm · 6′3″'];
export function residentLook(cfg,info,bits=info.bits){
 const dice=diceFor('face:'+bits),pick=(xs)=>xs[Math.floor(dice()*xs.length)];
 const female=info.gender==='Female',modern=modernWorld(cfg.preset);
 const colorHair=Object.keys(hairTones);
 const hair=info.age>=45&&dice()<.21?'Silver':pick([...colorHair.slice(0,cfg.magic?13:8),'Black','Dark brown','Black','Chestnut','Midnight blue']);
 const eyes=pick(['Dark brown','Hazel','Teal','Honey brown','Steel gray','Emerald green','Sky blue','Sapphire blue','Black','Chestnut','Midnight blue','Amber',...(cfg.magic?['Violet','Golden','Rose pink','Turquoise','Amethyst']:[])]);
 const lengths=female?['Chin-length','Shoulder-length','Mid-back','Waist-length','Cropped']:['Cropped','Ear-length','Ear-length','Chin-length','Shoulder-length'];
 const length=pick(lengths);
 const style=length==='Cropped'?pick(['Swept back','Short spikes']):length==='Chin-length'?pick(['Bob','Loose']):
    length==='Ear-length'?pick(['Loose','Swept back']):pick(['High ponytail','Loose','Loose','Low ponytail']);
 const clothing=modern?
   info.job===0?['A knit sweater and jeans','A light jacket and jeans','A hoodie and joggers','Casual streetwear',...(female?['A pleated skirt and blouse']:[])]:
   info.job===1||info.job===2?['Business attire','A tailored coat','A button-down shirt and slacks']:
   info.job===4?['A linen apron and a dark shirt','A crisp shirt with rolled sleeves']:
   info.job===6?['Scrubs under a coat','A pale shirt and jacket']:
   ['Work clothes','A knit sweater and jeans','A leather jacket','Casual streetwear']:
   info.job<=1?['Embroidered academy robes','A linen shirt and tailored jacket','A tunic with a school crest']:
   ['Traveler’s cloak and tunic','A linen shirt and fitted trousers','An embroidered coat','Layered robes','A practical work apron'];
 const short=length==='Cropped'||length==='Ear-length';
 return {
    hair,length,style,eyes,
    skin:pick([...Object.keys(skinTones),'Warm beige','Fair','Olive']),
    texture:pick(['Silky straight','Gently wavy','Curly','Tousled','Thick and layered']),
    hairDetail:pick(['None','Side-swept bangs','None',...(!short?['A gold hairpin','Straight bangs','None']:[])]),
    face:pick(['Round','Oval','Angular','Heart-shaped']),
    eyeShape:pick(['Almond-shaped','Soft and downturned','Large and expressive','Sharp and upturned','Narrow and intense']),
    expression:pick(['A warm smile','Quietly curious','A subtle smirk','Calm and unreadable','Serious']),
    mark:pick(['None','None','None','Light freckles','Beauty mark below one eye']),
    height:heights[Math.floor(dice()*4+dice()*4+(female?0:1))],
    build:pick(['Slender','Lean and toned','Athletic','Stocky','Long-limbed','Average build','Soft and rounded']),
    ...(female?{bust:pick(['Small','Medium','Medium','Full'])}:{shoulders:pick(['Narrow shoulders','Average proportions','Broad shoulders'])}),
    outfit:pick(clothing),palette:pick(Object.keys(fabric)),
    shoes:pick(modern?['Leather shoes','Sneakers','Loafers','Lace-up ankle boots']:['Traveling boots','Lace-up ankle boots','Leather shoes']),
    accessory:pick(['None','None','None','Glasses','Glasses','A silver necklace','Hoop earrings','A satchel']),
    extra:'Nothing else'
 };
}

// A closed palette only. A custom card's text never becomes markup or a URL.
const color=(palette,key,fallback)=>Object.hasOwn(palette,key)?palette[key]:fallback;
const path=(d,fill,other='')=>'<path fill="'+fill+'" d="'+d+'" '+other+'/>';
const stroke=(d,c,w=1)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'"');
const dot=(x,y,r,ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+ink+'"/>';
const mirror=fragment=>'<g transform="translate(100 0) scale(-1 1)">'+fragment+'</g>';
const pair=shape=>shape+mirror(shape);
export function residentFace(c){
 const a=c.look||{},hair=color(renderHair,a.hair,hairTones.Black),skin=color(renderSkin,a.skin,skinTones['Warm beige']);
 const coat=color(fabric,a.palette,fabric['Navy and silver']),iris=color(eyeColors,a.eyes,'#73524a');
 const female=c.gender==='Female',mature=Number(c.age)>=43;
 const line='#242034',shadow='#341b37',light='#fffbf2';
 const glass=a.accessory==='Glasses',up=a.style==='High ponytail',tied=up||a.style==='Low ponytail';
 const short=['Cropped','Ear-length'].includes(a.length),bob=a.length==='Chin-length',spiky=a.style==='Short spikes';
 const round=a.face==='Round',sharp=a.eyeShape==='Sharp and upturned',soft=a.eyeShape==='Soft and downturned';
 const little=a.eyeShape==='Narrow and intense'||mature;
 const smile=a.expression==='A warm smile',serious=a.expression==='Serious';
 const left=round?24:27;
 const jaw=female&&!round?'M26 40Q24 61 31 68Q39 77 50 81Q61 77 69 68Q76 61 74 40':
    round?'M24 40Q21 62 32 72Q40 80 50 80Q60 80 68 72Q79 62 76 40':
    'M27 40L28 63Q30 73 44 80Q50 83 56 80Q70 73 72 63L73 40';
 const head=jaw+'Q72 17 50 16Q28 17 '+left+' 40Z';
 const x=37,y=51;
 const lashes=sharp?'M28 45Q34 47 37 46Q43 46 46 51':soft?'M27 52Q31 47 36 47Q42 46 46 50':'M27 47Q38 43 46 50';
 const eye=path((sharp?'M29 46':soft?'M29 51':'M29 47')+' Q38 43 46 50L44 55Q31 61 29 48Z',light)+
   dot(x,y,5.9,line)+dot(x,y+.6,5.1,/^#[0-9a-f]{6}$/i.test(iris)?iris:'#209889')+
   dot(x,50.4,3.1,line)+path('M33 53Q37 57 41 53Q38 59 33 53','#fff2c890')+
   stroke(lashes,line,female?2.65:2.2)+stroke('M31 56L33 57',shadow,1.3)+
   (female?stroke('M31 48L27 45M33 47L31 44',line,1.6):'')+
   (mature?stroke('M28 56L24 57M30 59L34 60','#733d4560',1.3):'');
 const collar=path('M2 113L8 99Q12 94 33 85L40 80H60L67 85Q88 94 92 99L98 113Z',coat)+
    path('M31 84L40 76H60L69 84L50 107Z',light)+path('M40 67H60V85L50 94L40 85Z',skin)+
    path('M40 71H60V80L47 88L40 83Z','#772c4447')+pair(path('M16 94L37 82L49 104L27 99L33 96Z',coat)+
    stroke('M13 97L36 84L45 98',light+'88',1.7));
 const fringe=a.hairDetail==='Straight bangs'?'M22 50Q19 18 33 17L70 17Q85 27 77 57L70 38L63 40L61 30L59 40L45 41L43 33L42 41L30 39L28 56Z':
    a.style==='Swept back'?'M22 56L14 32L25 13L60 8L79 20Q86 38 75 55L69 35L65 28Q48 36 35 27L29 36Z':
    a.hairDetail==='Side-swept bangs'?'M17 58Q8 12 48 11Q77 8 82 36L76 59L68 31Q47 48 31 43Q46 36 49 28Q38 37 25 41L23 66Z':
    'M20 55Q9 24 33 14Q66 1 79 27L81 56L76 51L69 33Q68 39 71 44Q60 38 57 27Q56 38 45 44L48 32Q43 42 33 45L35 34Q29 42 27 57L24 49L21 62Z';
 const longHair=short||tied?'M21 65Q9 38 23 20Q33 9 53 9Q84 9 84 42L77 65L70 75H30Z':bob?
   'M12 71Q16 62 15 41Q14 9 48 8Q84 6 84 44Q81 66 89 72L71 79H24Z':
   'M3 104Q15 88 13 52Q9 11 48 7Q88 5 86 56Q86 90 98 98Z';
 const stray=spiky?'M20 49L12 26L21 29L17 15L29 19L28 5L44 11L55 3L63 12L78 8L76 21L89 24L81 33L87 44L79 49Z':
    'M18 42C13 16 35 7 48 10C55 3 77 14 80 34L78 42L66 23L34 32Z';
 const curl=/Curly|Gently wavy/.test(a.texture);
 const brows=serious||sharp?'M29 40Q33 38 44 43':'M29 41Q34 37 43 40';
 return '<svg class="localFace" viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+
    '<rect width="100" height="100" fill="'+coat+'"/>'+dot(31,23,64,'#d6ecf671')+dot(83,60,31,'#fff2de67')+
    (tied?path(up?'M51 24Q100 -10 94 56Q92 78 100 82Q68 77 76 45Z':'M59 69Q91 61 91 86L95 104H72Z',hair):'')+
    path(longHair,hair)+path(longHair,'#15112c66')+collar+
    pair(path('M30 50Q18 44 21 58Q23 65 31 64Z',skin)+stroke('M24 54Q28 53 26 59','#9a515276',1.6))+
    path(head,skin,'stroke="#4121398c" stroke-width="1.5"')+
    path('M26 51L21 27L75 19L74 51L65 36L71 40L63 40Q56 42 57 33Q44 48 45 46L46 39L31 46L28 59Z','#7d364733')+
    path('M69 38Q79 66 54 78Q72 59 66 43Z','#9c405025')+
    pair(path('M27 61Q36 57 42 62Q34 66 27 61Z','#e969753d')+stroke(brows,hair,female?2.1:3)+
       '<g transform="translate(0 51) scale(1 '+(little?.7:!female?.82:a.eyeShape==='Large and expressive'?1.12:1)+') translate(0 -51)">'+eye+'</g>')+
    dot(34.7,48.5,2.1,'#fff')+dot(60.7,48.5,2.1,'#fff')+pair(dot(39.5,54.3,1,'#fff'))+
    path('M50 56L47 62L51 63Z','#9d545270')+stroke('M49 62L50 62','#a06456')+
    (a.mark==='Light freckles'?pair(dot(33,61,1,'#894635a1')+dot(36,63,.85,'#894635a1')+dot(40,60,.85,'#894635a1')):a.mark==='Beauty mark below one eye'?dot(65,61,1.25,shadow):'')+
    stroke(smile?'M43 68Q50 75 57 68':serious?'M45 70Q50 68 55 70':a.expression==='A subtle smirk'?'M44 69Q51 72 57 67':'M46 69Q50 70 54 69','#773540',1.55)+
    (glass?pair('<rect x="25" y="45" width="22" height="14" rx="5" fill="#a3dafe16" stroke="#33314b" stroke-width="1.8"/>')+stroke('M47 49H53M24 47L22 45M76 47L78 45',line,2):'')+
    (a.accessory==='Hoop earrings'?pair('<ellipse cx="24" cy="67" rx="3" ry="5" fill="none" stroke="#ffe092" stroke-width="1.8"/>'):'')+
    path(stray,hair)+path(fringe,hair)+
    (curl?pair(path('M32 16Q12 14 15 33Q7 40 17 51Q12 58 24 61Q20 52 24 48Q23 32 32 16',hair)):'')+
    (!short&&!tied?pair(path('M21 34Q28 50 24 65Q22 72 30 80Q15 78 18 51Z',hair)):'')+
    path('M18 30Q30 7 58 15L46 16L50 18L38 19L40 21L30 22L31 24Z','#fff9e739')+
    stroke('M64 18Q72 21 76 31M24 34L27 30','#ffe6c645',2)+
    (a.hairDetail==='A gold hairpin'?stroke('M72 29L79 35M74 26L81 32','#ffda81',2.3):'')+'</svg>';
}

