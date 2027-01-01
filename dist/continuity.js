// Read only this speaker's filtered prompt. A private text, an unspoken
// thought and an actor's own beliefs are different kinds of evidence.
const fold=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const facts=[
 ['time',/\b(?:what time|how late|what day|when (?:do|did|is|are|will|can|does|should|was|were)|how (?:long|soon|many minutes))\b/i],
 ['location',/\b(?:where (?:are|is|did|do|should|can|exactly)|which (?:gate|entrance|place|room|side))\b/i],
 ['person',/\b(?:who|whose|with whom)\b/i],
 ['reason',/\b(?:why|how come)\b/i],
 ['amount',/\bhow (?:much|many)\b/i]
];
const shortFollow=/^(?:and |but |so )?(?:when|who|where|why|what time|how|how long|which one|then what|what about you|what do you mean|again|what happened next)$/;
export function focusOf(r){
 if(r.initiative||r.shown||r.fixed)return;
 const raw=String(r.input||''),line=r.channel==='text'?raw:raw.replace(/\*[^*]*\*/g,' ');
 const field=facts.find(([,pattern])=>pattern.test(line))?.[0];
 const prior=r.conversation?.filter(x=>!x.earlier&&x.role==='assistant').at(-1);
 const follows=prior&&shortFollow.test(fold(line));
 if(!field&&!follows&&!/[?？]/u.test(line))return;
 return {answerFirst:field||'the question',...(follows?{refersTo:prior.content.slice(-210)}:{})};
}
const stage=t=>t.replace(/“[^”]*”|"[^"]*"/gu,' ').replace(/\*/g,'').trim();
const manner=/\b(?:smil\w*|blush\w*|sigh\w*|chuckl\w*|laugh\w*|glanc\w*|grin\w*|nodd?\w*|brow\w*|shrug\w*|lip\w*|gaze|tilt\w*|smirk\w*|blink\w*|tuck\w*|hair|sleeve|ears?|flush\w*|eyes?|cheeks?|head)\b/i;
function gestureKey(s,name){
 let line=fold(s);
 const key=fold(name).split(' ')[0];
 if(key&&line.startsWith(key+' '))line=line.slice(key.length+1);
 return line.replace(/\b(?:she|he|her|his|hers|the|a|an|gently|softly|again|slightly|slowly|quickly|quietly|nervously|briefly)\b/g,' ').replace(/\s+/g,' ').trim();
}
export function recentGestures(conversation){
 return (conversation||[]).filter(x=>x.role==='assistant'&&!x.earlier&&['room','whisper'].includes(x.channel))
    .slice(-3).flatMap(x=>stage(x.content).split(/[.!?\n]+/)).filter(x=>manner.test(x)).map(x=>x.trim().slice(0,115)).slice(-3);
}
export function actorFocus(r){
 const ask=focusOf(r);
 const avoid=r.channel?[]:recentGestures(r.conversation);
 if(ask||avoid.length)return {...ask,...(avoid.length?{recentGestures:avoid}:{})};
}
// Omit a redundant mannerism alongside a real answer. Never remove a
// meaningful action or reinterpret a silent move as spoken dialogue.
export function varyGestures(performance,body){
 const {beats}=performance;
 if(!beats?.some(b=>b.kind==='action')||body.kind==='text'||body.kind==='call')return performance;
 const name=body.characterCard?.name;
 const previous=recentGestures(body.conversation).map(t=>gestureKey(t,name));
 const filtered=beats.filter(b=>{
    if(b.kind!=='action'||!manner.test(b.text)||/\b(?:takes?|grabs?|puts?|gives?|places?|hands?|releases?|sits?|stands?|opens?|closes?|walks?|returns?|leaves?|lifts?)\b/i.test(b.text))return true;
    const key=gestureKey(b.text,name);
    return !key||!previous.includes(key);
 });
 if(filtered.length===beats.length)return performance;
 if(!filtered.length)throw Error('That gesture just happened. Try another take.');
 return {trimmed:true,beats:filtered,text:filtered.map((b,i)=>(i?b.newline?'\n':' ':'')+(b.kind==='speech'?'“'+b.text+'”':b.text)).join('')};
}
const refusal=/\b(?:not sure|rather not|dont know|no idea|cant (?:say|tell|remember)|unsure|not (?:telling|yet|ready)|none of|no clue|leave it|forget it|talk later|stop asking|not your business|prefer not|depends|maybe|private|secret)\b/;
const timeWords=/\b(?:[0-9]{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|quarter|soon|later|today|tomorrow|yesterday|tonight|next|last|before|after|noon|midnight|dawn|dusk|morning|afternoon|evening|now|minutes?|hours?|days?|weeks?|months?|years?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/;
export function inspectAnswer(body,beats){
 const say=beats.filter(b=>b.kind==='speech').map(b=>b.text).join(' ');
 const line=fold(say),want=body.focus?.answerFirst;
 if(!line||body.outcome||body.initiative||refusal.test(line))return;
 if(want==='time'&&!timeWords.test(line))return 'time';
 if(want==='amount'&&!/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|nothing|none|free|lots?|couple|few|several|enough)\b/.test(line))return 'amount';
 if(want&&/^(?:why (?:are you|would you|do you)|how about you|what about you|what do you think|what makes you|you tell me)\b/.test(line)&&!/[.!]/.test(say))return 'question';
}
export const reviewMessages={time:'This answer may omit the time.',amount:'This answer may omit the amount.',question:'The character may have answered with another question.'};
export function checkFacts(body,beats){
 if(body.outcome||!beats)return;
 const line=fold(beats.filter(b=>b.kind==='speech').map(b=>b.text).join(' '));
 if(!line)return;
 if(!body.othersListening&&/^You are the player’s (?:girl|boy)friend\./i.test(body.relationship)&&
    /^(?:no |but )?(?:we (?:arent|are not) (?:even )?dating|were (?:only|just) friends|im not your (?:girl|boy)friend)$/.test(line))
   throw Error('That reply denies a confirmed relationship. Check the character card or retry.');
 if(!['text','call'].includes(body.kind)||!body.place||body.place==='Elsewhere'||body.travel)return;
 const here=fold(body.place);
 for(const name of Object.values(body.neighborhood||{})){
    const p=fold(name);
    if(p.length<4||p===here||here.includes(p)||p.includes(here))continue;
    if(['im at ','i am at ','im still at ','im in ','im at the ','im over at '].some(prefix=>line===prefix+p||line===prefix+p+' right now'))
      throw Error('The reply names a different current location. Try another take.');
 }
}
