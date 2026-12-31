import {$,choice,btn,panel,esc} from './ui.js';
import {add,memory,note} from './world.js';
import {confirmRelationship} from './agreements.js';
import {labelFor} from './connections.js';
import {dayTime} from './agenda.js';
import {canRecord,pastRelationship,sameFinding} from './relationship-history.js';
import {titleFor} from './relationship-titles.js';

const previews=new WeakMap();
export function relationshipControl(s,id){
 if(!canRecord(s,id))return '';
 const found=pastRelationship(s,id);
 return (found?btn('reviewHistory:'+id,'Review past conversation','heart','recordBond'):'')+
   btn('recordRelationship:'+id,'Record relationship',found?'edit':'heart',found?'light bondManual':'recordBond');
}
export function relationshipChip(s,row){
 if(!s.people[row.who])return '';
 const text=row.relationshipChange==='dating'?'Started dating':row.relationshipChange==='feelings'?'Confessed feelings':'';
 return text?btn('who:'+row.who,text,'heart','placeChip planChip datingChip'):'';
}
export function relationshipPanel(s,id){
 if(!canRecord(s,id))return;
 const name=labelFor(s,id),title=titleFor('Dating',s.config.cast[id]).toLowerCase();
 const back='who:'+id;
 panel('Record relationship',
    '<h3>What happened with '+esc(name)+'?</h3><p>Use this if the game missed a moment in this story. Choose only what already happened.</p>'+
    choice('recordDating:'+id,'We agreed to date',name+' becomes your '+title+'. Choose this only if you both said yes.','heart')+
    (s.people[id].loveDeclaredAt!=null?'':choice('recordFeelings:'+id,'They confessed feelings',name+' told you they were in love with you. You haven’t agreed to date.','chat'))+
    '<p>This updates this scene and their memory. It won’t send a message or change your default cast. You can undo it with Rewind.</p>',
    btn(back,'Keep current status','','secondary'),back);
}
export function recordRelationship(s,id,kind,evidence){
 if(!canRecord(s,id)||evidence&&(kind!==evidence.kind||!sameFinding(evidence,pastRelationship(s,id))))return false;
 if(!confirmRelationship(s,id,kind,evidence))return false;
 const title=titleFor('Dating',s.config.cast[id]).toLowerCase();
 const name=labelFor(s,id),who=s.people[id].knownName||'you';
 const dating=kind==='dating';
 const fact=dating?name+' is now your '+title+'.':name+' told you they were in love with you.';
 // This is a director correction, never a line of speech, a generated
 // answer, a public announcement or a message sent to other characters.
 note(s,fact);
 const confession='I told '+who+' I was in love with them.';
 const agreement='I agreed to start dating '+who+'.';
 const detail=dating?(evidence?.love?confession+' ':'')+agreement:confession;
 const at=evidence?.answer?.at??evidence?.love?.at;
 memory(s,id,at==null?detail:dayTime(at)+' · '+detail,'private',null);
 add(s,'event',fact,{literal:true});
 return true;
}
export const findingLabel=f=>f.answer?f.love?'Confession and dating agreement':'Dating agreement':'Confession';
export const confirmLabel=f=>f.answer?'Confirm dating':'Confirm confession';
export function reviewBody(f){
 // A single line can carry a confession and an offer or an answer.
 const lines=[f.offer,f.answer].filter(Boolean);
 if(f.love&&!lines.some(r=>r.at===f.love.at&&r.who===f.love.who&&r.text===f.love.text))lines.unshift(f.love);
 lines.sort((a,b)=>a.at-b.at);
 const label={room:'In person',call:'Call',text:'Text'};
 return '<div class="bondEvidence"><small>'+esc(f.title)+' · '+esc(f.sceneTitle)+'</small><h3>'+esc(findingLabel(f))+'</h3>'+
    lines.map(r=>'<blockquote'+(r.who==='player'?' class="yourWords"':'')+'><b>'+esc(r.who==='npc'?f.name:f.player)+'</b>'+
       '<small>'+esc(dayTime(r.at))+' · '+label[r.channel]+'</small><p>'+esc(r.text)+'</p></blockquote>').join('')+
    '<p>'+(f.answer?'Confirm only if you both agreed to start dating.'+(f.love?' This also records the confession.':''):'This records their feelings. You stay free to decide whether to date.')+
    ' Only this scene changes. You can use Rewind to go back.</p></div>';
}
export function reviewHistory(s,id){
 const f=pastRelationship(s,id);
 if(!f)return relationshipPanel(s,id);
 const back='who:'+id;
 panel(f.name,reviewBody(f),btn(back,'Keep unchanged','','light')+btn('confirmHistory:'+id,confirmLabel(f),'heart','primary'),back);
 previews.set($('.bondEvidence'),f);
}
export function confirmHistory(s,id){
 const f=previews.get($('.bondEvidence'));
 return !!f&&recordRelationship(s,id,f.kind,f);
}
