import {degree,degrees} from './degrees.js';
import {dayOf} from './agenda.js';
import {firstName,venue,hasMagic} from './anime-cast.js';
import {entry,card,remember,nearby,shortName,share,reaction} from './anime-life.js';

const trials={
 school:['The final round','A rival team is one point away from victory. The clock is running down.','The last point is yours. The other side wants a rematch.'],
 city:['The race across town','The last delivery is going to be late. You have one chance to find a shortcut.','The doors open just as you arrive. Someone has saved you a seat.'],
 guild:['The guardian at the gate','An armored guardian challenges your party to a contest of skill.','The guardian bows and opens the old gate for your party.'],
 court:['The masked challenger','A masked visitor claims your invitation is a forgery. All eyes turn to you.','The host lifts a glass to you and calls the next dance.'],
 frontier:['The storm line','A wooden bridge is coming loose in a storm. A caravan is stranded on the other side.','The last wagon crosses safely before sunset.'],
 road:['The lost trail','A trail marker has fallen. Morning fog has closed around your group.','You hear bells. The lights of a village appear through the trees.'],
 idol:['One more song','The sound system has failed halfway through the biggest show of the year.','A wave of cheers moves from the front row to the very back.'],
 fleet:['The debris field','A damaged satellite is drifting toward your crew’s observation deck.','The satellite is safe. A burst of grateful chatter fills the radio.']
};
const rivals=[
 ['Match the pace','Take a daring shortcut','Rally the team','Shape a spell of wind'],
 ['Hold the line','Look for an opening','Talk them down','Cast a shield'],
 ['Secure the ropes','Scout a safer way','Organize a rescue','Part the mist'],
 ['Work the controls','Scan the trajectory','Coordinate the crew','Bend the light'],
 ['Take the lead','Improvise a new routine','Bring everyone together','Light up the stage']
];
const choices={school:0,city:0,guild:1,court:1,frontier:2,road:2,idol:4,fleet:3};
const challengeRoom={school:'gym',city:'main',guild:'main',court:'lecture',frontier:'main',road:'corridor',idol:'music',fleet:'lecture'};
const paths=['vanguard','scout','envoy','weaver'];
export const level=s=>Math.min(20,1+Math.floor(s.xp/50));
export const adventure=s=>s.setup.style!=='life';
export const trialAt=s=>challengeRoom[s.setup.set];
export function trialInfo(s){
 const [name,hook,ending]=trials[s.setup.set];
 return {name,hook,ending,room:trialAt(s)};
}
export function team(s){
 return nearby(s).filter(id=>s.people[id].known&&s.people[id].trust>=4).slice(0,3);
}
export function tactics(s){
 const round=s.trial?.round||0,available=team(s);
 return rivals[choices[s.setup.set]].map((move,i)=>{
   const path=paths[i],ally=available.find(id=>card(s,id).path===path)||available[0];
   const cost=i===3?10:0;
   const field=(dayOf(s.time)+round)%3;
   const bonus=level(s)+2+(path===s.setup.player.path?3:0)+(cost?3:0)+(ally?card(s,ally).path===path?3:1:0);
   const dc=12+level(s)+(field===i?2:0);
   return {path,move,bonus,dc,cost,ally};
 }).filter(tactic=>!tactic.cost||hasMagic(s.setup));
}
export function beginTrial(s){
 const {name,room,hook}=trialInfo(s);
 if(!adventure(s)||s.trial)throw Error('Choose an available challenge.');
 if(room!==s.place)throw Error('Go to '+venue(s.setup,room)+' first.');
 if(s.hp<1)throw Error('Rest before another challenge.');
 s.trial={round:0,progress:0,helpers:[]};
 entry(s,name+' · '+hook,'world','challenge');
}
export function finishTrial(s,retreat=false){
 if(!s.trial)throw Error('There is no current challenge.');
 const {name,ending}=trialInfo(s);
 const success=!retreat&&s.trial.progress>=4;
 const text=success?ending:retreat?'You step aside. There’s time to practice before trying again.':'You regroup. The next round can wait until you’re ready.';
 const before=level(s);
 if(success){s.wins++;s.xp+=25;}
 else if(!retreat)s.xp+=5;
 entry(s,text+(success?' +25 XP.':!retreat?' +5 XP.':''),'world','challenge');
 if(level(s)>before)entry(s,'Level '+level(s)+' · Your training is paying off.','world','gain');
 for(const id of s.trial.helpers){
   remember(s,id,(success?'our victory in ':'our attempt at ')+name,'chapter');
   if(success)share(s,id,'challenge');
 }
 delete s.trial;
}
export function rollTrial(s,path,random){
 if(!adventure(s)||!s.trial||s.place!==trialAt(s))throw Error('Start a challenge here first.');
 const action=tactics(s).find(a=>a.path===path);
 if(!action||action.cost>s.mp)throw Error('Choose an available move.');
 const die=1+Math.floor(random()*20),rank=degree(die,action.bonus,action.dc);
 if(!Number.isInteger(die)||die<1||die>20)throw Error('The die rolled off the table. Try again.');
 const progress=[0,0,1,2][rank],harm=[5,2,0,0][rank];
 s.mp-=action.cost;
 s.hp=Math.max(0,s.hp-harm);
 s.trial.progress+=progress;s.trial.round++;
 entry(s,action.move,'me','do');
 if(action.ally){
   const id=action.ally;
   if(!s.trial.helpers.includes(id))s.trial.helpers.push(id);
   const assist={vanguard:'I’ve got your back. Go!',scout:'There! To your left!',envoy:'I’ll keep them listening.',weaver:'I can hold this together. Just a little more!'};
   reaction(s,id,assist[card(s,id).path]);
 }
 const help=action.ally?' · '+firstName(card(s,action.ally))+' assists':'';
 const detail=progress?'+'+progress+' progress':'−'+harm+' HP';
 entry(s,die+' + '+action.bonus+' vs DC '+action.dc+help+' · '+degrees[rank]+' · '+detail,'world','roll',{die,rank});
 if(s.trial.progress>=4||!s.hp||s.trial.round>=6)finishTrial(s);
}
export function train(s,id){
 if(s.hp<=2)throw Error('Rest to regain HP before practicing again.');
 s.hp-=2;s.xp+=5;
 entry(s,'You spend half an hour training'+(id?' with '+shortName(s,id):'')+'. −2 HP · +5 XP.','world','gain');
 if(id)remember(s,id,'our practice at '+venue(s.setup,s.place),'event');
}
