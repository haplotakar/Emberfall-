// Only direct, spoken relationship choices count. The same grammar is
// used for private dialogue, calls and texts, in either direction.
const normal=text=>String(text||'').normalize('NFKC').toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').trim();
const indirect=/\b(?:if|imagine|pretend|hypothetical(?:ly)?|suppose|for example|rehears(?:e|ing)|role[ -]?play(?:ing)?|dream(?:t|ed)?|jok(?:e|ing)|kidding|dare|sarcasm|prank|quote|quoted|just acting|for the play|as a joke|(?:he|she|they|you|we|i|someone) (?:said|asked|told|wrote|read|used to say))\b/;
const unsure=/\b(?:no|nah|nope|not|never|don'?t|doesn'?t|isn'?t|wouldn'?t|won'?t|can'?t|cannot|couldn'?t|wasn'?t|shouldn'?t|didn'?t|maybe|someday|one day|some day|sometime|might|perhaps|eventually|later|instead|unless|until|yet|but|only if|think about it|need (?:some |more )?time|as (?:a |my )?(?:friend|sibling|sister|brother)|as friends|just friends|friends only|just kidding|take it back|take it slow first|lied|changed my mind|forget (?:it|that)|just (?:for|until)|rather be friends|as a favor|on (?:one|a) condition)\b/;
const trim=s=>s.replace(/^[\s,!.…:—–-]+|[\s,!.…:—–-]+$/gu,'').trim();
export function spokenOnly(value){
 // Strip even unclosed stage directions and thoughts in free-form messages.
 return String(value||'').replace(/\*[^*]*(?:\*|$)/g,' ').replace(/\([^)]*(?:\)|$)/g,' ').trim();
}
function direct(value){
 const text=normal(spokenOnly(value)).replace(/^(?:“([^“”]*)”|"([^"]*)")$/u,'$1$2').trim();
 if(!text||/["“”‘]|(?:^|\s)'[^']+'(?:$|[ ,.!?])/.test(text)||indirect.test(text))return '';
 return text;
}
function withoutName(value,name){
 let text=trim(value);
 const full=normal(name);
 const names=full.split(' ');
 for(const who of new Set([full,names[0],names.at(-1)])){
   if(!who)continue;
   if(text.startsWith(who+'-'))text=who+text.slice(who.length).replace(/^-(?:san|kun|chan|sama)\b/,'');
   for(const suffix of ['-san','-kun','-chan','-sama'])if(text.endsWith(who+suffix))text=text.slice(0,-suffix.length);
   if(text===who)return '';
   if(text.startsWith(who)&&/^[ ,!:.—–-]/.test(text.slice(who.length)))text=trim(text.slice(who.length));
   if(text.endsWith(who)&&/[ ,!:.—–-]$/.test(text.slice(0,-who.length)))text=trim(text.slice(0,-who.length));
 }
 return text;
}
const partner='(?:girlfriend|boyfriend|girl friend|boy friend|gf|bf|romantic partner)';
const become='(?:(?:officially |really )?(?:be|become)(?: officially)?)';
// An invitation to a single date, a label check ("are you my girlfriend?")
// and a business or dance partnership are different from starting to date.
const us='(?:start dating(?: each other)?|date each other|make (?:it|us|this|our relationship) official|go steady|(?:be|become) (?:an official |a )?couple|be (?:boyfriend and girlfriend|girlfriend and boyfriend)|be in a relationship)';
const them=become+' my '+partner;
const me=become+' your '+partner;
const invite=new RegExp('^(?:'+[
  '(?:(?:will|would|could|can) you|would you (?:like|want) to|(?:do )?you want to|want to|(?:do you |you )?wanna|would you please) (?:'+them+'|'+us+'|date me|(?:start|be in) a relationship with me)',
  '(?:can|could|may|should) i (?:'+me+'|call you my '+partner+')',
  '(?:can|could|shall|should|will|would) we (?:officially )?'+us,
  '(?:would you like|do you want) (?:us to '+us+'|me to '+me+')',
  "let's "+us,
  'i want you to '+them,
  "i(?:'d love| want) to "+me,
  them,
  'how about (?:being my '+partner+'|we '+us+')'
].join('|')+')(?: please| for real| from now on)?$');
export function datingProposal(words,otherName){
 const text=direct(words);
 if(!text||unsure.test(text)||(text.match(/\?+/g)||[]).length>1)return false;
 const part=trim(text.replace(/[?!]+$/,''));
 if(part.includes('?'))return false;
 let last=part.split(/[.!…;—–]+/u).at(-1);
 for(let i=0;i<2;i++){
   last=withoutName(last,otherName).replace(/^(?:hey|so|well|please|then|and|um|uh|okay|ok|i love you(?: too)?|i wanted to ask(?: you)?|i want to ask(?: you)?|i have to ask)[, :]+/,'');
 }
 return invite.test(withoutName(last,otherName).replace(/, please$/,' please'));
}
const pledge=new RegExp('^(?:'+[
  "(?:i(?:'d| would) (?:love|like) to|i (?:want to|will)|i'll|let me) "+me,
  "i(?:'m| am) (?:now |officially )?your "+partner+'(?: now)?',
  "you(?:'re| are) (?:now |officially )?my "+partner+'(?: now)?',
  "let's (?:date|"+us+")",
  'i (?:want to date you|want us to '+us+')'
].join('|')+')$');
const yes=/^(?:yes+|yeah|yep|sure|okay|ok|of course|absolutely|definitely|i do|i will|i would|i accept|i(?:'d| would) love (?:that|to)|i(?:'d| would) like (?:that|to)|i want that(?: too)?|more than anything|let's do it|the answer is yes|my answer is yes)$/;
// A flourish can accompany a yes. Alone it cannot answer for someone.
const flourish=/^(?:please|finally|dummy|idiot|baka|i love you(?: too)?|i feel the same(?: way)?|i(?:'m| am) (?:so |really )?happy|i(?:'ve| have) (?:wanted this|waited for this)(?: for (?:years|months|so long|a long time))?|i(?:'ve| have) been waiting (?:for this|for you to ask)(?: for (?:years|months|so long|a long time))?)$/;
export function datingAcceptance(words,otherName){
 const text=direct(words).replace(/\bi thought you(?:'d| would) never ask\b/g,'finally')
   .replace(/\b(?:y-)+yes\b/g,'yes').replace(/\bi love you,\s*too\b/g,'i love you too');
 if(!text||unsure.test(text)||text.includes('?'))return false;
 // A direct promise stands on its own. A short yes must answer only a
 // dating offer, with no condition, reversal or additional subject.
 let clear=false,extra=false;
 for(const part of text.split(/[.,!…;—–\n]+/u)){
   const sentence=withoutName(part,otherName);
   if(!sentence)continue;
   const line=sentence.replace(/^(?:yes+|yeah|of course|absolutely|sure|okay) /,'')
      .replace(/^(i(?:'d| would| will)?) (?:absolutely|really|definitely|happily|gladly|very much) /,'$1 ');
   if(pledge.test(line))return true;
   if(yes.test(sentence)||yes.test(line))clear=true;
   else if(flourish.test(line)||declaresLove(line,otherName)){
     if(/^(?:yes+|yeah|of course|absolutely|sure|okay) /.test(sentence))clear=true;
   }else extra=true;
 }
 return clear&&!extra;
}
export function declaresLove(words,otherName){
 const text=direct(words).replace(/\bi love you,\s*too\b/g,'i love you too').replace(/\bi[-–—]i\b/g,'i');
 if(!text||/\b(?:as (?:a |my )?(?:friend|sister|brother)|as friends|just friends|not (?:romantically|like that|in that way)|platonic(?:ally)?|like (?:a |my )?(?:friend|sister|brother)|not (?:really |actually )?in love|don'?t love|never loved|used to love|not anymore|lied|take it back|used to be in love|i was lying)\b/.test(text))return false;
 return text.split(/[.!…;—–]+/u).some(part=>{
   const line=withoutName(part,otherName).replace(/^(?:yes|yeah|of course|because|the truth is|i mean it|honestly)[, ]+/,'');
   return /^(?:i (?:(?:really|truly|do|still|deeply|honestly) )*love you|i(?:'m| am) (?:(?:so|really|truly|madly|deeply|completely|absolutely|head over heels|hopelessly) )*in love with you|i(?:'ve| have) (?:fallen in love with|fallen for|been in love with|loved) you)(?: too| so much| more than anything| for (?:years|months|a (?:very )?long time|so long|as long as i can remember)| since (?:we met|childhood|the day we met|we were kids))?$/.test(line);
 });
}
