// One authoritative game clock. The activity stores an anchor and any
// previously watched minutes, so elapsed world time never gets counted twice.
import {core} from './blood.js';
import {modernWorld} from './regions.js';
import {meetingAt,openPlan} from './agenda.js';

export const activities={
 movie:{label:'Movie',task:'Watching a movie',minutes:120,pace:4},
 show:{label:'Episode',task:'Watching an episode',minutes:24,pace:2},
 play:{label:'Performance',task:'Watching a performance',minutes:90,pace:4},
 meal:{label:'Meal',task:'Having a meal',minutes:35,pace:2},
 cooking:{label:'Cooking',task:'Preparing a meal',minutes:45,pace:3},
 study:{label:'Study session',task:'Studying',minutes:60,pace:5},
 reading:{label:'Reading',task:'Reading',minutes:45,pace:3},
 training:{label:'Training',task:'Practicing',minutes:60,pace:4},
 custom:{label:'Other activity',task:'Spending time together',minutes:60,pace:3}
};
export const activityOptions=cfg=>Object.fromEntries(Object.entries(activities)
 .filter(([k])=>modernWorld(cfg.preset)||!['movie','show'].includes(k)).map(([k,v])=>[k,v.label]));
export const elapsed=(q,time)=>core.ember_elapsed(q.duration,q.elapsed,time-q.since,q.paused);
export const endsAt=q=>!q||q.paused?Infinity:q.since+q.duration-q.elapsed;
export const remaining=s=>s.pastime?s.pastime.duration-elapsed(s.pastime,s.time):0;
const location=s=>s.room||'main';
export function participating(s,id,t=s.time){
 const q=s?.pastime;
 return !!q&&Object.hasOwn(q.companions,id)&&!!core.ember_participating(t,q.started,q.companions[id],endsAt(q),q.paused,q.since);
}
export function participantTask(s,id,t){
 if(!participating(s,id,t))return;
 const q=s.pastime;
 return [q.started,q.place,q.paused?'Taking a break':activities[q.kind].task,
   q.paused?'Paused '+q.title+' for a few minutes.':'Spending time with you · '+q.title+'.'];
}
function departure(s,id){
 const p=s.people[id],deadlines=[];
 // A confirmed plan with someone else, or a different appointment with
 // the player, breaks a longer activity. An ordinary routine does not.
 for(const a of p.arrangements||[])if(openPlan(a)&&a.until>s.time){
    if(a.place===s.place&&(a.room||'main')===location(s))continue;
    deadlines.push(Math.max(s.time,a.depart));
 }
 const m=p.life.meeting;
 if(m&&m.status==='planned'&&m.time+30>s.time)deadlines.push(Math.max(s.time,m.time));
 return Math.min(...deadlines,s.time+720);
}
export function canJoin(s,id){
 if(!s.people[id]||s.people[id].spaceRequested||s.people[id].anger>=15)return false;
 const p=s.people[id];
 return (p.met||p.visit||s.scene?.guests.includes(id)||meetingAt(p,s.time))&&departure(s,id)>s.time;
}
export function beginPastime(s,{kind,title='',duration,participants=[]},here){
 if(s.pastime||s.trip||s.invite||s.pendingCheck||s.phone?.active)throw Error('Finish the current activity first.');
 if(!Object.hasOwn(activityOptions(s.config),kind))throw Error('Choose an activity for this world.');
 const name=String(title||activities[kind].label).replace(/\s+/g,' ').trim();
 if(!name||name.length>80||/sk-or-|[<>]/i.test(name))throw Error('Use a title of up to 80 characters.');
 if(!Number.isInteger(duration)||duration<1||duration>720)throw Error('Choose a duration from 1 to 720 minutes.');
 const companions={};
 for(const id of participants){
   if(!here.includes(id)||!canJoin(s,id))throw Error('One of your companions is no longer available here.');
   companions[id]=departure(s,id);
 }
 s.pastime={kind,title:name,duration,elapsed:0,place:s.place,room:location(s),paused:false,since:s.time,started:s.time,companions};
 return s.pastime;
}
export function togglePastime(s,paused,here){
 const q=s.pastime;
 if(!q||q.paused===paused)return false;
 q.elapsed=elapsed(q,s.time);
 for(const id of Object.keys(q.companions)){
   if(!here.includes(id)||!participating(s,id)||!canJoin(s,id))delete q.companions[id];
   else q.companions[id]=departure(s,id);
 }
 q.paused=paused;q.since=s.time;
 return true;
}
export function activityContext(s,id){
 if(!participating(s,id))return;
 const q=s.pastime,elapsedMinutes=elapsed(q,s.time);
 return {activity:activities[q.kind].task,title:q.title,elapsedMinutes,totalMinutes:q.duration,paused:q.paused,
    moment:q.paused?'On a short break':elapsedMinutes===0?'Just starting':remaining(s)<=5?'Almost finished':'In progress'};
}
export function exchangeMinutes(s,line=''){
 const q=s.pastime;
 if(!q||q.paused)return 1;
 const pace=activities[q.kind].pace;
 const quick=/\b(?:briefly|quickly|whisper(?:s|ing)?|quick aside|for (?:a )?second|nod(?:s)?|glance(?:s)?|shh+)\b/i.test(line);
 return core.ember_exchange(remaining(s),pace,quick);
}
const names={movie:/\b(?:movie|film)\b/,show:/\b(?:episode|tv show)\b/,play:/\b(?:concert|play|performance)\b/,
 meal:/\b(?:meal|lunch|dinner|breakfast|supper)\b/,cooking:/\b(?:cook(?:ing)?|prepare|make|making)\b/,
 study:/\bstudy(?:ing)?\b/,reading:/\bread(?:ing)?\b/,training:/\b(?:train(?:ing)?|workout|work out|practice|practicing)\b/};
function clockLength(line){
 const half=line.match(/\b(a|an|one|two|three|\d+)(?: and a half hours?| hours? and a half)\b/);
 if(half)return (Number(half[1])||({a:1,an:1,one:1,two:2,three:3}[half[1]]||0))*60+30;
 if(/\bhalf (?:an? )?hour\b/.test(line))return 30;
 const hour=line.match(/\b(\d+|an?|one|two|three)[ -]?(?:hours?|hrs?|h)\b/);
 const minute=line.match(/\b(\d+|five|ten|fifteen|twenty|thirty)[ -]?(?:minutes?|mins?|m)\b/);
 const n=x=>x?Number(x[1])||({a:1,an:1,one:1,two:2,three:3,five:5,ten:10,fifteen:15,twenty:20,thirty:30}[x[1]]||0):0;
 if(hour||minute)return n(hour)*60+n(minute);

}
// Parse only a visible action. A request, thought, title, declined invitation
// or description of a future plan is not a command.
export function pastimeCommand(s,action){
 const line=action.toLowerCase().trim().replaceAll('’',"'").replace(/[.!]+$/,'').replace(/^(?:i|we)\s+/,'');
 if(!line||/\?|\b(?:don'?t|won'?t|would|could|want to|might|tomorrow|later|plan to|think about|pretend|ask|suggest|offer|invite|can we|not|never)\b/.test(line))return;
 const q=s.pastime;
 if(q){
    // A pause for breath, reading a message or studying someone's face
    // is not a request to control the current activity.
    if(/\b(?:message|text|map|expression|face|eyes|ticket|credits? card|watch on my wrist)\b/.test(line))return;
    if(/^(?:pause|unpause|resume|stop|end|finish|quit|turn off|skip to the end)(?: (?:it|watching|reading|studying|training|cooking|(?:my |our |the |this )?(?:show|episode|film|movie|activity|workout|practice|meal|book|session|rest|performance|concert|play)))?$/.test(line)){
       if(line.startsWith('pause'))return {type:'pause'};
       if(/^(?:unpause|resume)/.test(line))return {type:'resume'};
       return {type:/^(?:finish|skip)/.test(line)?'finish':'stop'};
    }
    if(/^(?:watch|read|eat|finish|play|enjoy|sit through|skip|continue|keep watching)\b.*\b(?:rest|remainder|to the end|until (?:it ends|the (?:credits|end))|credits roll|remaining|whole thing)\b/.test(line))return {type:'finish'};
    if(/^(?:watch|read|eat|train|study|cook|continue|keep watching|skip ahead|let .* play)\b/.test(line)){
       const minutes=clockLength(line);
       if(minutes)return {type:'skip',minutes};
       if(q.paused&&/continue|keep watching/.test(line))return {type:'resume'};
    }
    return;
 }
 if(!/^(?:(?:start|begin|sit down to|settle (?:in|down) to|put on|turn on|play|watch|eat|have|cook|prepare|make|read|study|train|practice|work out|spend|enjoy|finish)\b)/.test(line))return;
 if(/\b(?:tickets?|trailer|poster|review|plans?|reservation|suggestion|list of|menu|reminder|invitation|recommendation)\b/.test(line)||
    /\b(?:make|prepare|have)\b.*\b(?:my way|our way|idea|chance|question|word|trouble|a look|time|feeling)\b/.test(line)||
    /\b(?:study|studying)\s+(?:their|her|his|your|its)\b|\b(?:map|letter|message|eyes|phone|lips|expression|body language|face|reaction)\b/.test(line))return;
 let kind=Object.keys(names).find(k=>names[k].test(line));
 if(kind==='meal'&&names.cooking.test(line))kind='cooking';
 if((kind==='movie'||kind==='show')&&!/\b(?:watch(?:ing)?|put on|play(?:ing)?|turn on|start|begin|finish|enjoy)\b/.test(line))return;
 if(kind==='play'&&!/\b(?:watch(?:ing)?|attend(?:ing)?|enjoy|finish|start|begin)\b/.test(line))return;
 if(kind==='study'&&/\bstudy\b.{0,12}\b(?:room|hall|door|desk)\b/.test(line))return;
 if(kind==='training'&&/\b(?:train (?:leav|arriv|pull|depart|tick)|practic(?:e|ing) (?:a|the|my|this|that|your) (?:spell|line|smile|greeting|move|swing|speech|phrase))/.test(line))return;
 if((kind==='reading'&&!/\b(?:book|novel|chapter|reading|manga|read for|newspaper)\b/.test(line))||
    (kind==='cooking'&&!/\b(?:meal|lunch|dinner|supper|breakfast|cook|cooking|food)\b/.test(line))||
    (kind==='play'&&!/\b(?:concert|performance|the play|a play)\b/.test(line))||
    (kind==='training'&&/^(?:train|practice)\s+(?:to|station|my |the spell)/.test(line)))return;
 if(!Object.hasOwn(activityOptions(s.config),kind))return;
 const title=action.match(/["“]([^"”]{1,80})["”]/)?.[1]||'';
 const all=/\b(?:whole|entire|from start to finish|until (?:the )?(?:credits|end)|all the way through)\b/.test(line)||line.startsWith('finish ');
 const forTime=line.match(/\b(?:for(?: another)?|spend)\s+(.+)$/)?.[1];
 const duration=forTime?undefined:clockLength(line);
 const minutes=forTime&&clockLength(forTime);
 if((duration!=null&&(duration<1||duration>720))||(minutes!=null&&minutes<1)||/[<>]|sk-or-/i.test(title))return;
 return {type:'begin',kind,title,duration:duration??activities[kind].minutes,all,minutes};
}
export function checkPastime(s,valid){
 if(s.hereSince!=null)valid(Number.isSafeInteger(s.hereSince)&&s.hereSince>=0&&s.hereSince<=s.time);
 if(s.pastime===undefined)return;
 const q=s.pastime;
 valid(q&&Object.hasOwn(activityOptions(s.config),q.kind)&&typeof q.title==='string'&&q.title.length>0&&q.title.length<=80);
 valid(!s.trip&&q.place===s.place&&q.room===location(s)&&typeof q.paused==='boolean');
 valid([q.duration,q.started,q.since,q.elapsed].every(Number.isSafeInteger)&&q.duration>=1&&q.duration<=720&&q.elapsed>=0&&q.elapsed<q.duration);
 valid(q.started>=0&&q.started<=q.since&&q.since<=s.time&&q.elapsed<=q.since-q.started&&endsAt(q)>s.time);
 valid(q.companions&&typeof q.companions==='object'&&!Array.isArray(q.companions));
 for(const [id,until] of Object.entries(q.companions))valid(Object.hasOwn(s.people,id)&&Number.isSafeInteger(until)&&until>=q.started&&until<=q.since+720);
}
