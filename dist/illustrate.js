// Shared opt-in art editor for places and outfits. Opening this editor,
// changing clothes and visiting a location never start any network request.
import {$,esc,btn,area,sel,toggle,panel,readFields,pickFile,toast} from './ui.js';
import {native,portraitFromFile,receivePic,apiPortrait,imageReference,illustration,startDownload} from './provider.js';
import {hasKey,chooseKey,keyControls} from './credentials.js';
import {trialPrice,kreaModels} from './tryart.js';
import {defaultImage} from './router.js';
import {submitPortrait,showJobs} from './studio.js';
const button=(k,title,key='',style='secondary')=>btn('draw:'+k,title,key,style);
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6}).format(n);
const krea='krea/krea-2-medium';
const providers={...kreaModels,[defaultImage]:'Nano Banana 2 · OpenRouter'};
let editor=null;
export function drawingOptions(){
 return '<div class="pairs">'+button('open','Generate','spark')+button('upload','Import image','bag')+'</div>'+
  (native()?.listPictures?button('studio','Choose from studio','eye','light'):'');
}
export function setupDrawing({label,back,prompt,save,person}){
 editor={label,back,prompt,save,person,landscape:!person,key:native()?.hasArt?.()?'local':krea,price:null,waiting:false};
}
const referenceAvailable=e=>e.person&&(illustration(e.person)||e.person.portrait?.startsWith('data:image/'));
function show(e){
 if(!e)return;
 e.price=null;
 const local=e.key==='local',ready=local&&native()?.hasArt(),ratio=e.landscape?'landscape':'full body';
 const service={...(native()?.newPicture?{local:'Offline · MeinaPastel V2'}:{}),...providers};
 panel(e.landscape?'Illustrate this place':'Outfit illustration',
    '<h3>'+esc(e.label)+'</h3><fieldset class="illInputs">'+
    sel('artService','Image model',service,e.key)+
    area('drawingPrompt','Editable prompt',e.draft??e.prompt(local),'Describe this picture',4000)+
    '<div class="pairs">'+button('reset','Rebuild','refresh','light')+button('copy','Copy prompt','journal','light')+'</div>'+
    (local?(ready?sel('steps','Rendering steps',{10:'Quick · 10',18:'Standard · 18',28:'Fine · 28'},18)+
      '<small>One '+ratio+' image, drawn on this device. You can leave the app and review it later in the studio.</small>':
      '<small>MeinaPastel V2 by Meina · CreativeML Open RAIL-M. Download once over Wi-Fi. The model needs 2.13 GB.</small>'+button('license','Model information & license','','light')):
      (referenceAvailable(e)?toggle('sendReference','Include the original portrait',false,'Also sends the original image to OpenRouter. This may cost extra. Faces can vary.'):'')+
       keyControls('openrouter',true).replace('mk:forgetKey','draw:forget')+
       '<small>Only the prompt and an optional reference go to OpenRouter for one '+ratio+' picture. This may use paid credits.</small>')+
    '</fieldset><div id="drawingCost" class="hint" role="status">'+(local?'No API key needed.':e.key===defaultImage?'Check your OpenRouter plan for Nano Banana 2 rates.':'Check the base price before drawing.')+'</div>',
    button('order',local?ready?'Draw on this device':'Download · 2.13 GB':e.key===defaultImage?'Generate one using credits':'Check price','spark','primary'),'draw:back');
 e.root=$('.illInputs');e.order=$('[data-act="draw:order"]');e.status=$('#drawingCost');
 $('[data-field=artService]').onchange=event=>{
    const custom=$('[data-field=drawingPrompt]').value;
    e.draft=custom===e.prompt(local)?undefined:custom;
    e.key=event.target.value;show(e);
 };
 const ref=$('[data-field=sendReference]');
 if(ref&&e.key!==defaultImage)ref.onchange=()=>{e.price=null;e.order.textContent='Check price';e.status.textContent=ref.checked?'The reference may incur additional charges.':'Check the base price before drawing.';};
}
function preview(e,picture){
 if(!picture||editor!==e)return;
 e.result=picture;
 panel('Review image','<h3>'+esc(e.label)+'</h3><img class="fullart" alt="New image" src="'+esc(picture.source)+'">'+
    (e.person?'<div class="preview"><img class="face large" id="outfitCrop" alt="Chat portrait" src="'+esc(picture.avatar)+'"><small>Chat portrait</small></div>'+
      ['Zoom','Vertical position','Horizontal position'].map((label,i)=>'<label class="field">'+label+'<input type="range" data-crop="'+i+'" min="'+(i?0:1)+'" max="'+(i?100:4)+'" step="'+(i?1:.01)+'" value="'+picture.initial[i]+'"></label>').join(''):''),
    button('back','Cancel','','secondary')+button('apply','Use image','check','primary'),'draw:back');
 if(e.person)for(const slider of document.querySelectorAll('[data-crop]'))slider.oninput=()=>{
   picture.avatar=picture.crop(...[0,1,2].map(i=>+$('[data-crop="'+i+'"]').value));$('#outfitCrop').src=picture.avatar;
 };
}
function render(e,o,key){
 const f=e.landscape?'landscape':'full',local=e.key==='local';
 const provider=local?'local':'openrouter';
 if(native()?.newPicture){
   submitPortrait({label:e.label.slice(0,90),provider,prompt:o.drawingPrompt,model:local?'':e.key,steps:+o.steps||18,reference:o.reference,
      landscape:e.landscape,full:!e.landscape},key,async src=>preview(e,await receivePic(src)),e.back);
   return;
 }
 if(local)throw Error('Offline rendering requires the Android app.');
 e.status.textContent='One picture requested. Keep this page open until it finishes.';
 return apiPortrait({provider,key,model:e.key,prompt:o.drawingPrompt,reference:o.reference,framing:f}).then(photo=>{
   if(e.root.isConnected)preview(e,photo);
 });
}
async function order(e,session){
 if(!e.order?.isConnected||e.waiting)return;
 const o={};readFields(e.root,o);
 if(!o.drawingPrompt||o.drawingPrompt.length>4000||/(?:sk-or-|sk-proj-|AIzaSy|Bearer\s+)[\w-]{8,}/i.test(o.drawingPrompt))return toast('Check the prompt and remove any API keys.');
 e.waiting=e.order.disabled=e.root.disabled=true;
 let requested=false;
 try{
   if(e.key==='local'){
     if(native().hasArt())return await render(e,o,'');
     e.draft=o.drawingPrompt;
     panel('Downloading MeinaPastel','<p id="dlArt">Connecting to Hugging Face…</p><small>Keep Emberfall open. You can pause and resume later.</small>',button('pause','Pause'));
     const el=$('#dlArt');
     window.downloadProgress=n=>{if(el.isConnected)el.textContent=n===100?'Verifying file…':n+'% of 2.13 GB';};
     startDownload(true,(ok,msg)=>{if(el.isConnected)show(e);if(!ok)toast(msg);});return;
   }
   if(e.key!==defaultImage){
     e.status.textContent='Checking the published base price…';
     const price=await trialPrice(e.key);
     if(!e.order.isConnected)return;
     if(e.price!==price){
       e.price=price;
       e.status.textContent=money(price)+' USD base price for one image. '+(o.sendReference?'References may cost extra. ':'')+'No order placed yet.';
       e.order.textContent='Generate one · '+money(price)+(o.sendReference?' + reference':'');
       e.status.scrollIntoView({block:'nearest'});return;
     }
   }
   if(!o.key&&!hasKey('openrouter'))throw Error('Enter your OpenRouter key first.');
   if(o.sendReference&&referenceAvailable(e))o.reference=await imageReference(e.person);
   const cred=await chooseKey('openrouter',o);
   if(cred.saved&&session?.saved)session.key=cred.key;
   if(!e.order.isConnected)return;
   $('[data-field=key]').value='';
   requested=true;await render(e,o,cred.key);
 }catch(err){
   if(e.status?.isConnected){
     e.status.textContent=(err.name==='TypeError'||err.name==='TimeoutError'?'Unable to finish.':err.message)+(requested?' No automatic retry. Check provider activity before retrying.':'');
     e.status.scrollIntoView({block:'nearest'});
   }
 }finally{
   e.waiting=false;
   if(e.order?.isConnected){
     e.order.disabled=e.root.disabled=false;
     if(requested&&e.key!==defaultImage&&e.key!=='local'){e.price=null;e.order.textContent='Check price';}
   }
 }
}
export async function drawingAction(k,session,forget){
 const e=editor;if(!e)return;
 try{
   if(k==='back'){e.result=null;return e.back();}
   if(k==='license')return native().modelInfo(true);
   if(k==='pause')return native().pauseDownload();
   if(e.waiting)return;
   if(k==='open')return show(e);
   if(k==='reset'){$('[data-field=drawingPrompt]').value=e.prompt(e.key==='local');delete e.draft;return;}
   if(k==='forget'){await forget('openrouter');return show(e);}
   if(k==='copy'){
     const t=$('[data-field=drawingPrompt]');
     try{await navigator.clipboard.writeText(t.value);toast('Prompt copied.');}
     catch{t.focus();t.select();toast('Select Copy to use this prompt elsewhere.');}return;
   }
   if(k==='upload')return pickFile('image/*',async file=>{try{preview(e,await portraitFromFile(file));}catch{toast('Use an image under 15 MB.');}});
   if(k==='studio')return showJobs(async src=>preview(e,await receivePic(src)),e.back);
   if(k==='apply'&&e.result){const image=e.result;e.result=null;return await e.save(image);}
   if(k==='order')return order(e,session);
 }catch(err){toast(err.message);}
}
