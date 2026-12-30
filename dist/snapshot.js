// Turn state is made of plain data. Copy object identities, preserving
// references shared by the active, important and pinned memory lists.
// Leave the immutable strings (artwork, history pages, inactive towns)
// alone. Crossing the browser’s serialization boundary for every string
// is especially expensive in a many-city timeline.
export function snapshot(story,config=story.config){
 const seen=new Map();
 function copy(value){
   if(!value||typeof value!=='object')return value;
   const previous=seen.get(value);
   if(previous)return previous;
   if(Array.isArray(value)){
     const list=new Array(value.length);seen.set(value,list);
     for(let i=0;i<list.length;i++)list[i]=copy(value[i]);
     return list;
   }
   const next={...value};seen.set(value,next);
   for(const key in next)if(next[key]&&typeof next[key]==='object')next[key]=copy(next[key]);
   return next;
 }
 const next={...story,config};
 seen.set(story,next);
 for(const key of Object.keys(story))if(key!=='config')next[key]=copy(story[key]);
 return next;
}
