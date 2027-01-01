import {present,advance,exchangeMemory,playerMemory} from './world.js';
import {areaKey} from './rooms.js';
import {labelFor} from './connections.js';
import {answer,dialoguePrompt} from './dialogue.js';
import {inDanger,incidentMove,tryIncident} from './incidents.js';
import {liveScene,markMove,builtInPart,played,witnessesHere,seenMove} from './incident-cast.js';
import {aside,listener,readAction,spokenMoves,answerCallOffer} from './incident-intents.js';
import {resolveMove} from './incident-resolve.js';
import {aidIntent,rememberCall,waitingForSignal} from './incident-aid.js';
import {takeFloor,incidentPolicy} from './group-talk.js';

const direction={
 start:'Open this confrontation in your own voice. Act on the opening now. Do not repeat the narration or imagine a player response.',
 cue:'Take a short turn of your own, picking up the last visible action or remark. The player has made no new move.',
 miss:'The attempted move didn’t work. Respond to that setback. Do not treat it as a success.',
 read:'The player is studying what is happening. Choose a telling detail, motion or remark.',
 shield:'Someone is being shielded. Respond to the change in position.',
 hands:'Respond to the visible gesture. Do not assume surrender, payment or consent.',
 space:'Respect the space they have just put between you.',
 ease:'Consider whether to ease off, ask for a guarantee, or hold your ground. The situation is still open.',
 push:'Respond to the provocation in character. You can retreat or refuse.',
 offer:'An offer or question about money is not a transfer. Negotiate or answer concretely. Do not narrate an exchange of items.',
 signal:'You noticed a signal. Decide whether to act on it. Do not imply that anyone can read minds.',
 aid:'Decide how you respond to being asked for help. You can act, hesitate or decline. Show what you do.',
 wait:'The player has paused. You can press your point or take a visible action. Do not invent a player reply.',
 private:'This is a private aside. Keep it discreet. No one else heard it.',
 disarm:'The weapon has already been knocked out of reach. Decide what you say or do now, empty-handed. You cannot use it again.',
 intercept:'The advance has been stopped. React to being held back. The player has not chosen what happens next.',
 call:'Someone has been called for help. They have not arrived yet.',
 decoy:'Something diverted attention for a moment. Respect that opening.',
 improvise:'Respond to the specific words and physical details. The player can try an unexpected solution. Do not force them back to a list of options.'
};
function inviteCast(s,r,already,preferred){
 const x=s.incident;
 if(r.quiet||r.initiative||r.witnesses.length<2||incidentPolicy()==='solo')return;
 const waiting=[...new Set([preferred,x.actor,...witnessesHere(s,r.witnesses)])].filter(id=>id&&id!==already&&id!==r.id&&r.witnesses.includes(id));
 if(!waiting.length)return;
 r.circle={at:s.time,turn:s.turn,place:s.place,room:areaKey(s),first:r.id,waiting:waiting.slice(0,2),
    direct:true,incidentTag:r.incidentTag,original:r.input.slice(0,700),audience:r.witnesses.slice(),lines:[]};
 r.exchange={others:waiting.slice(0,2).map(id=>labelFor(s,id)),role:'Play only your own immediate reaction. Other people decide independently what to say or do.'};
}
function reaction(s,requests,id,input,why,{action=false,quiet=false,initiative=false,aside:already,detail,group,audience,preferred,help}={}){
 if(!id||!present(s).includes(id))return;
 const v=liveScene(s);
 const performance=!requests.viaModel?builtInPart(s,id,input,why,0,help):null;
 answer(s,id,input,performance?.text||'',requests,{incidentTag:v.tag,performance,side:true,
    initiative,action,quiet,audience,motivation:initiative?direction[why]:undefined});
 const r=requests.at(-1);
 if(group){
   r.exchange={...group.exchange,role:'You saw and heard the last turn here. Follow it with your own words, movement or both. You can respond directly to another person.'};
   r.circle=group.circle;
 }else inviteCast(s,r,already,preferred);
 if(detail)r.outcome=detail;
 if(help)r.helpRequest=help;
 r.sceneBeat=why;
 r.sceneCue=quiet?direction.private:direction[why]||direction.improvise;
 r.prompt=dialoguePrompt(s,r);
 played(s,id);
 return r;
}
export function openWithModel(s){
 const id=s.incident?.actor||witnessesHere(s)[0];
 if(!id||!inDanger(s))throw Error('There’s nobody here to take an opening turn.');
 const requests=[];
 Object.defineProperty(requests,'viaModel',{value:true});
 reaction(s,requests,id,'','start',{initiative:true});
 return requests;
}
export function characterBeat(s,lead,requests){
 if(!inDanger(s)||s.phone?.active||s.invite||s.pending||s.pendingCheck||!present(s).includes(lead.id))
   throw Error('That character is no longer in this scene.');
 const group=lead.group?takeFloor(s,lead.id):null;
 if(group&&group.circle.incidentTag!==s.incident.live?.tag)throw Error('That moment has passed.');
 if(!group)s.turn++;
 reaction(s,requests,lead.id,'',seenMove(s,'yield')&&lead.id===s.incident.actor?'surrender':'cue',{initiative:true,group});
 if(!group)advance(s,1);
}
export function incidentTurn(s,{parsed,target,incident,payment,customMove,raw},requests,check,random){
 const x=s.incident,here=present(s);
 const follow=!incident&&!customMove&&answerCallOffer(s,parsed,target);
 const {visible}=parsed,quiet=aside(visible)||!!follow?.quiet,action=!!parsed.actions.length;
 const to=follow?.id||listener(s,parsed,target);
 if(follow&&s.log.at(-1)?.who==='you')s.log.at(-1).target=to;
 const audience=quiet?here.filter(id=>id===to):here;
 const v=liveScene(s);
 const quick=incident||!/\b(?:if|without|unless|while|before|after|might|consider|instead|as if|and|but)\b/.test(raw);
 const choice=!customMove&&!quiet&&action&&quick&&incidentMove(s,raw,incident);
 // Keep a classic declared check, but don’t conclude the whole scene when
 // the player is asking a question during a tentative gesture.
 const decision=choice&&(incident||choice.code==='reason'||!parsed.spoken.length||
    !parsed.spoken.join(' ').includes('?')&&!/\b(?:try|attempt|start|begin)\b/.test(raw))?choice:null;
 const move=decision?null:follow&&quiet?{code:'private'}:readAction(s,parsed,to,customMove,follow?.intent);
 const input=visible.slice(0,520);
 for(const id of audience){
    const verb=parsed.spoken.length?'said':'acted';
    if(to)exchangeMemory(s,id,input,{id:to,witnesses:audience,place:s.place,quiet,incidentTag:v.tag},verb);
    else playerMemory(s,id,verb,input,'witnessed',s.place);
 }
 if(decision){
   // Also accepts pending checks made by 0.3.22. No extra request for an
   // explicit quick check, even if a general dialogue model is connected.
   v.round++;v.last=decision.code;markMove(x,decision.code==='reason'?'read':decision.code);
   tryIncident(s,decision,check,random,payment,!incident&&!!to);
   if(x!==s.incident||incident)return;
   if(to)reaction(s,requests,to,visible,decision.code==='reason'?'read':'miss',
     {action,quiet,detail:x.latest,audience});
   return;
 }
 const help=to&&to!==x.actor?(follow?.intent||aidIntent(parsed.spoken.join(' '),waitingForSignal(x,to))||
    (move.ally===to&&['signal','aid'].includes(move.code)?aidIntent(parsed.actions.join(' ')):undefined)):undefined;
 rememberCall(x,to,audience,help);
 const result=resolveMove(s,move,to,check,random);
 if(result.closed)return;
 const words=spokenMoves(s,parsed,to);
 for(const code of words)markMove(x,code);
 if(words.includes('push'))x.advantage=0;
 const speaker=to||x.actor;
 let why=move.ally&&speaker!==move.ally&&['aid','signal'].includes(result.why)?'watch':result.why;
 if(!move.skill&&words.length)why=['push','offer','ease','listen'].find(k=>words.includes(k))||why;
 if(speaker)reaction(s,requests,speaker,visible,why,{action,quiet,audience,aside:result.aside,detail:result.detail,preferred:result.ally,help});
 advance(s,1);
}
