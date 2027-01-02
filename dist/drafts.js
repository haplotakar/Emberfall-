// Unsent writing never enters a story, its checkpoints, character prompts or a
// backup. A restored text must be attached by hand, even after a normal reload.
const stem='emberfall.writing/';
const preference='emberfall.keepWriting';
const scene=(s)=>[s.id,s.world||s.id];
const person=(s,id)=>[id,s.config.cast?.[id]?.worldKey||s.config.cast?.[id]?.residentId||''];
const keyFor=(s,kind,...scope)=>stem+JSON.stringify([...scene(s),kind,...scope]);
export const directKey=(s,id)=>keyFor(s,'text',...person(s,id));
export const groupKey=(s,g)=>keyFor(s,'group',g.id,g.members.map(id=>person(s,id)));
export function composerKey(s){
 const line=s.phone?.active;
 return line?.mode==='call'?keyFor(s,'call',...person(s,line.id),line.since):keyFor(s,'scene');
}
const limits={scene:2500,call:2500,text:1800,group:1200};
function parts(key){
 if(typeof key!=='string'||!key.startsWith(stem))return null;
 try{
   const info=JSON.parse(key.slice(stem.length));
   return Array.isArray(info)&&Object.hasOwn(limits,info[2])?info:null;
 }catch{return null;}
}
function clean(key,record){
 const type=parts(key)?.[2];
 const text=record?.text;
 if(!type||typeof text!=='string'||!text||text.length>limits[type])return null;
 if(type==='text'||type==='group')return {text};
 if(!['say','do','think'].includes(record.mode))return null;
 const target=record.target;
 if(target!=null&&(typeof target!=='string'||target.length>128))return null;
 return {text,mode:record.mode,target:target||null};
}
export function createDrafts(env=globalThis){
 const memory=new Map(),inFlight=new WeakMap();
 let persistent=false;
 try{persistent=env.localStorage.getItem(preference)==='on';}catch{}
 function storage(local=persistent){
   try{return local?env.localStorage:env.sessionStorage;}catch{return null;}
 }
 function read(key){
   if(memory.has(key))return memory.get(key);
   try{
     const record=clean(key,JSON.parse(storage().getItem(key)));
     if(record)memory.set(key,record);
     return record;
   }catch{return null;}
 }
 function drop(key){
   memory.delete(key);
   try{storage()?.removeItem(key);}catch{}
 }
 function put(key,text,mode='say',target=null){
   const value=clean(key,{text,mode,target});
   if(!value){drop(key);return true;}
   // Each edit gets a new object so even retyping identical words during
   // an asynchronous write cannot be cleared by an older turn completing.
   memory.set(key,value);
   try{storage().setItem(key,JSON.stringify(value));return true;}
   catch{try{storage()?.removeItem(key);}catch{}return false;}
 }
 function keys(store){
   const found=[];
   try{
     for(let i=0;i<store.length;i++){
       const key=store.key(i);
       if(parts(key))found.push(key);
     }
   }catch{}
   return found;
 }
 function clear(id){
   const match=k=>id==null||parts(k)?.[0]===id;
   for(const key of memory.keys())if(match(key))memory.delete(key);
   let ok=true;
   for(const store of [storage(false),storage(true)]){
     for(const key of keys(store))if(match(key)){
       try{store.removeItem(key);}catch{ok=false;}
     }
   }
   return ok;
 }
 function keep(next){
   if(next===persistent)return true;
   const before=storage(),after=storage(next);
   for(const key of keys(before))read(key);
   const copied=[];
   try{
     for(const [key,value] of memory){
       after.setItem(key,JSON.stringify(value));copied.push(key);
     }
     if(next)env.localStorage.setItem(preference,'on');
     else env.localStorage.removeItem(preference);
   }catch{
     for(const key of copied)try{after.removeItem(key);}catch{}
     return false;
   }
   persistent=next;
   let ok=true;
   for(const key of keys(before))try{before.removeItem(key);}catch{ok=false;}
   return ok;
 }
 function consumeAfterSave(next,...keys){
   const list=inFlight.get(next)||[];
   for(const key of keys){
     const record=read(key);
     if(record)list.push([key,record]);
   }
   if(list.length)inFlight.set(next,list);
 }
 function saved(next){
   for(const [key,record] of inFlight.get(next)||[])if(record===read(key))drop(key);
   inFlight.delete(next);
 }
 return {read,put,drop,clear,keep,consumeAfterSave,saved,get persistent(){return persistent;}};
}
export const writing=createDrafts();
