// A saved setup is a recipe, not a second person. Once it creates a
// character we keep the scene ID, and never silently substitute a copy.
import {areas,areaKey} from './rooms.js';
import {incidentKinds,allowedIncident,threatLevels} from './incident-catalog.js';
import {placeKeys} from './map.js';
import {add} from './world.js';
export const ideaLimit=24;
export const ideaBy=(s,key)=>s.incidentIdeas?.find(e=>e.key===+key);
const limits={title:52,hook:450,role:48,goal:280,name:48,outcome:240,setback:240,task:48};
const optional={firstLine:320,firstMotion:240};
const clean=(t,n)=>String(t||'').trim().replace(/\s+/g,' ').slice(0,n);
export const ideaTitle=e=>e.opts.title||incidentKinds[e.kind].title;
const validOptions=(o,actor)=>o&&typeof o==='object'&&!Array.isArray(o)&&
   ['','Female','Male'].includes(o.gender)&&Object.hasOwn(threatLevels,o.level)&&
   Object.entries(optional).every(([key,n])=>o[key]==null||typeof o[key]==='string'&&o[key].length<=n)&&
   (['new','narrator'].includes(o.actor)||actor(o.actor))&&Object.entries(limits).every(([key,n])=>typeof o[key]==='string'&&o[key].length<=n)&&!!o.hook.trim();
export function validIdeas(s,actor,place){
 const list=s.incidentIdeas;
 if(list==null)return true;
 return Array.isArray(list)&&list.length<=ideaLimit&&list.every(e=>e&&Number.isInteger(e.key)&&e.key>0&&e.key<=ideaLimit&&
    Object.hasOwn(incidentKinds,e.kind)&&validOptions(e.opts,actor)&&(!e.trigger||place(e.trigger.place)&&
      areas(s,e.trigger.place).some(([k])=>k===e.trigger.room)))&&new Set(list.map(e=>e.key)).size===list.length;
}
export function saveIdea(s,kind,opts,key){
 if(!allowedIncident(s.config,kind))throw Error('Choose a situation for this world.');
 const template=incidentKinds[kind],existing=ideaBy(s,key);
 const list=s.incidentIdeas??=[];
 if(key&&!existing)throw Error('This setup is no longer here.');
 if(!existing&&list.length>=ideaLimit)throw Error('Remove a saved incident to make room for this one.');
 const o={actor:template.role?opts.actor||'new':'narrator',gender:opts.gender||'',level:opts.level||'normal'};
 for(const [k,n] of Object.entries(limits))o[k]=clean(opts[k],n);
 if(template.role)for(const [k,n] of Object.entries(optional))if(opts[k])o[k]=clean(opts[k],n);
 if(!o.hook)o.hook=template.hook;
 if(!o.hook)throw Error('Describe what happens at the beginning.');
 if(!validOptions(o,id=>Object.hasOwn(s.people,id)))throw Error('Check the character and pressure settings.');
 if(existing){existing.opts=o;return existing;}
 let id=1;while(ideaBy(s,id))id++;
 const e={kind,opts:o,key:id};
 list.unshift(e);
 return e;
}
export function forgetIdea(s,key){
 const e=ideaBy(s,key);
 if(!e)throw Error('This setup is no longer here.');
 s.incidentIdeas.splice(s.incidentIdeas.indexOf(e),1);
}
export function planIncident(s,key,place,room='main'){
 const e=ideaBy(s,key);
 if(!e)throw Error('Choose a saved incident.');
 if(!place){delete e.trigger;return;}
 if(!placeKeys(s.config).includes(place)||!areas(s,place).some(([id])=>id===room))throw Error('Choose a place and a room.');
 if(s.incidentIdeas.some(item=>item!==e&&item.trigger?.place===place&&item.trigger.room===room))
   throw Error('Another incident is already set for this room. Choose a different room or clear that trigger first.');
 e.trigger={place,room};
}
export function runIdea(s,key,begin,automatic=false){
 const e=ideaBy(s,key);
 if(!e)throw Error('This setup is no longer here.');
 const x=begin(s,e.kind,{...e.opts,automatic});
 if(x.actor&&e.opts.actor==='new')e.opts.actor=x.actor;
 delete e.trigger;
 return x;
}
export function stagedArrival(s,begin){
 const e=s.incidentIdeas?.find(e=>e.trigger?.place===s.place&&e.trigger.room===areaKey(s));
 if(!e)return false;
 try{
   runIdea(s,e.key,begin,true);
 }catch(error){
   // An unavailable actor or a full cast must never block travel.
   add(s,'event','Saved incident is waiting. '+error.message,{literal:true});
 }
 return true;
}
