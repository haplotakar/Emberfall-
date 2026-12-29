// Small synchronous OpenRouter image shortlist. Each accepts the three
// illustration ratios, text-only requests and a single optional image.
import {defaultImage,portraitModels} from './router.js';
export const krea='krea/krea-2-medium';
export const turbo=krea+'-turbo';
export const flux='black-forest-labs/flux-3-image-klein';
export const seedream='bytedance-seed/seedream-5-0-flash';
export const gpt='openai/gpt-image-2';
const hints={
 [krea]:'Anime illustration · 1K. Try the description alone first to get a new pose.',
 [turbo]:'Quick drafts · 1K. Try a few outfit ideas one at a time.',
 [flux]:'Low-cost variations · 1K. Try the chat portrait to guide the face.',
 [seedream]:'Outfit changes · 1K. Can use an image to guide the new look.',
 [gpt]:'Medium quality. Billed by token through OpenRouter, separately from ChatGPT.',
 [defaultImage]:'Nano Banana 2 · 1K. Can use a portrait for continuity. Billed by token.'
};
export const drawingModels=Object.freeze(Object.fromEntries(Object.keys(hints).map(id=>[id,portraitModels.find(m=>m.id===id).name.split(' · ')[0]])));
export const modelTip=id=>hints[id];
const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6}).format(n);
const unavailable=()=>{throw Error('Could not verify this model and rate. No image was requested. Try another model.');};
function endpointQuote(ep,id,ratio,reference){
 const limits=ep?.supported_parameters,prices=ep?.pricing;
 if(!limits?.aspect_ratio?.values?.includes(ratio)||
    !(id===gpt?limits.quality?.values?.includes('medium'):limits.resolution?.values?.includes('1K'))||
    (reference&&!(limits.input_references?.max>=1))||!Array.isArray(prices))unavailable();
 const rate=(billable,unit,variant='')=>{
   const rows=prices.filter(p=>p?.billable===billable&&String(p.variant||'').toLowerCase()===variant);
   const row=rows[0];
   if(rows.length!==1||row.unit!==unit||!Number.isFinite(row.cost_usd)||row.cost_usd<0)unavailable();
   return row.cost_usd;
 };
 if(id===gpt||id===defaultImage){
   const parts=[];
   const present=k=>prices.some(p=>p?.billable===k);
   if(id===gpt||present('input_text'))parts.push(usd(rate('input_text','token')*1e6)+' text input');
   if(reference&&(id===gpt||present('input_image')))parts.push(usd(rate('input_image','token')*1e6)+' image input');
   parts.push(usd(rate('output_image','token')*1e6)+' image output');
   return {label:'Generate one · variable cost',note:'Variable cost in USD per million tokens. '+parts.join(' · ')+'.'+(id===defaultImage?' Inputs may cost extra.':'')};
 }
 const style=reference&&(id===krea||id===turbo);
 const variant=style?'style_references':id===flux?'1k':'';
 const output=rate('output_image','image',variant);
 const input=reference&&prices.some(p=>p?.billable==='input_image')?rate('input_image','image'):0;
 const amount=usd(output+input);
 return {label:'Generate one · '+amount,note:amount+' USD listed for one 1K image.'+(style?' Using Krea’s published style reference rate.':'')+(reference?' Other input charges may apply.':'')};
}
export function drawingQuote(body,id,ratio,reference=false){
 if(!Object.hasOwn(drawingModels,id)||body?.id!==id||!Array.isArray(body.endpoints)||!body.endpoints.length)unavailable();
 const quotes=body.endpoints.map(ep=>endpointQuote(ep,id,ratio,reference));
 if(quotes.some(q=>q.note!==quotes[0].note))unavailable();
 // Compare exact numbers on confirmation, even if two rates round to the same label.
 const signature=JSON.stringify([id,ratio,reference,body.endpoints.map(ep=>ep.pricing.map(p=>[p.billable,p.unit,p.variant,p.cost_usd]))]);
 return {...quotes[0],signature};
}
