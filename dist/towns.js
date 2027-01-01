import {townInfo,townName,townKeys,townAt,currentTown,local} from './locality.js';
import {siteLimit,siteKeys,registerSite,placeName,destination} from './discovery.js';
import {placeKeys,placeKind,isAddress,playerHome} from './map.js';
import {modernWorld,fold,cityNames,countries} from './regions.js';
import {seedOf} from './names.js';
import {validTarget,scatter} from './population.js';
import {districtTypes} from './city-profile.js';

const size=6;
export const roomForTown=cfg=>cfg?.atlas&&siteKeys(cfg).length<=siteLimit-size;
export const settlementSizes={town:'Town · 4,000',city:'City · 24,000',capital:'Metropolis · 50,000'};
export const townTarget={town:4000,city:24000,capital:50000};
export const focusNames=cfg=>{
 const {mixed,market,harbor,campus,countryside,arts,business,guild,frontier,crossing}=districtTypes;
 return {mixed,market,campus,harbor,countryside,arts,...(modernWorld(cfg.preset)?{business}:{guild,frontier,crossing})};
};
export function townChoices(cfg,country=cfg.atlas.country){
 const places=modernWorld(cfg.preset)?cityNames(country):
   ['Skyreach','Goldmere','Bellford','Aster Bay','Windglass','Dawnfield','Greythorn','Honeymere','Mistvale','Redhaven','Westmere'];
 return places.filter(x=>!townKeys(cfg).some(t=>fold(townName(cfg,t))===fold(x))&&x.length<=34);
}
function stops(cfg,name,focus){
 const modern=modernWorld(cfg.preset),harbor=focus==='harbor',rural=focus==='countryside';
 const hub=harbor?'Harbor':rural?modern?'Bus Stop':'Crossroads':modern?'Central Station':
    /airship/i.test(cfg.atlas.transport)?'Sky Port':'City Gate';
 const work={campus:modern?'University':'Academy',countryside:modern?'Cooperative':'Farmstead',arts:modern?'Art Institute':'Atelier',
    business:'Offices',market:modern?'Trade Center':'Traders’ Hall',frontier:'Watch Post',harbor:'Shipyard',guild:'Guildhall',crossing:'Wayfarers’ Hall'}[focus]||(modern?'Community Studio':'Guildhall');
 return [
   ['docks',hub,harbor?'Ferry crews tie up along a weathered stone quay. Boats come and go on the tide.':modern?'Travelers wait under the covered entrance. Signs point toward the town center.':'Carts queue beneath a stone arch. A mile marker points to the market.'],
   ['market',harbor?'Fish Market':rural?'Farmers’ Market':'Market Street'],
   ['tavern',modern?focus==='campus'?'Study Café':'Corner Café':'Lantern Inn'],
   ['work',work,focus==='campus'?'A wide path connects the lecture halls to the library and the tree-lined courtyard.':undefined],
   ['park',harbor?'Seafront Walk':rural?'Orchard Trail':modern?'Gardens':'Meadow'],
   ['landmark',focus==='arts'?'Gallery':focus==='campus'?'Archives':harbor?'Lighthouse':modern?'Clock Tower':'Old Keep']
 ].map(([kind,title,description])=>({name:name+' '+title,kind,description}));
}
const validCountry=(cfg,country)=>country===cfg.atlas.country||modernWorld(cfg.preset)&&countries.includes(country);
export function addTown(cfg,{name,country=cfg.atlas?.country,focus='mixed',target=4000,minutes=60}){
 if(!roomForTown(cfg))throw Error('A new town needs six free places on the map.');
 if(!validCountry(cfg,country))throw Error('Choose a country from the list.');
 const clean=placeName(cfg,name);
 if(clean.key||clean.name.length>34||!clean.name||!fold(clean.name))throw Error('Choose a distinct town name of up to 34 characters.');
 if(townKeys(cfg).some(t=>fold(townName(cfg,t))===fold(clean.name)))throw Error('This town already exists.');
 if(!Object.hasOwn(focusNames(cfg),focus)||!validTarget(target)||!Number.isInteger(minutes)||minutes<15||minutes>600)
    throw Error('Check the type, travel time and population target.');
 const atlas=cfg.atlas;
 let i=1;while(atlas.towns?.['town'+i])i++;
 const town='town'+i;
 const city=clean.name;
 const seed=scatter(seedOf([cfg.populationSeed??cfg.title,city,town].join('|')));
 const info={city,region:[city,country].filter(Boolean).join(', '),country,district:districtTypes[focus],land:districtTypes[focus],
    focus,target,seed,minutes,season:atlas.season,transport:atlas.transport,rural:focus==='countryside',water:focus==='harbor'};
 let next={...cfg,atlas:{...atlas,towns:{...atlas.towns,[town]:info}}},arrival;
 for(const candidate of stops(cfg,city,focus)){
   if(placeName(next,candidate.name).key)throw Error('One of these locations already exists. Choose another town name.');
   const result=registerSite(next,candidate,town);
   arrival??=result.key;
   next=result.cfg;
 }
 return {cfg:next,town,arrival};
}
export function townCenter(cfg,town){
 const keys=placeKeys(cfg).filter(k=>townAt(cfg,k)===town);
 return keys.find(k=>placeKind(cfg,k)==='docks')||keys.find(k=>!isAddress(cfg,k))||keys[0];
}
export function townDestination(s,line){
 const cfg=s.config;
 if(!cfg.atlas?.towns||!/\b(?:go|ride|drive|walk|travel|visit|take|head|return|fly|come|train|bus|trip|move|sail|back)\b/i.test(line))return;
 const words=fold(line);
 for(const town of townKeys(cfg).sort((a,b)=>townName(cfg,b).length-townName(cfg,a).length)){
    if(town===currentTown(s))continue;
    const name=fold(townName(cfg,town));
    if(!name)continue;
    const said=words===name||words.endsWith(' '+name)||[' together',' with me',' with you',' now',' today',' by train',' by bus',' on foot'].some(end=>words.endsWith(' '+name+end));
    if(said)return townCenter(cfg,town);
 }
}
export function validateTowns(s,valid){
 const cfg=s.config,a=cfg.atlas;
 if(!a)return;
 const towns=a.towns||{};
 const string=x=>typeof x==='string'&&x.length<=320;
 const member=t=>t===local||typeof t==='string'&&Object.hasOwn(towns,t);
 valid(!Array.isArray(towns)&&typeof towns==='object'&&Object.keys(towns).length<=siteLimit);
 if(a.towns)valid(placeKeys(cfg).some(k=>townAt(cfg,k)===local));
 for(const [id,t] of Object.entries(towns)){
   valid(/^town[1-9]\d?$/.test(id)&&t&&typeof t==='object'&&['city','region','country','district','land','season','transport'].every(k=>string(t[k])));
   valid(t.city.length>0&&t.city.length<=34&&validCountry(cfg,t.country)&&Object.hasOwn(focusNames(cfg),t.focus)&&validTarget(t.target));
   valid(typeof t.rural==='boolean'&&typeof t.water==='boolean'&&Number.isSafeInteger(t.minutes)&&t.minutes>=15&&t.minutes<=600);
   valid(Number.isSafeInteger(t.seed)&&t.seed>=0&&t.seed<=4294967295&&!!townCenter(cfg,id));
 }
 for(const site of Object.values(a.extra||{}))if(site.town!=null)valid(member(site.town));
 for(const card of Object.values(cfg.cast))if(card.town!=null)valid(member(card.town));
 for(const row of s.log)if(row.placeOffer?.town!=null)valid(member(row.placeOffer.town));
}

// Full addresses are handled before this fallback. An unqualified destination
// always belongs to the current town, except the player's actual home.
export function nearbyDestination(s,spots,line){
 const cfg=s.config,owned=Object.keys(spots).filter(key=>townAt(cfg,key)===currentTown(s));
 const precise=owned.find(k=>!isAddress(cfg,k)&&placeKind(cfg,k)===k&&new RegExp('\\b'+k+'\\b').test(line));
 const alias=owned.find(k=>spots[k].aliases.test(line));
 const home=playerHome(cfg);
 return precise||alias||home&&spots[home]?.aliases.test(line)&&home||undefined;
}
export function namedDestination(s,line){
 const hub=townDestination(s,line);
 if(hub)return {key:hub,name:s.config.locations[hub]};
 return destination(s.config,line);
}
