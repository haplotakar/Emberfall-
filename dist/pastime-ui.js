import {activities,activityOptions,canJoin,elapsed,remaining,participating} from './pastimes.js';
import {activityCommand} from './leisure.js';
import {labelFor} from './connections.js';
import {present,clock} from './world.js';
import {$,esc,btn,choice,icon,panel,sel,toggle,field} from './ui.js';

const note=text=>'<small>'+esc(text)+'</small>';
export function activityBar(s){
 const q=s.pastime;
 if(!q)return '';
 const progress=elapsed(q,s.time);
 return '<button class="activityBar" data-act="pastime" aria-label="Manage activity">'+icon(q.paused?'hourglass':'clock',16)+
    '<b>'+esc(q.title)+'</b><span>'+(q.paused?'Paused · ':'')+progress+' / '+q.duration+' min</span>'+
    icon('chev',16)+'<i style="width:'+100*progress/q.duration+'%"></i></button>';
}
export function activityLink(s){
 const q=s.pastime;
 if(!s.config.atlas)return '';
 return choice('pastime',q?q.title:'Start an activity',q?(q.paused?'Paused · ':'')+remaining(s)+' min left':
     ('movie' in activityOptions(s.config)?'Watch a movie, study or share a meal.':'Watch a performance, train or share a meal.'),'hourglass',icon('chev',16));
}
function editor(s){
 const choices=activityOptions(s.config);
 const kind=Object.keys(choices)[0];
 const list=present(s).filter(id=>canJoin(s,id));
 panel('Start an activity',sel('pastimeKind','Activity',choices,kind)+
    field('pastimeTitle','Title or description (optional)','','maxlength=80')+
    field('pastimeLength','Duration in minutes',activities[kind].minutes,'min=1 max=720 inputmode=numeric','number')+
    '<small id="pastimePace" aria-live="polite"></small>'+
    (list.length?'<h3>Joining you</h3>'+note('Select the people already taking part. Keep their other plans in mind.')+
      list.map(id=>toggle('join_'+id,labelFor(s,id),false)).join(''):note('You can do this on your own.'))+
    note('You can talk as time passes, pause or stop at any time.'),
    btn('pastimeAction:begin','Begin','hourglass','primary'),'wait');
 const fieldKind=$('[data-field=pastimeKind]'),duration=$('[data-field=pastimeLength]');
 const update=()=>{
    const entry=activities[fieldKind.value];
    $('#pastimePace').textContent=entry.pace+' min per exchange · 1 min for a quick aside'+
       (duration.valueAsNumber>=1&&duration.valueAsNumber<=720?' · Ends at '+clock(s.time+duration.valueAsNumber):'');
 };
 fieldKind.onchange=()=>{duration.value=activities[fieldKind.value].minutes;update();};
 duration.oninput=update;update();
}
export function pastimePanel(s){
 const q=s.pastime;
 if(!q)return editor(s);
 const names=Object.keys(q.companions).filter(id=>participating(s,id)).map(id=>labelFor(s,id));
 const action=(k,title,key,style='secondary')=>btn('pastimeAction:'+k,title,key,style);
 panel('Current activity','<section class="censusSummary">'+note(q.paused?'Paused':activities[q.kind].task)+
    '<h3>'+esc(q.title)+'</h3><progress value="'+elapsed(q,s.time)+'" max="'+q.duration+'" aria-label="Activity progress"></progress>'+
    note(elapsed(q,s.time)+' of '+q.duration+' min · '+remaining(s)+' min left')+
    (names.length?note('With '+names.join(', ')):'')+'</section>'+
    note(q.paused?'The story clock still moves. Companions can leave after a short break.':
      'Ends at '+clock(s.time+remaining(s))+' · '+activities[q.kind].pace+' min per exchange. A quick aside takes one minute.')+
    action(q.paused?'resume':'pause',q.paused?'Resume':'Pause','hourglass')+
    (!q.paused&&remaining(s)>10?action('skip','Continue for 10 min','clock'):'')+
    action('finish','Finish remaining '+remaining(s)+' min','check','primary')+
    action('stop','Stop here','close','light'),'','wait');
}
export function controlPastime(next,type){
 const cmd=type==='skip'?{type,minutes:10}:{type};
 if(type==='begin'){
    cmd.kind=$('[data-field=pastimeKind]').value;
    cmd.title=$('[data-field=pastimeTitle]').value.trim();
    cmd.duration=$('[data-field=pastimeLength]').valueAsNumber;
    cmd.participants=[...document.querySelectorAll('.pbody input[data-field^=join_]:checked')].map(el=>el.dataset.field.slice(5));
 }
 return activityCommand(next,cmd);
}
