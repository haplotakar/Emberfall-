import {initialCards,inWorld,worldId,bundleDefaults,validateDefaultCast} from './world-cast.js';
import {weeks} from './weekly.js';
import {checkPastime} from './pastimes.js';
import {checkPeerLinks} from './peer-bonds.js';
import {validateLinks} from './cast-links.js';
import {validateTowns} from './towns.js';
import {pruneStrangers} from './stranger-memory.js';
import {validateConnections,restoreNumbers} from './connections.js';
import {checkPopulation} from './population.js';
import {placeKind} from './map.js';
import {splitFrame,joinFrame,indexed,nextFrames} from './frames.js';
import {readStack} from './rewind.js';
import {previews,restoreArt,queueRewind,rewindResult} from './rewind-picker.js';
import {meetingSlots} from './social.js';
import {projectOptions} from './activities.js';
// One transaction per save. Keep personal recollections in a separate object
// store keyed by both timeline and individual. No credentials ever go here.
import {validWallet,legalBalance} from './finance.js';
import {validateExtras,stripCard} from './save-extras.js';
let idbName='fableweave-worlds';
let dbPromise;
export const testStoreName='emberfall-device-test';
export function useTestStore(){
  if(typeof DedicatedWorkerGlobalScope==='undefined'||!(globalThis instanceof DedicatedWorkerGlobalScope)||dbPromise)
    throw Error('A device test requires an isolated worker.');
  idbName=testStoreName;
}
const request=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});
const done=t=>new Promise((res,rej)=>{t.oncomplete=res;t.onabort=t.onerror=()=>rej(t.error||new Error('Save interrupted'));});
const openDB=()=>dbPromise||=new Promise((res,rej)=>{
  const q=indexedDB.open(idbName,1);
  q.onupgradeneeded=()=>['scenes','memories','library','prefs'].forEach(name=>q.result.createObjectStore(name));
  q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);
});
export const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const getPref=async key=>key.startsWith('auto:')?readFrames(key.slice(5),true):request((await openDB()).transaction('prefs').objectStore('prefs').get(key));
export async function setPref(key,value){
  const db=await openDB(),tx=db.transaction('prefs','readwrite'),prefs=tx.objectStore('prefs');
  if(value===null)prefs.delete(key);else prefs.put(value,key);
  await done(tx);
}
// One versioned default cast per world, outside any one timeline's turns.
// Nothing here enters a character's prompt or the rewind stack.
const castKey=world=>'defaultCast:'+world;
export async function worldCast(s){
  const saved=await getPref(castKey(worldId(s)));
  return saved||{revision:null,cards:initialCards(s.config)};
}
export async function saveWorldCast(s,revision,cards){
  validateLinks(cards,s.config.player);
  const db=await openDB(),tx=db.transaction(['prefs','library'],'readwrite');
  const prefs=tx.objectStore('prefs'),key=castKey(worldId(s));
  const entry=tx.objectStore('library').get(s.id),current=prefs.get(key);
  const record={revision:uid(),cards};
  let stale=false;
  current.onsuccess=()=>{
    // Another tab may have changed the list or deleted the source scene.
    const row=entry.result;
    if(!row||worldId(row)!==worldId(s)||(current.result?.revision??null)!==revision){
      stale=true;tx.abort();return;
    }
    prefs.put(record,key);
  };
  try{await done(tx);}catch(error){
    if(stale)throw Error('This world changed. Reopen Edit world to see the latest cast.');
    throw error;
  }
  return record;
}
export async function withWorldCast(s){
  const record=await worldCast(s);
  return bundleDefaults(s,record.cards);
}
export async function list(){
  const entries=await request((await openDB()).transaction('library').objectStore('library').getAll());
  return entries.sort((a,b)=>b.updated-a.updated);
}
// Keep only the last active timeline in memory. All durable references
// live in IndexedDB. Changing worlds or closing a tab loses no records.
let lastFrame;
const recordRange=id=>IDBKeyRange.bound([id,''],[id,'\uffff']);
function rewindPoint(prior,s,change){
  const withoutArt={...prior,config:{...prior.config,placeImages:undefined,player:stripCard(prior.config.player),cast:Object.fromEntries(Object.entries(prior.config.cast).map(([k,c])=>[k,stripCard(c)]))}};
  if(change?.populate)withoutArt.beforeMapChange='Before adding town residents';
  if(change?.storyLabel)withoutArt.beforeAction='Before · '+change.storyLabel;
  if(change?.reviewName)withoutArt.beforeRelationship='Before recording a relationship with '+change.reviewName;
  if(change?.castName)withoutArt.beforeCastChange=change.connection?'Before connecting '+change.castName:'Before adding '+change.castName;
  if(change?.key){
    const key=change.key;
    const original=prior.config.locations?.[key]||(!prior.config.atlas&&presets[prior.config.preset].names[placeKeys(prior.config).indexOf(key)]);
    const name=original||s.config.locations[key];
    const verb=change.removed?'deleting':original?'editing':'adding';
    if(original&&!change.removed&&original!==s.config.locations[key])withoutArt.renamedPlace=key;
    withoutArt.beforeMapChange='Before '+verb+' '+name;
    if(change.removed&&prior.config.placeImages?.[key])withoutArt.config.placeImages={[key]:prior.config.placeImages[key]};
  }
  return withoutArt;
}
const versions=new WeakMap();
export async function save(s,prior=null,change=null){
  s.id||=uid();s.world||=uid();
  const id=s.id,live=splitFrame(s),point=prior?.id===id?rewindPoint(prior,s,change):null;
  const before=point?splitFrame(point):null;
  const entry={id,world:s.world,title:s.config.title,scene:s.scene.title,time:s.time,place:s.place,preset:s.config.preset,player:s.name,location:s.config.locations?.[s.place]||'',art:defaultSceneFile(s.config,s.place),pending:s.pending||'',pendingCheck:!!s.pendingCheck,updated:Date.now()};
  const db=await openDB(),tr=db.transaction(['scenes','library','memories','prefs'],'readwrite');
  const scenes=tr.objectStore('scenes'),records=tr.objectStore('memories'),prefs=tr.objectStore('prefs');
  const query=scenes.get(id);
  let next,failure;
  function write(header,legacy){
    try{
      const old=legacy?readStack(legacy):[];
      const frame=nextFrames(header,lastFrame?.id===id?lastFrame:null,uid(),live,before,old);
      frame.header.previews=previews(header,point,old,frame.header.earlier.length);
      // The old head, individual memory records and rewinds are replaced
      // together only after all new parts have been prepared.
      if(!indexed(header)&&header){
         records.delete(recordRange(id));
         prefs.delete('auto:'+id);
      }
      for(const [key,version] of frame.deletes)records.delete([id,key,version]);
      for(const row of frame.writes)records.put(row,[id,row.key,row.version]);
      scenes.put(frame.header,id);
      if(change?.background){
        const library=tr.objectStore('library'),old=library.get(id);
        old.onsuccess=()=>{
          if(!old.result||worldId(old.result)!==s.world){failure=Error('This scene has changed. Reopen Edit world.');tr.abort();return;}
          library.put({...entry,updated:old.result.updated},id);
        };
      }else{
        tr.objectStore('library').put(entry,id);
        prefs.put(id,'active');
      }
      if(change?.initialCast)prefs.add({revision:uid(),cards:change.initialCast},castKey(s.world));
      next={id,...frame.cache};
    }catch(e){failure=e;tr.abort();}
  }
  query.onsuccess=()=>{
    const header=query.result;
    if(change?.reviewName&&(!header||!prior||prior.id!==id||(
       indexed(header)?versions.get(prior)!==header.token:versions.has(prior)||header.savedAt!==prior.savedAt||header.turn!==prior.turn))){
      failure=Error('This scene changed. Scan again to review its latest conversation.');tr.abort();return;
    }
    if((change?.castName||change?.populate)&&(!header||!prior||prior.id!==id||(
       indexed(header)?versions.get(prior)!==header.token:versions.has(prior)||header.savedAt!==prior.savedAt||header.turn!==prior.turn))){
      failure=Error(change.populate?'The scene changed. Reopen it before adding residents.':'This scene has changed. Reopen Edit world.');tr.abort();return;
    }
    if(change?.castName){
      const current=prefs.get(castKey(s.world));
      current.onsuccess=()=>{
        if((current.result?.revision??null)!==change.revision){failure=Error('The defaults changed. Reopen Edit world.');tr.abort();return;}
        // Before shared casts existed, defaults were derived from a scene
        // at read time. Freeze those originals before a scene-only edit.
        if(!current.result)prefs.put({revision:null,cards:initialCards(prior.config)},castKey(s.world));
      };
    }
    if(!header||indexed(header))return write(header);
    const legacy=prefs.get('auto:'+id);
    legacy.onsuccess=()=>write(header,legacy.result);
  };
  try{await done(tr);}catch(e){throw failure||e;}
  lastFrame=next;versions.set(s,next.token);
}
async function readFrames(id,history=false,dialogueOnly=false){
  const db=await openDB(),tx=db.transaction(['scenes','memories','prefs']);
  const records=tx.objectStore('memories'),head=tx.objectStore('scenes').get(id);
  let value,parts,cache;
  head.onsuccess=()=>{
    const header=head.result;
    if(!indexed(header)){
       if(history){
         const legacy=tx.objectStore('prefs').get('auto:'+id);
         legacy.onsuccess=()=>{value=legacy.result||[];};
       }else if(header){
         value=header;
         for(const key of Object.keys(header.people)){
           const q=records.get([id,key]);
           q.onsuccess=()=>Object.assign(header.people[key],q.result||{memories:[],important:[]});
         }
       }
       return;
    }
    if(history){
       const items=records.getAll(recordRange(id));
       items.onsuccess=()=>{parts={frames:header.earlier,items:items.result};};
    }else{
       cache={id,token:header.token,parts:{}};
       for(const [key,version] of Object.entries(header.head)){
          // A read-only review needs the timeline and its speakers, never
          // portrait bytes, town pages, rewinds or other scenes' records.
          if(dialogueOnly&&key!=='core'&&key!=='config'&&!key.startsWith('actor.'))continue;
          const q=records.get([id,key,version]);
          q.onsuccess=()=>{cache.parts[key]=q.result?.data;};
       }
       parts={index:header.head};
    }
  };
  await done(tx);
  if(!parts)return value;
  if(history){
     const items=new Map(parts.items.map(row=>[row.key+'|'+row.version,row.data]));
     return parts.frames.map(index=>joinFrame(index,(key,version)=>items.get(key+'|'+version)));
  }
  if(dialogueOnly){
     const {core,config,...actors}=cache.parts;
     const {name,world,scene,time,turn,phone,log,pending,pendingCheck,invite,exclusiveWith}=JSON.parse(core);
     // Keep this deliberately incomplete view out of the live frame cache.
     // Saving always reopens the complete scene under a revision check.
     const cards=JSON.parse(config.startsWith('v2:')?config.slice(3):config);
     const people=Object.fromEntries(Object.entries(actors).map(([key,v])=>[key.slice(6),JSON.parse(v)]));
     return {id,name,world,scene,time,turn,phone,log,pending,pendingCheck,invite,exclusiveWith,config:cards,people};
  }
  const result=joinFrame(parts.index,key=>cache.parts[key]);
  lastFrame=cache;versions.set(result,cache.token);
  return result;
}
export async function loadStory(id){return readFrames(id);}
export async function readConversations(id){return readFrames(id,false,true);}
export async function erase(id){
  const db=await openDB(),tr=db.transaction(['scenes','library','memories','prefs'],'readwrite');
  const prefs=tr.objectStore('prefs'),active=prefs.get('active');
  active.onsuccess=()=>{if(active.result===id)prefs.delete('active');};
  prefs.delete('auto:'+id);
  const library=tr.objectStore('library'),before=library.get(id);
  library.delete(id);
  const remaining=library.getAll();
  remaining.onsuccess=()=>{
    if(!before.result)return;
    const world=worldId(before.result);
    if(!remaining.result.some(row=>worldId(row)===world))prefs.delete(castKey(world));
  };
  tr.objectStore('scenes').delete(id);
  tr.objectStore('memories').delete(recordRange(id));await done(tr);
  if(lastFrame?.id===id)lastFrame=null;
}
export const saveLimit=96*1024*1024;
const piece=128*1024;
export function exportSave(s,bridge,compact=false){
  const data=JSON.stringify(s,compact?(key,v)=>['placeImages','images','photoSerial','photo'].includes(key)?undefined:
    (key==='portrait'||key==='illustration')&&typeof v==='string'&&v.startsWith('data:image/')?'':v:undefined);
  if(data.length>saveLimit)throw Error('Save exceeds 96 MiB.');
  if(bridge?.beginSave){
    if(!bridge.beginSave(data.length))throw Error('Cannot start a backup. Check your free space.');
    try{
       for(let offset=0;offset<data.length;){
          let end=Math.min(offset+piece,data.length);
          // Java encodes each chunk separately. Never split a character
          // that needs two UTF-16 code units across calls to the bridge.
          const ch=data.charCodeAt(end-1);
          if(ch>=0xd800&&ch<=0xdbff)end--;
          if(!bridge.savePart(data.slice(offset,end)))throw Error('Could not prepare this backup. Check the 96 MiB limit and storage space.');
          offset=end;
       }
       if(!bridge.finishSave())throw Error('Could not finish preparing this backup.');
    }catch(err){bridge.cancelSave();throw err;}
    return;
  }
  const blob=new Blob([data],{type:'application/json'});
  if(blob.size>saveLimit)throw Error('Save exceeds 96 MiB.');
  if(bridge?.exportSave)return bridge.exportSave(data);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='Emberfall-Day-'+(1+Math.floor(s.time/1440))+(compact?'-story':'')+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

import {memoryLimits,pinLimit} from './memory.js';
import {activate,presets,relations,portraitKeys,core,defaultSceneFile} from './settings.js';
import {items,spots,present} from './world.js';
import {dere,routes,dynamics} from './romance.js';
import {openers} from './scenes.js';
import {placeKeys,encounterModes} from './geography.js';
export async function checkpoints(id){
  const points=readStack(await getPref('auto:'+id)||[]);
  return points.length?restoreArt(points,(await loadStory(id)).config):points;
}
export const checkpointList=id=>readRewind(id,null);
export async function checkpointAt(id,pick){
  if(!pick||pick.id!==id)throw Error('Reopen Rewind for this scene.');
  return readRewind(id,pick);
}
async function readRewind(id,pick){
  const db=await openDB(),tx=db.transaction(['scenes','memories','prefs']);
  const head=tx.objectStore('scenes').get(id),records=tx.objectStore('memories'),parts=new Map();
  let legacy,failure;
  const keyOf=(key,version)=>key+'|'+version;
  head.onsuccess=()=>{
    const header=head.result;
    if(!header)return;
    if(!indexed(header)){
      legacy=tx.objectStore('prefs').get('auto:'+id);
      return;
    }
    const cache=lastFrame?.id===id&&lastFrame.token===header.token?lastFrame.parts:null;
    try{
      queueRewind(header,pick,(key,version)=>{
        const ref=keyOf(key,version);
        if(parts.has(ref))return;
        // Reuse only a matching immutable head part. A partial read must
        // never replace the complete cache used by the next save.
        if(cache&&header.head[key]===version)parts.set(ref,cache[key]);
        else{
          const row=records.get([id,key,version]);
          parts.set(ref,undefined);
          row.onsuccess=()=>parts.set(ref,row.result?.data);
        }
      });
    }catch(e){failure=e;tx.abort();}
  };
  try{await done(tx);}catch(e){throw failure||e;}
  const lookup=(key,version)=>{
    const data=parts.get(keyOf(key,version));
    if(data==null)throw Error('Part of this turn is missing. Try another turn or restore a backup.');
    return data;
  };
  return rewindResult(id,head.result,pick,lookup,legacy?.result);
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
  validateDefaultCast(s,valid,checkPic);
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
      valid(keys.includes(e.other)&&e.other!==k&&other?.other===k&&other.place===e.place&&other.time===e.time&&other.status===e.status&&other.subject===e.subject);
      if(e.subject!=null)valid(Number.isSafeInteger(e.subject)&&projectOptions.has(e.subject*10)&&projectOptions.get(e.subject*10).world!=='magic');
      valid(['park','tavern'].includes(placeKind(c,e.place))&&okPlace(e.place)&&Number.isSafeInteger(e.time)&&e.time>=0&&meetingSlots.includes(e.time%1440)&&['planned','kept','missed'].includes(e.status));
    }
    if(loan)valid(keys.includes(loan.other)&&loan.other!==k&&loan.amount===2&&Number.isSafeInteger(loan.time)&&loan.time<=s.time);
    valid(Array.isArray(encounters)&&encounters.every(e=>keys.includes(e.other)&&(!e.place||okPlace(e.place))&&typeof e.outcome==='string'&&(!e.ownLine||typeof e.ownLine==='string')));
    valid([...p.memories,...p.important].every(m=>typeof m.text==='string'));
  }
  valid(Array.isArray(log)&&log.length<=450&&log.every(r=>typeof r.text==='string'&&['you','thought','roll','event','narrator',...keys].includes(r.who)&&(!r.segments||Array.isArray(r.segments)&&r.segments.every(t=>typeof t.text==='string'))));
  valid(sc.guests.concat(sc.focus).every(k=>keys.includes(k))&&Array.isArray(s.journal)&&s.journal.every(m=>(okPlace(m.place)||m.place===null&&typeof m.formerPlace==='string'&&m.formerPlace.length>0&&m.formerPlace.length<100)&&typeof m.text==='string')&&c.player.age>=18);
  if(s.pendingCheck){
    const {title,bonus,dc,turn:t}=s.pendingCheck;
    valid(typeof title==='string'&&Number.isSafeInteger(bonus)&&bonus>=(s.pendingCheck.campaignMove?-10:0)&&bonus<=100&&Number.isSafeInteger(dc)&&dc>=1&&dc<=100&&t&&typeof t.text==='string'&&t.text.length<=2500&&['say','do'].includes(t.mode)&&(!t.target||keys.includes(t.target)));
  }
  if(!core.every(k=>keys.includes(k)))valid(s.quest.free&&s.quest.resolved&&sc.kind!=='letter');
  validateExtras(s,valid,s.defaultCast?.map(card=>inWorld(c,card)));
  validateTowns(s,valid);
  checkPopulation(s,valid);
  checkPastime(s,valid);
  checkPeerLinks(s,valid);
  for(const person of Object.values(c.cast))if(person.week!==undefined)valid(typeof person.week==='string'&&Object.hasOwn(weeks,person.week));
  validateConnections(s,valid);restoreNumbers(s);pruneStrangers(s);
  delete s.pending;delete s.lastReply;activate(c);present(s);return s;
}
