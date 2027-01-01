import {$,btn,sel,panel,field,esc,toast} from './ui.js';
import {groupPolicy,setGroupPolicy,policies,incidentPolicy,setIncidentPolicy} from './group-talk.js';
import {chooseReview,reviewStatus} from './reply-review.js';

const note=s=>'<small>'+esc(s)+'</small>';
export function directionPanel(){
 const {mode,remaining,model}=reviewStatus();
 const options={off:'Only local rules',...(globalThis.EmberNative?.hasModel?.()?{device:'Installed phone model'}:{}),free:'OpenRouter free model'};
 panel('Conversation settings','<h3>Talking together</h3>'+
  sel('groupPolicy','When you address several people',policies,groupPolicy())+
  sel('incidentPolicy','When you speak or act during an incident',policies,incidentPolicy())+
  note('Anyone present can react to public actions. Brief built-in reactions are free. AI turns are separate for each person.')+
  note('Every extra speaker uses one reply and may cost credits with OpenRouter. Automatic replies last for this session. A whisper or private call stays private.')+
  '<h3>Continuity</h3>'+
  '<p>Emberfall checks for echoed replies, repeated gestures and conflicts with plans on your device. Check a reply’s source to see any concerns.</p>'+
  '<h3>Optional second opinion</h3>'+
  note('Only for difficult OpenRouter replies. A reviewer can flag a clear contradiction before the reply reaches the story. You choose whether to retry.')+
  sel('auditMode','Review with',options,mode)+
  '<div id="reviewBudget">'+sel('auditCount','Allow up to',{...(remaining?{keep:'Keep remaining checks ('+remaining+')'}:{}),'1':'1 extra check','5':'5 extra checks','10':'10 extra checks'},remaining?'keep':'1')+
   '<div id="reviewModel">'+field('freeReviewer','Free model ID',model||'openrouter/free','maxlength=180 autocapitalize="off" spellcheck="false"')+
     note('This shares the draft, recent lines, speaker, location, relationship and plans with a second provider through OpenRouter. Only free routes are allowed. Rate limits may apply.')+'</div>'+
   note('The allowance ends on app restart. Each grant replaces the previous one. No automatic retries. Your regular dialogue and memory calls may still cost credits.')+'</div>'+
  note(remaining?remaining+' checks left this session.':'No extra checks active.'),
  btn('saveDirection','Apply settings','check','primary'),'settings');
 const update=()=>{
   const kind=$('[data-field=auditMode]').value;
   $('#reviewBudget').hidden=kind==='off';$('#reviewModel').hidden=kind!=='free';
 };
 $('[data-field=auditMode]').addEventListener('change',update);update();
}
export function saveDirection(){
 const read=id=>$('[data-field="'+id+'"]').value;
 try{
  const mode=read('auditMode'),amount=read('auditCount'),model=read('freeReviewer').trim()||'openrouter/free';
  const current=reviewStatus();
  if(mode==='off'||amount!=='keep')chooseReview(mode,Number(amount),model);
  else if(current.mode!==mode||mode==='free'&&current.model!==model)throw Error('Choose a new check limit for the other model.');
  setGroupPolicy(read('groupPolicy'));setIncidentPolicy(read('incidentPolicy'));return true;
 }
 catch(e){toast(e.message);return false;}
}
