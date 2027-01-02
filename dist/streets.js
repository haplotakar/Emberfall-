import {esc,btn,panel} from './ui.js';
import {atlasSlot,mountAtlas} from './atlas.js';
import {placeKeys,placeKind,kindLabel} from './map.js';
import {travelTime,routeLabel} from './geography.js';
import {dayTime} from './agenda.js';
import {townAt,townKeys,townName,townInfo} from './locality.js';
import {sceneFile} from './settings.js';
import {addressOf} from './grid.js';
import {spots,present} from './world.js';
import {labelFor} from './connections.js';
import {modernWorld} from './regions.js';

export function streetPages(c){
 const keys=placeKeys(c);
 return townKeys(c).map(town=>{
   const info=townInfo(c,town);
   const theme=modernWorld(c.preset)?c.magic?'dusk':'city':'realm';
   const pins=keys.filter(key=>townAt(c,key)===town).map(key=>{
     const [x,y]=addressOf(c,key);
     return {key,x,y,kind:placeKind(c,key),name:c.locations?.[key]||spots[key]?.name||key};
   });
   return {seed:info?.seed??c.populationSeed??c.preset,theme,key:town,name:townName(c,town)||c.title,pins};
 }).filter(map=>map.pins.length);
}
export function openStreets(s,companion){
 const c=s.config,here=s.place;
 const withMe=companion&&present(s).includes(companion)?companion:'';
 const title=withMe?'Travel with '+labelFor(s,withMe):'Town map';
 panel(title,atlasSlot,'',withMe?'road:together:'+withMe:'travel',true);
 const preview=pin=>{
   const key=pin.key,current=key===here;
   const cost=travelTime(c,here,key);
   const route=(withMe?'Usual route · ':'')+cost+' min · '+routeLabel(c,here,key)+' · '+dayTime(s.time+cost);
   const action=withMe?'road:invite:'+withMe+':'+key:'go:'+key;
   return '<div class="mapIntro"><img src="'+esc(sceneFile(c,key))+'" alt=""><div>'+
     '<small>'+esc(current?'You are here':kindLabel(c,key))+'</small><b>'+esc(pin.name)+'</b>'+
     '<small>'+esc(current?dayTime(s.time):route)+'</small></div></div>'+
     (current?btn(c.atlas&&!withMe?'rooms':'close',c.atlas&&!withMe?'Explore here':'Back to the scene','pin','secondary'):
      btn(action,withMe?'Invite '+labelFor(s,withMe):'Travel here',withMe?'group':'map','primary'));
 };
 mountAtlas(document.querySelector('#panel .atlas'),{pages:streetPages(c),here,preview});
}
