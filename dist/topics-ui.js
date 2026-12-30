import {contactTitle} from './relationship-titles.js';
import {$,esc,btn,choice,icon,panel,sel,toast} from './ui.js';
import {topics,questions,groups} from './relationship-topics.js';
import {questionState,blocker,pendingQuestion,topicCondition} from './relationship-rules.js';
import {majorReasons,relationshipHealth,recordBreach,addressBreach} from './relationship-health.js';
import {responses} from './agreements.js';
import {dayTime} from './agenda.js';
import {bondNames} from './bonds.js';

const small=t=>'<small>'+esc(t)+'</small>';
export const drafts={yes:'Yes.',no:'No.',later:'Not now.',counter:'How about '};
export function replyChoices(s,id,channel){
 if(!id)return '';
 const open=pendingQuestion(s,id);
 if(!open||open.channel!==channel)return '';
 const labels={yes:'Yes',no:'No',later:'Not now',counter:'Another idea'};
 return Object.entries(labels).map(([key,label])=>btn('replyChoice:'+id+':'+open.key+':'+channel+':'+key,label,'','pill')).join('');
}
export function draftChoice(s,id,key,channel,kind){
 const open=pendingQuestion(s,id);
 if(!open||open.key!==key||open.channel!==channel||!Object.hasOwn(drafts,kind))return;
 return (open.paused?'About your question, ':'')+drafts[kind];
}
export function topicLink(s,id){
 const p=s.people[id],open=pendingQuestion(s,id);
 const count=p.relationshipTalk?.history.length||0;
 return choice('questionsFor:'+id,'Relationship questions',
    open?'Waiting for your answer · '+topics.get(open.key).title:
    count?count+' answered · Review choices and boundaries.':'Browse '+questions.length+' questions and when they can come up.','chat',icon('chev',16));
}
function renderQuestion(q,record,reason){
 return '<details class="decisionEntry"><summary>'+small(q.category)+'<b>'+esc(q.title)+'</b>'+
    small(record?responses[record.status]+' · '+dayTime(record.at):reason?'Requires · '+reason:'Can come up')+'</summary>'+
    '<p>“'+esc(q.example)+'”</p>'+small(topicCondition(q))+
    (record?small((record.source==='player'?'Your reply':'You asked')+' · '+record.words):'')+'</details>';
}
export function topicsPanel(s,id){
 const p=s.people[id],state=questionState(s,id),open=pendingQuestion(s,id);
 const health=relationshipHealth(s,id),answers=p.relationshipTalk?.answers||{};
 const options={all:'All categories',...Object.fromEntries([...groups.keys()].map(k=>[k,k]))};
 const current=open?'<div class="hint"><b>Waiting for your answer</b><p>'+esc(open.text)+'</p>'+
    small('Answer in the same conversation. Suggested answers fill a draft. You can write your own.')+'</div>':'';
 const cause=health.discuss?small('Unresolved · '+health.cause+'. '+(health.serious?'A serious discussion is possible.':'They may want to talk it through.')):'';
 panel('Relationship questions','<h3>'+esc(s.config.cast[id].name)+' · '+esc(state.mode==='partner'?contactTitle(s,id)||bondNames[state.mode]:bondNames[state.mode])+'</h3>'+
    current+small('Examples of what they might ask. Their own words will vary. Reading this list never changes the story.')+
    (state.mode==='partner'?cause+choice('majorEvent:'+id,p.breach?'Review a serious event':'Record a serious event',
     p.breach?majorReasons[p.breach.kind]:'Only for something that happened and they know about.','journal',icon('chev',16)):'')+
    '<div class="recallTools"><input id="findTopic" class="searchbox" type="search" placeholder="Find a question" aria-label="Find a question">'+
    sel('topicCategory','Category',options,'all')+
    '<div id="topicTabs" class="pills">'+Object.entries({all:'All',possible:'Possible now',answered:'Answered'}).map(([k,v])=>
       '<button type="button" data-topics="'+k+'">'+v+'</button>').join('')+'</div></div>'+
    '<small id="topicCount" role="status"></small><div id="questionRows"></div>',
    '','decisions:'+id);
 const tabs=$('#topicTabs'),input=$('#findTopic'),category=$('[data-field=topicCategory]'),list=$('#questionRows');
 let view='all',limit=16;
 function render(){
    const word=input.value.toLowerCase().trim();
    for(const b of tabs.querySelectorAll('button')){
       b.classList.toggle('active',view===b.dataset.topics);
       b.setAttribute('aria-pressed',String(view===b.dataset.topics));
    }
    const rows=view==='answered'?(p.relationshipTalk?.history||[]).map(record=>({q:topics.get(record.key),record})):
       questions.map(q=>({q,record:answers[q.key],reason:blocker(state,q)}));
    const filtered=rows.filter(({q,record,reason})=>(category.value==='all'||category.value===q.category)&&
       (view!=='possible'||!reason)&&(!word||[q.title,q.example,q.category,record?.words].join(' ').toLowerCase().includes(word)));
    $('#topicCount').textContent=filtered.length+' '+(view==='answered'?'answers':'questions');
    list.innerHTML=(filtered.slice(0,limit).map(({q,record,reason})=>renderQuestion(q,record,reason)).join('')||
       small('No matches yet. Try another filter.'))+
       (filtered.length>limit?'<button id="moreTopics" class="secondary" type="button">Show more</button>':'');
 }
 input.oninput=category.onchange=()=>{limit=16;render();};
 tabs.onclick=e=>{const b=e.target.closest('[data-topics]');if(b){view=b.dataset.topics;limit=16;render();}};
 list.onclick=e=>{if(e.target.closest('#moreTopics')){limit+=16;render();}};
 render();
}
export async function majorEvent(s,id,action,storyChoice,latest){
 const p=s.people[id];
 if(!p?.dating)return;
 const current=p.breach;
 if(action==='majorEvent'){
    const options={...majorReasons};
    if(s.exclusiveWith!==id)delete options.exclusive;
    panel('Serious event','<h3>'+esc(s.config.cast[id].name)+'</h3>'+
      (current?'<p>'+esc(majorReasons[current.kind])+'</p>'+small(dayTime(current.at))+
         '<p>Mark this as addressed if you’ve dealt with it together. Their memory of what happened remains.</p>':
         sel('breach','What did they learn?',options,Object.keys(options)[0])+
         '<p>Only record an event they personally know about. A serious conversation becomes possible immediately. Neither of you has agreed to separate.</p>'),
      btn((current?'addressIssue:':'recordIssue:')+id,current?'Mark addressed':'They know this happened','check','primary'),'questionsFor:'+id);
    return;
 }
 const kind=$('[data-field=breach]')?.value;
 if(action==='recordIssue'&&!kind)return toast('Choose what happened first.');
 await storyChoice(next=>action==='recordIssue'?recordBreach(next,id,kind):addressBreach(next,id));
 if(!$('#panel').open)topicsPanel(latest(),id);
}

