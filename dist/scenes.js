import {cast,ids,present,add,observe,memory,note,adjust,clamp,spots,advance,day,clock} from './world.js';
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
export function openingNarration(cfg,sc){
  if(phoneOpening(cfg,sc)&&sc.contactFirst){
    return [sc.premise?.trim(),sc.contactMode==='text'?'Your phone lights up with a new message.':'Your phone rings.'].filter(Boolean).join(' ');
  }
  return [sc.kind==='local'?localOpening(cfg,sc):openers[sc.kind][2],sc.premise?.trim(),sc.kind==='local'?'':toneLine[sc.tone]].filter(Boolean).join(' ');
}
export function sceneDefaults(cfg,follow=false){
  const guests=cfg.atlas?[]:['elara','marcus'].filter(k=>cfg.cast[k]),focus=Object.keys(cfg.cast).filter(id=>cfg.cast[id].relation!=='family');
  const kind=follow?'daily':cfg.atlas?'local':cfg.preset==='isekai'&&cfg.magic?'portal':core.every(k=>cfg.cast[k])?'letter':'daily';
  return {kind,title:'',time:follow?'same':cfg.atlas?'07:00':'19:42',place:cfg.atlas?'home':'tavern',guests,closed:!cfg.atlas,arcs:Object.fromEntries(Object.keys(cfg.cast).map(id=>[id,'Open-ended'])),focus,romance:cfg.romance,dynamic:'organic',tone:'cozy',premise:'',opening:'',follow};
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
export function buildScene(cfg,options,prev=null){
  const sc=structuredClone(options);
  const linked=!!(prev&&sc.follow);
  if(sc.kind==='letter'&&!core.every(k=>cfg.cast[k]))sc.kind=cfg.atlas?'local':'daily';
  const letter=sc.kind==='letter'&&!linked;
  sc.guests=sc.guests.filter(k=>cfg.cast[k]);sc.focus=sc.focus.filter(k=>cfg.cast[k]);
  const remote=phoneOpening(cfg,sc);
  if(remote)sc.guests=sc.guests.filter(id=>id!==sc.contactId);
  else {delete sc.contactMode;delete sc.contactId;delete sc.contactLine;delete sc.contactFirst;}
  const config={...cfg,story:letter,romance:sc.romance};
  activate(config);
  const s=linked?{...structuredClone({...prev,config:null}),config}:newStory(config);
  delete s.lastReply;delete s.pending;delete s.invite;delete s.trip;
  if(s.phone?.active){
    if(s.phone.active.mode==='call')endCall(s);
    delete s.phone.active;
  }
  if(!sc.title.trim()&&sc.contactFirst)sc.title=(sc.contactMode==='text'?'Text from ':'Call from ')+cfg.cast[sc.contactId].name;
  if(!sc.title.trim())sc.title=sc.kind==='local'&&cfg.atlas?cfg.atlas.lead.title:openers[sc.kind][0];
  if(letter){sc.time='19:42';sc.place='tavern';sc.guests=['elara','marcus'];sc.closed=false;}
  else if(sc.time!=='same'){
    const [h,m]=sc.time.split(':').map(Number),time=h*60+m;
    if(linked)advance(s,(time-s.time%1440+1440)%1440,false);
    else s.time=time;
  }
  sc.since=s.time;sc.until=s.time+(letter?0:90);
  s.scene=sc;s.place=sc.place;
  if(!linked)planDay(s,cast);
  for(const key of ids)delete s.people[key].visit;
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
    s.last=sc.guests[0]||null;
    for(const id of present(s))memory(s,id,opening.slice(0,480));
    if(!linked&&cfg.preset==='isekai'&&cfg.answers?.arrival)note(s,'A previous life — '+[cfg.answers.hometown,cfg.answers.earth,cfg.answers.arrival,cfg.answers.keepsake,cfg.answers.returning].filter(Boolean).join(' · '));
    if(remote)startByPhone(s);
    else if(s.last){
      const c=shieldBackground(s,s.last,cast[s.last]),arc=arcOf(s,s.last);
      const intro=mission?'We should start here. '+objective(s):eligible(s,s.last)&&arc.name!=='Open-ended'?arc.cue:c.sample||({
        portal:'Did you just fall out of thin air? Are you hurt?',festival:'If you could make one wish, what would it be?',rain:'There’s room here. Do you want to share?',rivalry:'Feeling lucky? Best of three?',mystery:'I saw who dropped that. Want me to tell you?',date:'I wasn’t sure you’d come. I’m glad you did.',reunion:'I almost couldn’t believe it was you.'
      }[sc.kind]||relationGreeting(s,s.last));
      const text='“'+intro+'”';
      add(s,s.last,text,{literal:true});s.people[s.last].met=true;
      for(const id of present(s))memory(s,id,c.name+': '+text);
      if(eligible(s,s.last)&&arc.name!=='Open-ended')s.people[s.last].arcHeard=sc.title;
    }
    note(s,'New scene — '+sc.title+' at '+spots[s.place].name+'.');
  }
  observe(s);return s;
}
export function relationGreeting(s,id){
  const p=s.people[id],c=cast[id];
  if(p.anger>=15)return 'Are we ready to talk about what happened?';
  if(p.dating&&eligible(s,id))return 'I missed you. Can we steal a moment together?';
  return {rival:'Ready for a rematch?',friend:'There you are, '+s.name+'! Saved you a seat.',ally:'Good. I needed someone I could count on.',family:'There’s my family! How have you been?',ex:'It’s been a while. Can we talk?',crush:'I was hoping I’d see you again.',stranger:p.met?'Good to see you again.':'I’m '+c.name+'. What should I call you?'}[p.relation]||'We have a moment to ourselves. What’s on your mind?';
}
// NPC feelings belong to that NPC. A confession never assigns a choice to the player.
export function romanticReply(s,id,input){
  const a=input.toLowerCase().replaceAll('’',"'"),p=s.people[id],c=cast[id],sc=s.scene,arc=arcOf(s,id);
  const feelings=/\b(love|date|like you|crush|crushes|feelings|romance|flirt|kiss|hug|hold hands|hand in mine|dance|heart|confess|wink|cute|attractive|pretty|beautiful|gorgeous|handsome|blush|compliment|ask you out|marry|like me)\b/.test(a);
  const platonic=/\b(just friends|stay friends|only friends|stop flirting|not interested|don'?t like you|leave me alone|no thanks|i don'?t feel the same|keep it platonic)\b/.test(a);
  if(platonic||p.confessed&&/^(no\b|sorry\b)/.test(a)){
    p.rejected=true;p.dating=false;p.affection=0;p.confessed=false;
    return '“I understand. Thank you for telling me. I’ll respect that.”';
  }
  if(!eligible(s,id)){
    if(feelings)return '“I’m glad we can be friends. Let’s keep it that way.”';
    return;
  }
  if(!p.dating&&p.confessed&&/^(yes\b|i (?:do|feel the same|love you too|like you too|accept)|me too|let'?s date|kiss)/.test(a)){
    p.dating=true;p.confessed=false;p.rejected=false;note(s,'You and '+c.name+' decided to start dating.');
    return '“Then let’s do this properly.” A nervous smile gives way to a laugh. “Just us, tomorrow?”';
  }
  if(!p.dating&&sc&&arc.name!=='Open-ended'&&p.arcHeard!==sc.title&&p.anger<15){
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
  if(/be honest|what about us|feel about me|like me|what are we/.test(a)){
    if(p.dating)return '“We’re together. If you’re asking whether I’d choose you again, yes.”';
    if(p.affection<15||p.trust<40)return '“I’m still figuring that out. Give me a little time?”';
  }
  const kind=/\b(thank|smile|joke|sit with|listen|help|comfort|care|grin|laugh|share|offer|cheer|kind|friend|remember|encourage|protect|promise|support|welcome)\b/.test(a);
  const first=sc.arcAnswers?.[id]?.first;
  if(kind)adjust(s,id,2,first==='A slow discovery'?1:3);
  if(feelings&&p.anger<15){
    if(!p.dating&&/kiss|marry|come to bed|embrace/.test(a)&&p.affection<22)return '“Slow down. I want to know you better first.”';
    adjust(s,id,3,6);
  }
  if(!p.dating&&!p.confessed&&p.affection>=(first==='They deny their feelings'?38:24)&&p.trust>=46&&(kind||feelings||/confess/.test(a))){
    p.confessed=true;note(s,c.name+' confessed feelings for you.');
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
  const others=present(s).filter(id=>id!==speaker&&eligible(s,id)&&s.people[id].anger<15);
  if(!others.length||!eligible(s,speaker))return;
  const other=others[(sc.reactions||0)%others.length];
  if(sc.dynamic==='ensemble'&&s.turn%3===0&&others.length>=2){
    const b=others.find(x=>x!==other);
    const line=cast[other].name+' quietly offers '+cast[b].name+' a seat. Their hands brush, and both look away smiling.';
    add(s,'narrator',line,{literal:true});for(const id of present(s))memory(s,id,line);sc.reactions=(sc.reactions||0)+1;return;
  }
  if(!/date|flirt|love|kiss|beautiful|dance|cute|handsome|flower|heart|wink|like you/i.test(text)||sc.lastReaction>=s.turn-1)return;
  sc.lastReaction=s.turn;sc.reactions=(sc.reactions||0)+1;
  const line=sc.dynamic==='poly'?'“I’m happy for you. Can we talk about what everyone wants before we make plans?”':sc.dynamic==='triangle'?'“Oh. I didn’t realize there was something between you two.”':'“Hold on. I was hoping to spend some time with you too.”';
  add(s,other,line);adjust(s,other,1,2);
  for(const id of present(s))memory(s,id,cast[other].name+': '+line);
}
