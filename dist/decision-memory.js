// Dialogue can recall the consequences of its speaker's own choices.
// Never send weights, rejected options, a stranger's records or unmade plans.
import {projectOptions,projectById} from './activities.js';
import {decisionHistory} from './decision-log.js';
const stop=new Set('your with what today were when from doing working these about having this more made want does have been please first late will that after morning afternoon started help good work time personal'.split(' '));
const terms=value=>[...new Set((value.toLowerCase().match(/[\p{L}]{4,}/gu)||[]).filter(x=>!stop.has(x)).map(w=>w.replace(/s$/,'')))];
const projects=new Map();
for(const {key,topic} of projectById.values())for(const term of terms(topic)){
 if(!projects.has(term))projects.set(term,new Set());
 projects.get(term).add(key);
}
const discuss=/\b(?:how (?:was|is|did|has) (?:your|the) (?:day|afternoon|morning|evening|project|work)|what (?:did you do|are you working on|have you been (?:doing|up to)|happened (?:earlier|today))|anything (?:new|interesting)|your hobbies|free time|how are things|what are you up to)\b/i;
const question=/\b(?:how|what|did|when|tell me|remember|about|finish|finished|progress|happen|show me|working on|come along|turn out)\b|\?/i;
export function personalActivity(s,id,input='',initiative=false){
 const d=s.people[id].life?.decisions;
 if(!d?.total)return;
 const recent=initiative||discuss.test(input);
 const matches=new Set();
 if(input&&question.test(input))for(const word of terms(input)){
    for(const key of projects.get(word)||[])matches.add(key);
 }
 if(!recent&&!matches.size)return;
 // A targeted look-up can reach years back. Most turns never touch the
 // log, and a general question never sweeps the archive.
 let best,score=-1;
 for(const row of decisionHistory(s,id,matches.size?Infinity:32)){
   const option=projectOptions.get(row.code);
   if(!option||option.world==='magic')continue;
   if(matches.has(option.key))return {...row,subject:option.topic,method:option.method};
   if(!recent||s.time-row.time>1440||/\btoday\b/i.test(input)&&Math.floor(row.time/1440)!==Math.floor(s.time/1440))continue;
   const rank=(row.completed?100:0)+(s.time-row.time<300?20:0);
   if(rank>score){best={...row,subject:option.topic,method:option.method};score=rank;}
   if(!matches.size&&rank>=100)break;
 }
 return best;
}
export function activityContext(s,r){
 const e=personalActivity(s,r.id,r.input,r.initiative&&(!r.outreachReason||['checkIn','bond'].includes(r.outreachReason)));
 if(e)return {when:e.when,what:e.title,result:e.result};
}
export function activityAnswer(s,id,input){
 if(!discuss.test(input)&&!/\b(?:how (?:did|is)|remember|tell me about|how far|finish(?:ed)?|progress on|what happened to)\b/i.test(input))return;
 const e=personalActivity(s,id,input);
 if(!e)return;
 if(e.completed)return 'I finally finished '+e.subject+'. It felt good to get to the end of it.';
 if(e.result.startsWith('Ran into'))return 'I got stuck on '+e.subject+'. I think I need to come at it a different way.';
 if(e.result.startsWith('Resolved'))return 'I finally got past the part of '+e.subject+' that was giving me trouble.';
 return e.progress>=4?'I’ve nearly finished '+e.subject+'. Just a little more to go.':
   e.progress<=1?'I’ve made a start on '+e.subject+'. It’s early days yet.':'I spent a little time on '+e.subject+'. It’s coming along.';
}

