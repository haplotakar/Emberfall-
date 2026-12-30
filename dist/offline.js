import {playerHome,workKey,roleKey} from './map.js';
// The explicitly selected, free built-in mode. Use the same state as model
// dialogue. Choose a concrete answer when the world actually knows one.
import {cast,spots,activity,clock,day} from './world.js';
import {actorRoom,locationLabel,roomTitle,farewell} from './rooms.js';
import {homeOf} from './residences.js';
import {shieldBackground} from './identity.js';
import {activePlans} from './agenda.js';
import {recentDialogue} from './conversation.js';

export function characterLine(s,id,input,medium=null){
 if(!s.config.atlas||s.usingModel)return;
 const p=s.people[id],c=shieldBackground(s,id,cast[id]);
 const text=input.toLowerCase().replaceAll('’',"'").replace(/\*[^*]*\*/g,' ').trim();
 if(!text)return;
 const call=medium==='call',sms=medium==='text';
 const now=activity(id,s.time,s),where=now[1],current=where?locationLabel(s,where,actorRoom(s,id,s.time,where)):'';
 const style=c.style,terse=style==='Direct'||c.dere==='Kuudere',dry=style==='Wry',formal=style==='Formal',upbeat=style==='Playful'||c.dere==='Deredere';
 const history=recentDialogue(p,{id,label:c.name},medium,false).filter(e=>e.role==='assistant').slice(-5);
 const pick=(...items)=>{
   const choices=items.filter(Boolean);
   return choices.find(choice=>!history.some(h=>h.content.includes(choice)))||choices[(p.topics.other||s.turn)%choices.length];
 };
 const plans=activePlans(p,s.time);
 const home=homeOf(s.config,id);
 if(home&&p.anger<15&&p.relation!=='stranger'&&/\b(?:where (?:do you live|is your (?:home|place|apartment|house))|what(?:'s| is) your address)\b/.test(text)){
    if(home===playerHome(s.config))return dry?'The same place you do, last I checked.':'We live together, remember?';
    return pick('I live at '+spots[home].name+'.',spots[home].name+'. Why, were you thinking of stopping by?');
 }
 if(farewell(text))return pick(
   plans.length?'See you at '+clock(plans[0].time)+'.':null,
   formal?'Take care on your way back.':dry?'Try to stay out of trouble. At least until I’m there.':upbeat?'See you! I’m glad we got to talk.':terse?'See you. Be safe.':call?'I’ll let you go. It was good hearing your voice.':'I’m glad we had a minute together. Take care.',
   'Until next time.','Bye for now.');
 if(/\b(?:get off|when (?:are you done|do you finish|does (?:your )?(?:class|shift|work) end|will you be free|can you leave)|what time (?:do you finish|are you free|can you leave|does (?:your )?(?:shift|class) end))\b/.test(text)){
   const scheduled=cast[id].schedule.filter(([m])=>m>s.time%1440);
   const end=scheduled.find(([,key,task])=>key!==where&&!/work|class|shift|study|finish|lecture/i.test(task));
   const plan=plans[0];
   if(plan)return 'I’ve set aside '+clock(plan.time)+' for you. I’ll leave in time to make it.';
   if(end)return (terse?'Free at ':'I can slip away around ')+clock(end[0])+'.';
   return 'My day’s winding down already. I’ve got some time.';
 }
 if(/\b(?:what time is it|tell me the time)\b/.test(text))return pick('It’s '+clock(s.time)+'.',clock(s.time)+' now.');
 if(!/\b(?:meet|going|wait|supposed|tonight|tomorrow)\b/.test(text)&&/\b(?:where (?:are|r) (?:you|u|we)|where am i|what room|whereabouts|which room)\b/.test(text)){
   if(!current)return 'I’m away from everyone for a bit.';
   if(!medium)return 'We’re at '+locationLabel(s)+'.';
   const name=roomTitle(s,where,actorRoom(s,id,s.time,where));
   return pick((terse||sms?'':'I’m at ')+current+'.','Still at '+spots[where].name+', by the '+name.toLowerCase()+'.');
 }
 if(/\b(?:how old|your age)\b/.test(text))return pick(terse?String(c.age)+'.':'I’m '+c.age+'.',dry?c.age+'. I counted twice.':'I turned '+c.age+' on my last birthday.');
 if(/\b(?:who are you|your name|remind me of your name)\b/.test(text)&&!/what did|called/.test(text))return pick(
   formal?'My name is '+c.name+'.':'I’m '+c.name+'.',c.name+'. '+(p.knownName?'You know me, '+p.knownName+'.':'We haven’t had a chance to talk much yet.'));
 if(/\b(?:what do you do(?: for (?:a living|work|fun))?|your job|your work|are you (?:a |an )?student|about yourself|your interests|free time|your hobbies|what do you like|what are you into)\b/.test(text)){
    const role=c.role.toLowerCase(),work='I’m '+(/^[aeiou]/.test(role)?'an ':'a ')+role+'.';
    const side=c.interest?'Lately I’ve been spending my free time '+c.interest+'.':'';
    const base=spots[workKey(s.config,c.base)],park=spots[roleKey(s.config,'park')];
    return pick([work,side].filter(Boolean).join(' '),side||(base?'Most days you can find me at '+base.name+'.':work),
     c.goal==='income'?'I’m putting a little away whenever I can. I’d like the freedom to choose my next job.':park?'Some days I’d happily spend the whole afternoon at '+park.name+'.':work);
 }
 if(/\b(?:how (?:are you|was (?:your )?day|is (?:it going|your day)|have you been)|how's (?:everything|it going|your day)|what(?:'s| is) up|what are you (?:doing|up to))\b/.test(text)){
    const story=p.life.encounters.find(e=>e.ownLine&&day(s.time)===day(e.time));
    const tired=p.life.energy<40||s.time%1440<360;
    const live=where&&!/talking|visiting|spending time|meeting|wait/i.test(now[2])?now[2]:null;
    const phrase=live&&live.charAt(0).toLowerCase()+live.slice(1);
    return pick(story?.ownLine,
      tired?'A bit worn out, honestly. I could use a quiet hour.':phrase&&medium?'I’m '+phrase+(current?' at '+spots[where].name:'')+'.':
      dry?'Holding it together with a very convincing impression of someone who slept.':
      formal?'Quite well, thank you. I have a little time to spare.':terse?'Better now. It’s been busy.':
      upbeat?'Pretty good! I’ve finally got a minute to breathe.':'I’m all right. It’s good to hear from you.',
      c.interest?'Mostly thinking about '+c.interest+'.':'I could go for a walk. I’ve been in my own head a bit.',
      p.trust>=45?'Honestly? I was hoping we’d get a chance to catch up.':'Still getting through the day, one thing at a time.');
 }
 if(/^(?:(?:hi|hey|hello|good (?:morning|evening|afternoon))\b)[^?]{0,22}[!. ]*$/.test(text)){
   return pick(
    sms?(terse?'Hey.':upbeat?'heyyy!':formal?'Hello. I have a moment now.':'Hey, good timing.'):
    call?(dry?'There you are. I can hear you now.':'Hey. I can hear you.'):(p.knownName?'Hey, '+p.knownName+'.':'Hi. I’m '+c.name+'.'),
    upbeat?'Hey! Just the person I wanted to see.':formal?'It’s good to hear from you.':'Oh, hey.',terse?'Yeah?':'I’m here.');
 }
 if(/\b(?:help me|give me a hand|could you help|lend (?:me )?a hand)\b/.test(text)){
   if(p.trust<25)return 'That depends. What would I be agreeing to?';
   return pick(terse?'Yes. What’s the first step?':dry?'Sure. I have two hands and no better plans.':formal?'Of course. Tell me what you need first.':'I can help. Which part’s giving you trouble?',
     'Sure. We can work through it together.','I’m in. Where should I start?');
 }
 if(/^why[? .!]*$/.test(text)&&history.length){
   if(p.anger>=15)return 'Because the way we spoke to each other earlier still bothers me.';
   if(plans[0])return 'Because I want to keep my word. I put that time aside for us.';
   if(c.interest&&history.at(-1).content.includes(c.interest))return 'I like getting lost in something that takes my full attention. It quiets everything else down.';
 }
}
