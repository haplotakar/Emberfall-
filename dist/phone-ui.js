import {contactName,readyContacts,availableCallbacks,canRead} from './handset.js';
import {groupUnread,groupById} from './group-messages.js';
import {contactTitle} from './relationship-titles.js';
import {hasNumber,labelFor} from './connections.js';
import {$,ib,btn,choice,icon,esc,panel,toast,area,sel} from './ui.js';
import {cast,clock,day,present} from './world.js';
import {dressed} from './wardrobe.js';
import {residence} from './residences.js';
import {relationshipChip} from './relationship-ui.js';
import {meetingAt} from './agenda.js';
import {planChip} from './plans-ui.js';
import {backendName} from './conversation.js';
import {profileSuffix} from './dialogue-routing.js';
import {hasPhone,connected,canUsePhone,thread,messageByKey,unreadCount,canShow,openingIdea} from './phone.js';
import {portrait} from './screen.js';
import {replyChoices} from './topics-ui.js';

// Unsent drafts live only in this app session, outside exports, checkpoints,
// character memories and AI prompts. Attaching a text takes an explicit tap.
const writing=new Map();
function edits(s){
 if(!writing.has(s.id))writing.set(s.id,{drafts:new Map()});
 return writing.get(s.id);
}
export const attached=s=>canUsePhone(s)?writing.get(s.id)?.queued:null;
export function detach(s,clear=false){
 const state=edits(s);
 if(clear&&state.queued)state.drafts.delete(state.queued.id);
 delete state.queued;
}
export function clearDraft(s,id){
 const state=edits(s);
 state.drafts.delete(id);
 if(state.queued?.id===id)detach(s);
}
export function attach(s,id,text){
 if(!canUsePhone(s)||!hasNumber(s,id)||!text.trim()||text.length>1800)return false;
 const state=edits(s);state.queued={id,text:text.trim()};state.drafts.set(id,text);
 return true;
}
export function queuedNote(s,ai){
 const q=attached(s);if(!q||!cast[q.id])return '';
 return '<div class="envelope"><button type="button" data-act="sms:'+q.id+'">'+icon('message',18)+
   '<span><b>Text to '+esc(labelFor(s,q.id))+'</b><small>Ready to send · Tap to edit</small></span></button>'+
   ib('detach','close','Remove text from turn')+'</div>'+
   (ai?'<small class="textCost">Speaking and texting can use two AI replies.</small>':'');
}
export function phoneButton(s){
 if(!hasPhone(s.config))return '';
 const unread=unreadCount(s)+groupUnread(s)+availableCallbacks(s).length+readyContacts(s).length;
 return '<button data-act="phone" class="toplink phoneLink" aria-label="Phone'+(unread?' · '+unread+' unread':'')+'">'+icon('mobile',22)+'<span>Phone</span>'+(unread?'<i>'+Math.min(99,unread)+'</i>':'')+'</button>';
}
const stamp=t=>'Day '+day(t)+' · '+clock(t);
export const phoneHead=(s,title,back='',tools='')=>{
 const signal='<svg aria-hidden="true" width="45" height="14" viewBox="0 0 45 14" fill="currentColor"><path d="M1 13V9H4V13ZM6 13V7H9V13ZM11 13V4H14V13ZM16 13V1H19V13Z"/><rect x="25" y="2" width="17" height="10" rx="2" fill="none" stroke="currentColor"/><rect x="27" y="4" width="12" height="6" rx="1"/><path d="M43 5h2v4h-2Z"/></svg>';
 return '<div class="phoneStatus" aria-hidden="true"><span>'+esc(clock(s.time))+'</span><i></i>'+signal+'</div>'+
   '<div class="phead">'+(back?ib(back,'back','Back'):'')+title+tools+ib('close','close','Put phone away')+'</div>';
};
export function launch(html){
 panel('Phone','','');const p=$('#panel');p.className='handset';
 p.style.removeProperty('--phone-height');p.style.removeProperty('--phone-top');p.innerHTML=html+'<div class="phoneHome" aria-hidden="true"></div>';
}
const count=n=>n?'<span class="messageCount">'+n+'</span>':'';
function callButton(s,id){
 return canUsePhone(s)?ib('dial:'+id,'phone','Call '+contactName(s,id),'callIcon'):'';
}
function personRow(s,id,last,summary){
 const role=contactTitle(s,id);
 return '<div class="phonePerson"><button type="button" data-act="sms:'+id+'">'+portrait(dressed(s,id))+'<span><b>'+esc(contactName(s,id))+'</b><small>'+(role?'<span class="phoneRelation">'+esc(role)+'</span> · ':'')+esc(summary)+'</small></span>'+
  '<span class="phoneWhen">'+(last?'<time>'+esc(day(last.time)===day(s.time)?clock(last.time):'Day '+day(last.time))+'</time>':'')+count(unreadCount(s,id))+'</span></button>'+callButton(s,id)+'</div>';
}
export const phoneTabs=tab=>'<div class="phoneTabs">'+[['phone','Messages','message'],['mobile:groups','Groups','group'],['phone:calls','Calls','phone']].map(([key,label,glyph])=>btn(key,label,glyph,tab===key?'selected':'','aria-pressed="'+(key===tab)+'"')).join('')+'</div>';
export const displayedCaption=row=>row.photo?row.text.replace(/^\[Photo\] /,''):row.text;
export function photoView(s,row){
 const url=row.photo&&s.phone?.images?.[row.photo];
 return typeof url==='string'&&url.startsWith('data:image/jpeg;base64,')?'<img class="smsPicture" alt="Story photo" loading="lazy" src="'+esc(url)+'">':'';
}
function pendingCalls(s,ai,id){
 if(!canUsePhone(s))return '';
 const calls=availableCallbacks(s).filter(k=>!id||id===k);
 const texts=readyContacts(s).filter(k=>!id||id===k);
 const cost=ai?' · 1 AI reply':'';
 return calls.map(k=>choice('mobile:back:'+k,contactName(s,k)+' is calling back','Answer the call'+cost,'phone')).join('')+
    texts.map(k=>choice('mobile:reply:'+k,contactName(s,k)+' read your messages','Get their response'+cost,'message')).join('');
}
export function phoneHome(s,tab='messages',ai=false){
 const calls=tab==='calls',ids=Object.keys(s.config.cast).filter(id=>hasNumber(s,id));
 const newest=new Map();
 for(const item of s.phone?.book||[])newest.set(item.id,item);
 const order=[...ids].sort((a,b)=>(newest.get(b)?.key||0)-(newest.get(a)?.key||0)||labelFor(s,a).localeCompare(labelFor(s,b)));
 const history=(s.phone?.book||[]).filter(r=>r.tag==='call').reverse();
 const entry=id=>{
   const last=newest.get(id),draft=edits(s).drafts.get(id);
   return personRow(s,id,last,draft?.trim()?'Draft · '+draft:(last?(last.who==='you'?'You · ':'')+last.text:cast[id].role||'Start a conversation'));
 };
 const records=calls?history.map(row=>personRow(s,row.id,row,row.text)).join(''):
  order.map(entry).join('');
 const empty=ids.length?'<div class="emptyPhone">'+icon('phone',32)+'<b>No recent calls</b><small>Tap the phone icon beside a name in Messages to call.</small></div>':
  '<div class="emptyPhone">'+icon('message',38)+'<b>No contacts yet</b><small>Exchange numbers in person or give someone yours. You can also start a scene with a call or text.</small>'+
  (canUsePhone(s)?btn('author','Create a character','plus','secondary'):'')+'</div>';
 launch(phoneHead(s,'<h2>Phone</h2>','',ib('mobile:options','settings','Phone settings'))+
   phoneTabs(calls?'phone:calls':'phone')+
   (ids.length>5&&!calls?'<input id="findContact" type="search" placeholder="Find a contact" aria-label="Find a contact" autocomplete="off">':'')+
   '<section class="phoneList">'+pendingCalls(s,ai)+(records||empty)+'<small id="noContact" hidden>No matching contact.</small></section>'+
   '<div class="phoneHint">'+icon('lock',15)+'<span>'+(!canUsePhone(s)?'Read only until you finish the current action.':'Only people you exchanged numbers with. Private until you show a text.')+'</span></div>');
 const filter=$('#findContact');
 if(filter)filter.oninput=()=>{
   let n=0;
   for(const el of document.querySelectorAll('.phonePerson')){
     const visible=el.querySelector('b').textContent.toLowerCase().includes(filter.value.trim().toLowerCase());
     el.hidden=!visible;if(visible)n++;
   }
   $('#noContact').hidden=n!==0;
 };
}
function bubble(s,row,highlight){
 if(row.tag==='call')return '<div class="callRecord">'+icon('phone',15)+esc(row.text)+' · '+esc(clock(row.time))+'</div>';
 const visit=residence(s.config,row.visitPlace)?btn('places:'+row.visitPlace,'View '+s.config.locations[row.visitPlace],'pin','placeChip'):'';
 const own=row.who==='you',shown=row.shown?.map(id=>labelFor(s,id)).join(', ');
 const show=canUsePhone(s)?'<button type="button" class="revealBtn" data-act="showText:'+row.key+'" aria-label="Show message from '+esc(own?'you':labelFor(s,row.id))+' at '+esc(clock(row.time))+'">'+icon('eye',15)+' Show</button>':'';
 return '<div class="smsLine'+(own?' sent':'')+(highlight?' highlighted':'')+'" id="sms-'+row.key+'">'+
   '<div class="smsWords">'+photoView(s,row)+esc(displayedCaption(row))+'</div>'+relationshipChip(s,row)+planChip(row,s)+visit+'<div class="smsMeta"><time>'+esc(clock(row.time))+'</time>'+(own&&(row.queued||row.readAt!=null)?'<span>'+esc(row.readAt==null?'Sent':(day(row.readAt)===day(row.time)?'Read '+clock(row.readAt):'Read day '+day(row.readAt)))+'</span>':'')+(row.source?btn('smsReceipt:'+row.key,backendName(row.source.backend)+profileSuffix(row.source.route),'','viaModel'):'')+show+'</div>'+
   (shown?'<small class="sharedWith">Shown to '+esc(shown)+'</small>':'')+'</div>';
}
export function openMessages(s,id,key=0,ai=false){
 if(!hasNumber(s,id))return;
 const c=cast[id],state=edits(s),rows=thread(s,id);
 let priorDay=0;
 const messages=rows.map(row=>{
   let date='';
   if(day(row.time)!==priorDay){priorDay=day(row.time);date='<div class="smsDay">Day '+priorDay+'</div>';}
   return date+bubble(s,row,row.key===key);
 }).join('');
 const draft=state.drafts.get(id)||'',other=state.queued&&state.queued.id!==id;
 const compose=canUsePhone(s),replies=compose&&replyChoices(s,id,'text');
 const relation=contactTitle(s,id);
 const invite=compose&&!present(s).includes(id)&&!key&&!meetingAt(s.people[id],s.time)?.visit?btn('inviteHere:text','Invite here','pin','pill'):'';
 const status=!canRead(s,id)&&compose?'Away · Texts wait':present(s).includes(id)?'In the same room · Private texts':'Private messages';
 const title='<div class="smsName">'+portrait(dressed(s,id))+'<div><b>'+esc(contactName(s,id))+'</b><small>'+(relation?esc(relation)+' · ':'')+status+'</small></div></div>';
 launch(phoneHead(s,title,'phone',ib('mobile:edit:'+id,'edit','Edit contact nickname')+callButton(s,id))+
  '<div class="smsHistory" tabindex="0" aria-label="Messages with '+esc(labelFor(s,id))+'">'+(messages||
  '<div class="emptyPhone">'+portrait(dressed(s,id),'large')+'<b>'+esc(labelFor(s,id))+'</b><small>Start a private conversation.<br>Only '+esc(labelFor(s,id))+' will receive your text.</small></div>')+
   pendingCalls(s,ai,id)+((replies||invite)&&!key?'<div class="pills talkReplies">'+invite+replies+'</div>':'')+'</div>'+
  (compose?'<div class="smsCompose"><textarea id="smsInput" aria-label="Text to '+esc(labelFor(s,id))+'" rows="1" maxlength="1800" placeholder="Message '+esc(contactName(s,id))+'…">'+esc(draft)+'</textarea>'+
     '<div class="smsFooter">'+ib('mobile:photo:dm:'+id,'picture','Send photo')+
     btn('mobile:drop:'+id,'Text only','','sendOnly')+
     btn('attachText:'+id,other?'Replace text':'Add to turn','plus','primary')+'</div></div>':
  '<div class="phoneHint">Finish your current action to write or show a message.</div>'));
 const input=$('#smsInput'),area=$('.smsHistory'),selected=key&&document.getElementById('sms-'+key);
 const end=()=>{if(selected)selected.scrollIntoView({block:'center'});else area.scrollTop=area.scrollHeight;};
 if(input){
   const refresh=()=>{
     const bottom=area.scrollHeight-area.scrollTop-area.clientHeight<36;
     input.style.height='auto';input.style.height=Math.min(116,input.scrollHeight)+'px';
     if(bottom)area.scrollTop=area.scrollHeight;
     $('[data-act="attachText:'+id+'"]').disabled=!input.value.trim();
     $('[data-act="mobile:drop:'+id+'"]').disabled=!input.value.trim();
   };
   input.oninput=()=>{
     state.drafts.set(id,input.value);
     if(state.queued?.id===id&&state.queued.text!==input.value.trim()){
       detach(s);$('#attached').replaceChildren();
     }
     refresh();
   };
   input.onfocus=()=>{area.scrollTop=area.scrollHeight;};
   refresh();
 }
 end();requestAnimationFrame(end);
}
export function reviewMessage(s,key,to=''){
 const row=messageByKey(s,key);if(!row)return toast('That message isn’t on the phone anymore.');
 const from=labelFor(s,row.id),mine=row.who==='you',available=present(s).filter(id=>canShow(s,key,id));
 const header='<h2>Show one message</h2>',back=to?'showText:'+key:'sms:'+row.id+':'+key;
 const before='<small>'+esc((mine?'You → '+from:from+' → You')+' · '+stamp(row.time))+'</small>';
 const text='<div class="reviewText">'+before+photoView(s,row)+'<p>'+esc(displayedCaption(row))+'</p></div>';
 const choices=available.map(id=>choice('chooseViewer:'+key+':'+id,labelFor(s,id),cast[id].role,'',portrait(dressed(s,id)))).join('');
 const confirm=to&&available.includes(to);
 launch(phoneHead(s,header,back)+'<div class="phoneReview">'+text+
   (confirm?'<div class="chosenViewer">'+portrait(dressed(s,to))+'<b>'+esc(labelFor(s,to))+'</b></div><p>'+esc(labelFor(s,to))+' can react and remember this message. The rest of the thread stays private.</p>':
     '<b>Who’s looking?</b>'+(choices||'<p>No one else nearby can see this message right now. You can show it later.</p>'))+
   '</div>'+(confirm?'<div class="shareDecision">'+btn(back,'Cancel','','secondary')+btn('revealText:'+key+':'+to,'Show message','eye','primary')+'</div>':''));
}
export function notification(s,row,busy=false){
 if(row.groupId){
    const group=groupById(s,row.groupId),m=group?.messages.find(m=>m.no===row.groupNo);
    if(!m)return '';
    const retry=!busy&&s.lastReply&&s.log[s.lastReply.index]===row?ib('regenerate','refresh','Regenerate reply','retry'):'';
    return '<div class="smsNote'+(m.who==='you'?' sentNote':'')+(m.unread?' newNote':'')+'"><button type="button" data-act="mobile:chat:'+group.id+'">'+
      icon('group',18)+'<span><b>'+esc(group.title)+'</b><small>'+esc(m.who==='you'?'You sent a group text':contactName(s,m.who)+' · Group text')+'</small></span><time>'+esc(clock(m.time))+'</time>'+icon('chev',16)+'</button>'+retry+'</div>';
 }
 const peer=cast[row.peer],mine=row.who==='you',entry=messageByKey(s,row.phoneKey);
 if(!peer||!entry)return '';
 const unread=entry.unread;
 const retry=!busy&&s.lastReply&&s.log[s.lastReply.index]===row?ib('regenerate','refresh','Regenerate reply','retry'):'';
 return '<div class="smsNote'+(mine?' sentNote':'')+(unread?' newNote':'')+'"><button type="button" data-act="sms:'+row.peer+':'+row.phoneKey+'">'+
  (mine?icon('message',16):portrait(dressed(s,row.peer,row.outfit||'base')))+
  '<span><b>'+esc(mine?'Text sent to '+labelFor(s,row.peer):labelFor(s,row.peer))+'</b>'+
  (!mine?'<small>'+icon('message',14)+(unread?'New text · Tap to read':'Text message')+'</small>':'')+'</span>'+
  '<time>'+esc(clock(row.time))+'</time>'+icon('chev',16)+'</button>'+retry+'</div>';
}
export function callBar(s){
 const active=connected(s);if(active?.mode!=='call')return '';
 const id=active.id,mins=s.time-active.since,role=contactTitle(s,id);
 const going=meetingAt(s.people[id],s.time)?.visit;
 const status=(role?role+' · ':'')+(mins?mins+' min':'Connected');
 return '<div class="inCall">'+portrait(dressed(s,id))+'<div><b>'+esc(labelFor(s,id))+'</b>'+
  '<small>'+icon('phone',13)+'<span>'+esc(status)+'</span></small></div>'+
  (present(s).includes(id)?'':going?btn('plans','Plans','hourglass','inviteHere'):btn('inviteHere:call','Invite here','pin','inviteHere'))+
  btn('hangup',s.lastReply?.endAfterReply?'Ending…':'Hang up','hangup','endCall',s.lastReply?.endAfterReply?'disabled':'')+'</div>';
}
export function ringingCard(s){
 const id=connected(s)?.id,c=cast[id];
 return '<section class="ringCard"><div class="ringPulse">'+portrait(dressed(s,id),'large')+'</div><div class="ringIdentity"><small>Incoming call</small>'+
  '<h2>'+esc(labelFor(s,id))+'</h2><span>'+esc([contactTitle(s,id),c.role].filter(Boolean).join(' · '))+'</span></div>'+
  '<div>'+btn('decline','Decline','hangup','endCall')+btn('answerCall','Answer','phone','acceptCall')+'</div></section>';
}
export function openingPicker(cfg,sc,canAdd){
 if(!hasPhone(cfg)||sc.kind==='letter')return '';
 const list=Object.entries(cfg.cast),mode=sc.contactMode||'none',call=mode==='call';
 const modes=[['none','In person','group'],['text','Text','message'],['call','Call','phone']];
 const tabs=modes.map(([k,label,glyph])=>btn('mk:contactMode:'+k,label,glyph,mode===k?'selected':'','aria-pressed="'+(mode===k)+'"'+(!list.length&&k!=='none'?' disabled':''))).join('');
 const chosen=cfg.cast[sc.contactId];
 const people=Object.fromEntries(list.map(([key,c])=>[key,c.name]));
 if(canAdd&&list.length)people.new='＋ Create a character';
 const more=mode==='none'||!list.length?'':sel('contactId',call?'Who calls you?':'Who texts you?',{'':'Choose a cast member',...people},sc.contactId||'')+
   (chosen?area('contactLine',call?'What do they say when you answer?':'Their first message',sc.contactLine||'',openingIdea(cfg,sc),900)+
   '<button type="button" class="ideaButton" data-act="mk:contactIdea">'+icon('dice',17)+' Suggest a line</button>'+
   '<small>Leave it blank to use the suggestion. '+esc(chosen.name)+' will be on the phone, away from the room.</small>':'');
 return '<div class="openingPhone"><b>How does it start?</b><div class="phoneChoices" role="group" aria-label="How the scene starts">'+tabs+'</div>'+more+
  (!list.length?'<small>Add a cast member to start with a text or a call.</small>'+(canAdd?btn('mk:addContact','Create a character','plus','secondary'):''):'')+'</div>';
}
