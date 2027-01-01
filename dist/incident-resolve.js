// Stakes belong to the simulation. A role can react to a die or choose
// to relent. No model output can move money, deal damage or roll a check.
import {add,memory,present,advance} from './world.js';
import {endIncident} from './incidents.js';
import {markMove,hasMove,seenMove,stagePart,witnessesHere,onlooker} from './incident-cast.js';
import {incidentPolicy} from './group-talk.js';
import {labelFor} from './connections.js';
import {storyFor} from './incident-stories.js';
import {incidentKinds} from './incident-catalog.js';

const challenge={gentle:8,normal:12,hard:16};
const payoffs={
 dash:'The route stays clear long enough to get out of reach.',
 disarm:'The weapon clatters to the ground and slides out of reach.',
 intercept:'The advance stops. The path behind the confrontation is clear again.',
 rescue:'An answer comes from nearby. Help reaches the scene and takes over.',
 accept:'The two sides separate without another demand.',
 bargain:'The other side accepts the offer to stand down.',
 bluff:'The bluff buys enough time to make a choice.',
 decoy:'For an instant, attention is elsewhere. The way out is clear.',
 call:'An answer carries back. Someone is on the way.',
 plan:'The opening is yours, for a few moments.'
};
const misses={
 dash:'The gap closes before you can get clear. There’s still room to back up.',
 disarm:'The weapon stays in their hand. The distance between you has closed.',
 intercept:'They pull free. A moment later you’re facing each other again.',
 bargain:'The offer hangs unanswered. Their attention shifts toward a way out.',
 bluff:'A skeptical look. The story hasn’t convinced them.',
 decoy:'Their eyes stay on you. The distraction hasn’t worked.',
 call:'The call goes unanswered. There’s a pause before the noise starts up again.',
 plan:'The opening closes too quickly. There’s time to change approach.'
};
const tryAgain={
 dash:'The way out is still blocked. Another route might work.',
 disarm:'They keep hold of the weapon and move out of reach.',
 intercept:'They twist aside and keep their footing.',
 bargain:'The pause stretches out. The answer is still no.',
 bluff:'They shake their head at the story.',
 decoy:'They look right past the diversion.',
 call:'There’s still no answer.',
 plan:'The situation shifts before the plan can take hold.'
};
const nextDetail={
 knife:'The robber keeps glancing at the space behind them. They’re leaving themselves a way out.',
 elevator:'The lift number is stamped on the small plate below the speaker.',
 outage:'The light nearest the floor stays on between flickers.',
 animal:'The tag swings into view when the dog turns toward the whistle.',
 storm:'The wind dies down for a breath, then rain lashes the street again.',
 extortion:'A pen mark runs through the second date.',
 rift:'The interval between flashes is getting longer.',
 lost:'Another thread catches the light just beyond the first.'
};
const visible=(s,description,here)=>{
 const x=s.incident;
 if(!description)return;
 x.latest=description.slice(0,300);
 add(s,'narrator',description,{literal:true});
 for(const id of here)memory(s,id,description,'witnessed',x.place);
};
function closeOut(s,move,description,result='resolved',duration=1){
 const x=s.incident,here=present(s),id=x.actor;
 if(id&&['disarm','bargain'].includes(move))stagePart(s,id,move==='disarm'?'disarm':'end',here);
 const other=x.live?.cover&&here.includes(x.live.cover)?x.live.cover:witnessesHere(s,here)[0];
 if(other&&['bargain','solve','accept','rescue','disarm','intercept'].includes(move))
   stagePart(s,other,'ease',here);
 endIncident(s,result,description,here);
 advance(s,duration);
 return {closed:true};
}
function resolution(s,move){
 const x=s.incident,code=move.code;
 const custom=move.plan;
 const solution=x.solution||(!x.adapted&&(incidentKinds[x.kind].exit||incidentKinds[x.kind].outcome));
 if(code==='plan'){
    const goal=custom.goal;
    const result=custom.success||(goal==='resolve'?solution||'The immediate trouble is over.':goal==='escape'?payoffs.dash:payoffs.plan);
    if(goal!=='edge')return closeOut(s,code,result,goal==='escape'?'escaped':'resolved');
    x.advantage=3;return {why:'watch',detail:result};
 }
 if(code==='bargain'||code==='solve')return closeOut(s,code,solution||payoffs[code]||'The problem is settled.');
 if(code==='dash')return closeOut(s,code,payoffs[code],'escaped');
 if(code==='disarm'||code==='intercept'){
    if(!x.actor)return closeOut(s,code,payoffs[code]);
    markMove(x,code==='disarm'?'disarmed':'stopped');
    if(code==='disarm'&&s.physical?.poses?.[x.actor])delete s.physical.poses[x.actor].holding;
 }
 x.advantage=3;
 if(code==='call')markMove(x,'aid');
 return {why:code,detail:payoffs[code]};
}
export function incidentBonus(s,code,here=present(s)){
 const x=s.incident,helper=x.live?.helper;
 const aid=!!seenMove(s,'aid')||hasMove(x,'aid');
 const support=aid||helper&&here.includes(helper)&&s.people[helper].anger<22||!!seenMove(s,'guard');
 const bonus=support&&['dash','flee','defend','help','intercept','solve','try','plan','bargain','talk'].includes(code)?2:0;
 const calm=hasMove(x,'ease')&&!hasMove(x,'push')&&['talk','bargain'].includes(code)?2:0;
 const room=(hasMove(x,'space')||seenMove(s,'gap'))&&['dash','flee'].includes(code)?2:0;
 return bonus+calm+room;
}
export function resolveMove(s,move,to,check,random){
 const x=s.incident,t=storyFor(x),v=x.live,here=present(s);
 const {code,skill,ally,plan}=move,repeat=hasMove(x,code);
 const castReply=s.usingModel&&['two','three'].includes(incidentPolicy());
 if(code==='private')return {why:'reply'};
 v.round++;v.last=code;
 // A request for help isn't evidence of a placed call. Only a public
 // player call or a delivered character action can establish that.
 if(code!=='aid')markMove(x,code);
 if(code==='accept')return closeOut(s,code,payoffs[code]);
 if(code==='rescue')return closeOut(s,code,x.role?payoffs[code]:x.solution||incidentKinds[x.kind].outcome,'resolved',3);
 let why=code,detail,aside;
 if(skill){
    const bonus=1+x.advantage+incidentBonus(s,code,here)+Math.min(4,(x.failed||0)*2);
    x.attempts++;
    const ok=check(s,skill,bonus,challenge[x.pressure],random);
    x.advantage=0;
    if(!ok){
       x.failed=(x.failed||0)+1;
       const miss=plan?.miss||(code==='solve'?t.miss:(x.failed===1?misses:tryAgain)[code]);
       if(x.failed>=3)return closeOut(s,'interrupted',x.setback||plan?.miss||(x.role?
          'Approaching voices break up the confrontation. It ends without an agreement.':
          'More people arrive to take over. The problem is still unresolved.'),'interrupted');
       detail=miss;why='miss';
    }else{
       const result=resolution(s,move);
       if(result.closed)return result;
       ({why,detail}=result);
    }
 }else if(code==='read'){
    x.advantage=3;
    detail=repeat&&!x.adapted&&nextDetail[x.kind]||t.detail;
    if(x.latest===detail)detail=x.role?'The pause stretches on. Their attention is fixed on you.':t.miss;
 }else if(code==='shield'){
    v.cover=ally;
    x.advantage=Math.max(2,x.advantage);
    detail=labelFor(s,ally)+' has space to move behind you.';
 }else if(code==='aid'||code==='signal'){
    if(!castReply&&x.actor&&to===ally&&code==='aid'){
       stagePart(s,x.actor,'overheard',here);aside=x.actor;
    }
    if(!castReply&&to!==ally&&here.includes(ally)){
       stagePart(s,ally,code,here);
       aside=ally;
       if(responseReady(s,ally))v.helper=ally;
    }
 }else if(code==='push'){
    x.advantage=0;
 }else if(code==='space'||code==='hands'){
    if(!repeat)x.advantage=Math.max(1,x.advantage);
 }else if(code==='wait'&&!x.role){
    detail=repeat?t.miss:t.change;
 }
 if(!x.actor&&!to&&!detail){
    // A lone player still sees the environment progress, without making
    // up a companion, deciding their action or spending a model call.
    if(!x.role)detail=v.round===1?t.detail:v.round%2?t.miss:t.change;
    else detail=v.round===1?t.detail:'The confrontation continues. There’s still time to respond.';
 }
 if(detail)visible(s,detail,here);
 if(!castReply&&!aside&&!['aid','signal','call'].includes(code)&&!s.phone?.active&&
      (['miss','shield','disarm','intercept'].includes(why)||!repeat&&(why==='ease'||why==='push'))){
    aside=onlooker(s,why,to,here,ally);
 }
 return {why,detail,aside,ally};
}
function responseReady(s,id){
 const p=s.people[id];return p&&!p.spaceRequested&&p.anger<22;
}
