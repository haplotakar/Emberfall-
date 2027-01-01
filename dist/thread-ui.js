import {panel,btn,choice,esc} from './ui.js';
import {dayTime} from './agenda.js';
import {threadThemes} from './thread-themes.js';
import {currentThread,threadPlace,threadGoal,threadOptions,chooseThread} from './story-threads.js';
import {currentTown,townName} from './locality.js';
const small=t=>'<small>'+esc(t)+'</small>';
export const leadLink=s=>choice('threads','Story leads',threadGoal(s)||'Follow a local event, help someone or take a job.','compass');
export function activeLead(s){
 const q=currentThread(s);
 return q?btn('threads:show:'+q.id,'Current lead','compass','pill'):'';
}
function board(s){
 const current=currentThread(s),h=s.threads,town=currentTown(s),name=townName(s.config,town);
 const visible=(h?.offers||[]).filter(e=>e.town===town&&e!==current);
 panel('Story leads','<h3>'+esc(name)+'</h3>'+
   small('Local reputation · '+(h?.standing?.[town]||0)+' · Up to +3 on local lead checks.')+
   (current?'<h3>In progress</h3>'+choice('threads:show:'+current.id,threadThemes[current.key].title,threadGoal(s),'compass'):'')+
   (visible.length?'<h3>Around town</h3>'+visible.map(e=>choice('threads:show:'+e.id,threadThemes[e.key].title,e.why+' · Until '+dayTime(e.due),'scroll')).join(''):'')+
   (current||visible.length?'':'<p>Look for news tied to people, recent incidents, and places in this town. Open leads expire as game time passes. Your existing scene and quests stay active.</p>')+
   choice('threads:toggle',h?.enabled?'New leads every morning':'Find new leads automatically',h?.enabled?'On · Tap to stop new arrivals.':'Off · Check at 7:45 AM each game day. No AI calls.','clock')+
   (h?.history?.length?'<details class="lifeDetail"><summary>How things turned out</summary>'+
      h.history.map(e=>'<p>'+esc(threadThemes[e.key].title)+small(dayTime(e.end)+' · '+e.outcome)+'</p>').join('')+'</details>':''),
   btn('threads:refresh','Look for leads','search','primary'),'journal');
}
function show(s,id){
 const q=s.threads?.offers.find(e=>e.id===id);if(!q)return board(s);
 const t=threadThemes[q.key],live=currentThread(s),here=q.stage?q.next:q.first;
 const local=threadPlace(s,here);
 const prompt=live===q?
    (s.incident?choice('incident','Resolve the incident first',s.incident.title,'do'):
     s.place===here?threadOptions(s,q).map(([k,label,info])=>choice('threads:play:'+k,label,info,k==='test'?'dice':'compass')).join(''):
      choice('go:'+here,'Travel to '+local,'Time will pass.','map')):
    (live?small('Finish or leave the active lead first.'):btn('threads:start:'+id,'Take this lead','compass','primary'));
 panel(t.title,small('Until '+dayTime(q.due)+' · '+townName(s.config,q.town))+
   '<p>'+esc(q.why)+'</p><div class="hint">'+esc(t.hook)+'</div>'+
   (q.stage?'<p>'+esc(t.clue)+'</p>':'')+
   '<h3>'+esc(live===q?threadGoal(s,q):'First stop · '+local)+'</h3>'+prompt,
   btn('threads:close:'+id,live===q?'Leave lead':'Pass','','secondary')+btn('threads','All leads','journal','secondary'),'threads');
}
export async function threadsAction(s,key,change,send,latest){
 const [,a,n]=key.split(':');
 if(a==='show')return show(s,Number(n));
 if(a==='play'){
   const action=threadOptions(s).find(([k])=>k===n);
   if(action)return send({text:action[1],mode:'do',thread:n});
   return board(s);
 }
 if(['start','refresh','close','toggle'].includes(a)){
   await change(next=>chooseThread(next,Number(n),a),'Story lead');
   if(latest()===s)return;
   if(a==='start')return show(latest(),Number(n));
   return board(latest());
 }
 return board(s);
}
