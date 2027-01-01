// An explicit public-catalog lookup. Never attach a key or story when checking listings.
export const routerCatalog='https://openrouter.ai/api/v1/models';
export const imageCatalog='https://openrouter.ai/api/v1/images/models';
export const cydonia='thedrummer/cydonia-24b-v4.1';
export const defaultSecondModel='aion-labs/aion-3.5';
// Presets only fill the picker. A provider change always needs Connect.
export const chatModels=[
  {name:'Aion 3.5 Mini',id:'aion-labs/aion-3.5-mini',note:'Designed for character roleplay and storytelling.'},
  {name:'Skyfall 36B v2',id:'thedrummer/skyfall-36b-v2',note:'Creative dialogue and roleplay by TheDrummer.'},
  {name:'DeepSeek V4.1 Flash',id:'deepseek/deepseek-v4.1-flash',note:'A lower-cost general chat model.'},
  {name:'Cydonia 24B v4.1',id:cydonia,note:'A creative writing model. This is v4.1, separate from Absolute Heresy.'},
  {name:'Aion 3.5',id:defaultSecondModel,note:'Full Aion 3.5 for roleplay and storytelling. The default second model.'}
];
export const requested='Cydonia-24B-v4.3-absolute-heresy';
const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const exactName=value=>/\bcydonia[\W_]*24[\W_]*b[\W_]*v?4[._-]3[\W_]*absolute[\W_]*heresy(?:[\s:-]|$)/i.test(value);
export const exactCydonia=m=>exactName(m.id)||exactName(m.name);
export const validModel=v=>typeof v==='string'&&/^[A-Za-z0-9_.~-]+\/[A-Za-z0-9_.~+:/-]+$/.test(v)&&v.length<=180&&!v.includes('..')&&!v.includes('//');
const money=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:4}).format(value);
export function rate(model){
 const a=Number(model.pricing?.prompt),b=Number(model.pricing?.completion);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0)return 'Check the provider for current rates.';
 return a+b===0?'Listed as free. Usage limits may apply.':money(a*1e6)+' input · '+money(b*1e6)+' output per million tokens';
}
export function textListings(data){
 if(!Array.isArray(data?.data))throw Error('The model catalog could not be read.');
 return data.data.filter(m=>m&&validModel(m.id)&&typeof m.name==='string'&&
  (!Array.isArray(m.architecture?.output_modalities)||m.architecture.output_modalities.includes('text'))&&
  (!Array.isArray(m.architecture?.input_modalities)||m.architecture.input_modalities.includes('text')));
}
// Image models need explicit image output. A model accepting images as input
// may only read pictures. Batch endpoints require a separate jobs protocol.
export const defaultImage='google/gemini-3.1-flash-image';
export const portraitModels=[
  {id:defaultImage,name:'Nano Banana 2'},
  {id:'krea/krea-2-medium',name:'Krea 2 Medium · Anime'},
  {id:'krea/krea-2-medium-turbo',name:'Krea 2 Medium Turbo · Drafts'},
  {id:'black-forest-labs/flux-3-image-klein',name:'FLUX 3 Image Klein'},
  {id:'bytedance-seed/seedream-5-0-flash',name:'Seedream 5.0 Flash'},
  {id:'bytedance-seed/seedream-5-5',name:'Seedream 5.5'},
  {id:'openai/gpt-image-2',name:'GPT Image 2'},
  {id:'qwen/qwen-image-3-pro',name:'Qwen Image 3 Pro'},
  {id:'x-ai/grok-imagine-image-2.0',name:'Grok Imagine Image 2.0'},
  {id:'google/gemini-3-pro-image',name:'Nano Banana Pro'},
  {id:'openai/gpt-5.4-image-2',name:'GPT-5.4 Image 2'},
  {id:'google/gemini-nano-banana-3',name:'Nano Banana 3'},
  {id:'google/gemini-nano-banana-2.1',name:'Nano Banana 2.1'},
  {id:'google/gemini-3.1-flash-lite-image',name:'Nano Banana 2 Lite'},
  {id:'google/gemini-2.5-flash-image',name:'Nano Banana'}
];
export function imageListings(data){
 if(!Array.isArray(data?.data))throw Error('The image catalog could not be read.');
 return data.data.filter(m=>{
   if(!m||!validModel(m.id)||typeof m.name!=='string'||m.id.endsWith(':batch')||m.id.startsWith('openrouter/auto')||/vector|panorama|remove-background/.test(m.id))return false;
   const {output_modalities:out,input_modalities:input}=m.architecture||{};
   if(!Array.isArray(out)||!out.includes('image')||!Array.isArray(input)||!input.includes('text'))return false;
   const limits=m.supported_parameters||{},ratios=limits.aspect_ratio?.values;
   if(limits.input_references?.min>0)return false;
   return !ratios||['1:1','2:3'].every(r=>ratios.includes(r));
 });
}
export function supportsReference(m){
 return !!m&&(m.architecture?m.architecture.input_modalities?.includes('image')&&m.supported_parameters?.input_references?.max>0:portraitModels.some(p=>p.id===m.id));
}
export function imageHint(id){
 if(id==='krea/krea-2-medium')return 'For anime portraits and painted illustrations. A reference guides the artistic style.';
 if(id==='krea/krea-2-medium-turbo')return 'Fast illustration drafts. A reference guides style. Faces can change between pictures.';
 if(id==='black-forest-labs/flux-3-image-klein')return 'For low-cost variations. A reference can help the character stay recognizable.';
 if(id===defaultImage)return 'For recurring characters. Try a reference for another expression or outfit.';
 return 'Portrait model only. Your dialogue model stays the same.';
}
export function priceNote(body){
 if(!Array.isArray(body?.endpoints))throw Error('No published price available.');
 const result=[];
 for(const ep of body.endpoints){
   const entries=ep?.pricing||[];
   if(!Array.isArray(entries))continue;
   const parts=[];
   for(const charge of entries){
     const n=charge?.cost_usd;
     if(!Number.isFinite(n)||n<0||charge.billable!=='output_image')continue;
     const amount=charge.unit==='token'?money(n*1e6)+' per million output tokens':charge.unit==='megapixel'?money(n)+' per megapixel':charge.unit==='image'?money(n)+' per image':'';
     if(!amount)continue;
     const variant=typeof charge.variant==='string'?charge.variant.replaceAll('_',' '):'';
     parts.push((variant?variant+' · ':'')+amount);
   }
   if(parts.length)result.push((body.endpoints.length>1&&ep.provider_name?ep.provider_name+' — ':'')+parts.join(' / '));
 }
 if(!result.length)throw Error('No published price available.');
 return result.join('\n')+'\nUSD output rates. Inputs and references may cost extra.';
}
export async function imageRates(id){
 if(!validModel(id)||id.split('/').length!==2)throw Error('Choose an image model first.');
 const res=await fetch(imageCatalog+'/'+id+'/endpoints',{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('Price check failed. Check OpenRouter before generating.');
 const info=await res.json();
 if(info?.id!==id)throw Error('No exact price match for this model.');
 return info;
}
export async function checkImagePrice(id){
 return priceNote(await imageRates(id));
}
export async function checkCatalog(kind='text'){
 const res=await fetch(kind==='image'?imageCatalog:routerCatalog,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('Catalog returned '+res.status+'. Try again later.');
 return kind==='image'?imageListings(await res.json()):textListings(await res.json());
}
export function findModels(list,term){
 const tokens=term.toLowerCase().trim().split(/\s+/).map(norm).filter(Boolean);
 return list.filter(m=>tokens.every(t=>norm(m.id+' '+m.name).includes(t))).sort((a,b)=>Number(exactCydonia(b))-Number(exactCydonia(a)));
}
