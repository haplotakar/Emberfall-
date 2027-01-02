import {labelFor} from './connections.js';
import {indexed,joinConfig,joinFrame} from './frames.js';
import {readStack} from './rewind.js';
import {reattachArt} from './save-extras.js';

function checkpointLabel(point){
 const change=point.beforeAction||point.beforeRelationship||point.beforeCastChange||point.beforeMapChange;
 if(change)return change;
 const last=point.log?.findLast(e=>e.who==='you'&&!e.unsent);
 if(last?.groupId)return 'Group text · '+(point.phone?.groups?.find(g=>g.id===last.groupId)?.title||'Group');
 if(last?.channel){
   // A pre-index checkpoint has no card or contact status in its core.
   // Never borrow a name from a later turn to label an earlier one.
   const sms=last.channel==='text';
   if(!point.config||!point.people)return sms?'Text message':'Phone call';
   return (sms?'Text to ':'Call with ')+labelFor(point,last.peer);
 }
 const text=last?.segments?last.segments.filter(p=>p.kind==='say'||p.kind==='do').map(p=>p.text).join(' '):last?.text;
 return text||'Opening · '+(point.scene?.title||'First turn');
}
function summary(point){
 return {label:checkpointLabel(point).slice(0,128),time:point.time,turn:point.turn,renamedPlace:point.renamedPlace};
}

// The preview moves and expires with its exact frame, even when older
// saves lack previews or the live scene is saved without adding a turn.
export function previews(header,prior,legacy,length){
 const rows=indexed(header)?header.earlier.map((_,i)=>header.previews?.[i]||null):legacy.map(summary);
 if(prior)rows.unshift(summary(prior));
 return rows.slice(0,length);
}

// Share the same sequence of map edits with full-history reads. A deletion
// is a boundary even if a new venue has the same site key and name.
export function restoreArt(points,config){
 let map=config;
 for(const p of points){
   reattachArt(p.config,{...config,locations:map.locations,placeImages:map.placeImages},p.renamedPlace);
   delete p.renamedPlace;
   map=p.config;
 }
 return points;
}

const token=header=>indexed(header)?header.token:'legacy:'+header.savedAt+':'+header.turn+':'+header.time;
function checkPick(header,pick,count){
 if(!header||pick.token!==token(header)||!Number.isInteger(pick.index)||pick.index<0||pick.index>=count)
   throw Object.assign(Error('The scene changed. Reopen Rewind to see its latest turns.'),{name:'StaleRewindError'});
}

// Schedule all IndexedDB reads inside the scene header's success callback.
export function queueRewind(header,pick,get){
 const frames=header.earlier;
 if(!pick){
   frames.forEach((frame,i)=>{if(!header.previews?.[i])get('core',frame.core);});
   return;
 }
 checkPick(header,pick,frames.length);
 const art=frame=>{
   for(const [key,version] of Object.entries(frame))if(key==='config'||key.startsWith('image.'))get(key,version);
 };
 art(header.head);
 for(let i=0;i<pick.index;i++){
   art(frames[i]);
   if(!header.previews?.[i])get('core',frames[i].core);
 }
 for(const [key,version] of Object.entries(frames[pick.index]))get(key,version);
}

export function rewindResult(id,header,pick,lookup,legacy=[]){
 if(!header&&!pick)return [];
 const frames=indexed(header)?header.earlier:legacy;
 if(pick)checkPick(header,pick,frames.length);
 const core=i=>JSON.parse(lookup('core',frames[i].core));
 if(!pick)return frames.map((frame,index)=>{
   const row=indexed(header)?(header.previews?.[index]||summary(core(index))):summary(frame);
   return {id,index,token:token(header),label:row.label,turn:row.turn,time:row.time};
 });
 // Pre-frame saves already contain the pictures and a single packed stack.
 if(!indexed(header))return restoreArt(readStack(legacy.slice(0,pick.index+1)),header.config).at(-1);
 const points=[];
 for(let i=0;i<pick.index;i++){
   const {renamedPlace}=header.previews?.[i]||core(i);
   points.push({config:joinConfig(frames[i],lookup),renamedPlace});
 }
 points.push(joinFrame(frames[pick.index],lookup));
 return restoreArt(points,joinConfig(header.head,lookup)).at(-1);
}
