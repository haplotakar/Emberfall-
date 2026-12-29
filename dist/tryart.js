// A single-character illustration independent of the world creator and story saves.
import {$,btn,panel,area,sel,esc,readFields,toast} from './ui.js';
import {keyControls,chooseKey,hasKey} from './credentials.js';
import {apiPortrait,native} from './provider.js';
import {imageCatalog} from './router.js';
import {submitPortrait} from './studio.js';

export const traveler='Draw a single adult half-elf woman, age 28, on a sunlit woodland trail. Full body from head to boots in a vertical 2:3 illustration. Give her long blonde hair in a high ponytail tied with a bright red ribbon, delicately pointed ears, and vivid sapphire-blue eyes. She has a full bust and wears a fitted black lace-up bodice with red piping over a white blouse, a black and red pleated skirt ending at mid-thigh, sheer black thigh-high stockings, and sturdy brown leather traveling boots. A confident smile, one hand on a small travel satchel. Shōjo anime style, clean precise outlines, modern cel shading, expressive eyes and soft golden rim light. Leave space above her hair and below both boots. No text or frame.';
export const kreaModels=Object.freeze({'krea/krea-2-medium':'Krea 2 Medium','krea/krea-2-medium-turbo':'Krea 2 Medium Turbo'});
// A text-only trial has no style reference, edits, moodboards or custom settings.
// A missing, ambiguous or changed price always stops before the paid request.
export async function trialPrice(id){
 if(!Object.hasOwn(kreaModels,id))throw Error('Select a Krea model.');
 const response=await fetch(imageCatalog+'/'+id+'/endpoints',{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
 if(!response.ok)throw Error('Could not check the price. No image was requested.');
 const body=await response.json();
 const rates=body?.endpoints?.[0]?.pricing;
 if(body?.id!==id||body.endpoints?.length!==1||!Array.isArray(rates))throw Error('Could not verify the price. No image was requested.');
 const base=rates.filter(r=>!r.variant);
 if(base.length!==1||base[0].billable!=='output_image'||base[0].unit!=='image'||!Number.isFinite(base[0].cost_usd)||base[0].cost_usd<0)throw Error('No single price found. No image was requested.');
 return base[0].cost_usd;
}
const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:6}).format(n);
let pending=false,receipt=null,view=null;
function showResult(){
 if(!receipt)return;
 const {image,model}=receipt;
 panel(kreaModels[model],'<img class="fullart" alt="Generated illustration" src="'+esc(image)+'">'+
    '<small>Save this illustration before leaving the page. You can import it in any character’s portrait picker.</small>',
    btn('trial:open','Back','','secondary')+btn('trial:download','Save image','bag','primary'),'trial:open');
}
export function trialPanel(){
 panel('Try a portrait','<div class="tryart"><div class="eyebrow">Example prompt</div><h3>Ribbon traveler</h3>'+
    '<small>One full-body illustration. Edit the description or try it as written. This won’t add a character.</small></div>'+
    sel('artist','OpenRouter image model',kreaModels,Object.keys(kreaModels)[0])+
    area('artBrief','Description',traveler,'Describe one clothed adult character.',1700)+
    keyControls('openrouter').replace('data-act="forgetKey:openrouter"','data-act="trial:forget"')+
    '<small id="trialNotes">Only your description is sent for the illustration. No world, memories or reference picture. '+(native()?'You can leave while it draws.':'Keep this page open while it draws.')+'</small>'+
    (receipt?btn('trial:view','View last image','eye','secondary'):'')+
    '<div id="trialRate" class="hint" role="status">Check the current price before generating.</div>',
    btn('trial:go','Check price','coins','primary'),'settings');
 const el=$('[data-field=artist]'),go=$('[data-act="trial:go"]');
 view={el,go,price:null,note:$('#trialRate')};
 if(pending){go.disabled=true;view.note.textContent='One illustration is in progress…';}
 el.onchange=()=>{
   if(view?.el!==el||pending)return;
   view.price=null;view.note.textContent='Check the current price before generating.';go.textContent='Check price';
 };
}
function showError(v,message){
 if(v.note.isConnected){
   v.note.textContent=message;v.note.scrollIntoView({block:'nearest'});v.go.disabled=false;
 }else toast(message);
}
export async function trialAction(k,session,forgetKey){
 if(k==='open')return trialPanel();
 if(k==='view')return showResult();
 if(k==='download'&&receipt){
   const a=document.createElement('a');a.href=receipt.image;a.download='Emberfall-'+receipt.model.split('/')[1]+'.webp';a.click();return;
 }
 if(k==='forget'&&!pending){await forgetKey('openrouter');return trialPanel();}
 const v=view;
 if(k!=='go'||pending||!v?.go.isConnected||v.go.disabled)return;
 const model=v.el.value;
 v.go.disabled=true;v.el.disabled=true;
 const fields={};readFields($('#panel'),fields);
 let requested=false;
 try{
    const priceOnly=v.price===null;
    if(!priceOnly){
      if(!fields.artBrief)throw Error('Enter a description.');
      if(!fields.key&&!hasKey('openrouter'))throw Error('Enter your OpenRouter key first.');
    }
    v.note.textContent='Checking OpenRouter’s published price…';
    const rate=await trialPrice(model);
    if(!v.go.isConnected||v.el.value!==model)return;
    if(priceOnly||rate!==v.price){
      v.note.textContent=(priceOnly?'':'Price changed. Review before continuing. ')+usd(rate)+' USD for one 2:3 picture. No image requested yet.';
      v.price=rate;v.go.textContent='Generate one · '+usd(rate);
      v.note.scrollIntoView({block:'nearest'});return;
    }
    const cred=await chooseKey('openrouter',fields);
    if(!v.go.isConnected||v.el.value!==model)return;
    if(cred.saved&&session?.saved)session.key=cred.key;
    $('[data-field=key]').value='';
    const prompt=fields.artBrief;
    if(native()?.newPicture){
       submitPortrait({provider:'openrouter',label:kreaModels[model],model,prompt,full:true},cred.key,null,trialPanel);
       return;
    }
    requested=true;pending=true;v.go.textContent='Drawing…';
    v.note.textContent='One illustration requested. Keep this page open.';
    const photo=await apiPortrait({provider:'openrouter',key:cred.key,model,prompt,framing:'full'});
    receipt={image:photo.source,model};
    if(view?.go.isConnected)showResult();
    else toast('Illustration ready. Open Try a portrait in Settings.');
 }catch(error){
    const msg=error?.name==='TimeoutError'||error?.name==='TypeError'?(requested?'The request was interrupted. Check OpenRouter activity before trying again.':'Could not check the price. No image requested.'):error.message;
    showError(v,msg);
 }finally{
    if(requested){
      pending=false;
      if(view?.go.isConnected){
        view.go.disabled=false;view.go.textContent='Check price';view.price=null;
        if(view!==v)view.note.textContent='The previous request ended. Check OpenRouter activity before trying again.';
      }
    }
    v.go.disabled=false;v.el.disabled=false;
 }
}
