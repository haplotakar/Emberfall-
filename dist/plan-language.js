import {placeKind} from './map.js';
import {areaKey,mentionedRoom,campusAt} from './rooms.js';
import {homeReference} from './residences.js';
import {fold} from './regions.js';
import {placeAliases} from './geography.js';
import {townAt,currentTown} from './locality.js';
import {destination} from './discovery.js';

const words='zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const hours='(?:[01]?\\d|2[0-3]|'+words.slice(1).join('|')+')';
const timed=new RegExp('\\b(?:(at|by|around|about|for|until|to|make it|do|how about|say|from)\\s+)?('+hours+')(?::([0-5]\\d))?(?:\\s*(a\\.?m\\.?|p\\.?m\\.?|o[’\\x27]?clock))?(?!\\w|:\\d)','gi');
const clean=v=>String(v||'').normalize('NFKC').replaceAll('’',"'").replace(/[“”"*]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const relative=/\bin\s+(?:(half an? hour)|(\d{1,3}|an?|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|sixty)\s*(hours?|hrs?|h|min(?:ute)?s?|m))\b/;
const spokenClock=new RegExp('\\b(?:(half|(?:a )?quarter) (past|after|to|till|before) ('+hours+')|('+hours+') (fifteen|thirty|forty[ -]five))\\b','g');
function clockWords(value){
 return clean(value).replace(spokenClock,(whole,part,direction,num,h,m)=>{
   const raw=num||h;
   let hour=isNaN(+raw)?words.indexOf(raw):+raw;
   let minute=part==='half'||m==='thirty'?30:m?.startsWith('forty')?45:15;
   if(['to','till','before'].includes(direction)){
     hour=hour===1?12:hour===0?23:hour-1;
     minute=60-minute;
   }
   return hour+':'+minute;
 });
}
export function planTime(value,now,ongoing=false,days=0){
 const text=clockWords(value);
 const later=text.match(relative);
 if(later){
   const n=Number(later[2])||({a:1,an:1,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60})[later[2]]||words.indexOf(later[2]);
   const length=later[1]?30:n*(later[3].startsWith('h')?60:1);
   if(length>0&&length<=1440)return now+length;
 }
 const offset=/day after tomorrow/.test(text)?2:/\btomorrow\b|next morning/.test(text)?1:/\b(?:today|tonight|this afternoon|this evening|this morning)\b/.test(text)?0:days;
 let start=now-now%1440+1440*offset;
 if(/\b(?:noon|midday)\b/.test(text))return start+720;
 if(/\bmidnight\b/.test(text))return start+(offset?0:1440);
 let answer;
 for(const item of text.matchAll(timed)){
    const [all,prep,num,minutes,clock]=item;
    const tail=text.slice(item.index+all.length);
    if(/^\s*(?:years?|days?|weeks?|months?|minutes?|mins?|hours?|hrs?|people|tickets?|things?|more|times?|blocks?)\b/.test(tail))continue;
    // “Gate 3” is an area number. “The gate at 3” supplies a time.
    if(!prep&&/(?:room|classroom|lab|floor|number|day|bus|table|platform|gate|track|class|ticket|seat|group)\s*#?\s*$/i.test(text.slice(0,item.index)))continue;
    if(!prep&&!minutes&&!clock&&!(ongoing&&(item.index===0||/^\s*(?:[?.!,]|today|tonight|tomorrow|at |works|sounds|is good|would|instead|then|it is|sharp|$)/.test(tail))))continue;
    let h=Number.isNaN(+num)?words.indexOf(num):+num;
    if(clock&&/^[ap]/.test(clock)){
      if(!h||h>12)continue;
      h=h%12+(clock.startsWith('p')?12:0);
    }else if(h>=1&&h<=12){
      const evening=/\b(?:pm|evening|afternoon|tonight|dinner|supper|this night)\b/.test(text);
      const morning=/\b(?:morning|breakfast|dawn|sunrise|am sharp)\b/.test(text);
      const unambiguous=minutes!=null&&num.startsWith('0');
      if(!unambiguous&&!morning&&h<12&&(evening||h<=7||(!offset&&h*60+(+minutes||0)<now%1440)))h+=12;
      else if(h===12&&morning)h=0;
    }
    answer=start+h*60+(+minutes||0);
 }
 return answer;
}
export const laterPlan=text=>/\b(?:tomorrow|tonight|later|this (?:evening|afternoon)|after (?:work|school|class|lunch)|next (?:day|week|month)|noon|midnight|midday|reschedule)\b/i.test(text)||planTime(text,0,false)!=null;

export function planPlace(s,line,allowHere=true,previous=null,id=null,who='player'){
 const cfg=s.config;
 const address=homeReference(cfg,line,id,who);
 if(address?.unmapped)return address;
 if(address?.key)return {place:address.key,room:mentionedRoom(s,address.key,line)||'main'};
 const normalized=fold(line),words=' '+normalized+' ';
 const addresses=Object.entries(cfg.locations).filter(([k])=>placeKind(cfg,k)!=='veil'||cfg.magic).sort((a,b)=>b[1].length-a[1].length);
 const names=addresses.filter(([key])=>townAt(cfg,key)===currentTown(s));
 const exact=addresses.find(([,name])=>fold(name)&&words.includes(' '+fold(name)+' '));
 let place=exact?.[0];
 const here=allowHere&&cfg.atlas&&mentionedRoom(s,s.place,line);
 const titled=destination(cfg,String(line).replace(/\b(?:at|by|around|for|about)?\s*\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?\b/gi,' '));
 if(!place&&here&&titled&&!titled.key&&mentionedRoom(s,s.place,titled.name)===here)return {place:s.place,room:here};
 if(!place&&titled&&!titled.key&&!/^(?:the )?(?:campus|university|college|school|science|meeting|lecture|dining|main|faculty|student) /i.test(titled.name)){
   // A new venue may be added via the normal discovery button. Don't silently
   // substitute another place, such as the default café, for a named one.
   return {unmapped:titled.name};
 }
 if(!place){
   if(/\b(?:library|lecture hall|classroom|cafeteria|campus|club ?room|student (?:center|union)|faculty office|science lab|gym)\b/i.test(normalized)){
     place=names.find(([k])=>campusAt(cfg,k))?.[0];
   }
   const outdoors=normalized.match(/\b(gardens?|park|beach|grove|trail|forest|lake|woods)\b/)?.[1];
   if(!place&&outdoors){
     const wanted=outdoors.startsWith('garden')?/\bgardens?\b/:new RegExp('\\b'+outdoors+'\\b');
     const matches=names.filter(([,name])=>wanted.test(fold(name)));
     // A map's outdoor slot could be a beach, trail or anything else.
     // Clarify an absent or ambiguous spot instead of quietly substituting it.
     if(matches.length===1)place=matches[0][0];
     else if(matches.some(([key])=>key===previous?.place))place=previous.place;
     else return {unmapped:outdoors[0].toUpperCase()+outdoors.slice(1)};
   }
   const phrase=normalized.replace(/\b(?:after|before|leave|get off|finish|from|could|will|would|might|should|that|can|doesn t|won t|wouldn t|sounds like) work\b/g,'').replace(/\bwork (?:for|out|well|too)\b/g,'');
   // Reuse a proposed venue for short directions such as “at the gate”.
   // A station, campus and garden can all have one.
   const withoutGate=phrase.replace(/\b(?:the |main |front |entrance )?gates?\b/g,' ');
   if(!place&&previous?.place&&mentionedRoom(s,previous.place,line)&&!names.some(([k])=>placeAliases(k,cfg).test(withoutGate)))place=previous.place;
   if(!place)place=names.find(([k])=>placeAliases(k,cfg).test(placeKind(cfg,k)==='docks'&&cfg.atlas?withoutGate:phrase)||placeKind(cfg,k)==='tavern'&&/\b(?:cafe|tavern)\b/.test(phrase))?.[0];
   if(!place&&allowHere&&/\b(?:here|this spot|right here|same place)\b/.test(phrase))return {place:s.place,room:areaKey(s)};
   if(!place&&allowHere&&mentionedRoom(s,s.place,phrase))place=s.place;
 }
 if(!place)return {};
 const room=cfg.atlas?mentionedRoom(s,place,line):null;
 return {place,room:room||'main'};
}
const asks=/\b(?:meet(?:ing)?(?: up)?|join me|come over|pick (?:you|me) up|see (?:you|ya|me)|be there|wait for (?:me|you)|hang out|catch up|have (?:lunch|dinner|coffee)|lunch|dinner|breakfast|picnic|date|grab (?:a )?(?:bite|coffee|drink)|study together|walk together|plans? (?:with|for)|let'?s|shall we|how about|want to (?:go|visit|come|join|walk)|can (?:we|you) (?:go|come|visit|walk)|i'll (?:be at|see|come|go|stop by)|take you (?:to|out))\b/;
const question=/\b(?:any plans|what are (?:you doing|your plans)|do you have plans|where (?:are|were|r) (?:you|u)|what time (?:is it|was|did|are|were|will)|did (?:we|you|i)|do you remember|remember (?:when|our|that|the)|you (?:asked|said|promised|told|texted)|we (?:agreed|planned|said|were|met|decided)|late|forgot|missed|why (?:did|are|were)|still (?:on|coming|meeting)|we supposed|supposed to|yesterday|used to)\b/;
const decline=/\b(?:no(?:pe)?(?! (?:problem|worries|doubt))|can'?t(?! wait)|cannot|won'?t(?! (?:be late|forget))|don'?t (?:want|think|agree|have time|know)|not (?:today|now|sure|going|free|able|interested|really|this time)|too busy|maybe|might|wish i could|i'll try|couldn'?t|if i can|let me (?:check|think)|no thanks|never mind|nevermind|some other time|have to decline|rather not|that doesn'?t work)\b/;
const agree=/\b(?:yes|yeah|yep|yup|absolutely|sure|okay|ok|deal|confirmed|definitely|perfect|agreed|count me in|i'm in|i agree|i can (?:do|make it|be there)|i(?:'ll| will) (?:be there|be waiting|see|meet|wait|come|join|pick|bring|go|catch|show up|make it|head)|see (?:you|ya) (?:there|then|at|in|tomorrow)|you got it|it'?s a date|(?:sounds?|looks?|that'?s|that would be) (?:good|great|perfect|fine|lovely|nice|fun|wonderful|amazing)|works? (?:for me|great|perfectly)|(?:that|it) works|i(?:'d| would) love to|let'?s do (?:it|that)|sounds like a plan|that'd be (?:lovely|great|perfect)|you bet|it works|looking forward to it|can'?t wait|see you soon|all right|got it|fine by me|alright|why not)\b/;
const cancel=/\b(?:(?:i |we )?(?:have to |need to |want to |let'?s |please |going to |must |gotta )?(?:cancel|call off|scrap)(?: (?:our|the|that|it|this|lunch|dinner|today|tomorrow|tonight|my|date|meeting|plan))?(?=[.!, ]|$)|rain check|i (?:can'?t|cannot|won'?t be able to) (?:make it|come|meet|attend|be there)|forget (?:our|the) (?:plans?|date|meetup)|let'?s not meet)\b/;
const move=/\b(?:move (?:it|our|the)|push (?:it|our|the)|make (?:it|that)|reschedule|change (?:it|the|our)|instead|how about|what about|earlier|later than|postpone|switch to)\b/;
// Timings that explain availability are not counteroffers. Exclude that
// clause from the location and time read, but keep the live dialogue intact.
function meetingDetails(line){
 return String(line).replace(/\b(?:(?:my |the )?(?:class|lecture|lesson|meeting|shift|work|practice) (?:starts?|ends?|finishes?|lets out|is over)|i(?:'ll|’ll| will)? (?:finish|leave|get (?:off|out of)) (?:work|class|the office|practice)|i(?:'m|’m| am) (?:at work|in class|on shift) until)\s*(?:(?:at|by|around|about)\s*)?(?:\d{1,2}(?::\d{2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon)(?:\s*[ap]\.?m\.?)?\b/gi,' ').trim();
}
const directPlan=/\b(?:our (?:plans?|date|meeting)|meet (?:up|me|you|there|at|in|by|tomorrow)|see (?:you|ya) (?:then|there|at|tomorrow)|be there|pick (?:you|me) up|i'll (?:come|join|wait|see you|meet)|count me in|it's a date|sounds like a plan|the invitation|that time|reschedule|let's meet)\b/;
const topic=/\b(?:when|where|what time|what day|which (?:place|day|room|gate|time|entrance)|meet|come over|hang out|our plans?|still on|free (?:at|after)|how about|what about|is that (?:okay|good)|does that work)\b/;
export function lineInfo(s,line,t,prev,remote=false,id=null,who='player'){
 const v=clean(line);
 const details=meetingDetails(line);
 const neg=/\b(?:do not|don'?t|didn'?t|won'?t|not|never|no need to|did you|are you going to)\s+(?:want to )?cancel\b/.test(v);
 const cancelIt=!neg&&cancel.test(v)&&!/\b(?:cancel|call off|scrap) (?:my |the |that |our )?(?:subscription|membership|flight|order|delivery|ticket|class|account|ride|card|payment|booking|reservation|alarm|lesson|show|trip|phone|service|appointment with)\b/.test(v)&&!/\b(?:did|why|what if|if|should|could|can) (?:i|you|we|they)\b/.test(v);
 const denying=!/\b(?:no problem|no worries|can'?t wait|can'?t say no)\b/.test(v)&&decline.test(v);
 const modify=move.test(v.replace(/\b(?:can'?t|cannot|won'?t be able to|can|will) make it\b/gi,''));
 const asking=question.test(v)&&!modify;
 const explicit=asks.test(v)&&!asking&&(!/\b(?:class|meeting|work) (?:starts?|ends?|finishes?)\b/.test(v)||/\bmeet\b/.test(v));
 const time=planTime(details,t,!!prev||explicit,prev?.time!=null?Math.max(0,Math.floor(prev.time/1440)-Math.floor(t/1440)):prev?.nextDay||0);
 const specified=planPlace(s,details,!remote,prev,id,who);
 const restates=(time!=null||specified.place)&&/\b(?:it is|works|is good|is perfect|sounds good|is fine)\b/.test(v);
 const direct=directPlan.test(v)||restates||modify&&(time!=null||specified.place);
 const answer=agree.test(v)||restates||/^(?:that |it )?works[.! ]*$/.test(v);
 const unrelated=/\b(?:i'm sure|not sure|are you (?:alright|ok|okay)|i (?:am|'m) (?:ok|okay|alright)|i'm (?:ok|okay|alright)|is it true|i have (?:a |an )?(?:class|shift)|(?:my|the) (?:class|shift|lecture) (?:starts|ends)|at work now|i just|i love (?:the|your)|remember when|it's (?:a |an )?(?:nice|lovely|beautiful) day)\b/.test(v);
 const acceptance=answer&&(!unrelated||direct)&&!asking&&!denying&&!/\b(?:are (?:you|we) (?:sure|okay|ok)|would that|does (?:it|that)|is that|maybe|if you|are you|i guess)\b/.test(v);
 const suggested=explicit||modify&&!!(time!=null||specified.place)||!!(specified.place&&time!=null&&(/\?$/.test(v)||/\b(is good|works|alright|it is|see you)\b/.test(v)));
 const activity=/\bstudy\b/.test(v)?'Study together':/\blunch\b/.test(v)?'Lunch':/\b(?:dinner|supper)\b/.test(v)?'Dinner':/\bbreakfast\b/.test(v)?'Breakfast':/\bcoffee\b/.test(v)?'Coffee':/\bpicnic\b/.test(v)?'Picnic':/\bdate\b/.test(v)?'Date':/\bpractice\b/.test(v)?'Practice':/\bwalk\b/.test(v)?'Walk together':null;
 const nextDay=/day after tomorrow/.test(v)?2:/\btomorrow\b/.test(v)?1:/\b(?:today|tonight)\b/.test(v)?0:undefined;
 const paused=!direct&&!cancelIt&&(unrelated||!(suggested||topic.test(v)||acceptance||denying||
    ((specified.place||time!=null||nextDay!=null)&&v.split(' ').length<=7)));
 return {time,...specified,activity,acceptance,denying,suggested,asking,cancelIt,modify,nextDay,direct,paused};
}
