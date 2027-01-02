import {deliverGroup} from './group-messages.js';
import {physicalReply} from './physical.js';
import {localDialogue} from './local-dialogue.js';
import {varyGestures,inspectAnswer,checkFacts} from './continuity.js';
import {secondOpinion,reviewReasons} from './reply-review.js';
import {perform} from './performance.js';
import {heardReply} from './inner-life.js';
import {followThrough} from './commitments.js';
import {deliveredContact} from './initiative.js';
import {relayReply} from './visit-calls.js';
import {useAddressNames} from './addressing.js';
import {replyIntent} from './plans.js';
import {notePlace} from './journey.js';
import {phoneOpening,refreshText,phoneLine,markPhone} from './phone.js';
import {openingNarration} from './scenes.js';
import {writingStyle} from './anime-direction.js';
import {cardPortrait,kreaPayload,directionText,defaultStyle} from './portrait-card.js';
import {pictureLook} from './appearance.js';
import {presets,avatarFile,portraitKeys} from './settings.js';
import {hearReply} from './hearing.js';
import {cast,exchangeMemory,present} from './world.js';
import {receipt,checkReply,chatMessages} from './conversation.js';
import {askMemory,finishMemory,recallRequest,isLookupOutput,noRecall,localIndex,memoryContext,searchBank} from './recall.js';
import {keepImportant,heardPerformance} from './memory.js';
import {adultAllowed,isSecond} from './dialogue-routing.js';
import {splitPhoneReply,applyPhoneReaction} from './phone-reactions.js';

export const native=()=>globalThis.EmberNative;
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
let resolver;
export function localCall(messages,signal){
  if(!native()?.hasModel())throw new Error('Choose a local GGUF model first.');
  return new Promise((resolve,reject)=>{
    const id=String(Date.now());
    const stop=()=>{native().cancel();reject(new Error('Stopped'));};
    signal?.addEventListener('abort',stop,{once:true});
    resolver=(key,text,error)=>{
      if(key!==id)return;
      signal?.removeEventListener('abort',stop);
      if(error)reject(new Error(error));else resolve(text);
    };
    native().respond(id,messages[0].content,messages[1].content);
  });
}
if(typeof window!=='undefined')window.onEmberReply=(id,text,error)=>resolver?.(id,text,error);
async function call(session,messages,signal,report){
  if(session.type==='local')return localCall(messages,signal);
  if(session.saved&&native()?.startReply){
    // Opening drafts use the native provider as well. The saved key never
    // needs to be passed back to the WebView or copied into a story object.
    const id='opening-'+crypto.randomUUID();
    const error=native().startReply(id,messages[0].content,messages[1].content,session.model,'');
    if(error)throw Error(error);
    try{return await waitForReply(id,signal,null,report);}
    finally{native().ackReply(id);}
  }
  const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),75000);
  signal?.addEventListener('abort',()=>timeout.abort(),{once:true});
  try{
    const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{
      method:'POST',signal:timeout.signal,credentials:'omit',redirect:'error',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.key},
      body:JSON.stringify({model:session.model,messages:chatMessages(messages),temperature:.82,max_tokens:350})
    });
    if(!response.ok)throw providerError(response.status);
    const data=await response.json();report?.(data);
    const msg=data?.choices?.[0]?.message;
    const result=msg?.content;
    if(typeof result!=='string'||!result.trim())throw new Error('The model did not return a usable reply.');
    return result;
  }finally{clearTimeout(timer);}
}
async function waitForReply(key,signal,lookup,report){
  while(true){
    if(signal?.aborted){native().abortReply(key);throw new Error('Stopped');}
    const value=native().readReply(key);
    if(value==='lost')throw new Error('Generation was interrupted.');
    if(value!=='pending'){
      const result=JSON.parse(value);
      if(result.error)throw new Error(result.error);
      if(Number.isInteger(result.matches)&&result.matches>=0)lookup?.(result.matches);
      report?.(result);
      return result.text;
    }
    await new Promise(resolve=>setTimeout(resolve,600));
  }
}
// Only this actor can supply a turn. Any visible motion is rendered by the
// narrator without giving that model authority over other roles.
export function speakerText(raw,s,id){
  return perform(raw,s,id).text;
}
export async function respond(session,s,r,signal,key,resuming=false){
  if(!resuming&&session?.unavailable)throw Error('Reconnect your second OpenRouter key in Character dialogue. No request was sent.');
  const limit=adultAllowed(s,r.id)?'Consensual adult intimacy is permitted only when explicitly initiated by the player and reciprocated, never required.':s.config.intimacy==='fade'?'Fade to black before sexual activity.':'Keep scenes non-explicit.';
  const messages=r.prompt.map(m=>({...m}));
  messages[0].content+=' '+limit+' All participants are adults.';
  if(r.variant){
    const previous=s.log[r.index]?.text||r.base;
    messages[0].content+=' Vary wording and expression. Keep the same facts and game outcome.';
    messages[1].content=JSON.stringify({...JSON.parse(messages[1].content),avoidRepeating:previous.slice(0,540)});
  }
  if(signal.aborted)throw new Error('Stopped');
  const original=JSON.parse(messages[1].content);
  let raw,matches=null,metadata;
  const report=result=>{metadata=result;};
  const bridge=key&&native()?.startReply?native():null;
  if(bridge&&resuming){
    // The foreground service owns both passes, including while the WebView
    // was closed. Only collect its completed reply. Never re-bill on resume.
    raw=await waitForReply(key,signal,n=>{matches=n;},report);
  }else{
    if(resuming)throw new Error('Generation was interrupted.');
    const allowed=session?.memoryCheck===true&&(!bridge||!!bridge.startCharacterReply);
    const data=r.groupId?{body:original,remaining:[]}:memoryContext(s,r,original,allowed);
    const short=!r.groupId&&session.type==='local'&&localDialogue(data.body,limit);
    const body=short?short.body:data.body,remaining=data.remaining;
    if(short)messages[0].content=short.system;
    const instructions=messages[0].content;
    if(remaining.length)messages[0].content+=' '+askMemory;
    else messages[0].content+=' If you cannot remember a detail, ask for a reminder instead of inventing it.';
    messages[1].content=JSON.stringify(body);
    if(bridge){
      const args=[key,messages[0].content,messages[1].content,session.type==='cloud'?session.model:'',session.key||''];
      const separate=session.alternateKey&&session.saved;
      if(separate&&!bridge.startAlternateReply)throw Error('Update Emberfall to use a separate saved key. No request was sent.');
      const error=separate?bridge.startAlternateReply(key,args[1],args[2],session.model,remaining.length?localIndex(remaining):''):
        remaining.length?bridge.startCharacterReply(...args,localIndex(remaining)):bridge.startReply(...args);
      if(error)throw Error(error);
      raw=await waitForReply(key,signal,n=>{matches=n;},report);
    }else{
      raw=await call(session,messages,signal,report);
      const query=recallRequest(raw);
      if(query&&remaining.length){
        if(signal.aborted)throw Error('Stopped');
        const memories=searchBank(remaining,query);
        matches=memories.length;
        const checked={...body,memoryLookup:{result:matches?'found':'no_match',memories}};
        raw=await call(session,[{role:'system',content:instructions+' '+finishMemory},
           {role:'user',content:JSON.stringify(checked)}],signal,report);
      }
    }
  }
  if(isLookupOutput(raw)&&r.backend)throw Error('The model asked for another lookup without answering.');
  const row=r.row||s.log[r.index];
  const mode=r.beside?.channel||row?.channel||false;
  const content=isLookupOutput(raw)?noRecall:raw;
  const delivery=r.beside?splitPhoneReply(s,r,content):null;
  const {text,beats,trimmed}=delivery?.only?{text:'',beats:[]}:
      varyGestures(perform(delivery?.body??content,s,r.id,mode),original);
  if(matches!==null&&!signal.aborted)s.people[r.id].lastRecall={time:s.time,matches};
  if(signal.aborted)return;
  const source=receipt(r.backend||session?.type,r.model||session?.model,metadata);
  if(r.route){source.route=r.route;source.requested=receipt(r.backend,r.model).model;}
  if(!delivery?.only){
    checkReply(mode?phoneLine(text,mode):text,original);
    checkFacts(original,beats);
    const concern=inspectAnswer(original,beats);
    if(concern)source.concern=concern;
    if(trimmed)source.trimmed=true;
    const verdict=!resuming&&!isSecond(r.route)&&await secondOpinion(call,session,original,text,concern,signal);
    if(signal.aborted)return;
    if(verdict&&Object.hasOwn(reviewReasons,verdict))throw Error('Second opinion flagged the reply. '+reviewReasons[verdict]+' Retry to request a new take.');
    if(verdict)source.review=verdict;
  }
  if(matches!==null)source.matches=matches;
  // These are counts of material sent, not a claim the model used it.
  // Never copy prompts, private messages or keys into the receipt.
  if(source.backend==='openrouter'){
    source.lines=original.conversation?.length||0;
    source.agreements=original.plansWithPlayer?.agreements?.length||0;
    if(original.olderMemories?.length)source.older=original.olderMemories.length;
  }
  replaceLine(s,r,text,source,beats,delivery);
}
export function replaceLine(s,r,text,source={backend:'builtin'},beats=null,delivery=null){
  const row=r.row||s.log[r.index];
  if(!row||row.who!==r.id)return;
  const previous={...row};
  const mode=r.beside?.channel||row.channel;
  if(r.beside){
     if(!delivery){delivery=splitPhoneReply(s,r,text,source.backend==='builtin');text=delivery.body;}
     delivery.body=text;
  }
  if(mode&&!delivery?.only)text=phoneLine(text,mode);
  const first=!row.text;
  if(beats&&!row.channel)row.beats=beats;
  else delete row.beats;
  row.text=text;row.literal=true;row.source=source;delete row.delivery;delete row.problem;
  useAddressNames(s,r,row);
  if(r.groupId)return deliverGroup(s,r,row,first);
  physicalReply(s,r,present(s),beats,first);
  if(delivery)applyPhoneReaction(s,r,row,delivery);
  if(row.channel==='text'){
    if(!row.phoneKey)markPhone(s,row,r.id,'text');
  }
  if(!r.side&&(!r.fixed||r.beforeDecision))replyIntent(s,r,row,!first);
  const relayed=relayReply(s,r,row,source.backend==='builtin'&&!!r.relay);
  if(first&&r.initiative&&row.channel==='text')followThrough(s,r.id,'text','npc',r.contactPromise);
  if(first&&r.initiative&&!r.side)deliveredContact(s,r.id,r.outreachReason);
  if(!r.side)heardReply(s,r,row);
  if(row.channel)refreshText(s,row);
  hearReply(s,r,row,previous);
  if(!r.side)notePlace(s,row,!relayed&&!r.relay&&!r.departed&&!r.enRoute&&!row.channel&&!row.shownKey,r.travelRequest);
  for(const id of r.witnesses){
    const p=s.people[id],updated=heardPerformance(s,id,r,row);
    if(first){
      const m=exchangeMemory(s,id,updated,r);
      m.literal=true;m.time=row.time;
      continue;
    }
    const before=heardPerformance(s,id,r,previous);
    const rec=p.memories.slice().reverse().find(item=>item.text===before&&item.time===row.time);
    for(const pin of p.pins||[])if(pin.time===row.time&&pin.text===before){
      pin.text=updated;pin.literal=true;
    }
    if(rec){p.important=p.important.filter(m=>!(m.text===before&&m.time===rec.time));rec.text=updated;rec.literal=true;}
    if(rec&&(row.relationshipChange&&id===r.id||rec.kind==='private'||/promise|swear|secret|confess|forgiv|love you/i.test(text))){
      keepImportant(p,rec,s.config.cast[id]);
    }
  }
}
export async function storyDraft(session,cfg,sc){
  const seed=openingNarration(cfg,sc);
  if(!session)return seed;
  return (await call(session,[{role:'system',content:'Write an atmospheric opening paragraph for an interactive anime RPG. No headings. Never decide the player’s actions, words, thoughts or feelings. Use only the supplied cast. Under 95 words.'},{role:'user',content:JSON.stringify({seed,anime:writingStyle(cfg,sc,sc.since||0),lore:cfg.lore,setting:cfg.title,guests:sc.guests.filter(id=>!phoneOpening(cfg,sc)||sc.contactId!==id).map(id=>cfg.cast[id].name),placeDetails:cfg.atlas?.descriptions?.[sc.place]?.slice(0,460),location:cfg.locations?.[sc.place]||presets[cfg.preset].names[['tavern','market','docks'].indexOf(sc.place)]})}])).trim().slice(0,1200);
}
export function imagePayload(o){
  const body=/^krea\/krea-2-medium(?:-turbo)?$/.test(o.model)?kreaPayload(o.model,o.prompt,o.framing):{model:o.model,prompt:o.prompt,aspect_ratio:o.framing==='full'?'2:3':'1:1',response_format:'b64_json'};
  // Scenery is wide on every image endpoint, independent of portrait defaults.
  if(o.framing==='landscape')body.aspect_ratio='16:9';
  if((o.wardrobe&&o.framing==='full')||o.framing==='landscape'){
    if(o.framing==='full'&&o.aspectRatio==='9:16')body.aspect_ratio='9:16';
    if(o.model==='openai/gpt-image-2')body.quality='medium';
    else body.resolution='1K';
  }
  if(o.reference){
    if(!o.reference.startsWith('data:image/jpeg;base64,')||o.reference.length>1600000)throw Error('Check the portrait reference.');
    body.input_references=[{type:'image_url',image_url:{url:o.reference}}];
  }
  return body;
}
export async function generateImage(o){
  const response=await fetch('https://openrouter.ai/api/v1/images',{
    method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(240000),
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+o.key},
    body:JSON.stringify(imagePayload(o))
  });
  if(!response.ok)throw providerError(response.status);
  const image=(await response.json()).data?.[0];
  if(!image?.b64_json)throw Error('OpenRouter did not return a picture.');
  const type=image.media_type||'image/png';
  if(!/^image\/(png|jpeg|webp)$/.test(type))throw Error('This image type is not supported.');
  return fromSource('data:'+type+';base64,'+image.b64_json);
}
export function referenceSource(person,faceOnly=false){
  const original=illustration(person);
  if(!faceOnly&&(original.startsWith('data:image/')||original==='./art/ribbon-traveler.webp'))return original;
  const avatar=person.portrait||'';
  if(avatar.startsWith('data:image/'))return avatar;
  return faceOnly&&portraitKeys.includes(avatar)?avatarFile(avatar):'';
}
export async function imageReference(person,faceOnly=false){
  const url=referenceSource(person,faceOnly);
  if(!url)throw Error('Choose a portrait first.');
  const img=new Image();img.src=url;await img.decode();
  const c=document.createElement('canvas'),scale=Math.min(1,768/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.90);
}
export async function portraitFromFile(file){
  if(file.size>15000000)throw new Error('Choose an image smaller than 15 MB.');
  const url=URL.createObjectURL(file);
  try{return await fromSource(url);}finally{URL.revokeObjectURL(url);}
}
async function fromSource(src){
  const img=new Image();img.src=src;await img.decode();
  if(!img.width||!img.height||img.width*img.height>56000000)throw new Error('Choose an image under 56 megapixels.');
  const c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const source=c.toDataURL('image/webp',.91);
  const crop=(zoom=1,y=50,x=50)=>{
    const tile=document.createElement('canvas');tile.width=tile.height=448;
    const size=Math.min(c.width,c.height)/zoom;
    tile.getContext('2d').drawImage(c,(c.width-size)*x/100,(c.height-size)*y/100,size,size,0,0,448,448);
    return tile.toDataURL('image/webp',.92);
  };
  const tall=c.height>1.28*c.width,initial=tall?[1.77,4,50]:[1,50,50];
  return {source,crop,initial,avatar:crop(...initial)};
}
export function applyPicture(person,picture){
  person.portrait=picture.avatar;
  person.illustration=picture.source;
}
export function illustration(person){
  return person.portrait==='ribbon'?'./art/ribbon-traveler.webp':person.illustration||'';
}

// A portrait uses only the visible part of one card. Story state, private
// memories, relationships and unrevealed traits stay on the device.
export function portraitFields(c,trueForm=false){
 return {name:c.name,age:c.age,gender:c.gender,pronouns:c.pronouns,
   species:c.hidden&&!trueForm?c.form:c.customSpecies||c.species,
   role:c.role,appearance:pictureLook(c,trueForm),personality:(c.personality||'').slice(0,290)};
}
export function portraitPrompt(cfg,c,full=false,trueForm=false,style=defaultStyle){
 const card=portraitFields(c,trueForm);
 return cardPortrait(card,card.appearance,presets[cfg.preset].title,full,card.species,directionText(style));
}

export async function apiPortrait(o){
  const prompt=o.framing==='landscape'?o.prompt:'Original portrait, one clothed adult only. No nudity, no sexual imagery. '+o.prompt;
  if(o.provider==='openrouter')return generateImage(o);
  const gemini=o.provider==='gemini';
  const url=gemini?'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(o.model)+':generateContent':'https://api.openai.com/v1/images/generations';
  const response=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(150000),
    headers:{'Content-Type':'application/json',...(gemini?{'x-goog-api-key':o.key}:{'Authorization':'Bearer '+o.key})},
    body:JSON.stringify(gemini?{contents:[{parts:[{text:prompt}]}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:o.framing==='landscape'?'16:9':o.framing==='full'?'2:3':'1:1'}}}:{model:o.model,prompt,n:1,size:o.framing==='landscape'?'1536x1024':o.framing==='full'?'1024x1536':'1024x1024',quality:'medium'})
  });
  if(!response.ok)throw providerError(response.status);
  const data=await response.json();
  const img=gemini?data?.candidates?.[0]?.content?.parts?.find(p=>p.inlineData?.data)?.inlineData:{data:data.data?.[0]?.b64_json,mimeType:'image/png'};
  if(!img?.data||!/^image\/(png|jpeg|webp)$/.test(img.mimeType))throw new Error('No portrait returned. Try a different description.');
  return fromSource('data:'+img.mimeType+';base64,'+img.data);
}
export const receivePic=fromSource;
export function startDownload(done){
  window.downloadDone=msg=>{window.downloadDone=null;done(!msg,msg);};
  native().download();
}
