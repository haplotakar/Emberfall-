import {$,esc,btn,icon,area,readFields} from './ui.js';
import {limits} from './completion.js';
import {storyDraft} from './provider.js';

const jobs=new WeakMap();
const field=()=>$('[data-field=opening]');
const cap=()=>limits().opening.toLocaleString()+' tokens';
const button=(act,label,ic,cls='secondary')=>btn('mk:'+act,label,ic,cls);
function actions(sc,model){
 const state=jobs.get(sc),connected=model!=='Built-in responses',cloud=connected&&model!=='Local AI';
 const heading='<div class="openingSource">'+icon(cloud?'spark':'feather')+'<div><b>'+esc(cloud?'OpenRouter · '+model:model)+'</b><small>'+
   (cloud?'Up to '+cap()+' · One request may cost credits.':connected?'Runs on this device.':'Offline · No AI connected.')+'</small></div></div>';
 if(state?.controller)return heading+'<div class="openingWriting" role="status">Writing the opening… Wait for the reply or stop writing to continue.</div>'+
    button('stopDraft','Stop writing','close','light');
 let note='';
 if(state?.error)note='<div class="openingIssue" role="alert">'+esc(state.error)+'</div>';
 if(state?.receipt)note+='<small class="openingReceipt" role="status">'+esc(state.receipt)+'</small>';
 if(state?.preview)return heading+note+'<div class="openingPreview"><small>Suggested opening</small><p>'+esc(state.preview)+'</p></div>'+
   button('takeDraft','Use this opening','check','primary')+button('keepDraft','Keep my text','','light');
 return heading+note+button('draft','Generate opening','spark')+
   (connected?button('offlineDraft','Try built-in for free','feather','light'):'');
}
export function guardOpening(sc){
 const pending=!!jobs.get(sc)?.controller;
 for(const key of ['playDefault','romance']){
    const button=$('[data-act="mk:'+key+'"]');
    if(button)button.disabled=pending;
 }
}
export function openingFields(sc,model){
 return area('opening','Opening narration',sc.opening,'Leave blank and Play now will use the built-in opening.',1200)+
   '<div id="draftActions">'+actions(sc,model)+'</div>';
}

function signature(sc){
 // Include pending form edits even before the wizard copies them into sc.
 const form={...sc};
 readFields($('.pbody'),form);
 return JSON.stringify(form);
}
function attribution(session,result){
 if(!session)return 'Built-in opening · No model request.';
 if(session.type==='local')return 'Draft by your on-device model.';
 const label=result?.model?'OpenRouter returned '+result.model:'OpenRouter did not report a model ID';
 return label+(result?.tokens?' · '+result.tokens.toLocaleString()+' total tokens':'');
}

// Actions are bound to this wizard object. A reply from an abandoned setup
// cannot write to a newly opened wizard or replace the player's own prose.
export async function draftAction(action,sc,cfg,model,session,previous,current){
 const refresh=()=>{
   if(!current()||!$('#draftActions'))return;
   $('#draftActions').innerHTML=actions(sc,model);
   guardOpening(sc);
 };
 const setText=text=>{
   sc.opening=text;
   field().value=text;
   field().dispatchEvent(new Event('input',{bubbles:true}));
 };
 const old=jobs.get(sc);
 if(action==='stopDraft'){old?.controller?.abort();return;}
 if(old?.controller||!field())return;
 if(action==='takeDraft'||action==='keepDraft'){
   if(!old?.preview)return;
   if(action==='takeDraft'){setText(old.preview);delete old.preview;}
   else jobs.delete(sc);
   refresh();return;
 }
 const provider=action==='offlineDraft'?null:session;
 const initial=signature(sc),controller=new AbortController();
 const state={controller};
 jobs.set(sc,state);refresh();
 try{
   let result;
   const text=await storyDraft(provider,cfg,sc,previous,info=>{result=info;},controller.signal);
   if(controller.signal.aborted)throw Error('Stopped');
   if(!text?.trim())throw Error('Add scene notes or write an opening here.');
   state.receipt=attribution(provider,result);
   if(current()&&field()&&!field().value.trim()&&initial===signature(sc))setText(text);
   else state.preview=text;
 }catch(e){
   const stopped=controller.signal.aborted;
   state.error=(stopped?'Writing stopped.':e.message)+(provider?.type==='cloud'?' No automatic retry.':'');
 }finally{
   delete state.controller;
   refresh();
 }
}
