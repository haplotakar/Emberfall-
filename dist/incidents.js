import {incidentBonus} from './incident-resolve.js';
import {validPlan} from './incident-intents.js';
import {aidIntent,callGuidance,waitingForSignal} from './incident-aid.js';
import {openCast,validLive,hasMove,seenMove,stagePart,witnessesHere,cashNeed,asksPrice,checksOnPerson,asksForAdvice,senseQuestion} from './incident-cast.js';
import {customPremise,storyFor,scenePerspective} from './incident-stories.js';
import {stagedArrival,validIdeas} from './incident-ideas.js';
import {incidentKinds,allowedIncident,plans,threatLevels,encounterPace,surprisesAllowed} from './incident-catalog.js';
import {extraPerson} from './settings.js';
import {present,add,memory,note,advance} from './world.js';
import {areaKey} from './rooms.js';
import {labelFor,knownToPlayer} from './connections.js';
import {residentLook} from './resident-look.js';
import {applyLook} from './appearance.js';
import {seedOf,diceFor,nameIdeas,setGender} from './names.js';
import {introduce} from './encounters.js';
import {meetingAt} from './agenda.js';
import {isAddress,placeKind,roleKey} from './map.js';
import {currentTown,townOf,local} from './locality.js';
import {keepMilestone} from './life-story.js';
import {mayCast,spellCost,speciesOf} from './magic.js';
import {selfAware} from './identity.js';
import {formatMoney,moneyInfo,localAmount} from './regions.js';
import {transfer,setBalance} from './finance.js';
import {reconcilePhysical} from './physical.js';

const difficulty={gentle:8,normal:12,hard:16};
const clean=(t,n)=>String(t||'').replace(/\s+/g,' ').trim().slice(0,n);
const away=s=>s.trip||s.invite||s.pendingCheck||s.pending;
const actorCanReturn=(s,id)=>{
 const p=s.people[id];
 return p?.antagonist&&s.config.cast[id]&&townOf(s.config,s.config.cast[id])===currentTown(s)&&
    !(p.visit?.until>s.time)&&!meetingAt(p,s.time)&&!s.community?.gatherings?.some(e=>e.guests.includes(id)&&e.at<=s.time&&e.until>s.time);
};
export const incidentActors=s=>Object.keys(s.people).filter(id=>present(s).includes(id)||actorCanReturn(s,id));
export const inDanger=s=>!!s.incident&&!s.trip&&s.incident.place===s.place&&s.incident.room===areaKey(s)&&s.incident.until>s.time;
function opponent(s,kind,role,goal,opts){
 const rng=diceFor([s.config.populationSeed,s.turn,s.time,s.place,kind].join(':'));
 const town=currentTown(s);
 const c={...extraPerson(0),generated:true,custom:true,storyEnemy:true,week:'auto',...(town===local?{}:{town}),
    age:22+Math.floor(rng()*29),goal:'income',routine:rng()>.5?'late':'day',
    base:s.config.atlas?roleKey(s.config,'work',town)||'':s.place,role,style:incidentKinds[kind].style||'Direct',
    relation:'stranger',dere:'Natural',history:'',sharedNumber:false,resides:false,
    personality:['Lets a silence run long when nervous. Prefers a clean way out.',
       'Sounds confident at first, then starts bargaining when challenged.',
       'Quick to read a room. Distrustful of easy promises, softens at a practical offer.',
       'Proud, impulsive and defensive. Has trouble asking directly for help.'][Math.floor(rng()*4)],
    temperament:{coping:['Work through it alone','Talk it out','Ask for help','Focus on a familiar task'][Math.floor(rng()*4)]},
    interest:['finding steady work','collecting favors','finding a missing friend','earning a fresh start'][Math.floor(rng()*4)],
    appearance:'',
    portrait:'',sample:''};
 setGender(c,opts.gender|| (rng()<.5?'Male':'Female'));
 const custom=clean(opts.name,48);
 if(custom&&[s.config.player,...Object.values(s.config.cast)].some(x=>x.name.toLowerCase()===custom.toLowerCase()))throw Error('That name is taken. Pick the person in the list or choose another name.');
 c.name=custom||nameIdeas(s.config,c,'world','full',rng,1)[0]||'Unknown '+(1+Object.keys(s.people).length);
 // The free face and later artwork use the same physical traits.
 applyLook(c,{...residentLook(s.config,c,seedOf(c.name+':'+s.time+':'+kind)),expression:'Serious',
    vessel:'My usual appearance',publicTrait:'None',knows:'Everyone'});
 const id=introduce(s,c,{announce:false,source:'contact'});
 if(!id)throw Error('This scene already has 64 characters. Use someone present or choose narration only.');
 const p=s.people[id];p.antagonist=true;p.noRomance=true;p.met=true;
 s.scene.focus=s.scene.focus.filter(x=>x!==id);
 return id;
}
function logFor(s,here,text,important=false){
 for(const id of here){
   memory(s,id,text,important?'important':'witnessed',s.place);
   if(important)keepMilestone(s,id,'milestone',text);
 }
}
export function beginIncident(s,kind,opts={}){
 if(s.incident||away(s)||s.phone?.active)throw Error('Finish the current encounter, trip or call first.');
 if(!allowedIncident(s.config,kind))throw Error('Choose an incident available in this world.');
 const template=incidentKinds[kind],threat=!!template.role;
 const custom=template.group==='own';
 let prompt=clean(opts.hook,450)||template.hook;
 if(!prompt)throw Error('Describe what happens to begin the incident.');
 const pressure=opts.level||'normal';
 if(!Object.hasOwn(threatLevels,pressure))throw Error('Choose the pressure level.');
 const x={kind,title:clean(opts.title,52)||template.title,pressure,place:s.place,room:areaKey(s),
    at:s.time,until:s.time+(pressure==='hard'?18:pressure==='normal'?30:60),hook:prompt,
    attempts:0,advantage:0,automatic:!!opts.automatic};
 if(customPremise(kind,prompt))x.adapted=true;
 if(custom){
    x.solution=clean(opts.outcome,240)||template.outcome||template.exit;
    if(opts.setback)x.setback=clean(opts.setback,240);
    if(!threat&&opts.task)x.task=clean(opts.task,48);
 }
 if(threat){
   x.role=clean(opts.role,48)||template.role;
   x.agenda=clean(opts.goal,280)||template.agenda;
   const choice=opts.actor||'new';
   if(choice!=='narrator'){
      if(choice!=='new'&&!incidentActors(s).includes(choice))throw Error('Choose someone here or a returning antagonist in this town.');
      const id=choice==='new'?opponent(s,kind,x.role,x.agenda,opts):choice;
      const p=s.people[id];x.actor=id;
      if(opts.firstLine)x.firstLine=clean(opts.firstLine,320);
      if(opts.firstMotion)x.firstMotion=clean(opts.firstMotion,240);
      if(choice!=='new'&&knownToPlayer(p)&&prompt===template.hook){
        prompt=prompt.replace(/^(?:A stranger|Someone)\b/,()=>labelFor(s,id));x.hook=prompt;
      }
      if(choice==='new'||!present(s).includes(id)){
         x.summoned=true;delete p.dismissed;
         p.visit={since:s.time,until:x.until,place:s.place,room:x.room,task:'In a confrontation',reason:x.title};
      }
      if(!present(s).includes(id))throw Error('They cannot be here right now.');
      s.last=id;delete s.awaitAddress;
   }
 }
 s.incident=x;
 const who=x.actor&&opts.actor&&opts.actor!=='new'?labelFor(s,x.actor)+' · '+x.role:'';
 add(s,'event',x.title+(who?' · '+who:''),{literal:true});
 add(s,'narrator',prompt,{literal:true});
 logFor(s,present(s),x.title+'. '+prompt);
 openCast(s,!!opts.modelFirst);
 return x;
}
export function endIncident(s,result='stopped',outcome='',here=present(s),silent=false){
 const x=s.incident;if(!x)return;
 const summary=outcome||({left:'You leave the scene behind.',elapsed:'The moment passes. The immediate danger has cleared.',
   away:'The other person moves on.',stopped:'The incident ends here.'})[result]||'The incident has ended.';
 const log=s.incidentLog??=[];
 log.unshift({time:s.time,began:x.at,town:townOf(s.config,{base:x.place}),kind:x.kind,title:x.title,who:x.actor||null,result,attempts:x.attempts,
     where:clean(s.config.locations?.[x.place]||x.place,95),outcome:summary});
 if(log.length>48)log.length=48;
 if(!silent){
   add(s,'narrator',summary,{literal:true});
   if(x.place===s.place&&x.room===areaKey(s)&&!s.trip){
      logFor(s,here,x.title+' · '+summary,result!=='stopped');
      note(s,x.title+' · '+summary);
   }
 }
 delete s.incident;
 const p=s.people[x.actor];
 if(x.summoned&&p){
    if(p.visit?.task==='In a confrontation'||p.visit?.reason==='Finishing a conversation.')delete p.visit;
    // Don't cancel unrelated scheduled plans or a visit by an existing cast member.
    if(!p.visit||p.visit.until<=s.time)p.dismissed={since:s.time,until:s.time+90};
 }
 if(x.actor&&s.last===x.actor&&!present(s).includes(x.actor)){s.last=null;s.awaitAddress=true;}
 if(s.physical)reconcilePhysical(s,present(s));
}
export function reconcileIncident(s){
 const x=s.incident;if(!x)return;
 if(s.trip||s.place!==x.place||areaKey(s)!==x.room)return endIncident(s,'left','',[],true);
 if(s.time>=x.until)return endIncident(s,'elapsed');
 if(x.actor&&!present(s).includes(x.actor))endIncident(s,'away');
}
export function onNewArrival(s){
 reconcileIncident(s);
 if(!s.incident&&!away(s)&&!s.phone?.active&&!s.pastime&&stagedArrival(s,beginIncident))return;
 const {pace,scope}=s.incidentOptions||{};
 if(!pace||pace==='manual'||away(s)||s.incident||s.phone?.active||s.pastime||!s.config.atlas||
   s.turn<1||isAddress(s.config,s.place)||areaKey(s)!=='main'||s.place===s.scene?.place&&s.time<s.scene.until||
   s.time-(s.incidentLog?.[0]?.time??-Infinity)<(pace==='rare'?4320:1440)||
   present(s).some(id=>meetingAt(s.people[id],s.time)))return;
 const n=seedOf([s.config.populationSeed,s.turn,s.place,s.time,'interrupt'].join(':'));
 if(n%100>=(pace==='rare'?4:14))return;
 const place=placeKind(s.config,s.place);
 const options=['lost','animal','missing','accident'];
 if(['docks','park','landmark'].includes(place))options.push('blocked','storm');
 if(['modern','arcane'].includes(s.config.preset))options.push('outage','rumor',...(place==='docks'?['lastTrain']:[]));
 if(scope==='all'&&s.config.magic)options.push('ward','beast','rift');
 if(['danger','all'].includes(scope)&&Object.keys(s.people).length<64){
    options.push('pickpocket','scam','accusation');
    if(['park','landmark','docks','market'].includes(place))options.push('knife','pursuit');
    if(!['modern','arcane'].includes(s.config.preset))options.push('bandits');
 }
 const picks=options.filter(k=>k!==s.incidentLog?.[0]?.kind);
 beginIncident(s,picks[Math.floor(n/100)%picks.length],{automatic:true});
}
export function incidentContext(s,r){
 const x=s.incident;if(!inDanger(s)||r.channel||r.departed||!present(s).includes(r.id))return;
 const you=x.actor===r.id,here=present(s);
 const scene=x.live,details=s.people[r.id].memories
   .filter(m=>scene&&m.incidentTag===scene.tag&&m.kind!=='private'&&m.speaker&&m.speaker!==r.id)
   .slice(-4).map(m=>({person:labelFor(s,m.speaker),observed:m.text.slice(m.text.indexOf(': ')+2,292)}));
 const helper=scene?.helper&&here.includes(scene.helper)?scene.helper:null;
 const disarmed=hasMove(x,'disarmed'),yielded=!!seenMove(s,'yield');
 const guard=seenMove(s,'guard');
 const perspective=scenePerspective(x,you,disarmed,yielded);
 const message=r.input||'';
 const words=r.action&&!message.includes('*')?'':message.replace(/\*[^*]*\*/g,' ').replace(/\s+/g,' ').trim();
 const question=you&&!x.adapted&&!yielded&&x.kind==='knife'&&asksPrice(words);
 const helpKnown=seenMove(s,'aid',r.id)||hasMove(x,'aid');
 const wait=!you&&waitingForSignal(x,r.id)&&!helpKnown;
 const request=!you&&!r.initiative&&(r.helpRequest||aidIntent(words,wait));
 const sense=!you&&!r.initiative&&senseQuestion(words);
 const observed=sense==='hear'&&x.kind==='elevator'&&!x.adapted?
    'Listen to the speaker. It crackles as the call light flickers. Say whether you can actually make out a voice or just noise.':
    'Answer with one thing you can personally '+(sense==='hear'?'hear':'perceive')+', or admit you cannot tell.';
 const asked=!you&&!r.initiative&&(
    request?callGuidance(request,wait,helpKnown):
    checksOnPerson(words)?'The player is checking on you. Answer them about your own condition in character, with words or a visible sign.':
    sense?observed+' Give a fresh observation in your own voice. Do not repeat your opening line or decide the outcome.':
    asksForAdvice(words)?'The player wants your advice. React to them with an idea grounded in what you see, or let them know if you are unsure. Do not carry out their choice.':null);
 const personalNeed=question&&!/(?:\b\d+\b|[$¥€£]\d)/.test(x.agenda)&&!/\d/.test(words)?cashNeed(s,x):null;
 return {event:x.title,perspective,visible:you&&!x.adapted&&!x.kind.startsWith('own')?perspective:x.hook||x.title,yourRole:you?x.role:'witness',
    ...(words&&r.action?{playerSaid:words.slice(0,750)}:{}),
    ...(question?{question:'The player asked how much you need. A question is not an offer. Name an amount or say exactly what you need. Honor anything you already agreed to.'}:{}),
    ...(asked?{question:asked+(r.quiet?' Only the player hears this.':'')}:{}),
    ...(personalNeed?{suggestedAmount:personalNeed}:{}),
    othersHere:here.filter(id=>id!==r.id).slice(0,10).map(id=>labelFor(s,id)),
    observed:details.length?details:undefined,
    ...(r.sceneCue?{thisMoment:request?asked:wait?callGuidance(null,true,false):r.sceneCue}:{}),
    ...(disarmed?{disarmed:'The weapon is on the ground out of reach. You cannot use or threaten anyone with it.'}:{}),
    ...(yielded?{concession:you?'You have yielded. Keep your concession.':'They have yielded. Do not restart the confrontation.'}:{}),
    ...(helpKnown?{aid:'Someone has already called for help. Do not repeat the call.'}:{}),
    ...(helper?{helping:labelFor(s,helper)}:{}),
    ...(guard?{protectingPlayer:guard===r.id?'You':labelFor(s,guard)}:{}),
    ...(scene?.cover&&here.includes(scene.cover)?{shielded:labelFor(s,scene.cover)}:{}),
    ...(you&&yielded?{originalMotive:x.agenda}:{}),
    ...(you?{presentGoal:yielded?'You have backed down. Decide what to say or do about the consequences.':x.agenda}:x.actor?{other:labelFor(s,x.actor),behavior:x.role}:{}),
    current:x.latest||(scene?.round?'The encounter is ongoing.':'Just started'),attitude:you?
      'Pursue your immediate goal in character. Be affected by what the player actually does. Answer questions, bargain, hesitate, change your mind or stand down when it fits. Never decide the player’s actions or the outcome.':
      'Choose an action or words of your own according to your ties, training and fears. You can interrupt, intervene, seek help, question the opponent, freeze or refuse. React to what you perceive only.'};
}

function spell(s){
 const {laws:l,player:p}=s.config;
 if(!s.config.magic||!mayCast(s.config,p)||!selfAware(s)&&(l.source==='innate'||s.config.magicAnswers?.users==='Only nonhumans'))return;
 const n=spellCost('protect',speciesOf(p));
 if(l.cost==='mana'&&s.mana>=n)return {stat:'mana',amount:n,label:n+' MP'};
 if(l.cost==='fatigue'&&s.hp>=2)return {stat:'hp',amount:1,label:'1 HP'};
 if(l.cost==='coin'&&s.coins>=1)return {stat:'coins',amount:1,label:formatMoney(s.config,1)};
 if(l.cost==='free')return {amount:0,label:'No cost'};
}
const defaultPayment=s=>Math.min(3,localAmount(s.config,s.coins)/moneyInfo(s.config).factor);
export function incidentActions(s){
 const x=s.incident;
 if(!inDanger(s))return [];
 const t=incidentKinds[x.kind],risk=!!t.role,magic=spell(s);
 const options=risk?['talk','flee','help','defend','distract']:['try','help'];
 if(!x.advantage)options.splice(1,0,'reason');
 if(magic)options.push('spell');
 if(['knife','bandits','extortion'].includes(x.kind)&&defaultPayment(s)>0&&!seenMove(s,'yield'))options.push('pay');
 if(!risk)options.push('leave');
 options.push('stop');
 return options.map(code=>{
    const [title,skill]=plans[code];
    const label=code==='try'?x.task||t.task:code==='pay'?'Hand over money':title;
    const stat=code==='spell'?magic.label+' · ':code==='pay'?'Choose how much · '+formatMoney(s.config,s.coins)+' available · ':'';
    const description=code==='stop'?'Close the encounter without a check.':code==='reason'?'Look for an opening. No roll.':
       !skill||s.config.dice==='story'?'No roll':skill+' · DC '+difficulty[x.pressure]+(x.advantage?' · +'+x.advantage+' edge':'');
    return {code,label,skill,description:stat+description};
 });
}
const matchers=[
 ['talk',/^(?:try to )?(?:talk (?:him|her|them|the \w+) down|de-?escalate|negotiate (?:with|a)|try to calm (?:him|her|them|the \w+))/],
 ['flee',/^(?:try to )?(?:flee|escape|run away|make a run for it|get away)/],
 ['help',/^(?:try to )?(?:call (?:for help|the police|the guards|emergency services|911)|shout for help|ask for help)/],
 ['reason',/^(?:assess the situation|look for an opening|check for exits)/],
 ['defend',/^(?:defend myself|protect myself|try to defend myself|fight back)/],
 ['distract',/^(?:try to )?(?:create a distraction|distract (?:him|her|them|the \w+))/]
];
export function incidentMove(s,raw,explicit){
 if(!inDanger(s)||s.phone?.active||s.invite||s.pendingCheck)return;
 const action=raw.replace(/^i /i,'').toLowerCase().trim();
 const code=explicit||matchers.find(([,re])=>re.test(action))?.[0];
 if(!code)return;
 const chosen=incidentActions(s).find(o=>o.code===code);
 if(!chosen&&explicit)throw Error('That choice is no longer available.');
 return chosen;
}
export function tryIncident(s,option,check,random,payment,responding=false){
 const x=s.incident,t=incidentKinds[x.kind],code=option.code,here=present(s);
 if(code==='stop'){endIncident(s);return;}
 if(code==='leave'){endIncident(s,'left','You leave the problem for someone else.',here);advance(s,1);return;}
 x.attempts++;
 const minute=code==='spell'&&s.config.laws.source==='runes'?5:code==='try'?4:1;
 const progress=words=>{
   x.latest=words;add(s,'narrator',words,{literal:true});logFor(s,here,words);advance(s,minute);
 };
 if(code==='reason'){
   x.advantage=3;
   return progress(storyFor(x).detail+(t.role?' You have a moment to choose your next move.':''));
 }
 if(code==='pay'){
   const amount=payment===undefined?defaultPayment(s):payment;
   const scale=moneyInfo(s.config).factor,local=localAmount(s.config,amount),balance=localAmount(s.config,s.coins);
   if(!Number.isSafeInteger(local)||local<1||local>balance||amount!==local/scale)
     throw Error('Choose a whole amount within your wallet.');
   if(x.actor){
     if(!transfer(s,'player',x.actor,amount))throw Error('Cannot complete this transfer. Check both balances.');
   }else setBalance(s,'player',(balance-local)/scale);
   if(x.actor)stagePart(s,x.actor,'paid',here);
   endIncident(s,'paid','The demand ends after you hand over '+formatMoney(s.config,amount)+'.',here);
   advance(s,1);return;
 }
 if(code==='spell'){
   const cost=spell(s);
   if(cost.amount){s[cost.stat]-=cost.amount;add(s,'event','Protection · −'+cost.label,{literal:true});}
 }
 const backup=code==='help'&&here.some(id=>id!==x.actor&&s.people[id].trust>42&&s.people[id].anger<15);
 const bonus=1+x.advantage+Math.max(backup?2:0,incidentBonus(s,code,here))+Math.min(4,(x.failed||0)*2);
 const ok=check(s,option.skill,bonus,difficulty[x.pressure],random);
 if(ok){
    const part={talk:'The tension eases.',flee:'A way out opens. You reach a safe distance.',
       defend:'There’s room to get clear.',help:backup?'Someone beside you answers your call.':'Help arrives.',
       spell:'A protective shimmer settles over the area.',distract:'Attention shifts for a moment.'}[code];
    if(x.actor&&code==='talk')stagePart(s,x.actor,'end',here);
    const friend=witnessesHere(s,here)[0];
    if(friend&&code!=='flee')stagePart(s,friend,'ease',here);
    const outcome=code==='flee'?part:[part,x.solution||(x.adapted?'The immediate trouble passes.':t.exit||t.outcome)].filter(Boolean).join(' ');
    endIncident(s,code==='flee'?'escaped':'resolved',outcome,here);advance(s,minute);return;
 }
 x.failed=(x.failed||0)+1;x.advantage=0;
 if(x.failed>=3){
   endIncident(s,'interrupted',x.setback||(t.role?'Voices draw closer. The confrontation breaks off.':'Other people step in and take over. The problem remains unresolved.'),here);
   advance(s,minute);return;
 }
 if(x.actor&&!responding)stagePart(s,x.actor,'miss',here);
 progress(({talk:'They hesitate, but the tension holds.',flee:'The nearest exit is crowded. Another route may still be clear.',
    defend:'The standoff continues.',distract:'The distraction goes unnoticed.',help:'No one answers yet.',
    spell:'The light wavers and fades.'})[code]||'That approach falls short. A different one may work.');
}
export function validIncidents(s,actor,place){
 const short=(a,n)=>typeof a==='string'&&a.length<=n;
 const at=a=>Number.isSafeInteger(a)&&a>=0&&a<=s.time;
 if(!validIdeas(s,actor,place))return false;
 const opt=s.incidentOptions;
 if(opt&&(!Object.hasOwn(encounterPace,opt.pace)||!Object.hasOwn(surprisesAllowed,opt.scope)))return false;
 if(s.incidentLog!=null&&(!Array.isArray(s.incidentLog)||s.incidentLog.length>48||!s.incidentLog.every(e=>e&&at(e.time)&&at(e.began)&&
    Object.hasOwn(incidentKinds,e.kind)&&(!e.who||actor(e.who))&&short(e.title,72)&&short(e.where,95)&&short(e.result,32)&&short(e.outcome,430))))return false;
 if(s.pendingCheck?.turn?.customMove&&(!s.incident||!validPlan(s.pendingCheck.turn.customMove)||s.pendingCheck.turn.incident))return false;
 if(s.pendingCheck?.turn?.incident&&!Object.hasOwn(plans,s.pendingCheck.turn.incident))return false;
 const x=s.incident;
 return x==null||!!x&&validLive(x,actor)&&Object.hasOwn(incidentKinds,x.kind)&&Object.hasOwn(threatLevels,x.pressure)&&
    at(x.at)&&Number.isSafeInteger(x.until)&&x.until>=x.at&&x.until-x.at<=60&&(!x.actor||actor(x.actor))&&
    Number.isInteger(x.attempts)&&x.attempts>=0&&Number.isInteger(x.advantage)&&x.advantage>=0&&x.advantage<=3&&
    (x.failed==null||Number.isInteger(x.failed)&&x.failed>=0&&x.failed<=3)&&place(x.place)&&short(x.room,70)&&
    short(x.title,72)&&short(x.hook,450)&&['role','agenda','latest','solution','setback','task'].every(k=>x[k]==null||short(x[k],300));
}
