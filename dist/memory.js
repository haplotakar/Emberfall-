// A player can keep a handful of a particular character’s actual recollections
// past the rolling history limit. No search or pin reads the player's transcript.
export const pinLimit=5;
const key=m=>m.time+'|'+m.text;
export const sameMemory=(a,b)=>key(a)===key(b);
export function remembered(p){
 const keep=new Set((p.pins||[]).map(key)),important=new Set((p.important||[]).map(key));
 const items=new Map();
 for(const m of [...(p.pins||[]),...(p.important||[]),...p.memories]){
   items.set(key(m),{m,pinned:keep.has(key(m)),important:important.has(key(m))||m.kind==='important'});
 }
 return Array.from(items.values()).reverse().sort((a,b)=>b.m.time-a.m.time);
}
export function togglePin(p,m){
 const notes=p.pins||[],index=notes.findIndex(item=>sameMemory(item,m));
 if(index>=0){p.pins=notes.filter((_,i)=>i!==index);return false;}
 if(notes.length>=pinLimit)throw Error('Unpin a memory first. Each person can keep up to '+pinLimit+' pinned moments.');
 if(![...p.memories,...(p.important||[])].some(saved=>sameMemory(saved,m)))throw Error('That person doesn’t remember this.');
 p.pins=[...notes,{time:m.time,text:m.text,place:m.place,kind:m.kind,literal:m.literal===true}];
 return true;
}
export function dialoguePins(p){
 return p.pins?.length?p.pins.map(m=>m.text.slice(0,620)):undefined;
}
