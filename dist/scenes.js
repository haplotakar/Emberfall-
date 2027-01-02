import {openingNames} from './mentioned-cast.js';
import {openingColor} from './anime-direction.js';
import {hasSchool} from './school.js';
import {areas} from './rooms.js';
import {endIncident} from './incidents.js';
import {snapshot} from './snapshot.js';
import {linksOf,editableCards,seedConnections} from './cast-links.js';
import {introduceByName,labelFor} from './connections.js';
import {activePopulation} from './population.js';
import {startKey,placeKeys,storyKey} from './map.js';
import {cast,ids,present,add,useModel,observe,memory,note,adjust,clamp,spots,advance,day,clock} from './world.js';
import {socialCues} from './social-cues.js';
import {datingProposal} from './relationship-language.js';
import {newStory,activate,relations,core,themeText} from './settings.js';
import {dynamics,dere,routes,eligible,arcOf,vibeOf,romanceStage} from './romance.js';
import {missions,findMission,objective} from './adventure.js';
import {localOpening} from './geography.js';
import {shieldBackground} from './identity.js';
import {planDay} from './life.js';
import {phoneOpening,startByPhone,endCall} from './phone.js';
export const openers={
  local:['Your neighborhood','An opening shaped by where you live and what’s happening around you.',''],
  letter:['The sealed letter','An interactive mystery with a debt due at nine.',''],
  reunion:['After all this time','A familiar face in a crowd brings the past rushing back.','Someone steps out of the crowd. For a heartbeat, the years between you seem to fall away.'],
  rain:['Caught in the rain','Shelter from a downpour and a chance for a quiet conversation.','The downpour has driven everyone under cover. A single dry seat remains, with a folded coat across it.'],
  festival:['Lantern festival','Music, paper wishes and fireworks above the water.','The first lanterns rise. Someone has tied a paper wish to your sleeve. The handwriting looks familiar.'],
  mystery:['Midnight message','A stranger left a message addressed to you.','A scrap of paper lands at your feet. It bears your name, a drawing of a key, and a warning to trust no one.'],
  rivalry:['A friendly wager','An old score and a public challenge.','Two dice roll to a stop on the table. Someone has put up three coins and a dare.'],
  daily:['Slice of life','A quiet moment with no quest or deadline.','For once, there’s no rush. A familiar tune drifts through the air and people settle into easy conversation.'],
  portal:['Across worlds','Arrive from another world with only the clothes on your back.','A second ago you were on a crowded train. Now strange constellations shine overhead. Your phone shows one unread message from tomorrow.'],
  date:['A date at dusk','A small invitation that took a great deal of courage.','Two cups sit side by side. One has a tiny flower balanced across its rim. A carefully folded note reads “I’m glad you came.”'],
  custom:['Your own opening','Write the first moment and let someone respond.','']
};
for(const m of missions)openers[m.key]=[m.title,m.hook,m.hook];
export const tones={cozy:'Cozy',anime:'Anime comedy',dramatic:'Drama',mysterious:'Suspense',wistful:'Bittersweet',adventure:'Adventure'};
export const toneLine={cozy:'There’s a comfortable pause.',anime:'Somewhere, at precisely the wrong moment, a stomach growls.',dramatic:'All nearby conversation stops.',mysterious:'A shadow moves at the edge of your vision.',wistful:'For a moment it feels like the last day of summer.',adventure:'In the distance, a signal flare shoots skyward.'};
import {proposeFromOpening} from './plans.js';
export function openingNarration(cfg,sc){
  if(phoneOpening(cfg,sc)&&sc.contactFirst){
    return [sc.premise?.trim(),sc.contactMode==='text'?'Your phone lights up with a new message.':'Your phone rings.'].filter(Boolean).join(' ');
  }
  const detail=sc.startRoom&&hasSchool(cfg,sc.place)?areas({config:cfg},sc.place).find(([key])=>key===sc.startRoom)?.[2]:'';
  const setting=sc.kind==='local'?localOpening(cfg,sc,detail):openers[sc.kind][2];
  const color=openingColor(cfg,sc);
  return [setting,sc.premise?.trim(),color||(sc.kind==='local'?'':toneLine[sc.tone])].filter(Boolean).join(color?'\n\n':' ');
}
export function sceneDefaults(cfg,follow=false){
  const guests=cfg.atlas?[]:['elara','marcus'].filter(k=>cfg.cast[k]),focus=Object.keys(cfg.cast).filter(id=>cfg.cast[id].relation!=='family');
  const kind=follow?'daily':cfg.atlas?'local':cfg.preset==='isekai'&&cfg.magic?'portal':core.every(k=>cfg.cast[k])?'letter':'daily';
  return {kind,playStyle:cfg.playStyle||'life',title:'',time:follow?'same':cfg.atlas?'07:00':'19:42',place:startKey(cfg),guests,closed:!cfg.atlas,arcs:Object.fromEntries(Object.keys(cfg.cast).map(id=>[id,'Open-ended'])),focus,romance:cfg.romance,dynamic:'organic',tone:'cozy',premise:'',opening:'',follow};
}
export function invite(s,id){
  const p=s.people[id],c=cast[id];
  if(p.noRomance||p.rejected)return;
  let arc=arcOf(s,id);
  if(arc.start&&!s.scene.follow&&arc.start!=='stranger'&&['stranger','familiar'].includes(c.relation)){
    const [_,trust,affection]=relations[arc.start];
    p.trust=trust;p.affection=affection;p.relation=arc.start;p.met=true;p.knownName=s.name;p.dating=arc.start==='partner';
  }
  const details=s.scene.arcAnswers?.[id];
  if(details?.shared&&!s.scene.follow)memory(s,id,'What connects us — '+details.shared,'important');
  if(details?.first==='They fall first')p.affection=Math.max(16,p.affection);
  if(['They fall first','One-sided crush','Secret admirer','Love at first sight'].includes(arc.name))p.affection=Math.max(16,p.affection);
  if(['harem','reverse','triangle'].includes(s.scene.dynamic))p.affection=Math.max(8,p.affection);
}
export function buildScene(cfg,options,prev=null,viaModel=false){
  const sc=structuredClone(options);
  const linked=!!(prev&&sc.follow);
  if(!placeKeys(cfg).includes(sc.place))sc.place=startKey(cfg);
  if(sc.kind==='letter'&&!core.every(k=>cfg.cast[k]))sc.kind=cfg.atlas?'local':'daily';
  const letter=sc.kind==='letter'&&!linked;
  sc.guests=sc.guests.filter(k=>cfg.cast[k]);sc.focus=sc.focus.filter(k=>cfg.cast[k]);
  const remote=phoneOpening(cfg,sc);
  if(remote)sc.guests=sc.guests.filter(id=>id!==sc.contactId);
  else {delete sc.contactMode;delete sc.contactId;delete sc.contactLine;delete sc.contactFirst;}
  const config={...cfg,story:letter,romance:sc.romance,playStyle:sc.playStyle||cfg.playStyle||'life'};
  delete sc.playStyle;
  activate(config);
  const s=linked?snapshot(prev,config):newStory(config);
  useModel(s,viaModel);
  if(s.incident)endIncident(s,'left','',[],true);
  delete s.physical;delete s.lastReply;delete s.pending;delete s.invite;delete s.trip;delete s.pastime;
  if(s.phone?.active){
    if(s.phone.active.mode==='call')endCall(s);
    delete s.phone.active;
  }
  if(!sc.title.trim()&&sc.contactFirst)sc.title=(sc.contactMode==='text'?'Text from ':'Call from ')+labelFor(s,sc.contactId);
  if(!sc.title.trim())sc.title=sc.kind==='local'&&cfg.atlas?cfg.atlas.lead.title:openers[sc.kind][0];
  if(letter){sc.time='19:42';sc.place=storyKey(cfg,'tavern');sc.guests=['elara','marcus'];sc.closed=false;}
  else if(sc.time!=='same'){
    const [h,m]=sc.time.split(':').map(Number),time=h*60+m;
    if(linked)advance(s,(time-s.time%1440+1440)%1440,false);
    else s.time=time;
  }
  sc.since=s.time;sc.until=s.time+(letter?0:90);
  s.scene=sc;s.place=sc.place;s.hereSince=s.time;delete s.outreach;delete s.room;delete s.awaitAddress;
  if(hasSchool(config,s.place)&&areas(s).some(([id])=>id===sc.startRoom)){
    if(sc.startRoom!=='main')s.room=sc.startRoom;
  }else delete sc.startRoom;
  if(config.atlas)activePopulation(s);
  if(!linked){
    seedConnections(s,linksOf(editableCards(s.config)));
    planDay(s,cast);
  }
  for(const key of ids){delete s.people[key].visit;if(sc.guests.includes(key))delete s.people[key].dismissed;}
  delete s.discovery;
  if(!letter){
    // An old scene's scheduled mystery never overrides a new story premise.
    s.quest.free=true;s.quest.resolved=true;
  }else if(sc.premise){
    add(s,'narrator',sc.premise,{literal:true});
    for(const id of present(s))memory(s,id,sc.premise);
  }
  const mission=findMission(sc.kind);
  s.mission=mission?{key:sc.kind,step:0,tries:0}:null;
  for(const id of ids){
    let p=s.people[id];p.noRomance=sc.romance==='off'||cast[id].relation==='family';
    if(eligible(s,id))invite(s,id);
    if(!linked){p.seen=false;delete p.lastSeen;delete p.lastPlace;}
  }
  if(!letter){
    if(!linked){s.log=[];s.journal=[];}
    else {s.log=[];add(s,'event',sc.title+'   ·   Day '+day(s.time)+'   ·   '+clock(s.time));}
    const opening=sc.opening.trim()||openingNarration(cfg,sc);
    add(s,'narrator',opening||spots[s.place].scene,{literal:true});
    s.last=sc.guests.find(k=>present(s).includes(k))||null;
    for(const id of present(s))memory(s,id,opening.slice(0,480));
    if(!linked&&cfg.preset==='isekai'&&cfg.answers?.arrival)note(s,'A previous life — '+[cfg.answers.hometown,cfg.answers.earth,cfg.answers.arrival,cfg.answers.keepsake,cfg.answers.returning].filter(Boolean).join(' · '));
    if(remote)startByPhone(s);
    // An example is a voice reference. Never make an AI character say
    // the same sample on each new scene, or bill just for opening a scene.
    else if(s.last&&!viaModel){
      const c=shieldBackground(s,s.last,cast[s.last]),arc=arcOf(s,s.last);
      const intro=mission?'We should start here. '+objective(s):eligible(s,s.last)&&arc.name!=='Open-ended'?arc.cue:c.sample||({
        portal:'Did you just fall out of thin air? Are you hurt?',festival:'If you could make one wish, what would it be?',rain:'There’s room here. Do you want to share?',rivalry:'Feeling lucky? Best of three?',mystery:'I saw who dropped that. Want me to tell you?',date:'I wasn’t sure you’d come. I’m glad you did.',reunion:'I almost couldn’t believe it was you.'
      }[sc.kind]||relationGreeting(s,s.last));
      const text='“'+intro+'”';
      const row=add(s,s.last,text,{literal:true});s.people[s.last].met=true;
      introduceByName(s,s.last,row.text);
      proposeFromOpening(s,s.last,row);
      openingNames(s,row,present(s));
      for(const id of present(s))memory(s,id,c.name+': '+text).partner=s.last;
      if(eligible(s,s.last)&&arc.name!=='Open-ended')s.people[s.last].arcHeard=sc.title;
    }
    note(s,'New scene — '+sc.title+' at '+spots[s.place].name+'.');
  }
  observe(s);return s;
}
export function relationGreeting(s,id){
  const p=s.people[id],c=cast[id];
  if(p.anger>=15)return 'Are we ready to talk about what happened?';
  if(discreet(s,id)&&present(s).length>1)return 'Good to see you. How’s your day going?';
  if(p.dating&&eligible(s,id))return 'I missed you. Can we steal a moment together?';
  return {rival:'Ready for a rematch?',friend:'There you are, '+s.name+'! Saved you a seat.',ally:'Good. I needed someone I could count on.',family:'There’s my family! How have you been?',ex:'It’s been a while. Can we talk?',crush:'I was hoping I’d see you again.',stranger:p.met?'Good to see you again.':'I’m '+c.name+'. What should I call you?'}[p.relation]||'We have a moment to ourselves. What’s on your mind?';
}
// NPC feelings belong to that NPC. A confession never assigns a choice to the player.
import {relationshipChanged,discreet} from './bonds.js';
export function romanticReply(s,id,input){
  const a=input.toLowerCase().replaceAll('’',"'"),p=s.people[id],c=cast[id],sc=s.scene,arc=arcOf(s,id);
  const {feelings,reject,decline,accept,kind,endRelationship}=socialCues(a.replace(/\*[^*]*\*/g,' '));
  if(reject||p.confessed&&decline||p.dating&&endRelationship){
    const together=p.dating,changed=together||!p.rejected;
    p.rejected=true;p.dating=false;p.affection=0;p.confessed=false;
    if(changed)relationshipChanged(s,id,together?'part':'respect');
    if(together)note(s,'Your relationship with '+c.name+' ended.');
    return '“I understand. Thank you for telling me. I’ll respect that.”';
  }
  if(!eligible(s,id)){
    if(feelings)return '“I’m glad we can be friends. Let’s keep it that way.”';
    return;
  }
  // A direct proposal needs its own answer, including a follow-up to a
  // confession. Do not resolve it here from a prefix like "I love you too".
  if(!p.dating&&datingProposal(input,c.name))return;
  if(!p.dating&&p.confessed&&accept){
    p.dating=true;p.confessed=false;p.rejected=false;relationshipChanged(s,id,'together');note(s,'You and '+c.name+' decided to start dating.');
    return '“Then let’s do this properly.” A nervous smile gives way to a laugh. “Just us, tomorrow?”';
  }
  if(!s.usingModel&&!p.dating&&sc&&arc.name!=='Open-ended'&&p.arcHeard!==sc.title&&p.anger<15){
    p.arcHeard=sc.title;return '“'+arc.cue+'”';
  }
  if(/remember|childhood|when we were|hiding place|growing up/.test(a)&&arc.name.startsWith('Childhood')){
    if(!p.recalled){adjust(s,id,8,6);p.recalled=true;}
    const past=sc.arcAnswers?.[id]?.shared||c.history;
    return past?'“How could I forget? '+past+'”':'“We used to race all the way home before dark. I always slowed down at the last bend so we could walk the rest together.”';
  }
  if((/^.*(challenge|rematch|bet|wager|apologi|truce)/.test(a))&&/rival|enemies|frenemies/i.test(arc.name)){
    adjust(s,id,8,4,-5);return '“All right. A truce until sunset. I suppose you’ve earned that much.”';
  }
  if(/\b(?:what about us|feel about me|do you like me|what are we)\b/.test(a)){
    if(p.dating)return '“We’re together. If you’re asking whether I’d choose you again, yes.”';
    if(p.affection<15||p.trust<40)return '“I’m still figuring that out. Give me a little time?”';
  }

  const first=sc.arcAnswers?.[id]?.first;
  if(kind)adjust(s,id,2,first==='A slow discovery'?1:3);
  if(feelings&&p.anger<15){
    if(!p.dating&&/kiss|marry|come to bed|embrace/.test(a)&&p.affection<22)return '“Slow down. I want to know you better first.”';
    adjust(s,id,3,6);
  }
  if(!s.usingModel&&!p.dating&&!p.confessed&&p.loveDeclaredAt==null&&p.affection>=(first==='They deny their feelings'?38:24)&&p.trust>=46&&(feelings||kind&&first==='They fall first')){
    p.confessed=true;relationshipChanged(s,id,'askOut');note(s,c.name+' confessed feelings for you.');
    const prefix={Tsundere:'Fine, I’ll say it.',Kuudere:'I’ve thought about this carefully.',Dandere:'I… I wrote this down, but my hands are shaking.',Deredere:'I can’t keep this to myself any longer!',Yandere:'I think about you far too often.'}[c.dere]||'I need to tell you something.';
    return '“'+prefix+' I’ve fallen for you. Would you like to go on a date with me?”';
  }
  if(feelings){
    if(p.trust<30)return '“Earn my trust first. Words are easy.”';
    if(p.dating)return '“Come closer, then.” A hand reaches for yours. “I’ve been waiting to have some time together.”';
    p.flirts=(p.flirts||0)+1;
    const cue=vibeOf(s,id)[1];
    return p.flirts%2?'“'+cue+'”':p.affection<15?'“Do you say that to everyone, or just me?”':'“Keep saying things like that and I might start to believe you.”';
  }
}
export function groupReaction(s,speaker,text){
  const sc=s.scene;if(!sc||sc.romance==='off'||!['ensemble','harem','reverse','triangle','poly'].includes(sc.dynamic))return;
  if(/whisper|privately|quietly|aside/i.test(text))return;
  const others=present(s).filter(id=>id!==speaker&&eligible(s,id)&&!discreet(s,id)&&s.people[id].anger<15);
  if(!others.length||!eligible(s,speaker)||discreet(s,speaker))return;
  const other=others[(sc.reactions||0)%others.length];
  if(sc.dynamic==='ensemble'&&s.turn%3===0&&others.length>=2){
    const b=others.find(x=>x!==other);
    const line=cast[other].name+' quietly offers '+cast[b].name+' a seat. Their hands brush, and both look away smiling.';
    add(s,'narrator',line,{literal:true});for(const id of present(s))memory(s,id,line);sc.reactions=(sc.reactions||0)+1;return;
  }
  if(!socialCues(text).feelings||sc.lastReaction>=s.turn-1)return;
  sc.lastReaction=s.turn;sc.reactions=(sc.reactions||0)+1;
  const line=sc.dynamic==='poly'?'“I’m happy for you. Can we talk about what everyone wants before we make plans?”':sc.dynamic==='triangle'?'“Oh. I didn’t realize there was something between you two.”':'“Hold on. I was hoping to spend some time with you too.”';
  add(s,other,line);adjust(s,other,1,2);
  for(const id of present(s))memory(s,id,cast[other].name+': '+line);
}
