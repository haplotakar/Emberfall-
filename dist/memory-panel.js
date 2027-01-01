import {albumLink} from './life-story-ui.js';
import {memoryText,playerName} from './memory-names.js';
import {titleFor} from './relationship-titles.js';
import {labelFor,displayFor,playerStage} from './connections.js';
import {peerStages} from './population.js';
import {$,esc,panel,icon,toast,choice} from './ui.js';
import {day,clock,spots,cast,activity} from './world.js';
import {portrait} from './screen.js';
import {fold,formatMoney} from './regions.js';
import {decisionLink} from './decisions-ui.js';
import {heartDetails,knowledgeDetails,promiseLink} from './commitments-ui.js';
import {planNotes} from './plans.js';
import {actorRoom,locationLabel} from './rooms.js';
import {socialNotes} from './social.js';
import {remembered,togglePin,memoryLimits} from './memory.js';

export function memoryPanel(s,id,commit){
 const c=cast[id],p=s.people[id],l=p.life;
 const [,now,task,why]=activity(id,s.time,s);
 const commitments=[...planNotes(s,id),...socialNotes(s,id)],limits=memoryLimits(c);
 const location=now?locationLabel(s,now,actorRoom(s,id,s.time,now)):'Away';
 const lines=Object.entries(l.connections||{}).sort(([,a],[,b])=>b.at-a.at);
 const heading='<div class="recollectTitle">'+portrait(c)+'<div><b>'+esc(location)+'</b><small>'+esc(task)+'</small></div></div>';
 const details='<details class="lifeDetail"><summary>Daily life and relationships</summary>'+
    '<p>'+esc(displayFor(s,why)||'Invited to this scene.')+'</p><p>'+esc(c.personality)+'</p>'+
    '<small>'+esc([c.dere,c.style,playerStage(p,c)].join(' · '))+'</small>'+
    heartDetails(s,id)+
    '<small>Energy '+esc(l.energy)+' · Savings '+esc(formatMoney(s.config,l.money))+'</small>'+
    (lines.length?'<h3>Connections</h3>'+lines.map(([k,n])=>'<small>'+esc(labelFor(s,k))+' · '+esc(n.stage<5&&p.castTies?.[k]?.label||titleFor(peerStages[n.stage],s.config.cast[k])||peerStages[n.stage])+'</small>').join(''):'')+'</details>';
 const filters={any:'All',pinned:'Pinned',important:'Important',private:'Private',overheard:'Overheard',archived:'Older'};
 panel(labelFor(s,id)+' · Memory',heading+
    '<small class="memoryCapacity">'+(c.mainCharacter?'Main character':'Supporting character')+' · '+limits.recent+' recent · '+limits.important.toLocaleString('en-US')+' important · '+limits.older.toLocaleString('en-US')+' older</small>'+
    (p.lastRecall?'<small>Last AI memory search · '+(p.lastRecall.matches?p.lastRecall.matches+' possible matches':'no match')+' · Day '+day(p.lastRecall.time)+'</small>':'')+
    '<small>Director view. Your character won’t learn these details by reading them here.</small>'+albumLink(s,id)+
    (commitments.length?'<div class="hint"><b>Plans and promises</b>'+commitments.map(line=>'<div>'+esc(line)+'</div>').join('')+'</div>':'')+
    details+choice('background:'+id+':memory','Shared past','Years known and memories from before Day 1.','hourglass',icon('chev',17))+knowledgeDetails(s,id)+decisionLink(s,id)+promiseLink(s,id)+'<div class="recallTools"><h3>Recollections</h3><small>Pins keep a memory in this person’s dialogue, including requests sent to a connected model.</small>'+
    '<input id="findRecall" class="searchbox" type="search" autocomplete="off" placeholder="Search memories and places" aria-label="Search memories and places">'+
    '<div class="pills" id="recallFilters">'+Object.entries(filters).map(([k,label])=>'<button type="button" data-scope="'+k+'">'+label+'</button>').join('')+'</div></div>'+
    '<small id="recallCount" role="status"></small><div id="recallNotes"></div>','','who:'+id);
 let scope='any',limit=20,rows=[];
 const rail=$('#recallFilters'),results=$('#recallNotes'),search=$('#findRecall');
 const name=playerName(s),display=m=>memoryText(m,name);
 const place=m=>m.formerPlace||m.place&&spots[m.place]?.name||'';
 function render(){
   const query=fold(search.value),all=remembered(p).sort((a,b)=>Number(b.pinned)-Number(a.pinned));
   rows=all.filter(({m,pinned,important,archived})=>(scope==='any'||(scope==='pinned'?pinned:scope==='important'?important:scope==='archived'?archived:scope===m.kind))&&
     (!query||fold([display(m),place(m),'Day '+day(m.time),clock(m.time)].join(' ')).includes(query)));
   for(const b of rail.children){
     const on=b.dataset.scope===scope;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
   }
   $('#recallCount').textContent=rows.length+' '+(rows.length===1?'memory':'memories')+' · '+(p.pins?.length||0)+' of '+limits.pins+' pinned';
   results.innerHTML=rows.slice(0,limit).map(({m,pinned,important},i)=>{
     const labels=['Day '+day(m.time),clock(m.time),{private:'Private',overheard:'Overheard',archived:'Older',important:'Important',witnessed:important?'Important':'Witnessed'}[m.kind]||'Remembered'].filter(Boolean);
     return '<article class="recollection'+(pinned?' isKept':'')+'"><div><small>'+esc(labels.join(' · '))+'</small><p>'+esc(display(m))+'</p>'+
       (place(m)?'<small class="recallWhere">'+icon('pin',14)+esc(place(m))+'</small>':'')+'</div>'+
       '<button type="button" class="ib" data-remember="'+i+'" aria-label="'+(pinned?'Unpin memory':'Pin memory')+'" aria-pressed="'+pinned+'">'+icon('bookmark',20)+'</button></article>';
   }).join('')||(all.length?'<small>No matching memories. Try another filter or search.</small>':'<small>Shared experiences will appear here.</small>');
   if(rows.length>limit)results.insertAdjacentHTML('beforeend','<button type="button" class="secondary" id="moreRecall">Show earlier memories</button>');
 }
 search.oninput=()=>{limit=20;render();};
 rail.onclick=e=>{const b=e.target.closest('[data-scope]');if(b){scope=b.dataset.scope;limit=20;render();}};
 results.onclick=async e=>{
   if(e.target.closest('#moreRecall')){limit+=20;render();return;}
   const b=e.target.closest('[data-remember]');if(!b)return;
   try{
     const m=rows[+b.dataset.remember].m,added=togglePin(p,m,c);
     render();
     const index=rows.findIndex(r=>r.m.time===m.time&&r.m.text===m.text);
     results.querySelector('[data-remember="'+index+'"]')?.focus({preventScroll:true});
     toast(added?'Pinned for '+labelFor(s,id)+'.':'Memory unpinned.');
     await commit();
   }catch(error){toast(error.message);}
 };
 render();
}
