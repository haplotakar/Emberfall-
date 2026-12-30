// Place suggestions contain no actions. The player decides whether to put a
// suggestion on the map. Never inspect player thoughts, keys or model notes.
import {townInfo} from './locality.js';
import {modernWorld,countryInfo,fold} from './regions.js';
export const siteLimit=64;
export const siteTypes={home:'Home',apartment:'Apartment',tavern:'Café or gathering place',market:'Shop or market',park:'Nature or open space',work:'Workplace or school',docks:'Transport hub',landmark:'Landmark'};
export const siteKeys=cfg=>Object.keys(cfg.atlas?.extra||{}).filter(key=>/^site[1-9]\d?$/.test(key));
export const titleOf=(cfg,key)=>siteTypes[cfg.atlas?.extra?.[key]?.kind]||'Discovered place';
const words={
 tavern:'cafe|coffee house|coffee shop|teahouse|tea house|tavern|lounge|diner|pub|inn|bar|restaurant|eatery|ramen|bistro|bakery|guildhouse',
 apartment:'apartment|apartments|flat|penthouse|condo|condominium|apartment building',
 home:'home|house|villa|residence|manor|cottage|cabin|townhouse|bungalow',
 market:'shop|market|mall|store|arcade|bazaar|emporium|bookshop|bookstore|florist|boutique|apothecary|pharmacy|plaza',
 park:'pool|lagoon|garden|gardens|river|park|beach|forest|orchard|falls|waterfall|lake|cove|meadow|wood|woods|grove|mountain|trail|springs|hill|pond|glade|island|valley|cliffs|bay|cavern|cave|canyon|pass|peak',
 work:'university|school|studio|campus|academy|hospital|clinic|workshop|forge|infirmary|lab|laboratory',
 docks:'station|terminal|harbor|harbour|pier|dock|docks|gate|airport|ferry|crossing|port|landing|quay|wharf',
 landmark:'temple|shrine|castle|museum|library|bathhouse|cinema|theater|theatre|gallery|tower|observatory|lookout|palace|ruins|chapel|cathedral|sanctuary|bridge|alley|street|square|lane|road|hall|arena|village|district|city|town|monastery|lighthouse|terrace|hotel|resort|hot springs|dungeon|fort|citadel|courtyard'
};
const signals=Object.entries(words).map(([type,pattern])=>[type,new RegExp('\\b(?:'+pattern+')\\b','i')]);
export const classifyPlace=name=>signals.find(([,re])=>re.test(fold(name)))?.[0]||'landmark';
const clean=v=>String(v||'').replace(/\s+/g,' ').replace(/^[\s"'“”‘’*]+|[\s"'“”‘’*.,;!?]+$/g,'').trim().slice(0,64);
export function placeName(cfg,name){
 const text=clean(name);
 if(!text||!fold(text)||/[<>\/\\{}\[\]#]|(?:javascript|data|https?):|sk-or-/i.test(text))throw Error('Give this place a short name.');
 const key=Object.keys(cfg.locations||{}).find(k=>fold(cfg.locations[k])===fold(text));
 return {name:text,key};
}
export function describeSite(cfg,name,kind){
 const modern=modernWorld(cfg.preset);
 const notes={
   home:modern?'A short path leads up to a sheltered front door. A pair of planters sits by the steps.':'A stone path winds past a low garden wall to a wooden door with an iron knocker.',
   apartment:modern?'A row of numbered doors lines a quiet hallway. The elevator chimes softly around the corner.':'A narrow staircase leads to a private door on a shared landing. Light spills through the high window.',
   tavern:modern?'Sunlight stripes the window seats. A cup clinks against a saucer at the counter.':'A small hearth warms the room. A hand-drawn map hangs above a table for two.',
   park:modern?'The breeze carries the sound of a distant street. A narrow path turns out of sight.':'A trail winds past wildflowers. Beyond the trees, a pool catches the color of the sky.',
   market:modern?'A row of small displays faces the street. Someone is opening the shutters.':'Bright lengths of cloth ripple above stalls crowded with local wares.',
   work:modern?'A bulletin board covered in handwritten notices stands near the entrance.':'A broad worktable sits beside shelves of books and half-finished sketches.',
   docks:modern?'A timetable hangs beside a sheltered waiting area. Someone checks the time.':'A weathered sign shows the route back to town. Two travelers study the distance.',
   landmark:modern?'There is a quiet spot by the entrance where the city sounds fade.':'A carved stone marker stands at the approach. The last few steps have been worn smooth.'
 };
 return notes[kind]||notes.landmark;
}
export function makeSite(cfg,text,kind,description=''){
 const {name,key}=placeName(cfg,text);
 if(key)return {key,name};
 if(!cfg.atlas)throw Error('Custom places need a generated world.');
 const type=Object.hasOwn(siteTypes,kind)?kind:classifyPlace(name);
 return {name,kind:type,description:String(description||'').trim().slice(0,460)||describeSite(cfg,name,type)};
}
export function registerSite(cfg,candidate,town='local'){
 const site=makeSite(cfg,candidate.name,candidate.kind,candidate.description);
 if(site.key)return {cfg,key:site.key};
 const old=cfg.atlas,extra=old.extra||{};
 if(siteKeys(cfg).length>=siteLimit)throw Error('This map has reached its limit of 64 additional places.');
 let i=1;while(extra['site'+i])i++;
 const key='site'+i;
 let seed=0;for(const ch of site.name)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
 if(town!=='local'&&!Object.hasOwn(old.towns||{},town))throw Error('Choose a town on the map.');
 const info={...(town==='local'?{}:{town}),kind:site.kind,x:1+seed%12,y:1+Math.floor(seed/13)%10};
 const atlas={...old,extra:{...extra,[key]:info},names:{...old.names,[key]:site.name},descriptions:{...old.descriptions,[key]:site.description}};
 return {cfg:{...cfg,atlas,locations:{...cfg.locations,[key]:site.name}},key};
}
const generic=['Lantern','Amber','Linden','Willow','Harbor','Violet','Honey','Juniper','Bluebell','Dawn','Saffron','Cedar','Penrose'];
const japan=['Suzume','Aoba','Kitsune','Hoshino','Natsume','Momiji','Asahi','Hibari','Ame','Tsubaki','Kōyō','Shizuku','Usagi'];
const fantasy=['Starfall','Moonwell','Hearthwood','Larkspur','Elderwind','Silverleaf','Foxglove','Bellwater','Ashwing','Crownstone','Sunward','Cinder','Cloudveil'];
export function offerSite(cfg,n=0,town='local'){
 const t=townInfo(cfg,town);if(!t||siteKeys(cfg).length>=siteLimit)return null;
 const modern=modernWorld(cfg.preset),jp=modern&&countryInfo(t.country)?.[0]==='JP';
 const first=modern?(jp?japan:generic):fantasy;
 const last=modern?['Café',jp?'Shrine':'Gallery',t.water?'Pier':'Gardens','Bookshop',t.rural?'Trail':'Station',jp?'Tea House':'Bakery','Bridge','Market']:
    ['Inn',t.water?'Cove':'Grove','Observatory','Tower','Apothecary',cfg.preset==='isekai'?'Sky Landing':'Ruins','Bridge','Orchard'];
 const seed=Array.from(t.region||cfg.title||'').reduce((a,b)=>a+b.codePointAt(0),0);
 for(let off=0;off<104;off++){
   const i=n+off;
   const suffix=cfg.magic&&i%9===8?'Mirror Gate':last[i%last.length];
   const site=makeSite(cfg,first[(i+seed)%first.length]+' '+suffix);
   if(!site.key)return site;
 }
 return null;
}
// Match a complete existing name first. Quoted names and title-cased venues
// have priority over general terms such as "the café".
export function destination(cfg,visible){
 const plain=String(visible||'').slice(0,2000);
 const text=' '+fold(plain)+' ';
 const labels=Object.entries(cfg.locations||{}).filter(([key])=>key!=='veil'||cfg.magic||cfg.atlas?.kinds?.veil&&cfg.atlas.kinds.veil!=='veil').sort((a,b)=>b[1].length-a[1].length);
 const match=labels.find(([,name])=>name&&text.includes(' '+fold(name)+' '));
 if(cfg.atlas){
   const candidates=[];
   const quoted=plain.match(/\b(?:called|named|at|to|near|visit|try|towards?|by)\s+["“‘]([^“”"’\n]{2,60})[”"’]/i);
   if(quoted)candidates.push(quoted[1]);
   const title=/\b(?:to|towards?|at|near|called|named|visit|past|into|through|try|outside|from|like|behind|beside|find|see|is|on)\s+(?:the\s+)?((?:[\p{Lu}\p{N}][\p{L}\p{M}\d'’\-]*)(?:\s+(?:(?:of|the|and|de|&)\s+)?[\p{Lu}\p{N}][\p{L}\p{M}\d'’\-]*){0,5})/gu;
   for(const m of plain.replace(/\b(To|At|Near|Visit|Try|From|Into|Past|See|Find|By|Called|Outside|On|Through|Named|Like|Behind|Beside|Is|Towards?)\s/g,x=>x.toLowerCase()).matchAll(title)){
     if(signals.some(([,re])=>re.test(fold(m[1])))||m[1].includes(' ')&&/\b(?:called|named|visit|to|at|near)\b/i.test(m[0]))candidates.push(m[1]);
   }
   const titled=plain.match(/(?<![\p{L}\p{N}])(?:The )?((?:\p{Lu}[\p{L}\p{M}'’\-]*\s+){1,3}(?:Café|Cafe|Station|Library|Shrine|Park|Diner|Lake|Inn|Market|Gardens|Tower|Forest|Cove|Pier|Fort|Bridge|Garden|Tavern|Bookshop|Arcade|Ruins|Castle|Grove|Temple|Academy|Pool|Falls|Observatory|Bakery|Beach|Lagoon|House|Apartment|Home|Cottage|Villa|Condo|Hall|Village|Sanctuary))(?![\p{L}0-9])/u);
   if(titled)candidates.push(titled[1]);
   for(const label of candidates){
     const name=clean(label.replace(/^the\s+/i,''));
     if(!name||/^\d{1,2}\s*[ap]m$/i.test(name)||/^(?:i|we|you|there|now|here|home|together|tomorrow|today)$/i.test(name))continue;
     if([cfg.player,...Object.values(cfg.cast||{})].some(c=>fold(c?.name)===fold(name)))continue;
     if(match&&(fold(match[1]).includes(fold(name))||fold(name).includes(fold(match[1]))))return {key:match[0],name:match[1]};
     if(!/\s/.test(name)&&signals.some(([,r])=>r.test(fold(name))))continue;
     try{return makeSite(cfg,name);}catch{}
   }
 }
 return match?{key:match[0],name:match[1]}:null;
}
export const discoveryText=(cfg,site,n=0)=>[
 'A small sign at the junction points toward '+site.name+'.',
 'On the way, you pass a hand-drawn map with '+site.name+' circled in blue.',
 'Two travelers compare directions to '+site.name+'. A path branches off nearby.'
][n%3];
