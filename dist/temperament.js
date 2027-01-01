// Authored traits travel with a card. Changes through play live only in
// this timeline. Nothing here can change someone's relationship status.
const ask=(key,section,label,...options)=>({key,section,label,options});
export const temperamentQuestions=[
 ask('public','Around people','What do people notice in a crowd?','A polite distance','Quick jokes','Quiet attentiveness','Taking charge','Open enthusiasm','Relaxed company'),
 ask('private','Around people','What comes out with someone they trust?','Playful teasing','Long, thoughtful answers','Affectionate silence','Blunt honesty','A softer voice','A mischievous streak'),
 ask('confidence','Around people','How do they feel about their abilities?','Self-assured','Capable but self-critical','Still finding their footing','Bravado over nerves','Depends on the task'),
 ask('attachment','Closeness','How do they approach closeness?','Secure and direct','Anxious, seeks reassurance','Independent, slow to rely on others','Wants connection but pulls back','Gradually opens up'),
 ask('need','Closeness','What helps them feel understood?','Being listened to','Practical help','Time alone','Clear promises','Reassurance','Shared routines'),
 ask('care','Closeness','How do they show affection?','Quality time','Acts of service','Words of affirmation','Thoughtful gifts','Welcome physical affection','Remembering little details'),
 ask('limit','Closeness','What is a boundary they want respected?','Ask before touching','No public affection','Private matters stay private','No teasing about family','Keep time for friends','No surprise visits'),
 ask('fear','Under pressure','Which worry is hard to talk about?','Disappointing others','Being left behind','Losing independence','Never being good enough','Letting family down','Being misunderstood'),
 ask('coping','Under pressure','How do they cope under stress?','Take a walk','Work through it alone','Ask for help','Make a joke','Talk it out','Focus on a familiar task'),
 ask('jealousy','Under pressure','How do they handle jealousy when there is a reason?','Rarely feels it','Asks directly','Gets quiet and reflects','Names it without blaming','Feels possessive, respects boundaries'),
 ask('ambition','Private life','What do they want for themselves?','Master a craft','See the world','Start a business','Build a family','Earn recognition','Find a place to belong'),
 ask('habit','Private life','Which habit makes a day feel familiar?','A drink by the window','An evening walk','Writing in a notebook','Calling a friend','Cooking for others','Reading before bed'),
 ask('delight','Private life','What small thing makes them happy?','Quiet mornings','Sweet treats','Praise for their work','Rain on the roof','Flowers','An unexpected invitation')
];
const keys=temperamentQuestions.map(q=>q.key);
export const validTemperament=t=>typeof t==='object'&&t!==null&&!Array.isArray(t)&&Object.entries(t).every(([k,v])=>keys.includes(k)&&typeof v==='string'&&v.length<=220);
const axes=['ease','confidence','security'];
const cases={
 support:[1,1,0],kindness:[1,0,0],confidence:[1,1,0],vulnerability:[1,0,0],closeness:[1,0,1],
 met:[0,0,1],kept:[1,0,1],helped:[1,0,1],ownKept:[0,1,0],repaid:[0,1,0],
 slight:[-1,-1,-1],broken:[-1,0,-1],missed:[0,0,-1],ownBroken:[0,-1,0],
 apology:[1,0,0],reunion:[0,1,0],stoodUp:[0,0,-1],success:[0,1,0]
};
const bound=n=>Math.max(-12,Math.min(12,n));
function step(g,kind,at){
 if(!Object.hasOwn(cases,kind))return;
 const day=Math.floor(at/1440),delta=cases[kind];
 const last=g.days.at(-1);
 if(last&&last.day>day)return;
 const sample=last?.day===day?last:{day,up:0,down:0};
 // Each axis can shift by at most one in either direction per day.
 // Mixed experiences offset one another. A burst of dialogue cannot
 // manufacture a lasting change in personality.
 for(let i=0;i<axes.length;i++){
   if(!delta[i])continue;
   const sign=delta[i]>0?'up':'down',mask=1<<i;
   if(sample[sign]&mask)continue;
   sample[sign]|=mask;
   g[axes[i]]=bound(g[axes[i]]+delta[i]);
 }
 if(last!==sample){g.days.push(sample);if(g.days.length>21)g.days.shift();}
}
function fromPast(p){
 const g={ease:0,confidence:0,security:0,days:[]};
 for(const e of [...(p.heart?.moments||[])].reverse())step(g,e.kind,e.at);
 return g;
}
export function learnFrom(p,kind,time){
 if(!Object.hasOwn(cases,kind))return;
 const g=p.development??=fromPast(p);
 step(g,kind,time);
}
export function validGrowth(g){
 return !!g&&axes.every(k=>Number.isInteger(g[k])&&Math.abs(g[k])<=12)&&
 Array.isArray(g.days)&&g.days.length<=21&&g.days.every((e,i)=>e&&Number.isSafeInteger(e.day)&&e.day>=0&&
   (!i||e.day>g.days[i-1].day)&&[e.up,e.down].every(n=>Number.isInteger(n)&&n>=0&&n<8));
}
function drift(p){
 const g=p.development||fromPast(p);
 const shift=n=>n>=3?1:n<=-3?-1:0;
 return {ease:shift(g.ease),confidence:shift(g.confidence),security:shift(g.security)};
}
export function characterChanges(p){
 const d=drift(p),lines=[];
 if(d.ease)lines.push(d.ease>0?'More comfortable speaking openly after repeated support.':'Takes more time to open up after difficult exchanges.');
 if(d.confidence)lines.push(d.confidence>0?'More willing to take the lead after small successes.':'More likely to check their work or ask for help.');
 if(d.security)lines.push(d.security>0?'More comfortable relying on people who follow through.':'Checks arrangements more carefully after disappointments.');
 return lines;
}
export function characterContext(s,r,privateTurn){
 const p=s.people[r.id],c=s.config.cast[r.id],t=c.temperament||{};
 const safe=privateTurn&&(p.trust>=38||p.dating||['family','friend','partner'].includes(p.relation));
 const unsettled=p.anger>10||p.heart?.moments?.some(e=>!e.softened&&s.time-e.at<1440&&['slight','missed','broken','ownBroken'].includes(e.kind));
 const jealous=p.heart?.moments?.some(e=>!e.softened&&e.kind==='rival'&&s.time-e.at<1080)&&!p.noRomance;
 const changes=characterChanges(p);
 // Public responses receive public manner and boundaries only. Do not
 // expose the private trigger or reasons learned in another conversation.
 const visible={manner:safe?t.private||t.public:t.public,boundary:t.limit,confidence:t.confidence,
    underStress:unsettled?t.coping:undefined};
 if(safe)Object.assign(visible,{attachment:t.attachment,responsiveTo:t.need,care:t.care,personalGoal:t.ambition,
    worry:unsettled?t.fear:undefined,jealousy:jealous?t.jealousy:undefined,
    habit:t.habit,enjoys:t.delight,learned:changes.length?changes:undefined});
 else if(changes.length){
    const d=drift(p);visible.composure=d.ease<0?'Slow to open up':d.confidence>0?'Can take the lead':d.ease>0?'More at ease':undefined;
 }
 if(!Object.values(visible).some(Boolean))return;
 return visible;
}
export function inclination(p,c,key){
 if(!c?.temperament&&!p.development)return 0;
 const t=c.temperament||{},d=drift(p);
 if(key==='thoughtful')return /gifts|details|service/i.test(t.care)?16:0;
 if(key==='ritual')return /routine/i.test(t.need)?14:0;
 if(key==='reassure')return /affirmation|service|listened/i.test([t.care,t.need].join(' '))?9:0;
 if(key==='future')return 6*d.security;
 if(key==='stayClose')return /reassurance|anxious/i.test([t.need,t.attachment].join(' '))?9:0;
 if(key==='friend'||key==='date'||key==='buddy'){
    return 5*d.ease+4*d.confidence+(/quality time/i.test(t.care)?10:0)+(/independent|pulls back/i.test(t.attachment)?-7:0);
 }
 if(key==='reflect')return /alone|quiet|familiar/.test(t.coping)?18:0;
 if(key==='clearHead')return /walk/i.test(t.coping)?17:0;
 return 0;
}
export function privateHabit(p,c){
 if(!c.temperament&&!p.development)return 0;
 const d=drift(p),t=c.temperament||{};
 return Math.max(-1,Math.min(1,(/independent|time alone|pulls back/i.test([t.attachment,t.need].join(' '))?1:
    /reassurance|calling a friend/i.test([t.need,t.habit].join(' '))?-1:0)-d.ease));
}
