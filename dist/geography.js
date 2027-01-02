import {townDistance,townAt,townInfo} from './locality.js';
import {placeTitles,placeKeys,placeKind,playerHome,storyKey,isAddress,workKey} from './map.js';
import {siteKeys} from './discovery.js';
import {countryInfo,modernWorld,fold} from './regions.js';
import {diceFor} from './names.js';
import {worldQuestions,resolveChoices} from './questions.js';

export {placeTitles,placeKeys};
export const encounterModes={natural:'As I explore',ask:'When I seek someone out',off:'Only people I create'};
const contextName={
 Tokyo:'Ueno Park',Osaka:'Osaka Castle Park',Kyoto:'Kamo River Walk',Yokohama:'Yamashita Park',Sapporo:'Odori Park',Fukuoka:'Ohori Park',Nagoya:'Atsuta Shrine',Kobe:'Meriken Park',Hiroshima:'Shukkeien Garden',Nara:'Nara Park',Sendai:'Aoba Castle Ruins',Kamakura:'Hasedera Temple',Kanazawa:'Kenrokuen Garden',Naha:'Kokusai Street',
 'New York City':'Central Park','Los Angeles':'Griffith Observatory',Chicago:'Millennium Park',Seattle:'Pike Place Market','San Francisco':'Golden Gate Park',Boston:'Boston Common',Austin:'Zilker Park',Miami:'Bayfront Park',Denver:'City Park',Atlanta:'Piedmont Park',Honolulu:'Kapiolani Park','San Diego':'Balboa Park','New Orleans':'Jackson Square',Philadelphia:'Reading Terminal Market',Houston:'Hermann Park','Las Vegas':'Fremont Street',Dallas:'Klyde Warren Park',
 Seoul:'Gyeongbokgung Palace',Busan:'Gwangalli Beach',Paris:'Jardin du Luxembourg',London:'Hyde Park',Manchester:'Piccadilly Gardens',Edinburgh:'Calton Hill',Dublin:'St Stephen’s Green',Berlin:'Museum Island',Madrid:'El Retiro Park',Barcelona:'Park Güell',Rome:'Piazza Navona',Venice:'Rialto Bridge',Amsterdam:'Vondelpark',
 Toronto:'High Park',Vancouver:'Stanley Park',Montréal:'Mount Royal Park',Sydney:'Circular Quay',Melbourne:'Federation Square',Brisbane:'South Bank Parklands',Auckland:'Auckland Domain','Mexico City':'Chapultepec Park','Rio de Janeiro':'Copacabana Beach','São Paulo':'Ibirapuera Park',Shanghai:'The Bund',Beijing:'Temple of Heaven',Taipei:'Daan Forest Park',Singapore:'Gardens by the Bay',Bangkok:'Lumphini Park',Manila:'Rizal Park',Mumbai:'Marine Drive','New Delhi':'India Gate',Bengaluru:'Cubbon Park'
};
const realAreas={
 'JP/Tokyo':{Shinjuku:'Shinjuku Gyoen',Shibuya:'Hachiko Square',Asakusa:'Senso-ji Temple',Shimokitazawa:'Shimokitazawa Station',Kichijoji:'Inokashira Park',Ikebukuro:'Sunshine City',Ueno:'Ueno Park',Akihabara:'Kanda Myojin Shrine',Ginza:'Kabuki-za',Nakameguro:'Meguro River Walk',Setagaya:'Gotokuji Temple',Koenji:'Koenji Station',Yanaka:'Yanaka Ginza',Roppongi:'Roppongi Hills',Harajuku:'Meiji Shrine',Odaiba:'Odaiba Seaside Park'},
 'JP/Kyoto':{Gion:'Yasaka Shrine',Arashiyama:'Togetsukyo Bridge',Higashiyama:'Kiyomizu-dera',Fushimi:'Fushimi Inari Shrine',Nishijin:'Kitano Tenmangu',Kawaramachi:'Nishiki Market'},
 'JP/Osaka':{Namba:'Dotonbori',Umeda:'Umeda Sky Building',Tennoji:'Tennoji Park',Shinsekai:'Tsutenkaku Tower'},
 'US/Seattle':{'Capitol Hill':'Volunteer Park',Ballard:'Ballard Locks',Fremont:'Fremont Troll','Queen Anne':'Kerry Park','University District':'The Quad',Belltown:'Olympic Sculpture Park','West Seattle':'Alki Beach'},
 'US/New York City':{'Greenwich Village':'Washington Square Park',Brooklyn:'Prospect Park',Harlem:'Apollo Theater',Astoria:'Astoria Park','Lower East Side':'Essex Market',Queens:'Flushing Meadows',Williamsburg:'Domino Park','Upper West Side':'Riverside Park',Flushing:'Queens Botanical Garden','Park Slope':'Grand Army Plaza','Midtown Manhattan':'Bryant Park'},
 'US/Los Angeles':{Venice:'Venice Boardwalk',Hollywood:'Hollywood Boulevard','Little Tokyo':'Japanese Village Plaza','Echo Park':'Echo Park Lake'},
 'KR/Seoul':{Hongdae:'Hongik University Street',Gangnam:'Bongeunsa Temple',Insadong:'Ssamzigil',Jamsil:'Seokchon Lake'},
 'GB/London':{Camden:'Camden Market',Soho:'Soho Square',Shoreditch:'Brick Lane',Greenwich:'Greenwich Park',Brixton:'Brixton Market','Notting Hill':'Portobello Road'}
};
const flavors={
 JP:['Kissaten','Shopping Arcade','Pocket Garden','Hillside Shrine','Station','A hand-painted menu promises melon soda and thick toast. Cups clink behind the counter.','A cloth curtain sways above a bakery. Bicycle bells sound under the covered arcade.'],
 US:['Coffee House','Main Street','Community Park','Public Library','Transit Center','The smell of coffee and cinnamon drifts from the pastry case. Someone has left a paperback by the window.','A bookstore and a corner deli share a faded striped awning. Someone pins a flyer to a corkboard.'],
 KR:['Café','Market Lane','Walking Path','Neighborhood Pavilion','Station','A tray of sweet buns cools by the window. A coffee grinder hums behind the counter.','A vendor turns hot pancakes on a griddle. Paper shopping bags rustle along the lane.'],
 GB:['Tea Room','High Street','Common','Clock Tower','Station','A pot of tea steams between two mismatched armchairs. A dog sleeps underneath the table.','Handwritten cards fill a bookshop window across from a little greengrocer.'],
 FR:['Café','Rue du Marché','Public Garden','Old Courtyard','Station','Afternoon light catches a brass rail. A spoon rings against porcelain.','A warm breeze carries the smell of bread through the open doors of a boulangerie.'],
 IT:['Caffè','Market Piazza','Gardens','Old Piazza','Station','The espresso machine sighs behind a worn stone counter.','Baskets of produce fill the square between two narrow streets.'],
 MX:['Café','Mercado','Parque','Plaza','Bus Terminal','An open door lets the scent of cinnamon and fresh coffee drift outside.','A succession of bright awnings shades the busy aisle.'],
 IN:['Tea House','Bazaar','Public Garden','Old Clock Tower','Station','Spiced tea simmers by an open window. An empty stool waits by the counter.','The shop shutters rattle open, one by one. Two shoppers compare prices over a basket of fruit.']
};
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const clean=(v,n=42)=>[...String(v||'').trim()].slice(0,n).join('');
const combine=(...parts)=>parts.filter(Boolean).join(' · ');
const settingText=(fields)=>fields.filter(Boolean).map(s=>/[.!?]$/.test(s)?s:s+'.').join(' ');
const initials=['Willow','Amber','Linden','Bluebird','Silver','Rowan','Cedar','Maple','Starling','Laurel','Glass','Marigold'];
const seasons={
 Spring:'New leaves catch the light. The air still carries a little chill.',Summer:'A fan hums somewhere nearby. Warm air rises from the ground.',Autumn:'Loose leaves scrape against the paths in the breeze.',Winter:'The air is cool and still. A cup of tea would be welcome.','Rainy season':'Rain patters along the edges of the roofs.','Dry season':'Dust lifts from the sunlit road.','Eternal twilight':'A band of violet barely moves above the horizon.','A second spring':'A second crop of flowers opens between fallen leaves.'
};
const businesses={
 'Final year of high school (18+)':['High School','Notices about club recruitment hang beside the shoe lockers. A bell marks the start of homeroom.','Classmate'],
 'Magic academy student (18+)':['Magic Academy','A constellation moves across a glass ceiling. Class lists and club posters share a noticeboard.','Academy student'],
 'Adventurer academy student (18+)':['Adventurer Academy','The practice grounds face a row of classrooms. Training partners gather by the gate.','Academy student'],
 'Office work':['Offices','A calendar full of deadlines hangs beside a half-erased whiteboard.','Coworker'],
 'University studies as an adult':['University','Notes and coffee cups cover a study table outside the lecture room.','Classmate'],
 'Freelance work':['Coworking Studio','A printer clicks in a corner. Someone has booked the desk beside yours.','Fellow freelancer'],
 'Running a small shop':['Corner Shop','The register is ready and a fresh delivery waits to be unpacked.','Shop assistant'],
 'Working at a café':['Bakery','A timer goes off. The smell of fresh bread fills the kitchen.','Baker'],
 'Making art or music':['Arts Studio','Color swatches line the wall beside a case of well-used instruments.','Artist'],
 'Night shifts':['Night Desk','A shift roster hangs beside a key cabinet and the night bell.','Shift supervisor'],
 'Looking for work':['Community Center','The noticeboard is dense with handwritten job listings.','Volunteer'],
 'Taking time off':['Reading Room','The comfortable chairs are in high demand. A stack of magazines sits on the windowsill.','Librarian'],
 'An adventurer at the guild':['Adventurers’ Hall','There are fresh contracts on the board and muddy footprints on the floor.','Adventurer'],
 'A student of the archives':['Archives','Ink pots and brass lamps line the high reading desks.','Archivist'],
 'An artisan':['Workshop','A rough sketch of a commission is pinned above a workbench.','Artisan'],
 'A merchant':['Trade Hall','Sample wares and a list of upcoming caravans cover the tables.','Merchant'],
 'A healer':['Infirmary','Sunlight falls on little jars of dried herbs.','Healer'],
 'A guard':['Barracks','The duty roster is open at the changing of the watch.','Guard'],
 'A farmer':['Farmland','Tools rest against a fence at the edge of the fields.','Farmer'],
 'A wandering scholar':['Library','A map curls at the edges of an open atlas.','Scholar'],
 'Between jobs':['Guild Office','Fresh postings fill the space by the door.','Guild clerk']
};
const terrain=[
 [/cloud|floating/i,'Aster Reach','Sky Garden','Cloud Harbor','Windspire','The path opens above a sea of clouds. Long ribbons dance on the wind.'],
 [/ruin|dungeon|game world|fallen/i,'Hollow Spire','Sunken Gardens','Old Gate','Ruined Observatory','A collapsed stair descends under a broken arch.'],
 [/forest|wood|tree/i,'Briar Glen','Whispering Grove','Ranger Outpost','Elder Tree','Sunbeams slip between branches as tall as houses.'],
 [/mist|frontier/i,'Greyhaven','Misty Hollow','North Gate','Watchtower','A thin veil of mist clings to the grass.'],
 [/farming|village|farm/i,'Honeybrook','Apple Orchard','Cart Stop','Old Mill','The scent of fresh hay rides on the breeze.'],
 [/desert|oasis/i,'Sunspire','Palm Oasis','Caravan Gate','Sun Temple','Wind has left smooth ridges in the sand.'],
 [/winter|ice|fjord/i,'Frostmere','White Pine Grove','Sled Station','Ice Arch','The ice throws blue shadows across the road.'],
 [/island|port|archipelago|sea/i,'Pearlwake','Tide Pools','Harbor','Lighthouse','Salt spray drifts up the steps from the sea.'],
 [/dragon|monster|lair/i,'Emberpeak','Basalt Garden','Cliff Gate','Ancient Roost','The stone is warm underfoot. Deep gouges cross the cliffside.'],
 [/clockwork|steam/i,'Brasshaven','Glasshouse','Steam Terminal','Clockwork Tower','A whistle pierces the air and thousands of gears turn.'],
 [/spirit|temple|shrine/i,'Moonveil','Sacred Grove','Pilgrims’ Gate','Mirror Shrine','A ribbon knotted to an old tree catches a breath of wind.'],
 [/./,'Rosekeep','Castle Gardens','City Gate','Crown Tower','Narrow stone steps wind up toward the old watch walls.']
];
const transport={
 'On foot':[1,'on foot'],'By train':[.39,'by train'],'By bicycle':[.47,'by bicycle'],'By car':[.4,'by car'],'By bus':[.61,'by bus'],'By motorcycle':[.32,'by motorcycle'],'On horseback':[.46,'on horseback'],'By carriage':[.66,'by carriage'],'By boat':[.74,'by boat'],'By airship':[.39,'by airship'],'Through gates':[.14,'by gate'],'Dragon flight':[.16,'by dragon']
};
export const transportModes=Object.keys(transport);
export const travelMode=(cfg,mode=cfg?.atlas?.transport)=>(own(transport,mode)||[1,mode||'on foot'])[1];
// A local travel preference does not determine how a border is crossed.
export function routeLabel(cfg,from,to){
 const country=key=>townInfo(cfg,townAt(cfg,key))?.country;
 return country(from)===country(to)?travelMode(cfg):'in transit';
}
export function travelTime(cfg,from,to,mode=cfg?.atlas?.transport){
 if(from===to)return 0;
 const rate=own(transport,mode)?.[0]||1;
 if(!cfg?.atlas)return Math.max(1,Math.round((from!=='market'&&to!=='market'?12:6)*rate));
 const distance=townDistance(cfg,from,to);
 if(distance)return Math.max(5,Math.round(distance*rate/(own(transport,cfg.atlas.transport)?.[0]||1)));
 const grid={home:[1,2],tavern:[2,1],market:[3,1],work:[6,5],park:[2,4],docks:[4,1],landmark:[6,3],veil:[4,4]};
 for(const key of siteKeys(cfg)){const {x,y}=cfg.atlas.extra[key];grid[key]=[x,y];}
 const [x,y]=grid[from]||grid.home,[tx,ty]=grid[to]||grid.tavern;
 const scale=townInfo(cfg,townAt(cfg,from)).rural?8:5;
 return Math.max(1,Math.round(Math.hypot(tx-x,ty-y)*scale*rate));
}
export function fillWorld(type,answers){
 const result={...answers},rng=diceFor(JSON.stringify([type,answers]));
 for(const item of worldQuestions(type)){
   const k=item.key;
   if(result[k])continue;
   const list=resolveChoices(item,result);
   if(k==='magic')result[k]=type==='modern'?'No':'Yes';
   else if(k==='household')result[k]='I live alone';
   else if(k==='transport'&&/rural|village|farm/i.test(result.land))result[k]=modernWorld(type)?'By bicycle':'On foot';
   else if(k==='home'&&/rural|farm|village/i.test(result.land))result[k]=modernWorld(type)?'Detached house':'Cottage';
   else if(k==='job'&&/university/i.test(result.land))result[k]='University studies as an adult';
   else if(k==='district')result[k]=list[Math.floor(rng()*Math.min(list.length,5))];
   else if(k==='land'&&/suburb|university|rural|arts|quiet|waterfront|old town/i.test(result.district))result[k]=(/arts/i.test(result.district)?'An arts neighborhood':/rural/i.test(result.district)?'A rural village':/university/i.test(result.district)?'A university district':/waterfront/i.test(result.district)?'A seaside community':/old town/i.test(result.district)?'A historic quarter':'A sleepy suburb');
   else result[k]=list[Math.floor(rng()*Math.min(list.length,8))];
 }
 return result;
}
const leadByTension={
 'A peaceful routine':['A little free time','tavern','A chalkboard advertises a new house specialty.','A handwritten menu has been left open at a recipe from home.'],
 'A rivalry between factions':['Two invitations','market','Two rival groups are recruiting at the same corner.','Both groups have put the same signature on their posters.'],
 'Scarce resources':['The late delivery','docks','A delivery is long overdue. A new arrival time has been posted.','A fresh waybill lists a second address. The supplies are safe.'],
 'A growing mystery':['A picture with no date','landmark','An unsigned sketch shows the local landmark with an extra door.','The door is there. It is just the right size for a small key.'],
 'An approaching festival':['The night before the festival','park','The first stalls are going up for the festival.','An unlit lantern is waiting for someone to write a wish.'],
 'A wave of newcomers':['New arrivals','docks','A collection of travel bags has appeared near the local stop.','The name of a long-closed boarding house is written on every tag.'],
 'A competition':['One place left','work','An open competition still needs one last entry.','The registration book is open beside a tiny silver trophy.'],
 'A disappearance':['A missing person','landmark','A missing-person poster mentions the place where they were last seen.','A fresh note tucked behind a poster says, “I left on purpose. I’m safe.”'],
 'A struggle over a local landmark':['An uncertain future','landmark','A petition to protect the landmark is making the rounds.','Behind a notice is a sketch of what this place could become.']
};
export function makeAtlas(type,a,enabled){
 const modern=modernWorld(type),isMagic=enabled&&type==='arcane';
 const code=countryInfo(a.country)?.[0]||'',city=clean(a.city||a.country||'Haven'),district=clean(a.district||a.city||'Central');
 const rural=/rural|village|farm|outskirts|mountain/i.test([a.district,a.land,a.city].join(' '));
 const sea=/seaside|sea port|harbor|coast|beach|waterfront|island|archipelago|trading port|aboard a ship/i.test([a.land,a.district,a.settlement,a.home].join(' '));
 const art=/arts?|university|academy|book/i.test([a.district,a.land,a.job].join(' '));
 const roll=diceFor([type,a.country,a.city,a.district,a.land,a.settlement].join('|'));
 const [town,outdoor,station,site,ambience]=(terrain.find(([re])=>re.test([a.land,a.settlement].join(' ')))||terrain.at(-1)).slice(1);
 const region=modern?combine(a.district,a.city,a.country):combine(a.settlement,town,a.land);
 const lex=own(flavors,code)||(code==='CA'||code==='AU'?flavors.US:code==='ES'?flavors.MX:['Café','Market','Gardens','Public Library','Station','A window seat looks out over the street. Nearby, someone turns a page.','Shopkeepers carry boxes through a patch of sunlight.']);
 const shop=code==='JP'?['Komorebi','Aoi','Haru','Kohaku','Sora','Kiku'][Math.floor(roll()*6)]:initials[Math.floor(roll()*initials.length)];
 const area=clean(modern?district:town,21);
 const central=modern?clean(city,20):town;
 const knownCity=countryInfo(a.country)?.[3].split('|').includes(a.city);
 const specific=own(own(realAreas,code+'/'+city),a.district),sight=specific||(knownCity?own(contextName,city):null);
 const land=modern?sight||area+' '+(rural?'Hill Lookout':sea?'Lighthouse':isMagic?'Mirror Gallery':lex[3]):site;
 const coffee=modern?(isMagic?shop+' Night Café':art?shop+' Book Café':rural?shop+' Tea House':shop+' '+lex[0]):shop+(type==='isekai'?' Guildhouse':' Inn');
 const shopName=modern?area+(rural?' General Store':sea?' Fish Market':' '+lex[1]):central+(sea?' Port Market':' Market');
 const outdoorName=modern?area+(rural?' Nature Trail':sea?' Beach Walk':art?' Sculpture Garden':' '+lex[2]):outdoor;
 const transit=modern?area+(rural?' Bus Stop':sea?' Ferry Terminal':a.transport==='By bus'?' Bus Stop':a.transport==='By car'?' Crossroads':' '+lex[4]):sea?central+' Harbor':station;
 const workplace=own(businesses,a.job)||[modern?'Community Studio':'Guildhall',a.job?'The day’s work centers on '+a.job+'.':'A stack of notices waits on the desk.','Local resident'];
 const home=clean(a.home||(modern?'My apartment':'My room'),44);
 const names={home,tavern:coffee,market:shopName,work:shop+' '+workplace[0],park:outdoorName,docks:transit,landmark:land};
 if(isMagic)names.veil=(/market/i.test(a.veil)?'Twilight Bazaar':/station/i.test(a.veil)?'Platform Zero':/window|reflection/i.test(a.veil)?'Looking Glass Alley':/storms/i.test(a.veil)?'Thunder Passage':'Veiled Courtyard');
 const unique=new Set();
 for(const id in names){
   let name=clean(names[id],48);
   for(let i=1;unique.has(fold(name));i++)name=clean(names[id],42)+' '+(i+1);
   names[id]=name;unique.add(fold(name));
 }
 const homeNote=/apartment|penthouse|tower/i.test(home)?'A narrow beam of light cuts across the floor from the tall window.':/inn|room|quarters|residence/i.test(home)?'A neatly folded blanket lies on the bed. Floorboards creak on the other side of the door.':/cave|forest|cabin/i.test(home)?'A small lamp and a warm blanket sit beside the sleeping place.':'A familiar key hangs by the door. A kettle sits on the stove.';
 const descriptions={
  home:homeNote,tavern:modern?lex[5]:'Warm bread and spiced tea perfume the room. A battered noticeboard hangs near the hearth.',
  market:modern?rural?'A painted sign swings over the village shop. A crate of seasonal produce waits by the entrance.':lex[6]:'The price of bread is chalked on a slate. A bell rings over the voices of the merchants.',
  work:workplace[1],park:modern?rural?'A narrow trail runs past a tangle of wildflowers.':sea?'Foam trickles across the sand. A gull hops sideways in the wind.':'Beyond the trees, the sound of traffic fades to a murmur. A quiet bench looks out across the path.':ambience,
  docks:modern?sea?'A ferry sounds its horn across the water. A line of passengers forms on the quay.':rural?'A faded timetable is pinned to a wooden shelter beside a bend in the road.':'The day’s connections are posted beside a bright map. A steady stream of commuters flows past.':sea?'Tall masts sway beside a long line of cargo.':'Travelers queue to show their papers. A messenger waves them through in pairs.',
  landmark:(sight?'It is easy to recognize the view from old postcards. ':'')+(modern?'A couple of visitors pause for a photograph, then step aside to let the crowd pass.':ambience+' An old emblem is carved deep into the stone.'),
  ...(isMagic?{veil:settingText([a.veil,a.price,'Light moves in the wrong direction here'])}:{})
 };
 const [leadTitle,place,message,discovery]=own(leadByTension,a.tension)||['An open morning',isMagic?'veil':'landmark',a.tension||'The day is yours to explore.','A slip of paper has been tucked away here. It bears a tiny drawing of an open door.'];
 const ref=isMagic&&(!a.tension||a.tension==='A growing mystery')?'veil':place;
 const publicLore=settingText([region,a.land&&!region.includes(a.land)?a.land:'',a.ageOf,a.wild,a.folk,a.veil,a.price,a.ruler&&'Local influence comes from '+a.ruler,a.season,a.tension]);
 const lead={title:leadTitle,at:ref,message,discovery};
 return {names,region,country:modern?a.country||'':'',city:modern?city:town,district:modern?district:a.settlement||'',household:a.household||'',job:a.job||'',occupation:workplace[2],season:a.season||'',weather:own(seasons,a.season)||a.season||'',transport:a.transport||'On foot',people:a.people||'',folk:a.folk||'',land:a.land||'',water:sea,rural,known:sight?'landmark':'',veil:isMagic,descriptions,lead,publicLore};
}
export function generateWorld(cfg,answers={}){
 const previous=cfg.atlas;
 const atlas=makeAtlas(cfg.preset,answers,cfg.magic);
 if(previous?.removed){
   atlas.removed=[...previous.removed];
   for(const key of atlas.removed){delete atlas.names[key];delete atlas.descriptions[key];}
 }
 if(previous?.kinds){
   atlas.kinds={};
   for(const [key,kind] of Object.entries(previous.kinds)){
     if(!Object.hasOwn(atlas.names,key)&&!(key==='veil'&&kind!=='veil'))continue;
     atlas.kinds[key]=kind;
     atlas.names[key]=previous.names[key];
     atlas.descriptions[key]=previous.descriptions[key];
   }
 }
 if(previous&&Object.hasOwn(previous,'playerHome')){
   atlas.playerHome=previous.playerHome;
   atlas.household=previous.household;
 }
 if(previous?.scenery)atlas.scenery=Object.fromEntries(Object.entries(previous.scenery).filter(([key])=>key!=='veil'||cfg.magic||atlas.kinds?.veil));
 if(previous?.roomEdits)atlas.roomEdits=Object.fromEntries(Object.entries(previous.roomEdits).filter(([key])=>key!=='veil'||cfg.magic||atlas.kinds?.veil));
 if(previous?.bedrooms)atlas.bedrooms=Object.fromEntries(Object.entries(previous.bedrooms).filter(([key])=>key!=='veil'||cfg.magic||atlas.kinds?.veil));
 if(previous?.towns)atlas.towns=previous.towns;
 if(previous?.extra){
   atlas.extra={...previous.extra};
   for(const key of siteKeys(cfg)){
     atlas.names[key]=previous.names[key];atlas.descriptions[key]=previous.descriptions[key];
   }
 }
 cfg.encounters||='natural';
 // Keep handcrafted labels when revisiting an answer. Don't rewrite the player's cast.
 if(!cfg.title||cfg.title===previous?.city)cfg.title=atlas.city;
 const extra=previous?cfg.lore.replace(previous.publicLore,'').trim():'';
 cfg.lore=[atlas.publicLore,extra].filter(Boolean).join('\n');
 const places={};
 for(const [k,v] of Object.entries(atlas.names)){
   const current=cfg.locations?.[k];
   places[k]=current&&current!==previous?.names?.[k]?current:v;
 }
 // If turning magic off removes the only destination, keep a starting address.
 if(!Object.keys(places).length){
   const original=makeAtlas(cfg.preset,answers,cfg.magic);
   atlas.removed=atlas.removed.filter(key=>key!=='home');
   places.home=atlas.names.home=original.names.home;atlas.descriptions.home=original.descriptions.home;
   delete atlas.playerHome;
 }
 cfg.atlas=atlas;cfg.locations=places;cfg.answers=answers;cfg.story=false;
 if(atlas.known&&(!places[atlas.known]||atlas.kinds?.[atlas.known]))atlas.known='';
 atlas.lead.at=storyKey(cfg,atlas.lead.at);
 if(cfg.placeImages)cfg.placeImages=Object.fromEntries(Object.entries(cfg.placeImages).filter(([k])=>places[k]));
 if(atlas.playerHome&&!playerHome(cfg))atlas.playerHome=null;
 for(const c of Object.values(cfg.cast)){
   if(c.base&&(!places[c.base]||isAddress(cfg,c.base)))c.base=workKey(cfg)||'';
   if(c.homeKey&&!isAddress(cfg,c.homeKey))delete c.homeKey;
   if(c.resides&&!playerHome(cfg))c.resides=false;
 }
 return cfg;
}
export function localOpening(cfg,scene,detail=''){
 const t=cfg.atlas;
 if(!t)return '';
 const key=scene.place;
 const lead=t.lead;
 const town=townAt(cfg,key),at=townInfo(cfg,town);
 const clue=lead.at===key?'There’s something here to investigate.':
    townAt(cfg,lead.at)===town?'You could start at '+cfg.locations[lead.at]+'.':
    'The trail leads to '+cfg.locations[lead.at]+' in '+townInfo(cfg,townAt(cfg,lead.at)).city+'.';
 const story=scene.anime||cfg.anime;
 const localLead=lead.at===key||!detail?[lead.message,clue]:[clue];
 return [combine(cfg.locations[key],at.city),at.weather||t.weather,detail||t.descriptions[key],
   ...(story?[]:localLead)].filter(Boolean).join('\n\n');
}
export function localNotes(s){
 const {atlas,locations}=s.config;
 if(!atlas||s.scene?.kind!=='local')return '';
 const target=townAt(s.config,atlas.lead.at);
 const city=target===townAt(s.config,s.place)?'':' in '+townInfo(s.config,target).city;
 return s.discovery?'Explore freely or begin a new scene.':'Look around at '+locations[atlas.lead.at]+city+'.';
}
export function placeScene(cfg,key){const t=cfg.atlas;return (t?.descriptions[key]||'')+(['park','market','docks','landmark'].includes(placeKind(cfg,key))&&t?.weather?' '+t.weather:'');}
export function placeAliases(key,cfg){
 if(cfg?.atlas)key=key===playerHome(cfg)?'home':isAddress(cfg,key)?'private':placeKind(cfg,key);
 return {
   home:/\b(home|house|apartment|flat|cottage|residence|my room|penthouse)\b/i,
   tavern:/\b(tavern|bar|pub|lounge|inn|coffee house|kissaten|caf[eé]|tea house|guildhouse)\b/i,
   market:/\b(market(?:place)?|bazaar|shops?|shopping|general store|arcade)\b/i,
   docks:/\b(docks?|station|terminal|bus stop|gate|crossroads|pier|harbou?r|transit)\b/i,
   work:/\b(work|office|studio|campus|university|college|school|workplace|guild hall|workshop|archives|barracks)\b/i,
   park:/\b(park|gardens?|grove|trail|beach|outdoors)\b/i,
   landmark:/\b(landmark|temple|shrine|monument|lookout|tower)\b/i,
   veil:/\b(veil|hidden district|secret market|other side|hidden place)\b/i
 }[key]||/(?!)/;
}
export function placeArt(cfg,key){
 if(!cfg.atlas)return (cfg.preset==='fantasy'?'':cfg.preset)+key;
 const t=cfg.atlas,modern=modernWorld(cfg.preset),jp=countryInfo(t.country)?.[0]==='JP';
 const original=key;
 key=placeKind(cfg,key);
 if(key==='veil')return 'arcanemarket';
 if(key==='home'||key==='apartment')return modern?jp?'japanhome':'cityhome':'realmhome';
 if(key==='park')return modern?jp?'japanpark':'citypark':'realmpark';
 if(key==='work')return modern?/university/i.test(t.job)?'campus':'citywork':'realmwork';
 if(key==='landmark'){
   if(/park|garden|gyoen|grove|pond/i.test(cfg.locations[original]))return modern?jp?'japanpark':'citypark':'realmpark';
   if(/station/i.test(cfg.locations[original]))return modern?jp?'japanstation':'citystation':'realmgate';
   if(/hill|court|crossing|street|square|market|avenue/i.test(cfg.locations[original])&&modern)return jp?'japanmarket':'cityland';
   return modern?jp?'japanland':'cityland':'realmland';
 }
 if(key==='docks'&&!t.water)return modern?t.rural?'rural':jp?'japanstation':'citystation':/cloud|floating/.test(t.land)?'isekaidocks':'realmgate';
 if(modern&&jp&&key==='tavern')return 'japancafe';
 if(modern&&jp&&key==='market')return 'japanmarket';
 return (cfg.preset==='fantasy'?'':cfg.preset)+key;
}
