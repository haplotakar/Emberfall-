// Persistent, per-person history. Catalogue records are referenced by stable
// numeric ids. The save never contains a copy of the catalogue or a prompt.
// Immutable pages make a turn, rewind or branch cheap even years into a game.
import {projectOptions,projectById,fields} from './activities.js';
import {dayTime} from './agenda.js';

export const everyday={};
function options(group,rows){
 for(const [id,key,action,outcome] of rows){
   if(everyday[key]||!id||id>=100||Object.values(everyday).some(a=>a.code===id))throw Error('Repeated decision id');
   everyday[key]={code:id,key,action,outcome,group};
 }
}
options('Wellbeing',[
 [1,'breathe','Pause for a breathing exercise','Felt a little more settled.'],
 [2,'rest','Take a quiet break','Recovered some energy.'],
 [3,'pace','Break a demanding task into smaller steps','Kept some energy in reserve.'],
 [4,'stretch','Loosen up with a few stretches','Eased some tension.'],
 [5,'clearHead','Take a few minutes in the fresh air','Came back with a clearer head.'],
 [6,'budget','Review spending before buying anything','Set a spending limit for the next day.'],
 [7,'prioritize','Decide what can wait until tomorrow','Made room for the most urgent task.'],
 [8,'reflect','Think through a difficult exchange','Decided to take things slowly.']
]);
options('Routine',[
 [9,'income','Take on extra work','Finished a shift and earned some money.'],
 [10,'duty','Finish an obligation','Finished the work that was waiting.'],
 [11,'social','Make time for friends','Took a break from other responsibilities.'],
 [12,'recover','Set aside time to recover','Took time to rest.']
]);
options('Other people',[
 [13,'loan','Ask for a small loan','Received help and took on a debt.'],
 [14,'lend','Lend someone money','Agreed to be paid back after work.'],
 [15,'repayment','Repay a loan','Settled a debt.'],
 [16,'repaid','Accept repayment','The loan was paid back.'],
 [17,'cover','Cover for someone who needed rest','Helped out and grew closer.'],
 [18,'help','Accept help with a task','Took a break with someone’s help.'],
 [19,'plans','Suggest meeting up','Agreed on a time and place.'],
 [20,'acceptPlans','Accept an invitation','Made time for an outing.'],
 [21,'meeting','Keep an appointment','Caught up in person.'],
 [22,'waited','Wait for someone','They missed each other.'],
 [23,'missed','Honor a conflicting commitment','Couldn’t make a meeting.'],
 [24,'food','Share a snack','Spent a little time together.'],
 [25,'music','Try to remember a melody together','Found something in common.'],
 [26,'news','Catch up on local news','Exchanged neighborhood news.'],
 [27,'work','Work through a problem together','Found a way past a difficult part.'],
 [28,'story','Trade personal stories','Got to know each other better.'],
 [29,'paths','Compare routes','Shared a useful shortcut.'],
 [30,'advice','Ask for a second opinion','Received advice on a project.'],
 [31,'advise','Help with someone’s project','Passed on a practical tip.'],
 [32,'show','Share a finished project','Showed someone what I had accomplished.'],
 [33,'encourage','Recognize an accomplishment','Encouraged someone to keep going.'],
 [34,'practice','Compare techniques','Both learned something useful.'],
 [35,'challenge','Suggest a friendly challenge','Gave each other a reason to practice.'],
 [36,'listen','Make time to listen','Made space for an honest conversation.'],
 [37,'vent','Talk through a difficult day','Someone listened without judging.']
]);
options('Reaching out',[
 [38,'waiting','Check in from the meeting point','Sent directions.'],
 [39,'missedYou','Get back in touch after missing each other','Reached out about what happened.'],
 [40,'followUp','Follow up on a promise or idea','Started a conversation about it.'],
 [41,'concern','Check how someone is doing','Offered support.'],
 [42,'shareNews','Ask about something heard secondhand','Kept the story unconfirmed.'],
 [43,'checkIn','Reconnect after time apart','Got back in touch.'],
 [44,'bond','Act on a relationship decision','Started a conversation.']
]);
options('Your relationship',[
 [45,'askOut','Ask whether the feelings are mutual','Left the choice to you.'],
 [46,'together','Start dating by mutual agreement','Partner choices became available.'],
 [47,'part','Accept the end of the relationship','Withdrew plans for a date and respected the change.'],
 [48,'respect','Respect a request to stay friends','Stopped pursuing a romance.'],
 [49,'distance','Give you space','Put voluntary contact on hold.'],
 [50,'resume','Respect your invitation to talk again','Voluntary contact is possible again.'],
 [51,'date','Think of a date to suggest','Has an idea to ask you about.'],
 [52,'ritual','Make room for a shared routine','Wants to find a little time together.'],
 [53,'future','Consider a future plan together','Wants to hear your thoughts first.'],
 [54,'thoughtful','Think of a small surprise for you','Has a thoughtful gesture in mind.'],
 [55,'reassure','Make time to ask how you feel','Wants to listen without trying to fix everything.'],
 [56,'repair','Consider how to repair a disagreement','Reflected on how to put things right.'],
 [57,'friend','Think of something to do as friends','Has an idea for a casual outing.'],
 [58,'family','Set aside time for family','Would like to check in about home.'],
 [59,'rival','Think of a fair rematch','Wants to propose a friendly competition.'],
 [60,'buddy','Look for a way to help you with a task','Wants to offer practical help.'],
 [61,'interest','Find something you might have in common','Wants to get to know you better.'],
 [62,'space','Leave room for your answer','Decided not to put pressure on you.'],
 [63,'past','Consider what has changed since the breakup','Kept things cordial and gave you space.'],
 [64,'confidence','Keep a confidence to myself','Kept the information private.'],
 [65,'prepare','Prepare to honor a promise','Considered the next step without assuming it was done.'],
 [66,'checkBoundaries','Think about boundaries together','Wants to ask what feels comfortable.'],
 [67,'celebrate','Find a way to share good news','Wants to tell you about a recent success.'],
 [68,'stayClose','Plan a low-key way to stay in touch','Wants to make time to talk.']
]);
options('Your relationship',[
 [69,'agreement','Agree on a relationship question','Reached a mutual decision.'],
 [70,'declined','Respect a refusal','Closed the topic without a penalty.'],
 [71,'deferred','Leave a question for later','Decided to wait.'],
 [72,'counter','Consider a different suggestion','Kept the decision open.']
]);
export const actions=new Map([...Object.values(everyday).map(o=>[o.code,o]),...projectOptions]);
const motives={
 energy:'Needed to recover before doing anything demanding.',
 cash:'Money was running low.',duty:'Had responsibilities to finish.',income:'Wanted to improve their finances.',
 social:'Wanted to make time for someone.',rest:'Wanted a break from routine.',
 role:'It fits their work or a personal interest.',familiar:'Wanted to build on a familiar skill.',
 novel:'Felt like trying something different.',finish:'A project was nearly finished.',retry:'A previous attempt ran into trouble.',
 progress:'Wanted to continue something already in progress.',curious:'Was curious about a new approach.',
 private:'Had a private commitment to consider.',trust:'Felt comfortable with this person.',
 meet:'Had agreed on a time and place.',help:'Someone needed a hand.',loan:'A loan was due.',
 conflict:'Another commitment took priority.',near:'Had a moment together in the same place.',
 shared:'They have something in common.',support:'Noticed someone was having a hard day.',
 boundary:'You set a boundary.',mutual:'You both agreed.',feelings:'Their feelings had grown.',
 patience:'Wanted to let you decide in your own time.',time:'It had been a while since you spoke.',
 close:'Wanted to invest time in your relationship.',tension:'There was still some tension to work through.',
 worry:'Had a reason to be concerned.',promise:'Wanted to follow through on an earlier conversation.',
 invitation:'You chose to hear from them.',success:'Had a recent accomplishment to share.',
 fresh:'Your relationship had just changed.',personal:'It fits the relationship you have now.',
 routine:'Their daily routine made this possible.',reconnect:'Wanted to catch up after time apart.',
 pursuit:'Made time to work toward a personal goal.'
};
const results={
 done:'',start:'Made a start.',advance:'Made progress.',insight:'Found a way forward.',
 snag:'Ran into a problem. Can revise the approach later.',recover:'Resolved the earlier setback.',
 finish:'Completed the project.',ready:'Ready for the final step.'
};
export const reasons=Object.keys(motives),effects=Object.keys(results);
const size=64;
const availableRows=d=>(d?.total||0)-(d?.forgotten||0);
export const decisionLimit=card=>card?.mainCharacter?8192:4096;
export function freshLog(){
 return {version:1,total:0,pages:[],counts:{},places:[],peers:[],skills:{},active:{},finished:0};
}
export function logFor(s,id){return s.people[id].life.decisions??=freshLog();}
const dictionary=(list,word,limit)=>{
 if(!word)return 0;
 const i=list.indexOf(word);
 return i>=0?i+1:list.length<limit?list.push(word):0;
};
// Each page is one immutable string, newest event first. Numeric fields in
// order: minute, action, motive, result, location, person, energy change,
// money change, skill gain, progress, runner-up, eligible count, subject.
const encode=row=>row.map(n=>n.toString(36)).join('.');
const decode=line=>line.split('.').map(n=>parseInt(n,36));
export function recordDecision(s,id,{option,why,outcome='done',place,peer,energy=0,money=0,skill=0,progress=0,alternative=0,available=1,subject=0}){
 const a=typeof option==='string'?everyday[option]:actions.get(option);
 const p=s.people[id],card=s.config.cast[id];
 if(!a||!p?.life||!card||!Object.hasOwn(motives,why)||!Object.hasOwn(results,outcome))throw Error('Unknown decision');
 const d=logFor(s,id);
 const name=place&&s.config.locations?.[place];
 const row=[s.time,a.code,reasons.indexOf(why),effects.indexOf(outcome),
    dictionary(d.places,name,512),dictionary(d.peers,peer,128),energy,money,skill,progress,alternative,available,subject];
 const line=encode(row);
 // Promotion can expand a journal after its oldest pages have already
 // rolled off. Remember that boundary so we can grow from the actual
 // retained pages without inventing entries on restore.
 if(card.mainCharacter&&!d.extended){
    const missing=Math.ceil(availableRows(d)/size)-d.pages.length;
    if(missing)d.discarded=missing;
    d.extended=true;
 }
 if(availableRows(d)%size===0)d.pages.unshift(line);
 else d.pages[0]=line+'|'+d.pages[0];
 d.total++;
 d.counts[a.code]=(d.counts[a.code]||0)+1;
 d.at=s.time;
 // A demotion retains the larger history the character already earned.
 const pages=(d.extended?8192:4096)/size+1;
 if(d.pages.length>pages)d.pages.pop();
 return a.code;
}
// Accepting a proposal appends two ordinary entries. Regenerating the
// answer only needs the old page edges and those two counters, even in a
// main character's full 8,192-decision journal.
const agreementCodes=[everyday.together.code,everyday.agreement.code];
export function markAgreement(p){
 const d=p.life.decisions;
 if(!d)return null;
 const {total,at,extended,discarded,intent,pages}=d;
 return {total,at,extended,discarded,intent,length:pages.length,head:pages[0],tail:pages.at(-1),
    counts:agreementCodes.map(code=>d.counts[code]||0)};
}
export function undoAgreement(p,old){
 const d=p.life.decisions;
 if(!old){delete p.life.decisions;return;}
 const pages=Math.ceil(availableRows(d)/size);
 d.total=old.total;
 const added=pages-Math.ceil(availableRows(d)/size);
 if(added)d.pages.shift();
 if(d.pages.length<old.length)d.pages.push(old.tail);
 if(old.length)d.pages[0]=old.head;
 for(const prop of ['at','extended','discarded','intent']){
    if(old[prop]!=null)d[prop]=old[prop];else delete d[prop];
 }
 agreementCodes.forEach((code,i)=>{
    if(old.counts[i])d.counts[code]=old.counts[i];else delete d.counts[code];
 });
}
export function retained(d){
 return Math.min(availableRows(d)-(d?.discarded||0)*size,d?.extended?8192:4096);
}
function* records(d,limit){
 let left=Math.min(limit,retained(d));
 if(!left)return;
 for(const page of d.pages)for(const line of page.split('|')){
   yield decode(line);
   if(!--left)return;
 }
}
// Drop only the expired detail. Lifetime totals, skills, current goals
// and reasons still in force remain part of the person's sheet.
export function forgetDecisionsBefore(d,cutoff){
 if(!d?.pages?.length)return;
 const oldest=d.pages.at(-1).split('|').at(-1);
 if(parseInt(oldest.split('.')[0],36)>=cutoff)return;
 const lines=[];
 for(const page of d.pages){
   for(const line of page.split('|')){
     if(parseInt(line.split('.')[0],36)<cutoff||lines.length>=retained(d))break;
     lines.push(line);
   }
 }
 d.pages=[];delete d.discarded;
 d.forgotten=d.total-lines.length;
 if(!d.forgotten)delete d.forgotten;
 for(let i=0;i<lines.length;){
   const n=i?size:(lines.length-1)%size+1;
   d.pages.push(lines.slice(i,i+n).join('|'));i+=n;
 }
}
export function recentCodes(d,n=8){
 return Array.from(records(d,n),row=>row[1]);
}
export function* decisionHistory(s,id,limit=Infinity){
 const d=s.people[id]?.life?.decisions;
 for(const [time,code,reason,outcome,where,who,energy,money,skill,progress,alternative,available,subject] of records(d,limit)){
   const a=actions.get(code);
   const peer=d.peers[who-1],person=peer&&s.config.cast[peer]?.name;
   const topic=projectById.get(subject)?.topic;
   yield {time,when:dayTime(time),code,group:a.group||'Personal projects',title:a.action,
    field:a.name,topic,location:d.places[where-1],peer,person,reason:motives[reasons[reason]],
    result:results[effects[outcome]]||a.outcome,energy,money,skill,progress,
    alternative:actions.get(alternative)?.action,available,completed:effects[outcome]==='finish'};
 }
}
export function validateDecisions(s,id,d,valid){
 if(d==null)return;
 const map=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const num=(n,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const past=n=>num(n,s.time);
 const codes=x=>Array.isArray(x)&&x.every(a=>Number.isSafeInteger(a)&&actions.has(a));
 valid(map(d)&&d.version===1&&num(d.total)&&num(d.finished,d.total)&&map(d.counts)&&map(d.skills)&&map(d.active));
 valid(d.forgotten==null||num(d.forgotten,d.total,1));
 const filled=Math.ceil(availableRows(d)/size);
 valid(d.discarded==null||d.extended===true&&num(d.discarded,filled-65,1));
 valid((d.extended==null||d.extended===true)&&Array.isArray(d.pages)&&d.pages.length===Math.min(filled-(d.discarded||0),(d.extended?8192:4096)/size+1));
 valid(Array.isArray(d.places)&&d.places.length<=512&&d.places.every(x=>typeof x==='string'&&x.length<=140));
 valid(Array.isArray(d.peers)&&d.peers.length<=128&&d.peers.every(k=>Object.hasOwn(s.people,k)&&k!==id));
 let sum=0;
 for(const [code,n] of Object.entries(d.counts)){
    valid(String(+code)===code&&actions.has(+code)&&num(n,d.total,1));sum+=n;
 }
 valid(sum===d.total);
 valid(Object.entries(d.skills).every(([key,v])=>String(+key)===key&&fields.some(f=>f.id===+key)&&num(v,9999)));
 valid(Object.keys(d.active).length<=6&&Object.entries(d.active).every(([k,r])=>
    String(+k)===k&&projectById.has(+k)&&map(r)&&num(r.step,5,1)&&past(r.time)&&typeof r.snag==='boolean'));
 valid(d.total?past(d.at):d.at==null);
 for(const k of ['soloAt','completedAt','budgetAt','socialAt','bondAt'])if(d[k]!=null)valid(past(d[k]));
 if(d.latest!=null)valid(projectById.has(d.latest)&&past(d.completedAt));
 if(d.intent!=null)valid(map(d.intent)&&codes([d.intent.code])&&d.intent.code>=51&&d.intent.code<=68&&past(d.intent.at));
 const counts={};let last=s.time;
 let first=true;
 for(const [i,page] of d.pages.entries()){
   valid(typeof page==='string'&&page.length<=size*116);
   const lines=page.split('|');
   valid(lines.length===(i?size:(availableRows(d)-1)%size+1));
   for(const line of lines){
     valid(/^[a-z0-9.-]{1,115}$/.test(line));
     const row=decode(line);
     valid(row.length===13&&encode(row)===line&&row.every(Number.isSafeInteger));
     const [time,code,why,outcome,where,who,energy,money,skill,step,alt,count,subject]=row;
     valid(num(time,last)&&actions.has(code)&&reasons[why]&&effects[outcome]&&num(where,d.places.length)&&num(who,d.peers.length));
     if(first){valid(time===d.at);first=false;}
     valid(num(energy,100,-100)&&num(money,100,-100)&&num(skill,100)&&num(step,5)&&
       (alt===0||actions.has(alt)&&alt!==code)&&num(count,actions.size,1)&&(!subject||projectById.has(subject)));
     counts[code]=(counts[code]||0)+1;
     valid(counts[code]<=d.counts[code]);
     last=time;
   }
 }
}

