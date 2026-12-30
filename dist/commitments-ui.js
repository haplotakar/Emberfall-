import {playerRole} from './relationship-titles.js';
import {$,btn,icon,esc,panel,choice,readFields,area,sel,toast} from './ui.js';
import {cast,ids} from './world.js';
import {dayTime} from './agenda.js';
import {addPromise,resolvePromise} from './commitments.js';
import {playerStage} from './connections.js';
import {feelings} from './feelings.js';
import {evidenceLabel} from './knowledge.js';

const short=text=>'<small>'+esc(text)+'</small>';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const kindName={promise:'Promise',idea:'Idea',confidence:'Confidence',call:'Call',text:'Text'};
const via={text:'Text',room:'In person',call:'Phone call',journal:'Journal'};
const rows=(s,id)=>Object.entries(s.people).flatMap(([key,p])=>!id||id===key?(p.promises||[]).map(a=>({id:key,a})):[]);
export function promiseLink(s,id){
 const total=rows(s,id).filter(({a})=>a.status==='open').length;
 return choice('promises'+(id?':'+id:''),'Promises',total?total+' open · Review what you said you’d do.':'Follow up on an idea or a promise.','journal',icon('chev',16));
}
export function heartDetails(s,id){
 const {moods}=feelings(s,id);
 return '<h3>How they feel about you</h3><div class="bondSummary">'+short(playerRole(s,id)||playerStage(s.people[id]))+'</div>'+
   (moods.length?'<h3>On their mind</h3>'+moods.map(m=>'<div class="affect"><b>'+esc(cap(m.mood))+'</b>'+
      short([m.cause,m.detail,dayTime(m.at),m.strength<38?'Fading':''].filter(Boolean).join(' · '))+'</div>').join(''):'');
}
export function knowledgeDetails(s,id){
 const facts=s.people[id].facts||[];
 if(!facts.length)return '';
 return '<details class="lifeDetail evidence"><summary>What they know · '+facts.length+'</summary>'+
    short('Firsthand experiences, confidences and unverified stories stay separate.')+
    facts.map(f=>'<div class="affect">'+short(evidenceLabel(s,f)+' · '+dayTime(f.time)+(f.shareable?f.relayed?' · Shared once':' · Can share':f.privateMatter?' · Private':''))+
      '<p>'+esc(f.text)+'</p></div>').join('')+'</details>';
}
const owner=(id,a)=>a.by==='npc'?cast[id].name:'You';
const heading=(id,a)=>a.kind==='idea'?'Idea with '+cast[id].name:
   a.kind==='confidence'?'Between you and '+cast[id].name:
   a.by==='npc'?owner(id,a)+' to you':'You to '+cast[id].name;
const scheduled=a=>a.scheduledAt?short((a.kind==='call'?'Call':'Text')+' expected · '+dayTime(a.scheduledAt)):'';
function summary(id,a,backTo=''){
 const link='reviewPromise:'+id+':'+a.key+':'+backTo;
 return '<button type="button" class="agendaCard promiseCard" data-act="'+link+'">'+
   '<span class="agendaStatus">'+esc(heading(id,a))+'<span>'+esc(a.status==='open'?kindName[a.kind]:cap(a.status))+'</span></span>'+
   '<b>'+esc(a.text)+'</b>'+scheduled(a)+short((a.restored?'Recovered · ':'')+dayTime(a.time)+' · '+via[a.channel]+(a.privateMatter?' · Private':''))+icon('chev',16)+'</button>';
}
function journal(s,id=''){
 const list=rows(s,id);
 const open=list.filter(x=>x.a.status==='open').sort((a,b)=>b.a.time-a.a.time);
 const closed=list.filter(x=>x.a.status!=='open').sort((a,b)=>b.a.closed-a.a.closed);
 const render=({id:who,a})=>summary(who,a,id);
 const help=ids.length?'Promises and ideas can come up in conversation. Set an exact time and place in Plans.':'Create or meet someone to make a promise.';
 const scroll=list.length>5?'<input class="searchbox" id="promiseSearch" placeholder="Search by person or promise" aria-label="Search promises">':'';
 panel('Promises',short(help)+(id?'<h3>'+esc(cast[id].name)+'</h3>':'')+scroll+
    (open.length?'<div class="promiseList">'+open.map(render).join('')+'</div>':ids.length?'<div class="hint">No open promises yet. Try “I’ll introduce you to my sister sometime.”</div>':'')+
    (closed.length?'<details class="lifeDetail" id="promisePast"><summary>Past promises · '+closed.length+'</summary><div class="promiseList">'+closed.map(render).join('')+'</div></details>':'')+
    short('English dialogue can add entries automatically. Tap one to review it or correct a mistake.'),
    ids.length?btn('newPromise:'+id,'Add a promise','plus','primary'):'',id?'mind:'+id:'journal');
 if(scroll)$('#promiseSearch').oninput=e=>{
   const text=e.target.value.trim().toLowerCase();
   for(const item of document.querySelectorAll('.promiseCard'))item.hidden=!item.textContent.toLowerCase().includes(text);
   if($('#promisePast'))$('#promisePast').open=!!text;
 };
}
function editor(s,id='',a,backTo=''){
 const people=Object.fromEntries(ids.map(key=>[key,cast[key].name]));
 const other=a||id;
 const back=a?'reviewPromise:'+id+':'+a.key+':'+backTo:'promises:'+id;
 panel(a?'Edit promise':'Add a promise',
   (other?'<h3>'+esc(cast[id].name)+'</h3>':sel('person','Who is this with?',people,ids[0]))+
   sel('by','Who said it?',{player:'Me',npc:id?cast[id].name:'The other person'},a?.by||'player')+
   sel('kind','Type',kindName,a?.kind||'promise')+
   area('words','What was said?',a?.text||'','I’ll bring the journal tomorrow.',280)+
   short('Only you and this character will use the entry. This won’t send a message or schedule a meeting.'),
   btn('storePromise:'+id+':'+(a?.key||'')+':'+(a?backTo:id),a?'Save changes':'Save promise','check','primary'),back);
}
function review(s,id,a,backTo){
 const active=a.status==='open',idea=a.kind==='idea',ref=':'+id+':'+a.key+':'+backTo;
 panel(kindName[a.kind],'<h3>'+esc(heading(id,a))+'</h3><p>'+esc(a.text)+'</p>'+scheduled(a)+
    short([via[a.channel],dayTime(a.time),a.privateMatter?'Private':'',a.closed!=null?cap(a.status)+' · '+dayTime(a.closed):''].filter(Boolean).join(' · '))+
    (a.messageKey&&s.phone?.book.some(m=>m.key===a.messageKey&&m.id===id&&m.tag==='text')?
      choice('sms:'+id+':'+a.messageKey,'View original text','Open the highlighted message in your private thread.','message',icon('chev',16)):'')+
   (active?short(idea?'An idea carries no obligation.':'Mark what happened in your story. A promise kept or broken can affect feelings and trust.')+
       choice('finishPromise'+ref+':kept',idea?'We did this':'Mark kept','', 'check')+
       (idea?'':choice('finishPromise'+ref+':broken','Mark broken','','close'))+
       choice('finishPromise'+ref+':released',idea?'Let it go':'Release the promise','No penalty to either of you.','back')+
       choice('editPromise'+ref,'Edit entry','Correct the wording or the speaker.','edit')+
       choice('finishPromise'+ref+':remove','Remove a mistake','Leaves the original conversation intact.','close'):''),
    '', 'promises:'+backTo);
}
export async function promisesAction(s,key,storyChoice,latest){
 const [action,id,number,backTo='',resolution]=key.split(':');
 if(id&&!Object.hasOwn(s.people,id))return;
 if(action==='promises')return journal(s,id);
 if(action==='newPromise'&&ids.length)return editor(s,id);
 const a=s.people[id]?.promises?.find(p=>p.key===Number(number));
 if(action==='reviewPromise'&&a)return review(s,id,a,backTo);
 if(action==='editPromise'&&a?.status==='open')return editor(s,id,a,backTo);
 if(action==='finishPromise'&&a){
    await storyChoice(next=>resolvePromise(next,id,a.key,resolution));
 }else if(action==='storePromise'){
    const o={};readFields($('#panel'),o);
    if(!o.words)return toast('Write down what was said first.');
    await storyChoice(next=>{
       const who=id||o.person,person=next.people[who];
       if(number&&!a)return false;
       const before=a&&person.promises.find(x=>x.key===a.key);
       if(before&&!resolvePromise(next,id,a.key,'remove'))return false;
       const item=addPromise(next,who,{text:o.words,kind:o.kind,by:o.by,time:before?.time??next.time,channel:before?.channel||'journal'});
       if(item&&before?.messageKey)item.messageKey=before.messageKey;
       if(!item)throw Error('That promise is already open, or the list is full. Review existing promises first.');
    });
 }else return;
 if(!$('#panel').open)journal(latest(),backTo);
}
