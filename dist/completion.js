// Keep the request shape aligned with Android ReplyService.options.
// These are per-request ceilings. No prompts or credentials live here.
export const caps=[350,1024,2048,4096];
const key='openrouter.outputLimits';
const bounded=(value,fallback)=>caps.includes(value)?value:fallback;
export function limits(){
 let saved;
 try{saved=JSON.parse(globalThis.localStorage?.getItem(key)||'null');}catch{}
 return {reply:bounded(saved?.reply,1024),opening:bounded(saved?.opening,2048)};
}
export function saveLimits(reply,opening){
 try{
   localStorage.setItem(key,JSON.stringify({reply:bounded(reply,1024),opening:bounded(opening,2048)}));
   return true;
 }catch{return false;}
}
export function completion(model,messages,limit){
 const post={model,messages,temperature:.82,max_tokens:limit};
 if(/^deepseek\/deepseek-v4\.1-flash(?:-[0-9]{8})?(?::(?:free|nitro|floor|exacto))?$/.test(model))post.reasoning={effort:'none'};
 return post;
}

export function providerError(status){
 const messages={
   400:'The provider rejected this request. Check the model and prompt.',
   401:'The provider rejected the API key. Replace the saved key and try again.',
   402:'The provider reported insufficient credits. Check the account balance.',
   403:'The provider declined this request. Check its account settings and content rules.',
   404:'Model not found. Check the model ID or choose another model.',
   422:'This request does not match the selected model. Check its options.',
   429:'The provider is rate limiting requests. Wait before trying again.'
 };
 return new Error((messages[status]||'Check recent activity before trying again.')+' (HTTP '+status+')');
}

// Some providers send a structured error under HTTP 200. Display safe
// categories only. Never include raw provider errors or hidden reasoning.
export function answer(data){
 const first=data?.choices?.[0],problem=data?.error||first?.error;
 if(problem){
   const code=Number(problem.code);
   if(Number.isInteger(code)&&code>=400&&code<=599)throw providerError(code);
   throw Error('OpenRouter reported a provider error. Check its activity before trying again.');
 }
 if(first?.finish_reason==='content_filter')throw Error('The provider declined this request under its content rules.');
 if(first?.finish_reason==='error')throw Error('The model stopped with a provider error. Check OpenRouter activity.');
 const body=first?.message?.content;
 const text=Array.isArray(body)?body.filter(p=>p?.type==='text'&&typeof p.text==='string').map(p=>p.text).join(''):body;
 if(typeof text==='string'&&text.trim())return text;
 if(first?.finish_reason==='length')throw Error('The model reached its output limit before writing a reply. Check OpenRouter activity.');
 if(typeof first?.message?.refusal==='string'&&first.message.refusal.trim())throw Error('The model declined this request.');
 throw Error('OpenRouter returned no visible text. Check its activity before trying again.');
}
