// The envelope and the room have different audiences. Only a fixed set of
// visible gestures can cross that boundary. Never copy a model's raw stage
// directions or the contents of a message into a bystander's memories.
import {present,memory} from './world.js';
import {areaKey} from './rooms.js';
import {seedOf} from './names.js';
export const gestures={
 laugh:'looks over at you and laughs.',
 grin:'tries to keep a straight face, then grins at you.',
 smile:'looks up from the phone with a small smile.',
 glance:'glances your way over the top of the phone.',
 brow:'catches your eye and raises an eyebrow.',
 blush:'looks away, cheeks turning pink.',
 nod:'gives you a small nod.',
 wave:'waves at you with a free hand.',
 frown:'glances over, eyebrows drawn together.',
 concern:'looks up at you with concern.',
 still:'goes still for a moment, phone in hand.'
};
export const gestureLine=(name,key)=>Object.hasOwn(gestures,key)?name+' '+gestures[key]:'';
export function togetherOnPhone(s,id,channel,action=''){
 if(!channel||s.trip)return;
 const here=present(s);
 if(!here.includes(id))return;
 return {channel,place:s.place,room:areaKey(s),turn:s.turn,others:here.filter(k=>k!==id),
   ...(action?{action:action.slice(0,320)}:{})};
}
export function nearbyContext(r){
 const n=r.beside;
 if(!n)return;
 return {sameRoom:true,othersPresent:!!n.others.length,visibleAction:n.action,
    canAnswerAloud:!n.others.length&&n.channel==='text'&&!r.initiative&&!r.fixed};
}
export function stillNearby(s,r){
 const n=r.beside;
 return !!n&&!s.trip&&n.place===s.place&&n.room===areaKey(s)&&present(s).includes(r.id);
}
const cues=[
 ['laugh',/\b(?:laughs?|laughing|giggles?|chuckles?|snickers?|snorts?)\b/i],
 ['grin',/\b(?:grins?|grinning|smirks?)\b/i],
 ['blush',/\b(?:blush(?:es|ing)?|pink|flushes)\b/i],
 ['smile',/\b(?:smiles?|smiling|softens?)\b/i],
 ['brow',/\b(?:brow|eyebrows?)\b/i],
 ['nod',/\bnods?\b/i],['wave',/\bwaves?\b/i],
 ['concern',/\b(?:concern|concerned|worry|worried)\b/i],
 ['frown',/\bfrowns?\b/i],['still',/\b(?:freezes?|stills?|stunned)\b/i],
 ['glance',/\b(?:glances?|looks? (?:over|up|at)|eye contact)\b/i]
];
function knownGesture(raw){
 if(/\b(?:you|they|the player|he|she) (?:both )?(?:and|make|force|watch) |(?:you|the player) (?:nod|laugh|look|smile|wave|blush|react)|\b(?:imagines?|thinks?|would|doesn't|does not|not|never)\b/i.test(raw))return;
 return cues.find(([,signal])=>signal.test(raw))?.[0];
}
const amusing=/[😂🤣😆]|(?:^|\s)(?:lol|lmao|aha(?:ha)+|ha(?:ha)+|rofl)(?:\s|[.!?]|$)|\b(?:knock[ -]knock|that (?:joke|pun)|dad joke|made me laugh|that.s hilarious|you.re ridiculous|try not to laugh)\b/i;
const serious=/\b(?:hurt|upset|sorry|afraid|scared|worried|sick|crying|passed away|died|funeral|emergency|hospital|broke up|break up|cheated|danger|help me|don.t laugh|stop laughing|not funny|leave me alone)\b/i;
function automatic(s,r,reply,builtin){
 const p=s.people[r.id],card=s.config.cast[r.id],n=r.beside;
 const line=r.input??(r.prompt&&JSON.parse(r.prompt[1].content).event)??'';
 const previous=s.log.slice(-14).reverse().find(row=>row!==r.row&&row!==s.log[r.index]&&row.who===r.id&&row.glance);
 const close=previous&&s.time-previous.time<12;
 const playful=card.style==='Playful'||['Genki','Deredere'].includes(card.dere);
 const quiet=['Kuudere','Dandere','Shundere'].includes(card.dere)||card.style==='Formal';
 const tense=p.anger>=12||p.spaceRequested||p.breach;
 if(close)return;
 if(tense||serious.test(line+' '+reply)){
    if(builtin&&!tense&&p.trust>=40)return 'concern';
    return;
 }
 if(amusing.test(reply)||builtin&&amusing.test(line))return quiet?'smile':card.style==='Wry'?'grin':'laugh';
 if(!builtin)return;
 if(/\b(?:wave|waves|waving)\b/i.test(n.action||''))return 'wave';
 if(/\b(?:look (?:at me|up|over)|i.m right (?:here|beside you)|turn around|next to you|can you see me)\b/i.test(line))return 'glance';
 if(/\b(?:i love you|you.re (?:cute|beautiful|adorable)|miss you)\b/i.test(line)&&p.dating&&p.trust>=45)
    return quiet||card.dere==='Tsundere'?'blush':'smile';
 const roll=seedOf(r.id+'|'+n.turn+'|'+n.place)%10;
 if(roll<(playful?4:quiet?1:2))return 'glance';
}
// Models may select a gesture in the SAME completion as the private
// message. A closing quote and asterisks are never part of the SMS.
export function splitPhoneReply(s,r,raw,builtin=false){
 if(!r.beside)return {body:raw};
 const n=r.beside,at=s.people[r.id];
 let body=raw.trim(),act;
 if(/^["“](?:\[[a-z]+\]|\*|(?:out loud|aloud)\s*:)[\s\S]*[”"]$/i.test(body))body=body.slice(1,-1).trim();
 body=body.replace(/^\s*\[([a-z]+)\]\s*/i,(tag,key)=>{
    key=key.toLowerCase();if(!Object.hasOwn(gestures,key))return tag;
    act=key;return '';
 });
 body=body.replace(/\*([^*\n]{1,440})\*/g,(_,line)=>{act??=knownGesture(line);return ' ';}).trim();
 const aloud=/^["“]?(?:out loud|aloud)\s*:\s*/i.test(body);
 if(!stillNearby(s,r)){
    if(aloud||!body)throw Error('You’re no longer in the same room. Try a phone reply.');
    return {body};
 }
 if(aloud){
    if(n.channel!=='text'||n.others.length||present(s).length>1||r.fixed||r.initiative)
       throw Error('The reply would read a private message out loud. Try another take.');
    body=body.replace(/^["“]?(?:out loud|aloud)\s*:\s*/i,'').trim();
 }
 if(!act)act=automatic(s,r,body,builtin);
 const input=r.input??(r.prompt&&JSON.parse(r.prompt[1].content).event)??'';
 if((at.anger>=12||at.breach||at.spaceRequested||serious.test(input))&&['laugh','smile','grin','blush'].includes(act))act=undefined;
 const only=!!act&&!body&&!r.fixed&&!r.initiative&&!r.playerPlan;
 return {body,act,only,aloud:aloud&&!!body};
}
export function applyPhoneReaction(s,r,row,delivery){
 const n=r.beside;
 if(!n)return;
 const {act,only,aloud}=delivery;
 const inRoom=only||aloud;
 const line=gestureLine(s.config.cast[r.id].name,act);
 const mark='phone.'+n.turn+'.'+r.id+'.'+n.channel;
 // Regenerating the reply replaces the witnessed moment, including a
 // pinned version. It doesn't deliver the message again or add a turn.
 const here=stillNearby(s,r)?present(s):[];
 for(const id of [r.id,...n.others]){
   const p=s.people[id];if(!p)continue;
   const visible=line&&here.includes(id)&&!(inRoom&&id===r.id);
   let found=false;
   for(const key of ['memories','important','pins','older']){
     const list=p[key];if(!list)continue;
     for(let i=list.length-1;i>=0;i--){
       const m=list[i];if(m.moment!==mark)continue;
       if(!visible)list.splice(i,1);
       else {m.text=line;found=true;}
     }
   }
   if(p.carriedPins)p.carriedPins=p.pins.length>5?p.pins.length:undefined;
   if(visible&&!found){
      const m=memory(s,id,line,'witnessed',n.place);
      m.time=row.time;m.moment=mark;m.literal=true;
   }
 }
 delete row.glance;
 if(inRoom){
    if(row.phoneKey)s.phone.book=s.phone.book.filter(e=>e.key!==row.phoneKey||e.id!==r.id||e.who!==r.id);
    delete row.phoneKey;delete row.peer;delete row.channel;delete row.visitPlace;
    const beats=[];
    if(line)beats.push({kind:'action',text:line});
    if(!only)beats.push({kind:'speech',text:delivery.body.replace(/^[“"]|[”"]$/g,'').trim().slice(0,1200)});
    row.beats=beats;
    row.text=beats.map(b=>b.kind==='speech'?'“'+b.text+'”':b.text).join(' ');
 }else{
    row.channel=n.channel;row.peer=r.id;
    delete row.beats;
    if(line)row.glance=act;
 }
}
