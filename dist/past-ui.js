import {$,btn,ib,icon,esc,field,area,sel,panel,panelAlert,choice} from './ui.js';
import {portrait} from './screen.js';
import {checkPast,checkYears,pastLabel,generatePast,maxEvents,yearLimit,before,eventText} from './shared-past.js';
import {knownToPlayer,playerStage} from './connections.js';
import {titleFor} from './relationship-titles.js';
import {kin} from './cast-links.js';
import {snapshot} from './snapshot.js';

const hint=text=>'<small>'+esc(text)+'</small>';
const named=(a,b)=>'<div class="tieFaces">'+[a,b].map(c=>'<div>'+portrait(c)+'<b>'+esc(c.name)+'</b>'+hint('Age '+c.age)+'</div>').join('<span class="tieThread"><i></i></span>')+'</div>';
export const pastButton=(act,past,label='Shared past')=>choice(act,label,pastLabel(past),'hourglass',icon('chev',17),'tieDoor');
let draft,history;
const back='past:back';
const yearField=(key,title,value,limit)=>field(key,title,value,'min="0" max="'+limit+'" inputmode="numeric" step="1"','number');
const value=key=>$('[data-field="'+key+'"]').value;
function integer(key){
 const v=value(key);
 return /^\d+$/.test(v)?Number(v):NaN;
}
export function openPast({cfg,a,b,kind,past,save,cancel,through,children=[]}){
 const via=through||past?.via;
 const options=via?[via,...children.filter(c=>c.name!==via.name)]:children;
 draft={cfg,a,b,kind,past:past&&structuredClone(past),save,cancel,original:!!past,options,through,via};
 $('#panel').addEventListener('leavesheet',()=>{draft=null;},{once:true});
 render();
}
function render(message=''){
 const {a,b,past,original,options,through,via}=draft,max=Math.min(yearLimit(a,b),via?.age??99999);
 const connection=through?hint('Through '+through.name+' · Memories with a friend’s parent'):
    options.length?sel('through','Generate memories as',{'':'Their own connection',...Object.fromEntries(options.map((c,i)=>[i,'Friend of '+c.name+' · through their parent']))},via?options.indexOf(via):''):'';
 const rows=(past?.events||[]).map((e,i)=>{
    const ages=a.name+' · '+(a.age-e.ago)+'   /   '+b.name+' · '+(b.age-e.ago);
    const infant=[a,b].filter(c=>c.age-e.ago<3).map(c=>c.name).join(' & ');
    return '<article class="pastRow"><div><b>'+esc(before(e.ago))+'</b>'+ib('past:edit:'+i,'edit','Edit memory '+(i+1))+'</div>'+
       hint(ages)+'<p>'+esc(eventText(e,a,b))+'</p>'+(e.views?'<details><summary>Two viewpoints</summary>'+[a,b].map((p,n)=>'<p><b>'+esc(p.name)+'</b> '+esc(eventText({text:e.views[n]},a,b))+'</p>').join('')+'</details>':'')+(infant?hint('A story told to '+infant):'')+'</article>';
 }).join('');
 panel('Shared past','<div class="tieStack pastEditor">'+named(a,b)+connection+
    yearField('years','Years they knew each other before Day 1',past?.years??'',max)+
    hint('Use 0 for less than a year. The longest possible history is '+max+' years.')+
    '<div class="pastShortcuts">'+btn('past:recent','Recently','','light')+btn('past:long',(via?'As long as possible · ':'Since birth · ')+max,'','light')+'</div>'+
    btn('past:generate',past?'Generate a new timeline':'Generate memories','spark','secondary')+
    (message?'<div role="status" class="castNotice">'+esc(message)+'</div>':'')+
    hint('Review the memories before saving. You can edit or remove any event. Generating replaces the preview only.')+
    '<div id="pastEvents" class="tieStack">'+rows+'</div>'+
    (past&&past.events.length>=maxEvents?'':btn('past:add','Write a memory','plus','secondary'))+
    (original?btn('past:clear','Clear this past','trash','light tieRemove'):'')+
    '</div>',btn(back,'Cancel','','secondary')+btn('past:save','Use history','check','primary'),back);
 const picker=$('[data-field="through"]');
 if(picker)picker.onchange=()=>{
    const years=value('years');
    draft.via=picker.value===''?null:options[Number(picker.value)];
    render('This choice applies to the next timeline you generate.');
    $('[data-field="years"]').value=years;
 };
}
function readYears(){
 const years=integer('years');
 checkYears(years,draft.a,draft.b);
 return years;
}
function edit(index){
 const {a,b,past}=draft,item=past.events[index]||{ago:0,text:''};
 draft.index=index;
 panel(index<0?'Write a memory':'Edit memory','<div class="tieStack">'+
    named(a,b)+yearField('ago','Years before Day 1',item.ago,past.years)+
    hint('Choose 0 for the months just before the story.')+
    area('event','What happened?',eventText(item,a,b),'Write a moment they share.',360)+
    hint('Keep this to things both people know. Use personal knowledge on a connection for a secret.')+
    (index>=0?btn('past:delete','Remove memory','trash','light tieRemove'):'')+'</div>',
    btn('past:return','Cancel','','secondary')+btn('past:keep','Keep memory','check','primary'),'past:return');
}
function generate(years){
 const {cfg,a,b,kind}=draft;
 draft.past=generatePast(cfg,a,b,years,kind,Math.random(),draft.via);
 render(draft.past.events.length+' memories in this preview.');
}
async function finish(past){
 const d=draft;
 if(d.busy)return;
 d.busy=true;
 try{
   await d.save(past);
   if(draft===d)draft=null;
 }finally{d.busy=false;}
}
export async function pastAction(key){
 const [,act,n]=key.split(':');
 try{
   if(act==='pair'&&history)return selectPair(Number(n));
   const d=draft;
   if(!d||d.busy)return;
   if(act==='back'){draft=null;return d.cancel();}
   if(act==='return')return render();
   if(act==='clear')return panel('Clear shared past?','<p>Remove these pre-story memories and the years known? Their relationship and everything that happened in play will stay.</p>',
       btn('past:return','Cancel','','secondary')+btn('past:erase','Clear history','trash','danger'),'past:return');
   if(act==='erase')return await finish(undefined);
   if(act==='generate'||act==='recent'||act==='long'){
      const years=act==='long'?Math.min(yearLimit(d.a,d.b),d.via?.age??99999):act==='recent'?0:readYears();
      if(d.past?.events.length){
         d.pending=years;
         return panel('Replace this preview?','<p>Generate new memories for these years? This replaces the preview, including handwritten events. You can cancel before saving.</p>',
            btn('past:return','Keep preview','','secondary')+btn('past:replace','Generate','spark','primary'),'past:return');
      }
      return generate(years);
   }
   if(act==='replace')return generate(d.pending);
   if(act==='keep'||act==='delete'){
      const events=d.past.events.slice(),i=d.index;
      if(act==='delete')events.splice(i,1);
      else{
        const ago=integer('ago'),text=value('event').trim(),old=events[i];
        events[i<0?events.length:i]=old&&text===eventText(old,d.a,d.b)&&ago===old.ago?old:{ago,text};
        events.sort((a,b)=>b.ago-a.ago);
      }
      checkPast({...d.past,events},d.a,d.b);
      d.past.events=events;render();
      if(i>=0)document.querySelectorAll('.pastRow')[Math.min(i,events.length-1)]?.scrollIntoView({block:'center'});
      return;
   }
   const years=readYears();
   if(act==='edit'||act==='add'){
      d.past={...d.past,years,events:d.past?.events||[]};
      return edit(act==='add'?-1:Number(n));
   }
   if(act==='save'){
      if(!d.past)return generate(years);
      const past={...d.past,years};
      if(past.events.some(e=>e.ago>years))throw Error('Some memories predate this connection. Edit those memories or generate a new timeline.');
      checkPast(past,d.a,d.b);
      return await finish(past);
   }
 }catch(e){panelAlert(e.message);}
}

// A live edit changes just the two perspectives and leaves trust, future
// defaults and all in-story relationship decisions intact.
export function withScenePast(s,id,peer,past){
 if(s.pending||s.pendingCheck||s.trip||s.invite||s.phone?.active)throw Error('Finish the current reply, roll, trip or call first.');
 const cfg=s.config,card=cfg.cast[id],next=snapshot(s);
 const apply=x=>{if(past)x.past=structuredClone(past);else delete x.past;};
 if(peer==='player'){
    if(!knownToPlayer(s.people[id]))throw Error('Meet this person first.');
    checkPast(past,cfg.player,card);
    const copy={...card};
    if(past)copy.playerPast=structuredClone(past);else delete copy.playerPast;
    next.config={...cfg,cast:{...cfg.cast,[id]:copy}};
 }else{
    checkPast(past,card,cfg.cast[peer]);
    const a=next.people[id]?.castTies?.[peer],b=next.people[peer]?.castTies?.[id];
    if(!a||!b||a.kind==='aware')throw Error('Choose two characters who know each other.');
    apply(a);apply(b);
 }
 delete next.lastReply;
 return next;
}
export function sceneHistory(s,id,save,fromMemory=false){
 const p=s.people[id],cfg=s.config,c=cfg.cast[id],pairs=[];
 const children=Object.entries(p.castTies||{}).filter(([peer,t])=>t.kind==='parent'&&!t.reverse&&!t.quiet&&knownToPlayer(s.people[peer])).map(([peer])=>cfg.cast[peer]);
 if(knownToPlayer(p))pairs.push({children,peer:'player',a:cfg.player,b:c,kind:c.relation,past:c.playerPast,label:playerStage(p,c),name:cfg.player.name+' (you)'});
 const ties=Object.entries(p.castTies||{}).sort(([,a],[,b])=>Number(kin(b.kind))-Number(kin(a.kind))||
    (b.past?.years||0)-(a.past?.years||0));
 for(const [peer,tie] of ties){
    if(tie.kind==='aware')continue;
    const other=cfg.cast[peer],[a,b]=tie.reverse?[other,c]:[c,other];
    pairs.push({peer,a,b,past:tie.past,kind:tie.kind,name:other.name,label:(tie.kind==='married'?titleFor('Married',other):tie.label)+(tie.quiet?' · Private':'')});
 }
 history={s,id,pairs,save,fromMemory};
 $('#panel').addEventListener('leavesheet',()=>{history=null;},{once:true});
 const back=typeof fromMemory==='string'?fromMemory:(fromMemory?'mind:':'who:')+id;
 panel('Shared past','<div class="tieStack"><h3>'+esc(c.name)+'</h3>'+
    hint('Director view · Choose a person to review their time together before Day 1. Only this scene will change.')+
    (pairs.map((r,i)=>choice('past:pair:'+i,r.name,r.label+' · '+pastLabel(r.past),'',portrait(r.peer==='player'?cfg.player:cfg.cast[r.peer]))).join('')||
       hint('Meet this character or add a connection first.'))+'</div>',btn(back,'Done','check','secondary'),back);
}
function selectPair(i){
 const {s,id,pairs,save,fromMemory}=history,pair=pairs[i];
 if(!pair)return;
 openPast({...pair,cfg:s.config,cancel:()=>sceneHistory(s,id,save,fromMemory),
   save:async past=>save(withScenePast(s,id,pair.peer,past),pair.a.name+' & '+pair.b.name)});
}
