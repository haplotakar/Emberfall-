import {areas,areaKey,roomDefaults,editRoom,roomLimit,extraArea} from './rooms.js';
import {$,esc,icon,choice,panel,btn,field,area,readFields,panelAlert} from './ui.js';

const hint=t=>'<small>'+esc(t)+'</small>';
const button=(act,label,glyph='',style='secondary')=>btn('sites:'+act,label,glyph,style);
const state=view=>({config:view.cfg,rooms:view.s?.rooms,place:view.key});
export function roomLink(view){
 const rooms=areas(state(view));
 return choice('sites:rooms','Rooms & areas',rooms.length+' · '+rooms.slice(0,3).map(r=>r[1]).join(', ')+(rooms.length>3?'…':''),'pin',icon('edit',17));
}
function list(view){
 const {cfg,key,s}=view;
 const rooms=areas(state(view)),here=s?.place===key?areaKey(s):null;
 const defaults=roomDefaults(cfg,key);
 const removed=defaults.filter(([id])=>cfg.atlas.roomEdits?.[key]?.[id]===null);
 const n=rooms.filter(([id])=>extraArea(id)).length;
 const body=rooms.map(([id,name,desc])=>{
   const tag=[here===id?'You are here':'',id==='main'?'Arrival area':''].filter(Boolean).join(' · ');
   return choice('sites:room:'+id,name,tag||desc,'',icon('edit',17),'areaChoice');
 }).join('');
 panel('Rooms & areas','<h3>'+esc(cfg.locations[key])+'</h3>'+
   hint('Tap a room to edit its name and description. The first area is where visitors arrive.')+
   body+(removed.length?'<h3>Removed areas</h3>'+removed.map(([id,title])=>choice('sites:roomRestore:'+id,title,'Restore this area','refresh')).join(''):''),
   n<roomLimit?button('roomNew','Add an area','plus','primary'):hint('24 areas added'),view.editRooms?'rooms':'sites:view:'+key);
}
function form(view,id){
 const entry=areas(state(view)).find(([k])=>k===id);
 if(id&&!entry)return list(view);
 view.room=id;
 const base=roomDefaults(view.cfg,view.key).find(([k])=>k===id);
 const reset=base&&view.cfg.atlas.roomEdits?.[view.key]?.[id];
 const tag=id==='main'?'Arrival area · Always available':base?'Original role · '+base[1]:'Custom area';
 panel(id?'Edit area':'Add an area',hint(view.cfg.locations[view.key]+' · '+tag)+
   field('roomName','Area name',entry?.[1]||'','maxlength=48 placeholder="Reading nook"')+
   area('roomDetail','What can you see or hear?',entry?.[2]||'','A low window seat looks out over the garden.',460)+
   hint('Characters in this area can see this description. Renaming keeps existing visits and plans.')+
   (reset?button('roomRestore:'+id,'Restore original','refresh','light'):'')+
   (id&&id!=='main'?button('roomRemove','Remove area','','danger'):''),
   button('roomSave',id?'Save area':'Add area','check','primary'),'sites:rooms');
}
function confirmRemoval(view){
 const {cfg,key,s,room:id}=view;
 const rooms=areas(state(view));
 const entry=rooms.find(([k])=>k===id);
 if(!entry||id==='main')return list(view);
 const affected=s?.place===key&&areaKey(s)===id;
 panel('Remove '+entry[1]+'?',hint(cfg.locations[key])+
   '<p>'+esc((affected?'You, visitors and':'Visitors and')+' plans in this area will move to '+rooms[0][1]+'. Other rooms stay the same.')+'</p>'+
   hint(!roomDefaults(cfg,key).some(([k])=>k===id)?'This custom area and its description will be deleted.':'You can restore the original area later.'),
   button('room:'+id,'Cancel')+button('roomDelete','Remove','','danger'),'sites:room:'+id);
}
export async function roomEditor(view,action,id,save){
 try{
   if(action==='rooms')return list(view);
   if(action==='room')return form(view,id);
   if(action==='roomNew')return form(view,'');
   if(action==='roomRemove')return confirmRemoval(view);
   const o={};
   let change,room=view.room;
   if(action==='roomSave'){
     readFields($('.pbody'),o);
     change={title:o.roomName,description:o.roomDetail};
   }else if(action==='roomDelete')change=null;
   else if(action==='roomRestore'){room=id;change='restore';}
   else return;
   const edited=editRoom(state(view),view.key,room,change);
   await save(edited.cfg);
   list(view);
 }catch(e){panelAlert(e.message);}
}
