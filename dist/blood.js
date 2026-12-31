import {binary,engineDigest} from './ember-core.js';

// Synchronous boot matters here. The first turn can be delivered immediately
// after relaunch and workers also simulate before drawing any UI.
export function decode64(str){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str);
 const text=atob(str),data=new Uint8Array(text.length);
 for(let i=0;i<text.length;i++)data[i]=text.charCodeAt(i);
 return data;
}
export const encode64=data=>data.toBase64?data.toBase64():btoa(String.fromCharCode(...data));
export const compiler='0.0.28';
export const engineBuild=engineDigest.slice(0,10);
function connect(){
 try{
   const module=new WebAssembly.Module(decode64(binary));
   const {exports:e}=new WebAssembly.Instance(module);
   e.__wasm_call_ctors?.();
   if(e.ember_abi()!==1||e.ember_scatter(1)!==1753845952)throw Error('Engine version mismatch');
   return e;
 }catch(error){
   if(globalThis.document?.body){
     const el=document.createElement('main');
     el.className='bootIssue';
     el.textContent='Emberfall Blood needs WebAssembly. Update Android System WebView and reopen the app. Your local saves are untouched.';
     document.body.replaceChildren(el);
   }
   throw error;
 }
}
export const core=connect();
// Reuse one reservation per operation. Views must be recreated if an allocation
// grows memory. No view over this arena is stored in a character or a save.
export function reserve(bytes){
 const ptr=core.blood_alloc(bytes,16)>>>0;
 if(!ptr)throw Error('Not enough memory for the Blood engine.');
 return ptr;
}
export const ledger={towns:0,decisions:0,native:0,turns:0};
