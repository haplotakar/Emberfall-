import {changeLife,decideChange,gatherReply,eventNames} from './community.js';
import {dayTime} from './agenda.js';
import {formatMoney} from './regions.js';
import {activate} from './settings.js';
import {planDay} from './life.js';
import {$,btn,choice,esc,panel,toggle,toast} from './ui.js';
import {decideGift,offerable} from './surprises.js';
import {labelFor} from './connections.js';
import {present,add,memory,cast} from './world.js';
import {dayNo} from './life-story.js';
const small=text=>'<small>'+esc(text)+'</small>';
export function lifeControl(s){
 const opts=s.lifeOptions||{};
 panel('Independent life','<p>Choose what can happen as game time passes. These settings belong to this story and follow it into linked scenes.</p>'+
   (s.config.atlas?toggle('townGrowth','Meet locals off screen',opts.townGrowth!==false,'Cast members can meet residents during their own time in public places. Turning this off keeps existing ties.')+
    toggle('society','Social gatherings',!!opts.society,'Friends organize outings, introduce each other and make invitations. Existing plans take priority.')+
    '<div id="reviewChanges">'+toggle('changes','Review big changes',!!opts.changes,'See suggestions for work, family or shared homes before anything changes.')+'</div>':
    choice('legacyTown','Add a town to this older world','Keep this scene and add a population to unlock gatherings.','world'))+
   toggle('giveGifts','Personal gifts',!!opts.gifts,'Someone close may pick up a small gift from their own savings while visiting a shop. They wait for a moment alone with you.')+
   small('These choices run on your device. They never start an AI request or use real money.')+
   (s.keepsakes?.length?'<h3>Gifts received</h3>'+s.keepsakes.map(e=>'<p>'+esc(e.label)+small(labelFor(s,e.from)+' · Day '+dayNo(e.time))+'</p>').join(''):''),
   btn('lifeApply','Save settings','check','primary'),'journal');
 if(s.config.atlas){
   const box=$('[data-field=society]'),refresh=()=>$('#reviewChanges').hidden=!box.checked;
   box.onchange=refresh;refresh();
 }
}
export function livingAction(s,key,change){
 const [a,id,reply]=key.split(':');
 if(a==='living')return lifeControl(s);
 if(a==='lifeApply'){
    const gifts=$('[data-field=giveGifts]').checked;
    const society=!!$('[data-field=society]')?.checked,changes=society&&!!$('[data-field=changes]')?.checked;
    const townGrowth=$('[data-field=townGrowth]')?.checked!==false;
    return change(next=>changeLife(next,{gifts,society,changes,townGrowth}),'Independent life');
 }
 if(a==='socialLog')return socialLog(s,id==='private');
 if(a==='outing')return outing(s,Number(id));
 if(a==='inviteReply')return change(next=>gatherReply(next,Number(id),reply==='yes'),'Invitation');
 if(a==='pendingIdea')return ideaSheet(s,Number(id));
 if(a==='ideaReply')return change(next=>{
   const members=decideChange(next,Number(id),reply==='yes',add,memory);
   if(members.length){activate(next.config);for(const k of members)planDay(next,cast,k);}
 },'Life decision');
 if(!offerable(s,id,present(s)))return toast('Wait for a quiet moment together.');
 const g=s.people[id].surprise;
 if(reply)return change(next=>decideGift(next,id,reply==='yes',present(next),add,memory),'A gift');
 panel('A small surprise','<h3>'+esc(labelFor(s,id))+'</h3><p>'+esc(labelFor(s,id)+' offers you '+g.label+'.')+'</p>'+
    small('Accept, politely decline, or close this to decide later.'),
    btn('gift:'+id+':no','Decline','','secondary')+btn('gift:'+id+':yes','Accept','check','primary'));
}

export function societyLink(s){
 if(!s.community||!s.lifeOptions?.society)return '';
 const h=s.community;
 const invites=h.gatherings.filter(e=>e.invited&&!e.cancelled&&e.until>s.time&&!e.rsvp);
 return choice('socialLog','Invitations & news',invites.length?invites.length+' waiting for you':h.ideas.length?h.ideas.length+' life decisions to review':'Gatherings and changes you’ve seen.','group');
}
const place=(s,k)=>s.config.locations?.[k]||'Nearby';
function socialLog(s,director){
 const h=s.community;
 const list=h.events.filter(e=>director||e.seen&&!e.quiet);
 const pending=h.gatherings.filter(e=>e.until>s.time&&!e.cancelled&&(director||e.invited));
 panel(director?'Behind the scenes':'Invitations & news',
   (director?small('Director view · Private details. Your player won’t learn them here.'):'')+
   (pending.length?'<h3>Coming up</h3>'+pending.map(e=>choice(director&&!e.invited?'socialLog:private':'outing:'+e.id,e.title,
     labelFor(s,e.host)+' · '+dayTime(e.at)+' · '+place(s,e.place)+(e.rsvp==='going'?' · Going':e.rsvp==='pass'?' · Declined':''),'hourglass')).join(''):'')+
   (director&&h.ideas.length?'<h3>Life decisions</h3>'+
      h.ideas.map(e=>choice('pendingIdea:'+e.key,eventNames[e.type]+' · '+s.config.cast[e.id].name,e.reason,'edit')).join(''):'')+
   (!director?choice('socialLog:private','Behind the scenes',h.ideas.length?h.ideas.length+' decisions · Includes private events and secrets.':'Director view · Includes private events and secrets.','eye'):'')+
   '<h3>Recent events</h3>'+
   (list.length?[...list].slice(0,45).map(e=>'<p>'+small(dayTime(e.time)+' · '+eventNames[e.type])+esc(e.text)+'</p>').join(''):
    small(director?'This fills in as time passes.':'Only invitations and events you know about appear here.')),
   btn('living','Life settings','settings','secondary'),director?'socialLog':'journal');
}
function outing(s,key){
 const e=s.community?.gatherings.find(e=>e.id===key&&e.invited&&!e.cancelled&&s.time<e.until);
 if(!e)return toast('That gathering is over.');
 panel(e.title,'<h3>'+esc(dayTime(e.at))+'</h3><p>'+esc(place(s,e.place))+'</p>'+
  small(labelFor(s,e.host)+' invited you. You’ll need to travel there yourself. Your other plans stay in place.')+
  (s.place!==e.place?choice('go:'+e.place,'Go there now','Travel takes time.','map'):small('You are at the venue. Meet at the entrance.'))+
  (e.rsvp?'<p>'+esc(e.rsvp==='going'?'You’re going.':'You declined.')+'</p>':''),
  btn('inviteReply:'+key+':no','Decline','','secondary')+btn('inviteReply:'+key+':yes','I’ll be there','check','primary'),'socialLog');
}
function ideaSheet(s,key){
 const e=s.community?.ideas.find(e=>e.key===key);
 if(!e)return toast('That decision has passed.');
 const name=s.config.cast[e.id].name,withName=e.partner?s.config.cast[e.partner].name:'';
 const body=e.type==='career'?name+' could move from '+e.role+' to '+e.next+'.':
    e.type==='move'?name+' and '+withName+' could share '+(e.home?place(s,e.home):'a new place of their own')+'. Both addresses will update.':
    e.type==='business'?name+' could spend '+formatMoney(s.config,30)+' of their own savings to open '+e.market+' and work there.':
    name+' wants to introduce a relative. You can design the new adult character and choose how they know the couple.';
 panel(eventNames[e.type],small('Director view · '+dayTime(e.at))+'<h3>'+esc(name)+'</h3><p>'+esc(body)+'</p>'+
   small(e.reason)+'<p>Applies to this story. Your starting character cards stay as you made them.</p>',
   btn('ideaReply:'+key+':no','Decline','','secondary')+
   (e.type==='family'?btn('family:'+e.id,'Create family','group','primary'):btn('ideaReply:'+key+':yes','Approve','check','primary')),'socialLog:private');
}
