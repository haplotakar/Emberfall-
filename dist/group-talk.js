import {publicPerformance} from './memory.js';
import {areaKey,farewell} from './rooms.js';
import {labelFor} from './connections.js';
import {present} from './world.js';
import {seedOf} from './names.js';
import {audible} from './performance.js';
import {addressed,publicGroup,aside,volunteers} from './room-voices.js';

// A paid allowance is a device preference. Never obtain it from an imported
// scene or from the free built-in setting. Incident permissions stay separate.
export const policies={ask:'Ask before another reply',two:'Up to 2 replies',three:'Up to 3 replies',solo:'One reply only'};
export const roomPolicies={...policies,four:'Up to 4 replies'};
const limits={solo:1,ask:1,two:2,three:3,four:4};
const key=ai=>'dialogue.room.'+(ai?'model':'builtin');
function read(ai){
 try{
   const value=globalThis.localStorage?.getItem(key(ai));
   if(Object.hasOwn(roomPolicies,value))return value;
 }catch{}
 return ai?'ask':'three';
}
const settings={true:read(true),false:read(false)};
export const groupPolicy=(ai=true)=>settings[!!ai];
export function setGroupPolicy(mode,ai=true){
 if(!Object.hasOwn(roomPolicies,mode))throw Error('Choose a group reply setting.');
 settings[!!ai]=mode;
 try{globalThis.localStorage?.setItem(key(ai),mode);return true;}catch{return false;}
}
let incidentMode='ask';
export const incidentPolicy=()=>incidentMode;
export function setIncidentPolicy(mode){
 if(!Object.hasOwn(policies,mode))throw Error('Choose how many people can respond to an incident.');
 incidentMode=mode;
}
export function roomLabel(ai){
 const mode=groupPolicy(ai);
 return 'Room · '+(mode==='ask'?'Ask':mode==='solo'?'Solo':'Auto '+limits[mode]);
}
export function startGroup(s,r,spoken,invited){
 if(!r||r.channel||r.quiet||r.shown||r.fixed||r.initiative||r.departed||r.playerPlan||r.datingRequest||r.relay||
    r.witnesses.length<2||s.trip||s.invite||!r.input||farewell(r.input)||aside(r.input)||groupPolicy(!!s.usingModel)==='solo')return;
 if(!spoken)return;
 const names=invited||addressed(s,'player',r.witnesses,spoken);
 const wide=publicGroup.test(spoken);
 if(names.length===1&&!wide)return;
 const direct=names.length>1&&names.includes(r.id);
 const waiting=(direct?names:r.witnesses).filter(id=>id!==r.id);
 if(!waiting.length)return;
 r.circle={at:s.time,turn:s.turn,place:s.place,room:areaKey(s),first:r.id,waiting,
    direct:direct||wide,wide,names,spoken,ai:!!s.usingModel,original:r.input.slice(0,2500),audience:r.witnesses.slice(),lines:[]};
 r.exchange={addressedTogether:direct||wide,others:waiting.slice(0,8).map(id=>labelFor(s,id)),
    role:'Speak for yourself. Leave the others room to answer in their own voices.'};
}
// A delayed response must still belong to this turn and this exact room.
// A new arrival cannot join a conversation they didn't witness.
export function availableGroup(s,here=present(s)){
 const r=s.lastReply,g=r?.circle,row=r&&s.log[r.index];
 if(!g||(g.incidentTag?incidentMode==='solo'||g.incidentTag!==s.incident?.live?.tag:groupPolicy(g.ai)==='solo')||s.pending||s.pendingCheck||s.invite||s.trip||s.phone?.active||r.channel||r.quiet||
    r.retryNext||r.follow||!row?.text||row.channel||row.delivery||row.who!==r.id||g.turn!==s.turn||
    s.time-g.at>15||s.place!==g.place||areaKey(s)!==g.room||!here.includes(r.id)||g.lines.length>=(g.incidentTag?2:3))return [];
 const eligible=id=>g.audience.includes(id)&&r.witnesses.includes(id)&&here.includes(id)&&id!==r.id;
 const waiting=g.waiting.filter(eligible);
 const line=audible(row);
 if(!g.incidentTag&&aside(row.text))return [];
 // Older on-device turns and incident turns have already chosen their queue.
 const choices=g.spoken?volunteers(s,g,r.id,line,waiting):waiting;
 if(!choices.length&&g.lines.length===1&&eligible(g.first)&&!s.people[g.first].spaceRequested&&s.people[g.first].life.energy>=12&&
    (/[?？]/.test(line)||addressed(s,r.id,g.audience,line).includes(g.first)))choices.push(g.first);
 return choices;
}
export function automaticSpeaker(s){
 const g=s.lastReply?.circle;
 if(!g||globalThis.document?.hidden)return;
 const mode=g.incidentTag?incidentMode:groupPolicy(g.ai);
 if(g.lines.length+1>=limits[mode])return;
 return availableGroup(s)[0];
}
export function takeFloor(s,id){
 const here=present(s);
 if(!availableGroup(s,here).includes(id))throw Error('That conversation has moved on.');
 const r=s.lastReply,g=r.circle;
 const row=s.log[r.index];
 const lines=[...g.lines,{who:r.id,words:publicPerformance(s,row).slice(-640)}];
 const exchange={heard:lines.map(x=>({speaker:labelFor(s,x.who),line:x.words})),addressedTogether:g.direct,original:g.original,
    role:id===g.first?'Respond to the person who just spoke. No new player line.':
      g.direct?'Give your own answer to the group. You may disagree or build on the last reply.':
       'Join the conversation in your own voice. You can address the last speaker or respond to the player.'};
 const audience=g.audience.filter(w=>r.witnesses.includes(w)&&here.includes(w));
 return {circle:{...g,lines,audience,waiting:g.waiting.filter(w=>w!==id)},exchange};
}
export function groupLine(s,id,exchange){
 const speaker=exchange.heard.at(-1).speaker,card=s.config.cast[id];
 const answer=exchange.heard.at(-1).line;
 const food=/\b(dinner|supper|eat|lunch|breakfast|food|noodles|ramen|pizza|curry|pasta)\b/i.test(exchange.original);
 const modern=['modern','arcane'].includes(s.config.preset);
 const options=/\bpizza\b/i.test(exchange.original)?[
    'Can we get the mushrooms on just one half?',
    'I’ll split a thin crust with you, '+speaker+'.',
    'I’ll get the plates. Save me a corner piece.',
    'My vote’s for extra cheese. I can cover the difference.'
 ]:food?[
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
 const choice=options.slice(index).concat(options.slice(0,index)).find(t=>!exchange.heard.some(x=>x.line.includes(t)));
 return '“'+(choice||options[index])+'”';
}
