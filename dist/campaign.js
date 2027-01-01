import {campaigns,paths,playStyles,difficulties,campaignSite,act,atSite,opening} from './campaign-book.js';
export {campaignSite};
import {add,advance,adjust,grant,moveRoom,memory,note,observe,present,spots,travel,openChapter} from './world.js';
import {labelFor,knownToPlayer} from './connections.js';
import {mayCast,spellCost} from './magic.js';
import {selfAware} from './identity.js';
import {publicSign} from './world-events.js';
import {formatMoney} from './regions.js';
import {propose} from './journey.js';

export const playStyle=s=>s.config.playStyle||'life';
export function setPlayStyle(s,style){
 if(!Object.hasOwn(playStyles,style))throw Error('Choose a play mode.');
 // A turn snapshot shares config until a change is made.
 s.config={...s.config,playStyle:style};
}
export const adventuring=s=>playStyle(s)!=='life'&&!!s.campaign&&!s.campaign.paused&&s.campaign.phase!=='complete';
const canBind=s=>mayCast(s.config,s.config.player)&&(selfAware(s)||
  (s.config.laws?.source!=='innate'&&s.config.magicAnswers?.users!=='Only nonhumans'));
export const availablePaths=s=>Object.fromEntries(Object.entries(paths).filter(([key])=>key!=='weaver'||canBind(s)).map(([key,p])=>[key,p.name]));
export function companions(s){
 if(s.trip||s.invite)return [];
 return present(s).filter(id=>{
   const p=s.people[id];
   return knownToPlayer(p)&&p.anger<15&&!p.spaceRequested&&!(p.avoidUntil>s.time);
 });
}
const partnerHere=s=>s.campaign.partner&&companions(s).includes(s.campaign.partner);
export function chooseCompanion(s,id){
 if(id&&!companions(s).includes(id))throw Error('Choose a familiar person who is here and willing to help.');
 s.campaign.partner=id||null;
}
const entry=q=>campaigns[q.story],level=q=>q.decisions.length+1;
const trust=q=>q.decisions.filter(code=>code===0).length;
const protection=q=>q.decisions.length-trust(q);
const adjustment=q=>({gentle:-1,standard:0,perilous:1})[q.difficulty];
const resistance=q=>6+2*q.decisions.length;
const guardValue=q=>q.path==='vanguard'?4:3;
const gates=q=>13+level(q)+2*adjustment(q);
export const campaignXP=q=>q.decisions.length*100+({trail:0,battle:25,recover:25,choice:75,complete:0})[q.phase];
const venue=(s,key)=>s.config.locations?.[key]||spots[key]?.name||key;
const blocked=s=>s.phone?.active?'Finish the call first.':s.trip||s.invite?'Finish traveling first.':
 s.incident?'Finish the incident first.':s.pastime?'Finish your activity first.':'';
function narrate(s,text,important=false){
 add(s,'narrator',text,{literal:true});
 const q=s.campaign;
 q.witnesses=present(s);
 for(const id of q.witnesses)memory(s,id,text,important?'important':'witnessed');
 if(important)note(s,text);
}
// No future branches, hidden checks or remote party knowledge go to a model.
export function campaignContext(s,id){
 const q=s.campaign;
 if(!adventuring(s)||!q.witnesses.includes(id)||!atSite(s)||!present(s).includes(id))return;
 const a=act(q);
 return {chapter:a.name,ally:q.partner===id,observed:q.phase==='battle'?a.foe+' · '+a.intent:
   q.phase==='choice'?a.reveal:q.phase==='recover'?'We have fallen back.':opening(q)};
}
export function beginCampaign(s,{story,path,difficulty='standard',partner=null}){
 if(playStyle(s)==='life')throw Error('Select Adventure RPG or Hybrid first.');
 if(blocked(s))throw Error(blocked(s));
 if(s.campaign&&s.campaign.phase!=='complete')throw Error('A campaign is already in progress.');
 if(!Object.hasOwn(campaigns,story)||!Object.hasOwn(availablePaths(s),path)||!Object.hasOwn(difficulties,difficulty))throw Error('Choose a campaign, a path and a difficulty.');
 if(partner&&!companions(s).includes(partner))throw Error('Choose someone here or travel solo.');
 const q=s.campaign={story,path,difficulty,partner:partner||null,decisions:[],phase:'trail',paused:false,witnesses:[],kits:2};
 const book=entry(q);
 add(s,'event',book.name+' · '+paths[path].name+' · Level 1',{literal:true});
 narrate(s,book.hook,true);
 showChapter(s);
}
function showChapter(s){
 const q=s.campaign,a=act(q);
 const text='Chapter '+level(q)+' · '+a.name+' · '+venue(s,campaignSite(s));
 add(s,'event',text,{literal:true});note(s,text);
 q.opened=false;q.witnesses=[];
 openChapter(s);
}
export function campaignView(s){
 const q=s.campaign;
 if(!q)return;
 const a=act(q),key=campaignSite(s),site=venue(s,key),done=q.phase==='complete';
 const battle=q.fight,here=atSite(s);
 const objective=done?'Campaign complete':q.paused?'Campaign paused':!here?'Go to '+site:
   q.phase==='trail'?'Investigate · '+a.name:q.phase==='choice'?'Choose what happens next':
   q.phase==='recover'?'Recover before trying again':a.foe;
 return {book:entry(q),act:a,opening:opening(q),level:level(q),xp:campaignXP(q),site,key,here,objective,done,blocked:blocked(s),
   trust:trust(q),armor:protection(q),goal:resistance(q),incoming:battle?incoming(q):0,
   partnerHere:!!partnerHere(s),last:q.decisions.length?entry(q).acts[q.decisions.length-1].choices[q.decisions.at(-1)][1]:''};
}

// Outcomes from worst to best. A natural result moves just one degree.
export const degrees=['Critical failure','Failure','Success','Critical success'];
export function degree(die,bonus,dc){
 const by=die+bonus-dc;
 const base=by>=10?3:by>=0?2:by<=-10?0:1;
 return Math.max(0,Math.min(3,base+(die===20?1:die===1?-1:0)));
}
const modifier=n=>n<0?'−'+(-n):'+'+n;
const rating=(s,skill)=>{
 const q=s.campaign;
 return 4+level(q)+(s.config.player.skill===skill?2:0)+(paths[q.path].skill===skill?2:0);
};
const advantage=q=>q.fight?.focus||0;
function castPrice(s){
 const expense=spellCost('binding spell');
 switch(s.config.laws?.cost){
   case 'fatigue':return {key:'hp',cost:1,label:'1 HP',available:s.hp>1};
   case 'coin':return {key:'coins',cost:1,label:formatMoney(s.config,1),available:s.coins>=1};
   case 'free':return {cost:0,label:'Free casting',available:true};
   default:return {key:'mana',cost:expense,label:expense+' MP',available:s.mana>=expense};
 }
}
function protectionNow(q){
 return protection(q)+(q.fight.guard?guardValue(q):0);
}
function incoming(q){
 return Math.max(0,2+level(q)+adjustment(q)+(q.fight.round%3===0?1:0)-protectionNow(q));
}
export function campaignMoves(s){
 if(!adventuring(s)||blocked(s))return [];
 const q=s.campaign,a=act(q),f=q.fight;
 const moves=[];
 const option=(code,label,description,icon,cost=0,check=null)=>{
   if(f&&cost>f.actions)return;
   moves.push({code,label,description,icon,cost,check});
 };
 if(!atSite(s)){
   const place=venue(s,campaignSite(s));
   if(partnerHere(s))option('together','Travel together','Invite '+labelFor(s,q.partner)+' to '+place+'. Choose how to travel.','group');
   option('travel','Go to '+place,'Make the trip on your own. World time will pass.','map');
 }else if(q.phase==='trail'){
   option('search','Study the scene','Read the evidence for an opening advantage.','eye',0,{bonus:rating(s,'insight'),dc:gates(q)});
   option('scout','Find a way in','Use quick hands and quiet movement.','compass',0,{bonus:rating(s,'agility'),dc:gates(q)});
 }else if(q.phase==='choice'){
   a.choices.forEach(([label],i)=>option('choose'+i,label,level(q)===3?'Decide how the campaign ends.':
     i?'Secure cover. Take 1 less harm each round.':'Earn trust. Gain +1 on appeals in later chapters.',i?'key':'heart'));
 }else if(q.phase==='recover'){
   option('recover','Regroup · 1 hour','Tend injuries and try the encounter again at full resistance.','flask');
 }else if(f){
   const bonus=advantage(q),penalty=5*f.strikes;
   option('strike','Strike','Remove 2 resistance. Repeated strikes take −5, then −10.','do',1,{bonus:rating(s,'strength')+bonus-penalty,dc:gates(q)});
   if(!f.maneuver)option('maneuver',a.maneuver,'Remove 2 resistance by outmaneuvering the opposition.','compass',1,{bonus:rating(s,'agility')+bonus,dc:gates(q)});
   if(!f.appeal)option('appeal',a.appeal,'Remove '+(q.path==='envoy'?3:2)+' resistance without fighting.','chat',1,{bonus:rating(s,'charm')+bonus+trust(q),dc:gates(q)});
   if(canBind(s)){
     const price=castPrice(s),source=s.config.laws?.source;
     const extra=source==='pact'?3:source==='study'||source==='innate'&&s.transformed?2:0;
     const warning=source==='pact'?' Lose 1 extra HP on a miss.':source==='runes'?' Guaranteed · 5 min.':'';
     if(price.available)option('bind','Cast a binding','Remove '+(q.path==='weaver'?5:4)+' resistance. '+price.label+'.'+warning,'spark',2,
       source==='runes'?null:{bonus:rating(s,'magic')+bonus+extra,dc:gates(q)});
   }
   if(!f.guard)option('guard','Guard','Block '+guardValue(q)+' harm this round.','lock',1);
   if(!f.study&&f.focus<8)option('study','Study your opponent','Gain +'+(q.path==='scout'?4:2)+' on the next check.','search',1);
   if(!f.aid&&partnerHere(s))option('aid','Ask '+labelFor(s,q.partner)+' for aid','Work together to remove 1 resistance.','group',1);
   if(q.kits&&s.hp<10)option('mend','Use a field kit','Recover 4 HP. '+q.kits+' remaining.','flask',1);
   option('end','End round','Give up remaining actions. Take '+incoming(q)+' harm.','hourglass');
   option('fallBack','Fall back','Leave this encounter and regroup. Opposition recovers too.','back');
 }
 return moves;
}
export const checkLabel=move=>move.check?modifier(move.check.bonus)+' vs DC '+move.check.dc:'';
function roll(s,move,random){
 if(s.config.dice==='story')return 2;
 const {bonus,dc}=move.check,title=move.label;
 const die=1+Math.floor(random({title,bonus,dc,campaignMove:move.code})*20),value=degree(die,bonus,dc);
 add(s,'roll',title+' · '+die+' '+modifier(bonus)+' = '+(die+bonus)+' vs '+dc+' · '+degrees[value],
   {ok:value>=2,title,die,bonus,dc,degree:degrees[value],rolledOn:s.turn,literal:true});
 return value;
}
function round(q,left=resistance(q),number=1,focus=0){
 q.fight={left,round:number,actions:3,strikes:0,focus};
}
function enterBattle(s,focus){
 const q=s.campaign;
 q.phase='battle';round(q,resistance(q),1,focus);
 narrate(s,act(q).challenge);
 add(s,'event','Next threat · '+act(q).intent+' · '+incoming(q)+' harm',{literal:true});
}
function fallBack(s){
 const q=s.campaign;
 s.hp=Math.max(1,s.hp);
 q.phase='recover';delete q.fight;
 narrate(s,'You fall back to safety. The way forward is still there when you’re ready.',true);
}
function battleMove(s,move,outcome){
 const q=s.campaign,f=q.fight,a=act(q),code=move.code;
 f.actions-=move.cost;
 let removed=0;
 if(move.check||code==='bind'){
   if(move.check)f.focus=0;
   if(code==='strike')f.strikes++;
   if(code==='maneuver'||code==='appeal')f[code]=true;
   if(code==='bind'){
     const price=castPrice(s);if(price.cost)s[price.key]-=price.cost;
     add(s,'event','Binding · '+price.label,{literal:true});
     const source=s.config.laws?.source;
     if(source==='runes'){advance(s,5);outcome=2;}
     if(outcome>=2)publicSign(s,true);
     if(source==='pact'&&outcome<2){s.hp=Math.max(0,s.hp-1);add(s,'event','Pact · −1 HP');}
   }
   const impact=code==='bind'?(q.path==='weaver'?5:4):code==='appeal'&&q.path==='envoy'?3:2;
   removed=outcome===3?impact*2:outcome===2?impact:0;
   if(!outcome){s.hp=Math.max(0,s.hp-1);add(s,'event','Exposed · −1 HP');}
 }else if(code==='guard'){f.guard=true;}
 else if(code==='study'){f.study=true;f.focus=Math.min(8,f.focus+(q.path==='scout'?4:2));}
 else if(code==='mend'){q.kits--;s.hp=Math.min(10,s.hp+4);}
 else if(code==='aid'){f.aid=true;removed=1;}
 else if(code==='fallBack'){fallBack(s);advance(s,1);return;}
 else if(code==='end')f.actions=0;
 f.left=Math.max(0,f.left-removed);
 if(removed)add(s,'event',(code==='aid'?labelFor(s,q.partner)+' helps · ':'')+'−'+removed+' resistance · '+f.left+' left',{literal:true});
 if(!f.left){
   q.phase='choice';delete q.fight;
   if(partnerHere(s))adjust(s,q.partner,2);
   narrate(s,a.reveal,true);
   add(s,'event','Encounter resolved · +50 XP');advance(s,1);return;
 }
 if(!s.hp){fallBack(s);advance(s,1);return;}
 if(f.actions)return;
 const harm=incoming(q);
 s.hp=Math.max(0,s.hp-harm);
 narrate(s,harm?'The pressure forces you back. You take '+harm+' harm.':'You hold your ground and keep them at bay.');
 if(!s.hp)fallBack(s);
 else{
   round(q,f.left,f.round+1,f.focus);
   add(s,'event','Round '+q.fight.round+' · '+incoming(q)+' incoming harm',{literal:true});
 }
 advance(s,1);
}
function finishChapter(s,choice){
 const q=s.campaign,book=entry(q),a=act(q),reward=Math.max(0,Math.min(1e7-s.coins,level(q)*5));
 q.decisions.push(choice);s.coins+=reward;
 const complete=q.decisions.length===book.acts.length;
 q.phase=complete?'complete':'trail';
 narrate(s,a.choices[choice][1],true);
 if(!complete)q.kits++;
 else grant(s,'tonic');
 const line=(complete?'Campaign complete · '+book.name+' · Tonic':'Level '+level(q)+' · Field kit')+' · +25 XP · +'+formatMoney(s.config,reward);
 add(s,'event',line,{literal:true});note(s,line);
 advance(s,5);
 if(!complete)showChapter(s);
}

export function campaignAction(s,code,random=Math.random){
 const move=campaignMoves(s).find(m=>m.code===code);
 if(!move)throw Error('That campaign move is unavailable. Check your objective, actions and location.');
 const q=s.campaign,a=act(q);
 s.turn++;
 add(s,'you',move.label,{literal:true});
 const outcome=move.check?roll(s,move,random):null;
 if(code==='travel'||code==='together'){
   const key=campaignSite(s),same=s.place===key;
   if(code==='together'){
     const site={key,name:same?'Main area':venue(s,key),...(same?{room:'main'}:{})};
     if(!propose(s,q.partner,site))throw Error('Your companion is unavailable.');
   }else{
     if(same)moveRoom(s,{room:'main'});else travel(s,key);
   }
 }else if(q.phase==='trail'){
   openChapter(s);
   if(outcome>=2)narrate(s,a.lead,true);
   else narrate(s,'Your search is interrupted before you can get a clear read on the scene.');
   add(s,'event','Investigation · +25 XP'+(outcome>=2?' · +'+(outcome===3?4:2)+' on the first check':''),{literal:true});
   advance(s,5);enterBattle(s,outcome===3?4:outcome===2?2:0);
 }else if(q.phase==='battle')battleMove(s,move,outcome);
 else if(q.phase==='recover'){
   advance(s,60);s.hp=Math.min(10,s.hp+6);enterBattle(s,0);
 }else finishChapter(s,code==='choose1'?1:0);
 observe(s);
}

// Only an explicit command, or a whole unambiguous action during an
// active encounter, can spend actions. Never interpret private thoughts.
export function campaignCommand(s,text,mode){
 if(!adventuring(s)||!text||mode==='think'||blocked(s))return;
 const words=text.trim().toLowerCase();
 const command=words.match(/^\/(strike|guard|study|maneuver|aid|appeal|bind|mend|end|scout|search)$/);
 if(command)return command[1];
 if(!s.campaign.fight||!atSite(s))return;
 const action=mode==='do'?words:words.match(/^\*([^*]+)\*$/)?.[1].trim();
 return action?.match(/^(?:i )?(strike|guard|appeal|maneuver|study)[.!]?$/)?.[1];
}

export function validCampaign(s,actor){
 const c=s.campaign,style=s.config.playStyle,pending=s.pendingCheck;
 const key=(map,v)=>typeof v==='string'&&Object.hasOwn(map,v);
 const range=(n,max,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(style!=null&&!key(playStyles,style))return false;
 if(!c)return c==null&&pending?.campaignMove==null&&pending?.turn?.campaign==null;
 if(!key(campaigns,c.story)||!key(paths,c.path)||!key(difficulties,c.difficulty)||
    !Array.isArray(c.decisions)||c.decisions.length>entry(c).acts.length||c.decisions.some(n=>!range(n,1))||
    !['trail','battle','recover','choice','complete'].includes(c.phase)||
    (c.phase==='complete')!==(c.decisions.length===entry(c).acts.length)||
    typeof c.paused!=='boolean'||typeof c.opened!=='boolean'||!range(c.kits,4)||c.partner!==null&&!actor(c.partner)||
    !Array.isArray(c.witnesses)||c.witnesses.length>Object.keys(s.people).length||!c.witnesses.every(actor)||new Set(c.witnesses).size!==c.witnesses.length)return false;
 if(pending?.campaignMove!=null||pending?.turn?.campaign!=null){
   const code=pending.campaignMove;
   if(!adventuring(s)||!pending.turn||pending.turn.campaign!=null&&pending.turn.campaign!==code)return false;
   if(!(c.phase==='battle'&&['strike','maneuver','appeal','bind'].includes(code)||
        c.phase==='trail'&&['scout','search'].includes(code)))return false;
 }
 const f=c.fight;
 if(c.phase!=='battle')return f==null;
 const once=['guard','study','maneuver','appeal','aid'];
 return !!f&&range(f.actions,3,1)&&range(f.left,resistance(c),1)&&range(f.round,1e9,1)&&
   range(f.strikes,3-f.actions-once.filter(k=>f[k]).length)&&range(f.focus,8)&&once.every(k=>f[k]==null||f[k]===true);
}
