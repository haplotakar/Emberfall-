import {placeKind} from './map.js';
// One transaction per save. Keep personal recollections in a separate object
// store keyed by both timeline and individual. No credentials ever go here.
import {validWallet,legalBalance} from './finance.js';
import {validateExtras,stripCard,reattachArt} from './save-extras.js';
const idbName='fableweave-worlds';
let dbPromise;
const request=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});
const done=t=>new Promise((res,rej)=>{t.oncomplete=res;t.onabort=t.onerror=()=>rej(t.error||new Error('Save interrupted'));});
const openDB=()=>dbPromise||=new Promise((res,rej)=>{
  const q=indexedDB.open(idbName,1);
  q.onupgradeneeded=()=>['scenes','memories','library','prefs'].forEach(name=>q.result.createObjectStore(name));
  q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);
});
export const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const getPref=async key=>request((await openDB()).transaction('prefs').objectStore('prefs').get(key));
export async function setPref(key,value){
  const db=await openDB(),tx=db.transaction('prefs','readwrite'),prefs=tx.objectStore('prefs');
  if(value===null)prefs.delete(key);else prefs.put(value,key);
  await done(tx);
}
export async function list(){
  const entries=await request((await openDB()).transaction('library').objectStore('library').getAll());
  return entries.sort((a,b)=>b.updated-a.updated);
}
export async function save(s,prior=null,change=null){
  s.id||=uid();s.world||=uid();
  const db=await openDB(),tr=db.transaction(['scenes','library','memories','prefs'],'readwrite');
  const people={};
  for(const [id,{memories,important,older,...rest}] of Object.entries(s.people)){
    people[id]=rest;
    tr.objectStore('memories').put({memories,important:important||[],older:older||[]},[s.id,id]);
  }
  tr.objectStore('scenes').put({...s,people},s.id);
  if(prior&&prior.id===s.id){
    const withoutArt={...prior,config:{...prior.config,placeImages:undefined,player:stripCard(prior.config.player),cast:Object.fromEntries(Object.entries(prior.config.cast).map(([k,c])=>[k,stripCard(c)]))}};
    if(change?.key){
      const key=change.key;
      const original=prior.config.locations?.[key]||(!prior.config.atlas&&presets[prior.config.preset].names[placeKeys(prior.config).indexOf(key)]);
      const name=original||s.config.locations[key];
      const verb=change.removed?'deleting':original?'editing':'adding';
      if(original&&!change.removed&&original!==s.config.locations[key])withoutArt.renamedPlace=key;
      withoutArt.beforeMapChange='Before '+verb+' '+name;
      // Keep the removed picture once, with the pre-deletion checkpoint.
      if(change.removed&&prior.config.placeImages?.[key])withoutArt.config.placeImages={[key]:prior.config.placeImages[key]};
    }
    const pref=tr.objectStore('prefs'),key='auto:'+s.id,q=pref.get(key);
    q.onsuccess=()=>pref.put([withoutArt,...(q.result||[])].slice(0,12),key);
  }
  tr.objectStore('library').put({id:s.id,world:s.world,title:s.config.title,scene:s.scene.title,time:s.time,place:s.place,preset:s.config.preset,player:s.name,location:s.config.locations?.[s.place]||'',art:defaultSceneFile(s.config,s.place),pending:s.pending||'',pendingCheck:!!s.pendingCheck,updated:Date.now()},s.id);
  tr.objectStore('prefs').put(s.id,'active');await done(tr);
}
export async function loadStory(id){
  const db=await openDB(),s=await request(db.transaction('scenes').objectStore('scenes').get(id));
  if(!s)return;
  const tr=db.transaction('memories');
  await Promise.all(Object.keys(s.people).map(async key=>{
    const values=await request(tr.objectStore('memories').get([id,key]));
    Object.assign(s.people[key],values||{memories:[],important:[]});
  }));
  return s;
}
export async function erase(id){
  const db=await openDB(),tr=db.transaction(['scenes','library','memories','prefs'],'readwrite');
  const prefs=tr.objectStore('prefs'),active=prefs.get('active');
  active.onsuccess=()=>{if(active.result===id)prefs.delete('active');};
  prefs.delete('auto:'+id);
  tr.objectStore('library').delete(id);tr.objectStore('scenes').delete(id);
  tr.objectStore('memories').delete(IDBKeyRange.bound([id,''],[id,'\uffff']));await done(tr);
}
export function exportSave(s){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));
  link.download='Emberfall-Day-'+(1+Math.floor(s.time/1440))+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

import {memoryLimits,pinLimit} from './memory.js';
import {activate,presets,relations,portraitKeys,core,defaultSceneFile} from './settings.js';
import {items,spots,present} from './world.js';
import {dere,routes,dynamics} from './romance.js';
import {openers} from './scenes.js';
import {placeKeys,encounterModes} from './geography.js';
export async function checkpoints(id){
  const points=await getPref('auto:'+id)||[];
  if(points.length){
    const {config}=await loadStory(id);
    // Follow the map one checkpoint at a time. A deletion is a boundary
    // even if a later venue has the same name and reuses the same site key.
    let map=config;
    for(const p of points){
      reattachArt(p.config,{...config,locations:map.locations,placeImages:map.placeImages},p.renamedPlace);
      delete p.renamedPlace;
      map=p.config;
    }
  }
  return points;
}
export function readSave(raw){
  const valid=x=>{if(!x)throw new Error('Invalid save');};
  const s=JSON.parse(raw,(k,v)=>{valid(!['__proto__','prototype','constructor'].includes(k));return v;});
  const {config:c,scene:sc,people,log}=s;
  const choices=placeKeys(c),okPlace=k=>choices.includes(k);
  if(c.atlas){
    const a=c.atlas;
    valid(['city','region','country','district','land','job','occupation','season','weather','household','people','transport','folk','known','publicLore'].every(k=>typeof a[k]==='string'));
    valid(typeof a.veil==='boolean'&&typeof a.rural==='boolean'&&typeof a.water==='boolean');
    valid(['title','message','discovery'].every(k=>typeof a.lead[k]==='string')&&okPlace(a.lead.at));
    valid(choices.every(k=>typeof c.locations[k]==='string'&&c.locations[k].length>0&&c.locations[k].length<100&&typeof a.descriptions[k]==='string'&&typeof a.names[k]==='string'));
    valid(Object.hasOwn(encounterModes,c.encounters)&&typeof c.lore==='string'&&Object.values(c.answers||{}).every(x=>typeof x==='string'));
  }
  valid(s.version===1&&Object.hasOwn(presets,c.preset)&&okPlace(s.place)&&okPlace(sc.place)&&Object.hasOwn(openers,sc.kind)&&Object.hasOwn(dynamics,sc.dynamic));
  valid(Number.isSafeInteger(s.time)&&s.time>=0&&s.time<1e9&&Number.isSafeInteger(s.turn)&&typeof s.name==='string');
  valid(c.laws&&typeof c.title==='string'&&typeof sc.title==='string'&&Array.isArray(sc.guests)&&Array.isArray(sc.focus));
  valid([s.hp,s.coins,s.mana,c.laws.regen].every(n=>Number.isFinite(n)&&n>=0&&n<=1e7));
  valid(Object.keys(s.bag).every(key=>Object.hasOwn(items,key)&&Number.isSafeInteger(s.bag[key])));
  const checkPic=person=>valid((!person.illustration||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(person.illustration))&&typeof person.portrait==='string'&&(!person.portrait||portraitKeys.includes(person.portrait)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(person.portrait)));
  checkPic(c.player);valid(validWallet(c.player.wallet));
  const keys=Object.keys(c.cast);
  if(s.socialRounds)valid(Array.isArray(s.socialRounds)&&s.socialRounds.length<=48&&s.socialRounds.every(r=>
    typeof r.key==='string'&&r.key.length<650&&r.key.split(',').every(id=>keys.includes(id))&&Number.isInteger(r.round)&&r.round>=0&&r.round<64));
  valid((c.atlas?keys.every(k=>!core.includes(k))||core.every(k=>keys.includes(k)):core.every(k=>keys.includes(k)))&&keys.length<=64&&Object.keys(people).every(k=>keys.includes(k)));
  for(const [k,v] of Object.entries(c.cast)){
    valid((core.includes(k)||/^guest\d{1,2}$/.test(k))&&core.includes(v.route));
    valid((!v.base||okPlace(v.base))&&typeof v.role==='string'&&(!v.look||Object.values(v.look).every(x=>typeof x==='string')));
    valid(typeof v.name==='string'&&v.name.length>0&&v.name.length<80&&Object.hasOwn(relations,v.relation)&&Object.hasOwn(dere,v.dere)&&Number.isInteger(v.age)&&v.age>=18);
    checkPic(v);valid(validWallet(v.wallet)&&legalBalance(people[k]?.life?.money));
    const p=people[k];valid(p&&Number.isFinite(p.mana)&&Number.isFinite(v.maxMana)&&Array.isArray(p.memories)&&Array.isArray(p.important)&&p.life&&p.life.contacts&&Array.isArray(p.life.plans)&&Array.isArray(p.life.facts)&&p.topics&&Object.hasOwn(relations,p.relation));
    valid((!p.lastPlace||okPlace(p.lastPlace))&&(!p.visit||okPlace(p.visit.place))&&p.life.plans.every(plan=>!plan.loc||okPlace(plan.loc)));
    valid((sc.arcs[k]===undefined||Object.hasOwn(routes,sc.arcs[k]))&&Object.keys(p.life.contacts).every(z=>keys.includes(z)));
    valid(v.mainCharacter===undefined||typeof v.mainCharacter==='boolean');
    if(p.carriedPins!=null)valid(!v.mainCharacter&&p.carriedPins===p.pins?.length&&p.carriedPins>pinLimit&&p.carriedPins<=20);
    if(p.older)valid(Array.isArray(p.older)&&p.older.length<=4000&&p.older.every(m=>typeof m.text==='string'&&Number.isSafeInteger(m.time)));
    if(p.pins)valid(Array.isArray(p.pins)&&p.pins.length<=Math.max(memoryLimits(v).pins,p.carriedPins||0)&&p.pins.every(m=>
      typeof m.text==='string'&&m.text.length<=4000&&Number.isSafeInteger(m.time)&&(!m.place||okPlace(m.place))&&typeof m.kind==='string'));
    const {meeting:e,loan,encounters}=p.life;
    if(e){
      const other=people[e.other]?.life?.meeting;
      valid(keys.includes(e.other)&&e.other!==k&&other?.other===k&&other.place===e.place&&other.time===e.time&&other.status===e.status);
      valid(['park','tavern'].includes(placeKind(c,e.place))&&okPlace(e.place)&&Number.isSafeInteger(e.time)&&e.time%1440===1125&&['planned','kept','missed'].includes(e.status));
    }
    if(loan)valid(keys.includes(loan.other)&&loan.other!==k&&loan.amount===2&&Number.isSafeInteger(loan.time)&&loan.time<=s.time);
    valid(Array.isArray(encounters)&&encounters.every(e=>keys.includes(e.other)&&(!e.place||okPlace(e.place))&&typeof e.outcome==='string'&&(!e.ownLine||typeof e.ownLine==='string')));
    valid([...p.memories,...p.important].every(m=>typeof m.text==='string'));
  }
  valid(Array.isArray(log)&&log.length<=450&&log.every(r=>typeof r.text==='string'&&['you','thought','roll','event','narrator',...keys].includes(r.who)&&(!r.segments||Array.isArray(r.segments)&&r.segments.every(t=>typeof t.text==='string'))));
  valid(sc.guests.concat(sc.focus).every(k=>keys.includes(k))&&Array.isArray(s.journal)&&s.journal.every(m=>(okPlace(m.place)||m.place===null&&typeof m.formerPlace==='string'&&m.formerPlace.length>0&&m.formerPlace.length<100)&&typeof m.text==='string')&&c.player.age>=18);
  if(s.pendingCheck){
    const {title,bonus,dc,turn:t}=s.pendingCheck;
    valid(typeof title==='string'&&Number.isSafeInteger(bonus)&&bonus>=0&&bonus<=100&&Number.isSafeInteger(dc)&&dc>=1&&dc<=100&&t&&typeof t.text==='string'&&t.text.length<=2500&&['say','do'].includes(t.mode)&&(!t.target||keys.includes(t.target)));
  }
  if(!core.every(k=>keys.includes(k)))valid(s.quest.free&&s.quest.resolved&&sc.kind!=='letter');
  validateExtras(s,valid);
  delete s.pending;delete s.lastReply;activate(c);present(s);return s;
}
