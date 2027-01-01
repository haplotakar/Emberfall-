import {campaignControls} from './campaign-ui.js';
import {profileSuffix} from './dialogue-routing.js';
import {incidentDeck,moveBadge} from './incident-deck.js';
import {activeLead} from './thread-ui.js';
import {inDanger} from './incidents.js';
import {offerable} from './surprises.js';
import {publicMotion} from './memory.js';
import {residentFace} from './resident-look.js';
import {activityBar} from './pastime-ui.js';
import {currentTown,townName,local} from './locality.js';
import {displayFor,labelFor,invitedRelative} from './connections.js';
import {$,esc,btn,ib,icon} from './ui.js';
import {queuedNote,phoneButton,notification,callBar,ringingCard} from './phone-ui.js';
import {roomTitle,areaKey} from './rooms.js';
import {currentContact} from './initiative.js';
import {replyChoices} from './topics-ui.js';
import {relationshipChip} from './relationship-ui.js';
import {planChip,waitButton} from './plans-ui.js';
import {activePlans,currentProposal} from './agenda.js';
import {backendName} from './conversation.js';
import {connected,hasPhone} from './phone.js';
import {dressed,garment,atShop} from './wardrobe.js';
import {tripCard,bindTrip,placeChip,routeView} from './travel-ui.js';
import {transcriptRendered} from './keyboard.js';
import {cast,spots,items,day,clock,present,activity,hint} from './world.js';
import {themeText,sceneFile,portraitKeys,avatarFile,activate} from './settings.js';
import {suggestions,interpret} from './engine.js';
import {gestureLine} from './phone-reactions.js';
import {objective} from './adventure.js';
export function portrait(c,cls=''){
  const key=c.portrait||'';
  const src=portraitKeys.includes(key)?avatarFile(key):/^data:image\/(png|webp|jpeg);base64,/.test(key)?key:'';
  return '<span class="face '+cls+'">'+(src?'<img alt="" src="'+src+'">':(c.generated&&(Number.isInteger(c.residentId)&&c.look||c.storyEnemy)||c.custom&&c.look&&c.worldKey?.startsWith('circle-'))?residentFace(c):icon('user',24))+'</span>';
}
export function stats(s){
  const cap=s.config.player.maxMana;
  const stat=(ico,color,name,n,max)=>'<span class="stat '+color+'">'+icon(ico,16)+'<span>'+name+'</span><b>'+n.toLocaleString()+'<i> / '+max.toLocaleString()+'</i></b><span class="track"><span style="width:'+(max?100*n/max:0)+'%"></span></span></span>';
  return '<div class="stats">'+stat('heart','hp','HP',s.hp,10)+(s.config.magic?stat('drop','mp','MP',s.mana,cap):'')+'</div>';
}
export const display=(r,s)=>r.literal||['you','thought'].includes(r.who)?r.text:themeText(r.text,r.who,s.config);
export function message(r,s,busy=false,beat=null,index=0){
  if(!beat&&r.beats?.length&&!r.channel){
    const flow=r.beats.map((part,n)=>message(r,s,busy,part,n)).join('');
    return '<section class="performance" aria-label="Reply from '+esc(labelFor(s,r.who))+'">'+flow+'</section>';
  }
  if(r.delivery==='pending')return '';
  if(r.delivery==='failed'){
    const action=s.lastReply&&s.log[s.lastReply.index]===r?'regenerate':s.lastReply?.retryNext&&s.log[s.lastReply.retryNext.index]===r?'retryNext':null;
    return '<div class="undelivered" role="status"><div><b>'+esc(labelFor(s,r.who))+' · '+esc(backendName(r.source?.backend)+profileSuffix(r.source?.route))+'</b><small>'+esc(r.problem||'No answer received.')+'</small>'+planChip(r,s)+'</div>'+
      (!busy&&action?btn(action,'Retry','refresh','light'):'')+'</div>';
  }
  const visible=r.glance&&r.channel&&cast[r.who]?message({who:'narrator',time:r.time,literal:true,text:gestureLine(labelFor(s,r.who),r.glance)},s,busy):'';
  if(r.channel==='text')return visible+notification(s,r,busy);
  const motion=beat?.kind==='action',first=!index,last=!beat||index===r.beats.length-1;
  const who=motion?'narrator':r.who,person=cast[who],you=who==='you',own=you||who==='thought';
  if(who==='event'||who==='roll')return '<div class="event '+(r.ok===false?'miss':'')+'">'+(who==='roll'?icon('dice',18):'<i></i>')+esc(['event','narrator'].includes(who)?displayFor(s,display(r,s)):display(r,s))+'</div>';
  const name=person?labelFor(s,who):(own?who==='thought'?'Private thought':s.name==='Traveler'?'You':s.name:'Narrator');
  const prose=beat?(motion?esc(r.incidentTag?publicMotion(s,r,beat.text):displayFor(s,beat.text)):'<q>'+esc(beat.text)+'</q>'):r.segments?r.segments.map(seg=>seg.kind==='think'?'<span class="mind">'+icon('lock',13)+' ('+esc(seg.text)+')</span>':seg.kind==='do'?'<em>'+esc(seg.text)+'</em>':esc(seg.text)).join(' '):esc(['event','narrator'].includes(who)?displayFor(s,display(r,s)):display(r,s)).replace(/“([^”]*)”/g,'<q>$1</q>');
  const id=own?'player':r.who,look=r.outfit||'base';
  const clothing=(!beat||person&&index===r.beats.findIndex(p=>p.kind==='speech'))&&r.channel!=='call'&&r.outfit&&(person||own)?'<button type="button" class="wornLabel" data-act="wardrobe:'+esc(id)+':'+esc(look)+'">'+esc(garment(s,id,look).name)+'</button>':'';
  const buy=r.shopOffer&&atShop(s)?btn('reviewBuy:'+s.log.indexOf(r),'Review purchase','bag','placeChip'):'';
  const avatar=person||own?portrait(dressed(s,id,look)):'<span class="face storyteller">'+icon('feather',24)+'</span>';
  const label=first&&r.source?btn('receipt:'+s.log.indexOf(r),backendName(r.source.backend)+profileSuffix(r.source.route),'','viaModel'):'';
  const metadata=(first?'<time>'+esc(clock(r.time))+'</time>'+label:'')+(last&&s.lastReply&&s.log[s.lastReply.index]===r?ib('regenerate','refresh','Regenerate reply','retry'):'');
  const connection=motion&&first?'<span>'+esc(labelFor(s,r.who))+'</span>':r.channel==='call'?'<span class="callMark">'+icon('phone',14)+' Call</span>':r.unsent?'<span>Only you</span>':'';
  return visible+'<article class="message '+(person?'npc':own?'self':'narrator')+(who==='thought'?' thought':'')+'"><button class="by" data-act="'+(motion?'who:'+r.who:person?'who:'+who:own?'player':'journal')+'" aria-label="'+esc(name)+'">'+avatar+'</button><div><div class="byline"><b>'+esc(name)+'</b>'+connection+(r.target&&cast[r.target]?'<span>to '+esc(labelFor(s,r.target))+'</span>':'')+(who==='thought'?icon('lock',14):'')+metadata+'</div>'+clothing+'<div class="prose">'+prose+'</div>'+(last?relationshipChip(s,r)+planChip(r,s)+placeChip(s,r)+buy:'')+'</div></article>';
}
function askRoll(s){
  const q=s.pendingCheck;if(!q)return '';
  const t=q.turn,parts=interpret(t.text,t.mode),needed=Math.max(1,q.dc-q.bonus);
  const action=message({who:'you',segments:parts.segments,text:parts.visible,target:t.target,time:s.time},s);
  const desc=q.campaignMove?'A natural 20 improves the outcome by one step. A natural 1 lowers it by one.':t.customMove?(t.customMove.success||'Can you make your move work?'):
    s.incident?(q.title==='Melee'?'There’s a moment to act before they can react. Can you stop them?':
      q.title==='Persuasion'?'The next few words could change how this ends. Will they listen?':
      q.title==='Sleight of hand'?'Can you draw their attention elsewhere?':
      q.title==='Dexterity'?'Can you make it clear in time?':
      q.title==='Insight'?'Can you put the clues together in time?':'Can you pull this off under pressure?'):
    q.title==='Dexterity'&&s.place==='docks'&&/box|lock|latch/.test(parts.visible)?'The latch catches. Can you work it free without a key?':
    q.title==='Magic'?'The spell gathers at your fingertips. Can you hold it steady?':
    q.title==='Melee'?'There’s a brief opening. Can you get past their guard?':
    q.title==='Sleight of hand'?'Can you take it without being noticed?':
    q.title==='Persuasion'?'The room goes quiet. Will your argument land?':
    q.title==='Insight'?'Something feels out of place. Can you spot it?':
    q.title==='Strength'?'It will take a determined effort. Can you manage it?':'This will take a steady hand.';
  return action+'<article class="message narrator rollRequest"><div><span class="face storyteller">'+icon('feather',24)+'</span></div><div><div class="byline"><b>Narrator</b><time>'+esc(clock(s.time))+'</time></div>'+
    '<p class="prose">'+esc(desc)+'</p><div class="rollcard"><div class="flex">'+icon('dice',25)+'<b>'+esc(q.title)+(q.bonus<0?' −':' +')+Math.abs(q.bonus)+'</b><span>Target '+q.dc+'</span></div>'+
    (t.sms?'<small>'+icon('message',14)+' Text to '+esc(labelFor(s,t.sms.id))+' will send with your roll.</small>':'')+
    (q.campaignMove?'<small>Beat the target by 10 for a critical success. Miss by 10 for a critical failure.</small>':'<small>Roll '+needed+' or higher on a d20 to succeed.</small>')+
    btn('rollCheck','Roll d20','dice','primary')+'<div class="flex">'+btn('manualRoll','Enter my roll','','light')+btn('cancelRoll','Cancel action','','light')+'</div></div></div></article>';
}
function outreachCard(s,here,ai){
 if(inDanger(s))return '';
 const q=currentContact(s,here);if(!q)return '';
 const [title,label,ic]=q.channel==='call'?['Incoming call','Answer','phone']:
    q.channel==='text'?['Incoming text','Open text','message']:['Wants a word','Listen','chat'];
 const suffix=':'+q.id+':'+q.at;
 const cost=ai==='cloud'?'1 OpenRouter reply · May cost credits':ai==='local'?'1 on-device reply':'Built-in dialogue';
 return '<aside class="outreach" aria-label="Character reaching out">'+
   '<div>'+portrait(dressed(s,q.id))+'<div><small>'+icon(ic,14)+esc(title)+' · '+clock(q.at)+'</small><b>'+esc(labelFor(s,q.id))+'</b></div></div>'+
   '<div class="pairs">'+btn('passContact'+suffix,'Not now','','light')+btn('acceptContact'+suffix,label,ic,'primary')+'</div>'+
   '<small>'+esc(cost)+'</small></aside>';
}
import {availableGroup} from './group-talk.js';
export function refresh(s,mode,target,busy,ai,scroll=true){
  activate(s.config);
  const here=present(s),time=s.time%1440,active=connected(s),ringing=active?.mode==='ring';
  $('#app').classList.toggle('canPhone',hasPhone(s.config));
  $('#app').classList.toggle('onCall',active?.mode==='call');
  $('#app').classList.toggle('ringing',ringing);
  $('#connection').hidden=active?.mode!=='call';
  $('#connection').innerHTML=callBar(s);
  $('#activityNow').innerHTML=activityBar(s);
  $('#nav').innerHTML=btn('worlds','Worlds','world','toplink')+phoneButton(s)+btn('journal','Journal','journal','toplink')+btn('pack','Inventory','bag','toplink')+ib('settings','settings','Settings','gear');
  $('#routeView').innerHTML=routeView(s);
  const title=s.config.atlas&&!s.trip?roomTitle(s):'';
  $('#hero').style.backgroundImage=s.trip?'none':'url("'+sceneFile(s.config,s.place,areaKey(s),title)+'")';
  const roomLink=title?btn('rooms',title,'pin','roomLink'):'';
  $('#location').innerHTML='<div class="hero-title"><button class="eyebrow" data-act="worlds">'+icon('pin',15)+esc(currentTown(s)===local?s.config.title:townName(s.config,currentTown(s)))+icon('down',13)+'</button><h1>'+esc(s.trip?'To '+spots[s.trip.to].name:spots[s.place].name)+'</h1><button class="time" data-act="wait">'+icon(time>=1080||time<360?'moon':'sun',18)+' Day '+day(s.time)+'<i></i>'+clock(s.time)+icon('down',14)+'</button></div><div class="hero-actions">'+roomLink+btn(s.trip?'road:view':'travel',s.trip?'Route':'Travel','map','travel')+'</div>';
  const people=here.map(id=>'<button class="resident" data-act="who:'+id+'">'+portrait(dressed(s,id))+'<span><b>'+esc(labelFor(s,id))+'</b><small>'+esc(cast[id].role)+'</small></span>'+icon('chev',16)+'</button>').join('')||'<small>No one is with you right now.</small>';
  $('#side').innerHTML='<button class="playerline" data-act="player">'+portrait(dressed(s,'player'))+'<span>'+esc(s.name)+'</span>'+icon('chev',16)+'</button><button class="vitals" data-act="player">'+stats(s)+'</button><div class="near"><h3>Nearby <span class="count">'+here.length+'</span></h3>'+people+'</div><button class="cluster" data-act="nearby" aria-label="Nearby characters">'+(here.map(id=>portrait(dressed(s,id))).join('')||icon('group'))+icon('chev',15)+'</button><div class="worldmenu">'+btn('wait','Pass time','hourglass')+btn('dice','Roll dice','dice')+btn('selectScene','Select scene','journal')+'</div>';
  const story=$('#story'),old=story.scrollTop;
  story.innerHTML=ringing?ringingCard(s):s.log.map((r,i)=>busy&&(s.lastReply?.index===i||s.lastReply?.follow?.index===i)?'':message(r,s,busy)).join('')+(busy?'<div class="event typing" role="status">Waiting for '+backendName(s.lastReply?.backend||ai)+' · '+esc(s.lastReply?.id?labelFor(s,s.lastReply.id):'Reply')+'</div>':askRoll(s)+tripCard(s)+outreachCard(s,here,ai));
  bindTrip(s);
  $('#app').classList.toggle('awaiting',!!s.pendingCheck||!!s.invite||ringing);
  $('#attached').innerHTML=queuedNote(s,ai);
  const lead=target&&here.includes(target)?target:here.includes(s.last)?s.last:!s.awaitAddress&&here.length===1?here[0]:null;
  const prompt=ai&&lead&&!active&&!s.pendingCheck&&!s.trip&&!s.invite?btn('lead:'+lead,'Let '+(invitedRelative(s,lead)||labelFor(s,lead).split(' ')[0])+' lead','spark','pill'):'';
  const controls=[];
  if(ai&&s.config.atlas&&here.length&&!active&&!s.pendingCheck&&!s.trip&&!s.invite){
    if(here.length>1||!lead)controls.push(btn('nearby','Nearby','group','pill'));
    if(lead){
      const person=s.people[lead];
      if(activePlans(person,s.time).length||currentProposal(person,s.time))controls.push(btn('plans','Plans','hourglass','pill'));
      if(here.length>1)controls.push(btn('whisper:'+lead,'Whisper','chat','pill'));
      controls.push(btn('road:together:'+lead,'Travel together','map','pill'));
    }
    controls.push(btn('rooms','Explore here','pin','pill'));
  }
  const replies=!busy&&!s.pendingCheck&&!s.invite&&!s.trip&&(active?.mode==='call'||!active&&here.length===1)?
    replyChoices(s,active?.id||lead,active?'call':'room'):'';
  const join=busy?'':availableGroup(s,here).map(id=>btn('groupReply:'+id,'Let '+labelFor(s,id).split(' ')[0]+' answer'+(ai?' · 1 AI reply':''),'group','pill')).join('');
  const gift=!busy&&here.length===1&&offerable(s,here[0],here)?btn('gift:'+here[0],labelFor(s,here[0]).split(' ')[0]+' has a gift','spark','pill'):'';
  const situation=!busy&&inDanger(s)&&!active&&!s.pendingCheck&&!s.invite;
  const inScene=situation?incidentDeck(s,ai,here):'';
  $('#suggestions').classList.toggle('sceneDeck',!!situation);
  if(situation)$('#suggestions').scrollLeft=0;
  const leadButton=!active&&!s.pendingCheck&&!busy&&!s.trip&&!s.invite?activeLead(s):'';
  const campaign=campaignControls(s,busy||s.pendingCheck||active||s.trip||s.invite||situation);
  $('#campaignNow').innerHTML=campaign.bar;
  $('#suggestions').innerHTML=inScene||(busy&&inDanger(s)?'':campaign.pills+(busy?'':waitButton(s,'pill'))+gift+join+leadButton+replies+prompt+suggestions(s).map((t,i)=>btn('tip:'+i,themeText(t.label),t.icon,'pill')).join('')+controls.join(''));
  setMode(s,mode,target,ai,active);
  $('#send').innerHTML=icon(busy?'close':'send',21);
  $('#send').setAttribute('aria-label',busy?'Stop generation':'Send');
  $('#app').classList.toggle('busy',busy);
  // The composer and suggestions change the remaining height on phones.
  // Scroll after they have rendered, and once fonts settle if still reading
  // the same last message. Never pull the player back from older dialogue.
  story.scrollTop=scroll?story.scrollHeight:old;
  transcriptRendered(scroll);
  if(scroll&&document.fonts?.status==='loading'){
    const row=story.lastElementChild,top=story.scrollTop;
    document.fonts.ready.then(()=>{
      if(story.lastElementChild===row&&Math.abs(story.scrollTop-top)<2)story.scrollTop=story.scrollHeight;
    });
  }
}
export function setMode(s,mode,target,ai,active=null){
  $('#modes').innerHTML=['say','do','think'].map(key=>btn('mode:'+key,key[0].toUpperCase()+key.slice(1),key==='say'?'chat':key,'mode '+(mode===key?'active':''),'aria-pressed="'+(key===mode)+'"')).join('')+'<span class="spacer"></span>'+btn('ai',backendName(ai),'spark','dialogueMode'+(ai?' on':''),'title="Character dialogue settings"')+ib('actions','plus','More actions');
  $('#input').placeholder=mode==='think'?'Only you can see this thought…':mode==='do'?'What do you do?':active?'Speak to '+labelFor(s,active.id)+'…':target?'Say something to '+labelFor(s,target)+'…':'Say, *act*, or (think)…';
  $('#target').innerHTML=(target&&mode!=='think'?'<button data-act="untarget">To '+esc(labelFor(s,target))+' '+icon('close',15)+'</button>':'')+(mode!=='think'?moveBadge(s):'');
}
export const currentAim=s=>s.mission?objective(s):themeText(hint(s),'',s.config);
export const pic=(cfg,k)=>'<img class="land" src="'+sceneFile(cfg,k)+'" alt="">';
