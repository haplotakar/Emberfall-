// This menu runs only from the library, with no scene currently playing.
// It keeps displayed matches, never a collection of loaded game worlds.
import {$,choice,btn,esc,icon,panel} from './ui.js';
import {dayTime} from './agenda.js';
import {list,readConversations,loadStory,save} from './store.js';
import {snapshot} from './snapshot.js';
import {pastRelationship} from './relationship-history.js';
import {findingLabel,confirmLabel,reviewBody,recordRelationship} from './relationship-ui.js';
const views=new WeakMap(),size=15;
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const count=(n,label)=>n+' '+label+(n===1?'':'s');
function results(data,notice=''){
 const {matches,scanned,blocked,failed,first}=data;
 const status=blocked?'<p>'+count(blocked,'scene')+' skipped. Finish the open replies or choices there first.</p>':'';
 const problem=failed?'<p>Couldn’t read '+count(failed,'scene')+'. You can try again.</p>':'';
 const more=matches.length>first+size;
 const message=matches.length?'Choose a conversation to review.':'No unrecorded confessions or dating agreements found.';
 const title=matches.length+(matches.length===1?' match':' matches')+' · '+count(scanned,'scene')+' scanned';
 panel('Saved relationships','<section class="bondResults"><h3>'+esc(title)+'</h3>'+
     (notice?'<p role="status" class="bondNotice">'+esc(notice)+'</p>':'')+
     '<p>'+message+'</p>'+
     matches.slice(first,first+size).map((f,i)=>choice('savedMatch:'+(i+first),f.name+' · '+f.sceneTitle,
        f.title+' · '+f.player+' · '+dayTime((f.answer||f.love).at)+' · '+findingLabel(f),'heart',icon('chev',16))).join('')+
     status+problem+
     '<p>Checked dialogue, calls, texts and memories on this device. Some older lines may be gone. You can also choose Record relationship on a character’s card.</p></section>',
     (first?btn('earlierMatches','Previous','back','light'):'')+(more?btn('laterMatches','Next','chev','secondary'):'')+btn('close','Done','','primary'));
 views.set($('.bondResults'),data);
}
export async function scanStories(){
 panel('Scan relationships','<div id="bondProgress"><h3>Checking saved scenes…</h3><progress></progress><p role="status"></p>'+
    '<small>On this device only. No AI requests or automatic changes.</small></div>',btn('close','Cancel','','secondary'));
 const box=$('#bondProgress'),progress=box.querySelector('progress'),status=box.querySelector('p');
 const data={matches:[],scanned:0,blocked:0,failed:0,first:0};
 let entries;
 try{entries=await list();}catch{
    if(box.isConnected)panel('Scan relationships','<p>Couldn’t read your saves. Try again.</p>');
    return;
 }
 progress.max=entries.length||1;
 let last=performance.now();
 for(const [index,entry] of entries.entries()){
    if(!box.isConnected)return;
    status.textContent='Scene '+(index+1)+' of '+entries.length+' · '+entry.scene;
    progress.value=index;
    if(entry.pending||entry.pendingCheck){data.blocked++;continue;}
    try{
       const story=await readConversations(entry.id);
       if(!story)continue;
       if(story.pending||story.pendingCheck||story.invite){data.blocked++;continue;}
       const matches=[];
       for(const id of Object.keys(story.people)){
          if(performance.now()-last>24){await nextFrame();last=performance.now();}
          if(!box.isConnected)return;
          const f=pastRelationship(story,id);
          if(f)matches.push(f);
       }
       data.scanned++;data.matches.push(...matches);
    }catch{data.failed++;}
 }
 if(box.isConnected)results(data);
}
export async function reviewSaved(action,index){
 const root=$('.bondResults,.bondEvidence'),data=views.get(root);
 if(!root||!data||data.saving)return;
 if(action==='earlierMatches'||action==='laterMatches'){
    data.first=Math.max(0,data.first+(action==='earlierMatches'?-size:size));
    return results(data);
 }
 if(action==='backMatches')return results(data);
 const f=data.matches[index];
 if(!f)return;
 if(action==='savedMatch'){
    panel(f.name,reviewBody(f),btn('backMatches','Keep unchanged','','light')+btn('applyMatch:'+index,confirmLabel(f),'heart','primary'),'backMatches');
    views.set($('.bondEvidence'),data);
    return;
 }
 if(action!=='applyMatch'||!root.matches('.bondEvidence'))return;
 data.saving=true;
 const button=$('#panel .primary');button.disabled=true;
 try{
    // Re-evaluate the exact evidence on a complete, freshly loaded save.
    // An intervening edit after this read is rejected inside save().
    const original=await loadStory(f.scene);
    if(!root.isConnected)return;
    if(!original)throw Error('This scene is no longer saved.');
    const next=snapshot(original);
    if(!recordRelationship(next,f.person,f.kind,f))throw Error('This conversation changed. Scan your scenes again.');
    next.turn++;delete next.lastReply;
    if(!next.world)next.world=next.id;
    await save(next,original,{background:true,reviewName:f.name});
    data.matches.splice(index,1);
    if(data.first>=data.matches.length)data.first=Math.max(0,data.first-size);
    if(root.isConnected)results(data,(f.answer?'Dating':'Confession')+' recorded for '+f.name+' in '+f.sceneTitle+'.');
 }catch(e){
    if(root.isConnected)panel('Couldn’t record this match','<p>'+esc(e.message)+'</p>',btn('scanStories','Scan again','refresh','primary'));
 }finally{data.saving=false;}
}
