import {add,advance,memory,present,cast} from './world.js';
import {remaining,beginPastime,togglePastime,canJoin,elapsed} from './pastimes.js';
import {knownToPlayer} from './connections.js';

export function watchParty(s,action,target){
 if(/(?:^|\s)(?:alone|by myself|on my own|just me)\b/i.test(action))return [];
 const here=present(s),together=/\b(?:we|together|with me|beside me|all of us)\b/i.test(action);
 return here.filter(id=>{
   if(!canJoin(s,id))return false;
   const p=s.people[id];
   const name=cast[id].name.toLowerCase(),words=action.toLowerCase();
   const named=knownToPlayer(p)&&[name,name.split(' ')[0]].some(v=>{
      const at=words.indexOf('with '+v);
      return at>=0&&!/[\p{L}\p{N}]/u.test(words.charAt(at+v.length+5));
   });
   if(named)return true;
   if(!together)return false;
   const planned=s.scene?.guests.includes(id)||p.arrangements?.some(m=>m.status==='kept'&&m.until>s.time);
   return planned||knownToPlayer(p)&&(id===target||!!p.visit||s.last===id);
 });
}
export function activityCommand(s,cmd){
 if(s.trip||s.invite||s.pendingCheck||s.phone?.active)return false;
 if(cmd.type==='begin'){
   const q=beginPastime(s,cmd,present(s));
   add(s,'event',q.title+' · '+q.duration+' min',{literal:true});
   for(const id of Object.keys(q.companions)){
      memory(s,id,'We started '+q.title+' together.','witnessed');
   }
   if(!cmd.all&&!cmd.minutes)return true;
   cmd={type:cmd.all?'finish':'skip',minutes:cmd.minutes};
 }
 const q=s.pastime;
 if(!q)return false;
 if(['pause','resume'].includes(cmd.type)){
   const paused=cmd.type==='pause';
   if(!togglePastime(s,paused,present(s)))return false;
   add(s,'event',q.title+(paused?' paused':' resumed')+' · '+remaining(s)+' min left',{literal:true});
   return true;
 }
 if(cmd.type==='stop'){
   delete s.pastime;
   add(s,'event','Stopped '+q.title+' · '+elapsed(q,s.time)+' min in',{literal:true});
   return true;
 }
 if(cmd.type==='skip'||cmd.type==='finish'){
    const delta=cmd.type==='finish'?remaining(s):Math.min(cmd.minutes,remaining(s));
    if(!Number.isSafeInteger(delta)||delta<1)return false;
    if(q.paused)togglePastime(s,false,present(s));
    advance(s,delta);
    if(s.pastime)add(s,'event',q.title+' · '+remaining(s)+' min left',{literal:true});
    return true;
 }
 return false;
}
