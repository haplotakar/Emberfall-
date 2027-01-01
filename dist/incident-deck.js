import {$,btn,ib,esc,sel,field,toast,close} from './ui.js';
import {shortName,hasMove,seenMove,witnessesHere} from './incident-cast.js';
import {incidentDrafts,skills,approaches,validPlan} from './incident-intents.js';
import {inDanger,incidentActions} from './incidents.js';
import {incidentKinds} from './incident-catalog.js';
import {formatMoney,localAmount,moneyInfo} from './regions.js';
import {parseAmount} from './finance.js';
import {present} from './world.js';
import {labelFor} from './connections.js';
import {availableGroup,incidentPolicy} from './group-talk.js';

// This choice belongs to the draft, not the saved world. A pending die
// holds an immutable copy and restores the controls on cancellation.
const plans=new WeakMap(),tabs=new WeakMap();
const active=s=>s&&inDanger(s)&&!s.phone?.active&&!s.pendingCheck&&!s.invite;
export const moveFor=s=>active(s)?plans.get(s):undefined;
export function setMove(s,move){
 if(!move){plans.delete(s);return;}
 if(active(s)&&validPlan(move))plans.set(s,{...move});
}
export function moveBadge(s){
 const m=moveFor(s);
 return m?'<div class="chosenMove">'+btn('spot:clear',m.skill+' · '+approaches[m.goal],'close','')+'</div>':'';
}
function planFields(s){
 const m=moveFor(s)||{};
 return '<section class="scenePlan" aria-label="Your approach">'+
  '<small>Type any move in chat. Choose what a success would do.'+
  (s.config.dice==='story'?' Story mode skips the die.':' Your usual dice settings apply.')+'</small>'+
  '<div>'+sel('moveSkill','Skill',skills,m.skill||'Insight')+sel('moveGoal','On success',approaches,m.goal||'edge')+'</div>'+
  '<details'+(m.success||m.miss?' open':'')+'><summary>Describe the outcome yourself</summary>'+
    field('moveWin','Success · visible outcome',m.success||'','maxlength=210 placeholder="The door swings open."')+
    field('moveMiss','Miss · visible setback',m.miss||'','maxlength=210 placeholder="The latch sticks."')+
    '<small>Optional story details. Inventory, money and movement use game controls.</small></details>'+
    '<div>'+btn('spot:clear','Cancel','','light')+btn('spot:apply','Use for this turn','check','primary')+'</div></section>';
}
const names={knife:'Robbery',pursuit:'Follower',harassment:'Bullying',extortion:'Debt',impostor:'Impostor',rival:'Challenge',
 accusation:'Accusation',bandits:'Bandit',scam:'Bad deal',lost:'Keepsake',missing:'Search',animal:'Lost dog',accident:'Emergency',
 raincheck:'Canceled',elevator:'Elevator',lastTrain:'Last train',deadline:'Deadline',rumor:'Rumor',hunter:'Hunter',echo:'Rogue mage',
 beast:'Creature',rift:'Rift',ward:'Ward',ownThreat:'Adversary',ownProblem:'Obstacle'};
const actorName=(s,id)=>id===s.incident.actor&&s.people[id].antagonist?'the '+s.incident.role.toLowerCase():shortName(s,id);
const labelCost=(ai,s)=>!ai?'':(['two','three'].includes(incidentPolicy())&&present(s).length>1?' · AI':' · 1 AI reply');
function castStrip(s,ai,here){
 const waiting=availableGroup(s,here);
 const people=[...new Set([...waiting,s.incident.actor,...here])].filter(id=>here.includes(id));
 const stamp=labelCost(ai,s);
 return '<div class="sceneCast">'+people.map(id=>{
    const tag=actorName(s,id),first=waiting.includes(id);
    const cost=stamp?'<small>'+esc(stamp.slice(3))+'</small>':'';
    return '<div><div class="actorCost"><strong>'+esc(labelFor(s,id))+'</strong>'+cost+'</div><div>'+
       btn((first?'groupReply:':'lead:')+id,'Let them act','spark','actHere','title="'+esc('Let '+tag+' act'+stamp)+'"')+
       btn('to:'+id,'Talk','chat','')+btn('whisper:'+id,'Whisper','lock','')+'</div></div>';
 }).join('')+'</div>';
}
function drafts(s,ai,here){
 const ideas=incidentDrafts(s);
 const x=s.incident;
 const options=incidentActions(s);
 const waiting=availableGroup(s,here);
 const n=waiting[0]||witnessesHere(s,here,s.last)[0]||x.actor||here[0];
 const pay=options.find(o=>o.code==='pay');
 const cash=pay&&hasMove(x,'offer')?btn('spot:cash','Choose amount','coins','pill'):'';
 const another=n?btn((waiting.includes(n)?'groupReply:':'lead:')+n,'Let '+actorName(s,n)+' act'+labelCost(ai,s),'spark','pill actHere'):'';
 const edit=ideas.map((d,i)=>btn('spot:draft:'+i,d.label,'edit','pill','title="'+esc('Edit before sending · '+d.text)+'"'));
 // Keep natural next steps where the thumb can reach them. No suggestion
 // is sent, rolled or charged until the player actually hits Send.
 if(ideas[0]?.paired)edit.splice(2,0,another,cash);
 else{
   edit.splice(seenMove(s,'yield')||x.live?.round?1:2,0,another);
   edit.unshift(cash);
 }
 return '<div class="sceneIdeas" aria-label="Edit an idea or let someone react">'+edit.join('')+'</div>';
}
function cashChoice(s){
 const available=localAmount(s.config,s.coins);
 const label='Hand over · '+moneyInfo(s.config).code+' · '+formatMoney(s.config,s.coins)+' in wallet';
 return '<section class="scenePlan sceneCash" aria-label="Choose an amount">'+
    field('incidentAmount',label,'','inputmode="numeric" min="1" max="'+available+'" step="1" placeholder="Enter amount"','number')+
    '<small id="cashStatus" role="status">Giving the money ends this incident.</small><div>'+
    btn('spot:ideas','Cancel','','light')+btn('spot:pay','Hand over','coins','primary')+'</div></section>';
}
export function incidentDeck(s,ai,here){
 const x=s.incident,tab=tabs.get(s)||'ideas';
 const title=x.adapted||x.title!==incidentKinds[x.kind]?.title?x.title:names[x.kind]||x.title;
 const cast=tab==='cast'&&here.length,plan=tab==='plan';
 return '<section class="liveIncident" aria-label="Live incident">'+
   '<div class="sceneBar">'+
   btn('incident',title,'down','dangerChoice','title="'+esc(x.title+' · '+(x.until-s.time)+' min remaining')+'"')+
   (here.length?btn('spot:cast',cast?'Ideas':'Cast '+here.length,cast?'edit':'group','toggleCast','aria-pressed="'+!!cast+'"'):'')+
   btn('spot:plan',plan?'Ideas':'My move',plan?'edit':'dice','chooseMove','aria-pressed="'+plan+'"')+
   ib('spot:end','close','End incident','closeScene')+'</div>'+
   (plan?planFields(s):cast?castStrip(s,ai,here):tab==='end'?
    '<div class="sceneConfirm">End this incident?'+btn('spot:ideas','Keep playing','','light')+btn('incident:stop','End now','','secondary')+'</div>':
    tab==='cash'?cashChoice(s):
    drafts(s,ai,here))+'</section>';
}
export function controlIncident(s,key,draw,write,send){
 if(!active(s))return;
 const [,act,n]=key.split(':');
 const toTab=tab=>{tabs.set(s,tab);close();draw();};
 if(act==='draft'){
    const d=incidentDrafts(s)[+n];if(!d)return;
    if($('#input').value.trim())return toast('Finish or clear your draft first.');
    if(!d.text||d.text.length>2500)return;
    tabs.delete(s);write(d.text,d.target||null);return;
 }
 if(act==='pay'&&tabs.get(s)==='cash'){
    if(!incidentActions(s).some(o=>o.code==='pay'))return toast('That option is no longer available.');
    const field=$('[data-field="incidentAmount"]'),status=$('#cashStatus');
    const warn=msg=>{
      status.textContent=msg;
      field.oninput=()=>{status.textContent='Giving the money ends this incident.';};
      field.focus();
    };
    let amount;
    try{amount=parseAmount(s.config,field.value);}
    catch(e){return warn(e.message);}
    if(!amount||localAmount(s.config,amount)>localAmount(s.config,s.coins))return warn('Choose an amount between 1 and '+formatMoney(s.config,s.coins)+'.');
    tabs.delete(s);
    return send({text:'I hand over '+formatMoney(s.config,amount)+'.',mode:'do',incident:'pay',payment:amount});
 }
 if(act==='apply'){
   const read=k=>$('[data-field="'+k+'"]')?.value.trim()||'';
   const m={skill:read('moveSkill'),goal:read('moveGoal'),success:read('moveWin'),miss:read('moveMiss')};
   if(!validPlan(m))return toast('Keep private thoughts in chat and use only visible outcomes here.');
   setMove(s,m);toTab('ideas');
   $('#input').focus();return;
 }
 if(act==='clear'){setMove(s);return toTab('ideas');}
 if(['plan','cast','ideas','end','cash'].includes(act))toTab(tabs.get(s)===act?'ideas':act);
}
