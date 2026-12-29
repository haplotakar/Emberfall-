// Shared opt-in art editor. Visiting places, changing clothes and opening
// the editor never contact a provider or spend credits.
import {$,esc,btn,area,sel,panel,readFields,pickFile,toast,close} from './ui.js';
import {native,portraitFromFile,receivePic,apiPortrait,imageReference,referenceSource} from './provider.js';
import {hasKey,chooseKey,keyControls} from './credentials.js';
import {imageRates} from './router.js';
import {krea,drawingModels,drawingQuote,modelTip} from './drawing-models.js';
import {frames,outfitPrompt,summerOutfit} from './wardrobe-art.js';
import {preferredArt} from './art-direction.js';
import {exampleCard} from './portrait-card.js';
import {submitPortrait,showJobs} from './studio.js';
const button=(k,title,key='',style='secondary')=>btn('draw:'+k,title,key,style);
const field=k=>$('[data-field="'+k+'"]');
const prefsKey=landscape=>'emberfall.art.'+(landscape?'places':'wardrobe');
let editor=null;
export function drawingOptions(){
 return '<div class="pairs">'+button('open','Generate','spark')+button('upload','Import image','bag')+'</div>'+
  (native()?.listPictures?button('studio','Choose from studio','eye','light'):'');
}
export function setupDrawing({label,back,prompt,save,person,trial=false}){
 const landscape=!person;
 let pref;
 try{pref=JSON.parse(localStorage.getItem(prefsKey(landscape)));}catch{}
 const key=Object.hasOwn(drawingModels,pref?.key)?pref.key:krea;
 const ratio=landscape?'16:9':Object.hasOwn(frames,pref?.ratio)?pref.ratio:'9:16';
 editor={label,back,prompt,save,person,trial,landscape,key,ratio,reference:'off',price:null,waiting:false};
}
export function outfitTrial(back=close){
 const person={...exampleCard,portrait:'ribbon'};
 setupDrawing({label:'Liora · '+summerOutfit.name,person,back,trial:true,
   prompt:options=>outfitPrompt({preset:'fantasy'},person,summerOutfit,{...options,style:preferredArt()})});
 show(editor);
}
function refs(c){
 if(!c)return '';
 const face=referenceSource(c,true),full=referenceSource(c);
 if(!(face||full))return '';
 const options={off:'Description only'};
 if(face)options.face='Chat portrait';
 if(full&&full!==face)options.full='Original artwork';
 return '<div class="drawRef">'+sel('artReference','Reference image',options,'off')+
  '<img id="drawGuide" alt="Selected reference" hidden></div><small id="refNote"></small>';
}
const suggested=e=>e.prompt({ratio:e.ratio,reference:e.reference!=='off'});
const instructions='Check the live price first. Generating one image uses OpenRouter credits.';
function resetPrice(e,note=instructions){
 e.price=null;
 e.order.textContent='Check price';e.status.textContent=note;
}
function setImageOptions(e){
 const ref=field('artReference'),img=$('#drawGuide');
 $('#modelTip').textContent=modelTip(e.key);
 if(!ref)return;
 ref.value=e.reference;
 const attached=e.reference!=='off';
 img.hidden=!attached;
 if(attached)img.src=referenceSource(e.person,e.reference==='face');else img.removeAttribute('src');
 $('#refNote').textContent=attached?'Sends this image with the prompt. Faces can vary and references may cost extra.':'Only the prompt will be sent. Choose the chat portrait to help keep the same face.';
}
function show(e){
 e.price=null;e.reference='off';
 panel(e.trial?'Try an outfit':e.landscape?'Illustrate this place':'Outfit illustration',
    (e.trial?'<div class="preview"><img class="face large" alt="" src="./art/ribbon.webp"><div><h3>'+esc(e.label)+'</h3><small>Test card · Your worlds stay unchanged.</small></div></div>':'<h3>'+esc(e.label)+'</h3>')+
    '<fieldset class="illInputs">'+
    '<div>'+sel('artService','OpenRouter model',drawingModels,e.key)+'<small id="modelTip"></small></div>'+
    (e.landscape?'':'<div>'+sel('artRatio','Standing pose · head to toes',frames,e.ratio)+'</div>')+
    (e.person?'<div>'+refs(e.person)+'</div>':'')+
    area('drawingPrompt','Editable prompt',e.draft??suggested(e),'Describe this picture',4000)+
    '<div class="pairs">'+button('reset','Rebuild','refresh','light')+button('copy','Copy prompt','journal','light')+'</div>'+
    keyControls('openrouter',true).replace('mk:forgetKey','draw:forget')+
    '</fieldset><div id="drawingCost" class="hint" role="status">'+instructions+'</div>',
    button('order','Check price','spark','primary'),'draw:back');
 e.root=$('.illInputs');e.order=$('[data-act="draw:order"]');e.status=$('#drawingCost');
 const prompt=field('drawingPrompt');
 setImageOptions(e);
 for(const input of [field('artService'),field('artRatio'),field('artReference')].filter(Boolean)){
   input.onchange=()=>{
     const previous=suggested(e),edited=prompt.value!==previous;
     e.key=field('artService').value;
     e.ratio=field('artRatio')?.value||'16:9';
     e.reference=input===field('artService')?'off':field('artReference')?.value||'off';
     setImageOptions(e);
     const next=suggested(e);
     if(!edited)prompt.value=next;
     resetPrice(e,edited&&next!==previous?'Kept your edits. Use Rebuild to match the new settings.':instructions);
     try{localStorage.setItem(prefsKey(e.landscape),JSON.stringify({key:e.key,ratio:e.ratio}));}catch{}
   };
 }
 prompt.oninput=()=>resetPrice(e);
}
function preview(e,picture,id){
 if(!picture||editor!==e)return;
 e.result=picture;e.pictureId=id;
 panel('Review image','<h3>'+esc(e.label)+'</h3><img class="fullart drawResult" alt="New image" src="'+esc(picture.source)+'">'+
    (e.person&&!e.trial?'<div class="preview"><img class="face large" id="outfitCrop" alt="Chat portrait" src="'+esc(picture.avatar)+'"><small>Chat portrait</small></div>'+
      ['Zoom','Vertical position','Horizontal position'].map((label,i)=>'<label class="field">'+label+'<input type="range" data-crop="'+i+'" min="'+(i?0:1)+'" max="'+(i?100:4)+'" step="'+(i?1:.01)+'" value="'+picture.initial[i]+'"></label>').join(''):''),
    e.trial?button('open','Try another','','secondary')+button('download','Save image','bag','primary'):
      button('back','Cancel','','secondary')+button('apply','Use image','check','primary'),'draw:back');
 if(e.person&&!e.trial)for(const slider of document.querySelectorAll('[data-crop]'))slider.oninput=()=>{
   picture.avatar=picture.crop(...[0,1,2].map(i=>+$('[data-crop="'+i+'"]').value));$('#outfitCrop').src=picture.avatar;
 };
}

async function render(e,o,key){
 const options={provider:'openrouter',model:e.key,prompt:o.drawingPrompt,reference:o.reference,
   wardrobe:!e.landscape,aspectRatio:e.ratio};
 if(native()?.newPicture){
   submitPortrait({...options,label:e.label.slice(0,90),landscape:e.landscape,full:!e.landscape},
      key,async (src,id)=>preview(e,await receivePic(src),id),e.back);
   return;
 }
 e.status.textContent='One picture requested. Keep this page open until it finishes.';
 const photo=await apiPortrait({...options,key,framing:e.landscape?'landscape':'full'});
 if(e.root.isConnected)preview(e,photo);
}
async function order(e,session){
 if(!e.order?.isConnected||e.waiting)return;
 const o={};readFields(e.root,o);
 if(!o.drawingPrompt||o.drawingPrompt.length>4000||/(?:sk-or-|sk-proj-|AIzaSy|Bearer\s+)[\w-]{8,}/i.test(o.drawingPrompt))return toast('Check the prompt and remove any API keys.');
 e.waiting=e.order.disabled=e.root.disabled=true;
 let requested=false;
 try{
   const ref=e.reference!=='off';
   e.status.textContent='Checking the published rate…';
   const price=drawingQuote(await imageRates(e.key),e.key,e.ratio,ref);
   if(!e.order.isConnected)return;
   if(e.price!==price.signature){
     const changed=e.price!==null;
     e.price=price.signature;
     e.status.textContent=(changed?'Price changed. ':'')+drawingModels[e.key]+' · '+e.ratio+'. '+price.note+' No order placed yet.';
     e.order.textContent=price.label;
     e.status.scrollIntoView({block:'nearest'});return;
   }
   if(!o.key&&!hasKey('openrouter'))throw Error('Enter your OpenRouter key first.');
   if(ref)o.reference=await imageReference(e.person,e.reference==='face');
   if(!e.order.isConnected)return;
   const cred=await chooseKey('openrouter',o);
   if(cred.saved&&session?.saved)session.key=cred.key;
   if(!e.order.isConnected)return;
   field('key').value='';
   if(e.trial)e.draft=o.drawingPrompt===suggested(e)?undefined:o.drawingPrompt;
   e.order.textContent='Drawing…';
   requested=true;await render(e,o,cred.key);
 }catch(err){
   if(e.status?.isConnected){
     const detail=err.name==='TypeError'||err.name==='TimeoutError'?'Unable to connect to OpenRouter.':err.message;
     resetPrice(e,detail+(requested?' No automatic retry. Check provider activity before retrying.':''));
     e.status.scrollIntoView({block:'nearest'});
   }
 }finally{
   e.waiting=false;
   if(e.order?.isConnected)e.order.disabled=e.root.disabled=false;
 }
}
export async function drawingAction(k,session,forget){
 const e=editor;if(!e)return;
 try{
   if(k==='back'){e.result=null;return e.back();}
   if(e.waiting)return;
   if(k==='open'){e.result=null;return show(e);}
   if(k==='reset'){field('drawingPrompt').value=suggested(e);delete e.draft;resetPrice(e);return;}
   if(k==='forget'){
     const prompt=field('drawingPrompt').value;
     e.draft=prompt===suggested(e)?undefined:prompt;
     await forget('openrouter');if(e.root.isConnected)show(e);return;
   }
   if(k==='copy'){
     const t=field('drawingPrompt');
     try{await navigator.clipboard.writeText(t.value);toast('Prompt copied.');}
     catch{t.focus();t.select();toast('Select Copy to use this prompt elsewhere.');}return;
   }
   if(k==='download'&&e.trial&&e.result){
     if(e.pictureId&&native()?.exportPicture)return native().exportPicture(e.pictureId);
     const a=document.createElement('a');a.href=e.result.source;a.download='Liora-'+e.key.split('/')[1]+'.webp';a.click();return;
   }
   if(k==='upload')return pickFile('image/*',async file=>{try{preview(e,await portraitFromFile(file));}catch{toast('Use an image under 15 MB.');}});
   if(k==='studio')return showJobs(async src=>preview(e,await receivePic(src)),e.back);
   if(k==='apply'&&e.result&&e.save){const image=e.result;e.result=null;return await e.save(image);}
   if(k==='order')return order(e,session);
 }catch(err){toast(err.message);}
}
