import {$,btn,choice,sel,panel,field,esc,toast} from './ui.js';
import {groupPolicy,setGroupPolicy,policies,roomPolicies,incidentPolicy,setIncidentPolicy} from './group-talk.js';
import {chooseReview,reviewStatus} from './reply-review.js';

const note=s=>'<small>'+esc(s)+'</small>';
// A visible limit beside the composer keeps the cost of a public turn
// understandable. Choosing a mode never sends the draft or a new request.
export function roomPanel(ai,people){
 const mode=groupPolicy(ai);
 const option=(k,label)=>btn('roomMode:'+k,label,mode===k?'check':'','secondary','aria-pressed="'+(mode===k)+'"');
 panel('Room conversation',
    '<p>Talk normally. Anyone here can join if they have something to say. They hear each other and can answer each other, too.</p>'+
    '<h3>Automatic replies per turn</h3>'+
    note(ai?'Each speaker uses a separate AI reply. OpenRouter may charge credits for each one. The first reply counts toward this limit.':'Built-in dialogue is free. The first reply counts toward this limit.')+
    '<div class="roomModes" role="group" aria-label="Replies per turn">'+
       option('two','Up to 2')+option('three','Up to 3')+option('four','Up to 4')+
       option('ask','Ask before each extra reply')+option('solo','One reply only')+'</div>'+
    note('Saved on this device for '+(ai?'AI dialogue':'built-in dialogue')+' across stories. You can still request one more voice by tapping a name after a reply. Whispers and phone messages stay private.')+
    '<h3>In this area · '+people.length+'</h3>'+
    note('Tap a person to address them first. Say several names together to invite those people, or leave it open.')+
    people.map(({id,name,face,role})=>choice('to:'+id,name,role,'',face)).join(''));
}

export function directionPanel(ai){
 const {mode,remaining,model}=reviewStatus();
 const options={off:'Only local rules',...(globalThis.EmberNative?.hasModel?.()?{device:'Installed phone model'}:{}),free:'OpenRouter free model'};
 panel('Conversation settings','<h3>Talking together</h3>'+
  sel('groupPolicy','Room conversation · '+(ai?'AI':'Built-in'),roomPolicies,groupPolicy(ai))+
  sel('incidentPolicy','When you speak or act during an incident',policies,incidentPolicy())+
  note('Anyone present can react to public actions. Brief built-in reactions are free. AI turns are separate for each person.')+
  note('Each AI speaker can cost credits. The room limit is saved on this device for the active dialogue type. The incident limit lasts for this session. Whispers and calls stay private.')+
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
export function saveDirection(ai){
 const read=id=>$('[data-field="'+id+'"]').value;
 try{
  const mode=read('auditMode'),amount=read('auditCount'),model=read('freeReviewer').trim()||'openrouter/free';
  const current=reviewStatus();
  if(mode==='off'||amount!=='keep')chooseReview(mode,Number(amount),model);
  else if(current.mode!==mode||mode==='free'&&current.model!==model)throw Error('Choose a new check limit for the other model.');
  if(!setGroupPolicy(read('groupPolicy'),ai))toast('The room limit only applies to this session. Device storage is unavailable.');
  setIncidentPolicy(read('incidentPolicy'));return true;
 }
 catch(e){toast(e.message);return false;}
}
