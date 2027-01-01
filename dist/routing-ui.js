import {$,esc,btn,choice,icon,panel,sel,toggle} from './ui.js';
import {keyControls} from './credentials.js';
import {alternateProvider,routeEvent,isSecond} from './dialogue-routing.js';
import {present} from './world.js';
import {interpret} from './engine.js';
import {connected} from './phone.js';
import {attached} from './phone-ui.js';

export const entry=second=>choice('route:setup','Second OpenRouter model',
  second?(second.unavailable?'Reconnect your second key':second.model):'Optional · Switch automatically by scene or choose by hand.','spark',icon('chev',16),'routeLink');

export function setup(primary,second,fields){
 const current=second||{action:true,injury:true,adult:false};
 panel('Second model',
   '<div class="routeIntro"><small>1 · Regular dialogue</small><b>'+esc(primary.model)+'</b></div>'+
   '<h3>2 · Special scenes</h3>'+fields+
   sel('keySlot','OpenRouter connection',{shared:'Use my regular OpenRouter key',separate:'Use a separate key'},current.separate?'separate':'shared')+
   '<div id="secondKey" hidden>'+keyControls(alternateProvider)+'</div>'+
   '<h3>When to switch</h3>'+
   toggle('action','Fights and chases',current.action,'Immediate danger, combat or an active threat.')+
   toggle('injury','Graphic injury',current.injury,'Bleeding or a serious wound.')+
   toggle('adult','Adult intimacy',current.adult,'Only eligible private scenes in worlds that allow explicit adult text. This never changes consent or romance settings.')+
   '<small>Turn off all three for manual use only. Matching uses English cues on this device. Each speaker gets one model. Regular and second models can have different prices and content rules.</small>'+
   '<small>Memory lookups may still cost an extra request on the chosen model. Second-model replies skip the optional reviewer. Portraits and opening drafts keep their own settings.</small>'+
   (second?btn('route:off','Turn off second model','close','light'):''),
   btn('route:save',second?'Save changes':'Enable second model','check','primary grow'),'ai');
 const keySlot=$('[data-field=keySlot]');
 keySlot.onchange=()=>{$('#secondKey').hidden=keySlot.value!=='separate';};
 keySlot.onchange();
}

// A hint for the draft. The final decision uses the actual speaker's
// event, which may differ if the engine changes the recipient or medium.
export function preview(s,mode,target,second,override){
 const button=$('.dialogueMode');
 if(!button||!second||!s)return;
 const call=connected(s),text=interpret($('#input').value,mode).visible,sms=attached(s);
 const local=present(s),id=call?.id||target||s.last||local[0];
 const body={event:text,incident:!call&&s.incident};
 const room=routeEvent(s,{id,channel:call?.mode,witnesses:local},body,second);
 const phone=sms&&routeEvent(s,{id:sms.id,channel:'text'},{event:sms.text},second);
 const mixed=text&&sms&&isSecond(room)!==isSecond(phone);
 const pick=override||(mixed?'':sms&&!text?phone:room);
 const label=override?isSecond(pick)?'Next · 2':'Next · 1':
   mixed?'Auto · 1+2':isSecond(pick)?'Auto · 2':'Auto · 1';
 const title='Choose the next dialogue model. '+(override?'Override':'Estimate')+' · '+label;
 button.dataset.act='route:next';
 if(button.textContent!==label)button.textContent=label;
 button.title=title;button.setAttribute('aria-label',title);
}

export function pick(primary,second,override){
 const row=(key,label,detail,image)=>choice('route:'+(key||'auto'),label,detail,image,key===override?icon('check',18):'','routeLink');
 panel('Next dialogue',
   '<p>The number above the keyboard estimates the model for your draft. Tap a reply’s source to check the model that answered.</p>'+
   row('','Automatic','Decide separately for each speaker using what they can see or hear.','spark')+
   row('primary','1 · Regular',primary.model,'chat')+
   row('alternate','2 · Second',second.model,'do')+
   '<small>A manual choice applies to the next dialogue request, including both replies on a mixed turn. Then automatic selection returns. A failed request never switches models on its own.</small>'+
   entry(second),btn('ai','Dialogue settings','settings','secondary grow'));
}
