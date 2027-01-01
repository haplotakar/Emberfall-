import {$,esc,btn,icon,panel,choice,field,sel,area,toggle,panelAlert,readFields} from './ui.js';
import {openPast,pastButton} from './past-ui.js';
import {knownToPlayer} from './connections.js';
import {titleFor} from './relationship-titles.js';
import {duration} from './shared-past.js';
import {portrait} from './screen.js';
import {spouseLink,linkTypes,linksOf,withLinks,validateLinks,scenePair,touching,matchesScene} from './cast-links.js';

let owner;
const back='cl:list';
const note=s=>'<small>'+esc(s)+'</small>';
const name=c=>c?.name||'Unnamed character';
const byKey=k=>owner.cards.find(c=>c.worldKey===k);
const indexOf=k=>owner.cards.findIndex(c=>c.worldKey===k);
const rowNames=t=>[name(byKey(t.from)),name(byKey(t.to))];
const connector=()=>'<span class="tieThread" aria-hidden="true"><i></i></span>';
function faces(a,b){
 return '<div class="tieFaces">'+[a,b].map(c=>'<div>'+(c?portrait(c):'<span class="face">'+icon('group')+'</span>')+
    '<b>'+esc(c?name(c):'Choose someone')+'</b></div>').join(connector())+'</div>';
}
function heading(t){
 const [a,b]=rowNames(t);
 if(t.kind==='married')return 'Married · '+titleFor('Married',byKey(t.from))+' & '+titleFor('Married',byKey(t.to));
 if(t.kind==='aware')return a+' has heard of '+b;
 if(t.kind==='mentor')return a+' mentors '+b;
 if(t.familyRoles)return t.familyRoles[1].replace(/^my /,'')+' · '+t.familyRoles[0].replace(/^my /,'');
 if(t.kind==='parent')return a+' is a parent of '+b;
 if(t.kind==='custom')return t.label+' · '+t.theirLabel;
 return linkTypes[t.kind];
}
export function linkButton(key,cards,focus){
 const n=focus?touching(cards,focus).length:linksOf(cards).length;
 const detail=cards.length<2?'Add another character to connect them.':
    n?n+' connection'+(n===1?'':'s')+' · Shared history and personal knowledge':'Who they know and what they know about them.';
 return choice(key,'Character connections',detail,'group',icon('chev',17),'tieDoor');
}

export function openLinks(cards,options){
 owner={cards,...options,query:'',page:0};
 $('#panel').addEventListener('leavesheet',()=>{owner=null;},{once:true});
 if(options.shortcut)return spouses();
 list();
}
export function spouseButton(s,id){
 const p=s.people[id],other=p.life.partnerId;
 const named=knownToPlayer(p)&&other&&p.life.connections?.[other]?.stage===7&&!p.castTies?.[other]?.quiet&&knownToPlayer(s.people[other]);
 const c=named&&s.config.cast[other];
 return choice('spouse:'+id,c?titleFor('Married',c)+' · '+c.name:'Connect a spouse',
    'Director view · Choose a spouse from this scene.','heart',icon('chev',17),'tieDoor');
}
function spouses(first,second=''){
 const {cards,focus,shortcut,live}=owner;
 const choices=Object.fromEntries(cards.map((c,i)=>[i,name(c)]));
 const start=first??(focus?indexOf(focus):0),a=cards[start];
 const peers={...choices};
 delete peers[start];
 const links=linksOf(cards),existing=links.find(t=>t.kind==='married'&&(t.from===a.worldKey||t.to===a.worldKey));
 if(existing)second=indexOf(existing.from===a.worldKey?existing.to:existing.from);
 const b=cards[second],cancel=shortcut?'cl:done':back;
 let help='',error=false;
 owner.pair=null;
 if(b){
   try{
     const {row,index}=spouseLink(cards,start,second);
     owner.pair={row,index};
     const old=links[index];
     help=note(a.name+' is '+b.name+'’s '+titleFor('Married',a).toLowerCase()+'. '+b.name+' is '+a.name+'’s '+titleFor('Married',b).toLowerCase()+'.')+
       (old?note(old.kind==='married'?'Already married. You can review their history in Connections.':'This updates “'+heading(old)+'”. Their history, private notes and privacy setting stay with the same people.'):'');
   }catch(e){error=true;help=note(e.message);}
 }
 panel('Connect spouses','<div class="tieStack">'+
   note(live?'Director view · Changes only this scene. Rewind keeps the previous version.':'Both cards will show the marriage in new scenes.')+
   faces(a,b)+(focus?'':sel('spouseA','First person',choices,start))+
   sel('spouseB','Spouse of '+a.name,{'':'Choose a character',...peers},second)+
   (help?'<div class="tieNote">'+icon(error?'lock':'heart',18)+'<div>'+help+'</div></div>':'')+
   (owner.pair&&!existing?toggle('privateMarriage','Keep the marriage private',owner.pair.row.quiet,'Hide it on the public map and in group conversations.'):'')+
   note('A marriage does not move anyone, change your relationship or exchange numbers.')+'</div>',
   btn(cancel,existing?'Done':'Cancel','','secondary')+
   (existing?'':btn('cl:wed','Connect spouses','heart','primary',!owner.pair?'disabled':'')),cancel);
 const one=$('[data-field="spouseA"]'),two=$('[data-field="spouseB"]');
 if(one)one.onchange=()=>spouses(Number(one.value));
 two.onchange=()=>spouses(start,two.value===''?'':Number(two.value));
}
function list(message=''){
 const {cards,focus,active,apply}=owner;
 const links=linksOf(cards);
 owner.draft=null;
 const visible=links.map((link,index)=>({link,index})).filter(({link:t})=>!focus||t.from===focus||t.to===focus);
 const row=({link:t,index})=>{
    const a=byKey(t.from),b=byKey(t.to);
    const sub=[t.past?duration(t.past.years):'',t.quiet?'Private connection':t.knows||t.knownBy?'Includes personal knowledge':''].filter(Boolean).join(' · ');
    let scene='';
    if(apply&&active){
       const [i,j]=scenePair(active,t),existing=active.people[i]?.castTies?.[j]||active.people[j]?.castTies?.[i];
       if(!i||!j)scene=note('Add both people to this scene to use it here.');
       else if(matchesScene(active,t,i,j))scene='<small class="tieCurrent">'+icon('check',16)+' In this scene</small>';
       else scene=btn('cl:apply:'+index,existing?'Update in this scene':'Add to this scene','journal','tieApply');
    }
    return '<article class="tieRow"><button type="button" data-act="cl:edit:'+index+'">'+
      '<span class="tieHeads">'+portrait(a)+portrait(b)+'</span><span><b>'+esc(a.name+' & '+b.name)+'</b>'+
      '<small>'+esc(heading(t))+'</small>'+(sub?note(sub):'')+'</span>'+icon('edit',18)+'</button>'+scene+'</article>';
 };
 const title=focus?'People connected to '+name(byKey(focus)):'Who knows whom?';
 const help=cards.length<2?'You need at least two characters. Return to your cast to create someone else.':
    'Give two characters a history together or let one know about the other from a distance.';
 const hint=owner.live?'Saving a connection changes this scene. The previous version stays in Rewind.':apply?'These defaults start in new scenes. To change “'+active.scene.title+'”, use the button under a connection.':
    owner.design?'Save the character to keep these connections.':'These connections will be part of your new world.';
 panel('Connections','<div class="tieStack"><h3>'+esc(title)+'</h3>'+note(help)+
   (message?'<div class="castNotice" role="status">'+icon('check',17)+esc(message)+'</div>':'')+
   (visible.length>6?'<input id="findLink" class="searchbox" placeholder="Find a name or relationship" aria-label="Search connections" type="search">':'')+
   (cards.length>=2?btn('cl:spouses','Connect spouses','heart','secondary'):'')+
   '<div id="tiePage" class="tieStack"></div>'+
   (cards.length>=2?note(hint):'')+'</div>',
   btn('cl:done','Done','check','secondary')+(cards.length>=2?btn('cl:new','Add connection','plus','primary'):''),'cl:done');
 const find=$('#findLink');
 // A cast of 64 people can have 2,016 pairs. Render only one page of
 // portraits and search the short labels, never the personal notes.
 const limit=12,box=$('#tiePage');
 const indexed=visible.map(item=>({...item,terms:[...rowNames(item.link),heading(item.link)].join(' ').toLowerCase()}));
 const draw=()=>{
    const terms=owner.query.toLowerCase().trim().split(/\s+/);
    const matches=indexed.filter(item=>terms.every(word=>item.terms.includes(word)));
    const last=Math.max(0,Math.ceil(matches.length/limit)-1);
    owner.page=Math.min(last,Math.max(0,owner.page));
    const start=owner.page*limit,stop=Math.min(matches.length,start+limit);
    const nav=last?'<div class="tieNav">'+btn('cl:prev','Previous','','secondary',start?'':'disabled')+
       '<small aria-live="polite">'+(start+1)+'–'+stop+' of '+matches.length+'</small>'+
       btn('cl:next','Next','','secondary',owner.page===last?'disabled':'')+'</div>':'';
    const empty='<div class="castEmpty">'+icon('group',32)+'<b>'+(visible.length?'No matches':'No connections yet')+'</b></div>';
    box.innerHTML=(matches.slice(start,stop).map(row).join('')||empty)+nav;
 };
 if(find){
    find.value=owner.query;
    find.oninput=()=>{owner.query=find.value;owner.page=0;draw();};
 }else owner.query='';
 owner.navigate=step=>{
    owner.page+=step;draw();
    (find||box).scrollIntoView({block:'start'});
 };
 draw();
}
function start(index=-1){
 const t=linksOf(owner.cards)[index],first=t?indexOf(t.from):owner.focus?indexOf(owner.focus):0;
 const second=t?indexOf(t.to):owner.cards.findIndex((_,i)=>i!==first);
 owner.index=index;
 owner.draft={past:t?.past,familyRoles:t?.familyRoles,first:String(first),second:String(second),kind:t?.kind||'',shared:t?.shared||'',knows:t?.knows||'',
   knownBy:t?.knownBy||'',quiet:t?.quiet||false,label:t?.label||'',theirLabel:t?.theirLabel||''};
 form();
}
function capture(){
 const info={};readFields($('.tieStack'),info);
 for(const [k,v] of Object.entries(info))owner.draft[k.slice(4)]=v;
}
function form(){
 const {cards,draft:d,index}=owner,editing=index>=0;
 const first=cards[d.first],second=cards[d.second],a=name(first),b=name(second);
 const choices=Object.fromEntries(cards.map((c,i)=>[i,name(c)]));
 const pickers=!editing?'<div class="tiePick">'+sel('tie_first','First character',choices,d.first)+
    sel('tie_second','Second character',choices,d.second)+'</div>':'';
 const one=d.kind==='aware',custom=d.kind==='custom';
 const noteA='What '+a+' knows about '+b;
 const noteB='What '+b+' knows about '+a;
 const subtitle=one?a+' knows of '+b+'. '+b+' has no starting knowledge of '+a+'.':
    d.kind==='married'?a+' is '+b+'’s '+titleFor('Married',first).toLowerCase()+'. '+b+' is '+a+'’s '+titleFor('Married',second).toLowerCase()+'.':
    d.kind==='parent'?a+' is the parent. '+b+' is their adult child.':
    d.kind==='mentor'?a+' is the mentor. '+b+' is the student.':
    custom?'Describe the connection from each side.':'Both characters start out knowing each other.';
 const detail=d.kind?'<div class="tieNote">'+icon(one?'eye':'group',18)+note(subtitle)+'</div>'+
    (custom?field('tie_label',b+' is… (from '+a+'’s point of view)',d.label,'maxlength=64 placeholder="My former dance teacher"')+
       field('tie_theirLabel',a+' is… (from '+b+'’s point of view)',d.theirLabel,'maxlength=64 placeholder="My former student"'):'')+
    (one?'':pastButton('cl:past',d.past)+area('tie_shared','Shared history',d.shared,'They met at a pottery class. Both remember breaking the kiln.',600))+
    '<div class="tiePrivacy">'+icon('lock',17)+'<b>Personal knowledge</b></div>'+
    note('Each note goes only to the named character in a private conversation. It gives them background without making them say it.')+
    area('tie_knows',noteA,d.knows,'A fact, a confidence or something they noticed…',480)+
    (one?'':area('tie_knownBy',noteB,d.knownBy,'Leave blank if they know nothing extra.',480))+
    toggle('tie_quiet','Keep the connection private',d.quiet,'Also hide their relationship and shared history when others are listening.'):'';
 panel(editing?'Edit connection':'New connection','<div class="tieStack">'+faces(first,second)+pickers+
   sel('tie_kind','How are they connected?',{'':'Choose a connection',...linkTypes},d.kind)+detail+
   (editing&&!owner.live?btn('cl:remove','Remove connection','trash','light tieRemove'):'')+'</div>',
   btn(back,'Cancel','','secondary')+btn('cl:save','Save connection','check','primary',!d.kind?'disabled':''),back);
 for(const k of ['first','second','kind']){
   const el=$('[data-field="tie_'+k+'"]');
   if(!el)continue;
   el.onchange=()=>{
      const prev=d[k],scroll=$('.pbody').scrollTop;
      capture();
      if(k!=='kind'||d.kind==='aware')delete d.past;
      if(k==='kind'&&d.kind!==prev)delete d.familyRoles;
      if(d.first===d.second){
         d[k==='first'?'second':'first']=prev;
         // Swapping the pair keeps both people's notes attached to the
         // same person. In a one-way link, switching deliberately reverses it.
         if(d.kind!=='aware'){
            [d.knows,d.knownBy]=[d.knownBy,d.knows];
            [d.label,d.theirLabel]=[d.theirLabel,d.label];
         }
      }
      form();$('.pbody').scrollTop=scroll;
   };
 }
}
async function commit(ties,msg,changed){
 const state=owner;
 const next=validateLinks(withLinks(state.cards,ties));
 state.busy=true;
 try{
   await state.save(next,changed);
   if(owner!==state)return;
   state.cards=next;
   if(state.index<0){state.query='';state.page=0;}
   list(msg);
 }finally{state.busy=false;}
}
async function save(){
 capture();
 const {cards,draft:d,index,focus}=owner;
 if(d.kind==='married')spouseLink(cards,Number(d.first),Number(d.second));
 if(focus&&cards[d.first].worldKey!==focus&&cards[d.second].worldKey!==focus)
    throw Error('Choose '+name(byKey(focus))+' on one side of this connection.');
 const row={from:cards[d.first].worldKey,to:cards[d.second].worldKey,kind:d.kind,quiet:d.quiet,
   shared:d.kind==='aware'?'':d.shared,knows:d.knows,knownBy:d.kind==='aware'?'':d.knownBy};
 if(d.past&&d.kind!=='aware')row.past=d.past;
 if(d.familyRoles)row.familyRoles=d.familyRoles;
 if(d.kind==='custom'){
   if(!d.label||!d.theirLabel)throw Error('Describe the connection from both viewpoints.');
   row.label=d.label;row.theirLabel=d.theirLabel;
 }
 const ties=linksOf(cards);
 ties[index<0?ties.length:index]=row;
 await commit(ties,owner.design?'Connection ready. Save the character to keep it.':'Connection saved.',row);
}
export async function linkAction(key){
 if(!owner||owner.busy)return;
 const state=owner,[,action,v]=key.split(':'),i=Number(v);
 try{
    if(action==='done'){owner=null;return state.done();}
    if(action==='list')return list();
    if(action==='spouses')return spouses();
    if(action==='wed'&&state.pair){
       const {row,index}=state.pair,ties=linksOf(state.cards);
       row.quiet=$('[data-field="privateMarriage"]').checked;
       state.index=index;
       ties[index<0?ties.length:index]=row;
       return await commit(ties,'Spouses connected.',row);
    }
    if(action==='prev'||action==='next')return state.navigate(action==='prev'?-1:1);
    if(action==='new')return start();
    if(action==='edit')return start(i);
    if(action==='past'){
       capture();
       const d=state.draft;
       return openPast({cfg:state.cfg,a:state.cards[d.first],b:state.cards[d.second],kind:d.kind,past:d.past,
         cancel:form,save:past=>{d.past=past;form();}});
    }
    if(action==='save')return await save();
    if(action==='form')return form();
    if(action==='remove')return panel('Remove connection?',
       '<p>Remove the connection and its personal notes from the defaults? Existing stories keep their memories and relationships.</p>',
       btn('cl:form','Cancel','','secondary')+btn('cl:erase','Remove','trash','danger'),'cl:form');
    if(action==='erase')return await commit(linksOf(state.cards).filter((_,j)=>j!==state.index),'Connection removed.');
    const t=linksOf(state.cards)[i];
    if(!t||!state.apply)return;
    if(action==='apply')return panel('Use in this scene?',faces(byKey(t.from),byKey(t.to))+
       '<h3>'+esc(heading(t))+'</h3><p>Set this history and personal knowledge in “'+esc(state.active.scene.title)+'”?</p>'+
       note('This keeps their memories, current trust and commitments. A new pair starts with the selected bond. A new commitment can advance it. You can undo this in Rewind.'),
       btn(back,'Cancel','','secondary')+btn('cl:confirm:'+i,'Apply connection','check','primary'),back);
    if(action==='confirm'){
      state.busy=true;
      try{
        const story=await state.apply(t,rowNames(t).join(' & '));
        if(owner===state){state.active=story;list('Connection applied to this scene.');}
      }finally{state.busy=false;}
    }
 }catch(e){if(state===owner)panelAlert(e.message);}
}
