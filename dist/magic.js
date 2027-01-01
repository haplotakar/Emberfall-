import {inCostume,garment} from './wardrobe.js';
import {learnNature} from './knowledge.js';
import {publicSign} from './world-events.js';
import {selfAware,familiarWith,guardianKnowledge} from './identity.js';
import {add,adjust,advance,cast,memory,note,present,clamp} from './world.js';
export const pools={Human:100,Dragon:5000,Elf:300,'Half-elf':200,Demon:1500,Angel:2500,Spirit:700,Vampire:800,Werewolf:200,Kitsune:900,Fae:650,Beastfolk:150,Merfolk:350,Shapeshifter:450,Android:0,Celestial:10000,'Reincarnated hero':1000,Custom:100};
export const spellCost=(a,species)=>/transform|shapeshift|shift into|true form|spread my wings|become a dragon/.test(a)?species==='Dragon'?100:30:/breath(?:e)? fire|dragon breath/.test(a)?150:/fireball/.test(a)?25:/heal|mend|cure/.test(a)?15:5;
export const origins=['Human','Dragon','Elf','Half-elf','Demon','Angel','Spirit','Vampire','Werewolf','Kitsune','Fae','Beastfolk','Merfolk','Shapeshifter','Android','Celestial','Reincarnated hero','Custom'];
export const sources={
  innate:['Innate gifts','Power is part of your nature. True form grants an extra +2.'],
  study:['Learned spells','Careful practice grants +2 on spell checks.'],
  divine:['Divine favor','Healing magic always succeeds.'],
  pact:['A pact','Strong magic with a price. Add 3 to checks, lose an extra health point on failure.'],
  runes:['Runes & artifacts','Precision replaces luck. Magic always succeeds but takes 5 minutes.'],
  custom:['Custom laws','Write your own rules for roleplay. Standard spell checks apply.']
};
export const costs={mana:'Mana per spell',fatigue:'Health · 1 per cast',coin:'Money · 1 per cast',free:'No resource cost'};
export const visibility={common:'Everyday magic',rare:'Rare and wondrous',hidden:'Kept secret',banned:'Outlawed'};
export function initialLaws(preset){return {source:preset==='isekai'?'innate':'study',cost:'mana',visibility:preset==='arcane'?'hidden':'common',rules:'',regen:10};}
export function speciesOf(p){return p.species==='Custom'?p.customSpecies||'Unknown':p.species||'Human';}
export function mayCast(cfg,person){
  if(!cfg.magic||person.caster===false)return false;
  switch(cfg.magicAnswers?.users){
    case 'Only the player':return person===cfg.player;
    case 'Only nonhumans':return speciesOf(person).toLowerCase()!=='human';
    case 'Chosen individuals':case 'Certain bloodlines':return person.caster===true;
    default:return true;
  }
}
export function knowsNature(pc,relation,other){
  return guardianKnowledge(pc,other)??familiarWith(pc,relation);
}
export function seenForm(s,id,publicOnly=false){
  const pc=inCostume(s.config.player,garment(s,'player')),flying=s.trip?.flyer==='player',aware=!publicOnly&&s.people[id]?.knowsForm||s.transformed||!pc.hidden;
  return {visible:s.transformed||flying?(pc.trueLook||speciesOf(pc)):(pc.appearance||pc.form||'Traveler'),nature:aware?speciesOf(pc):pc.form||'Human',abilities:aware?pc.abilities:undefined};
}
export function useMagic(s,a,id,check,random,action=true,reply=(speaker,text)=>add(s,speaker,text)){
  const pc=s.config.player,l=s.config.laws,here=present(s);
  const requested=here.includes(id)&&(/^(?:i )?(ask|tell|request|have)\b/.test(a)||a.startsWith(id)||/can you|could you|please|would you/.test(a))&&/cast|heal me|magic trick|use.*spell/.test(a);
  if(requested){
    const who=s.people[id],c=cast[id];
    if(!selfAware(s,id)&&(/true form|dragon|breath|shapeshift|my powers/.test(a)||l.source==='innate'||s.config.magicAnswers?.users==='Only nonhumans')){reply(id,'“I don’t know how to do that.”');return true;}
    if(!mayCast(s.config,c)||!c.maxMana){reply(id,'“I can’t use magic.”');return true;}
    if(who.anger>=15){reply(id,'“You’ve got some nerve asking me for a favor.”');return true;}
    const cost=spellCost(a,c.species);
    if(who.mana<cost){reply(id,'“I need '+cost+' mana. Give me some time to recover.”');return true;}
    who.mana-=cost;
    const healing=/heal|mend|restore/.test(a);
    if(healing)s.hp=clamp(s.hp+4,0,10);
    const line=healing?'“Hold still.” A warm light runs over your skin and the pain fades.':'“Watch this.” Tiny constellations gather in the air, then scatter like fireflies.';
    reply(id,line);add(s,'event',c.name+'   ·   −'+cost+' mana   ·   '+who.mana+'/'+c.maxMana);
    for(const k of here)memory(s,k,c.name+' cast '+(healing?'a healing spell':'a light spell')+' at the traveler’s request.');
    advance(s,1);return true;
  }
  if(!action)return false;
  const revert=/\b(human form|return to (?:my )?(?:disguise|normal)|conceal my form|shift back|transform back|resume my disguise)\b/.test(a);
  const shift=/\b(transform|shapeshift|change form|shift into|take (?:on )?(?:my )?true form|reveal (?:my )?(?:true|dragon|real) form|spread my wings|become a dragon)\b/.test(a);
  const secret=/\b(reveal my (?:identity|secret)|tell .*(?:my secret|my true nature)|confide in|tell .*i(?:'m| am) (?:really )?a (?:dragon|vampire|kitsune|demon))\b/.test(a);
  if(!shift&&!revert&&!secret&&!/\b(cast|magic|spell|conjure|summon|heal myself|teleport|breathe fire|use my powers)\b/.test(a))return false;
  const end=(text,duration=0)=>{add(s,'narrator',text,{literal:true});if(duration)advance(s,duration);return true;};
  const who=secret&&id&&here.includes(id)?[id]:here;
  const show=text=>{for(const k of who){learnNature(s,k,secret?'told':'witnessed',secret);memory(s,k,text,secret?'private':'witnessed');}};
  if(!selfAware(s)&&(secret||shift||/breathe fire|dragon breath|my powers/.test(a)||s.config.laws.source==='innate'||s.config.magicAnswers?.users==='Only nonhumans'))return end('You don’t know how to do that yet. Investigate the unusual signs in your character profile.');
  if(secret){
    if(!id||!here.includes(id))return end('Choose someone here to confide in.');
    const fact='The traveler privately revealed their true nature as '+speciesOf(pc)+'.';
    show(fact);note(s,'You shared your true identity with '+cast[id].name+'.');
    add(s,'event','In confidence   ·   '+cast[id].name);
    reply(id,'“That explains a lot. I’ll keep this between us.”',true);adjust(s,id,3);
    advance(s,1);return true;
  }
  if(revert&&s.transformed){s.transformed=false;return end('You return to your everyday form. Those who saw the change still remember it.',1);}
  if(!s.config.magic)return end('Magic is off in this world.');
  if(!mayCast(s.config,pc))return end('Your character cannot cast under this world’s magic rules.');
  if(revert)return end('You’re already in your everyday form.');
  if(/breathe fire|dragon breath/.test(a)&&speciesOf(pc)!=='Dragon'&&!/fire|flame/i.test(pc.abilities))return end('This character has no fire breath. Try casting a fireball.');
  if(shift&&s.transformed)return end('Your true form is already visible.');
  if(shift&&speciesOf(pc)==='Human'&&!pc.trueLook)return end('Add a second form to your player description in World rules first.');
  const cost=l.cost;
  const expense=spellCost(shift?'transform':a,speciesOf(pc));
  if(cost==='mana'&&s.mana<expense)return end('You need '+expense+' mana. Rest or wait for your mana to recover.');
  if(cost==='fatigue'&&s.hp<2)return end('Casting would exhaust you. Eat or rest first.');
  if(cost==='coin'&&s.coins<1)return end('You need one coin to cast. Work for an hour to earn more.');
  if(cost==='mana')s.mana-=expense;
  if(cost==='fatigue')s.hp--;
  if(cost==='coin')s.coins--;
  if(cost!=='free')add(s,'event',cost==='mana'?'−'+expense+' mana   ·   '+s.mana+' left':cost==='coin'?'−1 coin':'−1 health');
  const heal=/heal|mend|cure/.test(a);
  const delay=l.source==='runes'?5:1;
  const bonus=l.source==='study'?4:l.source==='pact'?5:l.source==='innate'&&s.transformed?4:2;
  if(!shift&&l.source!=='runes'&&!(heal&&l.source==='divine')&&!check(s,'Magic',bonus,10,random)){
    if(l.source==='pact'){s.hp=Math.max(1,s.hp-1);add(s,'event','The pact takes 1 health.');}
    return end('A spark catches, then sputters out.',delay);
  }
  if(shift){
    s.transformed=true;const fact='The traveler transformed into their true form, '+speciesOf(pc)+'.';
    show(fact);note(s,'You revealed your true form to '+(here.map(k=>cast[k].name).join(', ')||'no one')+'.');
    const detail=pc.trueLook||({Dragon:'Scales catch the light. Vast wings unfold and the air shivers with the heat of your breath.',Kitsune:'A fan of shimmering tails sweeps the ground.'}[speciesOf(pc)]||'Your disguise falls away.');
    add(s,'narrator',detail,{literal:true});
  }else if(heal){const was=s.hp;s.hp=clamp(s.hp+5,0,10);add(s,'event','Restoration   ·   +'+(s.hp-was)+' health');}
  else if(/breathe fire|fireball|flame/.test(a))add(s,'narrator','A ribbon of fire curls through the air, leaving a sharp scent of smoke.');
  else add(s,'narrator','A thread of blue light curls from your fingers. For a moment everything around you casts two shadows.');
  if(here.length){
    const text={common:shift?'“So that’s what you really look like.”':'“Handy trick.”',rare:'“I thought that only happened in stories.”',hidden:'“Careful! Someone else might have seen.”',banned:'“Put that away before someone reports us!”'}[l.visibility];
    const speaker=here.includes(id)?id:here[0];
    if(!shift&&pc.hidden&&(/breathe fire|dragon breath/.test(a)||l.source==='innate'))for(const k of here)learnNature(s,k,'suspected');
    reply(speaker,text);for(let k of here){memory(s,k,'You saw the traveler use magic.');if(l.visibility==='banned')adjust(s,k,-4,0,4);}
  }
  publicSign(s,true);
  advance(s,delay);return true;
}
