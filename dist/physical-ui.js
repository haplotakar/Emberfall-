import {$,btn,choice,esc,field,panel,sel} from './ui.js';
import {present} from './world.js';
import {labelFor} from './connections.js';
import {postures,attributes,setPose,physicalFacts} from './physical.js';
import {locationLabel} from './rooms.js';

const name=(s,id)=>id==='player'?'You':labelFor(s,id);
const self=(s,id)=>id==='player'?'you':name(s,id);
const current=s=>['player',...present(s)];
export function physicalSheet(s){
 const records=physicalFacts(s,present(s),id=>id)||[];
 panel('In this room','<p>'+esc(locationLabel(s))+'</p>'+
   current(s).map(id=>{
     const p=records.find(x=>x.person===id)||{};
     const summary=[postures[p.posture],p.spot,p.beside&&'Beside '+self(s,p.beside),p.holding&&'Holding '+p.holding,
       p.holdingHandsWith&&'Holding hands with '+self(s,p.holdingHandsWith),p.doing,p.wear,p.face].filter(Boolean);
     return choice('editPose:'+id,name(s,id),summary.join(' · ')||'No current details','user');
   }).join('')+
   '<small>Use *actions* in chat, or tap a person to correct the scene. Positions clear when someone leaves. Brief expressions fade in a few minutes. Outfit changes stay in Wardrobe.</small>',
   btn('close','Back to story','check','primary'),'nearby');
}
export function poseSheet(s,id){
 if(s.trip||!current(s).includes(id))return;
 const p=s.physical?.poses?.[id]||{};
 const holding=p.touch||current(s).find(k=>s.physical?.poses?.[k]?.touch===id);
 const people=Object.fromEntries([['','None'],...current(s).filter(x=>x!==id).map(x=>[x,name(s,x)])]);
 panel(name(s,id)+' · Room details',
   sel('posture','Posture',{'':'Unspecified',...postures},p.posture||'')+field('spot','Position',p.spot||'','maxlength="80" placeholder="By the window"')+
   sel('near','Beside',people,p.near||'')+sel('touch','Holding hands with',people,holding||'')+
   Object.keys(attributes).filter(x=>x!=='spot').map(k=>field(k,attributes[k],p[k]||'','maxlength="80"')).join('')+
   '<small>Only visible details go here. Saving changes this moment for everyone in the room. You can rewind this edit.</small>',
   btn('poseClear:'+id,'Clear','','secondary')+btn('poseSave:'+id,'Save','check','primary'),'physical');
}
export function savePose(s,id,clear){
 const fields={};
 if(!clear)for(const k of ['posture','near','touch',...Object.keys(attributes)])fields[k]=$('[data-field='+k+']').value;
 setPose(s,present(s),id,fields);
}
