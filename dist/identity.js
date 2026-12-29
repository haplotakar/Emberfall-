// The author's card holds the starting belief. Discoveries live in one
// timeline. What the person knows and what others know are separate.
export const awarenessModes={aware:'Knows their true nature',suspects:'Has unexplained suspicions',unaware:'Believes the everyday form is real'};
export const witnesses=['Nobody','My closest friends','My family','Everyone'];
export function personCard(s,id){return id==='player'?s.config.player:s.config.cast[id];}
export function belief(s,id='player'){
 const c=personCard(s,id);
 if(!c?.hidden)return 'aware';
 const chosen=s.nature?.[id]||c.awareness;
 return Object.hasOwn(awarenessModes,chosen)?chosen:'aware';
}
export const selfAware=(s,id='player')=>belief(s,id)==='aware';
export const natureName=c=>c.species==='Custom'?c.customSpecies||'Unknown':c.species||'Human';
export function familiarWith(c,relation){
 return !c.hidden||c.knows==='Everyone'||(c.knows==='My family'&&relation==='family')||
    (c.knows==='My closest friends'&&['friend','partner','ally'].includes(relation));
}
export function visibleToPlayer(s,id){
 if(id==='player')return selfAware(s);
 const c=personCard(s,id);
 return !!c&&(familiarWith(c,c.relation)||s.people[id]?.revealed===true);
}
export function apparentNature(s,id='player'){
 const c=personCard(s,id);
 return visibleToPlayer(s,id)?natureName(c):c.form||'Human';
}
export function knownRoots(s,id){
 const c=personCard(s,id),r=c.roots;
 if(!r)return;
 const {guardians,memory,token}=r;
 // Even a self-aware adult may never have learned why they were left.
 return {guardians,memory,token,...(selfAware(s,id)?{beginnings:r.beginnings}:{}),...(belief(s,id)==='suspects'?{clue:r.clue}:{})};
}
export function guardianKnowledge(pc,other){
 if(!pc.hidden||other?.relation!=='family'||!other.guardian)return;
 const truth=pc.roots?.truth;
 if(['They knew and kept it secret','They knew and told the child','Only one of them knew'].includes(truth))return true;
 if(['They never knew','They suspected something','No one was there to tell them'].includes(truth))return false;
}
export function selfDescription(s,id,c){
 const knows=selfAware(s,id);
 if(!c.hidden)return {species:natureName(c),hidden:false};
 if(!knows)return {species:c.form||'Human',hidden:false,selfBelief:belief(s,id)==='suspects'?
   'You have seen an unexplained sign. Do not assume a secret identity or special powers.':
   'You believe your everyday appearance is your real self. You have no other known form.'};
 return {species:natureName(c),hidden:true,everydayForm:c.form||'Human',
   disclosure:visibleToPlayer(s,id)?'The player knows your nature.':'Your nature is private. Do not reveal it without choosing to confide.'};
}
export function shieldBackground(s,id,card){
 if(selfAware(s,id))return card;
 const c=personCard(s,id),real=natureName(c);
 const re=new RegExp('(?<![\\p{L}0-9])'+real.replace(/[.*+?^$()|[\]\\]/g,'\\$&')+'(?![\\p{L}0-9])','giu');
 const filtered={...card};
 delete filtered.background;delete filtered.voiceNotes;delete filtered.answers;
 if(filtered.childhood)filtered.childhood=Object.fromEntries(Object.entries(filtered.childhood).map(([key,text])=>[key,typeof text==='string'?text.replace(re,()=>c.form||'Human'):text]));
 for(const k of ['personality','role','appearance','exampleLine','interest','priority','style','textStyle','callStyle','mannerisms','care','sharedHistory','sample','history','voice'])if(typeof filtered[k]==='string'){
   filtered[k]=filtered[k].replace(re,()=>c.form||'Human');
 }
 return filtered;
}
const signs={
 Dragon:'A breath of warm air makes the metal shimmer. For an instant, the reflection has scales.',
 Kitsune:'The reflection turns a heartbeat late. A second shadow flicks past like a tail.',
 Vampire:'A heartbeat across the room sounds impossibly close.',
 Spirit:'The mirror briefly reflects the wall behind the figure.',
 Angel:'For an instant the reflected light takes the shape of wings.',
 Werewolf:'A scent on the wind brings a startlingly precise picture of the road outside.',
 Fae:'Flowers that were closed a moment ago turn toward the voice.'
};
export function examineNature(s,id='player'){
 const c=personCard(s,id);
 if(!c?.hidden||selfAware(s,id))return null;
 const first=belief(s,id)==='unaware';
 s.nature={...(s.nature||{}),[id]:first?'suspects':'aware'};
 const subject=id==='player'?'You':c.name;
 if(!first&&id!=='player')s.people[id].revealed=true;
 const roots=c.roots||{},held=roots.token&&roots.token!=='No keepsake'?roots.token:'';
 const trace=held?held.replace(/[.!?]+$/,'')+'. The memory comes back all at once. ':'';
 const moment=roots.clue==='An impossible reflection'?signs[c.species]||'The mirror shows a different face for an instant.':roots.clue?roots.clue.replace(/[.?!]+$/,'')+'.':signs[c.species]||'For a heartbeat, the reflection shows details that should not be there.';
 const clue=trace+moment;
 const mine=id==='player';
 const truth=natureName(c);
 const line=subject+(mine?' recognize your':' recognizes their')+' true nature at last. ';
 const origin=roots.beginnings==='Abandoned and raised by humans'?(mine?'The people who found you raised you as their own.':'A human family took '+c.name+' in and raised them as their own.'):roots.beginnings?roots.beginnings.replace(/[.?!]+$/,'')+'.':'';
 const identity=(mine?'You are ':subject+' is ')+(/^[aeiou]/i.test(truth)?'an ':'a ')+truth+'.';
 const echo=c.trueLook?' For a moment, the true form is clear. '+c.trueLook:'';
 return first?{stage:'suspects',line:clue+' '+subject+(id==='player'?' have':' has')+' a reason to look closer.'}:
   {stage:'aware',line:line+identity+(origin?' '+origin:'')+echo};
}
export function resetBelief(s,id,oldCard,newCard){
 const changed=oldCard.hidden!==newCard.hidden||natureName(oldCard)!==natureName(newCard);
 if(changed||oldCard.awareness!==newCard.awareness){
   if(s.nature)delete s.nature[id];
   if(id==='player'){
     s.transformed=false;
     if(changed)for(const p of Object.values(s.people))delete p.sawForm;
   }
   else if(changed)s.people[id].revealed=false;
 }
}
