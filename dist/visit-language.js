// Short visits use the calendar too. Keep the direction of the invitation:
// "come over" and "can I come over?" have different guests. An offer to
// host the player still uses the ordinary address link, never moves them.
import {planPlace,planTime} from './plan-language.js';
import {areaKey,mentionedRoom} from './rooms.js';
import {homeOf} from './residences.js';

export const wordsOf=line=>String(line||'').normalize('NFKC').toLowerCase().replaceAll('’',"'").replace(/[“”"*]/g,'').replace(/\s+/g,' ').trim();
const request=/\b(?:(?:come|head|drive|hurry|run|ride|walk|get|make (?:it|your way)) (?:right |straight |on |back |out )?(?:over|here|home|round|around|to (?!see (?:if|whether)|think|terms|mind|life|find out|understand|a (?:stop|decision|conclusion))|and (?:see|join) (?:me|us))|(?:come (?:and )?)?(?:join|visit|meet|see|pick up) (?:me|us)|(?:drop|stop|swing|come|pop) (?:on )?by|come (?:now|asap)|pick (?:me|us) up|(?:can|could|will|would) you (?:please )?(?:come|visit)(?=[?!. ,]|$))\b/;
const offer=/\b(?:(?:can|could|may|should|shall|might|would) i |(?:do |would )?you (?:want|need|like) me to |(?:want|need) me to |(?:is it|would it be) (?:ok(?:ay)?|alright|fine) if i |(?:do you )?mind if i |how about i |let me |i (?:could|can|would (?:like|love) to|want to)|i'd (?:like|love) to) *(?:please |just )?(?:come|swing by|stop by|join you|meet you|head over|drop by|visit|pop by)\b/;
const notRequest=/\b(?:yesterday|last night|last time|remember when|used to|if only|would have|would've|should have|should've|did you|why did|if you (?:ever |were to )?come|what if|when (?:you|we)|said (?:that )?you|told (?:you|me) to|asked (?:you|me) to|already (?:came|invited)|wish you|dreamt?|imagine|never|no need|don't|do not|didn't|not to|can't|cannot|won't|doesn't|wouldn't|couldn't|not (?:sure|now|today)|maybe|the next time)\b/;
const otherSubject=/\b(?:i(?:'ll|'m| will| would| can| want to| am going to| should| might| could| may)?|(?:can|could|would|should|may|shall) (?:i|we)|he|she|they|let's|tell .{1,46} to|(?:ask|invite) .{1,46} to) (?:just |please |also )?(?:come|join|meet|visit|stop|drop|swing|pick|see|head|go|drive|run|walk|get|hurry)\b/;
const delayed=/\b(?:sometime|some time|later|soon as (?:i|we|you) (?:finish|get off)|eventually|after (?!all\b)|once (?:i|we|you)|tomorrow|tonight|(?:this|next) (?:week|weekend|morning|afternoon|evening|night|month|day|year)|(?:on |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|when (?:i|we|you)|for (?:lunch|dinner|breakfast)|in (?:a few|several|two|three|four|five|\d+) (?:hours|days|weeks|months))\b/;
const now=/\b(?:now|asap|immediately|right away|straight away|this minute|as soon as (?:possible|you can))\b/;
const enRoute=/\b(?:on (?:my|our|the) way|omw|en route|headed (?:over|there|to you)|heading (?:right |straight |on )?(?:over|there|out|your way|to you)|coming (?:right |straight |on )?(?:over|now|to you|your way|right away)|(?:i'm|i am) (?:already |just )?(?:coming|leaving)|leaving (?:right )?now|(?:out|walking out) (?:of )?the door|(?:i'll |i will |i can )?(?:be|get) (?:right |straight )?(?:there|over)(?: (?:soon|shortly|in|now))?|(?:i'll|i will|i can|let me) (?:swing by|stop by|drop by|come|grab (?:my|the) (?:keys|coat|bag)|head|leave)|coming!|see (?:you|ya) (?:in|soon|there)|give me (?:just )?(?:a (?:few|couple(?: of)?) (?:minutes?|mins?)|(?:about |like )?(?:a (?:few |couple of )?)?(?:\d{1,3}|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|sixty|a) (?:minutes?|mins?|seconds?))|give me (?:five|ten|fifteen|twenty|thirty|\d+)(?=$|[.! ,]))\b/;
const refusal=/\b(?:no(?:pe)?(?! (?:problem|worries|trouble|sweat|need to worry))|nah|not (?:coming|leaving|going|able to|now|sure|yet|free|today|tonight|really|possible|this time|on my way|able|a good time)|never mind|nevermind|cancel(?:led)?|forget it|rain check|maybe|might|perhaps|i wish|if (?:i|we) (?:can|could)|i(?:'ll| will) (?:see (?:if|what)|try)|(?:i )?(?:think|guess|hope) i (?:can|could|might|will)|let me (?:check|think)|too busy|busy right now|rather not|i(?:'m| am) sorry but|can't(?! wait)|cannot|won't(?! (?:be long|take long|be late))|couldn't|wouldn't|don't (?:come|want|know|think|have time)|do not come|another time|some other time|something came up|depends|hold (?:on|off))\b/;
const undecided=/\b(?:what time|when (?:are|would|should|can|do|is)|where (?:is|exactly|are|do|should|to|did|am|would)|which (?:room|place|one|address)|send (?:me )?(?:your|the) (?:address|location)|(?:are you|you) sure|how about|what about|instead|if you|do you (?:really )?want|are you (?:ok|okay|alright)|you (?:ok|okay|alright)|did you|would (?:that|it)|can i|should i|is that)\b/;
export const turnsDown=line=>refusal.test(wordsOf(line));
export const saysComing=line=>enRoute.test(wordsOf(line))&&!turnsDown(line);
export const promptVisit=line=>now.test(wordsOf(line));
export const laterVisit=line=>delayed.test(wordsOf(line));

export function visitDelay(line){
 const text=wordsOf(line);
 const amount=text.match(/\b(?:in(?: about| roughly| like)? |give (?:me|him|her|us|them) (?:about |like )?|take(?:s)? (?:me |about )?|need |^)(\d{1,3}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty(?:[- ]five)?|thirty|forty(?:[- ]five)?|sixty|half an?)\s*(minutes?|mins?|m|hours?|hrs?|h)?\b/);
 if(!amount)return;
 // Spoken ETAs often omit "minutes", e.g. "be there in ten".
 if(!amount[2]&&(!/^(?:in|give) /.test(amount[0])||
     !/^(?:$|[.!?,…]|\s+(?:or so|tops|flat|max)\b)/.test(text.slice(amount.index+amount[0].length))))return;
 const unit=amount[1].replace('-',' ');
 const n=Number(unit)||({a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,'twenty five':25,thirty:30,forty:40,'forty five':45,sixty:60})[unit];
 const minutes=unit.startsWith('half')?30:n*(amount[2]?.startsWith('h')?60:1);
 if(minutes>0&&minutes<=1440)return minutes;
}

// "Why don't you come over?" is an invitation. Keep negative requests
// such as "don't come over" and questions about a past visit negative.
export const offerWords=line=>wordsOf(line).replace(/\bwhy don'?t you (?=(?:please )?(?:come|swing|stop|drop|join|head|visit|call|invite|text|ask|ring|phone)\b)/g,'would you ');
export function visitAsk(line,who){
 const text=offerWords(line);
 if(!text||notRequest.test(text))return false;
 if(who==='npc')return offer.test(text);
 if(/\b(?:come (?:up|down) with|come to (?:that|this|any|your senses|a|an|be|mean|learn|think|realize|find|like|love|hate|trust|believe|understand|enjoy|feel|know)|get (?:over (?:it|that|me|him|her|your)|to (?:know|see|do|go|be|use|the point|have|meet|work on))|head to bed|drop by (?:half|\d+)|come (?:too|along with|from)|pick me up (?:a|some|the|my))\b/.test(text))return false;
 if(otherSubject.test(text)||offer.test(text)||/\b(?:can|could|will|would|did|does|let|have|tell|ask|called|call|text|invite) (?!you\b)[\p{L}]+ (?:to )?(?:come|join|visit|meet|stop|head|swing|drop)\b/u.test(text))return false;
 if(/\b(?:did|when|why|what time|where|are you going to|do you remember|have you ever|i(?:'ll| will) let you know|on your way|still (?:coming|planning)|you (?:promised|said|asked)|coming from)\b/.test(text))return false;
 // A discussion, a goodbye or a request about a different person doesn't
 // disclose the player's address to the person on the phone.
 if(/\b(?:call|phone|ring|text|ask|tell|invite|message|bring) (?:her|him|them|your|my|[\p{L}]+) (?:and |for |to |please |over\b)/u.test(text))return false;
 if(/\b(?:see (?:me|us)|come (?:to (?:work|class|school) (?:often|every)|by (?:train|car|bus)|over (?:you|me|the moon)|from))\b/.test(text)&&!/\b(?:come (?:and |to )?see (?:me|us)|come over here)\b/.test(text))return false;
 return request.test(text);
}

// Freeze "here" at send time. The place may be a named venue, the caller's
// own address, or the exact room of the speaker when no address was given.
export function visitSpot(s,id,line,who='player',at){
 if(at?.unmapped)return {unmapped:at.unmapped};
 const here=at||{place:s.place,room:areaKey(s)};
 const text=wordsOf(line);
 const explicit=/\b(?:my|your|our|her|his|their|[\p{L}]+'s) (?:own )?(?:place|house|apartment|apt|home|condo|flat|dorm|cabin|manor|residence|cottage)\b|\b(?:to|at) (?:mine|yours)\b/u.test(text);
 const addressed=explicit||/\b(?:come|go|head|drive|walk) (?:back )?home\b/.test(text);
 const words=addressed?line:String(line).replace(/\b(?:(?:come|coming) (?:on |right )?(?:over|round)|swing by|stop by|drop by)\b/gi,' ');
 let dest=planPlace(s,words,false,null,id,who);
 if(!explicit&&/\b(?:over here|right here|here with (?:me|us)|where i am)\b/.test(text)&&!/\b(?:at|in|to) (?:the |a |my |our )?\w+/i.test(text))dest={};
 if(dest.unmapped)return dest;
 if(!dest.place&&addressed)return {unmapped:'Home address'};
 const place=dest.place||here.place;
 const room=mentionedRoom(s,place,line)||(here.place===place?here.room:'main')||'main';
 return {place,room};
}

// For a host inviting the player, leave the existing map link intact.
// "Can I come over?" from a guest is a question, not permission to enter.
export function invitation(s,id,line,who,t,at){
 if(!visitAsk(line,who))return;
 const text=wordsOf(line);
 if(/\b(?:meet|pick up) (?:me|us)\b/.test(text)&&!/\b(?:here|now|asap|right away|my (?:house|home|apartment|place))\b/.test(text))return;
 const dest=visitSpot(s,id,line,who,at);
 if(who==='npc'&&dest.place&&dest.place===homeOf(s.config,id)&&dest.place!==at?.place&&dest.place!==s.place)return;
 const time=planTime(line,t,false);
 const immediate=time==null&&!laterVisit(line);
 return {...dest,time,immediate};
}

// A natural yes can be split between enthusiasm and a small task before
// leaving. Wanting a cup of tea, on its own, doesn't commit to a trip.
function gettingReady(text){
 const eager=/\b(?:i(?:'d| would) (?:love|like)|i'm (?:in|down)|sounds? (?:good|great|lovely|nice|wonderful)|that'd be (?:great|lovely)|count me in|perfect|yes|sure|absolutely|of course)\b/.test(text);
 const shortTask=/\b(?:let me|i(?:'ll| will)|i (?:just )?(?:need|have) to|i'm (?:just )?going to) (?:just |quickly )?(?:(?:save|wrap up|finish up|close) (?:this|my|the) (?:project|file|document|work|laptop|email|message|task)|lock up|pack up|change (?:my )?(?:clothes|shoes)|get (?:dressed|changed|ready))\b/.test(text);
 const leaving=/\b(?:i'm (?:grabbing|getting)|i(?:'ll| will)|let me|i (?:just )?need to) (?:just |quickly )?(?:(?:grab|find|get|put on) )?(?:my|the) (?:keys|shoes|coat|bag|jacket|boots|helmet)\b/.test(text);
 return leaving||eager&&shortTask;
}
export function visitResponse(line,info,fromPlayer,t){
 const text=wordsOf(line);
 if(refusal.test(text)||info.cancelIt)return 'no';
 if(/^(?:👍|👌|✅)[\u{1f3fb}-\u{1f3ff}\ufe0f]*[!.]*$/u.test(text))return 'yes';
 const delay=visitDelay(line);
 const goingElsewhere=/\b(?:on (?:my|our|the) way|heading|leaving|headed|going|driving|walking|running) (?:back )?(?:to (?!you\b|your\b|yours\b|the (?:door|car|station|train|bus|airport)\b)|home\b|into (?:class|work)|for (?:work|class))/.test(text);
 if(goingElsewhere&&!info.place)return 'wait';
 if(goingElsewhere)return 'place';
 if(/\b(?:(?:do|would) you (?:really )?(?:want|need|like|mind|prefer)|(?:should|shall|can|may|could|would) i (?:come|go|leave|head|be|swing|stop|drop)|are you asking|would you rather|did (?:you|i)|what if|if i (?:come|leave|go|head|were)|when (?:i|you) (?:said|told|asked))\b/.test(text))return 'wait';
 const moving=!fromPlayer&&(enRoute.test(text)||gettingReady(text));
 if(/\b(?:after (?:my |the )?(?:shift|work|class|meeting|lecture)|as soon as i (?:finish|get off)|once i (?:finish|get off)|not until|(?:in|for) (?:a few|several|\d+) hours?)\b/.test(text))return 'counter';
 if(/\b(?:rather|instead|tomorrow|tonight|later|how about|what about|after (?:class|work|my shift)|when i (?:get|finish))\b/.test(text))return 'counter';
 if(/\b(?:where (?:exactly |are|to|should|do|is)|which (?:room|place)|send (?:me )?(?:your|the) (?:location|address))\b/.test(text)&&!moving)return 'where';
 if(!moving&&(undecided.test(text)||/\?$/.test(text)&&!/\b(?:of course|absolutely|yes|yeah)\b/.test(text)))return 'wait';
 // A definite later hour is a counteroffer. A nearby clock time attached
 // to "on my way" or "be there by" supplies an ETA for this trip.
 if(info.time!=null&&delay==null&&(!moving||info.time>t+90||
   !/\b(?:on (?:my|our) way|heading|leaving|coming now|be there by|get there (?:by|around)|give me until|see you at|should be there)\b/.test(text)))return 'counter';
 if(!moving&&info.place&&/\b(?:meet|be there|see you|come|go|join|head) (?:me |you )?(?:at|to|in|by|outside)\b/.test(text))return 'place';
 if(moving||info.acceptance||/^(?:(?:oh|ah|hey|well|sure|yes|ok(?:ay)?)[,.! ]+)*(?:of course|certainly|absolutely|i(?:'d| would) love to(?! (?:but|if|go elsewhere|sometime|another day))|you bet|come (?:on |right )?(?:over|here|by)|please (?:do|come)|go (?:right )?ahead|sounds good|will do|can do|got it|yep|sure thing|fine|alright|right away|(?:be )?right there|coming|no (?:problem|worries)|see you soon|please do)\b/.test(text)||
     !fromPlayer&&delay!=null&&/^(?:\d+|five|ten|fifteen|twenty|thirty|half)\b/.test(text))return 'yes';
 return 'wait';
}
