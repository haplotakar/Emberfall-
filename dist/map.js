import {local,townAt} from './locality.js';
// A map key identifies one place. Its job in the world can change independently.
// Keep old saves (generated keys and site1…site64) readable without migrating them.
import {siteKeys,siteTypes} from './discovery.js';

export const placeTitles={home:'Home',tavern:'Social spot',market:'Local shops',work:'Work or study',park:'Outdoor space',docks:'Travel hub',landmark:'Local landmark',veil:'Hidden place'};
export const placeKeys=cfg=>cfg?.atlas?Object.keys(placeTitles).filter(key=>
  (key!=='veil'||cfg.atlas.veil&&cfg.magic||cfg.atlas.kinds?.veil&&cfg.atlas.kinds.veil!=='veil')&&!cfg.atlas.removed?.includes(key)).concat(siteKeys(cfg)):['tavern','market','docks'];

export const placeKind=(cfg,key)=>cfg?.atlas?.extra?.[key]?.kind||cfg?.atlas?.kinds?.[key]||
  (key==='home'&&/\b(?:apartment|flat|condo|penthouse)\b/i.test(cfg?.answers?.home)?'apartment':key);
export const kindLabel=(cfg,key)=>placeTitles[placeKind(cfg,key)]||siteTypes[placeKind(cfg,key)]||'Place';
export const residenceType=kind=>kind==='home'||kind==='apartment';
export const isAddress=(cfg,key)=>!!(cfg?.atlas&&cfg.locations?.[key]&&residenceType(placeKind(cfg,key)));
export function playerHome(cfg){
 const key=cfg?.atlas&&Object.hasOwn(cfg.atlas,'playerHome')?cfg.atlas.playerHome:'home';
 return isAddress(cfg,key)?key:null;
}
export const isPublic=(cfg,key)=>!!(cfg?.locations?.[key]&&!isAddress(cfg,key));
export function roleKey(cfg,role,town=local){
 if(!cfg?.atlas)return role;
 if(town===local&&cfg.locations[role]&&placeKind(cfg,role)===role)return role;
 return placeKeys(cfg).find(k=>townAt(cfg,k)===town&&placeKind(cfg,k)===role)||null;
}
export function workKey(cfg,base,town=townAt(cfg,base)){
 if(!cfg?.atlas)return base||'work';
 if(base==='')return null;
 return isPublic(cfg,base)?base:roleKey(cfg,'work',town);
}
// An ordinary activity can happen off the map. A story goal or scene needs a
// playable destination, even in a world with only a single room left.
export function storyKey(cfg,role){
 if(!cfg?.atlas)return role;
 const keys=placeKeys(cfg);
 return roleKey(cfg,role)||keys.find(k=>isPublic(cfg,k)&&placeKind(cfg,k)!=='veil')||
   keys.find(k=>isPublic(cfg,k))||playerHome(cfg)||keys[0];
}
export const startKey=cfg=>cfg?.atlas?playerHome(cfg)||storyKey(cfg,'tavern'):'tavern';
