import {homeOf,household} from './residences.js';
import {worldKey} from './cast-links.js';
import {playerHome,isAddress} from './map.js';
import {fold} from './regions.js';

// Generated sleeping spaces have their own slots. A large family never
// spends the 24 custom areas. Nothing is written just by opening a save.
export const bedSlot=id=>/^bed(?:[2-9]|[1-9][0-9]|1[0-2][0-9]|130)$/.test(id);
export const bedRoom=id=>id==='bedroom'||bedSlot(id);
const identity=(cfg,id)=>id==='player'?id:worldKey(id,cfg.cast[id]);
const roomKey=n=>n===1?'bedroom':'bed'+n;
export function sleepers(cfg,key){
 if(!isAddress(cfg,key))return [];
 const members=household(cfg,key);
 if(playerHome(cfg)===key)members.unshift('player');
 return members;
}
const validSpace=(cfg,key,id)=>{
 const edit=cfg.atlas.roomEdits?.[key]?.[id];
 if(edit===null||id==='door'||id==='main'&&key!==playerHome(cfg))return false;
 const use=edit?.[2]?.use;
 if(use&&use!=='auto')return use==='sleep';
 return bedRoom(id)||!!edit&&fold(edit[0])==='bedroom';
};
export function sleepingPlan(cfg,key,previous=null){
 const members=sleepers(cfg,key);
 const records=cfg.atlas?.bedrooms?.[key];
 const edits=cfg.atlas?.roomEdits?.[key]||{};
 const spare=Object.keys(edits).filter(id=>!bedRoom(id)&&validSpace(cfg,key,id));
 const old=previous&&previous!==cfg&&isAddress(previous,key)?sleepingPlan(previous,key):null;
 const pinned=new Map(records?.assigned||[]);
 const assigned={};
 let count=Math.max(1,records?.count||1,old?.count||1);
 for(const id of Object.keys(edits))if(bedSlot(id))count=Math.max(count,Number(id.slice(3)));
 // Save stable world identities when editing. Also preserve allocations
 // from older worlds that never had an explicit list of bedrooms.
 for(const id of members){
   const bed=pinned.get(identity(cfg,id))||old?.assigned[id];
   if(bed&&validSpace(cfg,key,bed))assigned[id]=bed;
 }
 const used=new Set(Object.values(assigned));
 const legacy=spare.find(id=>fold(edits[id][0])==='bedroom');
 let n=1;
 for(const id of members){
   if(assigned[id])continue;
   let room=spare.find(k=>k===legacy&&!used.has(k));
   while(!room&&n<=130){
     const slot=roomKey(n++);
     if(slot==='bedroom'&&legacy||used.has(slot)||!validSpace(cfg,key,slot))continue;
     if(n>2)room=spare.find(k=>!used.has(k));
     if(!room){room=slot;count=Math.max(count,n-1);}
   }
   if(!room)throw Error('Restore an unused bedroom first.');
   used.add(room);assigned[id]=room;
 }
 // Removing an occupied original bedroom allocates a replacement.
 // The old room's visits and triggers are still retired by reconcileRooms.
 return {count,assigned};
}
export function bedroomOf(cfg,id){
 const key=homeOf(cfg,id);
 if(key)return sleepingPlan(cfg,key).assigned[id];
}
function record(cfg,key,plan){
 return {count:plan.count,assigned:Object.entries(plan.assigned).map(([id,room])=>[identity(cfg,id),room])};
}
export function keepBedrooms(previous,cfg){
 if(!cfg.atlas)return cfg;
 const bedrooms={};
 for(const key of Object.keys(cfg.locations)){
   if(!isAddress(cfg,key))continue;
   const plan=sleepingPlan(cfg,key,previous);
   if(plan.count>1||Object.keys(plan.assigned).length||cfg.atlas.bedrooms?.[key])bedrooms[key]=record(cfg,key,plan);
 }
 const atlas={...cfg.atlas};
 if(Object.keys(bedrooms).length)atlas.bedrooms=bedrooms;
 else delete atlas.bedrooms;
 return {...cfg,atlas};
}
export function assignRooms(cfg,key,choices){
 const plan=sleepingPlan(cfg,key);
 for(const [id,room] of Object.entries(choices)){
   if(!Object.hasOwn(plan.assigned,id)||!validSpace(cfg,key,room)||
     bedSlot(room)&&Number(room.slice(3))>plan.count)throw Error('Choose a bedroom in this household.');
   plan.assigned[id]=room;
 }
 const bedrooms={...cfg.atlas.bedrooms,[key]:record(cfg,key,plan)};
 return {...cfg,atlas:{...cfg.atlas,bedrooms}};
}
export function bedroomRows(cfg,key){
 const {count,assigned}=sleepingPlan(cfg,key);
 const rows=[];
 for(let n=2;n<=count;n++){
   const id=roomKey(n);
   rows.push([id,'Bedroom '+n,'A private bedroom with a place to put personal things.','bed room '+n]);
 }
 return {assigned,rows};
}
export function validBedrooms(cfg){
 const entries=cfg.atlas?.bedrooms;
 if(entries==null)return true;
 if(typeof entries!=='object'||Array.isArray(entries))return false;
 return Object.entries(entries).every(([key,plan])=>{
   if(!isAddress(cfg,key)||!Number.isInteger(plan?.count)||plan.count<1||plan.count>130||
      !Array.isArray(plan.assigned)||plan.assigned.length>65)return false;
   const saved=new Set();
   for(const pair of plan.assigned){
     if(!Array.isArray(pair)||pair.length!==2)return false;
     const [token,room]=pair;
     if(typeof token!=='string'||!token||token.length>360||saved.has(token)||typeof room!=='string'||
        !/^[a-z][a-z0-9]*$/.test(room)||room.length>32||bedSlot(room)&&Number(room.slice(3))>plan.count)return false;
     saved.add(token);
   }
   return true;
 });
}
