import {$,ib,btn,choice,icon,esc,toast,area,sel,field,toggle} from './ui.js';
import {areaKey,roomTitle} from './rooms.js';
import {hasNumber,labelFor} from './connections.js';
import {avatarFile,portraitKeys,sceneFile} from './settings.js';
import {dressed} from './wardrobe.js';
import {dayTime} from './agenda.js';
import {canUsePhone,hasPhone} from './phone.js';
import {contactName,handset,canRead,timing,tickPhone,setAlias} from './handset.js';
import {newChat,groupById,readGroupThread,postGroup,inviteGroup,groupPlaces,groupLimits} from './group-messages.js';
import {sendOnly,sendPicture,photoJPEG,albumSize} from './phone-photos.js';
import {launch,phoneHead,phoneTabs,phoneHome,openMessages,detach,photoView,displayedCaption} from './phone-ui.js';
import {writing,directKey,groupKey} from './drafts.js';
const get=key=>$('[data-field="'+key+'"]').value;
const optionsButton=()=>ib('mobile:options','settings','Phone settings');
const chatLink=id=>'mobile:chat:'+id;
function section(s,title,back,content,submit,label,glyph='check'){
 launch(phoneHead(s,'<h2>'+esc(title)+'</h2>',back)+'<div class="phoneReview">'+content+'</div>'+
   (submit?'<div class="shareDecision">'+btn(back,'Cancel','','secondary')+btn(submit,label,glyph,'primary')+'</div>':''));
}
function phoneOptions(s){
 section(s,'Phone settings','phone',
   sel('phoneTiming','When can people reply?',timing,s.phone?.timing||'now')+
   '<small>Follow their schedule lets people check texts between commitments. While they’re asleep, in class or working, messages wait and calls may go unanswered. The clock advances as you play.</small>'+
   '<b>Sending messages</b><small>Text only sends one message now. Send several, then tap to get one reply. Add to turn lets you speak or act in the room while texting.</small>'+
   '<small>Time passing never orders AI replies. You choose when to answer a callback or get a waiting reply.</small>'+
   '<small>The last '+albumSize+' photos stay in each saved story and its full backups. Only your captions can reach a dialogue model.</small>',
   'mobile:apply','Save');
}
function listChats(s){
 const groups=s.phone?.groups||[],can=canUsePhone(s)&&groups.length<groupLimits.count;
 const rows=groups.slice().sort((a,b)=>(b.messages.at(-1)?.time||0)-(a.messages.at(-1)?.time||0)).map(g=>{
   const m=g.messages.at(-1),unread=g.messages.filter(x=>x.unread).length;
   const status=m?(m.who==='you'?'You':contactName(s,m.who))+' · '+m.text:'You and '+g.members.map(id=>contactName(s,id)).join(', ');
   return '<div class="phonePerson"><button data-act="'+chatLink(g.id)+'">'+icon('group',28)+'<span><b>'+esc(g.title)+'</b><small>'+esc(status)+'</small></span>'+
     (unread?'<span class="messageCount">'+unread+'</span>':icon('chev',16))+'</button></div>';
 }).join('');
 launch(phoneHead(s,'<h2>Phone</h2>','',optionsButton())+phoneTabs('mobile:groups')+
    '<section class="phoneList">'+(can?choice('mobile:create','New group','Choose two to eight contacts.','plus'):'')+
    (rows||'<div class="chatEmpty"><b>Make plans together</b><small>Invite your friends to meet in town or share a photo. Each person reads the messages on their own schedule.</small></div>')+
    '</section><div class="phoneHint">'+icon('lock',16)+'Only group members see what’s sent here.</div>');
}
function createChat(s){
 const ids=Object.keys(s.config.cast).filter(id=>hasNumber(s,id));
 if(ids.length<2)return section(s,'New group','mobile:groups','<p>Exchange numbers with at least two people to start a group.</p>');
 section(s,'New group','mobile:groups',field('groupName','Group name','','maxlength="42" placeholder="Weekend plans"')+
   '<small>Pick 2–8 contacts. Start a separate chat to change who can see it.</small>'+
   ids.map(id=>toggle('member-'+id,contactName(s,id),false,s.config.cast[id].role)).join(''),
   'mobile:start','Create group','group');
}
function meetup(s,g){
 const q=g.invitation;
 if(!q||s.time-q.until>1440)return '';
 const joined=q.present!=null,ids=joined?q.present:q.yes;
 const names=list=>list.map(id=>contactName(s,id)).join(', ');
 const missed=joined?q.yes.filter(id=>!q.present.includes(id)):[];
 return '<div class="chatMeet"><b>'+icon('pin',16)+esc(s.config.locations[q.place])+'</b><small>'+esc(dayTime(q.at))+' · 40 min</small>'+
    '<small>'+esc((joined?'Arrived':'Going')+' · '+(names(ids)||(joined?'No one made it':'Waiting for replies')))+'</small>'+
    (q.no.length?'<small>Busy · '+esc(names(q.no))+'</small>':'')+
    (missed.length?'<small>Couldn’t make it · '+esc(names(missed))+'</small>':'')+
    (q.until>s.time?'<small>Travel there from your scene.</small>':'')+'</div>';
}
function chat(s,g,ai){
 const key=groupKey(s,g),names=g.members.map(id=>contactName(s,id)).join(', '),send=canUsePhone(s);
 const blocks=g.messages.map(m=>{
   const own=m.who==='you',people=m.seen.filter(id=>id!==m.who).map(id=>contactName(s,id));
   const read=people.length?'Read by '+people.join(', '):own?'Sent':'';
   return '<div class="smsLine'+(own?' sent':'')+'">'+(own?'':'<small class="groupSender">'+esc(contactName(s,m.who))+'</small>')+
     '<div class="smsWords">'+photoView(s,m)+esc(displayedCaption(m))+'</div>'+
     '<small class="seenLine">'+esc(dayTime(m.time)+(read?' · '+read:''))+'</small></div>';
 }).join('');
 const last=g.messages.at(-1),speakers=g.members.filter(id=>id!==last?.who&&canRead(s,id));
 const choose=send&&last?(ai?'<div class="groupPick"><small>'+(speakers.length?'One AI reply · Pick who texts':'Everyone else is busy')+'</small>'+
   '<div class="pills">'+speakers.map(id=>btn('mobile:voice:'+g.id+':'+id,contactName(s,id),'spark')).join('')+'</div></div>':
   '<small>Choose a dialogue model in Settings to get group replies.</small>'):'';
 const invite=send&&(!g.invitation||g.invitation.until<=s.time)&&groupPlaces(s).length;
 const head='<div class="smsName"><div><b>'+esc(g.title)+'</b><small>'+esc(names)+'</small></div></div>';
 launch(phoneHead(s,head,'mobile:groups',ib('mobile:people:'+g.id,'group','View members'))+
   '<div class="smsHistory" tabindex="0" aria-label="Group messages">'+(blocks||'<div class="chatEmpty"><b>'+esc(g.title)+'</b><small>You, '+esc(names)+'</small></div>')+
   meetup(s,g)+choose+'</div>'+
   (send?'<div class="smsCompose"><textarea id="smsInput" aria-label="Group text" rows="1" maxlength="1200" placeholder="Message the group…">'+esc(writing.read(key)?.text||'')+'</textarea>'+
     '<div class="smsFooter">'+ib('mobile:photo:group:'+g.id,'picture','Send photo')+
     (invite?btn('mobile:meet:'+g.id,'Invite','pin','sendOnly'):'')+
     btn('mobile:post:'+g.id,'Send','send','primary')+'</div></div>':'<div class="phoneHint">Finish your current action to text.</div>'));
 const field=$('#smsInput'),history=$('.smsHistory'),end=()=>{history.scrollTop=history.scrollHeight;};
 if(field){
   field.oninput=()=>{
     field.style.height='auto';field.style.height=Math.min(116,field.scrollHeight)+'px';
     writing.put(key,field.value);
     $('[data-act="mobile:post:'+g.id+'"]').disabled=!field.value.trim();
     end();
   };
   field.onfocus=end;field.oninput();
 }
 end();requestAnimationFrame(end);
}
function invitation(s,g){
 const places=groupPlaces(s);
 section(s,'Invite the group',chatLink(g.id),sel('meetWhere','Where?',Object.fromEntries(places.map(k=>[k,s.config.locations[k]])),places[0])+
    sel('meetWhen','Start time',Object.fromEntries([30,60,120,240,480,1440].map(n=>[n,dayTime(s.time+n)])),60)+
    '<small>The group meets for 40 minutes. People check their schedules when they read your message. You decide when to head over. Sending an invitation won’t use an AI reply.</small>',
    'mobile:invite:'+g.id,'Send invite','pin');
}
function picture(s,type,id){
 const group=type==='group',g=group&&groupById(s,id);
 if(group?!g:!hasNumber(s,id))return;
 const self=dressed(s,'player').portrait;
 const mine=portraitKeys.includes(self)?avatarFile(self):/^data:image\/(png|jpeg|webp);base64,/.test(self)?self:null;
 const src={place:sceneFile(s.config,s.place,areaKey(s),roomTitle(s)),...(mine?{me:mine}:{})};
 const back=group?chatLink(id):'sms:'+id;
 section(s,'Send a photo',back,'<b>To '+esc(group?g.title:contactName(s,id))+'</b>'+
   sel('photoSource','Choose a photo',{place:'Here · '+s.config.locations[s.place],...(mine?{me:'My character portrait'}:{}),file:'Picture from my device'},'place')+
   '<input type="file" id="photoFile" aria-label="Choose a picture" accept="image/jpeg,image/png,image/webp" hidden>'+
   '<img alt="Photo preview" id="photoPreview" src="'+esc(src.place)+'">'+
   area('photoCaption','Caption','','Describe the photo in your own words',480)+
   '<small>The photo stays in your story and full backups. AI replies see only what you write. No reply is ordered when you send.</small>',
   'mobile:sendPhoto:'+type+':'+id,'Send photo','send');
 const input=$('#photoFile'),preview=$('#photoPreview'),source=$('[data-field=photoSource]');
 let fileVersion=0;
 source.onchange=()=>{
   fileVersion++;input.hidden=source.value!=='file';preview.hidden=!input.hidden;
   if(input.hidden)preview.src=src[source.value];
   else{input.value='';preview.removeAttribute('src');}
 };
 input.onchange=async()=>{
   const file=input.files[0],version=++fileVersion;preview.hidden=true;preview.removeAttribute('src');
   if(!file||file.size>20*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return toast('Choose a PNG, JPEG or WebP up to 20 MB.');
   const reader=new FileReader();
   reader.onload=async()=>{
     try{
       const jpeg=await photoJPEG(reader.result);
       if(version===fileVersion){preview.src=jpeg;preview.hidden=false;}
     }catch(e){toast(e.message);}
   };
   reader.onerror=()=>toast('The photo could not be opened.');
   reader.readAsDataURL(file);
 };
}
export async function mobileAction(s,key,{ai,save,change,send,latest,redraw,blocked}){
 if(!s||!hasPhone(s.config))return;
 const [,op,k,id]=key.split(':'),g=groupById(s,k);
 const backTo=async(groupId,actor)=>{
    const t=latest();if(!t||t.id!==s.id||t.pending||blocked())return;
    if(groupId){
       const next=groupById(t,groupId);if(!next)return;
       if(readGroupThread(next))await save();
       return chat(t,next,ai);
    }
    return openMessages(t,actor,0,ai);
 };
 switch(op){
   case 'groups':return listChats(s);
   case 'people':if(g)return section(s,g.title,chatLink(g.id),
     '<b>People in this chat</b><small>Messages stay in this group. Start another group to change who receives them.</small>'+
     g.members.map(id=>choice('sms:'+id,contactName(s,id),canRead(s,id)?'Available · Open private messages':'Away · Open private messages','message')).join(''));
     return;
   case 'chat':if(g)return backTo(k);return;
   case 'options':return phoneOptions(s);
   case 'apply':
     handset(s).timing=get('phoneTiming');tickPhone(s);await save();
     return phoneHome(s,'messages',ai);
   case 'edit':if(hasNumber(s,k))return section(s,'Edit contact','sms:'+k,field('alias','Nickname for '+labelFor(s,k),s.phone?.aliases?.[k]||'','maxlength="36"')+
      '<small>Only your phone uses this name. Clear it to show their usual name.</small>','mobile:name:'+k,'Save');return;
   case 'name':setAlias(s,k,get('alias'));await save();return backTo(null,k);
 }
 if(!canUsePhone(s))return toast('Finish your current action first.');
 switch(op){
   case 'create':return createChat(s);
   case 'start':{
     const members=Object.keys(s.config.cast).filter(id=>$('[data-field="member-'+id+'"]')?.checked);
     const title=get('groupName');let group;
     await change(next=>{group=newChat(next,title,members);});
     if(group)return backTo(group.id);
     break;
   }
   case 'drop':case 'post':{
     const words=$('#smsInput').value;
     const address=op==='drop'?directKey(s,k):groupKey(s,g);
     await change(next=>{
       const result=op==='drop'?sendOnly(next,k,words):postGroup(next,k,words);
       if(result!==false)writing.consumeAfterSave(next,address);
       return result;
     });
     if(latest()===s)return;
     if(op==='post')return backTo(k);
     detach(s,k);redraw();return backTo(null,k);
   }
   case 'meet':if(g)return invitation(s,g);break;
   case 'invite':{
     const place=get('meetWhere'),minutes=+get('meetWhen');
     await change(next=>inviteGroup(next,k,place,minutes));if(latest()!==s)return backTo(k);break;
   }
   case 'voice':
     await send({text:'',lead:{id,groupId:k}});
     if(latest()!==s&&latest()?.log.at(-1)?.groupId===k&&latest().log.at(-1).text)return backTo(k);
     break;
   case 'back':case 'reply':return send({text:'',lead:{id:k,callback:op==='back',delayed:op==='reply'}});
   case 'photo':return picture(s,k,id);
   case 'sendPhoto':{
     const preview=$('#photoPreview'),caption=get('photoCaption');
     if(!preview?.getAttribute('src')||preview.hidden)return toast('Choose a photo first.');
     const data=await photoJPEG(preview.src);
     if(!preview.isConnected||latest()!==s)return;
     await change(next=>sendPicture(next,k==='group'?{groupId:id}:{id},caption,data));
     if(latest()!==s)return backTo(k==='group'?id:null,id);
     break;
   }
 }
}
