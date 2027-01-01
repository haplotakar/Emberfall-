import {$,esc,btn,field,panel,panelAlert} from './ui.js';
import {portrait} from './screen.js';
import {sexOf} from './names.js';
import {appearanceQuestions,completeLook} from './appearance.js';
import {designOptions,bodyLabels,clothesLabels} from './design-options.js';

let form;
const hint=text=>'<small>'+esc(text)+'</small>';
const back='mk:fitClose';
const tab=(key,text,ic)=>btn('mk:fitTab:'+key,text,ic,'secondary','aria-pressed="'+(form.page===key)+'"');
const custom='other';
export function openFit(cfg,card,done,cancel){
 const options=designOptions(cfg,card);
 for(const q of appearanceQuestions(cfg,card))if(q.key in bodyLabels||q.key in clothesLabels)options[q.key]=q.options;
 form={cfg,card,options,answers:{...card.look},page:'shape',done,cancel};
 $('#panel').addEventListener('leavesheet',()=>{form=null;},{once:true});
 show();
}
function control(k,label){
 const {options,answers}=form,values=options[k],value=answers[k]||'';
 if(!values)return '';
 const other=value&&!values.includes(value);
 return '<div class="fitField"><label class="field">'+esc(label)+
    '<select data-field="fit_'+k+'"><option value="">Unspecified</option>'+
    values.map((s,i)=>'<option value="'+i+'"'+(s===value?' selected':'')+'>'+esc(s)+'</option>').join('')+
    '<option value="other"'+(other?' selected':'')+'>Write my own…</option></select></label>'+
    '<div class="fitCustom"'+(other?'':' hidden')+'>'+field('own_'+k,'Custom '+label.toLowerCase(),other?value:'','maxlength="900"')+'</div></div>';
}
function show(){
 const {card:c,page,options}=form,body=page==='shape',female=sexOf(c)==='Female';
 const fields=body?{...bodyLabels,grooming:female?'Makeup & finish':'Facial hair'}:clothesLabels;
 const title=sexOf(c)+' · '+(c.name||'Character');
 form.keys=Object.keys(fields).filter(k=>options[k]);
 panel('Build & clothes','<div class="fitEditor"><div class="fitCard">'+portrait(c)+
    '<span><b>'+esc(title)+'</b>'+hint(body?'Choose any details you want to set.':'This is the everyday outfit. Save other looks in Wardrobe.')+'</span></div>'+
    '<div class="pairs fitTabs">'+tab('shape','Proportions','user')+tab('clothes','Clothes','bag')+'</div>'+
    '<div class="fitIntro">'+hint('Every list has a custom option.')+
    btn('mk:fitFill','Fill blanks','spark','light')+'</div>'+
    '<div class="fitFields">'+form.keys.map(k=>control(k,fields[k])).join('')+'</div>'+
    hint('Your written description stays on the card. Fill blanks only affects this tab.')+'</div>',
    btn(back,'Cancel','','secondary')+btn('mk:fitSave','Use details','check','primary'),back);
 for(const k of form.keys){
    const el=$('[data-field="fit_'+k+'"]');
    const input=$('[data-field="own_'+k+'"]');
    el.onchange=()=>{
       input.closest('.fitCustom').hidden=el.value!==custom;
       if(el.value===custom){input.focus();input.scrollIntoView({block:'center'});}
    };
 }
}
function capture(){
 const {keys,answers,options}=form;
 for(const k of keys){
    const selection=$('[data-field="fit_'+k+'"]').value;
    const input=$('[data-field="own_'+k+'"]');
    const value=selection===custom?input.value.trim():selection===''?'':options[k][Number(selection)];
    if(selection===custom&&!value){input.focus();throw Error('Enter your custom detail or choose Unspecified.');}
    if(value&&(/sk-or-|sk-proj-|[<>]/i.test(value)||value.length>900))throw Error('Use a description without keys or markup.');
    if(value)answers[k]=value;else delete answers[k];
 }
}
export function fitAction(action,key){
 const f=form;
 if(!f)return;
 try{
   if(action==='fitClose'){form=null;return f.cancel();}
   capture();
   if(action==='fitSave'){
      f.done(f.answers);
      form=null;
      return;
   }
   if(action==='fitTab')f.page=key;
   if(action==='fitFill'){
      const next=completeLook(f.cfg,f.card,f.answers);
      for(const k of f.keys)if(!f.answers[k]&&next[k])f.answers[k]=next[k];
   }
   show();
 }catch(e){panelAlert(e.message);}
}
