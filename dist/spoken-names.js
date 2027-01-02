import {canonicalGiven} from './names.js';
import {fold,countryInfo} from './regions.js';

// Use named relationships or language about a person. Capitalization by
// itself is far too weak a reason to create a permanent member of the cast.
const family={mom:'mother',mum:'mother',mama:'mother',mother:'mother',dad:'father',papa:'father',father:'father',
   sister:'sister',sis:'sister',brother:'brother',bro:'brother',aunt:'aunt',uncle:'uncle',cousin:'cousin',
   grandmother:'grandmother',grandma:'grandmother',grandfather:'grandfather',grandpa:'grandfather'};
const social={friend:'friends','best friend':'best','childhood friend':'childhood',classmate:'classmates',
   coworker:'coworkers','co-worker':'coworkers',colleague:'coworkers',neighbor:'neighbors',neighbour:'neighbors',
   roommate:'housemates',housemate:'housemates',rival:'rivals',guildmate:'guild',teammate:'allies',mentor:'mentor',
   teacher:'mentor',coach:'mentor',professor:'mentor',boss:'coworkers',manager:'coworkers',
   captain:'allies',healer:'allies',partner:'familiar'};
const roles=[...Object.keys(family),...Object.keys(social)].join('|');
const relation=new RegExp("(?:^|\\s)(my|our|a|an|[\\p{L}’'-]+['’]s) (?:(?:older|younger|little|big|twin|elder|old|new|good|close|dear) )?("+roles+")(?:(?:'s|’s) name is|(?:,? (?:named|called|is|is called|is named)))?,?\\s*$",'iu');
const reverse=new RegExp("^\\s*(?:,|is|'s|’s|was)\\s*(my|our) (?:(?:older|younger|little|big|twin|elder|old|new|good|close|dear) )?("+roles+")\\b",'iu');
const personalCue=/(?:^|\s)(?:(?:say hello|say hi|said hello|talk(?:ing|ed)?|speak(?:ing)?|spoke|listen(?:ing|ed)?) (?:to|with)|(?:friends?|lunch|dinner|talk|living|lived|work(?:ing|ed)?|hung out|hang out|went to school|was|were) with|(?:someone|somebody|person|stranger|woman|man|guy|girl|boy|student|knight|guard|mage|merchant|doctor|nurse|baker|barista|librarian|chef|teacher|captain|adventurer|healer) (?:named|called))\s+$/iu;
const interaction=/(?:^|\s)(?:mention|mentioned|invite|invited|met|meet|greet|call|called|phone|phoned|text|texted|message|messaged|tell|told|ask|asked|introduce you to|ran into|heard from|hear from|what happened to|who(?: is|['’]s))\s+$/iu;
// Things as well as people can be seen, found, brought or remembered.
// Require a recognizable given name for these weaker signals.
const topic=/(?:^|\s)(?:remember|miss|like|saw|seen|bring|find|take it to|tell me about|told me about|thinking about|heard about|heard of|hear about|hear of|(?:do you|you|we|i) know|(?:where|how)(?: is|['’]s)|(?:what|how) about|what['’]s up with|waiting for|wait for|looking for|went to see|going to see)\s+$/iu;
const after=/^\s*(?:said|says|asked|asks|told|called|texted|messaged|phoned|wrote|invited|promised|suggested|offered|remembers|works?|lives?|needs?|loves?|wants?|brought|gave|met|lent|joined|came|sent|knows|helped|visited|(?:has|had|have) (?:gone|called|promised|invited|told|sent|asked)|(?:is|was|are|were|['’]s) (?:on (?:his|her|their|the) way|coming|waiting|looking|visiting|heading|joining|working|calling|asking|bringing|meeting|a (?:friend|teacher|doctor|student|healer|knight|classmate|mage)))\b/iu;
const pairedSubject=/^\s+(?:and|&)\s+[\p{Lu}\p{Lt}][\p{L}\p{M}’'-]{1,24}(?:\s+[\p{Lu}\p{Lt}][\p{L}\p{M}’'-]{1,24})?/u;
const self=/(?:my name is|i['’]m|i am|call me|they call me|you can call me)\s*$/iu;
const hypothetical=/\b(?:(?:what if|imagin(?:e|ed)|suppose|wish|wished|dreamt|pretend|pretended) (?:that )?(?:i|he|she|we|you|they) (?:had|have|met|meet|knew|know|invented)|let['’]s pretend)\b/iu;
const ignored=new Set((
  'I Me My Myself You Your Yours He Him His She Her We Our Their It Us They Them That This There Here These Those A An The And Or No Yes Hey Hi Okay Ok Excuse Please Thanks Thank '+
  'What Which Why How Who Where When Will Would Can Could Should Did Does Is Was Are Were Has Have Do If Just Now Then Again Only All Something Nothing Someone Anyone Anybody Nobody Somebody Everybody Everyone Anything '+
  'Mister Miss Mr Ms Mrs Dr Sir Captain Professor Doctor Mom Mother Mum Dad Father Sis Brother Sister Grandma Grandpa Boss Friend Traveler '+
  'Monday Tuesday Wednesday Thursday Friday Saturday Sunday Tomorrow Tonight Yesterday Today Morning Noon Midnight January February March April May June July August September October November December Spring Summer Autumn Winter Christmas New Year '+
  'School University High House Home Hospital Cafe Park Store Shop Room Library Station Temple Shrine City Queen King Street Hotel Town Castle Village Kingdom Academy Magic Bank Gate Forest Garden Tokyo Kyoto Osaka London Paris Seattle Earth Sun Moon '+
  'Dinner Breakfast Lunch Tea Coffee Class Help Secret Love Password Dragon Train River Market Bridge Square Road Avenue Boulevard District Building Club Guild Hall Theater Centre Center Bakery Manor Inn Palace Restaurant Apartments Sky North South East West Mount Mountain Lake Bay Emergency Services Police'
 ).toLowerCase().split(' '));
const ambiguous=new Set(['may','june','april','will','summer','sky','park']);
const lead=/^(?:(?:Is|Was|Can|Could|Will|Has|Does|Did|Ask|Tell|Invite|Meet|Call|Text|Message|Remember|Find|Bring|Would|Where['’]s|Who['’]s|How['’]s) )/u;
const lowerByRole=new RegExp("(\\b(?:"+roles+"|named) (?:named |called )?)(\\p{Ll}[\\p{Ll}\\p{M}'-]{1,24})(?![\\p{L}’'-])",'gu');
const jobs='teacher|captain|nurse|chef|doctor|healer|knight|mage|guard|merchant|baker|barista|librarian|student|adventurer|cook|clerk|blacksmith|alchemist|wizard|ranger|priestess|archer|sailor|tailor|artist|writer|lawyer|engineer|mechanic|florist|accountant|waiter|waitress|musician|detective|professor|coach';
const occupation=new RegExp("\\b("+jobs+"|woman|man|guy|girl|boy) (?:called|named) $",'iu');
const profession=new RegExp("^\\s*(?:,\\s*|(?:is|works as) )(?:an? |the )("+jobs+")\\b",'iu');
function familyDetails(hit,line){
 if(!hit)return {};
 const order=/\b(twin|elder|older|younger)\b/i.exec(hit[0])?.[1].toLowerCase();
 const end=hit.index+hit[0].toLowerCase().lastIndexOf(hit[2].toLowerCase())+hit[2].length;
 const job=profession.exec(line.slice(end))?.[1].toLowerCase();
 return {order,job};
}
const titles=/^(?:Mr|Mrs|Ms|Miss|Dr|Professor|Captain|Sir|Lady|Lord)\.?\s+/u;
const suffix=/(?:['’]s|-(?:san|kun|chan|sama|sensei|senpai))$/iu;
const names=/(?<![\p{L}\p{N}_@/#-])(?:[\p{Lu}\p{Lt}][\p{L}\p{M}’'-]{1,24}(?:[ \t]+[\p{Lu}\p{Lt}][\p{L}\p{M}’'-]{1,24}){0,2}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2,18})(?![\p{L}\p{N}_@/#-])/gu;

function speakerOrOwner(cfg,source,owner){
 if(owner==='a'||owner==='an')return;
 if(!owner||!/['’]s$/.test(owner))return source;
 const who=fold(owner.slice(0,-2));
 const hits=Object.entries({player:cfg.player,...cfg.cast}).filter(([,c])=>fold(c.name).split(' ')[0]===who);
 return hits.length===1?hits[0][0]:undefined;
}
// Only a concrete family reference can fill an unnamed role. Questions
// about a possible relative, general family terms and conditionals don't.
const relativeRole="(?:(?:little|big|older|younger|younger twin|twin|elder) )?("+Object.keys(family).join('|')+")\\b";
const owner="(my|[\\p{L}’'-]+['’]s) ";
const kinEvent=new RegExp("(?:^|\\s)"+owner+relativeRole+
   " (?:just |also )?(?:called|told|texted|phoned|said|asked|gave|sent|invited|lives|works|is (?:a |an |coming|visiting|waiting|calling)|needs|wants|loves|knows|taught|helped)\\b",'giu');
const roleEnd="(?=\\s*(?:$|[.,!?;:—]|(?:and|to|about|when|yesterday|tomorrow|today|earlier|later|for|before|after|again|back)\\b))";
const kinObject=new RegExp("\\b(?:call|called|calling|text|texted|invited|invite|meet|met|told|tell|ask|asked|talk(?:ed|ing)? to|heard from|visited|visit|saw|speak to|spoke to|grew up with|live with) "+
   owner+relativeRole+roleEnd,'giu');
const haveKin=new RegExp("\\b(i|we)(?: have(?: got)?|['’]ve got) (?:an?|one) "+relativeRole+roleEnd,'giu');
function kinReferences(line){
 const hits=[];
 for(const rule of [kinEvent,kinObject,haveKin])for(const hit of line.matchAll(rule)){
    const left=line.slice(Math.max(0,hit.index-110),hit.index).split(/[.?!]/).at(-1);
    if(rule===kinObject&&!left.trim())continue;
    if(/\b(?:if|suppose|wish|imagine|imagined|wonder|dream|whether|maybe|could|might|would|did|has|not like|pretend)\b/i.test(left))continue;
    hits.push(hit);
 }
 return hits.sort((a,b)=>a.index-b.index);
}
function addRelatives(cfg,source,line,found){
 for(const hit of kinReferences(line)){
   if(found.length>=2)return;
   const anchor=speakerOrOwner(cfg,source,hit[1].toLowerCase()),relative=family[hit[2].toLowerCase()];
   if(anchor&&!found.some(m=>m.anchor===anchor&&m.relative===relative))
      found.push({name:'',anchor,relative,title:relative,...familyDetails(hit,line)});
 }
}

function locations(cfg){
 const result=new Set();
 const add=v=>{if(v)result.add(fold(v));};
 for(const value of [cfg.title,cfg.atlas.country,cfg.atlas.city,cfg.atlas.district,...Object.values(cfg.locations||{})])add(value);
 for(const t of Object.values(cfg.atlas.towns||{}))add(t.name);
 return result;
}
export function spokenNames(cfg,source,speech){
 if(typeof speech!=='string'||!cfg?.atlas||!speech||/sk-or-/i.test(speech))return [];
 const line=speech.slice(0,3600).normalize('NFKC').replace(/[“”"«»]/g,' ').replace(/\s+/g,' ')
    .replace(lowerByRole,(whole,cue,word)=>!ignored.has(word)&&canonicalGiven(word)?cue+canonicalGiven(word):whole);
 const found=[],existing=[cfg.player,...Object.values(cfg.cast)];
 let places,lastEnd=-1;
 for(const m of line.matchAll(names)){
   const head=lead.exec(m[0])?.[0]||'';
   const titled=titles.test(m[0])||/\b(?:Dr|Mr|Mrs|Ms|Prof)\. $/iu.test(line.slice(0,m.index));
   const name=m[0].slice(head.length).replace(titles,'').replace(suffix,'').trim();
   if(!name||name.length>72||/[’'-]$/.test(name))continue;
   const left=line.slice(Math.max(0,m.index-105),m.index+head.length).replace(/\b(?:Dr|Mr|Mrs|Ms|Prof)\. $/iu,''),right=(/['’]s$/iu.test(m[0])?' is':'')+line.slice(m.index+m[0].length,m.index+m[0].length+84);
   if(self.test(left)||hypothetical.test(left.split(/[.!?]/).at(-1)))continue;
   const identity=/\b(his|her|their) name (?:is|was) $/iu.exec(left)?.[1].toLowerCase();
   const prior=identity?kinReferences(left):[];
   const role=relation.exec(left)||reverse.exec(right)||(prior.length===1?prior[0]:null);
   const order=role?/\b(twin|elder|older|younger)\b/i.exec(role[0])?.[1].toLowerCase():undefined;
   const professionAfter=profession.exec(right)?.[1].toLowerCase();
   const job=professionAfter||occupation.exec(left)?.[1].toLowerCase()||
       (prior.length===1?familyDetails(prior[0],left).job:undefined);
   const pair=lastEnd>=0&&/^\s*(?:,|and|or|&)\s*$/i.test(line.slice(lastEnd,m.index));
   const asking=/\b(?:is|was|did|has|will|can|does|could)\s+$/iu.test(left)&&/^\s+(?:coming|joining|going|here|there|bring|want|go|ask|call|say|text|know|help|meet|remember|talk|come|like|read|visit)\w*\b/iu.test(right);
   const subject=pairedSubject.exec(right);
   const honorific=titled||/-(?:san|kun|chan|sama|sensei|senpai)$/iu.test(m[0]);
   const familiar=topic.test(left)&&(honorific||name.split(' ').some(part=>canonicalGiven(part)));
   if(!role&&!identity&&!pair&&!asking&&!familiar&&!job&&!personalCue.test(left)&&!interaction.test(left)&&
      !after.test(subject?right.slice(subject[0].length):right))continue;
   const key=fold(name),parts=key.split(' ');
   const strong=role||/\bnamed $/iu.test(left)||honorific||parts.length>1&&!!canonicalGiven(name.split(' ')[0]);
   if(parts.some(part=>ignored.has(part)&&!(strong&&ambiguous.has(part))))continue;
   places??=locations(cfg);
   if(places.has(key)||countryInfo(name))continue;
   lastEnd=m.index+m[0].length;
   // An uncertain nickname or first name never gets a fresh seat.
   if([...existing,...found].some(c=>{
      const value=fold(c.name);
      if(value===key||!key.includes(' ')&&value.split(' ').includes(key)||!value.includes(' ')&&parts[0]===value)return true;
      return c.callNames?.some(x=>fold(x.direct)===key);
   }))continue;
   const owned=role&&/^(?:a|an)$/i.test(role[1])&&/\b(?:i|we) (?:have|had) (?:a|an) /i.test(left);
   const owner=owned?'my':role?.[1].toLowerCase(),title=role?.[2].toLowerCase();
   const anchor=speakerOrOwner(cfg,source,owner);
   const relative=anchor?family[title]:undefined,kind=anchor?social[title]:undefined;
   found.push({name,job,identity,order,anchor:anchor||source,relative,kind,title:relative||kind?title:undefined});
   if(found.length===2)break;
 }
 if(found.length<2)addRelatives(cfg,source,line,found);
 return found;
}
