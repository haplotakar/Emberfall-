// Model output is one atomic character turn. The visible speech and action
// segments are rendered in order. No segment executes a game command.
import {cast} from './world.js';
const tidy=text=>text.replace(/\s+/g,' ').trim();
const lower=text=>tidy(text).toLowerCase();
const stripQuotes=text=>/^[“"][\s\S]*[”"]$/.test(text)?text.slice(1,-1).trim():text;
const concealed=/\b(?:wonders? (?:if|what|why|how|whether)|thinks? (?:that|to|about|of|back)|thinking (?:about|to|of)|internal(?:ly)?|inner (?:thoughts?|voice|monologue)|in (?:her|his|their) (?:head|mind|heart)|secretly|realizes?|mentally|decides? to|can(?:not|’t|'t) help (?:but )?(?:feel|think)|feels? (?:a |the |like |an |so )|thoughts? (?:drift|race|turn)|remembers? (?:how|when|that)|imagines? (?:a |the |that)|unbeknownst)\b/i;
const controlsPlayer=/\byou(?:r (?:mind|heart|hands?|eyes|gaze|voice|thoughts?|stomach|face|breath))?\s+(?:are |begin to |start to |can'?t help but |are suddenly )?(?:decide|believe|realize|answer|grab|turn|look|step|blush|sigh|smile|fight|walk|reach|kiss|hug|think|remember|wonder|say|nod|speak|reply|follow|agree|leave|shrug|stand|pay|feel|move|watch|want|race|widen|accept|sit|jump|whisper|close|pound|beat|skip|flush|catch|drop|tighten|tremble|take|gasp|stare|lean|flinch|pull|give|get|laugh|smirk|freeze|confess|try|buy)s?\b/i;
const stateChange=/\b(?:rolls? (?:a |the )?d\d+|(?:adds?|added|takes?|removed?) (?:to |from )?(?:your |the )?inventory|you (?:gain|lose|earn|receive|spend)|(?:hp|mp|mana|health) [+\-−]?\s*\d+|level(?:s|ed)? up|teleports?|arrives? at|travel(?:s|ed)? to|takes? you to|leaves? (?:the|for)|walks? (?:off|away|out of)|head(?:s|ed) (?:over )?to the|kill(?:ed|s)? you|the next (?:day|morning|evening)|hours? (?:later|pass)|time (?:passes|skips)|quest (?:completed|failed)|cast(?:s|ing)? a spell)\b/i;
const stage=/^(?:she|he|they|her|his|their|[a-z]+ly,? (?:she|he|they)|a (?:smile|grin|laugh|sigh|chuckle|blush|brief|small|soft|faint|pause|moment)|for (?:a|one) (?:moment|second)|with (?:a|an) (?:smile|nod|sigh|shrug|glance|laugh))\b/i;
const physical=/^(?:nods|shrugs|sighs|smiles|smirks|blinks|shakes (?:her|his|their) head|raises (?:a|an|her|his|their)|glances|looks (?:up|away|down|at)|chuckles|laughs|pauses|waves|hesitates|blushes|reaches (?:out|for)|leans (?:in|back|forward)|folds (?:his|her|their) arms|steps (?:back|closer|aside))\b/i;
// Some roleplay models write first-person stage directions in plain prose.
// Preserve "I'll check" and "I think…" as speech. A narrated action or
// unspoken aside must never be delivered as the other side of a call.
const firstAction=/^(?:i (?:check (?:my|the) (?:watch|phone|clock)|look (?:at (?:my|the) (?:watch|phone|clock)|down at|around (?:the|for)|up from)|glance (?:down|up|over|at|back)|pause\b|nod\b|stare (?:at|out|down)|sigh\b|smile\b|smirk\b|chuckle\b|grin\b|blush\b|blink\b|shrug\b|frown\b|raise (?:an?|my) eyebrow|roll my eyes|shake my head|clear my throat|turn (?:around|away|toward)|bite my lip|cross my arms|lean (?:closer|forward|back)|take a (?:deep |slow )?breath|pick up (?:my|the) phone|bring (?:my|the) phone|answer (?:my|the) phone|think to myself|wonder to myself|mutter under my breath)|my (?:eyes|gaze|thoughts|voice|lips|fingers|cheeks|heart) (?:drift|linger|flicker|turn|soften|catch|flush|tremble|curl|race|drop|narrow|widen)s?)\b/i;
const sceneLabel=/^(?:action|narrator|narration|motion|gesture|description)$/;
const unknownRole=/^(?:[\p{Lu}][\p{L}'’\-]+)(?: [\p{Lu}][\p{L}'’\-]+){0,3}$/u;
function namesFor(s,id){
 const c=s.config?.cast||cast,mine=c[id]?.name||'';
 const aliases=name=>[lower(name),lower(name.split(/\s+/)[0])];
 const names=Object.entries(c).filter(([key])=>key!==id).map(([,card])=>card.name).concat([s.name||'Traveler']);
 const others=new Set(names.flatMap(aliases)),own=new Set([...aliases(mine),'assistant','character','dialogue','speech']);
 const leads=(text,names)=>names.some(name=>name&&lower(text).startsWith(name)&&/^($|[ ,.:?!’'])/u.test(text.slice(name.length)));
 const outsiders=[...others].filter(label=>label&&!own.has(label)&&label.length>1);
 return {own,others,mine,describesSelf:line=>leads(line,aliases(mine)),another:line=>leads(line,outsiders)};
}
function visible(text,who){
 if(!text||/^[([]|^<\/?|^(?:system|thoughts?|analysis|reasoning|inner voice|private|player|user|you|game master)\s*:/i.test(text))return false;
 if(controlsPlayer.test(text)||concealed.test(text)||stateChange.test(text)||who.another(text))return false;
 return !/^(?:you|the player|the user|someone|another|meanwhile|suddenly,? a (?:man|woman|stranger)|a stranger)\b/i.test(text);
}
function outputLines(raw,who,channel){
 if(typeof raw!=='string')throw Error('No reply was returned.');
 let cleaned=raw.slice(0,10000).replace(/<(think|analysis|reasoning|thoughts?)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,'').trim();
 if(/^(?:\x60{3}(?:json)?\s*)?[{[]/.test(cleaned)){
   try{
     const result=JSON.parse(cleaned.replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/g,''));
     const parts=result.beats||result.segments||result;
     let ended=false;
     if(Array.isArray(parts))cleaned=parts.slice(0,12).map(item=>{
       if(ended)return '';
       if(item?.speaker&&who.others.has(lower(item.speaker))){ended=true;return '';}
       if(!item||typeof item.text!=='string'||item.speaker&&!who.own.has(lower(item.speaker))&&!sceneLabel.test(lower(item.speaker)))return '';
       const kind=item.kind||item.type||item.role;
       if(['speech','say','dialogue'].includes(kind))return '“'+stripQuotes(tidy(item.text))+'”';
       if(['action','gesture','motion','narration','narrator'].includes(kind))return '*'+tidy(item.text.replaceAll('*',''))+'*';
       return '';
     }).join('\n');
     else cleaned='';
   }catch{if(/^\s*\{/.test(cleaned))cleaned='';}
 }
 // Some models continue the entire transcript on one line. Only split
 // at a completed beat and a known speaker tag, never at a time like 3:18.
 cleaned=cleaned.replace(/([.!?…*”"])\s+(?=\*{0,2}([\p{L}][\p{L}'’.-]*(?: [\p{L}][\p{L}'’.-]*){0,3})\*{0,2}\s*:)/gu,
   (gap,end,name)=>who.others.has(lower(name))||who.own.has(lower(name))?end+'\n':gap);
 const lines=[];
 for(const original of cleaned.replace(/\s+(?=(?:\*{0,2})(?:Narrator|Player|You|Game Master|User|System|Action|Assistant)\*{0,2}\s*:)/g,'\n').split(/\r?\n/)){
   let line=original.trim();
   if(!line||/^(\x60{3}|---)/.test(line))continue;
   const label=line.match(/^\*{0,2}([^:\n*]{1,68}?)\*{0,2}\s*:(?:\*{2})?\s*(.*)$/);
   let direction=false;
   if(label){
     const key=lower(label[1]);
     if(who.own.has(key))line=label[2];
     else if(sceneLabel.test(key)){
       const motion=label[2].replace(/^\*+|\*+$/g,'').trim();
       if(!who.describesSelf(motion)&&!stage.test(motion)&&!physical.test(motion))continue;
       line=motion;direction=true;
     }else if(who.others.has(key)||/^(?:system|player|you|user|game master|thoughts?|analysis|reasoning|gm|ooc|npc|inner voice|internal monologue)$/.test(key)||unknownRole.test(label[1])&&!/^(?:SMS|Text|Message|Call)$/i.test(label[1])){
       if(lines.length)break;
       continue;
     }
   }
   line=tidy(line.replace(/\((?:[^()]|\([^()]*\))*\)/g,(part,pos)=>{
     if(channel!=='text'||!pos||concealed.test(part)||stage.test(part.slice(1))||physical.test(part.slice(1))||/\b(?:think|thought|smile|grin|nervous|blush|worry|wonder|want|ooc|whisper)\w*/i.test(part))return ' ';
     return part;
   }).replace(/\*{2}([^*]+)\*{2}/g,'*$1*'));
   if(line)lines.push({line,direction});
 }
 return lines;
}
export function perform(raw,s,id,remote=false){
 const who=namesFor(s,id);
 const parts=[];
 let newline=false,view='',foreign=false,ended=false;
 const put=(kind,text)=>{
   if(ended)return;
   text=tidy(text);if(!text||!/[^\s*–—,.;:"“”]/.test(text)&&!/[.…?!]/.test(text))return;
   if(kind==='action'){
     text=text.replace(/^[*_]+|[*_]+$/g,'').trim();
     if(!remote&&s.incident){
        // A model may tuck a private wish onto a perfectly visible action.
        // Keep the gesture without giving that thought to every witness.
        text=text.replace(/,\s*(?:secretly |silently )?(?:hoping|wondering|thinking|wishing|mentally|remembering)\b[^.!?]*(?:[.?!]|$)/gi,'.');
        if(/^(?:she|he|they) (?:says?|asks?|demands?|replies)\.?$/i.test(text))return;
     }
     // An action attributed to the player followed by a quote is a
     // second role, even without a "Player:" label. Keep the valid prefix.
     if(who.another(text)||/^(?:you|the player|the user)\b/i.test(text)){
        foreign=true;
        return;
     }
     const perspective=/^(?:I\b|my\b|I[’']m\b)/i.test(text)?'first':
       who.describesSelf(text)||/^(?:she|he|they|her|his|their)\b/i.test(text)?'third':'';
     // A switch from *she offers it* to *I take it* often introduces the
     // player's next turn. A consistently first-person narrator is fine.
     if(!remote&&perspective&&view&&view!==perspective){ended=true;return;}
     if(!visible(text,who)||remote||/^i (?:think|wonder) to myself/i.test(text))return;
     if(perspective)view=perspective;
     foreign=false;
     if(physical.test(text)&&!who.describesSelf(text))text=who.mine+' '+text[0].toLowerCase()+text.slice(1);
   }else{
     if(foreign){ended=true;return;}
     text=stripQuotes(text).replace(/^(?:text(?: message)?|sms|phone call|on the phone)\s*:\s*/i,'').trim();
     if(!text||/^(?:system|user|player|you|narrator|assistant|thoughts?)\s*:/i.test(text))return;
   }
   if(parts.length>=12||parts.at(-1)?.text===text)return;
   parts.push({kind,text:text.slice(0,1250),...(newline&&parts.length?{newline:true}:{})});
   newline=false;
 };
 for(const {line,direction} of outputLines(raw,who,remote)){
   if(ended)break;
   newline=remote==='text';
   // A quoted word in a sentence is still part of the message. Preserve
   // both ends of “I kept the "broken" one.” without treating them as acting.
   const before=line.match(/^([^*“"]+\S)\s*[“"][^”"]+[”"]/u)?.[1];
   if(before&&!direction&&!who.describesSelf(before)&&!stage.test(before)&&!physical.test(before)&&!firstAction.test(before)&&
      !/[.!?…]\s*$/u.test(before)&&
      !/\b(?:says?|murmurs?|repl(?:y|ies)|whispers?|pauses?|adds?|continues?|chuckles?|laughs?|sighs?|answers?|exclaims?|asks?|mutters?)\b[ ,:\u2026]*$/i.test(before)&&!line.includes('*')){
      put('speech',line);continue;
   }
   // Unmarked speech is accepted. In prose, quoted spans are dialogue,
   // starred spans are movement and attributed descriptions are visible.
   const token=/“([^”]+)”|"([^"]+)"|\*([^*]+)\*|(?:^|\s)_([^_\n]+)_(?=\s|$)/gu;
   let offset=0;
   const quoted=/[“"][^”"\n]+[”"]/.test(line);
   const ordinary=text=>{
      text=tidy(text);if(!text)return;
      // A generation can reach its output limit mid-action. Never turn
      // the leading asterisk or a cut-off quotation into spoken dialogue.
      if(!remote&&/^[*“"]/.test(text))return;
      if(!remote&&who.another(text)&&quoted&&!/[,:]$/.test(text)){foreign=true;return;}
      const acted=physical.test(text)||firstAction.test(text)||(stage.test(text)||who.describesSelf(text))&&/\b(?:nods|eyes|steps|smiles|raises|whispers|says|gives|looks|glances|laughs|fingers|gaze|shifts|folds|leans|turns|mouth|reaches|takes|hand|voice|face|grins|holds|smile|arms|lips|blinks|tilts|frowns|cheeks|head|sighs)\b/i.test(text);
      if(direction||!remote&&(quoted||who.describesSelf(text)||acted))put('action',text);
      else if(remote&&(quoted||acted||/^(?:i (?:silently|quietly|privately) (?:think|wonder)|in my (?:head|mind)|to myself)\b/i.test(text)))return;
      else if(!who.another(text)||remote||!/^[\p{Lu}][^,]*\s(?:says|smiles|nods|turns|asks|yells|replies|steps)\b/u.test(text))put('speech',text);
   };
   for(const segment of line.matchAll(token)){
      ordinary(line.slice(offset,segment.index));
      if(segment[3]||segment[4])put('action',segment[3]||segment[4]);
      else if(!direction)put('speech',segment[1]||segment[2]);
      offset=segment.index+segment[0].length;
   }
   ordinary(line.slice(offset));
 }
 if(!parts.length&&(foreign||ended))throw Error('The model wrote another person’s turn. Retry to hear from '+who.mine+' only.');
 if(!parts.length)throw Error(remote?'No spoken words or message returned.':'The model did not give a character reply.');
 const beats=[];
 let remaining=1600;
 for(const part of parts){
   const length=part.text.length+3;
   if(remaining<length)break;
   remaining-=length;beats.push(part);
 }
 const text=beats.map((p,i)=>(!i?'':p.newline?'\n':' ')+(p.kind==='speech'&&!remote?'“'+p.text+'”':p.text)).join('');
 return {text,beats};
}
export const audible=row=>row.beats?row.beats.filter(b=>b.kind==='speech').map(b=>b.text).join(' '):row.text;
