// Base locations keep their original map keys. Each extra settlement owns
// its own keys, so plans, room edits and remembered addresses stay specific.
export const local='local';
export const townAt=(cfg,key)=>cfg?.atlas?.extra?.[key]?.town||local;
export const currentTown=s=>townAt(s.config,s.place);
export const townOf=(cfg,card)=>card?.town||townAt(cfg,card?.base);
export const townInfo=(cfg,town=local)=>town===local?cfg.atlas:cfg.atlas?.towns?.[town];
export const townName=(cfg,town=local)=>townInfo(cfg,town)?.city||cfg.title;
export const townKeys=cfg=>[local,...Object.keys(cfg.atlas?.towns||{})];
export const sameTown=(cfg,a,b)=>townAt(cfg,a)===townAt(cfg,b);
export const localLocations=(cfg,town)=>Object.entries(cfg.locations||{}).filter(([key])=>townAt(cfg,key)===town);
export function townDistance(cfg,from,to){
 const a=townAt(cfg,from),b=townAt(cfg,to);
 if(a===b)return 0;
 return (townInfo(cfg,a)?.minutes||0)+(townInfo(cfg,b)?.minutes||0);
}
