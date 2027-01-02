import {sceneryFile,sceneryId} from './scenery.js';
import {roomLabels} from './school.js';
import {magical} from './anime-stories.js';

// The keys are shared with the class schedule and the optional event book.
// Each backdrop gets its own public spaces, even when the setting is mixed.
export const locations=[...Object.keys(roomLabels),'home'];
const places={
 school: 'campus corridor class classb schoolibrary science cafeteria gym scouncil courtyard club art music schroof jroom',
 academy:'academy greathall spell classb grimoire alchemy tavern ritual solar keep club art piano skygarden chamber',
 city:   'station arcade lecture classb bookshop bike coffee gym office park meeting studio recordshop jroof jroom',
 guild:  'guild barracks greathall solar archives forge tavern training board oldtown lodging tailor bar castle chamber',
 court:  'gate chapel throne canopy archives forge tea training solar garden greathall tailor piano spires canopy',
 frontier:'gate oldtown greathall chapel archives forge tavern training board fmarket lodging apothecary foodstall mountain cottage',
 road:   'wagon woods camp gate solar forge pantry meadow lodging ravine tavern provisions oldtown pass camp',
 idol:   'stage theater rehearsal club schoolibrary record cafeteria rehearsal office plaza music boutique record jroof jroom',
 fleet:  'spaceport airlock command cockpit lab hangar mess hangar command biodome cyberhome lab cockpit orbital bunk',
 future: 'starcity airlock command cockpit lab hangar mess hangar terminal biodome cyberhome lab cockpit orbital bunk'
};
const backdrops=Object.fromEntries(Object.entries(places).map(([name,ids])=>
 [name,Object.fromEntries(ids.split(' ').map((id,i)=>[locations[i],id]))]));
const sky={main:'skyport',corridor:'skybridge',courtyard:'skygarden',roof:'skynight',cafe:'skytea',home:'skyroom'};
export const setIndex=['school','city','guild','court','frontier','road','idol','fleet'];
export function locationArt(d,room){
 const school=d.set==='school';
 if(room==='home'){
   if(d.set==='road')return 'camp';
   if(d.preset==='isekai')return 'skyroom';
   if(d.preset==='future'||d.set==='fleet')return 'bunk';
   if(d.preset==='fantasy')return d.set==='court'?'canopy':'chamber';
   return d.country==='Japan'?'jroom':'bed';
 }
 if(d.preset==='isekai'&&sky[room])return sky[room];
 const set=school&&magical(d.preset)?'academy':d.preset==='future'&&d.set==='city'?'future':d.set;
 return backdrops[set]?.[room]||'park';
}
export function storyScenery(s,room=s.place){
 return sceneryFile(s.pictures?.[room])||sceneryFile(locationArt(s.setup,room));
}
export function changeBackdrop(s,room,picture){
 if(!locations.includes(room)||picture&&!sceneryId(picture))throw Error('Choose a room and a picture from the library.');
 if(picture)(s.pictures??={})[room]=picture;
 else if(s.pictures)delete s.pictures[room];
}
export const placeIcons={main:'pin',corridor:'walk',lecture:'book',classB:'book',library:'book',lab:'flask',
  cafe:'cup',gym:'sword',office:'scroll',courtyard:'sun',club:'group',studio:'picture',music:'spark',roof:'moon',home:'home'};
