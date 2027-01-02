import {controlIncident,moveFor,setMove} from './incident-deck.js';
import {openWithModel} from './incident-chat.js';
import {builtInPart} from './incident-cast.js';
import {mobileAction} from './handset-ui.js';
import {showNetwork} from './network-ui.js';
import {townMap} from './town-map.js';
import {openStreets} from './streets.js';
import {leadLink,threadsAction} from './thread-ui.js';
import {incidentAction,incidentLink} from './incident-ui.js';
import {eventLink} from './event-options.js';
import {livingAction,societyLink} from './living-ui.js';
import {albumLink,albumAction} from './life-story-ui.js';
import {characterChanges,temperamentQuestions} from './temperament.js';
import {physicalSheet,poseSheet,savePose} from './physical-ui.js';
import {automaticSpeaker,setGroupPolicy,roomLabel} from './group-talk.js';
import {directionPanel,saveDirection,roomPanel} from './direction-ui.js';
import {editWorld,worldAction} from './world-editor.js';
import {familyConfig,applyConnection,sceneCards,scenePair} from './cast-links.js';
import {openLinks,spouseButton,linkAction} from './links-ui.js';
import {circleButton,openCircle,circleAction} from './circle-ui.js';
import {addCircle} from './circles.js';
import {familyButton,openFamily,familyAction} from './family-ui.js';
import {namesLink,openNames,namesAction} from './addressing-ui.js';
import {sceneHistory,pastAction} from './past-ui.js';
import {prepareCast,worldKey,initialCards,addToScene} from './world-cast.js';
import {roles,playerRole} from './relationship-titles.js';
import {deviceTest,engineLabel,enginePanel,saveEngine,legacyTownPanel} from './device-test.js';
import {snapshot} from './snapshot.js';
import {relationshipControl,relationshipPanel,recordRelationship,reviewHistory,confirmHistory} from './relationship-ui.js';
import {scanStories,reviewSaved} from './relationship-review.js';
import {canRecordWedding,recordWedding} from './wedding.js';
import {activityLink,pastimePanel,controlPastime} from './pastime-ui.js';
import {residentPanel} from './population-ui.js';
import {canSeeResidents} from './residents.js';
import {townsPanel,createTownPanel,createTown} from './town-ui.js';
import {pruneStrangers} from './stranger-memory.js';
import {displayFor,hasNumber,labelFor,knownToPlayer,interestLevel,playerStage,setStartingCommitment,restoreNumbers} from './connections.js';
import {activePopulation,townEngine} from './population.js';
import {sameTown,townInfo,currentTown} from './locality.js';
import {operateDoor} from './hearing.js';
import {roomSound,earshot,useLabel} from './house.js';
import {keepBedrooms,sleepingPlan} from './bedrooms.js';
import {isAddress,placeKind,playerHome} from './map.js';
import {$,esc,btn,ib,choice,icon,panel,panelAlert,close,toast,area,sel,field,toggle,readFields,pickFile,arr} from './ui.js';
import {contactPace,currentContact,passContact} from './initiative.js';
import {promiseLink,promisesAction} from './commitments-ui.js';
import {planLink,plansAction,waitButton} from './plans-ui.js';
import {restorePromises} from './commitments.js';
import {restoreTextPlans} from './plans.js';
import {campaignPanel,modeLink} from './campaign-ui.js';
import {playStyle} from './campaign.js';
import {routeKey,alternateProvider,selectSession,storedRoute,preferences} from './dialogue-routing.js';
import {entry as routingLink,setup,preview,pick} from './routing-ui.js';
import {restoreHosts} from './visits.js';
import {residence,homeOf,householdLabel} from './residences.js';
import {applyMapChange,populateLegacy} from './map-changes.js';
import {areaKey,areas,roomTitle} from './rooms.js';
import {moveRoom,useModel,atDoor} from './world.js';
import {characters,replyDetails,mentionedAs} from './cast-ui.js';
import {connected,hasPhone,canUsePhone,canShow,dial,answerCall,endCall,readThread} from './phone.js';
import {phoneHome,openMessages,reviewMessage,attached,attach,detach} from './phone-ui.js';
import {cast,ids,items,spots,add,advance,awayMinutes,activity,clock,day,journey,bond,present,observe,note,arrival} from './world.js';
import {selfAware,belief,visibleToPlayer,apparentNature,resetBelief} from './identity.js';
import {investigate} from './heritage.js';
import {formatMoney} from './regions.js';
import {setBalance} from './finance.js';
import {memoryPanel} from './memory-panel.js';
import {decisionsPanel} from './decisions-ui.js';
import {clockPulse,clockLabels} from './game-time.js';
import {releaseExclusive} from './bonds.js';
import {draftChoice,topicsPanel,majorEvent} from './topics-ui.js';
import {travelMode,encounterModes} from './geography.js';
import {canMeet,sharesHome} from './encounters.js';
import {closet,closetAction} from './closet-ui.js';
import {garment,dressed,atShop,inCostume} from './wardrobe.js';
import {directionLink,timetableLink,episodesAction,mixAction} from './anime-ui.js';
import {hasSchool} from './school.js';
import {locationsPanel,sitesAction} from './environment.js';
import {drawingAction,outfitTrial} from './illustrate.js';
import {roadAction} from './travel-ui.js';
import {bindKeyboard} from './keyboard.js';
import {bindReading,historyAction,findScene,resetReading} from './reading.js';
import {limits,caps,saveLimits} from './completion.js';
import {planDay} from './life.js';
import {preservePins,renameVoice} from './memory.js';
import {preferredArt,artChoices,stylePanel} from './art-direction.js';
import {trialAction,trialPanel} from './tryart.js';
import {startStudio,studioAction} from './studio.js';
import {chatModels,defaultSecondModel,cydonia,exactCydonia,checkCatalog,rate,findModels,validModel} from './router.js';
import {sexOf} from './names.js';
import {currency,presets,diceModes,activate,themeText,sceneFile,relations,skills,defaultConfig} from './settings.js';
import {buildScene,sceneDefaults} from './scenes.js';
import {paintHome,sceneList,startSceneMenu} from './home.js';
import {providers as keyProviders,openKeys,hasKey,keyControls,chooseKey,forget,savedCredential} from './credentials.js';
import {stageTurn,resolveCheck,suggestions,addressedDraft} from './engine.js';
import {showRoll} from './dice.js';
import {alternateTake} from './dialogue.js';
import {portrait,stats,refresh,setMode,currentAim,pic,display} from './screen.js';
import {checkpointList,checkpointAt,readSave,list,save,worldCast,withWorldCast,getPref,setPref,loadStory,erase,uid,exportSave,saveLimit} from './store.js';
import {speciesOf,spellCost,knowsNature,mayCast} from './magic.js';
import {wizard,makeAction,incomingImage} from './maker.js';
import {respond,replaceLine,native,receivePic,startDownload,illustration,applyPicture} from './provider.js';
import {writing,composerKey,directKey} from './drafts.js';
let controller,ending=false,savingTurn=false;
function sizeInput(){
  const box=$('#input');
  box.style.height=box.value?'auto':'';
  if(box.value)box.style.height=box.scrollHeight+'px';
}
function writeInput(){
  if(s&&!writing.put(composerKey(s),$('#input').value,mode,target))warnDraft();
}
let warned=false;
function warnDraft(){
  if(!warned)toast('Draft kept in memory only. Device storage is unavailable.');
  warned=true;
}
function restoreInput(scene){
  const draft=writing.read(composerKey(scene));
  mode=draft?.mode||'say';target=draft?.target||null;
  $('#input').value=draft?.text||'';sizeInput();
}
function callTransition(prev,next){
  const oldKey=composerKey(prev);
  if(oldKey===composerKey(next))return;
  if(connected(prev)?.mode==='call')writing.consumeAfterSave(next,oldKey);
  restoreInput(next);
}
const mapUndos=new WeakSet();
let s=null,mode='say',target=null,busy=false,undo=null,sessionAI=null,stored=true;
async function commit(prior=null,change=null,quiet=false){
  if(!s)return false;
  const scene=s;
  scene.savedAt=Date.now();
  try{
    await save(scene,prior,change);
    writing.saved(scene);
    if(s===scene)stored=true;
    return true;
  }catch(e){
    if(s===scene)stored=false;
    if(!quiet)toast('Could not save on this device. Export a backup in Settings.');
    console.error(e);
    return false;
  }
}

// Only show arrivals once their transaction finishes. Guard touch events,
// keyboard submissions and Android Back while the earlier view is on screen.
async function recordTurn(prior=null,change=null){
  const app=$('#app'),notice=$('#savingTurn');
  savingTurn=true;app.setAttribute('aria-busy','true');
  const timer=setTimeout(()=>{notice.hidden=false;},220);
  try{return await commit(prior,change,true);}
  finally{
    clearTimeout(timer);notice.hidden=true;
    app.removeAttribute('aria-busy');savingTurn=false;
  }
}
async function recordLocal(prior=null,change=null,render=true){
  const ok=await recordTurn(prior,change);
  if(!ok)holdTurn(prior,[],{change});
  if(render||!ok)draw();
  return ok;
}

// A failed initial write has a checkpoint to preserve but no provider job.
// A failed final write has job IDs to acknowledge but no new checkpoint.
// Neither kind of recovery may call the model or advance the clock.
let unsavedTurn=null;
function acknowledge(keys){
  for(const id of keys){
    try{native()?.ackReply?.(id);}catch{console.warn('Saved the reply but could not clear the finished job.');}
  }
}
function holdTurn(prior,keys,local=null){
  unsavedTurn={prior,keys,local};
  $('#toast').hidden=true;
  $('#saveProblem strong').textContent=keys.length?'Reply not saved':'Turn not saved';
  $('#saveProblem p').textContent=local?'Keep this screen open. Save again to keep this turn without repeating the action.':keys.length?
    'Keep this screen open. Saving again won’t request another reply.':
    'No request was sent. Save your turn first, then choose Retry for a reply.';
  $('#app').classList.add('saveBlocked');
  $('#saveProblem').hidden=false;
}
async function saveAgain(){
  if(!unsavedTurn||navigating||busy)return;
  const {prior,keys,local}=unsavedTurn,button=$('#saveProblem .primary');
  navigating=true;button.disabled=true;button.textContent='Saving…';
  try{
    if(!await commit(prior,local?.change||null,true)){
      $('#saveProblem p').textContent='Storage is unavailable. Free up space or export a backup before leaving.';
      return;
    }
    unsavedTurn=null;
    acknowledge(keys);
    $('#saveProblem').hidden=true;
    $('#app').classList.remove('saveBlocked');
    draw(false);
    toast('Turn saved on this device.');
  }finally{
    navigating=false;button.disabled=false;button.textContent='Save again';
  }
}
let welcomeRevision=0,navigating=false,reader;
async function youngerWorlds(){
  try{
    const db=await import('./anime-store.js');
    const [saved,records]=await Promise.all([db.draft(),db.listStories()]);
    const {sets}=await import('./anime-stories.js');
    const {sceneryFile}=await import('./scenery.js');
    return {draft:saved?(saved.d?.title||'Teen cast')+' · Setup draft':'',
      records:records.map(r=>({...r,guided:true,art:sceneryFile(r.art),scene:sets[r.set]?.[0]||'Story',updated:r.date}))};
  }catch{return {records:[],error:true};}
}
async function readYounger(story,fresh=false){
  if(busy||navigating||reader||unsavedTurn)return;
  close();
  if(s){await goHome();if(s)return;}
  navigating=true;
  const host=document.createElement('section');
  host.id='reader';host.setAttribute('aria-label','Teen story');
  const cleanup=()=>{
    host.remove();reader=null;$('#welcome').inert=false;
  };
  try{
    const [{openReader},{mainTurn,quietMoment}]=await Promise.all([import('./stories-ui.js'),import('./anime-main.js')]);
    $('#welcome').inert=true;document.body.append(host);
    reader=await openReader(host,{story,fresh,extra:{turn:mainTurn,available:quietMoment},exit:()=>{cleanup();return welcome();}});
  }catch(e){cleanup();toast('The story screen could not open. Please try again.');}
  finally{navigating=false;}
}
$('#panel').addEventListener('change',async e=>{
  if(e.target.dataset.field==='createFromNames'&&s&&!busy&&!savingTurn){
    const field=e.target,scene=s,previous=scene.createFromNames;
    field.disabled=true;scene.createFromNames=field.checked;
    if(!await recordTurn()){
       scene.createFromNames=previous;field.checked=!field.checked;
       toast('Could not save the conversation setting on this device.');
    }
    field.disabled=false;
    return;
  }
  if(e.target.id==='castAges'&&e.target.value==='teens')readYounger('',true).catch(err=>toast(err.message));
});
async function welcome(){
  const token=++welcomeRevision;
  try{
    const [entries,draft,young]=await Promise.all([list(),getPref('setupDraft'),youngerWorlds()]);
    if(!s&&token===welcomeRevision)paintHome(entries,draft,false,young);
  }catch{
    if(!s&&token===welcomeRevision)paintHome([],null,true);
  }
}
async function goHome(){
  if(unsavedTurn)return $('#saveProblem .primary').focus();
  if(navigating||busy||!s)return;
  navigating=true;
  try{
    await commit();
    if(!stored)return;
    if(hasPhone(s.config))detach(s);
    resetReading();
    nextModel='';s=null;target=null;undo=null;mode='say';lastHidden=null;shared=null;
    $('#input').value='';$('#input').style.height='';
    close();await welcome();
    for(const part of ['#story','#location','#side','#connection','#attached','#target','#suggestions'])$(part).replaceChildren();
  }finally{navigating=false;}
}
async function openSave(id){
  if(navigating||busy)return;
  if(s?.id===id){close();return;}
  navigating=true;
  const row=Array.from(document.querySelectorAll('#panel .sceneChoice')).find(el=>el.dataset.act==='load:'+id);
  const detail=row?.querySelector('small'),label=detail?.textContent;
  const timer=detail&&setTimeout(()=>{
    if(!detail.isConnected)return;
    row.setAttribute('aria-busy','true');
    detail.textContent='Opening scene…';
  },220);
  try{
    const copy=await loadStory(id);
    if(!copy){toast('This save could not be found.');if(!s)await welcome();return;}
    await load(copy);
  }finally{
    clearTimeout(timer);
    if(detail?.isConnected){detail.textContent=label;row.removeAttribute('aria-busy');}
    navigating=false;
  }
}
function draw(scroll=true){
  if(!s){welcome();return;}
  document.body.classList.remove('intro');$('#welcome').replaceChildren();
  useModel(s,sessionAI);
  if(!present(s).includes(target))target=null;
  refresh(s,mode,target,busy,sessionAI?.type,scroll);
  routePreview();
}
async function resume(){
  await openKeys();
  try{
    const model=localStorage.getItem('openrouter.model');
    if(localStorage.getItem('dialogue.backend')==='openrouter'&&hasKey('openrouter')&&validModel(model)){
      sessionAI={type:'cloud',model,key:await savedCredential('openrouter'),saved:true,memoryCheck:localStorage.getItem('dialogue.memoryCheck')==='1'};
      await restoreSecond();
    }else if(native()?.hasModel()&&localStorage.getItem('useLocal')==='1')sessionAI={type:'local',memoryCheck:true};
  }catch{toast('Could not restore dialogue. Check your key in Settings.');}
  await welcome();
}
function selectBackend(kind){
  localStorage.setItem('useLocal',kind==='local'?'1':'0');
  localStorage.setItem('dialogue.backend',kind);
}
async function forgetKey(provider){
  await forget(provider);
  if((provider===alternateProvider&&secondAI?.separate)||(provider==='openrouter'&&sessionAI?.saved)){
    localStorage.removeItem(routeKey);secondAI=null;nextModel='';
  }
  if(provider==='openrouter'){
    if(sessionAI?.type==='cloud'&&sessionAI.saved)sessionAI=null;
    if(localStorage.getItem('dialogue.backend')==='openrouter')selectBackend('builtin');
  }
  toast(keyProviders[provider]+' key removed.');
}
function managedKeys(){
  const saved=Object.entries(keyProviders).filter(([k])=>hasKey(k));
  return saved.length?'<h3>Saved API keys</h3>'+saved.map(([k,v])=>'<div class="keyStatus"><span>'+esc(v)+'</span>'+btn('clearKey:'+k,'Forget key','','light')+'</div>').join(''):'';
}
async function generate(resuming=false,continueRoom=false){
  const r=s.lastReply;
  if(!r)return;
  close();
  const started=s.log[r.index]?.planChange;
  if(!resuming&&started?.kind==='visiting'&&started.time<=s.time){
    toast('That visit has already started. Use Rewind to change the reply.');
    return;
  }
  if(!sessionAI&&!resuming){
    if(r.backend||s.log[r.index]?.delivery==='failed'){
      toast('Choose a dialogue model to retry this reply.');return ai();
    }
    r.variant=((r.variant||0)+1)%4;
    if(r.incidentTag&&s.incident?.live?.tag===r.incidentTag){
      const {event}=JSON.parse(r.prompt[1].content);
      const take=builtInPart(s,r.id,event,r.sceneBeat||(r.quiet?'reply':s.incident.live.last)||'reply',r.variant,r.helpRequest);
      replaceLine(s,r,take.text,{backend:'builtin'},take.beats);
    }else replaceLine(s,r,alternateTake(s,r,r.variant));
    draw();await commit();return;
  }
  busy=true;controller=new AbortController();
  let next;
  try{next=await deliver(r,resuming);}
  finally{busy=false;controller=null;ending=false;draw();}
  if(next&&continueRoom)return continueGroup(next,true);
}
async function deliver(r,resuming){
  const key=resuming?s.pending:uid();
  // A mixed scene has independent jobs. Keep both IDs in the same save
  // before submitting either. Android can finish both after the UI closes.
  const requests=[r,...(r.follow?[r.follow]:[])];
  const sessions=resuming?requests.map(()=>sessionAI):
    requests.map(request=>selectSession(sessionAI,secondAI,s,request,nextModel));
  if(!resuming){
    nextModel='';
    if(r.follow)r.follow.job=uid();
  }
  const keys=[key,...(r.follow?[r.follow.job]:[])];
  s.pending=key;
  const savePoint=resuming||r.started?null:undo;
  for(const request of requests)request.started=true;
  // A resumed job already has a durable ID. We may collect that result
  // even if the device is full, but never start a fresh job on a failed save.
  const ready=await recordTurn(savePoint)||resuming;
  if(ready)draw();
  const run=async(request,i)=>{
    if(!ready)throw Error('Reply not requested.');
    const id=keys[i];
    if(resuming&&request.backend==='local'&&sessionAI?.type==='local'&&native()?.readReply(id)==='lost'&&!request.retried){
      request.retried=true;
      if(!await commit(null,null,true))throw Error('Couldn’t save the retry. No request was sent.');
      return respond(sessionAI,s,request,controller.signal,id,false);
    }
    return respond(sessions[i],s,request,controller.signal,id,resuming);
  };
  const results=await Promise.allSettled(requests.map(run));
  const failed=results.findIndex(item=>item.status==='rejected');
  for(const [i,result] of results.entries()){
    if(result.status!=='rejected')continue;
    const request=requests[i],row=s.log[request.index];
    if(!row||row.text)continue;
    row.delivery='failed';
    row.problem=controller.signal.aborted?'Stopped.':String(result.reason?.message||'No reply received.').slice(0,450);
    row.source={backend:request.backend==='cloud'?'openrouter':'local',model:request.model,...(request.route?{route:request.route}:{})};
    if(request.playerPlan)row.planChange=request.playerPlan;
  }
  delete r.follow;delete s.pending;
  for(const request of requests)delete request.job;
  // Each half of a mixed turn can be retried independently. No tap may
  // resubmit the successful half, or silently pay for two failed requests.
  const failures=requests.filter((_,i)=>results[i].status==='rejected');
  s.lastReply=failures[0]||r.retryNext||requests.at(-1);
  if(failures[1])s.lastReply.retryNext=failures[1];
  if((ending||r.endAfterReply)&&connected(s)?.mode==='call'){
    const last=s.log[r.index];
    if(last?.delivery==='failed'&&last.channel==='call'){
      s.log.splice(r.index,1);
      if(r.endAfterReply)add(s,'event','The call ended before the invitation was answered.',{literal:true});
    }
    const before={...s,phone:{...s.phone}};
    endCall(s);callTransition(before,s);delete s.lastReply;
  }else if(failed>=0){
    const reason=controller.signal.aborted?'Stopped.':results[failed].reason?.message||'No reply received.';
    const kept=!!s.log[requests[failed].index]?.text;
    // Failed deliveries already own a live status and a Retry button.
    // A second floating message would obscure the player's next input.
    if(kept)add(s,'event',reason+' Previous reply kept.',{literal:true});
  }
  if(!ready)return holdTurn(savePoint,[]);
  if(!await commit(null,null,true))return holdTurn(null,keys);
  acknowledge(keys);
  if(!resuming&&failed<0&&!r.variant&&requests.length===1)return automaticSpeaker(s);
}
async function continueGroup(id,automatic=false){
  if(!s||busy||navigating)return;
  try{
    const turn=stageTurn(s,{lead:{id,group:true}},Math.random,!!sessionAI);
    if(automatic){turn.before=undo;turn.automatic=true;}
    return finishTurn(turn);
  }catch(e){draw(false);toast(e.message);}
}
async function send(turn,fromComposer=false){
  if(busy||unsavedTurn||savingTurn||navigating||!s)return;
  if((!turn.text.trim()&&!turn.sms&&!turn.show&&!turn.lead)||s.pendingCheck||s.invite||connected(s)?.mode==='ring')return;
  let result;
  try{result=stageTurn(s,turn,Math.random,!!sessionAI);}catch(e){toast(e.message);return;}
  if(turn.sms){
    writing.consumeAfterSave(result.s,directKey(s,turn.sms.id));
    detach(s);
  }
  if(turn.customMove)setMove(s);
  if(s.incident&&!turn.show&&!turn.lead&&!turn.incident&&!turn.thread&&turn.text.trim())target=null;
  if(fromComposer){
    writing.consumeAfterSave(result.s,composerKey(s));
    $('#input').value='';sizeInput();
  }
  close();
  if(result.waiting){resetReading();s=result.s;await recordLocal();return;}
  return finishTurn(result);
}
async function storyChoice(fn,label,relationship=false,opening=false){
  if(!s||s.pendingCheck||busy||navigating||unsavedTurn||savingTurn)return;
  const next=snapshot(s);
  try{
    useModel(next,sessionAI);
    if(fn(next)===false){activate(s.config);return toast('This choice is no longer available.');}
  }catch(e){activate(s.config);return toast(e.message);}
  next.turn++;observe(next);
  let requests=[];
  if(opening&&sessionAI)try{requests=openWithModel(next);}catch(e){activate(s.config);return toast(e.message);}
  if(next.incident&&!s.incident)target=null;
  return finishTurn({s:next,requests,change:label?(relationship?{reviewName:label}:{storyLabel:label}):null});
}
async function finishTurn(result,manual=false){
  if(!result.automatic)resetReading();
  close();
  undo=result.before||s;s=result.s;
  callTransition(undo,s);
  delete s.lastReply;
  const roll=s.log.slice().reverse().find(r=>r.die&&r.rolledOn===s.turn&&r.time>=undo.time&&s.turn!==undo.turn);
  if(roll&&s.config.animateDice!==false)showRoll(roll,!manual);
  if(result.requests.length){
    // Save each speaker's own prompt. A mixed turn can have a local reply
    // and a private text. Each generation receives only its own prompt.
    const packed=r=>({id:r.id,newcomers:r.newcomers,incidentTag:r.incidentTag,sceneBeat:r.sceneBeat,groupId:r.groupId,stageBefore:r.stageBefore,side:r.side,circle:r.circle,index:s.log.indexOf(r.row),witnesses:r.witnesses,across:r.across,shown:r.shown,datingRequest:r.datingRequest,relationshipEdit:r.relationshipEdit,contactRequest:r.contactRequest,disclosure:r.disclosure,beside:r.beside,channel:r.channel,prompt:r.prompt,base:r.row.text,place:r.place||s.place,room:r.room,departed:r.departed,playerPlan:r.playerPlan,beforeDecision:r.beforeDecision,relay:r.relay,deliveredVisit:r.deliveredVisit,promiseEdits:r.promiseEdits,contactPromise:r.contactPromise,outreachReason:r.outreachReason,questionTopic:r.questionTopic,questionEdit:r.questionEdit,initiative:r.initiative,travelRequest:r.travelRequest,fixed:r.fixed,enRoute:!!r.enRoute,quiet:r.quiet});
    const first=result.requests[0],second=result.requests.find(r=>r!==first&&r.channel==='text');
    const r=second&&!sessionAI?second:first;
    s.lastReply=packed(r);
    if(result.automatic)s.lastReply.started=true;
    if(sessionAI){
      if(second&&r!==second)s.lastReply.follow=packed(second);
      return generate(false,!result.group||!!result.automatic);
    }
    s.lastReply.started=true;
  }
  const extra=!sessionAI&&(!result.group||result.automatic)&&s.lastReply?.circle&&automaticSpeaker(s);
  const ok=await recordLocal(result.automatic?null:undo,result.change||null,!extra);
  if(extra&&ok)return continueGroup(extra,true);
}
function nearby(){
  const people=present(s);
  panel('Nearby',people.map(id=>choice('who:'+id,labelFor(s,id),cast[id].role+' · '+activity(id,s.time,s)[2],'',portrait(dressed(s,id)))).join('')||
    '<p>It’s quiet here. Try visiting a public place or waiting for someone.</p>'+
    (s.config.atlas&&s.place===playerHome(s.config)&&!sharesHome(s.config)?minor('You live alone. Nobody will appear here unless invited.'):'')+
    '' ,
    btn('characters','Characters','group','secondary')+btn('travel','Travel','map','primary'));
  if(!s.trip)$('.pbody').insertAdjacentHTML('afterbegin',choice('physical','In this room','Positions, expressions and actions in progress.','eye',arrow));
  if(s.config.atlas){
    if(canSeeResidents(s))$('.pbody').insertAdjacentHTML('beforeend',choice('strangers:here:0:all:nearby','People passing through','Look around without starting a conversation.','group',arrow));
    if(canMeet(s)&&(s.place!==playerHome(s.config)||sharesHome(s.config)))$('.pbody').insertAdjacentHTML('beforeend',choice('meet','Meet someone',s.place===playerHome(s.config)?'Look for someone who lives here.':'Introduce a new person here.','group',arrow));
    if(ids.length<64)$('.pbody').insertAdjacentHTML('beforeend',choice('author','Create a character','Design someone to join this scene.','plus',arrow));
  }
}
const foot=(key,label,ic)=>btn(key,label,ic,'primary');
const arrow=icon('chev',16);
const hintLine=txt=>'<div class="hint">'+esc(txt)+'</div>';
const minor=txt=>'<small>'+esc(txt)+'</small>';
const modeLabel=()=>!sessionAI?'Built-in responses':sessionAI.type==='local'?'Local AI':sessionAI.model;
let secondAI=null,nextModel='';
function routePreview(){
  if(sessionAI?.type==='cloud'&&secondAI)preview(s,mode,target,secondAI,nextModel);
}
async function restoreSecond(){
  const options=storedRoute();
  nextModel='';secondAI=null;
  if(!options||sessionAI?.type!=='cloud'||options.model===sessionAI.model)return;
  secondAI=options;
  if(options.separate){
    try{secondAI.credential={saved:true,key:await savedCredential(alternateProvider)};}
    catch{secondAI.unavailable=true;}
  }
}
function checkedModel(model){
  if(!validModel(model)||/(?:sk-or-|sk-proj-|AIzaSy)/i.test(model)){
    toast('Enter a provider/model ID.');return false;
  }
  if(exactCydonia({id:model})&&!publicModels.some(m=>m.id===model&&exactCydonia(m))){
    toast('Check the live catalog and choose the exact model first.');return false;
  }
  return true;
}
async function routing(action){
  if(sessionAI?.type!=='cloud')return ai();
  if(action==='setup'){
    const model=secondAI?.model||defaultSecondModel;
    setup(sessionAI,secondAI,modelFields(model));watchModel(model);return;
  }
  if(action==='save'){
    const o={};readFields($('.pbody'),o);
    if(!checkedModel(o.model))return;
    if(o.model===sessionAI.model)return toast('Choose a different model for special scenes.');
    const prefs=preferences({...o,separate:o.keySlot==='separate'});
    if(!prefs)return toast('Review the model and switches.');
    const previous=secondAI?.credential;
    const credential=prefs.separate?(!o.key&&previous&&!previous.saved?previous:await chooseKey(alternateProvider,o)):null;
    const remember=sessionAI.saved&&(!credential||credential.saved);
    if(remember)localStorage.setItem(routeKey,JSON.stringify(prefs));
    else localStorage.removeItem(routeKey);
    secondAI={...prefs,credential};
    nextModel='';close();draw(false);
    toast(remember?'Second model ready. Tap Auto in chat to choose manually.':'Second model enabled for this session.');
    return;
  }
  if(action==='off'){
    localStorage.removeItem(routeKey);secondAI=null;nextModel='';draw(false);
    toast('Second model off. Manage saved keys in Settings.');return ai();
  }
  if(!secondAI||!s)return;
  if(action==='next')return pick(sessionAI,secondAI,nextModel);
  if(['primary','alternate','auto'].includes(action)){
    nextModel=action==='auto'?'':action;
    close();routePreview();
  }
}
function modelFields(activeModel){
  return '<div class="pills modelchoices" role="group" aria-label="Chat models">'+
    chatModels.map((v,i)=>btn(v.id===cydonia?'chooseCydonia':'chatPreset:'+i,v.name,'','','data-chat="'+i+'" aria-pressed="'+(v.id===activeModel)+'"')).join('')+
    btn('models','Search live models & prices','search')+'</div>'+
    '<div id="modelList" hidden></div>'+field('model','Model ID',activeModel,'maxlength=180 autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"')+
    '<small id="modelNote" aria-live="polite"></small>';
}
function watchModel(activeModel){
  modelNote(activeModel);
  $('[data-field=model]').addEventListener('input',e=>modelNote(e.target.value));
}
function tokenControls(){
  const {opening,reply}=limits();
  const choices=Object.fromEntries(caps.map(n=>[n,n.toLocaleString()+' tokens']));
  return '<details id="tokenLimits"><summary>Output limits'+icon('down')+'</summary><div class="detailbody">'+
    sel('openingCap','Scene openings',choices,opening)+sel('replyCap','Character replies',choices,reply)+
    minor('Applies to each OpenRouter request, including both dialogue models. Larger limits allow longer answers and may cost more. DeepSeek V4.1 Flash uses direct answers so the limit goes toward visible text.')+
    '<small id="limitStatus" role="status">Changes save on this device.</small></div></details>';
}
function ai(){
  const installed=native()?.hasModel(),model=installed?native().modelName():'';
  const activeModel=sessionAI?.model||localStorage.getItem('openrouter.model')||'openrouter/free';
  panel('Character dialogue','<p>Now using <b>'+esc(modeLabel())+'</b></p>'+
    (sessionAI?.type==='cloud'?routingLink(secondAI):'')+
    (!sessionAI&&hasKey('openrouter')?hintLine('Your OpenRouter key is saved. Choose a chat model and tap Connect OpenRouter to use it for replies.'):'')+
    choice('builtin','Built-in responses','Offline story rules and scripted replies. No model or key required.','feather',!sessionAI?icon('check'):'')+
    (native()?choice(installed?'local':'pickmodel','On-device AI',installed?model:'Import a compatible GGUF chat model from your phone.','spark',sessionAI?.type==='local'?icon('check'):arrow)+
      (!installed?btn('chatDownload','Download Stheno · 4.92 GB','drop','secondary'):'')+
      (installed?btn('pickmodel','Replace model','','secondary')+btn('removeModel','Remove model from app','','light'):'')+minor('Use a trusted, single-file GGUF. Try a 4-bit Llama 3 model. Model data stays on this device.',''):'')+
    '<hr><h3>OpenRouter</h3>'+minor('Shares the speaker’s character card, relevant memories and visible events. Requests may cost credits. A saved OpenRouter key also works for portraits.')+
    modelFields(activeModel)+tokenControls()+
    keyControls('openrouter')+
    (sessionAI?.type==='cloud'?'':minor('Connect OpenRouter first to add an optional second model.'))+
    toggle('memoryCheck','Let the model ask for older memories',sessionAI?.type==='cloud'?!!sessionAI.memoryCheck:localStorage.getItem('dialogue.memoryCheck')!=='0','One extra OpenRouter call may be billed if a character asks to look something up. The initial search on your phone is always free.')+
    minor('Scene thoughts stay on this device. Texts and calls use the selected speaker’s context. Speaking and texting together can generate two separately billed replies.'),foot('cloud','Connect OpenRouter','spark'),'settings');
  watchModel(activeModel);
  $('#tokenLimits').onchange=()=>{
    const ok=saveLimits(+$('#tokenLimits [data-field=replyCap]').value,+$('#tokenLimits [data-field=openingCap]').value);
    $('#limitStatus').textContent=ok?'Saved for the next request.':'Could not save the change. Check device storage.';
    if(!ok){
      const current=limits();
      $('#tokenLimits [data-field=replyCap]').value=current.reply;
      $('#tokenLimits [data-field=openingCap]').value=current.opening;
    }
  };
}
function modelNote(id){
 const preset=chatModels.find(m=>m.id===id);
 const live=publicModels.find(m=>m.id===id);
 const prices=live?rate(live):preset?'Paid. Search the catalog to check rates.':'Check the model and price before connecting.';
 $('#modelNote').textContent=[preset?.note,prices].filter(Boolean).join(' ');
 for(const chip of document.querySelectorAll('[data-chat]'))chip.setAttribute('aria-pressed',String(chatModels[+chip.dataset.chat]?.id===id));
}
let publicModels=[];
function pickRouter(id){
 const model=$('[data-field=model]');if(!model)return;
 model.value=id;
 modelNote(id);
 $('#modelList').hidden=true;model.scrollIntoView({block:'nearest'});
}
async function browseRouter(){
 const root=$('#modelList');if(!root)return;
 if(!root.hidden){root.hidden=true;return;}
 root.hidden=false;root.innerHTML=minor('Checking OpenRouter’s public model catalog…');
 root.scrollIntoView({block:'center'});
 try{
   const list=await checkCatalog();
   if(!root.isConnected)return;
   publicModels=list;
   modelNote($('[data-field=model]').value);
   const selectedModel=$('[data-field=model]').value;
   const query=chatModels.find(m=>m.id===selectedModel)?.name.split(' ')[0]||'';
   const warning=(exactCydonia({id:selectedModel})||selectedModel===cydonia)&&!list.some(exactCydonia)?minor('Cydonia v4.3 Absolute Heresy isn’t listed. Check the version before you connect.'):'';
   root.innerHTML=warning+'<input class="searchbox" id="modelSearch" value="'+esc(query)+'" placeholder="Search '+list.length+' models…" aria-label="Search OpenRouter models">'+
    '<div class="choices" id="modelHits"></div>'+minor('Prices are listed by OpenRouter. The catalog check sends no message, story or key.');
   const search=$('#modelSearch');
   const update=()=>{const results=findModels(list,search.value);
    $('#modelHits').innerHTML=results.slice(0,12).map(m=>choice('routerModel:'+list.indexOf(m),m.name,m.id+' · '+rate(m),'',icon('chev',15))).join('')||minor('No matches. Try a different search.');
    if(results.length>12)$('#modelHits').insertAdjacentHTML('beforeend',minor('Showing the first 12. Type more to narrow the list.'));
   };
   search.addEventListener('input',update);search.addEventListener('focus',()=>search.select());update();
 }catch(e){if(root.isConnected)root.innerHTML=minor('Couldn’t check the live catalog. Check your connection or use a known model ID.');}
}
function natureChoice(id){
  const c=id==='player'?s.config.player:cast[id],mine=id==='player';
  if(!c?.hidden||s.trip||s.invite)return '';
  if(!selfAware(s,id)){
    const hint=belief(s,id)==='suspects';
    return choice('nature:'+id,hint?'Follow the clue':mine?'Investigate unusual signs':'Look for clues together',
      hint?'Discover the truth about '+(mine?'your past.':labelFor(s,id)+'’s past.'):'Examine the first sign in private.','search',arrow);
  }
  if(!mine&&!visibleToPlayer(s,id))return choice('nature:'+id,'Ask in private','Whether '+labelFor(s,id)+' opens up depends on trust.','lock',arrow);
  return '';
}
// Keep director actions atomic. In particular a failed family save cannot
// leave an empty house, a half-connection or somebody in the current room.
async function saveBackground(before,next,name,connection=false,message=''){
 if(s!==before||busy||navigating)throw Error('Reopen the character to edit the current scene.');
 navigating=true;
 try{
   const {revision}=await worldCast(before);
   if(s!==before)throw Error('This scene has changed. Open the character again.');
   next.savedAt=Date.now();
   await save(next,before,{castName:name,revision,connection});
   s=next;stored=true;undo=null;activate(s.config);close();draw(false);
   toast(message||(connection?'Shared past saved.':'Added '+name+' to this scene.'));
 }finally{navigating=false;}
}
function sceneNames(id){
 let before=s;
 openNames(s,{from:id,done:()=>id==='player'?player():who(id),
   async save(from,card){
     if(s!==before||busy||navigating)throw Error('Reopen this character to see the latest scene.');
     navigating=true;
     try{
       const cfg=from==='player'?{...s.config,player:card}:
          {...s.config,cast:{...s.config.cast,[from]:card}};
       const next=snapshot(s,cfg);
       delete next.lastReply;
       next.savedAt=Date.now();
       await save(next,s,{storyLabel:'Change names in dialogue'});
       s=before=next;stored=true;undo=null;activate(cfg);draw(false);
       return next;
     }finally{navigating=false;}
   }
 });
}
function familyFor(id){
 const before=s;
 openFamily(familyConfig(s),{anchor:id==='player'?'player':worldKey(id,s.config.cast[id]),
    scope:'This scene only. You can make them a default later in Edit world.',
    cancel:()=>id==='player'?player():who(id),
    save:async({design,cards})=>{
      const next=addToScene(before,{...design,sceneOnly:true},cards);
      await saveBackground(before,next,design.name);
      const key=Object.keys(next.config.cast).find(k=>next.config.cast[k].worldKey===design.worldKey);
      if(key)who(key);
    }
 });
}
function who(id){
  const c=inCostume(dressed(s,id),garment(s,id)),p=s.people[id],here=present(s).includes(id);
  const known=knownToPlayer(p),heard=p.mentioned&&!known;
  const phone=hasNumber(s,id),name=heard?c.name:labelFor(s,id),interest=interestLevel(s,id);
  const scale=interest.value==null||p.noRomance?'':'<span class="interestMeter" aria-hidden="true">'+[1,2,3,4,5].map(n=>'<i class="'+(interest.value>=n?'lit':'')+'"></i>').join('')+'</span>';
  const inPerson=here&&!s.trip&&!s.invite&&!connected(s);
  const pair=roles(s,id);
  const info='<section class="connectionInfo">'+minor('Your relationship')+'<b>'+esc(heard?'Heard about':playerStage(p,c))+'</b>'+
    (p.mentioned?minor(mentionedAs(s,id)+(heard?' · No introduction yet':'')):'')+
    (pair?minor(pair.stage+' · '+playerRole(s,id)):'')+
    (p.met||p.familiarity?'<div><span>'+esc(interest.label)+'</span>'+scale+'</div>'+minor('Romantic interest · Only you see this'):'')+
    (hasPhone(s.config)?minor(phone?'Numbers exchanged':'No phone number yet'):'')+relationshipControl(s,id)+'</section>';
  panel(name,'<div class="preview">'+portrait(dressed(s,id),'large')+'<span><h3>'+esc(c.role)+'</h3>'+minor(c.age+' · '+(sexOf(c)||'Adult'))+minor(here?activity(id,s.time,s)[2]:p.lastPlace?'Last seen at '+spots[p.lastPlace].name:'Not here')+'</span></div>'+
    info+
    (canRecordWedding(s,id)?choice('ceremony:'+id,'Record your wedding','After you both exchange vows in this scene.','heart',arrow):'')+
    (!known&&inPerson?btn('askName:'+id,'Ask their name','chat','secondary'):'')+
    (inPerson&&canUsePhone(s)&&!phone?'<div class="pairs">'+btn('askNumber:'+id,'Ask for number','message','secondary')+btn('giveNumber:'+id,'Give my number','mobile','secondary')+'</div>':'')+
    (phone&&canUsePhone(s)?'<div class="pairs">'+btn('sms:'+id,'Text','message','secondary')+btn('dial:'+id,'Call','phone','secondary')+'</div>':'')+
    (here&&sessionAI&&!connected(s)&&!s.trip&&!s.invite?choice('lead:'+id,'Give them a turn','Let '+name+' react or take the lead. Uses one AI reply.','spark',arrow):'')+
    (sessionAI&&phone&&canUsePhone(s)?choice('lead:'+id+':text','Get a text','Let '+name+' write first. Uses one private AI reply.','message',arrow):'')+
    (s.config.atlas?choice('address:'+id,'Home',homeOf(s.config,id)?s.config.locations[homeOf(s.config,id)]:'Add a home or apartment','pin',arrow):'')+
    choice('wardrobe:'+id,'Wardrobe',garment(s,id).name,'bag',arrow)+
    (illustration(c)?choice('art:'+id,'Full illustration','View character artwork.','eye',arrow):'')+
    (s.config.magic?hintLine('Mana   '+p.mana.toLocaleString()+' / '+c.maxMana.toLocaleString()+' MP'):'')+
    (known&&c.history?'<b>How you know each other</b>':'')+
    (known&&c.history?minor(c.history):'')+(c.appearance?minor(c.appearance):'')+
    (c.hidden&&visibleToPlayer(s,id)?minor('Known to you · '+apparentNature(s,id)):'')+
    (here?natureChoice(id):'')+
    (here&&!s.trip&&!s.invite?choice('road:together:'+id,'Travel together','Pick a destination and how to get there.','map',arrow):'')+
    (here?choice('whisper:'+id,'Whisper privately','Only '+name+' hears your words.','lock',arrow)+
      (!s.trip&&selfAware(s,id)&&mayCast(s.config,c)&&c.maxMana?choice('healer:'+id,'Ask for healing','Costs '+name+' 15 MP.','drop',arrow):'')+
      (!s.trip&&selfAware(s)&&s.config.player.hidden&&!p.knowsForm?choice('confide:'+id,'Reveal your secret','Tell only '+name+' your true identity.','eye',arrow):''):'')+
    (!heard||here?choice('planEdit:'+id,'Make a plan','Set a time, location and activity.','hourglass',arrow):'')+
    namesLink('names:'+id)+
    (Object.keys(s.people).length>1?spouseButton(s,id):'')+
    circleButton('buildCircle:'+id)+
    (Object.keys(s.config.cast).length<64?familyButton('family:'+id):'')+
    (known||p.castTies?choice('background:'+id,'Shared past','Years known and memories from before Day 1.','hourglass',arrow):'')+
    (known?choice('network:'+id,'Relationship map','Explore connections around '+name+'.','network',arrow):'')+
    albumLink(s,id)+choice('growth:'+id,'Inner life','Director view · Traits and changes over time.','spark',arrow)+
    choice('change:'+id,'Edit character','Portrait, personality and voice.','edit',arrow)+choice('mind:'+id,'Character memory','Director view · Savings '+formatMoney(s.config,p.life.money),'journal',arrow),
    here?foot('to:'+id,'Talk to '+name,'chat'):'','nearby');
}
function development(id){
  const c=s.config.cast[id],p=s.people[id],t=c.temperament||{};
  const lines=characterChanges(p),answers=temperamentQuestions.filter(q=>t[q.key]);
  panel('Inner life','<h3>'+esc(c.name)+'</h3>'+
    minor('Director view · Private to this character')+
    '<h3>Changes through play</h3>'+
    (lines.length?lines.map(line=>'<p>'+esc(line)+'</p>').join(''):minor('No lasting change yet. Patterns across several days can affect confidence, openness and trust.'))+
    '<h3>Character traits</h3>'+
    (answers.length?answers.map(q=>'<p>'+minor(q.label)+esc(t[q.key])+'</p>').join(''):
    minor('Their personality and voice come from the original card. Choose Inner life in Edit character to add optional details.')),
    btn('change:'+id,'Edit character','edit','primary'),'who:'+id);
}
function mind(id){memoryPanel(s,id,commit);}
function player(){
  const c=inCostume(dressed(s,'player'),garment(s,'player'));
  panel('Your character','<div class="preview">'+portrait(dressed(s,'player'),'large')+'<div><h3>'+esc(c.name)+'</h3>'+minor(apparentNature(s)+' · '+c.age+' · '+(sexOf(c)||'Adult'))+minor(skills[c.skill]+' +3')+'</div></div>'+stats(s)+
    choice('pack','Wallet',formatMoney(s.config,s.coins)+' · View inventory','coins',arrow)+
    choice('wardrobe:player','Wardrobe',garment(s,'player').name,'bag',arrow)+
    (illustration(c)?choice('art:player','Full illustration','View your character artwork.','eye',arrow):'')+
    (c.hidden&&selfAware(s)?hintLine(s.transformed?'In true form':'Passing as '+c.form):'')+
    (c.roots?.memory?minor('Earliest memory · '+c.roots.memory):'')+
    (c.roots?.token&&c.roots.token!=='No keepsake'?minor(c.roots.token):'')+natureChoice('player')+
    (c.appearance?'<p>'+esc(s.transformed&&c.trueLook?c.trueLook:c.appearance)+'</p>':'')+(selfAware(s)?minor(c.bio):'')+
    (c.goal?'<b>Your goal</b><p>'+esc(c.goal)+'</p>':'')+
    (s.config.magic?choice('magic','Abilities & mana',s.config.laws.regen+'% recovery per game hour.','drop',arrow):'')+
    (ids.length?namesLink('names:player','What you call people'):'')+
    (ids.length<64?circleButton('buildCircle:player',true)+familyButton('family:player'):'')+
    '<h3>Relationships</h3>'+ids.map(id=>choice('who:'+id,labelFor(s,id),playerStage(s.people[id],s.config.cast[id]),'',portrait(dressed(s,id)))).join(''),
    foot('playerEdit','Edit character','edit'));
}
function magic(){
  const c=s.config.player,l=s.config.laws;
  if(!selfAware(s)&&(l.source==='innate'||s.config.magicAnswers?.users==='Only nonhumans'))return panel('Abilities',stats(s)+natureChoice('player')+minor('Your gifts are still a mystery.'),'','actions');
  if(!mayCast(s.config,c))return panel('Abilities',stats(s)+hintLine('You cannot cast under this world’s magic rules.')+minor(l.rules),'','actions');
  const option=(k,label,t)=>choice('spell:'+k,label,l.cost==='mana'?(s.transformed&&k==='form'?'Free':spellCost(t,speciesOf(c))+' MP'):l.cost==='free'?'No cost':l.cost==='coin'?'1 coin':'1 health','spark',arrow);
  panel('Abilities',stats(s)+minor('Restore '+Math.ceil(c.maxMana*l.regen/100)+' MP per game hour. Resting doubles recovery.')+
    (selfAware(s)&&c.abilities?hintLine(c.abilities):'')+
    (selfAware(s)&&(speciesOf(c)!=='Human'||c.trueLook)?option('form',s.transformed?'Resume disguise':'Reveal true form','transform'):'')+
    (selfAware(s)&&speciesOf(c)==='Dragon'?option('fire','Breathe fire','breathe fire'):'')+
    option('light','Cast light','cast light')+option('heal','Cast healing','heal')+option('fireball','Cast fireball','fireball')+
    (l.rules?minor(l.rules):'')+minor('Other spells can be described in chat. Custom lore guides the story, while game rules handle these actions.'),'','actions');
}
function journal(){
  panel('Journal','<h3>'+esc(s.scene.title)+'</h3>'+hintLine(currentAim(s))+planLink(s)+promiseLink(s)+
    directionLink(s)+timetableLink(s)+btn('scene','Start another scene','spark','secondary')+choice('player','Your character',s.name+' · '+speciesOf(s.config.player),'user',arrow)+
    choice('characters','Characters','View and edit your whole cast.','group',arrow)+
    choice('network','Relationship map','See who knows whom.','network',arrow)+
    incidentLink(s)+leadLink(s)+societyLink(s)+choice('living','Independent life','What can happen as time passes.','hourglass',arrow)+
    (s.config.atlas?choice('townLife','Town life','Population, visitors and daily routines.','world',arrow):'')+
    '<h3>Recent events</h3>'+(s.journal.slice(0,60).map(m=>'<div>'+minor('Day '+day(m.time)+' · '+clock(m.time)+' · '+(m.formerPlace||spots[m.place]?.name||'Elsewhere'))+'<p>'+esc(displayFor(s,themeText(m.text)))+'</p></div>').join('')||minor('Important discoveries and decisions will appear here.'))+
    area('notes','Private notes',s.notes||'','Record a clue or a plan…',5000),foot('notes','Save notes','check'));
}
function inventory(){
  panel('Inventory',hintLine(formatMoney(s.config,s.coins)+'  ·  '+s.hp+'/10 HP')+
    (Object.keys(s.bag).map(k=>{const item=items[k];return choice('item:'+k,item.name+' × '+s.bag[k],themeText(item.info),item.icon,arrow);}).join('')||minor('Your bag is empty.'))+
    (placeKind(s.config,s.place)==='market'?'<h3>Market stall</h3>'+['bread','flower','tonic'].map((k,i)=>choice('buy:'+k,'Buy '+items[k].name,formatMoney(s.config,[1,2,3][i]),items[k].icon)).join(''):minor('Visit the market to buy provisions or a gift.'))+
    choice('work','Work an hour','Earn '+formatMoney(s.config,3)+'.','coins'),foot('travel','Travel','map'));
}
function openWardrobe(id,shop=false,offer=null,outfit=null){
  if(id!=='player'&&!s.people[id])return;
  closet(s.config,id,{s,shop,offer,outfit,change:storyChoice,back:()=>id==='player'?player():who(id),save:async cfg=>{
    s.config=cfg;activate(cfg);delete s.lastReply;undo=null;await commit();draw(false);
  }});
}
async function addLegacyResidents(){
 if(!s||s.config.atlas||navigating||busy)return;
 const before=s;
 navigating=true;
 try{
   const next=populateLegacy(before,Number($('[data-field="legacyTarget"]').value));
   next.savedAt=Date.now();
   await save(next,before,{populate:true});
   mapUndos.add(next);undo=before;s=next;stored=true;
   activate(s.config);close();draw(false);
   toast('Town started. Your previous scene is in Rewind.');
 }catch(e){
   toast(e.name==='QuotaExceededError'?'Not enough storage. Your scene is unchanged.':e.message);
 }finally{navigating=false;}
}
function openPlaces(key='',residentId='',editRooms=false){
  locationsPanel(s.config,{s,residentId,editRooms,back:travelPanel,save:async (cfg,change)=>{
    const prior=s;
    navigating=true;
    try{
      const next=applyMapChange(prior,cfg,change);
      next.savedAt=Date.now();
      // Persist the scene, private memories and the rewind point atomically.
      await save(next,change.key?prior:null,change);
      if(change.key)mapUndos.add(next);
      stored=true;undo=change.key?prior:null;s=next;
    }catch(e){
      activate(prior.config);
      if(e.name==='QuotaExceededError')throw Error('Not enough space to save. Your map is unchanged.');
      if(e instanceof DOMException||e.message==='Save interrupted')throw Error('Couldn’t save the change. Your map is unchanged. Try again.');
      throw e;
    }finally{navigating=false;}
    draw(false);return s;
  }},key);
}
function areaPanel(id=null){
  if(!s.config.atlas||id&&!present(s).includes(id))return;
  const group=id?'Where will you go with '+labelFor(s,id)+'?':'You walk alone unless you invite someone.';
  const here=areaKey(s),title=spots[s.place].name;
  const together=present(s).map(other=>choice('rooms:'+other,labelFor(s,other),'Invite to walk with you','',portrait(dressed(s,other)))).join('');
  const home=isAddress(s.config,s.place);
  const indoor=home||hasSchool(s.config,s.place);
  const sound=indoor&&roomSound(s,s.place,here);
  const canOpen=sound==='closed';
  const control=!id&&sound&&sound!=='silent'?choice('roomDoor:'+(canOpen?'open':'closed'),canOpen?'Open the door':'Close the door',
    'At '+roomTitle(s)+' · '+(canOpen?'Ordinary speech is muffled.':'Whispers stay here.'),'pin',arrow):'';
  const assigned=home?sleepingPlan(s.config,s.place).assigned:{};
  const destinations=areas(s).map(([key,name,description])=>{
    const occupants=Object.keys(assigned).filter(k=>assigned[k]===key&&(k==='player'||knownToPlayer(s.people[k]))).map(k=>k==='player'?'You':labelFor(s,k));
    const link=indoor&&key!==here&&earshot(s,here,key);
    const soundNote=!indoor||key===here?'':link==='clear'?'Within earshot':link?'Call out to be heard':'Out of earshot';
    const sub=home?[useLabel(s.config,s.place,key),occupants.join(', '),soundNote].filter(Boolean).join(' · '):[description,soundNote].filter(Boolean).join(' · ');
    return key===here?'<div class="currentRoom">'+icon('pin',17)+'<span><b>'+esc(name)+'</b><small>You are here'+(home?' · '+esc(sub):'')+'</small></span></div>':
       choice(id?'road:inside:'+id+':'+key:'walkRoom:'+key,name,sub,'',arrow);
  }).join('');
  panel('Explore here','<h3>'+esc(title)+'</h3>'+minor(group)+
    (together&&!id?'<details class="walkWith"><summary>Invite someone along</summary>'+together+'</details>':'')+
    control+destinations,id?'':btn('editRooms','Edit rooms','edit','secondary')+btn('newRoom','Add an area','plus','secondary'),id?'rooms':'travel');
}
function travelPanel(){
  const c=s.config,t=c.atlas;
  panel('Travel',(t?'<h3>'+esc(townInfo(c,currentTown(s)).region)+'</h3>'+minor(t.season+' · '+travelMode(c)+' · Day '+day(s.time)+' · '+clock(s.time)):'')+
    (atDoor(s)&&!present(s).some(id=>homeOf(c,id)===s.place)?choice('knock','Knock on the door','See if someone answers.','pin',arrow):'')+
    (t?choice('rooms','Explore here',roomTitle(s)+' · '+spots[s.place].name,'pin',arrow):'')+
    choice('streets','Town map','See where you are and preview a route.','map',arrow)+
    choice('places','Places & scenery','Add, edit or delete places, rooms and scenery.','pin',arrow)+
    (t?choice('towns','Towns & cities','Visit a different community or create one.','world',arrow):'')+
    (present(s).length?choice('travelWith','Travel together','Ask someone nearby to join you.','group',arrow):'')+
    '<div class="cards mapcards">'+Object.entries(spots).filter(([k])=>sameTown(c,s.place,k)).map(([k,spot])=>{
      const cost=journey(s.place,k,c),label=s.place===k?'You are here':cost+' min · '+clock(s.time+cost);
      return '<button data-act="go:'+k+'" class="card '+(s.place===k?'selected':'')+'">'+pic(c,k)+'<strong>'+esc(spot.name)+'</strong>'+(residence(c,k)?minor(householdLabel(c,k)):'')+minor(label)+'</button>';
    }).join('')+'</div>'+(t?minor('Venues and travel times are fictional.'+(t.known?' The local landmark uses a real name.':'')):''),'','actions',true);
}
function worldFacts(){
  const c=s.config,t=c.atlas;
  const privateAnswers=[c.answers?.hometown,c.answers?.earth,c.answers?.arrival,c.answers?.keepsake,c.answers?.returning,c.answers?.status,c.answers?.gift].filter(Boolean);
  panel(c.title,worldDetails(t,c)+
    (privateAnswers.length?'<h3>Previous life</h3>'+minor(privateAnswers.join(' · ')):'')+
    '<h3>World rules</h3><p>'+esc(c.lore)+'</p>'+minor(c.magic?c.laws.rules||'Magic is possible.':'No magic.')+
    (t?minor('New people · '+encounterModes[c.encounters]):''),foot('travel','Travel','map'),'worlds');
}
function worldDetails(t,c){
  return t?hintLine(t.region)+minor([t.season,travelMode(c),formatMoney(c,s.coins)].filter(Boolean).join(' · '))+
    '<h3>Life here</h3>'+minor([c.locations[playerHome(c)],t.household,t.job,t.people].filter(Boolean).join(' · ')):'';
}
function actions(){
  const handy=[...(s.lastReply?[['regenerate','Regenerate','refresh']]:[]),['findScene','Find in scene','search'],['checkpoint','Rewind','back'],['characters','Characters','group'],['plans','Plans','hourglass'],['player','My profile','user'],['nearby','Nearby','group'],['travel','Travel','map'],['wait','Pass time','hourglass'],['dice','Roll dice','dice'],...(s.config.magic?[['magic','Abilities','spark']]:[]),['journal','Journal','journal'],['pack','Inventory','bag'],['selectScene','Select scene','journal'],['worlds','World menu','world'],['home','Exit world','home'],['help','How to play','help'],['settings','Settings','settings']];
  if(connected(s))return panel('On a call',minor('Only plain speech reaches the caller. Use *actions* or (thoughts) for what happens on your side.')+
    choice('findScene','Find in scene','Search dialogue and calls.','search',arrow)+
    choice('plans','Plans','See expected arrivals or record an agreed visit.','hourglass',arrow)+
    (sessionAI?choice('lead:'+connected(s).id+':call','Let them speak','Uses one AI reply on the call.','spark',arrow):'')+
    btn('hangup','Hang up','hangup','endCall')+(undo?btn('undo','Undo last turn','back','light'):'')+btn('settings','Settings','settings','secondary'));
  if(!s.trip&&!s.invite)handy.unshift(['incident',s.incident?'Current incident':'Start an incident','do']);
  if(hasPhone(s.config))handy.unshift(['phone','Phone','mobile']);
  if(atShop(s))handy.unshift(['shopOutfit','Shop for clothes','bag']);
  handy.unshift(playStyle(s)==='life'?['camp:style','Play mode','compass']:['camp:open','Campaign','compass']);
  if(native()?.listPictures)handy.push(['studio','Portrait studio','eye']);
  panel('Actions',hintLine(currentAim(s))+'<div class="pairs">'+handy.map(([k,label,img])=>btn(k,label,img,'secondary')).join('')+'</div>'+(undo?btn('undo',mapUndos.has(s)?'Undo place change':'Undo last message','back','light'):''));
}
function waitPanel(){
  panel('Pass time',hintLine('Day '+day(s.time)+'   ·   '+clock(s.time))+waitButton(s)+activityLink(s)+
    '<div class="pairs">'+[5,15,30,60,120,360].map(n=>btn('waitFor:'+n,n>=60?n/60+' h':n+' min','','secondary')).join('')+'</div>'+
    field('until','Wait until',String(Math.floor(s.time/60+1)%24).padStart(2,'0')+':00','','time')+
    btn('until','Wait until selected time','hourglass','secondary')+
    choice('rest','Rest for 8 hours','Restore health and mana. Other people carry on while you sleep.','moon',arrow)+
    minor('Time pauses between messages. You can change what happens while the app is closed in Settings.'),'','actions');
}
function draftPanel(){
  panel('Unsent messages',
    '<h3>'+esc(writing.persistent?'Keep on this device':'This session only')+'</h3>'+
    minor('Keep unfinished messages through a reload. Each scene, active phone call, contact and group has a separate draft. Hanging up ends the call draft.')+
    minor('Drafts can include private thoughts. They stay out of story backups, character memories and model requests. You choose when to attach or send them.')+
    (writing.persistent?minor('Anyone with access to this app can read drafts. Turn this off to clear the persistent copies and keep writing in this session.'):
      minor('To recover writing after closing the app, save drafts in local app storage. They are not separately encrypted.'))+
    btn('writing:toggle',writing.persistent?'Use this session only':'Keep after closing the app','bookmark','secondary')+
    (s?btn('writing:scene','Clear this scene’s drafts','trash','light'):'')+
    btn('writing:all','Clear drafts in all scenes','trash','light'),'','settings');
}
function manageWriting(action){
  if(!action)return draftPanel();
  if(action==='toggle'){
    const ok=writing.keep(!writing.persistent);
    draftPanel();
    if(!ok)panelAlert('Could not update all draft storage. Check free space or clear drafts.');
    return;
  }
  const full=action==='all'||action==='confirmAll';
  if(!full&&!s)return;
  if(action==='scene'||action==='all')return panel('Clear unsent messages?',
    minor('This removes scene, call, group and private text drafts '+(full?'across all regular stories.':'in this scene.')+' Sent messages and unfinished world setup stay.'),
    btn('writing','Cancel','','secondary')+btn('writing:'+(full?'confirmAll':'confirmScene'),'Clear drafts','trash','danger'),'writing');
  const ok=writing.clear(full?undefined:s.id);
  if(s){detach(s);restoreInput(s);draw(false);}
  draftPanel();
  if(!ok)panelAlert('Could not clear all drafts on this device.');
}
function settingsPanel(){
  const oldSize=native()?.oldImageBytes?.()||0;
  const common=minor('Emberfall 0.3.49')+choice('ai','Character dialogue',modeLabel(),'spark',arrow)+
    (sessionAI?.type==='cloud'?routingLink(secondAI):'')+
    choice('direction','Conversation settings','Group replies and continuity checks.','chat',arrow)+
    choice('writing','Unsent messages',writing.persistent?'Keep drafts on this device':'Keep drafts during this session','bookmark',arrow)+
    choice('townEngine','World engine',engineLabel(),'world',arrow)+
    choice('deviceTest','Device test','Compare town engines on this device.','clock',arrow)+
    choice('trial:open','Try a portrait','Krea 2 via OpenRouter · no world required.','eye',arrow)+
    choice('tryOutfit','Try an outfit','Compare full-length illustrations with Liora’s test card.','bag',arrow)+
    (oldSize?choice('oldDownload','Remove old image download','Free '+Math.ceil(oldSize/1e6).toLocaleString()+' MB. Your artwork stays on this device.','close',arrow):'')+
    choice('artStyle','Art style',artChoices[preferredArt().mode]+' · Customize portraits and outfits.','edit',arrow)+choice('help','How to play','Chat, actions, secrets and time.','help',arrow)+
    (native()?choice('notices','Notifications','Get progress and completion notifications for replies and portraits.','chat',arrow):'');
  if(!s)return panel('Settings',common+managedKeys(),foot('close','Done','check'));
  panel('Settings',common+
    eventLink(s)+
    (s.config.atlas?sel('encounters','New people',encounterModes,s.config.encounters):'')+
    sel('contactPace','Characters reaching out',contactPace,s.contactPace||'natural')+
    minor('A character can ask for your attention. Opening it uses one reply from your selected dialogue mode. Ignoring it is free.')+
    sel('dice','Skill checks',diceModes,s.config.dice||'ask')+
    sel('animation','Dice animation',{on:'Tumble on screen',off:'Show result in chat only'},s.config.animateDice===false?'off':'on')+
    sel('clockRate','Clock while playing',clockLabels,s.clockRate||'turns')+
    minor('A running clock pauses while you type, read a menu, take a call or make a required choice. Time changes never spend AI credits.')+
    sel('away','Time while away',{paused:'Pause the world',slow:'10 minutes per real hour',live:'Match real time'},s.away)+
    minor('On return the game processes up to seven days of background events. A reply you started can finish in the background. The rest of the simulation runs without AI.')+
    '<h3>Saved on this device</h3>'+minor(stored?'Progress is saved automatically in this app or browser. Export a backup before clearing data or uninstalling.':'Storage unavailable. Export to keep your progress.')+
    choice('checkpoint','Recover a checkpoint','Go back up to 12 turns without losing the current timeline.','refresh',arrow)+
    choice('export','Export current save','Contains memories, private thoughts, artwork and game state. No API keys.','journal',arrow)+
    choice('import','Import a save','Open an Emberfall JSON file as a new save.','bag',arrow)+
    choice('editWorld','Edit world','Manage default characters and connections.','world',arrow)+
    choice('clone','Customize a copy','Edit world rules, player and cast for a new timeline.','world',arrow)+managedKeys(),
    foot('saveSettings','Done','check'));
}
function help(){
  panel('How to play','<h3>Write it in one message</h3>'+hintLine('*I sit down.* (I hope nobody saw me.) Hi, how was your day?')+
   '<p>Plain text is spoken. Use *stars* for actions and (parentheses) for private thoughts. Do and Think work on the whole message. The engine never shows thoughts to characters.</p>'+
   '<h3>Find a line</h3><p>Tap + → Find in scene to search by phrase or speaker. Open a result to read it in context. Earlier messages and Newer messages move through the saved log. Tap Latest to return.</p>'+
   '<h3>Who can hear you?</h3><p>Tap a portrait to address someone. Others nearby can still listen. Choose Whisper to speak privately.</p>'+
   '<h3>Adversaries and obstacles</h3><p>Tap + → Start an incident to choose an encounter. Edit the opening and select a character, a new stranger or narration only. Start now or tap Save for later to set a one-time arrival trigger for a particular room. Surprises start off. You can write their first words and action. With a model connected, Let AI open the scene uses one reply when you start now.</p>'+
   '<p>Write in chat, for example <em>*I step between Kaede and the robber.* How much do you need? (I keep an eye on the exit.)</em> Only you see the thought. Tap a pencil to edit an idea before sending. Choose amount lets you confirm a payment from your wallet.</p>'+
   '<p>Tap Cast to talk to someone here, whisper, or let them act. Conversation settings can allow two or three speakers on public turns. Each AI speaker uses a separate reply. My move lets you choose a skill, goal and optional outcomes for your next message. Tap the encounter title for quick checks, or × to end it.</p>'+
   '<h3>Connections</h3><p>Journal → Relationship map shows who you know. Select a portrait to center on someone else. Reveal private ties opens the Director view. Edit a character’s Inner life to shape their voice and reactions. Life story holds personal memories you can correct.</p>'+
   '<h3>World engine</h3><p>Automatic uses Blood for larger town updates. Your current world works as it is. Choose Settings → World engine for Standard only or to see which engine handled the last update.</p>'+
   '<h3>Test this device</h3><p>Open Settings → Device test. Pick a world, population and cast size. Keep Emberfall open until you see Reload verified. The test uses a separate, temporary database. It never contacts a model or changes your saves.</p>'+
   '<h3>Room conversation</h3><p>Tap Room above the composer when two or more people are here. Talk normally or address several people by name. Each can answer you or another speaker. Built-in dialogue allows up to three replies. AI asks before each extra reply until you choose an automatic limit of two, three or four. Each model reply may cost credits. Use Whisper for privacy.</p>'+
   '<h3>Meeting people</h3><p>Open + → Characters to turn on People from conversation. Say “My friend Rika called” or ask someone about their family. Tap New character to review the card. Look under Heard about for people you haven’t met.</p><p>Journal → Town life shows the local population. Tap a nearby stranger and choose Say hello. Learn their name before looking for them among people you know. Director view can show details that your character hasn’t learned.</p>'+
   (!s||hasPhone(s.config)?'<h3>Phone</h3><p>In Phone settings, choose Follow their schedule to let people get back to you after work, class or sleep. Text only sends without ordering a reply. Use Groups to invite contacts to meet or share a photo. A dialogue model receives only the caption. Photos stay in your story and full backups.</p><p>In modern worlds, ask for a number or give someone yours in person. Starting a scene with a text or a call establishes that contact.</p><p>Choose a contact and write a private message. Everything in the phone is sent as typed. Tap Add to turn, then add words, actions or thoughts in the scene and press Send. You can also leave the scene box blank. Tap a notification to read the reply.</p><p>Tap Show below a message, choose someone nearby and confirm. Only that message becomes part of their memory. On a call, only spoken words reach the caller. Tap Hang up to return to the room.</p><p>Use Text or Call when creating a scene to choose who contacts you first. The phone is part of the story and never uses your device contacts.</p>':'')+
   '<h3>Your world</h3><p>Tap the globe for Select scene or Exit world. Every scene keeps its own progress. The book holds your journal. Tap HP and MP to see your character, or the time to wait. The plus menu has abilities, travel and dice.</p>'+
   '<p>By default, time advances with your actions. Tap the clock → Start an activity to choose a duration and companions. Watch the time remaining as you chat. Tap the activity to pause, finish or leave early.</p>'+
   '<p>Choose Edit world under the globe or in Select scene to manage default characters. Add someone to a saved scene without calling them into the room. A fresh timeline uses starting designs, while a continuation keeps existing relationships.</p><p>Use Travel → Towns &amp; cities to visit a new community.</p>'+
   '<h3>When someone reaches out</h3><p>A character might ask to speak or contact you by phone. Open the invitation for one reply, or tap Not now. Change the frequency in Settings. Passing time never sends an AI request.</p>'+
   '<h3>Promises and confidences</h3><p>Find informal commitments in Journal → Promises. Review a promise, open the original text, or mark what happened. For a meeting at a particular time, use Plans.</p>'+
   '<p>Choose Whisper for a secret. “You can tell everyone that the club opens Friday” gives permission to pass along that sentence as unverified news. Character memory shows how a person learned something.</p>'+
   '<h3>Travel with someone</h3><p>Try “Shall we ride to Silverleaf Tower together?” or tap a companion, then Travel together. Confirm the method and destination. Keep talking on the way, or tap Arrive now. A dragon who understands their form can offer a flight. The engine warns you before you reveal a secret.</p>'+
   '<h3>Places & scenery</h3><p>Choose Travel → Places &amp; scenery. Tap a pencil to edit a name, kind, description or household. Tap the place for rooms, pictures and deletion. Check affected plans before deleting. Use + → Undo place change before your next action to undo it. Other saved scenes have their own maps.</p>'+
   '<h3>Identity</h3><p>In a character editor, choose Origins & upbringing. Characters who pass as human may believe it themselves. Look for clues in their profile or ask a trusted guardian what happened.</p>'+
   '<h3>Money</h3><p>Set your starting money in World rules or on a character. Choose From answers or enter an exact amount. Each person pays from a separate wallet. Your profile and inventory show your money. See others’ savings in their director view. Edit a character to adjust the current balance.</p>'+
   '<h3>Wardrobe</h3><p>Tap a profile or an outfit label. Add looks by hand or shop at the market. Companions can dress for their plans, up to five changes a day. You control your character unless you turn on automatic changes. An outfit can be used before it has art.</p>'+
   '<h3>Checks and dice</h3><p>The narrator asks before a risky action. Roll on screen or enter your own d20. The game adds your bonus. You can switch to automatic checks or story mode in Settings.</p>'+
   '<h3>Character memory</h3><p>Open a character profile and tap Character memory. Search by name, place or phrase. Pin five moments per person or twenty for a main character. The engine searches the speaker’s own memories on each AI turn. You can also let the model request one deeper search in Character dialogue. A cloud follow-up may cost extra.</p>'+
   '<h3>Dialogue</h3><p>Built-in responses understand a limited set of topics and actions. For open-ended writing, select the sparkle beside Think and connect a model. Game rules still decide rolls and outcomes.</p>'+
   '<h3>Try another reply</h3><p>Tap the circular arrow next to the latest reply to hear another version. Your costs, clock and dice stay the same. Under + choose Rewind to revisit a previous turn in a separate save.</p>'+
   (native()?'<p>After sending, you can leave Emberfall. Allow reply notifications under Settings. If Android force-stops the app, reopen it to recover the turn. You can retry an interrupted reply.</p>':'')+
   '<p>Character memories in Director view contain spoilers. Private thoughts and game history are part of exported backups.</p>',foot('close','Got it','check'));
}
async function worlds(){
  const draft=stored?await getPref('setupDraft'):null;
  panel('World menu','<h3>'+esc(s.config.title)+'</h3>'+minor(s.scene.title+' · '+s.name)+
    choice('selectScene','Select scene','Resume a saved scene or create a new one.','journal',arrow)+
    choice('editWorld','Edit world','Edit default characters and connections.','edit',arrow)+
    choice('episodes:open','Genres & tropes','Change story influences or follow an event.','spark',arrow)+
    choice('home','Exit world','Save your progress and return to Select world.','home',arrow)+
    choice('characters','Characters','Edit your character and everyone in this story.','group',arrow)+
    modeLink(s)+choice('facts','World details',s.config.atlas?.region||s.config.title,'map',arrow)+
    choice('places','Places & scenery','Manage destinations, residents, rooms and scenery.','pin',arrow)+
    (draft?'<div class="linepair">'+choice('resumeSetup','Resume world creation',draft.cfg.title||presets[draft.cfg.preset].title+' · Draft','edit',arrow)+ib('discardDraft','close','Discard setup draft')+'</div>':'')+
    btn('clone','Edit a copy of this world','edit','light'),btn('import','Import','bag','secondary')+foot(draft?'replaceDraft':'create','New world','plus'));
}
async function pickScene(id){
  if(s){
    await commit();
    if(!stored)return;
    id=s.id;
  }
  return sceneList(await list(),id,s?.id);
}
async function openWorldEditor(id){
  if(navigating||busy)return;
  navigating=true;
  try{
    const active=!!s;
    if(active){
       await commit();
       if(!stored)return;
    }
    const base=s||await loadStory(id);
    if(!base)return toast('Select a saved world first.');
    await editWorld(base,active,async(next,prior,name,revision,connection=false)=>{
      if(navigating||busy||active&&s!==prior)throw Error('Reopen Edit world to see the latest scene.');
      navigating=true;
      try{
        await save(next,prior,{castName:name,background:!active,revision,connection});
        if(active){
           s=next;undo=null;stored=true;activate(s.config);draw(false);
        }
      }finally{navigating=false;}
    },source=>id?pickScene(source.id):worlds());
  }finally{navigating=false;}
}
async function createScene(id,fresh){
  const base=s?.id===id?s:await loadStory(id);
  if(!base){toast('That scene is no longer available.');return;}
  if(!fresh&&(base.pending||base.pendingCheck))return openSave(id);
  // Working from the library must not activate or advance the source scene.
  // Even a fresh timeline keeps the world's ID, with independent memories.
  const {cards}=await worldCast(base);
  const setup=prepareCast(base.config,cards,fresh);
  wizard(fresh?'fresh':'scene',base,async next=>{
    next.world=base.world||base.id;next.id=uid();next.savedAt=Date.now();
    await load(next);
  },null,{...setup,openingModel:modeLabel()});
}
const rewindPicks=new WeakMap();
async function rewind(control,recover){
  if(!s||navigating)return;
  const source=s,detail=control?.querySelector('small'),original=detail?.textContent;
  navigating=true;
  control?.setAttribute('aria-busy','true');
  if(detail)detail.textContent=recover?'Opening a copy…':'Loading earlier turns…';
  try{
    if(!recover){
      const rows=await checkpointList(source.id);
      if(s!==source||control&&!control.isConnected)return;
      panel('Rewind',minor('Choose an earlier turn to open a separate scene. This scene stays at Turn '+source.turn+'.')+
        (rows.map(r=>choice('recover:'+r.index,r.label,'Day '+day(r.time)+' · '+clock(r.time)+' · Turn '+r.turn,'journal',arrow)).join('')||'<p>Play a few turns first.</p>'),'','settings');
      $('#panel').querySelectorAll('[data-act^="recover:"]').forEach((button,i)=>rewindPicks.set(button,rows[i]));
      return;
    }
    const copy=await checkpointAt(source.id,rewindPicks.get(control));
    if(s!==source||!control.isConnected)return;
    if(copy.pending)return panelAlert('That turn was waiting for a reply. Choose another turn.');
    delete copy.beforeMapChange;delete copy.beforeCastChange;delete copy.beforeRelationship;delete copy.beforeAction;
    copy.id=uid();copy.scene.title+=' · Restored';copy.savedAt=Date.now();
    await load(copy,null,true);
  }catch(error){
    if(s!==source)return;
    activate(source.config);
    if(error.name==='StaleRewindError'&&$('#panel').open){
      panel('Rewind',minor('A newer save changed the list. Refresh the turns and choose again. Your original scene is unchanged.'),
        btn('checkpoint','Refresh turns','refresh','primary'),'settings');
      return;
    }
    const message=error.name==='QuotaExceededError'?'Could not save this copy. Free some storage and try again.':error.message;
    panelAlert(message+' Your original scene is unchanged.');
  }finally{
    navigating=false;
    control?.removeAttribute('aria-busy');
    if(detail)detail.textContent=original;
  }
}
async function route(key,control){
  let [a,k]=key.split(':');
  if(savingTurn)return;
  if(a==='saveAgain')return saveAgain();
  if(unsavedTurn&&!['export','compactSave','close'].includes(a))return $('#saveProblem .primary').focus();
  if(a==='studio')return studioAction(k,key.split(':')[2]);
  if(a==='hangup'&&busy&&connected(s)?.mode==='call'){
    const r=s.lastReply;
    if(r?.channel==='call'&&(r.relay||s.people[r.id]?.proposal?.visit)&&!s.log[r.index]?.text){
      // A quick hang-up after "come over" must not discard the guest's
      // pending answer. Reopening the app resumes this same job once.
      if(r.endAfterReply)return;
      r.endAfterReply=true;
      draw(false);toast('Finishing the invitation, then hanging up.');
      await commit();return;
    }
    ending=true;controller?.abort();return;
  }
  if(busy&&a!=='close')return toast('Finish or stop the current reply first.');
  if(s&&connected(s)&&['go','streets','towns','newTown','createTown','approach','pastime','pastimeAction','walkRoom','newRoom','saveRoom','meet','travel','travelWith','road','wait','rest','until','waitFor','to','whisper','roll','work','magic','spell','dice','item','buy','give','dial','healer','confide','nature','reviewBuy','wardrobe','author','change','playerEdit','tip','shopOutfit','closet','places','sites','address','knock','editRooms'].includes(a))return toast('Finish your call first.');
  if((s?.trip||s?.invite)&&['go','streets','towns','newTown','createTown','approach','pastime','pastimeAction','waitVisit','recordVisit','saveVisit','planEdit','savePlan','planCancel','dropPlan','rooms','walkRoom','newRoom','saveRoom','wait','until','waitFor','rest','work','item','give','buy','meet','author','change','playerEdit','magic','spell','healer','confide','nature','roll','dice','actions','travel','scene','startScene'].includes(a)){close();$('#story').scrollTop=$('#story').scrollHeight;return toast(s.invite?'Choose Yes or No on the invitation.':'Finish this journey first.');}
  if(s?.pendingCheck&&!['home','worlds','selectScene','saves','load','rollCheck','manualRoll','enterRoll','cancelRoll','close','art','who','player','mind','help','nearby','journal','notes','export','compactSave'].includes(a)){close();return toast('Roll the die or cancel the action first.');}
  switch(a){
    case 'writing':return manageWriting(k);
    case 'camp':return campaignPanel(s,key,{change:storyChoice,send,latest:()=>s});
    case 'mobile':return mobileAction(s,key,{ai:!!sessionAI,change:storyChoice,send,latest:()=>s,blocked:()=>!!unsavedTurn,redraw:()=>draw(false),save:async()=>{draw(false);await commit();}});
    case 'phone':if(s&&hasPhone(s.config))return phoneHome(s,k,!!sessionAI);break;
    case 'sms':{
      if(!s||!hasNumber(s,k))return toast('Exchange numbers first.');
      const changed=readThread(s,k);
      if(changed)draw(false);
      openMessages(s,k,Number(key.split(':')[2]||0),!!sessionAI);
      if(changed)await commit();break;
    }
    case 'attachText':{
      if(!attach(s,k,$('#smsInput')?.value||''))return toast('Write a message first.');
      close();draw(false);break;
    }
    case 'detach':detach(s);draw(false);toast('Removed from this turn. Your draft is still on the phone.');break;
    case 'showText':return reviewMessage(s,+k);
    case 'chooseViewer':return reviewMessage(s,+k,key.split(':')[2]);
    case 'revealText':{
      const id=key.split(':')[2];
      if(!canShow(s,+k,id))return reviewMessage(s,+k);
      return send({text:'',show:{key:+k,id}});
    }
    case 'dial':return storyChoice(next=>dial(next,k,!!sessionAI));
    case 'answerCall':return storyChoice(answerCall);
    case 'hangup':return storyChoice(next=>endCall(next));
    case 'decline':return storyChoice(next=>endCall(next,true));
    case 'wardrobe':return openWardrobe(k,false,null,key.split(':')[2]);
    case 'shopOutfit':return openWardrobe('player',true);
    case 'reviewBuy':{
      const offer=s.log[+k]?.shopOffer;
      if(offer&&atShop(s))return openWardrobe(offer.id,true,offer);
      return toast('Visit the local shops to buy this outfit.');
    }
    case 'closet':return closetAction(k,key.split(':')[2]);
    case 'draw':return drawingAction(k,sessionAI,forgetKey);
    case 'tryOutfit':return outfitTrial(settingsPanel);
    case 'oldDownload':return panel('Remove old download?',minor('This removes only the retired image model and any partial download. Saved pictures, worlds and offline dialogue stay on your device.'),btn('settings','Cancel','','secondary')+btn('clearDownload','Remove','','danger'),'settings');
    case 'clearDownload':{
      const ok=native()?.clearOldImageDownload?.();
      settingsPanel();toast(ok?'Old image download removed.':'Could not finish removing the download.');return;
    }
    case 'sites':return sitesAction(k,key.split(':')[2]);
    case 'address':if(s.config.cast[k])return homeOf(s.config,k)?openPlaces(homeOf(s.config,k)):openPlaces('',k);break;
    case 'knock':return doIt('Knock on the door');
    case 'places':return openPlaces(k||'');
    case 'travelWith':return panel('Travel together',present(s).map(id=>choice('road:together:'+id,labelFor(s,id),'Choose a destination','',portrait(dressed(s,id)))).join(''),'','travel');
    case 'road':return roadAction(s,key,storyChoice,k=>openPlaces(k));
    case 'trial':return trialAction(k,sessionAI,forgetKey,s?.config);
    case 'home':return goHome();
    case 'retryHome':return welcome();
    case 'teenStory':return readYounger(k);
    case 'teenDraft':return readYounger('',false);
    case 'editWorld':return openWorldEditor(k);
    case 'wc':return worldAction(key);
    case 'cl':return linkAction(key);
    case 'names':return sceneNames(k);
    case 'cn':return namesAction(key);
    case 'circle':return circleAction(k);
    case 'buildCircle':{
      const before=s;
      return openCircle(familyConfig(s),{focus:k==='player'?'player':worldKey(k,s.config.cast[k]),live:s,scope:'Director view · Only this scene changes. Rewind restores the previous cast.',
        cancel:()=>k==='player'?player():who(k),save:async plan=>{
           const title=plan.anchor.name+'’s circle';
           await saveBackground(before,addCircle(before,plan),title,false,'Saved '+title+'.');
           showNetwork(s,'network:'+k+':director');
        }});
    }
    case 'spouse':{
      const before=s;
      return openLinks(sceneCards(s),{cfg:s.config,focus:worldKey(k,s.config.cast[k]),live:true,shortcut:true,
        done:()=>who(k),save:async(_,tie)=>{
           const names=scenePair(before,tie).map(id=>before.config.cast[id].name).join(' & ');
           await saveBackground(before,applyConnection(before,tie),names,true,'Spouses connected.');
           who(k);
        }});
    }
    case 'family':return familyFor(k);
    case 'fm':return familyAction(key);
    case 'past':return pastAction(key);
    case 'background':{
      const before=s;
      return sceneHistory(before,k,async(next,name)=>{
         await saveBackground(before,next,name,true);
         who(k);
      },key.split(':')[2]==='memory');
    }
    case 'selectScene':return pickScene(s.id);
    case 'saves':return pickScene(k);
    case 'startScene':{
      const row=(await list()).find(e=>e.id===k);
      if(row)return startSceneMenu(row);
      return toast('Select a saved scene first.');
    }
    case 'scene':case 'fresh':return createScene(k||s.id,a==='fresh');
    case 'facts':worldFacts();break;
    case 'meet':return doIt('Meet someone new');
    case 'rollCheck':if(s.pendingCheck)return finishTurn(resolveCheck(s,null,Math.random,!!sessionAI));break;
    case 'manualRoll':{
      const q=s.pendingCheck;if(!q)break;
      panel('Enter your d20 roll',hintLine(q.title+' +'+q.bonus+' · Target '+q.dc)+
        field('face','Number on the die','','min="1" max="20" step="1" placeholder="1–20" inputmode="numeric"','number')+minor('Use the number on your die. The game adds your bonus.'),
        btn('close','Back','','secondary')+foot('enterRoll','Use this roll','dice'));
      $('[data-field=face]').focus();break;
    }
    case 'enterRoll':{
      if(!s.pendingCheck)break;
      const input=$('[data-field=face]'),value=Number(input.value);
      if(!Number.isInteger(value)||value<1||value>20){input.setCustomValidity('Enter a whole number from 1 to 20.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return;}
      return finishTurn(resolveCheck(s,value,Math.random,!!sessionAI),true);
    }
    case 'cancelRoll':{
      const q=s.pendingCheck;if(!q)break;
      delete s.pendingCheck;
      if(q.turn.campaign||$('#input').value){close();await recordLocal();break;}
      mode=q.turn.mode;target=q.turn.target;
      setMove(s,q.turn.customMove);
      if(q.turn.sms)attach(s,q.turn.sms.id,q.turn.sms.text);
      $('#input').value=q.turn.text;close();sizeInput();writeInput();await recordLocal();break;
    }
    case 'replaceDraft':
      panel('Start another world?',minor('You have one unfinished setup. Starting another world will replace that draft. Your saved stories will stay intact.'),btn('resumeSetup','Resume setup','','secondary')+foot('create','New world','plus'));break;
    case 'discardDraft':
      panel('Discard setup draft?',minor('Your saved stories will stay intact.'),btn(s?'worlds':'close','Keep draft','','secondary')+btn('discardConfirmed','Discard','','danger'));break;
    case 'discardConfirmed':await setPref('setupDraft',null);return s?worlds():close();
    case 'author':case 'resumeSetup':case 'change':case 'create':case 'clone':case 'playerEdit':
      wizard(a==='change'?key:a,s,async (newState,cfg,balanceEdit)=>{
        if(cfg){
          const before=k?s.config.cast[k]:s.config.player,after=k?cfg.cast[k]:cfg.player;
          if(k&&after.relation==='partner'&&before.relation!=='partner'&&s.people[k]?.life?.partnerId)
             throw Error(before.name+' already has a partner in this story.');
          renameVoice(s,k||'player',before.name,after.name);
          if(balanceEdit!=null)setBalance(s,k||'player',balanceEdit);
          if(k&&cfg.cast[k]){
            const p=s.people[k],c=cfg.cast[k];
            c.worldKey=worldKey(k,before);
            resetBelief(s,k,s.config.cast[k],c);
            preservePins(p,s.config.cast[k].mainCharacter,c.mainCharacter);
            p.knowsForm=knowsNature(cfg.player,c.relation,c)||!!p.sawForm||!!p.toldForm||(!s.config.cast[k].guardian&&!c.guardian&&p.knowsForm&&p.relation===c.relation);
            if(before.relation!==c.relation||before.commitment!==c.commitment&&c.relation==='partner'&&(before.commitment||c.commitment!=='dating')){
              if(s.outreach?.id===k)delete s.outreach;
              if(p.life?.decisions)delete p.life.decisions.intent;
              delete p.togetherSince;delete p.endedAt;delete p.spaceRequested;
              delete p.breach;delete p.hurts;delete p.relationshipTalk;
              if(s.exclusiveWith===k||c.relation==='partner')releaseExclusive(s,s.exclusiveWith);
              p.relation=c.relation;p.trust=relations[c.relation][1];p.affection=relations[c.relation][2];p.dating=c.relation==='partner';p.rejected=false;p.confessed=false;
              setStartingCommitment(p,c,s.time);
              if(c.relation==='stranger')delete p.introduced;
              else {p.met=true;p.knownName=s.name;}
            }
            p.noRomance=c.relation==='family'||cfg.romance==='off'||!p.dating&&p.life.peer?.stage>=5;
            p.mana=Math.min(c.mana,c.maxMana);
          }
          if(!k){
            resetBelief(s,'player',s.config.player,cfg.player);
            const changed=speciesOf(s.config.player)!==speciesOf(cfg.player)||s.config.player.hidden!==cfg.player.hidden;
            if(changed)s.transformed=false;
            for(const [id,p] of Object.entries(s.people)){
              if(changed){delete p.sawForm;delete p.toldForm;if(p.facts)p.facts=p.facts.filter(f=>f.topic!=='nature');}
              p.knowsForm=knowsNature(cfg.player,p.relation,cfg.cast[id])||(!changed&&(p.sawForm||p.toldForm||!!p.knowsForm&&s.config.player.knows===cfg.player.knows&&s.config.player.roots?.truth===cfg.player.roots?.truth));
            }
          }
          delete s.lastReply;
          if(k&&homeOf(s.config,k)!==homeOf(cfg,k))cfg=keepBedrooms(s.config,cfg);
          s.config=cfg;s.name=cfg.player.name;s.mana=Math.min(k?s.mana:cfg.player.mana,cfg.player.maxMana);activate(cfg);
          if(k&&cfg.atlas&&['goal','base','routine','resides','homeKey'].some(f=>before[f]!==after[f]))planDay(s,cast,k);
        }
        else if(a==='author'){
          undo=s;s=newState;
          if(!$('#input').value){target=s.last;mode='say';}
          close();await recordLocal(undo);return;
        }else{
          if(s)detach(s);
          nextModel='';newState.world=uid();newState.id=uid();s=newState;
          $('#input').value='';sizeInput();lastHidden=null;
        }
        // Editing a character while composing a private thought must not
        // turn that draft into spoken dialogue.
        if(!$('#input').value){target=null;mode='say';}
        undo=null;close();await recordLocal(null,cfg?null:{initialCast:initialCards(s.config)});
      },a==='resumeSetup'?await getPref('setupDraft'):null,{openingModel:modeLabel()});break;
    case 'weave':return mixAction(key);
    case 'episodes':if(s)return episodesAction(s,key,storyChoice);break;
    case 'mk':await makeAction(key,sessionAI,forgetKey);break;
    case 'close':close();break;
    case 'mode':mode=k;writeInput();setMode(s,mode,target,sessionAI?.type,connected(s));routePreview();break;
    case 'acceptContact':case 'passContact':{
      const q=currentContact(s,present(s));
      if(!q||q.id!==k||q.at!==Number(key.split(':')[2]))return toast('That moment has passed.');
      if(a==='passContact'){passContact(s);draw(false);await commit();return;}
      return send({text:'',lead:{id:k,channel:q.channel,at:q.at,outreach:true}});
    }
    case 'roomTalk':return roomPanel(!!sessionAI,present(s).map(id=>({
      id,name:labelFor(s,id),role:cast[id].role,face:portrait(dressed(s,id))
    })));
    case 'roomMode':{
      const saved=setGroupPolicy(k,!!sessionAI);
      close();draw(false);
      if(!saved)toast(roomLabel(!!sessionAI)+' for this session. Couldn’t save the setting.');
      return;
    }
    case 'groupReply':return continueGroup(k);
    case 'lead':return send({text:'',lead:{id:k,channel:key.split(':')[2]||null}});
    case 'tip':await send(suggestions(s)[+k]);break;
    case 'physical':return physicalSheet(s);
    case 'editPose':return poseSheet(s,k);
    case 'poseClear':case 'poseSave':return storyChoice(next=>savePose(next,k,a==='poseClear'),'Room details');
    case 'nearby':nearby();break;
    case 'network':if(s)return showNetwork(s,key);break;
    case 'townMap':if(s)return townMap(s,key);break;
    case 'characters':return characters(s);
    case 'promises':case 'newPromise':case 'reviewPromise':case 'editPromise':case 'storePromise':case 'finishPromise':
      return promisesAction(s,key,storyChoice,()=>s);
    case 'inviteHere':{
      const call=k==='call';
      const box=$(call?'#input':'#smsInput');
      if(!box||call&&connected(s)?.mode!=='call'||!call&&!canUsePhone(s))return;
      if(box.value.trim())return toast('Finish your draft before starting an invitation.');
      if(call){mode='say';draw(false);}
      box.value='Can you come over here now?';
      box.dispatchEvent(new Event('input'));box.focus();break;
    }
    case 'waitVisit':case 'recordVisit':case 'saveVisit':
    case 'plans':case 'planEdit':case 'savePlan':case 'planCancel':case 'dropPlan':return plansAction(s,key,storyChoice,()=>s);
    case 'receipt':return replyDetails(s,s.log[+k]);
    case 'smsReceipt':return replyDetails(s,s.phone?.book.find(entry=>entry.key===+k));
    case 'worlds':return worlds();
    case 'retryNext':{
      const current=s.lastReply,other=current?.retryNext;
      if(!other)return;
      delete current.retryNext;other.retryNext=current;s.lastReply=other;
      return generate();
    }
    case 'regenerate':if(s.lastReply&&sessionAI&&s.log[s.lastReply.index]?.text)s.lastReply.variant=(s.lastReply.variant||0)+1;return generate();
    case 'notices':native().notifications();break;
    case 'actions':actions();break;
    case 'findScene':return findScene(s,busy,draw,true);
    case 'help':help();break;
    case 'who':who(k);break;
    case 'askName':case 'askNumber':case 'giveNumber':{
      if(!present(s).includes(k)||connected(s)||s.trip||s.invite)return toast('Talk to them in person first.');
      if(a==='giveNumber')return send({text:'Here’s my phone number.',target:k});
      return send({text:a==='askName'?'What should I call you?':'Could I have your phone number?',target:k});
    }
    case 'scanStories':if(!s)return scanStories();break;
    case 'savedMatch':case 'applyMatch':case 'backMatches':case 'earlierMatches':case 'laterMatches':
      if(!s)return reviewSaved(a,+k);
      break;
    case 'reviewHistory':return reviewHistory(s,k);
    case 'confirmHistory':{
      await storyChoice(next=>confirmHistory(next,k),labelFor(s,k),true);
      return who(k);
    }
    case 'recordRelationship':return relationshipPanel(s,k);
    case 'recordDating':case 'recordFeelings':{
      await storyChoice(next=>recordRelationship(next,k,a==='recordDating'?'dating':'feelings'),labelFor(s,k),true);
      return who(k);
    }
    case 'ceremony':return panel('Record your wedding?',minor('Choose this only after you and '+labelFor(s,k)+' both agreed and exchanged vows in this scene.'),
      btn('who:'+k,'Not yet','','secondary')+btn('wed:'+k,'We exchanged vows','check','primary'),'who:'+k);
    case 'wed':return storyChoice(next=>recordWedding(next,k));
    case 'album':case 'albumEdit':case 'albumSave':case 'albumForget':return albumAction(s,key,storyChoice);
    case 'growth':return development(k);
    case 'mind':mind(k);break;
    case 'decisions':decisionsPanel(s,k);break;
    case 'questionsFor':topicsPanel(s,k);break;
    case 'majorEvent':case 'recordIssue':case 'addressIssue':return majorEvent(s,k,a,storyChoice,()=>s);
    case 'replyChoice':{
      const [,,subject,channel,kind]=key.split(':');
      const draft=draftChoice(s,k,subject,channel,kind);
      const field=$(channel==='text'?'#smsInput':'#input');
      if(!draft||!field)return toast('That question is no longer open.');
      if(field.value.trim())return toast('Finish or clear your draft first.');
      if(channel!=='text'){
        if(channel==='room'&&(!present(s).includes(k)||present(s).length>1)||channel==='call'&&connected(s)?.id!==k)return toast('Wait for a private moment.');
        mode='say';target=channel==='room'?k:null;
        setMode(s,mode,target,sessionAI?.type,connected(s));routePreview();
      }
      field.value=draft;field.dispatchEvent(new Event('input'));field.focus();
      field.setSelectionRange(draft.length,draft.length);break;
    }
    case 'nature':return storyChoice(next=>investigate(next,k));
    case 'player':player();break;
    case 'art':{
      const c=dressed(s,k);
      panel(c.name,'<img alt="Full illustration" class="fullart" src="'+esc(illustration(c))+'">','',k==='player'?'player':'who:'+k);break;
    }
    case 'pack':inventory();break;
    case 'work':return doIt('Work for one hour');
    case 'item':{
      if(k==='token')return panel('Hearth token',hintLine(themeText(items.token.info)),'','pack');
      if(k==='flower')return panel('Give a flower',present(s).map(id=>choice('give:'+id,labelFor(s,id),cast[id].role,'',portrait(dressed(s,id)))).join('')||'<p>Nobody is here.</p>','','pack');
      return doIt(({bread:'Eat bread',tonic:'Drink tonic',receipt:'Show the receipt',key:'Unlock the box'})[k]);
    }
    case 'give':return doIt('Give the flower to '+labelFor(s,k),k);
    case 'buy':return doIt('Buy '+items[k].name);
    case 'to':case 'whisper':{
      const box=$('#input');
      // Preserve any action or private thought already drafted. Switching
      // addressees must never convert an unsent thought to spoken dialogue.
      const next=addressedDraft(box.value,mode,a==='whisper');
      if(next.length>box.maxLength)return toast('Shorten your draft before switching speakers.');
      box.value=next;target=k;mode='say';close();draw(false);
      box.dispatchEvent(new Event('input'));box.focus();break;
    }
    case 'confide':return doIt('Reveal my identity to '+labelFor(s,k),k);
    case 'healer':return send({text:'Could you heal me?',mode:'say',target:k});
    case 'magic':magic();break;
    case 'spell':return doIt(({light:'Cast light',form:s.transformed?'Shift back':'Transform',fire:'Breathe fire',heal:'Cast healing',fireball:'Cast fireball'})[k]);
    case 'rooms':return areaPanel(k);
    case 'roomDoor':return storyChoice(next=>{
      if(!areas(next).some(([id])=>id===areaKey(next))||!operateDoor(next,k))return false;
      advance(next,1);
    });
    case 'walkRoom':return storyChoice(next=>moveRoom(next,{room:k}));
    case 'editRooms':return openPlaces(s.place,'',true);
    case 'newRoom':return panel('Add an area',minor('Create a room or another area inside '+spots[s.place].name+'. It stays in this story.')+
      field('newArea','Area name','','maxlength=48 placeholder="Room 302"')+area('newAreaNotes','What can you see or hear?','','Optional',460),foot('saveRoom','Create & enter','pin'),'rooms');
    case 'saveRoom':{
      const title=$('[data-field=newArea]').value.trim();
      if(!title)return toast('Enter an area name.');
      const description=$('[data-field=newAreaNotes]').value;
      return storyChoice(next=>moveRoom(next,{title,description}));
    }
    case 'townLife':case 'strangers':case 'resident':case 'residentHistory':return residentPanel(s,key);
    case 'approach':return send({text:'Say hello',mode:'do',residentId:Number(k)});
    case 'towns':return townsPanel(s);
    case 'newTown':return createTownPanel(s);
    case 'createTown':return storyChoice(createTown);
    case 'travel':travelPanel();break;
    case 'streets':return openStreets(s,k);
    case 'go':if(k===s.place){close();return;}return s.config.atlas?send({text:'Go to '+spots[k].name,mode:'do',routeKey:k}):doIt('Walk to '+spots[k].name);
    case 'pastime':return pastimePanel(s);
    case 'pastimeAction':return storyChoice(next=>controlPastime(next,k));
    case 'wait':waitPanel();break;
    case 'until':if($('[data-field=until]').value)return doIt('Wait until '+$('[data-field=until]').value);break;
    case 'waitFor':return doIt('Wait '+k+' minutes');
    case 'rest':return doIt('Rest for eight hours');
    case 'dice':panel('Roll dice','<p>Make a free roll without advancing time. Skill checks during adventures happen automatically.</p><div class="pairs">'+[4,6,8,10,12,20,100].map(n=>btn('roll:'+n,'d'+n,'dice','secondary')).join('')+'</div>','','actions');break;
    case 'roll':return doIt('Roll d'+k);
    case 'threads':return threadsAction(s,key,storyChoice,send,()=>s);
    case 'spot':return controlIncident(s,key,()=>draw(),(text,id)=>{
      target=id;mode='say';const box=$('#input');box.value=text;
      close();draw();box.dispatchEvent(new Event('input'));box.focus();box.setSelectionRange(text.length,text.length);
    },send);
    case 'incident':return incidentAction(s,key,storyChoice,send,()=>s);
    case 'socialLog':case 'outing':case 'inviteReply':case 'pendingIdea':case 'ideaReply':
    case 'living':case 'lifeApply':case 'gift':return livingAction(s,key,storyChoice);
    case 'journal':journal();break;
    case 'notes':s.notes=$('[data-field=notes]').value;await commit();close();break;
    case 'direction':return directionPanel(!!sessionAI);
    case 'saveDirection':if(saveDirection(!!sessionAI)){settingsPanel();if(s)draw(false);}return;
    case 'townEngine':await townEngine.ready;return enginePanel(s);
    case 'legacyTown':return legacyTownPanel(s);
    case 'populateLegacy':return addLegacyResidents();
    case 'saveEngine':saveEngine();return settingsPanel();
    case 'deviceTest':case 'testStart':case 'testStop':return deviceTest(a,s?.config.preset);
    case 'settings':settingsPanel();break;
    case 'artStyle':return stylePanel();
    case 'saveSettings':
      s.config={...s.config,dice:$('[data-field=dice]').value,animateDice:$('[data-field=animation]').value==='on'};
      if(s.config.atlas)s.config.encounters=$('[data-field=encounters]').value;
      s.contactPace=$('[data-field=contactPace]').value;
      if(!currentContact(s,present(s)))delete s.outreach;
      s.clockRate=$('[data-field=clockRate]').value;
      s.away=$('[data-field=away]').value;await commit();close();draw(false);break;
    case 'ai':ai();break;
    case 'route':return routing(k);
    case 'chooseCydonia':return pickRouter(cydonia);
    case 'chatPreset':if(chatModels[+k])pickRouter(chatModels[+k].id);return;
    case 'models':return browseRouter();
    case 'routerModel':if(publicModels[+k])pickRouter(publicModels[+k].id);return;
    case 'forgetKey':await forgetKey(k);draw(false);if(k===alternateProvider)return routing('setup');ai();break;
    case 'clearKey':await forgetKey(k);settingsPanel();draw(false);break;
    case 'cloud':{
      const o={};readFields($('.pbody'),o);
      if(!checkedModel(o.model))return;
      if(!o.key&&!hasKey('openrouter'))return toast('Enter your OpenRouter key.');
      if(secondAI?.model===o.model)return toast('Choose a different regular model or turn off the second model first.');
      const credential=await chooseKey('openrouter',o);
      localStorage.setItem('openrouter.model',o.model);
      localStorage.setItem('dialogue.memoryCheck',o.memoryCheck?'1':'0');
      selectBackend(credential.saved?'openrouter':'builtin');
      sessionAI={type:'cloud',model:o.model,...credential,memoryCheck:o.memoryCheck};
      if(!secondAI)await restoreSecond();
      nextModel='';close();draw(false);
      toast(credential.saved?'OpenRouter enabled. Key saved on this device.':'OpenRouter enabled for this session.');break;
    }
    case 'local':nextModel='';selectBackend('local');sessionAI={type:'local',memoryCheck:true};close();draw(false);toast('Local dialogue enabled. The first response may take a while.');break;
    case 'useShared':if(shared){applyPicture(k==='player'?s.config.player:s.config.cast[k],shared);shared=null;await commit();draw(false);close();}break;
    case 'builtin':nextModel='';selectBackend('builtin');sessionAI=null;native()?.unload();close();draw(false);toast('Built-in dialogue enabled.');break;
    case 'chatDownload':panel('Stheno 8B',minor('4.92 GB · Llama 3 Stheno v3.2, Q4_K_M by bartowski. For personal, noncommercial use. Comes from Hugging Face. Wi-Fi recommended. Keep the app open during download.')+btn('license','Model card & license','','light'),foot('installChat','Download model','drop'),'ai');break;
    case 'installChat':
      panel('Installing Stheno',hintLine('Connecting…')+minor('Keep the app open. If interrupted, choose Download again to resume.'),btn('pauseChat','Pause','','secondary'));
      window.downloadProgress=n=>{if($('.hint'))$('.hint').textContent=n===100?'Verifying file…':n+'% of 4.92 GB';};
      startDownload(window.onModelChange);break;
    case 'pauseChat':native().pauseDownload();break;
    case 'license':native().modelInfo();break;
    case 'pickmodel':native().chooseModel();break;
    case 'removeModel':panel('Remove local model?','<p>This deletes the app’s private copy. Your original file and memories are unaffected.</p>',btn('ai','Cancel','','secondary')+btn('confirmModel','Remove','','danger'));break;
    case 'confirmModel':native().removeModel();if(sessionAI?.type==='local'){selectBackend('builtin');sessionAI=null;}ai();draw(false);break;
    case 'undo':if(undo){target=null;callTransition(s,undo);s=undo;activate(s.config);undo=null;close();await recordLocal();}break;
    case 'load':return openSave(k);
    case 'remove':{
      const rows=await list(),entry=rows.find(e=>e.id===k);if(!entry||entry.id===s?.id)return;
      const last=!rows.some(e=>e.id!==k&&(e.world||e.id)===(entry.world||entry.id));
      panel('Delete saved scene?','<p>'+esc(entry.scene)+' and its memories will be removed from this device.</p>'+
        (last?'<p>This is the last scene in '+esc(entry.title)+'. Deleting it also removes the world from your list.</p>':minor('Other scenes and worlds will stay intact.')),
        btn('saves:'+k,'Cancel','','secondary')+btn('delete:'+k,'Delete scene','','danger'));break;
    }
    case 'delete':{
      if(k===s?.id)return;
      const entry=await loadStory(k);
      if(entry?.pending){
        native()?.abortReply?.(entry.pending);
        if(entry.lastReply?.follow?.job)native()?.abortReply?.(entry.lastReply.follow.job);
      }
      await erase(k);writing.clear(k);if(s)await pickScene(s.id);else close();break;
    }
    case 'export':case 'compactSave':{
      try{exportSave(await withWorldCast(s),native(),a==='compactSave');close();}
      catch(e){panel('Couldn’t export',minor(e.message)+minor('Your world is unchanged. A smaller backup keeps the story, character descriptions and memories and leaves out custom pictures.'),
        (a==='export'?btn('compactSave','Export without pictures','journal','primary'):'')+foot('settings','Back to settings'),'settings');}
      break;
    }
    case 'import':pickFile('.json,application/json',async file=>{
      try{
        if(file.size>saveLimit)return panel('Save too large',minor('This file exceeds the 96 MiB backup limit. Your current world is unchanged.'),foot(s?'settings':'close',s?'Back to settings':'Close'));
        const copy=readSave(await file.text()),cards=copy.defaultCast;
        delete copy.defaultCast;
        copy.id=uid();copy.world=uid();copy.savedAt=Date.now();await load(copy,cards);
      }catch(e){if(s)activate(s.config);panel('Unable to import','<p>Choose a valid Emberfall save file. Your current world is unchanged.</p>',foot(s?'settings':'close',s?'Back to settings':'Back'));}
    });break;
    case 'checkpoint':case 'recover':return rewind(control,a==='recover');
    case 'untarget':target=null;writeInput();draw(false);break;
  }
}
document.addEventListener('click',e=>{
  const reading=e.target.closest('[data-history]');
  if(reading&&s&&!savingTurn&&!navigating&&!unsavedTurn)return historyAction(reading.dataset.history,s,busy,draw);
  const el=e.target.closest('[data-act]');
  if(el&&(!navigating||busy))route(el.dataset.act,el).catch(err=>{console.error(err);toast(err.message);});
});
$('#panel').addEventListener('cancel',e=>{e.preventDefault();if(!navigating)close();});
$('#panel').addEventListener('click',e=>{if(!navigating&&e.target===$('#panel')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientY>b.bottom||e.clientX>b.right)close();}});
$('#composer').onsubmit=e=>{
  e.preventDefault();
  if(savingTurn||navigating)return;
  if(busy){if(e.submitter===$('#send'))controller?.abort();return;}
  send({text:$('#input').value,mode,target,sms:attached(s),customMove:mode!=='think'?moveFor(s):undefined},true);
};
$('#input').addEventListener('input',()=>{sizeInput();writeInput();routePreview();});
$('#input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)$('#composer').requestSubmit();}};
$('#panel').addEventListener('close',()=>{if(!s)welcome();});
function openPortraitLink(){
  const outfit=location.hash==='#wardrobe';
  if((!outfit&&location.hash!=='#portrait')||s||$('#panel').open)return;
  history.replaceState(null,'',location.pathname+location.search);
  if(outfit)outfitTrial();else trialPanel();
}
window.addEventListener('hashchange',openPortraitLink);
bindKeyboard();
bindReading();
resume().then(openPortraitLink).finally(startStudio);

function doIt(text,id=null){return send({text,mode:'do',target:id});}
async function load(copy,initialCast,restoring=false){
  if(!copy)return;
  activePopulation(copy);restoreNumbers(copy);pruneStrangers(copy);activate(copy.config);
  useModel(copy,sessionAI);
  restoreHosts(copy);
  const recovered=restoreTextPlans(copy),promises=restorePromises(copy);
  if(recovered||promises)observe(copy);
  // A restored timeline becomes active only after its independent save
  // commits. Until then keep the original reader, phone and draft intact.
  if(restoring){await save(copy);stored=true;}
  resetReading();
  nextModel='';
  if(s&&s.id!==copy.id&&hasPhone(s.config))detach(s);
  s=copy;undo=null;lastHidden=null;restoreInput(s);
  if(recovered||promises){
    const counts=[recovered&&recovered+' plan'+(recovered>1?'s':''),promises&&promises+' promise'+(promises>1?'s':'')].filter(Boolean);
    toast('Recovered '+counts.join(' and ')+' from texts. Review in Journal.');
  }
  if(s.pending&&s.lastReply)return generate(true);
  const n=restoring||s.pendingCheck?0:awayMinutes(s);if(n){advance(s,n,false);observe(s);add(s,'event',n+' minutes passed while you were away.');}
  // Selecting a saved scene locks navigation until its opening save finishes.
  // Keep the picker on screen for that interval. Once the scene appears,
  // a tap, message or Android Back gesture must work immediately.
  const firstSave=restoring||commit(null,initialCast?{initialCast}:null);
  if(navigating)await firstSave;
  close();draw();sizeInput();
  return firstSave;
}
window.onModelChange=(ok,info)=>{
  if(ok){selectBackend('local');sessionAI={type:'local',memoryCheck:true};close();draw(false);toast('Local model ready.');}
  else panel('Local model',minor(info),foot('ai','Back'));
};
window.nativeNote=msg=>toast(msg);
window.tryBack=()=>{if(savingTurn)return true;if(reader)return reader.tryBack();const roll=document.querySelector('.diceStage');if(roll){roll.click();return true;}if($('#panel').open){const back=$('#panel .phead button[aria-label=Back]');if(back)back.click();else close();return true;}if(s&&connected(s)){route(connected(s).mode==='ring'?'decline':'hangup');return true;}if(s&&!busy){goHome();return true;}return false;};
let lastHidden;
const cursor={};
let ticking=false;
function tickWorld(){
  const paused=!s||busy||savingTurn||unsavedTurn||ticking||navigating||document.hidden||$('#panel').open||!!$('.diceStage')||
     !!s.pendingCheck||!!$('.scenePlan,.sceneConfirm')||!!moveFor(s)||
     !!$('#input').value||document.activeElement===$('#input')||!!attached(s);
  const minutes=clockPulse(cursor,s,performance.now(),paused);
  if(!minutes)return;
  ticking=true;
  try{
    advance(s,minutes,true);
    draw(false);
    commit().finally(()=>{ticking=false;});
  }catch(error){ticking=false;s.clockRate='turns';throw error;}
}
setInterval(tickWorld,1500);
document.addEventListener('visibilitychange',async()=>{
  cursor.at=performance.now();
  if(!s){if(!document.hidden&&!$('#panel').open&&!$('.findWorld input')?.value)welcome();return;}
  // Do not let a foreground resume re-save the previous timeline behind
  // the write that makes a different scene active.
  if(unsavedTurn||savingTurn||navigating){lastHidden=null;return;}
  if(document.hidden){lastHidden=Date.now();if(!busy)await commit();}
  else if(lastHidden&&!busy&&!s.pendingCheck){
    const n=awayMinutes({...s,savedAt:lastHidden});lastHidden=null;
    if(n){advance(s,n,false);observe(s);add(s,'event',n+' minutes passed while you were away.');draw();await commit();}
  }
});
let shared;
window.receivePortrait=async src=>{
  const picked=incomingImage(src);
  if(picked)return await picked;
  if(!s)return toast('Create a character first and use its portrait picker.');
  shared=await receivePic(src);
  panel('Use shared portrait','<img class="resultpic" alt="Shared portrait" src="'+shared.avatar+'"><p>Whose portrait should this replace?</p>'+
    Object.entries({player:s.config.player,...s.config.cast}).map(([id,c])=>choice('useShared:'+id,c.name,c.role||'You','',portrait(c))).join(''));
};
window.importProgress=mb=>{
  if(mb===0)panel('Importing model',hintLine('Preparing…'));
  if($('.hint'))$('.hint').textContent='Copied '+mb+' MB. Keep the app open.';
};
