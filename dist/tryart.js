// A single-character illustration independent of the world creator and story saves.
import {$,btn,panel,area,sel,esc,readFields,toast,field,icon} from './ui.js';
import {keyControls,chooseKey,hasKey} from './credentials.js';
import {apiPortrait,native,portraitFields,portraitPrompt} from './provider.js';
import {preferredArt,styleControls,bindStyle,styleProblem} from './art-direction.js';
import {exampleCard} from './portrait-card.js';
import {setGender,sexOf,genders} from './names.js';
import {imageCatalog} from './router.js';
import {submitPortrait} from './studio.js';

export const traveler=portraitPrompt({preset:'fantasy'},exampleCard,true);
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
export function trialPanel(cfg=null){
 let style=preferredArt();
 const cards=[{person:exampleCard,preset:'fantasy',label:'Liora · Test card'}];
 if(cfg?.player){
   cards.push({person:cfg.player,preset:cfg.preset,label:cfg.player.name+' · You'});
   for(const c of Object.values(cfg.cast||{}))cards.push({person:c,preset:cfg.preset,label:c.name+' · '+(c.role||'Cast')});
 }
 const options=Object.fromEntries(cards.map((c,i)=>[String(i),c.label]));
 panel('Try a portrait','<div id="cardBanner" class="tryart"><div class="eyebrow">Character test</div><h3>Liora · Half-elf</h3>'+
    '<small>Try the test card or edit a copy. Your cast stays the same.</small></div>'+
    '<fieldset id="trialFields">'+(cards.length>1?sel('artCard','Character card',options,0):'')+
    '<div class="trialSummary"></div>'+
    '<details class="trialEdits"><summary>Edit character details'+icon('down')+'</summary><div id="trialCard"></div></details>'+
    styleControls('artStyle',style)+
    '<details><summary>Review the prompt'+icon('down')+'</summary>'+
    area('artBrief','Exact prompt sent to OpenRouter',traveler,'',4000)+'</details>'+
    sel('artist','OpenRouter image model',kreaModels,Object.keys(kreaModels)[0])+
    keyControls('openrouter').replace('data-act="forgetKey:openrouter"','data-act="trial:forget"')+
    '</fieldset><small id="trialNotes">Only the prompt above goes to the artist. No conversation, memories or reference picture. '+(native()?'You can leave while it draws.':'Keep this page open while it draws.')+'</small>'+
    (receipt?btn('trial:view','View last image','eye','secondary'):'')+
    '<div id="trialRate" class="hint" role="status">Check the current price before generating.</div>',
    btn('trial:go','Check price','coins','primary'),'settings');
 const el=$('[data-field=artist]'),go=$('[data-act="trial:go"]'),fields=$('#trialFields');
 const v=view={el,go,price:null,note:$('#trialRate'),fields,invalid:''};
 const box=$('#trialCard'),src=$('[data-field=artCard]'),out=$('[data-field=artBrief]');
 out.readOnly=true;
 const current=()=>cards[Number(src?.value)||0];
 function refresh(){
   const input={};readFields(box,input);
   const age=Number($('[data-field=artAge]').value);
   const card={name:input.artName,age,role:input.artRole,species:input.artSpecies,appearance:input.artLook,personality:input.artMood};
   setGender(card,input.artGender);
   v.invalid=!card.name||!card.species||!card.appearance?'Add a name, species and appearance.':
       !Number.isSafeInteger(age)||age<18||age>99999?'Enter an adult age from 18 to 99,999.':'';
   const isTest=current().person===exampleCard;
   $('#cardBanner').classList.toggle('customCard',!isTest);
   $('#cardBanner h3').textContent=[card.name,card.species].filter(Boolean).join(' · ')||'Your card';
   $('#cardBanner small').textContent=isTest?'Edit a copy of this test character. Your cast stays the same.':'Trying a copy. Edits here won’t change the saved character.';
   $('.trialSummary').textContent=[[age,card.role].filter(Boolean).join(' · '),card.appearance,card.personality].filter(Boolean).join('\n');
   v.invalid||=styleProblem(style);
   const text=portraitPrompt(current(),card,true,false,false,style);
   if(text.length>4000)v.invalid='Shorten the card so the prompt fits in 4,000 characters.';
   out.value=v.invalid?'':text;
   $('.trialSummary').classList.toggle('problem',!!v.invalid);
   if(v.invalid)$('.trialSummary').textContent=v.invalid;
 }
 function loadCard(){
   const {person:c}=current(),d=portraitFields(c);
   box.innerHTML='<div class="linepair">'+field('artName','Name',d.name,'maxlength="64"')+field('artAge','Age',d.age,'min="18" max="99999" inputmode="numeric"','number')+'</div>'+
     '<div class="linepair">'+sel('artGender','Gender',Object.fromEntries(genders.map(g=>[g,g])),sexOf(d))+field('artSpecies','Visible form',d.species,'maxlength="90"')+'</div>'+
     field('artRole','Role',d.role,'maxlength="120"')+area('artLook','Appearance & outfit',d.appearance,'Describe what you see.',2800)+
     area('artMood','Personality & expression',d.personality,'How do they carry themselves?',290)+
     '<button type="button" class="secondary" id="restoreCard">Restore card</button>';
   $('#restoreCard').onclick=()=>{loadCard();$('.trialEdits').open=true;};
   refresh();$('.trialEdits').open=!!v.invalid;
 }
 if(src)src.onchange=loadCard;
 bindStyle('artStyle',next=>{style=next;refresh();});
 box.oninput=refresh;
 loadCard();
 if(pending){go.disabled=fields.disabled=true;v.note.textContent='One illustration is in progress…';}
 el.onchange=()=>{
   if(view?.el!==el||pending)return;
   v.price=null;v.note.textContent='Check the current price before generating.';go.textContent='Check price';
 };
}
function showError(v,message){
 if(v.note.isConnected){
   v.note.textContent=message;v.note.scrollIntoView({block:'nearest'});v.go.disabled=false;
 }else toast(message);
}
export async function trialAction(k,session,forgetKey,cfg=null){
 if(k==='open')return trialPanel(cfg);
 if(k==='view')return showResult();
 if(k==='download'&&receipt){
   const a=document.createElement('a');a.href=receipt.image;a.download='Emberfall-'+receipt.model.split('/')[1]+'.webp';a.click();return;
 }
 if(k==='forget'&&!pending){await forgetKey('openrouter');return trialPanel(cfg);}
 const v=view;
 if(k!=='go'||pending||!v?.go.isConnected||v.go.disabled)return;
 const model=v.el.value;
 v.go.disabled=true;v.fields.disabled=true;
 const fields={};readFields($('#panel'),fields);
 let requested=false;
 try{
    if(v.invalid)throw Error(v.invalid);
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
       submitPortrait({provider:'openrouter',label:kreaModels[model],model,prompt,full:true},cred.key,null,()=>trialPanel(cfg));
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
        view.go.disabled=view.fields.disabled=false;view.go.textContent='Check price';view.price=null;
        if(view!==v)view.note.textContent='The previous request ended. Check OpenRouter activity before trying again.';
      }
    }
    v.go.disabled=v.fields.disabled=false;
 }
}
