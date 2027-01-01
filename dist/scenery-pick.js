import {sceneryId,sceneryFile} from './scenery.js';
import {townAt,townInfo} from './locality.js';
import {isAddress,placeKind,playerHome} from './map.js';
import {countryInfo,modernWorld,fold} from './regions.js';
import {seedOf} from './names.js';

// Match whole words in the authored name. Descriptions can mention several
// other places and must not turn a bedroom facing the beach into a beach.
const rules=table=>Object.entries(table).map(([id,pattern])=>[id,new RegExp('\\b(?:'+pattern+')\\b')]);
const match=(list,name)=>list.find(([,pattern])=>pattern.test(name))?.[0];
const outdoor=rules({
 spring:'hot springs?|onsen|bathhouse',bamboo:'bamboo',falls:'falls|waterfalls?',pond:'pond|koi',
 river:'river|riverbank|riverside',snow:'snow|snowy|winter woods',pine:'pines?|alpine forest',
 camp:'campsite|campground|camp',lake:'lake|lakeside',cove:'cove|lagoon',beach:'sands|beach|shore|coast|seaside',
 meadow:'meadow|wildflowers?|orchard|pasture',mountain:'mountain|cliffs?|peak|summit|lookout|overlook',
 woods:'forest|woods?|woodland|grove|glade|trail',garden:'gardens?|gyoen|jardin|botanic|roses?',park:'parks?|green'
});
const daily=rules({
 record:'recording studio|sound booth',recordshop:'record shop|record store',
 art:'gallery|art room|art studio|art club',piano:'piano',music:'music|band',stage:'concert|idol|stage',
 cinema:'cinema|movie|movies|film|cineplex',theater:'theatre|theater|auditorium|opera',rehearsal:'dance|ballet',studio:'studio|photography',
 baseball:'baseball|diamond',tennis:'tennis',pool:'pool|swimming',dojo:'dojo|kendo',stadium:'stadium|arena',
 gym:'gym|gymnasium|basketball',field:'sports|track|soccer|football|field',dorm:'dorm|dormitory',
 nurse:'nurse|infirmary',scouncil:'student council',teacher:'staff room|faculty|teachers?',locker:'lockers?',
 science:'science|laboratory|lab',lecture:'lecture',class:'classroom|class|homeroom',cafeteria:'cafeteria|canteen',
 courtyard:'courtyard|quad',club:'club room|clubroom',schroof:'rooftop|roof',
 hotelroom:'hotel room|suite',hotel:'hotel|resort',hospital:'hospital',clinic:'clinic|medical|surgery',
 police:'police',museum:'museum',library:'library|archives',meeting:'meeting|conference|boardroom',
 lobby:'lobby|reception',office:'office|workplace|headquarters',
 icecream:'ice cream|gelato|sundaes?',ramen:'noodles?|ramen|udon|soba',sushi:'sushi',bakery:'bakery|patisserie|bakeshop',
 diner:'diner',pizza:'pizza|pizzeria',foodcourt:'food court',tea:'tea house|teahouse|tea room|tearoom',
 restaurant:'fine dining|banquet',bistro:'restaurant|bistro|eatery',pub:'pub|tavern|bar',patio:'sidewalk cafe|patio|terrace',
 roast:'night cafe|kissaten|midnight|afterhours|after hours|late cafe',coffee:'cafe|coffee|coffeehouse|espresso',
 florist:'flowers?|florist',bookshop:'bookstore|bookshop|book shop|book store|book stall|books',tech:'electronics|computer',
 bike:'bikes?|bicycle|cycles',toyshop:'toys?|toyshop',pharmacy:'pharmacy|drugstore',salon:'salon|barber',
 corner:'convenience|corner shop|minimart',grocery:'supermarket|grocery|grocer',boutique:'clothes|clothing|fashion|boutique|tailor',
 streetmall:'shopping street|shopping district|shopping arcade',karaoke:'karaoke',arcade:'game arcade|games?|arcade',foodstall:'food stalls?|festival|night market',fireworks:'fireworks',
 mall:'mall|shopping center|shopping centre',
 shrine:'shrine|torii',temple:'temple|pagoda',tower:'tokyo tower|radio tower',crossing:'crossing|shibuya',
 airport:'airport|air terminal',plane:'airplane|flight',metro:'metro|subway',busstop:'bus stop|bus station',station:'station|platform|railway',
 train:'commuter train|train car',bus:'bus',taxi:'taxi|cab',highway:'highway|expressway',
 pedestrian:'footbridge|pedestrian bridge',bridge:'bridge',ferry:'ferry',port:'container|shipping|industrial',marina:'marina|piers?|harbou?r|docks?|port',
 crosswalk:'promenade|waterfront',road:'coastal road|ocean drive',alley:'alley|lane',sakura:'cherry blossom|sakura',
 village:'rice fields?|rice paddies',college:'university|college|lectures?',campus:'high school|school|academy|campus'
});
const quest=rules({
 skynest:'dragon nest|dragon s nest',ship:'ship|ship deck',ravine:'rope bridge|ravine|canyon',pass:'mountain pass',
 treasure:'dragon|lair|treasure|hoard',frozen:'frozen|ice castle',sand:'desert|dunes?',catacomb:'catacomb|crypt|tomb',
 dungeon:'dungeon|underground',mine:'mine|mines',crystal:'crystal|grotto',cave:'caves?|cavern',marsh:'swamp|bog|marsh',
 ruins:'ruins?|ruined',volcano:'volcano|lava|caldera',wagon:'caravan|wagon',stable:'stables?',barracks:'barracks|guard house',
 training:'training|practice yard',archives:'library|archive|archives|bookshop',forge:'forge|blacksmith|smithy',
 throne:'throne',castle:'keep|castle|palace|citadel|fort|fortress',chapel:'cathedral|church|chapel|monastery',enclave:'temple|shrine|sanctuary',
 board:'quest board|commissions',greathall:'great hall|guild hall',guild:'guild|guildhouse',gate:'gate|gates|crossroads',
 apothecary:'apothecary|herbalist|clinic|infirmary',harbor:'harbou?r|docks?|port|wharf|pier|quay',
 tailor:'tailor|clothes|clothing',provisions:'shop|store|provisions',fmarket:'market|bazaar|stalls',
 cottage:'cottage',cabin:'cabin',farm:'village|farm|mill',inn:'inn|lodge',tavern:'pub|tavern|bar|cafe'
});
const hidden=rules({
 skyport:'skyport|airship dock|airship port',sky:'floating island|sky islands?',tree:'world tree',
 power:'magic circle|arcane rooftop',mirrors:'mirror|looking glass|reflection',platform:'platform zero|hidden station',
 nightmarket:'secret market|twilight bazaar|magic market|hidden market',gateway:'portal|gateway|rift',
 witch:'witch',potions:'potions?',wand:'wands?|magic shop',academy:'magic academy|mage school|arcane academy|wizard school',
 spell:'spells?|spellcraft',alchemy:'alchemy|alchemist',grimoire:'magic library|arcane library',ritual:'ritual|summoning',
 spirit:'spirit|haunted',fae:'fairy|faerie|enchanted forest'
});
const scifi=rules({
 orbital:'space station|orbital',command:'command deck|bridge',spaceport:'spaceport|starport',starcity:'city|tower',
 hangar:'hangar|mecha|robot',cockpit:'cockpit',bunk:'pod|bunk|bedroom',mess:'cafeteria|canteen|mess hall|restaurant',
 medbay:'medbay|infirmary|clinic',lab:'lab|laboratory',airlock:'airlock|corridor',biodome:'garden|greenhouse|biodome|park',
 terminal:'terminal|station',planet:'planet|landscape',neon:'alley|street|shopping'
});
const lodging=rules({
 jtata:'tatami|futon',pent:'penthouse',garage:'garage|workshop',guestroom:'guest|spare',jloft:'loft',jstudio:'studio',
 bed:'bedroom|bed|sleeping',kitchen:'kitchen|pantry',bath:'bathroom|bath|washroom|shower',
 balcony:'balcony|terrace',entry:'genkan|entry|front door|porch',lounge:'living|lounge|sitting',
 dining:'dining|breakfast',study:'study|office|reading|desk',hall:'corridor|hall|hallway',yard:'yard|garden|backyard',jroof:'roof|rooftop'
});
const japan={bed:'jroom',kitchen:'jkitchen',bath:'jbath',balcony:'jbalcony',entry:'jdoor',lounge:'jlounge',dining:'jdining',study:'jstudy',hall:'jhall',yard:'jyard'};
const realm={bed:'chamber',guestroom:'lodging',bath:'wash',kitchen:'pantry',study:'solar',balcony:'keep',entry:'cottage',lounge:'hearth',dining:'hearth',hall:'greathall',yard:'garden',jroof:'mountain',garage:'forge',pent:'canopy',jloft:'lodging',jtata:'chamber',jstudio:'solar'};
const school={lecture:'lecture',library:'schoolibrary',lab:'science',club:'club',cafe:'cafeteria',gym:'gym',office:'teacher',corridor:'corridor',courtyard:'courtyard',roof:'schroof',field:'field',music:'music',studio:'art',class:'class',classB:'classb',nurse:'nurse'};
const guild={hall:'greathall',library:'archives',training:'training',study:'solar',courtyard:'keep'};
const highlands={home:'skyhouse',apartment:'skyroom',tavern:'skytea',work:'skyguild',docks:'skyport',market:'skymarket',park:'skygarden',landmark:'sky',veil:'skytemple'};
const cosmos={home:'cyberhome',apartment:'cyberhome',tavern:'mess',work:'lab',docks:'spaceport',market:'neon',park:'biodome',landmark:'starcity',veil:'orbital'};
const regions={JP:'sakura',US:'avenue',GB:'flat',CA:'square',FR:'paris',IT:'plaza',NL:'canal',ES:'plaza',KR:'seoul',CN:'lantern',TW:'lantern',IN:'bazaar',BR:'crosswalk',SG:'crosswalk',TH:'monsoon',PH:'monsoon',MX:'plaza',AU:'crosswalk'};
const variant=(seed,...options)=>options[seedOf(seed)%options.length];

export function autoScenery(cfg,key,room='',title=''){
 if(!cfg.atlas||!cfg.locations?.[key])return '';
 const t=townInfo(cfg,townAt(cfg,key))||cfg.atlas;
 const kind=placeKind(cfg,key),modern=modernWorld(cfg.preset),country=countryInfo(t.country||cfg.atlas.country)?.[0];
 const jp=country==='JP',sky=!modern&&/sky island|cloud|floating|sky realm/i.test(t.land||'');
 const space=cfg.preset==='future';
 const region=regions[country]||'plaza';
 const name=fold(cfg.locations[key]),seed=[t.city,key,room].join('/');
 const label=fold(cfg.atlas.roomEdits?.[key]?.[room]?.[0]||title);
 const custom=label&&(cfg.atlas.roomEdits?.[key]?.[room]||/^area\d+$/.test(room));
 if(isAddress(cfg,key)){
   const outside=space?'cyberhome':sky?'skyhouse':!modern?match(quest,name)||'cottage':
     kind==='apartment'?jp?'jflat':country==='GB'||country==='FR'?'flat':'apt':jp?'jhome':'shouse';
   if(!room||room==='main'&&key!==playerHome(cfg)&&!custom)return outside;
   const area=match(lodging,label)||match(lodging,room)||(/^bed\d+$/.test(room)?'bed':'');
   if(space)return match(scifi,label)||'cyberhome';
   if(sky&&['bed','guestroom','balcony','yard'].includes(area))return area==='balcony'||area==='yard'?'skygarden':'skyroom';
   if(!modern)return realm[area]||match(quest,label)||'hearth';
   if(room==='main'&&!custom&&/penthouse|loft|studio/.test(name))return match(lodging,name)||'lounge';
   if(!area)return match(daily,label)||match(outdoor,label)||(jp?'jlounge':'lounge');
   if(area==='bed'&&/^bed\d+$/.test(room))return jp?variant(seed,'jroom','jloft','jtata'):variant(seed,'bed','guestroom','dorm');
   return (jp&&japan[area])||area;
 }
 if(space)return match(scifi,label)||match(scifi,name)||cosmos[kind]||'starcity';
 if(custom){
   const detail=(cfg.magic&&match(hidden,label))||match(modern?daily:quest,label)||match(outdoor,label);
   if(detail)return detail;
   const at=match(lodging,label);
   if(at)return modern?(jp&&japan[at])||at:realm[at]||'hearth';
 }
 const student=key==='work'&&kind==='work'&&!t.kinds?.[key]?fold([name,t.job,t.occupation].join(' ')):name;
 const campus=/\b(university|college|campus|academy|school|lectures?)\b/.test(student)&&!/\b(university|school) (street|station|district|park)\b/.test(name);
 const arcane=cfg.magic&&(!modern||/magic|arcane|wizard|mage/.test(name));
 if(campus&&school[room]){
   if(arcane)return ({lecture:'spell',class:'spell',library:'grimoire',lab:'alchemy',gym:'ritual',courtyard:'keep',office:'solar'})[room]||school[room];
   if(room==='lecture'&&/school/.test(student))return 'class';
   return school[room];
 }
 if(room&&room!=='main'){
   const specific=cfg.magic&&match(hidden,label);
   if(specific)return specific;
   if(!modern&&guild[room])return guild[room];
   const common=modern?{food:'foodcourt',clothes:'boutique',bookshop:'bookshop',pond:'pond',bench:'park',counter:'coffee',booth:'roast',patio:'patio',lounge:'bistro',office:'office',meeting:'meeting',courtyard:'courtyard',study:'study',library:'library',desk:'library'}:
      {food:'fmarket',clothes:'tailor',bookshop:'archives',pond:'pond',bench:'park',counter:'bar',booth:'tavern',patio:'oldtown'};
   if(common[room])return common[room];
   if(room==='path')return match(outdoor,name)||'woods';
   if(room==='lookout')return 'mountain';
   if(room==='waiting'&&modern&&!/ferry|harbou?r|dock|pier|airport|bus/.test(name))return 'ticket';
   if(room==='departures'&&sky)return 'skydeck';
 }
 const magic=cfg.magic&&match(hidden,name);
 if(magic)return magic;
 if(kind==='veil')return /station|platform/.test(name)?'platform':/market|bazaar/.test(name)?'nightmarket':sky?'skytemple':'gateway';
 if(modern&&/station|crossing|bus stop|airport/.test(name)&&!campus)return match(daily,name)||'station';
 if(campus)return arcane?'academy':/university|college/.test(student)?'college':'campus';
 if(sky){
   if(/guild/.test(name))return 'skyguild';
   if(/archive|library/.test(name))return 'grimoire';
   if(/garden/.test(name))return 'skygarden';
   return match(outdoor,name)||highlands[kind]||'sky';
 }
 if(!modern&&kind==='tavern'&&room==='main'&&/inn/.test(name))return 'tavern';
 if(!modern)return match(quest,name)||match(outdoor,name)||({tavern:'tavern',market:'fmarket',docks:t.water?'harbor':'gate',work:'guild',park:'woods',landmark:'oldtown'})[kind]||'oldtown';
 const specific=match(daily,name)||match(outdoor,name);
 if(specific)return specific;
 if(/\b(street|square|avenue|district|city|plaza)\b/.test(name))return region;
 return ({tavern:variant(seed,'coffee','bistro',jp?'roast':'patio'),market:jp?'streetmall':'mall',docks:t.water?'marina':t.rural?'busstop':'station',
   work:'office',park:t.water?'beach':t.rural?'woods':'park',landmark:t.rural&&jp?'village':region})[kind]||region;
}

// Only catalog IDs are saved. A room can deliberately override a saved image,
// while automatic choices always defer to the player's custom artwork.
export const chosenScenery=(cfg,key,room='')=>cfg.atlas?.scenery?.[key]?.[room||'cover'];
export const roomPicture=(cfg,key,room)=>room?sceneryFile(chosenScenery(cfg,key,room)):'';
export function setScenery(cfg,key,room,id){
 if(!cfg.atlas||!cfg.locations[key]||id&&!sceneryId(id))throw Error('Choose a picture from the library.');
 const scenery={...cfg.atlas.scenery},next={...scenery[key]};
 if(id)next[room||'cover']=id;
 else delete next[room||'cover'];
 if(Object.keys(next).length)scenery[key]=next;
 else delete scenery[key];
 return {...cfg,atlas:{...cfg.atlas,scenery}};
}
