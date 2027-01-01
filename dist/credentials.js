import {btn,field,toggle} from './ui.js';
import {native} from './provider.js';

// Never put credentials on a character, world, settings export, or setup draft.
// The Android bridge exposes save / status / delete only. In the browser, a
// non-exportable Web Crypto key belongs to this origin and browser profile.
export const providers={openrouter:'OpenRouter',openrouter2:'Second OpenRouter',openai:'OpenAI',gemini:'Google AI Studio'};
const present=new Set();
const valid=p=>Object.hasOwn(providers,p);
const extension=()=>native()?.saveApiKey&&native()?.hasApiKey&&native()?.forgetApiKey;
export const supported=()=>native()?!!extension():!!(globalThis.isSecureContext&&globalThis.indexedDB&&globalThis.crypto?.subtle);
export const hasKey=p=>valid(p)&&present.has(p);
const encode=s=>new TextEncoder().encode(s);
let webDB;
const browserDB=()=>webDB||=new Promise((resolve,reject)=>{
 const open=indexedDB.open('emberfall-credentials',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('providers');
 open.onsuccess=()=>resolve(open.result);
 open.onerror=()=>reject(open.error);
});
async function record(provider,change){
 const db=await browserDB();
 return new Promise((resolve,reject)=>{
   const tr=db.transaction('providers',change===undefined?'readonly':'readwrite');
   const store=tr.objectStore('providers');
   const req=change===undefined?store.get(provider):change===null?store.delete(provider):store.put(change,provider);
   tr.oncomplete=()=>resolve(req.result);
   tr.onabort=tr.onerror=()=>reject(tr.error||new Error('Storage is unavailable.'));
 });
}
export async function openKeys(){
 present.clear();
 if(!supported())return;
 await Promise.all(Object.keys(providers).map(async p=>{
    try{if(native()?native().hasApiKey(p):await record(p))present.add(p);}catch{}
 }));
}
export async function remember(provider,key){
 if(!valid(provider)||!supported()||!/^[!-~]{1,2048}$/.test(key))throw Error('Enter a valid API key.');
 try{
   if(native()){
     if(!native().saveApiKey(provider,key))throw Error();
   }else{
     const secret=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
     const iv=crypto.getRandomValues(new Uint8Array(12));
     const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(provider)},secret,encode(key));
     await record(provider,{secret,iv,bytes});
   }
   present.add(provider);
 }catch{throw Error('Could not save this key securely. Try again or turn off Remember.');}
}
export async function forget(provider){
 if(!valid(provider))return;
 try{
   if(native()){if(!native().forgetApiKey(provider))throw Error();}
   else await record(provider,null);
   present.delete(provider);
 }catch{throw Error('Could not remove the saved key. Try again.');}
}
export async function savedCredential(provider){
 if(!hasKey(provider))throw Error('Enter your '+providers[provider]+' key.');
 if(native())return ''; // The native service resolves this directly before use.
 try{
    const {iv,bytes,secret}=await record(provider);
    return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:encode(provider)},secret,bytes));
 }catch{throw Error('This browser could not open the saved key. Enter it again.');}
}
export async function chooseKey(provider,o){
 if(!o.key)return {key:await savedCredential(provider),saved:true};
 if(o.rememberKey&&supported()){
   await remember(provider,o.key);
   return {key:await savedCredential(provider),saved:true};
 }
 if(!/^[!-~]{1,2048}$/.test(o.key))throw Error('Check the API key for extra spaces or line breaks.');
 return {key:o.key,saved:false};
}
export function keyControls(provider,portrait=false){
 const saved=hasKey(provider),label=providers[provider];
 const placeholder=saved?'Saved · type to replace':provider.startsWith('openrouter')?'sk-or-…':'Paste your API key';
 const text=field('key',label+' API key','','placeholder="'+placeholder+'" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="2048"','password');
 const description=native()?'Encrypted with Android Keystore. Never included in world saves.':'For trusted devices only. Pages on this site can use saved keys in this browser.';
 const action=portrait?'mk:forgetKey':'forgetKey:'+provider;
 return text+(supported()?toggle('rememberKey',saved?'Remember a replacement key':'Remember on this device',saved||!!native(),description):'')+
   (saved?'<div class="keyStatus"><span>Saved on this device</span>'+btn(action,'Forget key','','light')+'</div>':'');
}
