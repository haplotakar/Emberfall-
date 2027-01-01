// Pre-story dates are relative to Day 1. They never masquerade as game turns,
// witnessed dialogue, commitments, or evidence for a relationship scan.
import {modernWorld} from './regions.js';
import {familyMoments} from './family-moments.js';
import {diceFor} from './names.js';

export const maxEvents=12;
export const yearLimit=(a,b)=>Math.max(0,Math.min(99999,a?.age??0,b?.age??0));
export const duration=years=>years?years+' year'+(years===1?'':'s'):'Less than a year';
export const before=ago=>ago?duration(ago)+' before Day 1':'In the months before Day 1';
export const pastLabel=past=>past?duration(past.years)+' · '+past.events.length+' memor'+(past.events.length===1?'y':'ies'):'Choose how long they’ve known each other';
export const eventText=(event,a,b,view)=>[event.text,event.views?.[view]].filter(Boolean).join(' ').replace(/\{([ab])\}/g,(_,key)=>key==='a'?a.name:b.name);
export function checkYears(years,a,b){
 const max=yearLimit(a,b);
 if(!Number.isInteger(years)||years<0||years>max)
    throw Error('Choose a whole number from 0 to '+max+' years for '+a.name+' and '+b.name+'.');
}
export function checkPast(past,a,b){
 if(past===undefined)return;
 checkYears(past?.years,a,b);
 if(!Array.isArray(past.events)||past.events.length>maxEvents)throw Error('Keep up to '+maxEvents+' memories per connection.');
 const safe=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/sk-or-|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(s);
 if(past.via!==undefined&&(!safe(past.via?.name,80)||!Number.isInteger(past.via.age)||past.via.age<18||past.via.age>99999||past.years>past.via.age))
    throw Error('The history cannot start before the friend was born.');
 let prev=past.years;
 for(const event of past.events){
    if(!Number.isInteger(event?.ago)||event.ago<0||event.ago>prev||
       !safe(event.text,360)||
       event.views!==undefined&&(!Array.isArray(event.views)||event.views.length!==2||!event.views.every(x=>safe(x,200))))
      throw Error('Give each memory a date within their shared years and up to 360 characters of text.');
    prev=event.ago;
 }
}
const infants=[
 'In a family story, {a} and {b} fell asleep side by side at a noisy gathering. The adults kept whispering long after both woke up.',
 'People used to tell a story about {a} and {b} sharing a blanket. When one pulled a corner, the other would start to laugh.',
 'One of the first stories about {a} and {b} involves two very small handprints in a tray of flour.'
];
const early=[
 '{o} kept the tiny mitten {y} dropped on the way home. It still fits over a thumb.',
 'It was the sound of {o} humming, just a little out of tune, that got {y} to sleep.',
 '{y} kept reaching for the wooden bird on {o}’s shelf. {o} brought it down and rounded every sharp edge.',
 '{o} discovered that saying “one more” made {y} burst into giggles. No one ever worked out why.'
];
const small=[
 '{y} drew a house with a door in the roof. {o} asked where the stairs went, and they spent all afternoon drawing them.',
 'When thunder scared {y}, {o} counted the seconds between the flash and the sound. By the last clap, {y} was counting too.',
 'After {y} lost a favorite button, {o} helped search the path. They came home with three buttons, none of them right.',
 '{y} insisted a snail was lost. Together with {o}, {y} built it a little signpost out of twigs.',
 '{y} named every star in a patch of sky. {o} still calls the brightest one “Soup.”',
 '{o} and {y} made handprints in clay. The crooked little finger on one print gave away who had touched it before it dried.'
];
const child=[
 '{y} spent days practicing a card trick. {o} figured it out almost immediately but asked for an encore anyway.',
 'After an argument over a borrowed book, {y} left an apology folded into the page {o} had marked.',
 '{o} taught {y} to whistle through a blade of grass. Their first real note startled them both.',
 '{y} ran back through the rain to save a drawing {o} had forgotten. The ink ran, but the faces survived.',
 '{o} and {y} kept a list of birds they saw on the way home. They disagreed all summer about the blue one.',
 '{y} got stage fright halfway through a story. {o} mouthed the next line, getting it so wrong that {y} started laughing.'
];
const youth=[
 '{y} nearly quit a difficult project. Instead of giving advice, {o} stayed up sorting the pieces until {y} tried again.',
 '{o} missed a small celebration that mattered to {y}. An honest apology over breakfast cleared the air.',
 '{y} let {o} read the first page of a story on the condition that the ending would stay a secret.',
 '{o} noticed that {y} went quiet when nervous. They worked out a signal for “get me out of here.”',
 '{y} and {o} took the long way home to see a meteor shower. They saw exactly one shooting star.'
];
const modern=[
 '{a} left a phone on the last train. {b} knew which station to call, and the two spent the wait splitting a bag of chips.',
 '{b} tried to take a photo of {a} in a downpour. The only clear thing in it was their shared umbrella.',
 '{a} and {b} missed the bus and found a tiny bakery that sold yesterday’s bread for half price.',
 '{a} helped {b} piece together a torn concert ticket. It took three kinds of tape to get it through the scanner.',
 '{b} spotted {a} in the background of a local news clip. Neither could remember what the report was about.'
];
const oldWorld=[
 '{a} traded a jar of honey for a map. {b} recognized a made-up river, but they kept the map for the beautiful drawings.',
 'A wagon lost a wheel at the market. {b} fetched a carpenter while {a} caught the runaway apples.',
 '{a} and {b} sheltered in a candle maker’s shop during a storm. Their coats smelled of beeswax for weeks.',
 '{b} convinced {a} to try a traveling cook’s stew. The cook laughed when they both asked for the recipe.',
 '{a} and {b} stood watch over a sputtering lantern until the last cart made it safely across the bridge.'
];
const common=[
 '{a} saved the last slice of a pear tart for {b}. They ended up dividing it again and eating it on the steps.',
 '{b} taught {a} a game with five stones, then lost four rounds in a row.',
 '{a} asked {b} for honest advice about a difficult choice. A long walk helped more than the advice did.',
 '{b} repaired the handle of {a}’s favorite cup. The little seam still shows.',
 '{a} and {b} rescued a kite from a tree. Neither admitted to being scared halfway up.',
 'A long silence between {a} and {b} ended with a badly drawn map and an invitation to lunch.',
 '{b} sent {a} home with a bowl of soup. The bowl came back full of ripe plums.',
 '{a} and {b} began a small tradition of making a wish at the first rain of spring.',
 '{a} kept {b} company through a sleepless night by inventing increasingly implausible endings to the same story.',
 '{b} recognized {a}’s footsteps on the stairs before the knock. It became a running joke between them.',
 '{a} and {b} spent an evening arguing over the rules of a game. The rule they invented together stuck.',
 '{a} shared a quiet bench with {b} after a rough day. Neither had to ask for an explanation.'
];
const meetings={
 classmates:'{a} and {b} ended up sharing a desk on a crowded first day. They both had paper and neither had a pen.',
 neighbors:'{a} knocked on the wrong door with a parcel. {b} helped find the right one, just a few doors down.',
 coworkers:'{b} helped {a} through a hectic shift. By closing time they had their own shorthand for the regulars.',
 guild:'{a} and {b} reached for the same notice at the guild. They agreed to read it together.',
 mentor:'{b} brought a problem to {a} and stayed for a second lesson.',
 rivals:'{b} narrowly beat {a} in a contest. Both could still point to the moment it turned.',
 enemies:'{a} and {b} told very different versions of their first argument. Both agreed that a line had been crossed.'
};
// A long friendship can have a thread that survives into adulthood.
// Select from broad interests without copying private free-form writing.
const threads=[
 [/sketch|art|draw|paint|ink|color|illustrat/i,[
    '{y} drew the same crooked tree on every scrap of paper. {o} folded the best drawing into a little book.',
    '{o} found the crooked tree in the corner of a newer sketch by {y}. This time there were two figures in its shade.',
    '{y} and {o} looked through the old sketchbook. They still disagreed about which figure was supposed to be taller.']],
 [/potter|ceramic|glaz|clay|craft/i,[
    '{y} made a lopsided clay rabbit. {o} called its missing ear a mark of distinction.',
    '{o} and {y} spent a wet afternoon fitting a new ear to the clay rabbit. Neither liked it as much with two.',
    '{o} showed {y} where the one-eared rabbit still sits, right beside the good cups.']],
 [/bake|bread|food|cook|recipe|kitchen|chef/i,[
    '{o} let {y} shape the last of the bread dough into a fish. It puffed into a ball in the oven.',
    '{y} taught {o} how to cut the tail so the little loaves kept their shape.',
    '{y} and {o} split a warm loaf with a forked tail. They still save the crisp fins for last.']],
 [/garden|grow|flower|plant|herb|botan|florist/i,[
    '{y} tried to grow a garden in a cracked cup. {o} found a sunny ledge and a few seeds.',
    'When the little garden outgrew the cup, {o} and {y} traded cuttings so each would have one.',
    '{o} gave {y} a new cutting wrapped in damp cloth. They counted back through all the plants that came from that first cup.']],
 [/book|writ|read|stor(y|ies)|novel|librar/i,[
    '{o} and {y} invented a story about a fox that could only tell the truth on rainy days.',
    '{y} wrote a new ending for the fox story. {o} pointed out that they had never decided what happened on foggy days.',
    'A thick fog made {o} and {y} laugh. One line about a fox was all it took.']],
 [/music|sing|dance|piano|song|theater/i,[
    '{y} tapped a pattern on the table. {o} answered it on the bottom of a cup.',
    '{y} used their old tapping pattern as a secret knock, and {o} answered it through the door.',
    'At a noisy gathering, {o} tapped twice on a glass. {y} picked out the familiar rhythm and tapped the answer.']],
 [/kite|carv|repair|puzzle|game/i,[
    '{y} and {o} built a red kite that would only turn left. They called it Captain.',
    '{o} found Captain’s old spool in a drawer. {y} remembered exactly where the line had snapped.',
    '{y} and {o} watched a red kite circle overhead. They agreed it turned much too well to be Captain.']],
 [/travel|map|walk|star|bird/i,[
    '{y} named a bend in the road after a sleeping cat. {o} drew it on a scrap of paper.',
    'Every time {o} and {y} passed an animal, they added another landmark to their private map.',
    '{o} asked {y} for directions and got the old answer, “Left at the sleeping cat.” They both knew the way.']]
];
export function generatePast(cfg,a,b,years,kind='friends',seed=0,through){
 const via=through&&{name:through.name,age:through.age};
 if(via&&years>via.age)throw Error('Choose at most '+via.age+' years through '+via.name+'.');
 checkYears(years,a,b);
 const rng=diceFor([a.name,b.name,years,kind,seed].join('|'));
 const younger=a.age<=b.age?'a':'b',older=younger==='a'?'b':'a',min=yearLimit(a,b),max=Math.max(a.age,b.age);
 const times=new Set([years,0]);
 // Cover the intervening childhood, adolescence and adult life, even if
 // one of them has lived for centuries. No allocation scales with age.
 for(const age of [4,8,13,17,21])if(min-age>0&&min-age<years)times.add(min-age);
 const count=Math.min(10,years+1,Math.max(3,Math.ceil(Math.sqrt(years)*1.8)+1));
 while(times.size<count){
    const sorted=[...times].sort((x,y)=>y-x);
    let split=1;
    for(let i=2;i<sorted.length;i++)if(sorted[i-1]-sorted[i]>sorted[split-1]-sorted[split])split=i;
    times.add(Math.floor((sorted[split-1]+sorted[split])/2));
 }
 const used=new Set(),life=modernWorld(cfg.preset)?modern:oldWorld;
 const pick=pool=>{
    let choices=pool.filter(x=>!used.has(x));
    if(!choices.length)choices=common.filter(x=>!used.has(x));
    const chosen=choices[Math.floor(rng()*choices.length)];
    used.add(chosen);
    return chosen;
 };
 const moment=familyMoments(kind,via,rng,'{'+younger+'}');
 const events=[...times].sort((x,y)=>y-x).map((ago,index)=>{
    const age=min-ago,olderAge=max-ago;
    const special=moment(ago,age,index,ago===0);
    if(special)return special;
    let text;
    if(olderAge<3)text=pick(infants);
    else if(age<3&&olderAge>=14)text=pick(early);
    else if(age<7)text=pick(small);
    else if(age<13)text=pick(child);
    else if(age<18)text=pick(youth);
    else if(!index&&Object.hasOwn(meetings,kind))text=meetings[kind];
    else text=pick(index%3===0?life:common);
    return {ago,text:text.replaceAll('{o}','{'+older+'}').replaceAll('{y}','{'+younger+'}')};
 });
 const middle=events.findIndex((e,i)=>i>0&&min-e.ago>=6);
 if(!via&&middle>0&&events.length-middle>=4&&!['parent','married','rivals','enemies'].includes(kind)){
    const interests=[a.interest,a.role,b.interest,b.role].join(' ');
    const matching=threads.filter(([pattern])=>pattern.test(interests));
    const options=matching.length&&rng()<.75?matching:threads;
    const [,beats]=options[Math.floor(rng()*options.length)];
    [middle,Math.floor((middle+events.length-1)/2),events.length-1].forEach((index,i)=>{
       events[index].text=beats[i].replaceAll('{o}','{'+older+'}').replaceAll('{y}','{'+younger+'}');
    });
 }
 return via?{years,events,via}:{years,events};
}

const tokens=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]);
const childhood=/\b(child(?:hood|ren)?|little|kids?|grew up|young(?:er)?|growing up|baby|born)\b/i;
const earlyDays=/\b(first (?:met|time|memory|meeting)|oldest memory|earliest|how (?:did|do) (?:we|you) meet|when .{0,45}\bmet)\b/i;
const timeQuestion=/\bhow (?:long|many years)\b.{0,60}\b(?:known|know|friends|neighbors|met|knew|go back)\b/i;
export const asksAboutPast=s=>childhood.test(s)||earlyDays.test(s)||timeQuestion.test(s)||
 /\b(?:reminisce|back then|years ago|memories|past together|when (?:i|we|you|he|she|they) (?:was|were|turned)|remember (?:our|that|the time|when|anything about))\b/i.test(s);
const ages='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const ageIn=input=>{
 const value=input.toLowerCase().match(/\b(?:age(?:d)?|was|were|turned|turning|at)\s+(?:just |only )?([a-z]+|\d{1,5})\b/)?.[1];
 return ages.includes(value)?ages.indexOf(value):Number(value);
};
export function pastFacts(past,a,b,reverse,input='',count=2){
 if(!past)return;
 if(!count)return {knownBeforeDay1:duration(past.years),memories:[]};
 const q=tokens(input),self=reverse?b:a,other=reverse?a:b;
 const age=ageIn(input);
 const ago=Number(input.match(/\b(\d{1,5})\s+years? ago\b/i)?.[1]);
 const target=/\b(?:you were|were you|you turned)\b/i.test(input)?self:other;
 const rows=past.events.map((e,i)=>{
   const text=eventText(e,a,b,reverse?1:0);
   let score=0;
   for(const w of tokens(text))if(q.has(w)&&!['the','had','they','with','for','and','that','was','were','from'].includes(w))score+=50;
   if(earlyDays.test(input)&&!i)score+=35;
   if(childhood.test(input)&&target.age-e.ago<18){
      const then=target.age-e.ago;
      score+=25+(then<12?6:0)+(then>=3?2:0);
      if(/\b(baby|born)\b/i.test(input)&&then<3)score+=15;
   }
   if(Number.isFinite(age)||Number.isFinite(ago))score+=45-Math.min(44,Math.abs(e.ago-(Number.isFinite(ago)?ago:target.age-age))*4);
   return {score,ago:e.ago,text,source:self.age-e.ago<3?'family story':'memory'};
 }).sort((x,y)=>y.score-x.score||x.ago-y.ago);
 const memories=rows.slice(0,count).map(e=>({
   when:before(e.ago),yourAge:self.age-e.ago,theirAge:other.age-e.ago,source:e.source,text:e.text
 }));
 return {knownBeforeDay1:duration(past.years),memories};
}
export function pastAnswer(past,a,b,reverse,input,player=false){
 if(!past||!asksAboutPast(input))return;
 const {knownBeforeDay1,memories}=pastFacts(past,a,b,reverse,input,1),m=memories[0];
 const person=reverse?a:b;
 if(timeQuestion.test(input))return 'I’ve known '+(player?'you':person.name)+' for '+(past.years?'about ':'')+knownBeforeDay1.toLowerCase()+'.';
 if(!m)return;
 if(childhood.test(input)&&m.theirAge>=18&&m.yourAge>=18)return 'We were already adults when we met.';
 return (m.source==='family story'?'I was too little to remember it myself, but I grew up hearing this story. ':'')+m.text;
}
