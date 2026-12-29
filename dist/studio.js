import {$,btn,ib,panel,close,choice,esc,icon,toast} from './ui.js';
import {uid} from './store.js';
import {native} from './provider.js';
let shown=false,returnTo=null,pick=null,watchId='',timer,jobs=[],requestPending=false;
const active=j=>['working','waiting','stopping'].includes(j.state);
export function portraitJobs(){
 try{return JSON.parse(native()?.listPictures?.()||'[]').filter(j=>/^[a-zA-Z0-9_-]{1,80}$/.test(j.id)).sort((a,b)=>b.created-a.created);}
 catch{return [];}
}
const state=j=>j.state==='stopping'?'Stopping after this pass':j.state==='waiting'?'Queued on this phone':j.state==='working'?j.provider==='local'?(j.progress?'Step '+j.progress+' of '+j.steps:'Loading the portrait model…'):'Waiting for '+j.provider+'…':j.state==='ready'?'Ready to review':j.state==='interrupted'?'Interrupted':'Could not finish';
function paintJobs(){
 const root=$('#renderJobs');if(!root)return;
 root.innerHTML=jobs.map(j=>{
   const busy=active(j),ok=j.state==='ready';
   return '<div class="job"><div class="linepair">'+choice('studio:open:'+j.id,j.label||'Portrait',state(j),ok?'eye':'spark',ok?icon('chev',16):'')+
       (j.state==='stopping'?'':ib('studio:confirm:'+j.id,'close',busy?'Discard this render':'Delete picture'))+'</div>'+
       (busy?'<progress max="'+Number(j.steps)+'" '+(j.progress?'value="'+Number(j.progress)+'"':'')+'></progress>':'')+
       (j.message?'<small>'+esc(j.message)+'</small>':'')+
       (j.state==='interrupted'&&j.provider==='local'?btn('studio:restart:'+j.id,'Restart on this device','refresh','secondary'):'')+'</div>';
 }).join('')||'<p>Your finished pictures will stay here until you delete them.</p>';
}
function badge(){
 const b=$('#studioBadge');if(!b)return;
 const now=jobs.find(active),count=jobs.filter(j=>j.state==='ready').length;
 b.hidden=!jobs.length||$('#panel').open;
 b.innerHTML=icon('spark',16)+'<span>'+esc(now?state(now):count?count+' ready':'Review render')+'</span>';
 document.body.classList.toggle('hasStudio',jobs.length>0&&!$('#panel').open);
}
function refresh(){
 clearTimeout(timer);
 jobs=portraitJobs();badge();
 if(shown&&$('#renderJobs')){
   paintJobs();
   if(watchId&&jobs.some(j=>j.id===watchId&&j.state==='ready')){
     const id=watchId;watchId='';openPicture(id);return;
   }
 }
 if(requestPending&&!$('#panel').open){requestPending=false;return showJobs();}
 if(!document.hidden&&jobs.some(active))timer=setTimeout(refresh,1800);
}
export function startStudio(){
 if(!native()?.listPictures)return;
 window.showStudio=()=>{
    native().studioRequested?.();
    if($('#panel').open){requestPending=true;toast('A portrait update is in the studio.');return;}
    showJobs();
 };
 new MutationObserver(()=>{if(!$('#panel').open){shown=false;watchId='';pick=null;returnTo=null;refresh();}else badge();}).observe($('#panel'),{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh();});
 requestPending=!!native().studioRequested?.();refresh();
}
export function showJobs(onPick=null,back=null,watch=''){
 shown=true;pick=onPick;returnTo=back;watchId=watch;
 panel('Portrait studio','<div id="renderJobs" class="jobs"></div><small>You can leave Emberfall while it draws. Android may interrupt a job if you force-stop the app or the phone runs low on memory. Results stay private on this phone.</small>'+
  btn('studio:notify','Allow notifications','chat','light'),btn('studio:back',back?'Keep creating':'Close','','primary'),back?'studio:back':'');
 refresh();
}
export function submitPortrait(payload,key,onPick,back){
 const id=uid();
 const err=native().newPicture(id,JSON.stringify(payload),key||'');
 if(err)throw Error(err);
 showJobs(onPick,back,id);
}
async function openPicture(id){
 const j=portraitJobs().find(x=>x.id===id);
 if(!j||j.state!=='ready')return;
 const src=native().readPicture(id);
 if(!src||!/^data:image\/(png|jpeg|webp);base64,/.test(src))return toast('Picture unavailable. Try reopening the studio.');
 if(pick){watchId='';return pick(src,id);}
 panel(j.label||'Portrait','<img class="fullart" alt="Finished drawing" src="'+esc(src)+'">'+
    '<small>Saved in the studio. Select this picture in a character, outfit or place to use it.</small>'+
    (native()?.exportPicture?btn('studio:save:'+id,'Save image to device','bag','secondary'):''),
    btn('studio:list','Done','check','primary'),'studio:list');
}
export async function studioAction(action,id){
 if(action==='notify')return native()?.notifications();
 if(action==='back'){shown=false;watchId='';if(returnTo)return returnTo();close();return;}
 if(action==='open')return openPicture(id);
 if(action==='save')return native()?.exportPicture?.(id);
 if(action==='confirm'){
    const busy=jobs.some(j=>j.id===id&&active(j));
    return panel(busy?'Discard this render?':'Delete this picture?','<p>'+(busy?'The current calculation may keep running until it returns. Its output will be discarded. A provider might still charge you.':'Pictures already assigned to characters, outfits or places will stay in your story.')+'</p>',
        btn('studio:list','Keep','','secondary')+btn('studio:remove:'+id,busy?'Discard':'Delete','','danger'),'studio:list');
 }
 if(action==='remove'){watchId='';native()?.removePicture(id);}
 if(action==='restart'){const error=native()?.retryPicture(id);if(error)toast(error);else watchId=id;}
 showJobs(pick,returnTo,watchId);
}
