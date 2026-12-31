import {editableMap} from './settings.js';
import {savePlace} from './map-changes.js';
import {isAddress,playerHome,residenceType} from './map.js';
import {moveIn} from './residences.js';
import {placeName} from './discovery.js';
import {townAt,local} from './locality.js';

// A default design can be waiting for its first scene. It carries a small
// blueprint, never a whole map or a transient site number from another scene.
export function homePlan(cfg,key){
 const site=cfg.atlas?.extra?.[key];
 if(!site?.houseId||!isAddress(cfg,key))return;
 return {id:site.houseId,kind:site.kind,name:cfg.locations[key],description:cfg.atlas.descriptions[key]};
}
export function validHomePlan(plan){
 const text=(s,n)=>typeof s==='string'&&s.length<=n&&!/sk-or-|[\u0000-\u001f]/i.test(s);
 return plan===undefined||!!plan&&text(plan.id,320)&&plan.id.trim().length>0&&
   residenceType(plan.kind)&&text(plan.name,64)&&!!plan.name.trim()&&typeof plan.description==='string'&&plan.description.length<=460&&!/sk-or-/i.test(plan.description);
}
export function houseMember(cfg,card){
 const plan=card.homePlan;
 if(!plan)return {config:cfg,card};
 if(!validHomePlan(plan))throw Error('Check the home name and description.');
 let config=editableMap(cfg);
 let key=Object.keys(config.atlas.extra||{}).find(k=>config.atlas.extra[k].houseId===plan.id);
 if(key&&!isAddress(config,key))throw Error('That home has been converted to a different kind of place.');
 if(!key){
    if(placeName(config,plan.name).key)throw Error('A different place already uses the name “'+plan.name+'”. Choose it or give the new home a different name.');
    const site=savePlace(config,null,{...plan,town:card.town||local,members:[]});
    key=site.key;
    config=site.cfg;
    // savePlace allocated this key and its record on a new map.
    config.atlas.extra[key].houseId=plan.id;
 }
 const next=moveIn(card,key,playerHome(config));
 delete next.homePlan;
 const town=townAt(config,key);
 if(town!==local)next.town=town;else delete next.town;
 return {config,card:next};
}
