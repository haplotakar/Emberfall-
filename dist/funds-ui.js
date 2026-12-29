import {$,btn,icon,esc,field,sel,panel,arr} from './ui.js';
import {financeQuestions,parseAmount,estimateFunds,startingMoney} from './finance.js';
import {formatMoney,localAmount,moneyInfo} from './regions.js';

export function fundsDraft(cfg,c,player,current){
 const w=c.wallet||{},base=current??startingMoney(cfg,c,player);
 const draft={mode:current!=null?'exact':w.mode||'estimate',roll:w.roll||0,value:String(localAmount(cfg,base)),edited:w.mode==='exact'||current!=null};
 for(const [k,,choices] of financeQuestions){
   const from=w[k]||'';
   draft[k]=from&&!choices.includes(from)?'custom':from;
   draft[k+'Text']=draft[k]==='custom'?from:'';
 }
 return draft;
}
function answers(draft){
 const result={mode:'estimate',roll:draft.roll};
 for(const [k] of financeQuestions){
   const value=draft[k]==='custom'?draft[k+'Text'].trim():draft[k];
   if(value)result[k]=value;
 }
 return result;
}
export function readFunds(cfg,draft){
 if(draft.mode==='exact')return {mode:'exact',units:parseAmount(cfg,draft.value)};
 const options=answers(draft);
 for(const [k,label] of financeQuestions){
   if(draft[k]==='custom'&&!options[k])throw Error(label+' Add a custom answer or use the existing details.');
 }
 return options;
}
export function fundsLabel(cfg,c,player,current){
 if(current!=null)return formatMoney(cfg,current)+' · Edit balance';
 return formatMoney(cfg,startingMoney(cfg,c,player))+' · '+(c.wallet?.mode==='exact'?'Exact amount':'Based on answers');
}
export function fundsPanel(cfg,c,player,current,draft){
 const live=current!=null,who=c.name||(player?'You':'New character');
 const code=moneyInfo(cfg).code;
 const tabs=live?'':'<div class="fundMode" role="group" aria-label="Starting money method">'+
   ['estimate','exact'].map((key,i)=>'<button type="button" data-funds="'+key+'">'+(i?'Exact amount':'From answers')+'</button>').join('')+'</div>';
 const fields=financeQuestions.map(([k,label,choices])=>
   sel('fund_'+k,label,{'':'Use existing answers',...arr(choices),custom:'Custom answer'},draft[k])+
   field('fund_'+k+'Text','Your answer',draft[k+'Text'],'maxlength="120" autocomplete="off"')).join('');
 const adjust=live?'<small>Changes apply only to this character in this scene after you save. Their original starting money stays the same.</small>':'';
 const chip=(units,name)=>'<button type="button" data-cash="'+units+'">'+esc(name)+'</button>';
 panel(live?'Edit balance':'Starting money',
  '<div class="fundPanel">'+tabs+
  '<div class="fundTotal"><div class="fundOwner">'+icon('coins',19)+esc(who)+'</div>'+
  '<strong id="cashPreview" aria-live="polite"></strong><small id="cashBasis"></small></div>'+
  '<div id="fundEstimate"><div id="cashReasons"></div>'+
  '<button type="button" id="cashReroll" class="light">'+icon('dice',18)+' Another estimate</button>'+
  '<h3>Fine-tune the estimate</h3>'+fields+
  '<small>Work, home and background inform the estimate. These optional answers take priority. The numbers follow game prices.</small></div>'+
  '<div id="fundExact">'+field('cashAmount',(live?'New balance':'Starting amount')+' · '+code,draft.value,'inputmode="numeric" maxlength="20" autocomplete="off" aria-describedby="cashIssue"')+
  '<div class="pills">'+chip(0,'Zero')+chip(3,'1 hour’s pay')+chip(24,'1 day’s pay')+chip(120,'5 days’ pay')+'</div>'+
  '<small>Enter a whole amount of in-game money. Zero is allowed.</small>'+adjust+'</div>'+
  '<small id="cashIssue" role="alert" hidden></small></div>',
  btn('mk:applyFunds',live?'Use this balance':'Use this amount','check','primary'),'mk:fundsBack',true);
 const input=name=>$('[data-field="'+name+'"]'),amount=input('cashAmount');
 const changed=()=>amount.dispatchEvent(new Event('change',{bubbles:true}));
 function preview(){
   const exact=draft.mode==='exact',quote=estimateFunds(cfg,c,player,answers(draft));
   for(const b of document.querySelectorAll('[data-funds]')){
     const on=draft.mode===b.dataset.funds;
     b.setAttribute('aria-pressed',String(on));b.classList.toggle('selected',on);
   }
   $('#fundExact').hidden=!exact;$('#fundEstimate').hidden=exact;
   for(const [k] of financeQuestions)input('fund_'+k+'Text').closest('label').hidden=draft[k]!=='custom';
   let message='',units=quote.units;
   try{
     const result=readFunds(cfg,draft);
     if(exact)units=result.units;
   }catch(e){message=e.message;}
   $('#cashIssue').textContent=message;$('#cashIssue').hidden=!message;
   amount.setAttribute('aria-invalid',String(!!message&&exact));
   $('[data-act="mk:applyFunds"]').disabled=!!message;
   $('#cashPreview').textContent=message&&exact?'—':formatMoney(cfg,units);
   $('#cashBasis').textContent=live?'Current balance · '+formatMoney(cfg,current):
     'An hour of work pays '+formatMoney(cfg,3)+' · Bread costs '+formatMoney(cfg,1);
   $('#cashReasons').innerHTML=quote.parts.map(p=>'<div><span>'+esc(p.label)+'</span><b>'+esc((p.value<0?'−':'+')+formatMoney(cfg,Math.abs(p.value)))+'</b></div>').join('')+
     (quote.parts.reduce((t,p)=>t+p.value,0)<0?'<small>The starting balance stops at zero.</small>':'');
   $('#cashReroll').disabled=quote.units===0&&!draft.roll;
   if(!draft.edited&&!exact)draft.value=amount.value=String(localAmount(cfg,quote.units));
 }
 for(const b of document.querySelectorAll('[data-funds]'))b.onclick=()=>{draft.mode=b.dataset.funds;preview();changed();};
 $('#cashReroll').onclick=()=>{draft.roll=(draft.roll+1)%7;preview();changed();};
 for(const b of document.querySelectorAll('[data-cash]'))b.onclick=()=>{
   draft.edited=true;draft.value=amount.value=String(localAmount(cfg,+b.dataset.cash));preview();changed();
 };
 amount.oninput=()=>{draft.edited=true;draft.value=amount.value;preview();};
 for(const [k] of financeQuestions){
   const select=input('fund_'+k),other=input('fund_'+k+'Text');
   select.onchange=()=>{draft[k]=select.value;preview();if(select.value==='custom')other.focus();};
   other.oninput=()=>{draft[k+'Text']=other.value;preview();};
 }
 preview();
}
