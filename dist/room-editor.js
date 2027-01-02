import {areas,areaKey,roomDefaults,editRoom,roomLimit,extraArea} from './rooms.js';
import {hasSchool} from './school.js';
import {sceneFile} from './settings.js';
import {isAddress} from './map.js';
import {assignRooms,sleepers,sleepingPlan} from './bedrooms.js';
import {roomUses,roomSounds,roomOptions,outside,useLabel,defaultSound} from './house.js';
import {$,esc,icon,choice,panel,btn,field,area,sel,readFields,panelAlert} from './ui.js';

const hint=t=>'<small>'+esc(t)+'</small>';
const button=(act,label,glyph='',style='secondary')=>btn('sites:'+act,label,glyph,style);
const state=view=>({config:view.cfg,rooms:view.s?.rooms,place:view.key});
export function roomLink(view){
 const rooms=areas(state(view));
 return choice('sites:rooms','Rooms & areas',rooms.length+' · '+rooms.slice(0,3).map(r=>r[1]).join(', ')+(rooms.length>3?'…':''),'pin',icon('edit',17));
}
const who=(cfg,id)=>id==='player'?'You · '+cfg.player.name:cfg.cast[id].name;
function bedPicker(view){
 const {cfg,key}=view;
 const members=sleepers(cfg,key);
 const {assigned}=sleepingPlan(cfg,key);
 const options=Object.fromEntries(areas(state(view)).filter(([id])=>useLabel(cfg,key,id)===roomUses.sleep)
    .map(([id,title])=>[id,title]));
 panel('Bedrooms',hint(cfg.locations[key])+
   '<p>Everyone gets a room when they move in. Choose the same bedroom to share.</p>'+
   members.map(id=>sel('bed_'+id,who(cfg,id),options,assigned[id])).join('')+
   hint('To make another bedroom, add an area and choose Sleeping under “How residents use it”.'),
   button('roomAssign','Save bedrooms','check','primary'),'sites:rooms');
}
function list(view){
 const {cfg,key,s}=view;
 const rooms=areas(state(view)),here=s?.place===key?areaKey(s):null;
 const defaults=roomDefaults(cfg,key);
 const removed=defaults.filter(([id])=>cfg.atlas.roomEdits?.[key]?.[id]===null);
 const n=rooms.filter(([id])=>extraArea(id)).length;
 const members=sleepers(cfg,key);
 const {assigned}=sleepingPlan(cfg,key);
 const body=rooms.map(([id,name,desc])=>{
   const occupants=members.filter(k=>assigned[k]===id).map(k=>who(cfg,k)).join(', ');
   const use=isAddress(cfg,key)?useLabel(cfg,key,id):'';
   const tag=[here===id?'You are here':'',id==='main'?'Arrival area':'',use,occupants].filter(Boolean).join(' · ');
   return '<div class="roomRow">'+choice('sites:room:'+id,name,tag||desc,'',icon('edit',17),'areaChoice')+
     '<button class="areaImage" data-act="sites:gallery:'+id+'" aria-label="Scenery for '+esc(name)+'">'+
     '<img alt="" loading="lazy" src="'+esc(sceneFile(cfg,key,id,name))+'">'+icon('picture',15)+'</button></div>';
 }).join('');
 panel('Rooms & areas','<h3>'+esc(cfg.locations[key])+'</h3>'+
   hint('Tap a name to edit the room or its picture to change the scenery. Visitors arrive in the first area.')+
   (members.length?choice('sites:roomPeople','Bedrooms',members.length+(members.length===1?' resident':' residents')+' · Assign or share a room','pin',icon('chev',16)):'')+
   body+(removed.length?'<h3>Removed areas</h3>'+removed.map(([id,title])=>choice('sites:roomRestore:'+id,title,'Restore this area','refresh')).join(''):''),
   n<roomLimit?button('roomNew','Add an area','plus','primary'):hint('24 areas added'),view.editRooms?'rooms':'sites:view:'+key);
}
function form(view,id){
 const entry=areas(state(view)).find(([k])=>k===id);
 if(id&&!entry)return list(view);
 view.room=id;
 const base=roomDefaults(view.cfg,view.key).find(([k])=>k===id);
 const home=isAddress(view.cfg,view.key)&&!outside(view.cfg,view.key,id);
 const school=hasSchool(view.cfg,view.key);
 const options=roomOptions(view.cfg,view.key,id);
 const reset=base&&view.cfg.atlas.roomEdits?.[view.key]?.[id];
 const tag=id==='main'?'Arrival area · Always available':base?'Original role · '+base[1]:'Custom area';
 panel(id?'Edit area':'Add an area',hint(view.cfg.locations[view.key]+' · '+tag)+
   field('roomName','Area name',entry?.[1]||'','maxlength=48 placeholder="Reading nook"')+
   area('roomDetail','What can you see or hear?',entry?.[2]||'','A low window seat looks out over the garden.',460)+
   hint('Characters in this area can see this description. Renaming keeps existing visits and plans.')+
   (home||school?(home?sel('roomUse','How residents use it',{...roomUses,auto:'Default · '+useLabel(view.cfg,view.key,id,true)},options.use):'')+
      sel('roomSound','Sound between rooms',{...roomSounds,auto:'Default · '+roomSounds[defaultSound(view.cfg,view.key,id||'area1',true)]},options.sound)+
      hint('People can hear normal voices in adjoining rooms. Call out to reach farther. Whispers stay in the room.'):'')+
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
 const occupancy=Object.values(sleepingPlan(cfg,key).assigned).includes(id);
 panel('Remove '+entry[1]+'?',hint(cfg.locations[key])+
   '<p>'+esc((affected?'You, visitors and':'Visitors and')+' plans in this area will move to '+rooms[0][1]+'. Other rooms stay the same.')+'</p>'+
   (occupancy?hint('Anyone who sleeps here will get another bedroom automatically.'):'')+
   hint(!roomDefaults(cfg,key).some(([k])=>k===id)?'This custom area and its description will be deleted.':'You can restore the original area later.'),
   button('room:'+id,'Cancel')+button('roomDelete','Remove','','danger'),'sites:room:'+id);
}
export async function roomEditor(view,action,id,save){
 try{
   if(action==='rooms')return list(view);
   if(action==='roomPeople')return bedPicker(view);
   if(action==='roomAssign'){
     const values={};readFields($('.pbody'),values);
     const changes=Object.fromEntries(sleepers(view.cfg,view.key).map(k=>[k,values['bed_'+k]]));
     await save(assignRooms(view.cfg,view.key,changes));
     return list(view);
   }
   if(action==='room')return form(view,id);
   if(action==='roomNew')return form(view,'');
   if(action==='roomRemove')return confirmRemoval(view);
   const o={};
   let change,room=view.room;
   if(action==='roomSave'){
     readFields($('.pbody'),o);
     change={title:o.roomName,description:o.roomDetail};
     if(o.roomSound)change.options={use:o.roomUse||'auto',sound:o.roomSound};
   }else if(action==='roomDelete')change=null;
   else if(action==='roomRestore'){room=id;change='restore';}
   else return;
   const edited=editRoom(state(view),view.key,room,change);
   await save(edited.cfg);
   list(view);
 }catch(e){panelAlert(e.message);}
}
