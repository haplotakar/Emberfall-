import {$,field,choice,area,sel,esc,panel,toggle,btn,toast} from './ui.js';
import {lifeEntries,editLife,lifeKinds,annual,dayNo,due,lifeLimit} from './life-story.js';
import {labelFor,knownToPlayer} from './connections.js';
const note=t=>'<small>'+esc(t)+'</small>';
export function albumLink(s,id){
 return knownToPlayer(s.people[id])?choice('album:'+id,'Life story','Favorites, milestones, inside jokes and special dates.','journal'):'';
}
function album(s,id){
 const list=lifeEntries(s,id);
 panel('Life story','<h3>'+esc(labelFor(s,id))+'</h3>'+note('Director view · Only what this person remembers. Review the details found in their past conversations. Corrections here keep the original chat intact.')+
   '<div class="cols">'+sel('albumKind','Show',{'all':'All memories',dates:'Special dates',...lifeKinds},'all')+
      field('albumSearch','Find a memory','','placeholder="A place or a phrase" maxlength=80')+'</div>'+
   '<div id="albumResults"></div>',btn('albumEdit:'+id+':0','Add a memory','plus','primary'),'who:'+id);
 const refresh=()=>{
   const q=$('[data-field=albumSearch]').value.trim().toLowerCase(),kind=$('[data-field=albumKind]').value;
   const items=list.filter(e=>(kind==='all'||kind==='dates'&&['birthday','anniversary'].includes(e.kind)||e.kind===kind)&&
     [e.text,e.where,lifeKinds[e.kind]].join(' ').toLowerCase().includes(q));
   $('#albumResults').innerHTML=note(items.length+' shown · '+lifeLimit(s.config.cast[id])+' lasting memories · Year day '+annual(s.time))+
      (items.map(e=>{
       const when=['Day '+dayNo(e.time),e.where,e.on?'Every year on day '+e.on:'',e.private?'Private':'',e.settled?'Resolved':''].filter(Boolean).join(' · ');
       const title=(due(e,s.time)?'Today · ':'')+lifeKinds[e.kind];
       return e.dating?'<div class="hint">'+esc(title)+' · '+esc(e.text)+note(when)+'</div>':
         choice('albumEdit:'+id+':'+e.key,title,e.text+' · '+when,'');
      }).join('')||'<p>No matches yet.</p>'+note('Talk about a favorite food or an old joke, or add an event yourself. Even on an older save, only memories this person still has can be found.'));
 };
 for(const k of ['albumKind','albumSearch'])$('[data-field='+k+']').addEventListener('input',refresh);
 refresh();
}
function edit(s,id,key){
 const e=key&&lifeEntries(s,id).find(e=>e.key===key);
 if(key&&(!e||e.dating))return;
 panel(key?'Edit memory':'New memory',
   sel('eventKind','Type',lifeKinds,e?.kind||'happy')+
   area('entryText','What '+labelFor(s,id)+' remembers',e?.text||'','A detail they can bring up later…',320)+
   '<div id="specialDay">'+field('annual','Annual day',e?.on||'','min=1 max=365 inputmode=numeric placeholder="1–365, optional"','number')+
     note('The story uses a 365-day year. Today is day '+annual(s.time)+' of this year.')+'</div>'+
   '<div id="settled">'+toggle('settled','Resolved',!!e?.settled,'Keep the event without reopening the argument.')+'</div>'+
   toggle('privateEntry','Keep private',e?.private!==false,'Recall this one-on-one only. Turning this off means this person could bring it up in a group.')+
   (key?btn('albumForget:'+id+':'+key,'Remove from life story','trash','light'):'')+
   note('This edits a lasting memory, leaving chat, pins and recent recall untouched. You can rewind the change.'),
   btn('albumSave:'+id+':'+key,'Save memory','check','primary'),'album:'+id);
 const update=()=>{
   const type=$('[data-field=eventKind]').value;
   $('#specialDay').hidden=!['birthday','anniversary'].includes(type);$('#settled').hidden=type!=='rift';
 };
 $('[data-field=eventKind]').oninput=update;update();
}
export function albumAction(s,key,change){
 const [a,id,n]=key.split(':'),index=Number(n);
 if(!s.people[id]||!knownToPlayer(s.people[id]))return toast('Meet this person first.');
 if(a==='album')return album(s,id);
 if(a==='albumEdit')return edit(s,id,index);
 const field=k=>$('[data-field='+k+']');
 const values=a==='albumForget'?null:{kind:field('eventKind').value,text:field('entryText').value,
    private:field('privateEntry').checked,on:field('annual').value,settled:field('settled').checked};
 return change(next=>editLife(next,id,index,values),'Life story');
}
