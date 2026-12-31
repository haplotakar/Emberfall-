// Both engines and the version 1 save validator use this compact town layout.
export const interval=120,width=24,populationLimit=50000;
export const pageSize=(count,g)=>Math.ceil((count-g)/interval)*width;
export const tickBefore=(id,t)=>t-((t-id%interval+interval)%interval);
export const opening=target=>Math.floor(target*.9);
export const initialCount=pop=>opening(pop.target);
export function expectedCount(pop,now){
 const periods=pop.profile.arrivals*24;
 const before=initialCount(pop),hours=Math.max(0,Math.floor((now-pop.start)/60));
 return before+Math.floor((pop.target-before)*Math.min(hours,periods)/periods);
}
export function decode(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const bin=atob(text),bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return bytes;
}
export const encode=page=>page.toBase64?page.toBase64():btoa(String.fromCharCode(...page));
