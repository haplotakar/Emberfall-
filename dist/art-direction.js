// Local display preferences only. Never write a generated prompt, model key,
// character or story into the reusable art direction.
import {$,esc,sel,icon,panel} from './ui.js';
import {portraitStyles,softParts,defaultStyle,directionText} from './portrait-card.js';

const storageKey='emberfall.art-direction.v1';
export const artChoices={...portraitStyles,custom:'Custom'};
const labels=['Overall style & pose','Eyes & expression','Linework & shading','Light & background','Extra direction'];
const tips={
 soft:'Modern soft cel shading, finely detailed shōjo eyes with two white catchlights, gentle skin shadows and crisp fabric folds.',
 sunlit:'Luminous shōjo eyes, a natural pose, warm light and a softly painted backdrop.',
 classic:'Crisp outlines, modern cel shading and pastel rim light.',
 custom:'Describe the art here. The character’s features and outfit come from their card.'
};
const fallback=()=>({mode:defaultStyle,parts:[...softParts]});
export function preferredArt(){
 try{
  const value=JSON.parse(localStorage.getItem(storageKey));
  if(Object.hasOwn(artChoices,value?.mode)&&Array.isArray(value.parts)&&value.parts.length===5&&
     value.parts.every(x=>typeof x==='string'&&x.length<=600)&&directionText(value))return value;
 }catch{}
 return fallback();
}
export function styleProblem(pref){
 const text=directionText(pref);
 if(!text)return 'Add a custom style or choose a preset.';
 if(text.length>1800)return 'Keep the art direction under 1,800 characters.';
 if(/(?:sk-or-|sk-proj-|AIzaSy|Bearer\s+)[\w-]{8,}/i.test(text))return 'Remove the key from your art direction.';
 return '';
}
export function styleControls(id,pref){
 return '<div class="styleControl">'+sel(id,'Art style',artChoices,pref.mode)+
 '<small id="styleHelp">'+esc(tips[pref.mode])+'</small>'+
 '<div id="styleParts"'+(pref.mode==='custom'?'':' hidden')+'>'+
 labels.map((name,i)=>'<label class="field">'+name+
 '<textarea autocomplete="off" data-art="'+i+'" maxlength="600" rows="'+(i===0?'3':'4')+'" placeholder="'+
 (i===0?'Describe your preferred art style…':i===4?'Optional details or finishing touches':'Optional')+'">'+esc(pref.parts[i])+'</textarea></label>').join('')+
 '<div class="linepair"><button type="button" class="secondary" id="blankStyle">Start blank</button><button type="button" class="secondary" id="softBase">Use soft cel</button></div>'+
 '<button type="button" class="light" id="undoStyle" hidden>Undo changes</button></div>'+
 '<details id="styleReview"><summary>Preview art direction'+icon('down',16)+'</summary><p id="styleWords"></p></details>'+
 '<button type="button" id="saveStyle" class="secondary">Save as default</button>'+
 '<small id="styleResult" role="status"></small></div>';
}
export function bindStyle(id,onChange=()=>{}){
 const mode=$('[data-field="'+id+'"]'),root=mode.closest('.styleControl');
 const boxes=[...root.querySelectorAll('[data-art]')],undo=$('#undoStyle'),save=$('#saveStyle'),msg=$('#styleResult');
 let previous;
 function read(){return {mode:mode.value,parts:boxes.map(el=>el.value.trim())};}
 function update(emit=true){
   const pref=read(),problem=styleProblem(pref);
   $('#styleParts').hidden=pref.mode!=='custom';
   $('#styleHelp').textContent=tips[pref.mode];
   $('#styleWords').textContent=problem||directionText(pref);
   msg.textContent=problem;save.disabled=!!problem;
   if(emit)onChange(pref);
 }
 function fill(values){
   boxes.forEach((el,i)=>{el.value=values[i];});update();
 }
 function replace(values){previous=read().parts;undo.hidden=false;fill(values);}
 $('#blankStyle').onclick=()=>{replace(softParts.map(()=>''));boxes[0].focus();};
 $('#softBase').onclick=()=>replace(softParts);
 undo.onclick=()=>{if(previous)fill(previous);previous=null;undo.hidden=true;};
 mode.onchange=()=>update();
 for(const el of boxes)el.oninput=()=>update();
 save.onclick=()=>{
   const pref=read(),problem=styleProblem(pref);
   if(problem){msg.textContent=problem;return;}
   if(pref.mode!=='custom')pref.parts=preferredArt().parts;
   try{
     localStorage.setItem(storageKey,JSON.stringify(pref));
     msg.textContent=artChoices[pref.mode]+' is now the default on this device. Your existing pictures are unchanged.';
   }catch{msg.textContent='Could not save the style. Check this device’s storage.';}
 };
 update(false);
 return read;
}
export function stylePanel(){
 panel('Art style','<div class="hint">Set the default for new portraits. Choose Custom to edit the eyes, linework, shading and light.</div>'+
    styleControls('artStyle',preferredArt())+'<small>Style preferences are local to this app. Saving a style uses no image credits.</small>','','settings');
 bindStyle('artStyle');
}
