import {validTemperament} from './temperament.js';
import {worldKey,linksOf,keepLinks,seedConnections,validateLinks,validateSceneLinks} from './cast-links.js';
export {worldKey};
// A world shares starting cards. A scene owns its people, their knowledge,
// money, decisions, phone, visits and current relationships. guest0 is a
// local seat and may refer to entirely different people on two branches.
import {homePlan,houseMember,validHomePlan} from './family-homes.js';
import {weeks} from './weekly.js';
import {validWallet} from './finance.js';
import {dere} from './romance.js';
import {hasPhone} from './phone.js';
import {startingCommitments} from './connections.js';
import {core,activate,relations} from './settings.js';
import {placeKeys,playerHome,isAddress,roleKey} from './map.js';
import {townInfo,townOf,local} from './locality.js';
import {populationIn,populationTarget,outdoors} from './population.js';
import {snapshot} from './snapshot.js';
import {introduce,nextId} from './encounters.js';

export const castLimit=64;
const normal=value=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export const worldId=s=>s.world||s.id;
const fixed=cfg=>Object.entries(cfg.cast).filter(([id])=>core.includes(id));
export const defaultLimit=cfg=>castLimit-fixed(cfg).length;

export function startingCard(cfg,id){
 const c=cfg.cast[id],card=structuredClone(c);
 card.worldKey=worldKey(id,c);
 delete card.sceneOnly;
 // The designer starts with the card, never a copy of the live actor.
 // Exact starting balances are kept. Recalculate estimates on the new card.
 if(card.wallet)delete card.wallet.opening;
 return card;
}
export function initialCards(cfg){
 // Older worlds don't have a shared cast. Only designs made by the player
 // become defaults. A generated stranger must be deliberately selected.
 return keepLinks(Object.keys(cfg.cast).filter(id=>!core.includes(id)&&!cfg.cast[id].generated&&!cfg.cast[id].sceneOnly)
   .map(id=>defaultCard(cfg,startingCard(cfg,id))));
}
export function defaultCard(cfg,card){
 const c={...card};
 const plan=homePlan(cfg,c.homeKey);
 if(plan)c.homePlan=plan;
 // Additional places are local to a branch. If their slot is reused,
 // don't silently put a character in somebody else's home.
 const sites={};
 for(const key of [c.homeKey,c.base])if(key&&cfg.atlas?.extra?.[key])sites[key]=cfg.locations[key];
 if(c.town&&c.town!==local&&cfg.atlas?.towns?.[c.town])c.defaultTownSeed=cfg.atlas.towns[c.town].seed;
 if(Object.keys(sites).length)c.defaultSites=sites;
 else delete c.defaultSites;
 return c;
}
export function inWorld(cfg,design){
 const c=structuredClone(design),sites=c.defaultSites||{},places=placeKeys(cfg);
 delete c.defaultSites;
 const exists=k=>places.includes(k)&&(!Object.hasOwn(sites,k)||sites[k]===cfg.locations[k]);
 if(c.resides&&!playerHome(cfg))c.resides=false;
 if(c.homeKey&&(!exists(c.homeKey)||!isAddress(cfg,c.homeKey)||c.homeKey===playerHome(cfg)))delete c.homeKey;
 const missingTown=c.town&&c.town!==local&&(!townInfo(cfg,c.town)||
   c.defaultTownSeed!=null&&townInfo(cfg,c.town).seed!==c.defaultTownSeed);
 delete c.defaultTownSeed;
 if(missingTown)delete c.town;
 if(c.base&&(missingTown||!exists(c.base)||isAddress(cfg,c.base)))c.base=cfg.atlas?roleKey(cfg,'work',c.town||local)||'':'';
 if(c.residentId!=null){
   const town=townOf(cfg,c),size=town===local?populationTarget(cfg):townInfo(cfg,town)?.target;
   if(missingTown||!size||c.residentId>=size){
     delete c.residentId;delete c.residentJob;delete c.generated;
   }
 }
 return c;
}
export function matchCard(cfg,card){
 const match=Object.entries(cfg.cast).find(([id,c])=>worldKey(id,c)===card.worldKey||
    card.residentId!=null&&card.residentId===c.residentId&&townOf(cfg,card)===townOf(cfg,c));
 if(match)return {id:match[0]};
 if([cfg.player,...Object.values(cfg.cast)].some(c=>normal(c.name)===normal(card.name)))return {reason:'Name already in use'};
 if(Object.keys(cfg.cast).length>=castLimit)return {reason:'Scene cast is full'};
 return {};
}
export function prepareCast(cfg,cards,fresh){
 const cast=fresh?Object.fromEntries(fixed(cfg)):{...cfg.cast};
 let config={...cfg,cast};
 const skipped=[],added=[];
 for(const design of cards){
   let card=inWorld(config,design);
   const {id,reason}=matchCard(config,card);
   if(id)continue; // Keep the living character, even when their design changed.
   if(reason){skipped.push({name:card.name,reason});continue;}
   try{
     ({config,card}=houseMember(config,card));
   }catch(e){skipped.push({name:card.name,reason:e.message});continue;}
   const key=nextId(config);
   config.cast[key]=card;
   added.push(key);
 }
 // Only connections between characters that joined can become active.
 if(fresh){
    const keys=new Set(Object.entries(config.cast).map(([id,c])=>worldKey(id,c)));
    for(const [id,c] of Object.entries(config.cast))if(c.castLinks)config.cast[id]={...c,castLinks:c.castLinks.filter(x=>keys.has(x.to))};
 }
 return {config,added,skipped,connections:linksOf(cards)};
}
export function registerDefault(s,card){
 const id=introduce(s,card,{source:'contact'});
 if(!id)throw Error('This scene already has 64 characters.');
 // A promoted resident may already be in this branch's population.
 // Link it once. No personal history crosses the timeline boundary.
 if(card.residentId!=null){
    const pop=populationIn(s,townOf(s.config,card));
    if(pop)pop.linked[card.residentId]=id;
 }
 return id;
}
export function addToScene(original,design,defaults=[design]){
 return addCast(original,[design],linksOf(defaults));
}
// One snapshot, one save and one Rewind point even when several people
// arrive together. Register all identities before resolving their links.
export function addCast(original,designs,links,{existing=false}={}){
 if(original.pending||original.pendingCheck||original.invite||original.trip||original.phone?.active)
    throw Error('Finish the pending turn, call or journey before adding a character here.');
 const next=snapshot(original);
 try{
    const added=[];
    for(const design of designs){
       let card=inWorld(next.config,design);
       const {id,reason}=matchCard(next.config,card);
       if(id||reason)throw Error(reason||'This character is already in the scene.');
       ({config:next.config,card}=houseMember(next.config,card));
       delete card.castLinks;
       added.push(registerDefault(next,card));
    }
    seedConnections(next,links,existing?null:added);
    // No simulated time, greeting, automatic visit or conversation.
    // A previous reply cannot be regenerated against a changed cast.
    delete next.lastReply;
    return next;
 }finally{activate(original.config);}
}

// Only the transfer file contains the defaults alongside live scene data.
export function bundleDefaults(s,designs){
  // A backup is portable even if all the characters are still offstage.
  // Reuse the scene's art for matching cards, including wardrobe pictures.
  const byKey=new Map(Object.entries(s.config.cast).map(([id,c])=>[worldKey(id,c),id]));
  const cards=designs.map(card=>{
    const id=byKey.get(card.worldKey),live=s.config.cast[id];
    if(!live)return card;
    const copy=structuredClone(card);
    let reused=false;
    const share=(to,from)=>{
      for(const k of ['portrait','illustration'])if(to[k]?.startsWith('data:image/')&&to[k]===from?.[k]){
        to[k]=null;reused=true;
      }
    };
    share(copy,live);
    for(const [key,item] of Object.entries(copy.outfits||{}))share(item,live.outfits?.[key]);
    if(reused)copy.reuseArt=id;
    return copy;
  });
  return {...s,defaultCast:cards};
}
export function validateDefaultCast(s,valid,checkPic){
  const c=s.config,keys=Object.keys(c.cast);
  const identity=card=>typeof card.worldKey==='string'&&card.worldKey.length>0&&card.worldKey.length<=320;
  const identities=new Set();
  for(const id of keys){
    const card=c.cast[id];
    valid(card&&typeof card.name==='string'&&validHomePlan(card.homePlan));
    if(card.worldKey!=null)valid(identity(card));
    const key=worldKey(id,card);
    valid(!identities.has(key));identities.add(key);
    if(card.sceneOnly!=null)valid(typeof card.sceneOnly==='boolean');
  }
  try{validateLinks(keys.map(id=>({...c.cast[id],worldKey:worldKey(id,c.cast[id])})),c.player);}catch{valid(false);}
  validateSceneLinks(s,valid);
  if(s.defaultCast!=null){
    valid(Array.isArray(s.defaultCast)&&s.defaultCast.length<=defaultLimit(c));
    try{validateLinks(s.defaultCast,c.player);}catch{valid(false);}
    const ids=new Set(),names=new Set();
    for(const card of s.defaultCast){
      valid(card&&validHomePlan(card.homePlan)&&identity(card)&&!ids.has(card.worldKey)&&core.includes(card.route));
      ids.add(card.worldKey);
      valid(typeof card.name==='string'&&card.name.trim()&&card.name.length<80&&!names.has(normal(card.name)));
      names.add(normal(card.name));
      if(card.reuseArt!=null){
        const id=card.reuseArt;
        valid(typeof id==='string'&&keys.includes(id)&&worldKey(id,c.cast[id])===card.worldKey);
        const fill=(to,from)=>{
          for(const key of ['portrait','illustration'])if(to[key]===null)to[key]=from?.[key]||'';
        };
        fill(card,c.cast[id]);
        for(const [k,item] of Object.entries(card.outfits||{}))fill(item,c.cast[id].outfits?.[k]);
        delete card.reuseArt;
      }
      checkPic(card);
      if(card.temperament!=null)valid(validTemperament(card.temperament));
      for(const key of ['species','style','history','personality','appearance','sample','base','homeKey','goal','routine','gender','pronouns']){
        if(card[key]!=null)valid(typeof card[key]==='string');
      }
      for(const key of ['generated','resides','custom','hidden','caster']){
        if(card[key]!=null)valid(typeof card[key]==='boolean');
      }
      if(card.defaultTownSeed!=null)valid(Number.isInteger(card.defaultTownSeed)&&card.defaultTownSeed>=0&&card.defaultTownSeed<=4294967295);
      valid(validWallet(card.wallet)&&typeof card.role==='string'&&Object.hasOwn(relations,card.relation)&&Object.hasOwn(dere,card.dere));
      valid(Number.isInteger(card.age)&&card.age>=18&&Number.isFinite(card.mana)&&Number.isFinite(card.maxMana)&&card.mana>=0&&card.mana<=card.maxMana);
      valid(!card.look||Object.values(card.look).every(x=>typeof x==='string'));
      valid(card.week==null||Object.hasOwn(weeks,card.week));
      valid(card.commitment==null||card.relation==='partner'&&Object.hasOwn(startingCommitments,card.commitment));
      valid(card.sharedNumber==null||typeof card.sharedNumber==='boolean'&&(!card.sharedNumber||hasPhone(c)));
      valid(card.mainCharacter==null||typeof card.mainCharacter==='boolean');
      valid(card.residentId==null||card.generated===true&&Number.isInteger(card.residentId)&&card.residentId>=0);
      valid(card.residentJob==null||card.residentId!=null&&Number.isInteger(card.residentJob)&&card.residentJob>=0&&card.residentJob<=outdoors);
      valid(!card.town||typeof card.town==='string'&&/^(?:local|town[1-9]\d?)$/.test(card.town));
      valid(!card.defaultSites||Object.entries(card.defaultSites).every(([k,v])=>/^site[1-9]\d?$/.test(k)&&typeof v==='string'));
    }
  }
}
