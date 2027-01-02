import {$,esc,icon,close,panel,toast,opts} from './ui.js';
import {dayTime} from './agenda.js';
import {readingMark,positionLine,transcriptRendered} from './keyboard.js';
import {windowSize,windowStart,followRow,sceneLines,matches} from './transcript.js';

// Only the currently displayed scene owns a reading position or search.
// Nothing here is part of a save, character memory or prompt.
let view,request,filter;
export function resetReading(){
 view=request=filter=null;
 transcriptRendered(true);
 const bar=$('#reading');
 bar.hidden=true;
 bar.replaceChildren();
}
const nav=(key,title,image='',extra='')=>'<button type="button" data-history="'+key+'" '+extra+'>'+
 (image?icon(image,17):'')+esc(title)+'</button>';
const edge=story=>story.scrollHeight-story.scrollTop-story.clientHeight;

export function beginReading(s,scroll,ringing,busy){
 const story=$('#story');
 if(view?.id!==s.id||ringing)resetReading();
 const intent=request;request=null;
 const end=!view||!!intent?.latest||!intent&&scroll&&view.end===view.rows.length&&edge(story)<28;
 const mark=!end&&!intent?readingMark(story):null;
 let start=windowStart(s.log.length),index=-1,match;
 if(intent?.target!=null){
   index=intent.target;
   start=windowStart(s.log.length,intent.start??index-12);
   if(intent.part!=null)match={index,part:intent.part};
 }else if(!end){
   index=mark?followRow(s.log,view.rows,mark.index):-1;
   if(index<0&&mark){
     // If the oldest visible line expired, keep the next surviving one.
     const following=view.rows.slice(mark.index+1,view.end).find(row=>s.log.includes(row));
     if(following)index=s.log.indexOf(following);
   }
   if(index>=0)start=windowStart(s.log.length,index-(mark.index-view.start));
   else if(view.end!==view.rows.length)start=windowStart(s.log.length,view.start);
   if(view.match){
     const old=followRow(s.log,view.rows,view.match.index);
     if(old>=start&&old<start+windowSize)match={...view.match,index:old};
   }
 }
 const arrived=view?.busy&&!busy&&s.log[s.lastReply?.index]?.text;
 const unseen=!end&&!!(view?.unseen||arrived);
 const next={id:s.id,rows:s.log.slice(),start,end:Math.min(s.log.length,start+windowSize),match,busy,unseen};
 const old=story.scrollTop;
 view=ringing?null:next;
 return {...next,index,offset:mark?.offset??10,old,endFollow:end,jump:!!intent};
}

export function transcriptWindow(frame,render){
 const {rows,start,end}=frame;
 let html=start?'<div class="historyPaging">'+nav('earlier','Earlier messages','back')+nav('find','Find','search')+'</div>':'';
 for(let i=start;i<end;i++){
   // Keep the original row object and absolute index for receipt, purchase,
   // retry and wardrobe actions. No wrapper or duplicate element IDs.
   html+=render(rows[i],i).replace(/^<([a-z]+)\b/,'<$1 data-log="'+i+'"');
 }
 if(end<rows.length)html+='<div class="historyPaging">'+nav('newer','Newer messages','chev')+nav('latest','Latest','down')+'</div>';
 return html;
}
const range=view=>(view.start+1)+'–'+view.end+' / '+view.rows.length;
function updateBar(story){
 const bar=$('#reading');
 if(!view)return;
 const more=view.end<view.rows.length;
 if(view.unseen&&!more&&edge(story)<28){
    view.unseen=false;
    bar.querySelector('span').textContent=range(view);
 }
 const show=more||!!view.match||view.unseen||view.rows.length>windowSize&&edge(story)>135;
 if(bar.hidden===show)bar.hidden=!show;
}
export function bindReading(){
 const story=$('#story');
 story.addEventListener('scroll',()=>updateBar(story),{passive:true});
}
export function finishReading(frame){
 const story=$('#story'),bar=$('#reading');
 const {rows,end,index,offset,match,endFollow,jump,old}=frame;
 const more=end<rows.length;
 bar.innerHTML=view?nav('find',filter?.phrase||filter?.who?'Results':'Find','search')+
   '<span role="status">'+(frame.unseen?'New reply':range(frame))+'</span>'+nav('latest','Latest','down'):'';
 bar.hidden=!view||!(more||match);
 story.toggleAttribute('data-windowed',rows.length>windowSize||!!match);
 const line=i=>story.querySelector('[data-log="'+i+'"]');
 let highlight=match&&line(match.index);
 if(highlight){
   highlight=highlight.querySelectorAll('.message')[match.part]||highlight;
   highlight.classList.add('foundLine');
 }
 if(endFollow)story.scrollTop=story.scrollHeight;
 else{
   const target=jump&&highlight||line(index);
   if(target)positionLine(story,target,offset);
   else story.scrollTop=jump?0:old;
 }
 updateBar(story);
 transcriptRendered(endFollow);
 if(endFollow&&document.fonts?.status==='loading'){
   const row=story.lastElementChild,top=story.scrollTop;
   document.fonts.ready.then(()=>{
     if(story.lastElementChild===row&&Math.abs(story.scrollTop-top)<2)story.scrollTop=story.scrollHeight;
   });
 }
}
export function historyAction(key,s,busy,draw){
 if(!view||view.id!==s.id)return;
 if(key==='find')return findScene(s,busy,draw);
 if(key==='latest')request={latest:true};
 else if(key==='earlier'){
    // Keep one line of overlap at the page boundary.
    const start=windowStart(s.log.length,view.start-windowSize+1);
    request={start,target:Math.max(start,view.start-1)};
 }else if(key==='newer'){
    request={start:windowStart(s.log.length,view.end-1),target:view.end-1};
 }else return;
 draw();
}

const pageLength=10;
function resultButton(row,i){
 const words=esc(row.lead)+(row.match?'<mark>'+esc(row.match)+'</mark>':'')+esc(row.tail);
 return '<button class="historyHit" type="button" data-result="'+i+'"><span>'+
    '<b>'+esc(row.name)+'</b><small>'+(row.call?'Call · ':'')+esc(dayTime(row.time))+'</small>'+
    '</span><span>'+words+'</span></button>';
}
export function findScene(s,busy,draw,fromMenu=false){
 const lines=sceneLines(s,busy);
 const names=Object.fromEntries(lines.map(r=>[r.who,r.name]));
 const previous=view?.id===s.id&&filter;
 filter={phrase:previous?.phrase||'',who:Object.hasOwn(names,previous?.who)?previous.who:'',page:previous?.page||0};
 panel('Find in scene','<div class="historyFields"><label class="field">Words or phrase'+
   '<input type="search" id="sceneQuery" placeholder="Search messages…" maxlength="160" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(filter.phrase)+'"></label>'+
   '<label class="field">Speaker<select id="sceneSpeaker">'+opts({'':'Everyone',...names},filter.who)+'</select></label></div>'+
   '<small class="scopeNote">Scene and call lines only. Private thoughts and phone messages stay out of results.</small>'+
   '<div id="matchCount" role="status"></div><div id="historyMatches"></div>','',fromMenu?'actions':'');
 const input=$('#sceneQuery'),speaker=$('#sceneSpeaker'),results=$('#historyMatches'),body=$('.pbody');
 const initial=s.log.slice();
 let found=[];
 function list(){
   const last=Math.max(0,Math.ceil(found.length/pageLength)-1);
   filter.page=Math.min(last,Math.max(0,filter.page));
   const i=filter.page*pageLength;
   $('#matchCount').textContent=found.length?found.length+' match'+(found.length===1?'':'es')+' · Newest first':'No matches. Try a different phrase or speaker.';
   results.innerHTML=found.slice(i,i+pageLength).map((r,n)=>resultButton(r,i+n)).join('')+
    (last?'<div class="historyPaging"><button type="button" data-step="-1" '+(i?'':'disabled')+'>Newer</button><span>'+
       (filter.page+1)+' / '+(last+1)+'</span><button type="button" data-step="1" '+(filter.page<last?'':'disabled')+'>Older</button></div>':'');
   body.scrollTop=0;
 }
 function search(reset){
   if(reset)filter.page=0;
   filter.phrase=input.value;filter.who=speaker.value;
   found=matches(lines,filter.who,filter.phrase);
   list();
 }
 input.oninput=speaker.onchange=()=>search(true);
 results.onclick=e=>{
   const button=e.target.closest('button');
   if(!button)return;
   if(button.dataset.step){filter.page+=Number(button.dataset.step);list();return;}
   const hit=found[Number(button.dataset.result)];
   if(!hit)return;
   const index=followRow(s.log,initial,hit.index);
   close();
   if(view?.id!==s.id||index<0)return toast('That line is no longer in the scene.');
   request={target:index,part:hit.part};
   draw();
 };
 search(false);
}
