import {storyTitle} from './anime-cast.js';
import {checkGame} from './anime-game.js';
import {locationArt} from './anime-places.js';

// A different database AND a separate Android sandbox for Stories. The
// list reads only the small index. A turn and its rewind point commit together.
const archive='EmberfallAnimeWorlds';
let pending;
const maxRewinds=8;
function db(){
 if(!pending)pending=new Promise((resolve,reject)=>{
    const open=indexedDB.open(archive,1);
    open.onupgradeneeded=()=>{
      for(const name of ['entries','states','drafts'])open.result.createObjectStore(name);
    };
    open.onerror=()=>reject(Error('Can’t open the story library. Check storage on this device.'));
    open.onblocked=()=>reject(Error('Close other copies of the story library and try again.'));
    open.onsuccess=()=>{
      const handle=open.result;
      handle.onversionchange=()=>{handle.close();pending=null;};
      resolve(handle);
    };
 }).catch(e=>{pending=null;throw e;});
 return pending;
}
async function read(name,key){
 const handle=await db();
 return new Promise((resolve,reject)=>{
   const store=handle.transaction(name).objectStore(name);
   const req=key==null?store.getAll():store.get(key);
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(Error('Unable to read this story. Check local storage and try again.'));
 });
}
export const draft=()=>read('drafts','setup');
export async function listStories(){
 const rows=await read('entries');
 return rows.sort((a,b)=>b.date-a.date);
}
export async function openStory(id){
 const value=await read('states',id);
 if(!value)throw Error('Story not found. Refresh the library.');
 return checkGame(value);
}
export async function draftSave(value){
 const handle=await db();
 return new Promise((resolve,reject)=>{
   const tx=handle.transaction('drafts','readwrite'),store=tx.objectStore('drafts');
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>reject(Error('The draft could not be saved. Check storage on this device.'));
   if(value)store.put(value,'setup');else store.delete('setup');
 });
}
function overview(s,log){
 return {id:s.id,revision:s.revision,title:storyTitle(s.setup),date:Date.now(),set:s.setup.set,world:s.setup.preset,
    player:s.setup.player.name,face:s.setup.player.face,art:s.pictures?.[s.place]||locationArt(s.setup,s.place),
    place:s.place,time:s.time,history:log};
}
const point=(id,n)=>id+'/'+n;
export async function commitStory(s,op='save'){
 const handle=await db();
 if(op==='create'||op==='save')checkGame(s);
 return new Promise((resolve,reject)=>{
   const tx=handle.transaction(['entries','states','drafts'],'readwrite');
   const entries=tx.objectStore('entries'),states=tx.objectStore('states');
   let result=s,reason;
   const stop=e=>{
     // A failed request can have already aborted the transaction. The
     // onabort handler is still the single place that rejects this turn.
     reason=e instanceof DOMException?null:e;
     try{tx.abort();}catch(error){if(error.name!=='InvalidStateError')reject(error);}
   };
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(reason||Error('Couldn’t save the turn. Free some storage and try again. Your last save is still here.'));
   const request=entries.get(s.id);
   request.onsuccess=()=>{
     try{
       const record=request.result;
       if(op==='create'){
         if(record)return stop(Error('This story already exists.'));
         entries.add(overview(s,[]),s.id);
         states.add(s,s.id);
         tx.objectStore('drafts').delete('setup');
         return;
       }
       if(!record||record.revision!==s.revision-(op==='save'?1:0))return stop(Error('This story changed. Open it again before continuing.'));
       const history=record.history.slice();
       if(op==='delete'){
         entries.delete(s.id);states.delete(s.id);
         for(const n of history)states.delete(point(s.id,n));
         result=null;return;
       }
       if(op==='rewind'){
         if(!history.length)return stop(Error('There’s no earlier turn to restore.'));
         const key=point(s.id,history.pop()),previous=states.get(key);
         previous.onsuccess=()=>{
           try{
             result=checkGame(previous.result);
             if(result.id!==s.id)return stop(Error('That earlier turn is unavailable.'));
             result.revision=s.revision+1;
             states.put(result,s.id);states.delete(key);
             entries.put(overview(result,history),s.id);
           }catch(e){stop(e);}
         };
         return;
       }
       if(op!=='save')return stop(Error('Unknown save action.'));
       const prior=states.get(s.id);
       prior.onsuccess=()=>{
         try{
           if(prior.result?.revision!==record.revision)return stop(Error('Your last saved turn is unavailable.'));
           history.push(record.revision);
           states.put(prior.result,point(s.id,record.revision));
           if(history.length>maxRewinds)states.delete(point(s.id,history.shift()));
           states.put(s,s.id);
           entries.put(overview(s,history),s.id);
         }catch(e){stop(e);}
       };
     }catch(e){stop(e);}
   };
 });
}
