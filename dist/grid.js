// These coordinates have determined in-town travel times since generated maps
// were introduced. Never re-roll an address when renaming it or opening a save.
const origins={home:[1,2],tavern:[2,1],market:[3,1],work:[6,5],park:[2,4],docks:[4,1],landmark:[6,3],veil:[4,4]};
const classic={tavern:[2,3],market:[4,3],docks:[6,3]};
export function addressOf(cfg,key,fallback='home'){
 if(!cfg?.atlas)return classic[key]||classic.tavern;
 const site=cfg.atlas.extra?.[key];
 return site?[site.x,site.y]:origins[key]||origins[fallback];
}
