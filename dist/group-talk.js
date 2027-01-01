import {publicPerformance} from './memory.js';
import {areaKey,farewell} from './rooms.js';
import {labelFor} from './connections.js';
import {present} from './world.js';
import {seedOf} from './names.js';

// Default to an explicit tap. Automatic model calls are a session grant,
// never a property restored from a scene or a downloaded character card.
let policy='ask',incidentMode='ask';
export const incidentPolicy=()=>incidentMode;
export function setIncidentPolicy(mode){
 if(!Object.hasOwn(policies,mode))throw Error('Choose how many people can respond to an incident.');
 incidentMode=mode;
}
export const groupPolicy=()=>policy;
export const policies={ask:'Ask me before another reply',two:'Up to 2 speakers',three:'Up to 3 replies',solo:'One speaker only'};
export function setGroupPolicy(mode){
 if(!Object.hasOwn(policies,mode))throw Error('Choose a group reply setting.');
 policy=mode;
}
const words=t=>String(t).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function addressed(cfg,ids,spoken){
 // Only accept names in a direct address. "Kaede, does Jin like it?"
 // refers to Jin, while "Kaede and Jin, do you like it?" addresses both.
 const choices=new Map();
 for(const id of ids){
    const name=words(cfg.cast[id].name);
    for(const token of new Set([name,name.split(' ')[0]])){
       if(token)choices.set(token,choices.has(token)?null:id);
    }
 }
 let prefix=words(spoken).replace(/^(?:hey|hi|hello|okay|so|listen|excuse me|well) /,'');
 const list=[...choices].filter(([,id])=>id).sort(([a],[b])=>b.length-a.length);
 const result=[];
 for(let i=0;i<4;i++){
    const hit=list.find(([key])=>prefix===key||prefix.startsWith(key+' '));
    if(!hit)break;
    if(!result.includes(hit[1]))result.push(hit[1]);
    prefix=prefix.slice(hit[0].length).trim().replace(/^(?:and|or|plus) /,'');
 }
 return result;
}
const publicGroup=/\b(?:you (?:two|both|guys|all|three)|both of you|all of you|anyone (?:else|here|want)|everyone|everybody|all together|what do (?:we|you all) think|you lot|y'all|each of you)\b/i;
const secret=/\b(?:secret|password|keep this|between us|don.t tell|alone|confess|whisper|in private|just you)\b/i;
export function startGroup(s,r){
 if(!r||r.channel||r.quiet||r.shown||r.fixed||r.initiative||r.departed||r.playerPlan||r.datingRequest||
    r.witnesses.length<2||s.trip||s.invite||!r.input||farewell(r.input)||secret.test(r.input)||policy==='solo')return;
 const spoken=r.action&&!r.input.includes('*')?'':r.input.replace(/\*[^*]*\*/g,' ').trim();
 if(!spoken)return;
 const names=addressed(s.config,r.witnesses,spoken);
 const plural=publicGroup.test(spoken);
 const direct=names.length>1&&names.includes(r.id);
 const invited=direct?names:r.witnesses;
 const fitted=invited.filter(id=>id!==r.id&&s.config.cast[id]).map(id=>{
    const p=s.people[id],c=s.config.cast[id];
    const interest=words(c.interest).split(' ').some(w=>w.length>4&&words(spoken).split(' ').includes(w));
    const familiar=p.castTies?.[r.id]||p.life?.contacts?.[r.id]?.bond>=45;
    // A passing stranger cannot interrupt an ordinary one-to-one turn.
    if(!direct&&!plural&&(!interest||!familiar||!p.met||p.anger>=15||p.spaceRequested))return;
    if(!direct&&(p.spaceRequested||p.life?.energy<12))return;
    const score=(interest?45:0)+(familiar?16:0)+(c.goal==='social'?8:0)+(p.trust||0)/8+seedOf(id+':'+s.turn)%9;
    return {id,score};
 }).filter(Boolean);
 if(!fitted.length)return;
 if(!direct)fitted.sort((a,b)=>b.score-a.score);
 const others=fitted.slice(0,2).map(c=>c.id);
 r.circle={at:s.time,turn:s.turn,place:s.place,room:areaKey(s),first:r.id,waiting:others,
    direct:!!(direct||plural),original:r.input.slice(0,700),audience:r.witnesses.slice(),lines:[]};
 r.exchange={addressedTogether:direct||plural,others:others.map(id=>labelFor(s,id)),role:'You speak first. Leave the others room to answer for themselves.'};
}
// Only a completed, public reply in the original room can lead to another
// speaker. Re-check a bystander's location on each tap and on auto play.
export function availableGroup(s,here=present(s)){
 const r=s.lastReply,g=r?.circle,row=r&&s.log[r.index];
 if(!g||(g.incidentTag?incidentMode==='solo'||g.incidentTag!==s.incident?.live?.tag:policy==='solo')||s.pending||s.pendingCheck||s.invite||s.trip||s.phone?.active||r.channel||r.quiet||
    r.retryNext||r.follow||!row?.text||row.channel||row.delivery||row.who!==r.id||g.turn!==s.turn||
    s.time-g.at>15||s.place!==g.place||areaKey(s)!==g.room||!here.includes(r.id)||g.lines.length>=2)return [];
 const choices=g.waiting.filter(id=>g.audience.includes(id)&&r.witnesses.includes(id)&&here.includes(id)&&id!==r.id);
 if(!choices.length&&g.lines.length===1&&here.includes(g.first)&&g.first!==r.id&&
    (/[?？]/.test(row.text)||words(row.text).includes(words(s.config.cast[g.first].name))))choices.push(g.first);
 return choices;
}
export function automaticSpeaker(s){
 const r=s.lastReply,g=r?.circle;
 const mode=g?.incidentTag?incidentMode:policy;
 if(mode!=='two'&&mode!=='three')return;
 if(!g||!g.direct||g.lines.length>=(mode==='three'?2:1)||globalThis.document?.hidden)return;
 return availableGroup(s)[0];
}
export function takeFloor(s,id){
 if(!availableGroup(s).includes(id))throw Error('That conversation has moved on.');
 const r=s.lastReply,g=r.circle;
 const row=s.log[r.index];
 const lines=[...g.lines,{who:r.id,words:(g.incidentTag?publicPerformance(s,row):row.text).slice(-520)}];
 const exchange={heard:lines.map(x=>({speaker:labelFor(s,x.who),line:x.words})),addressedTogether:g.direct,original:g.original,
    role:id===g.first?'Respond to the person who just spoke. No new player line.':
      g.direct?'Give your own answer to the group. You may disagree or build on the last reply.':
       'Join in briefly because this touches your own experience. You can make an aside to the previous speaker.'};
 return {circle:{...g,lines,waiting:g.waiting.filter(w=>w!==id)},exchange};
}
export function groupLine(s,id,exchange){
 const speaker=exchange.heard.at(-1).speaker,card=s.config.cast[id];
 const answer=exchange.heard.at(-1).line;
 const food=/\b(dinner|supper|eat|lunch|breakfast|food|noodles|ramen)\b/i.test(exchange.original);
 const modern=['modern','arcane'].includes(s.config.preset);
 const options=food?[
    'Something hot. '+(modern?'Curry':'Stew')+', maybe? I skipped lunch.',
    'I’ll come if we split a dessert. '+speaker+', you in?',
    'Could we get a table outside? It’s a nice evening.',
    (modern?'Ramen':'Bread and soup')+' for me. I know a place near here.'
 ]:/\bwhat (?:do you|did you)|\bthink\b/i.test(exchange.original)?[
    'I’m still thinking it over. '+speaker+', what made you decide?',
    'Can we try it once before we decide?',
    'I see it a little differently. What if it goes wrong?',
    'I want to know what happens next.'
 ]:['Wait, '+speaker+'. Give me a second to catch up.','I had a different idea. Hear me out?','I can help if you want company.','Let me think about that.'];
 const index=seedOf(id+':'+card.style+':'+s.turn+':'+answer)%options.length;
 return '“'+options[index]+'”';
}
