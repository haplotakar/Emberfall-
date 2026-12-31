// Titles describe the people in the *current* relationship. Derive them
// without modifying the original card, history, or any saved memory text.
import {sexOf} from './names.js';

export function commitmentStage(p){
 if(!p?.dating)return;
 if(p.marriedAt!=null)return 'Married';
 if(p.engagedAt!=null||p.relationshipTalk?.answers?.marriage?.status==='yes')return 'Engaged';
 return 'Dating';
}
const titles={
 Dating:{Male:'Boyfriend',Female:'Girlfriend',other:'Partner'},
 Engaged:{Male:'Fiancé',Female:'Fiancée',other:'Betrothed'},
 Married:{Male:'Husband',Female:'Wife',other:'Spouse'}
};
// Very old character cards may have only pronouns or neither field.
// Never guess one character's gender from the other person's gender.
export function titleFor(stage,card){
 const row=Object.hasOwn(titles,stage)?titles[stage]:null;
 return row?.[(card&&sexOf(card))||'other'];
}
export function roles(s,id){
 const stage=commitmentStage(s.people[id]);
 if(!stage)return;
 return {stage,character:titleFor(stage,s.config.cast[id]),player:titleFor(stage,s.config.player)};
}
export function titleAndStage(stage,card){
 const label=titleFor(stage,card);
 return label?label+' · '+stage:stage;
}
export const contactTitle=(s,id)=>titleFor(commitmentStage(s.people[id]),s.config.cast[id]);
export function playerRole(s,id){
 const pair=roles(s,id);
 if(!pair)return;
 const possessive={Male:'his',Female:'her'}[sexOf(s.config.cast[id])]||'their';
 return 'You’re '+possessive+' '+pair.player.toLowerCase();
}
export function familyTitles(s,id){
 const character=s.config.cast[id]?.playerFamily;
 if(!character||s.people[id]?.relation!=='family')return;
 const role=character.toLowerCase().replace(/^adoptive /,'');
 const sex=sexOf(s.config.player);
 const opposite=(female,male,neutral)=>sex==='Female'?female:sex==='Male'?male:neutral;
 const player=['mother','father'].includes(role)?opposite('Daughter','Son','Child'):
    ['stepmother','stepfather'].includes(role)?opposite('Stepdaughter','Stepson','Stepchild'):
    ['daughter','son'].includes(role)?opposite('Mother','Father','Parent'):
    ['sister','brother'].includes(role)?opposite('Sister','Brother','Sibling'):
    ['grandmother','grandfather'].includes(role)?opposite('Granddaughter','Grandson','Grandchild'):
    ['aunt','uncle'].includes(role)?opposite('Niece','Nephew','Relative'):
    ['niece','nephew'].includes(role)?opposite('Aunt','Uncle','Relative'):
    role==='cousin'?'Cousin':'Relative';
 return {character,player};
}
export function roleNote(s,id){
 const pair=roles(s,id)||familyTitles(s,id);
 if(!pair)return;
 return 'You are the player’s '+pair.character.toLowerCase()+'. The player is your '+pair.player.toLowerCase()+'.';
}

// The built-in dialogue option can answer direct questions about titles.
// Asking a question never starts a relationship or changes its stage.
export function titleAnswer(s,id,input){
 const pair=roles(s,id)||familyTitles(s,id);
 if(!pair)return;
 const line=input.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim()
   .replace(/^[“"] */,'').replace(/[ !?.,…”"]+$/u,'').replace(/^(?:so|then|and),? /,'');
 const theirs=pair.character.toLowerCase(),mine=pair.player.toLowerCase();
 if(/^(?:what|who) am i to you(?: (?:right )?now)?$/.test(line))return 'You’re my '+mine+'.';
 if(/^(?:what|who) are you to me(?: (?:right )?now)?$/.test(line))return 'I’m your '+theirs+'.';
 if(!pair.stage){
   const kin=line.replace(/\b(?:mom|mum)\b/g,'mother').replace(/\bdad\b/g,'father');
   if(kin==='are you my '+theirs||kin==='am i your '+mine)return 'Yes. I’m your '+theirs+', and you’re my '+mine+'.';
 }
 const asked=pair.stage&&line.match(/^(am i (?:still )?your|are you (?:still )?my) (boyfriend|girlfriend|fianc[eé]e?|husband|wife|spouse|partner)$/);
 if(asked){
   const you=asked[1].startsWith('am i'),word=you?mine:theirs;
   const matches=word.replace('é','e')===asked[2].replace('é','e')||
     asked[2]==='partner'||asked[2]==='spouse'&&pair.stage==='Married';
   return (matches?'Yes. ':'')+(you?'You’re my ':'I’m your ')+word+'.';
 }
 if(/^(?:what are we(?: (?:(?:right )?now|to each other))?|what(?:’s|'s| is) our relationship|how would you introduce me)$/.test(line))
   return line.includes('introduce')?'I’d introduce you as my '+mine+'.':'I’m your '+theirs+', and you’re my '+mine+'.';
}
